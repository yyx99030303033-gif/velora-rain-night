import config from './vite.config.js';
export default {
  ...config,
  plugins: config.plugins.filter(plugin => plugin.name !== 'vite:basic-ssl'),
  server: { ...config.server, https: false, host: '127.0.0.1', port: 5174, strictPort: true, open: false },
};
