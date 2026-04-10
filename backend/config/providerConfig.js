// ─────────────────────────────────────────────
// Provider Configuration
// Add new providers here as needed
// ─────────────────────────────────────────────

const providers = {
  hostinger: {
    name: 'Hostinger',
    defaultProtocol: 'sftp',
    defaultPort: 22,
    defaultPath: '/home/u608833076/domains/theclubfarm.in/public_html/uploads',
  },
  godaddy: {
    name: 'GoDaddy',
    defaultProtocol: 'sftp',
    defaultPort: 22,
    defaultPath: '/home/afpsx7bu0o7r/public_html/brijvrindafarms.in/uploads',
  },
  // future: {
  //   name: 'Future Provider',
  //   defaultProtocol: 'sftp',
  //   defaultPort: 22,
  //   defaultPath: '/var/www/html',
  // },
};

/**
 * Get provider config by name
 * @param {string} providerName - e.g. 'godaddy', 'hostinger'
 * @returns {object|null}
 */
function getProviderConfig(providerName) {
  const key = (providerName || '').toLowerCase().trim();
  return providers[key] || null;
}

/**
 * Get default path for a provider
 * @param {string} providerName
 * @returns {string}
 */
function getDefaultPath(providerName) {
  const config = getProviderConfig(providerName);
  return config ? config.defaultPath : '/';
}

/**
 * Get all available provider names
 * @returns {string[]}
 */
function getProviderNames() {
  return Object.keys(providers);
}

module.exports = {
  providers,
  getProviderConfig,
  getDefaultPath,
  getProviderNames,
};
