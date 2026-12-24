/*
 * Local server for the site and the API. No dependencies.
 *
 *   npm start            http://localhost:3000
 *   PORT=8080 npm start
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const API = { decide: '../api/decide.js', check: '../api/check.js', templates: '../api/templates.js', mcp: '../api/mcp.js' };
const PAGES = new Set(['index', 'playground', 'scam-check', 'docs', 'changelog']);
const SCRIPTS = new Set(['pg-core.js', 'scam.js', 'site.js']);

const server = http.createServer(async (req, res) => {
  const name = req.url.split('?')[0].replace(/^\/+|\/+$/g, '');
  if (name.startsWith('api/')) {
    const file = Object.prototype.hasOwnProperty.call(API, name.slice(4)) && API[name.slice(4)];
    if (file) return require(file)(req, res);
  }
  const page = name.replace(/\.html$/, '') || 'index';
  const file = PAGES.has(page) ? page + '.html' : SCRIPTS.has(name) ? name : null;
  if (!file) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(file)]);
  fs.createReadStream(path.join(ROOT, file)).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => console.log(`Unbait is running at http://localhost:${PORT}`));
