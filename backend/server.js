const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Client = require('ssh2-sftp-client');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'temp_uploads/' });

// ── Mount new dual-protocol hosting controller ──
const hostingController = require('./controllers/hostingController');
app.use('/api/hosting', hostingController);

// Helper: ensure path stays inside detected basePath
function safePath(requestedPath, basePath) {
    const defaultBase = basePath || '/home/u608833076/domains/theclubfarm.in/public_html/uploads';
    const cleaned = (requestedPath || defaultBase).replace(/\\/g, '/');
    if (!cleaned.startsWith(defaultBase)) {
        return defaultBase;
    }
    return cleaned;
}

// POST /api/connect - Test SFTP credentials and detect public_html path
app.post('/api/connect', async (req, res) => {
    const { host, port: sshPort, username, password } = req.body;

    if (!host || !sshPort || !username || !password) {
        return res.status(400).json({ error: 'Missing required credentials' });
    }

    const sftp = new Client();
    try {
        await sftp.connect({
            host: host.trim(),
            port: Number(sshPort),
            username: username.trim(),
            password: password.trim(),
        });

        // Auto-detect public_html location
        const homeDir = await sftp.cwd();
        console.log('SFTP home directory:', homeDir);

        // Try common paths for public_html
        const candidates = [
            'public_html',
            `${homeDir}/public_html`.replace(/\/\//g, '/'),
            '/public_html',
            `${homeDir.replace(/\/$/, '')}/public_html`,
        ];

        let detectedPath = null;
        for (const candidate of candidates) {
            try {
                const exists = await sftp.exists(candidate);
                if (exists === 'd') {
                    detectedPath = candidate;
                    console.log('Found public_html at:', candidate);
                    break;
                }
            } catch (e) {
                // skip
            }
        }

        if (!detectedPath) {
            // If no public_html found, use home directory itself
            detectedPath = homeDir.replace(/\/$/, '') || '.';
            console.log('public_html not found, using home:', detectedPath);
        }

        res.json({ success: true, basePath: detectedPath });
    } catch (err) {
        console.error('SFTP Connect Error:', err.message);
        res.status(500).json({ error: err.message });
    } finally {
        await sftp.end();
    }
});

// POST /api/list - List folder contents
app.post('/api/list', async (req, res) => {
    const { host, port: sshPort, username, password, path: dirPath, basePath } = req.body;
    const currentPath = safePath(dirPath, basePath);

    if (!host || !sshPort || !username || !password) {
        return res.status(400).json({ error: 'Missing required credentials' });
    }

    const sftp = new Client();
    try {
        await sftp.connect({
            host: host.trim(),
            port: Number(sshPort),
            username: username.trim(),
            password: password.trim(),
        });

        const listing = await sftp.list(currentPath);
        const folders = [];
        const files = [];

        for (const item of listing) {
            if (item.name === '.' || item.name === '..' || item.name === '.htaccess') continue;
            if (item.type === 'd') {
                folders.push({ name: item.name, modifyTime: item.modifyTime });
            } else if (item.type === '-') {
                files.push({ name: item.name, size: item.size, modifyTime: item.modifyTime });
            }
        }

        folders.sort((a, b) => a.name.localeCompare(b.name));
        files.sort((a, b) => a.name.localeCompare(b.name));

        res.json({ success: true, currentPath, folders, files });
    } catch (err) {
        console.error('SFTP List Error:', err.message);
        res.status(500).json({ error: err.message });
    } finally {
        await sftp.end();
    }
});

// POST /api/upload - Upload files into current folder
app.post('/api/upload', upload.array('files'), async (req, res) => {
    const { host, port: sshPort, username, password, currentPath: dirPath, domain, basePath } = req.body;
    const currentPath = safePath(dirPath, basePath);
    const uploadedFiles = req.files;

    if (!host || !sshPort || !username || !password || !uploadedFiles || uploadedFiles.length === 0) {
        if (uploadedFiles) {
            uploadedFiles.forEach(f => { try { fs.unlinkSync(f.path); } catch (e) { } });
        }
        return res.status(400).json({ error: 'Missing required credentials or files' });
    }

    const sftp = new Client();
    try {
        await sftp.connect({
            host: host.trim(),
            port: Number(sshPort),
            username: username.trim(),
            password: password.trim(),
        });

        const exists = await sftp.exists(currentPath);
        if (!exists) {
            await sftp.mkdir(currentPath, true);
        }

        const uploaded = [];
        for (const file of uploadedFiles) {
            const remoteFileName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
            const remotePath = `${currentPath}/${remoteFileName}`;
            await sftp.put(file.path, remotePath);
            uploaded.push({ name: remoteFileName, remotePath });
        }

        res.json({ success: true, uploaded, currentPath });
    } catch (err) {
        console.error('SFTP Upload Error:', err.message);
        res.status(500).json({ error: err.message });
    } finally {
        await sftp.end();
        if (uploadedFiles) {
            uploadedFiles.forEach(f => { try { fs.unlinkSync(f.path); } catch (e) { } });
        }
    }
});

// POST /api/create-folder - Create new folder
app.post('/api/create-folder', async (req, res) => {
    const { host, port: sshPort, username, password, currentPath: dirPath, folderName, basePath } = req.body;
    const currentPath = safePath(dirPath, basePath);

    if (!host || !sshPort || !username || !password || !folderName) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const cleanName = folderName.trim().replace(/[^a-zA-Z0-9_\-. ]/g, '');
    if (!cleanName) {
        return res.status(400).json({ error: 'Invalid folder name' });
    }

    const sftp = new Client();
    try {
        await sftp.connect({
            host: host.trim(),
            port: Number(sshPort),
            username: username.trim(),
            password: password.trim(),
        });

        const newPath = `${currentPath}/${cleanName}`;
        await sftp.mkdir(newPath, true);
        res.json({ success: true, message: `Folder "${cleanName}" created.`, newPath });
    } catch (err) {
        console.error('SFTP Create Folder Error:', err.message);
        res.status(500).json({ error: err.message });
    } finally {
        await sftp.end();
    }
});

// POST /api/delete-file - Delete a single file
app.post('/api/delete-file', async (req, res) => {
    const { host, port: sshPort, username, password, currentPath: dirPath, fileName, basePath } = req.body;
    const currentPath = safePath(dirPath, basePath);

    if (!host || !sshPort || !username || !password || !fileName) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const sftp = new Client();
    try {
        await sftp.connect({
            host: host.trim(),
            port: Number(sshPort),
            username: username.trim(),
            password: password.trim(),
        });

        await sftp.delete(`${currentPath}/${fileName}`);
        res.json({ success: true, message: `File "${fileName}" deleted.` });
    } catch (err) {
        console.error('SFTP Delete File Error:', err.message);
        res.status(500).json({ error: err.message });
    } finally {
        await sftp.end();
    }
});

// POST /api/delete-folder - Recursively delete folder
app.post('/api/delete-folder', async (req, res) => {
    const { host, port: sshPort, username, password, currentPath: dirPath, basePath } = req.body;
    const targetPath = safePath(dirPath, basePath);

    if (!host || !sshPort || !username || !password) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const rootPath = basePath || '/home/u608833076/domains/theclubfarm.in/public_html/uploads';
    if (targetPath === rootPath) {
        return res.status(400).json({ error: 'Cannot delete the root directory.' });
    }

    const sftp = new Client();
    try {
        await sftp.connect({
            host: host.trim(),
            port: Number(sshPort),
            username: username.trim(),
            password: password.trim(),
        });

        await sftp.rmdir(targetPath, true);
        res.json({ success: true, message: 'Folder deleted successfully.' });
    } catch (err) {
        console.error('SFTP Delete Folder Error:', err.message);
        res.status(500).json({ error: err.message });
    } finally {
        await sftp.end();
    }
});

// ── Start server with auto port-conflict recovery ──
const server = app.listen(port, () => {
    console.log(`SFTP Server running at http://localhost:${port}`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.log(`⚠ Port ${port} is busy. Killing old process...`);
        const { execSync } = require('child_process');
        try {
            // Find and kill the process using port 3000
            const result = execSync(
                `netstat -ano | findstr :${port} | findstr LISTENING`,
                { encoding: 'utf-8' }
            );
            const lines = result.trim().split('\n');
            const pids = [...new Set(lines.map(l => l.trim().split(/\s+/).pop()))];
            for (const pid of pids) {
                try { execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' }); } catch (_) {}
            }
            console.log(`✓ Old process killed. Restarting on port ${port}...`);
            // Retry after a short delay
            setTimeout(() => {
                app.listen(port, () => {
                    console.log(`SFTP Server running at http://localhost:${port}`);
                });
            }, 1000);
        } catch (_) {
            console.error(`✕ Could not free port ${port}. Please close other terminals and retry.`);
            process.exit(1);
        }
    } else {
        console.error('Server error:', err);
        process.exit(1);
    }
});
