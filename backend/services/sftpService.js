// ─────────────────────────────────────────────
// SFTP Service — wraps ssh2-sftp-client
// Exposes uniform API matching ftpService
// ─────────────────────────────────────────────

const Client = require('ssh2-sftp-client');

/**
 * Create a new SFTP service instance
 * Each call returns a fresh connection wrapper
 */
function createSftpService() {
  const sftp = new Client();

  return {
    /**
     * Connect to SFTP server
     */
    async connect({ host, port, username, password }) {
      await sftp.connect({
        host: host.trim(),
        port: Number(port),
        username: username.trim(),
        password: password.trim(),
        readyTimeout: 10000,
      });
    },

    /**
     * List directory contents
     * @returns {{ folders: Array, files: Array }}
     */
    async list(dirPath) {
      const listing = await sftp.list(dirPath);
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
      const exists = await sftp.exists(parentDir);
      if (!exists) {
        await sftp.mkdir(parentDir, true);
      }
      await sftp.put(localPath, remotePath);
    },

    /**
     * Delete a single file
     */
    async remove(filePath) {
      await sftp.delete(filePath);
    },

    /**
     * Create a folder (recursive)
     */
    async createFolder(folderPath) {
      await sftp.mkdir(folderPath, true);
    },

    /**
     * Delete a folder recursively
     */
    async removeFolder(folderPath) {
      await sftp.rmdir(folderPath, true);
    },

    /**
     * Close connection
     */
    async disconnect() {
      try {
        await sftp.end();
      } catch (_) {
        // silently ignore disconnect errors
      }
    },
  };
}

module.exports = { createSftpService };
