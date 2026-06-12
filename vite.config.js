import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

const palettePath = path.resolve(__dirname, 'palette.json');

function paletteApiPlugin() {
  return {
    name: 'palette-api',
    configureServer(server) {
      server.middlewares.use('/api/palette', (req, res, next) => {
        if (req.url !== '' && req.url !== '/') return next();

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('X-Palette-Mode', 'local');

        if (req.method === 'GET') {
          try {
            const data = fs.readFileSync(palettePath, 'utf-8');
            res.statusCode = 200;
            res.end(data);
          } catch {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'palette.json not found' }));
          }
          return;
        }

        if (req.method === 'PUT') {
          let body = '';
          req.on('data', (chunk) => { body += chunk; });
          req.on('end', () => {
            try {
              JSON.parse(body);
              fs.writeFileSync(palettePath, body, 'utf-8');
              res.statusCode = 200;
              res.end(JSON.stringify({ ok: true }));
            } catch (err) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: 'Method not allowed' }));
      });
    },
  };
}

export default defineConfig({
  plugins: [paletteApiPlugin()],
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
  },
});
