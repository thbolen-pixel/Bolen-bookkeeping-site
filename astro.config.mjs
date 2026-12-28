import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://bolenbookkeeping.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
