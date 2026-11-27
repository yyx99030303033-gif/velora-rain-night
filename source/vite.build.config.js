import config from './vite.config.js';

export default {
  ...config,
  base: './',
  plugins: config.plugins.filter(
    (plugin) => plugin.name !== 'vite:basic-ssl' && plugin.name !== 'three-inspector-extensions',
  ),
  build: { outDir: '../dist',
    emptyOutDir: true, assetsDir: 'assets', target: 'esnext', chunkSizeWarningLimit: 6000 },
};
