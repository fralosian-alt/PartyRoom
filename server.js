'use strict';
/*
 * Na Ponta da Língua — servidor
 * Entrada HTTP estático + WebSocket. Os navegadores só exibem o estado e enviam ações.
 * Salas e lobby: server/core/. Regras dos jogos: server/games/.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const { handle, disconnect } = require('./server/core/router');
const { startCleanup } = require('./server/core/rooms');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

/* ---------------------------------------------------------------- HTTP */
const server = http.createServer((req, res) => {
  let url = '/';
  try {
    url = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end('ok');
  }
  if (url === '/' || url.startsWith('/sala/')) url = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, url));
  if (!file.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end();
  }
  // fs.readFile lança exceção síncrona (fora do callback) se o caminho tiver byte nulo
  if (file.includes('\0')) {
    res.writeHead(400);
    return res.end();
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Não encontrado');
    }
    const ext = path.extname(file);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ['.html', '.js', '.css'].includes(ext) ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(data);
  });
});

/* ---------------------------------------------------------------- WebSocket */
const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.ctx = null;
  ws.winStart = Date.now();
  ws.cnt = 0;
  ws.on('pong', () => (ws.isAlive = true));
  ws.on('message', (raw) => {
    const now = Date.now();
    if (now - ws.winStart > 1000) {
      ws.winStart = now;
      ws.cnt = 0;
    }
    if (++ws.cnt > 30) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    try {
      handle(ws, msg);
    } catch (e) {
      console.error('erro ao tratar mensagem', e);
    }
  });
  ws.on('close', () => disconnect(ws));
  ws.on('error', () => {});
});

// heartbeat: evita que proxies derrubem conexões ociosas
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {}
  }
}, 25000);

startCleanup();

server.listen(PORT, () => console.log(`Na Ponta da Língua rodando na porta ${PORT}`));

module.exports = { server };
