const express = require('express');
const cors = require('cors');
const multer = require('multer');
const ftp = require('basic-ftp');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

// Set up middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Set up multer for handling multipart/form-data
const upload = multer({ dest: 'temp_uploads/' });

// We'll compute the domain dynamically per request

// POST /api/upload - Handle file uploads
app.post('/api/upload', upload.array('images'), async (req, res) => {
    const { host, user, port: ftpPort, password, folder, domain } = req.body;
    const files = req.files;
    
    // Default to 'uploads' if folder is empty
    const targetFolder = (folder && folder.trim() !== '') ? folder.trim() : 'uploads';
    // Use domain if provided, otherwise strip 'ftp.' from host as a fallback
    const domainUrl = (domain && domain.trim() !== '') ? domain.trim() : host.replace(/^ftp\./i, '');

    if (!host || !user || !ftpPort || !password || !files || files.length === 0) {
        // Clean up temp files
        if (files) {
            files.forEach(f => {
                try { fs.unlinkSync(f.path); } catch(e) {}
            });
        }
        return res.status(400).json({ error: 'Missing required credentials or files' });
    }

    const client = new ftp.Client();
    try {
        await client.access({
            host,
            user,
            password,
            port: parseInt(ftpPort, 10),
            secure: false // Change to true if FTPS is supported
        });

        // Navigate to public_html if it exists (some FTP logins land inside it directly)
        try {
            await client.cd('public_html');
        } catch (err) {
            console.log('Skipped cd public_html: Directory not found. Assuming we are already in the web root.');
        }

        // Ensure the target folder exists
        await client.ensureDir(targetFolder);

        const uploadedUrls = [];

        // Upload all files
        for (const file of files) {
            const remoteFileName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
            await client.uploadFrom(file.path, remoteFileName);
            
            // Generate public URL
            const fileUrl = `http://${domainUrl}/${targetFolder}/${remoteFileName}`;
            uploadedUrls.push(fileUrl);
        }

        res.json({ success: true, urls: uploadedUrls, folder: targetFolder });

    } catch (err) {
        console.error('FTP Error (Upload):', err);
        res.status(500).json({ error: err.message });
    } finally {
        client.close();
        // Clean up temp files
        files.forEach(f => {
            try { fs.unlinkSync(f.path); } catch (e) { /* ignore */ }
        });
    }
});

// POST /api/images - Fetch images from specific folder
app.post('/api/images', async (req, res) => {
    const { host, user, port: ftpPort, password, folder, domain } = req.body;
    const targetFolder = (folder && folder.trim() !== '') ? folder.trim() : 'uploads';
    const domainUrl = (domain && domain.trim() !== '') ? domain.trim() : host.replace(/^ftp\./i, '');

    if (!host || !user || !ftpPort || !password) {
        return res.status(400).json({ error: 'Missing required credentials' });
    }

    const client = new ftp.Client();
    try {
        await client.access({
            host,
            user,
            password,
            port: parseInt(ftpPort, 10),
            secure: false
        });

        // Try to navigate to public_html if it exists
        try {
            await client.cd('public_html');
        } catch (err) {
            // Ignore, we might already be in the web root
        }
        
        try {
            await client.cd(targetFolder);
        } catch (e) {
            // Folder might not exist yet
            return res.json({ success: true, urls: [], folder: targetFolder });
        }

        const fileList = await client.list();
        const urls = fileList
            .filter(f => f.isFile)
            .map(f => `http://${domainUrl}/${targetFolder}/${f.name}`);

        res.json({ success: true, urls, folder: targetFolder });

    } catch (err) {
        console.error('FTP Error (Fetch):', err);
        res.status(500).json({ error: err.message });
    } finally {
        client.close();
    }
});

// POST /api/delete-folder - Delete folder and all contents
app.post('/api/delete-folder', async (req, res) => {
    const { host, user, port: ftpPort, password, folder } = req.body;
    const targetFolder = (folder && folder.trim() !== '') ? folder.trim() : 'uploads';

    if (!host || !user || !ftpPort || !password) {
        return res.status(400).json({ error: 'Missing required credentials' });
    }

    const client = new ftp.Client();
    try {
        await client.access({
            host,
            user,
            password,
            port: parseInt(ftpPort, 10),
            secure: false
        });

        // Try to navigate to public_html if it exists
        try {
            await client.cd('public_html');
        } catch (err) {}
        
        try {
            await client.cd(targetFolder);
        } catch (e) {
            // Folder might not exist, nothing to delete
            return res.json({ success: true, message: 'Folder does not exist.', folder: targetFolder });
        }

        // We are inside the target folder. Clear everything in it.
        await client.clearWorkingDir();
        
        // Go up one level and remove the now-empty directory
        await client.cd('..');
        await client.removeDir(targetFolder);

        res.json({ success: true, message: `Folder and contents deleted successfully.`, folder: targetFolder });

    } catch (err) {
        console.error('FTP Error (Delete):', err);
        res.status(500).json({ error: err.message });
    } finally {
        client.close();
    }
});

// POST /api/delete-file - Delete specific file inside a folder
app.post('/api/delete-file', async (req, res) => {
    const { host, user, port: ftpPort, password, folder, fileName } = req.body;
    const targetFolder = (folder && folder.trim() !== '') ? folder.trim() : 'uploads';

    if (!host || !user || !ftpPort || !password || !fileName) {
        return res.status(400).json({ error: 'Missing required credentials or filename' });
    }

    const client = new ftp.Client();
    try {
        await client.access({
            host,
            user,
            password,
            port: parseInt(ftpPort, 10),
            secure: false
        });

        // Try to navigate to public_html if it exists
        try {
            await client.cd('public_html');
        } catch (err) {}
        
        await client.cd(targetFolder);

        // Delete the single file
        await client.remove(fileName);

        res.json({ success: true, message: `File deleted successfully.` });

    } catch (err) {
        console.error('FTP Error (Delete File):', err);
        res.status(500).json({ error: err.message });
    } finally {
        client.close();
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
