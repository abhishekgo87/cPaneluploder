// ─────────────────────────────────────────────
// Hosting Controller
// Protocol-independent routes for all providers
// ─────────────────────────────────────────────

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const connectionFactory = require('../utils/connectionFactory');
const { getDefaultPath, getProviderConfig, getProviderNames } = require('../config/providerConfig');

const router = express.Router();
const upload = multer({ dest: path.join(__dirname, '..', 'temp_uploads') });

// ─── Helpers ────────────────────────────────

/**
 * Format error messages into user-friendly text
 */
function formatError(err) {
  const msg = (err.message || '').toLowerCase();

  if (msg.includes('authentication') || msg.includes('auth') || msg.includes('login') || msg.includes('password')) {
    return 'Invalid credentials. Please check your username and password.';
  }
  if (msg.includes('econnrefused') || msg.includes('connect') && msg.includes('refused')) {
    return 'Connection refused. Please check the host and port.';
  }
  if (msg.includes('timeout') || msg.includes('timed out')) {
    return 'Connection timed out. The server took too long to respond.';
  }
  if (msg.includes('enotfound') || msg.includes('getaddrinfo')) {
    return 'Host not found. Please check the hostname.';
  }
  if (msg.includes('permission') || msg.includes('denied') || msg.includes('forbidden')) {
    return 'Permission denied. You do not have access to this resource.';
  }
  if (msg.includes('no such file') || msg.includes('not found') || msg.includes('enoent')) {
    return 'Path not found. The requested directory does not exist.';
  }
  if (msg.includes('econnreset')) {
    return 'Connection was reset by the server. Please try again.';
  }

  return err.message || 'An unexpected error occurred.';
}

/**
 * Build a success response
 */
function successResponse(data) {
  return { success: true, ...data };
}

/**
 * Build an error response
 */
function errorResponse(err, statusCode = 500) {
  return { statusCode, body: { success: false, error: formatError(err) } };
}

/**
 * Validate required fields from request body
 */
function validateCredentials({ host, port, username, password }) {
  if (!host || !port || !username || !password) {
    return 'Missing required credentials (host, port, username, password).';
  }
  return null;
}

/**
 * Keep path inside basePath boundary
 */
function safePath(requestedPath, basePath) {
  const defaultBase = basePath || '/';
  const cleaned = (requestedPath || defaultBase).replace(/\\/g, '/');
  if (!cleaned.startsWith(defaultBase)) {
    return defaultBase;
  }
  return cleaned;
}

/**
 * Extract common fields from request body
 */
function extractCredentials(body) {
  return {
    host: body.host,
    port: body.port,
    username: body.username,
    password: body.password,
  };
}

// ─── Routes ─────────────────────────────────

/**
 * GET /api/hosting/providers
 * Returns list of available providers and their config
 */
router.get('/providers', (req, res) => {
  const names = getProviderNames();
  const list = names.map(name => ({
    key: name,
    ...getProviderConfig(name),
  }));
  res.json(successResponse({ providers: list }));
});

/**
 * POST /api/hosting/connect
 * Test connection and return base path
 */
router.post('/connect', async (req, res) => {
  const { protocol, provider } = req.body;
  const creds = extractCredentials(req.body);
  const validationError = validateCredentials(creds);

  if (validationError) {
    return res.status(400).json({ success: false, error: validationError });
  }

  const basePath = req.body.path || getDefaultPath(provider);
  const service = connectionFactory(protocol);

  try {
    await service.connect(creds);
    res.json(successResponse({ basePath }));
  } catch (err) {
    console.error(`[${protocol?.toUpperCase()}] Connect Error:`, err.message);
    const { statusCode, body } = errorResponse(err);
    res.status(statusCode).json(body);
  } finally {
    await service.disconnect();
  }
});

/**
 * POST /api/hosting/list
 * List folder contents
 */
router.post('/list', async (req, res) => {
  const { protocol, provider } = req.body;
  const creds = extractCredentials(req.body);
  const validationError = validateCredentials(creds);

  if (validationError) {
    return res.status(400).json({ success: false, error: validationError });
  }

  const basePath = req.body.basePath || getDefaultPath(provider);
  const currentPath = safePath(req.body.path, basePath);
  const service = connectionFactory(protocol);

  try {
    await service.connect(creds);
    const { folders, files } = await service.list(currentPath);
    res.json(successResponse({ currentPath, folders, files }));
  } catch (err) {
    console.error(`[${protocol?.toUpperCase()}] List Error:`, err.message);
    const { statusCode, body } = errorResponse(err);
    res.status(statusCode).json(body);
  } finally {
    await service.disconnect();
  }
});

/**
 * POST /api/hosting/upload
 * Upload files to current folder
 */
router.post('/upload', upload.array('files'), async (req, res) => {
  const { protocol, provider } = req.body;
  const creds = extractCredentials(req.body);
  const validationError = validateCredentials(creds);
  const uploadedFiles = req.files;

  if (validationError || !uploadedFiles || uploadedFiles.length === 0) {
    // Cleanup temp files
    if (uploadedFiles) {
      uploadedFiles.forEach(f => { try { fs.unlinkSync(f.path); } catch (_) {} });
    }
    return res.status(400).json({ success: false, error: validationError || 'No files selected for upload.' });
  }

  const basePath = req.body.basePath || getDefaultPath(provider);
  const currentPath = safePath(req.body.currentPath, basePath);
  const service = connectionFactory(protocol);

  try {
    await service.connect(creds);

    const uploaded = [];
    for (const file of uploadedFiles) {
      const remoteFileName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
      const remotePath = `${currentPath}/${remoteFileName}`;
      await service.upload(file.path, remotePath);
      uploaded.push({ name: remoteFileName, remotePath });
    }

    res.json(successResponse({ uploaded, currentPath }));
  } catch (err) {
    console.error(`[${protocol?.toUpperCase()}] Upload Error:`, err.message);
    const { statusCode, body } = errorResponse(err);
    res.status(statusCode).json(body);
  } finally {
    await service.disconnect();
    // Always cleanup temp files
    if (uploadedFiles) {
      uploadedFiles.forEach(f => { try { fs.unlinkSync(f.path); } catch (_) {} });
    }
  }
});

/**
 * POST /api/hosting/create-folder
 * Create a new folder
 */
router.post('/create-folder', async (req, res) => {
  const { protocol, provider, folderName } = req.body;
  const creds = extractCredentials(req.body);
  const validationError = validateCredentials(creds);

  if (validationError) {
    return res.status(400).json({ success: false, error: validationError });
  }

  if (!folderName) {
    return res.status(400).json({ success: false, error: 'Folder name is required.' });
  }

  const cleanName = folderName.trim().replace(/[^a-zA-Z0-9_\-. ]/g, '');
  if (!cleanName) {
    return res.status(400).json({ success: false, error: 'Invalid folder name.' });
  }

  const basePath = req.body.basePath || getDefaultPath(provider);
  const currentPath = safePath(req.body.currentPath, basePath);
  const newPath = `${currentPath}/${cleanName}`;
  const service = connectionFactory(protocol);

  try {
    await service.connect(creds);
    await service.createFolder(newPath);
    res.json(successResponse({ message: `Folder "${cleanName}" created.`, newPath }));
  } catch (err) {
    console.error(`[${protocol?.toUpperCase()}] Create Folder Error:`, err.message);
    const { statusCode, body } = errorResponse(err);
    res.status(statusCode).json(body);
  } finally {
    await service.disconnect();
  }
});

/**
 * POST /api/hosting/delete-file
 * Delete a single file
 */
router.post('/delete-file', async (req, res) => {
  const { protocol, provider, fileName } = req.body;
  const creds = extractCredentials(req.body);
  const validationError = validateCredentials(creds);

  if (validationError) {
    return res.status(400).json({ success: false, error: validationError });
  }

  if (!fileName) {
    return res.status(400).json({ success: false, error: 'File name is required.' });
  }

  const basePath = req.body.basePath || getDefaultPath(provider);
  const currentPath = safePath(req.body.currentPath, basePath);
  const filePath = `${currentPath}/${fileName}`;
  const service = connectionFactory(protocol);

  try {
    await service.connect(creds);
    await service.remove(filePath);
    res.json(successResponse({ message: `File "${fileName}" deleted.` }));
  } catch (err) {
    console.error(`[${protocol?.toUpperCase()}] Delete File Error:`, err.message);
    const { statusCode, body } = errorResponse(err);
    res.status(statusCode).json(body);
  } finally {
    await service.disconnect();
  }
});

/**
 * POST /api/hosting/delete-folder
 * Delete a folder recursively
 */
router.post('/delete-folder', async (req, res) => {
  const { protocol, provider } = req.body;
  const creds = extractCredentials(req.body);
  const validationError = validateCredentials(creds);

  if (validationError) {
    return res.status(400).json({ success: false, error: validationError });
  }

  const basePath = req.body.basePath || getDefaultPath(provider);
  const targetPath = safePath(req.body.currentPath, basePath);

  // Prevent deleting the root directory
  if (targetPath === basePath) {
    return res.status(400).json({ success: false, error: 'Cannot delete the root directory.' });
  }

  const service = connectionFactory(protocol);

  try {
    await service.connect(creds);
    await service.removeFolder(targetPath);
    res.json(successResponse({ message: 'Folder deleted successfully.' }));
  } catch (err) {
    console.error(`[${protocol?.toUpperCase()}] Delete Folder Error:`, err.message);
    const { statusCode, body } = errorResponse(err);
    res.status(statusCode).json(body);
  } finally {
    await service.disconnect();
  }
});

module.exports = router;
