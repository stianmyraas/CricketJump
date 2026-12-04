const http = require('node:http');
const { createReadStream } = require('node:fs');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { NinjaLeaderboard: scores } = require('./leaderboard.js');

const assets = new Set([
  'index.html', 'style.css', 'levels.js', 'expedition.js', 'origin.js', 'materials.js',
  'physics.js', 'spider.js', 'combat.js', 'ramparts.js', 'arcade.js', 'leaderboard.js', 'progress.js', 'art.js', 'cartography.js', 'game.js'
]);
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript' };

function createServer({ database = ':memory:', allowedOrigin } = {}) {
  const db = new DatabaseSync(database);
  db.exec(`
    CREATE TABLE IF NOT EXISTS scores (
      id TEXT PRIMARY KEY, version TEXT NOT NULL, name TEXT NOT NULL,
      time_ms INTEGER NOT NULL, created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS leaderboard_rank ON scores(version, time_ms, created_at, id);
  `);
  const leaderboard = db.prepare(`
    SELECT name, time_ms AS timeMs FROM scores WHERE version = ?
    ORDER BY time_ms, created_at, id LIMIT 20
  `);
  const find = db.prepare('SELECT name, time_ms AS timeMs FROM scores WHERE id = ?');
  const insert = db.prepare('INSERT INTO scores (id, version, name, time_ms, created_at) VALUES (?, ?, ?, ?, ?)');

  const server = http.createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    const path = request.url.split('?', 1)[0];
    if (path !== '/api/leaderboard') {
      const asset = path === '/' ? 'index.html' : path.slice(1);
      if (request.method !== 'GET' || !assets.has(asset)) {
        response.writeHead(404).end();
        return;
      }
      response.setHeader('Content-Type', types[asset.split('.').pop()] + '; charset=utf-8');
      response.setHeader('Cache-Control', 'no-cache');
      const file = createReadStream(join(__dirname, asset));
      file.on('error', () => response.destroy());
      file.pipe(response);
      return;
    }

    function send(status, payload) {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(payload));
    }

    if (allowedOrigin && request.headers.origin === allowedOrigin) {
      response.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      response.setHeader('Vary', 'Origin');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (request.method === 'OPTIONS') {
      response.writeHead(204).end();
      return;
    }
    if (request.method === 'GET') {
      send(200, { entries: leaderboard.all(scores.version) });
      return;
    }
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'GET, POST, OPTIONS');
      send(405, { error: 'Method not allowed.' });
      return;
    }
    if (request.headers['content-type']?.split(';', 1)[0] !== 'application/json') {
      send(415, { error: 'Send a JSON result.' });
      return;
    }

    let value;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 2048) {
          send(413, { error: 'Result is too large.' });
          return;
        }
        chunks.push(chunk);
      }
      value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      send(400, { error: 'Invalid result.' });
      return;
    }

    const entry = scores.entry(value);
    if (!entry) {
      send(400, { error: 'Invalid name or completion time.' });
      return;
    }
    const existing = find.get(entry.id);
    if (existing) {
      if (existing.name === entry.name && existing.timeMs === entry.timeMs) send(200, { saved: true });
      else send(409, { error: 'This run already has a score.' });
      return;
    }
    try {
      insert.run(entry.id, entry.version, entry.name, entry.timeMs, Date.now());
      send(201, { saved: true });
    } catch {
      send(503, { error: 'Scores are temporarily unavailable.' });
    }
  });
  server.on('close', () => db.close());
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8000);
  const host = process.env.HOST || '127.0.0.1';
  createServer({
    database: process.env.LEADERBOARD_DB || join(__dirname, 'leaderboard.sqlite'),
    allowedOrigin: process.env.LEADERBOARD_ORIGIN
  }).listen(port, host, () => console.log(`Ordinary Cricket is listening on http://${host}:${port}`));
}

module.exports = { createServer };
