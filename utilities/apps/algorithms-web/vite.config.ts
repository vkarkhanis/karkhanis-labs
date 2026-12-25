import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';

const app = fileURLToPath(new URL('.', import.meta.url));
const site = fileURLToPath(new URL('../../..', import.meta.url));

/** Serves the website's shared footer locally. When deployed, the site itself has these files. */
function siteFooter(): Plugin {
  const serve: Connect.NextHandleFunction = (request, response, next) => {
    const file = /^\/assets\/footer\/(footer\.(?:html|js))$/.exec(request.url ?? '')?.[1];
    if (!file) return next();
    readFile(`${site}/assets/footer/${file}`).then((body) => {
      response.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : 'text/html');
      response.end(body);
    }, next);
  };
  return {
    name: 'site-footer',
    configureServer: ({ middlewares }) => void middlewares.use(serve),
    configurePreviewServer: ({ middlewares }) => void middlewares.use(serve),
  };
}

export default defineConfig({
  base: '/algorithms/',
  appType: 'mpa',
  plugins: [react(), siteFooter()],
  build: {
    // The website publishes the repository root, so this puts the lessons at /algorithms.
    outDir: `${site}/algorithms`,
    emptyOutDir: true,
    // Every HTML file in this folder is a page.
    rolldownOptions: {
      input: readdirSync(app)
        .filter((file) => file.endsWith('.html'))
        .map((file) => `${app}/${file}`),
    },
  },
});
