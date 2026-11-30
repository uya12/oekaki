'use strict';
/* =====================================================
   部屋番号でつなぐための中継サーバー（Render の Web Service で動かす）
   - ホストが「部屋を作る」と、4けたの部屋番号を返す
   - ゲストがその番号で「入る」と、2人のあいだで接続のための情報（WebRTC の接続コード）を受けわたす
   - つながったあとのゲームの通信は 2台の間で直接行う（このサーバーは通らない）
   環境変数：PORT（Render が決める）／ALLOWED_ORIGINS（つないでよいサイト。カンマ区切り。空ならどこからでも）
   ===================================================== */
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 10000;
const ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
const ROOM_TTL = 30 * 60 * 1000; // 部屋は30分で消える
const MAX_ROOMS = 2000, MAX_MSG = 300, MAX_JOIN_TRY = 8;
const rooms = new Map(); // 番号 → { host, guest, t }

const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') { // 起こす・動いているか確認する用
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
    res.end('ok'); return;
  }
  res.writeHead(404); res.end();
});
const wss = new WebSocketServer({
  server, path: '/ws', maxPayload: 64 * 1024,
  verifyClient: ({ origin }) => !ORIGINS.length || ORIGINS.includes(String(origin || '').replace(/\/+$/, ''))
});
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
function newCode() {
  for (let i = 0; i < 60; i++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!rooms.has(c)) return c; }
  return null;
}
function leave(ws) {
  const r = ws.room && rooms.get(ws.room); if (!r) return;
  if (r.host === ws) { send(r.guest, { t: 'left' }); rooms.delete(ws.room); if (r.guest) r.guest.room = null; }
  else if (r.guest === ws) { r.guest = null; send(r.host, { t: 'left' }); }
  ws.room = null;
}
wss.on('connection', ws => {
  ws.alive = true; ws.msgs = 0; ws.joins = 0;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', raw => {
    if (++ws.msgs > MAX_MSG) { ws.close(); return; }
    let m; try { m = JSON.parse(raw); } catch (_e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'create') {
      leave(ws);
      if (rooms.size >= MAX_ROOMS) { send(ws, { t: 'error', msg: 'いま混んでいます。少し待ってから、もう一度ためしてください。' }); return; }
      const c = newCode(); if (!c) { send(ws, { t: 'error', msg: '部屋を作れませんでした。もう一度ためしてください。' }); return; }
      rooms.set(c, { host: ws, guest: null, t: Date.now() }); ws.room = c;
      send(ws, { t: 'created', room: c });
    } else if (m.t === 'join') {
      if (++ws.joins > MAX_JOIN_TRY) { send(ws, { t: 'error', msg: '番号をまちがえすぎました。ページを開き直してください。' }); ws.close(); return; }
      leave(ws);
      const c = String(m.room || '').replace(/\D/g, '').slice(0, 4), r = rooms.get(c);
      if (!r) { send(ws, { t: 'error', msg: 'その番号の部屋が見つかりません。番号をたしかめてください。' }); return; }
      if (r.guest) { send(ws, { t: 'error', msg: 'その部屋には、もう相手が入っています。' }); return; }
      r.guest = ws; ws.room = c;
      send(ws, { t: 'joined', room: c }); send(r.host, { t: 'peer' });
    } else if (m.t === 'signal') {
      const r = ws.room && rooms.get(ws.room);
      if (!r || typeof m.data !== 'string' || m.data.length > 60000) return;
      send(r.host === ws ? r.guest : r.host, { t: 'signal', data: m.data });
    }
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => {});
});
// 切れた接続の片づけ・古い部屋の削除
setInterval(() => {
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch (_e) {} }
  const now = Date.now();
  for (const [c, r] of rooms) if (now - r.t > ROOM_TTL) { send(r.host, { t: 'error', msg: '部屋の時間切れです。もう一度部屋を作ってください。' }); send(r.guest, { t: 'left' }); rooms.delete(c); }
}, 30000).unref();
server.listen(PORT, () => console.log(`signal server: port ${PORT}${ORIGINS.length ? '（' + ORIGINS.join(', ') + ' からだけ）' : ''}`));
