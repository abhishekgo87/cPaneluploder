// ─────────────────────────────────────────────
// FTP Service — wraps basic-ftp
// Exposes uniform API matching sftpService
// ─────────────────────────────────────────────

const ftp = require('basic-ftp');

/**
 * Create a new FTP service instance
 * Each call returns a fresh connection wrapper
 */
function createFtpService() {
  const client = new ftp.Client();
  client.ftp.verbose = false;

  return {
    /**
     * Connect to FTP server
     */
    async connect({ host, port, username, password }) {
      await client.access({
        host: host.trim(),
        port: Number(port),
        user: username.trim(),
        password: password.trim(),
        secure: false,
      });
    },

    /**
     * List directory contents
     * @returns {{ folders: Array, files: Array }}
     */
    async list(dirPath) {
      const listing = await client.list(dirPath);
      const folders = [];
      const files = [];

      for (const item of listing) {
        if (item.name === '.' || item.name === '..' || item.name === '.htaccess') continue;

        if (item.type === ftp.FileType.Directory) {
          folders.push({ name: item.name, modifyTime: item.modifiedAt ? item.modifiedAt.getTime() : null });
        } else if (item.type === ftp.FileType.File) {
          files.push({ name: item.name, size: item.size, modifyTime: item.modifiedAt ? item.modifiedAt.getTime() : null });
        }
      }

      folders.sort((a, b) => a.name.localeCompare(b.name));
      files.sort((a, b) => a.name.localeCompare(b.name));

      return { folders, files };
    },

    /**
     * Upload a single file
     * @param {string} localPath - path to temp file on server
     * @param {string} remotePath - full remote destination path
     */
    async upload(localPath, remotePath) {
      // Ensure parent directory exists
      const parentDir = remotePath.substring(0, remotePath.lastIndexOf('/'));
      await client.ensureDir(parentDir);
      // ensureDir changes cwd, so use absolute path for upload
      const fs = require('fs');
      const readStream = fs.createReadStream(localPath);
      await client.uploadFrom(readStream, remotePath);
    },

    /**
     * Delete a single file
     */
    async remove(filePath) {
      await client.remove(filePath);
    },

    /**
     * Create a folder (recursive via ensureDir)
     */
    async createFolder(folderPath) {
      await client.ensureDir(folderPath);
    },

    /**
     * Delete a folder recursively
     */
    async removeFolder(folderPath) {
      await client.removeDir(folderPath);
    },

    /**
     * Close connection
     */
    async disconnect() {
      try {
        client.close();
      } catch (_) {
        // silently ignore disconnect errors
      }
    },
  };
}

module.exports = { createFtpService };
