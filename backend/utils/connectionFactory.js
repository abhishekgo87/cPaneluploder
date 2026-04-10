// ─────────────────────────────────────────────
// Connection Factory
// Returns the correct service based on protocol
// ─────────────────────────────────────────────

const { createFtpService } = require('../services/ftpService');
const { createSftpService } = require('../services/sftpService');

/**
 * Create a service instance based on protocol
 * @param {string} protocol - 'ftp' or 'sftp'
 * @returns {object} service with connect/list/upload/remove/createFolder/removeFolder/disconnect
 */
function connectionFactory(protocol) {
  const proto = (protocol || 'sftp').toLowerCase().trim();

  if (proto === 'ftp') {
    return createFtpService();
  }

  return createSftpService();
}

module.exports = connectionFactory;
