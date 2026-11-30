'use strict';

/* =====================================================
   ふしぎのマスのイラスト（ノートにかいたラクガキ風）
   drawEventArt(ctx, id, W, H)：ctx は W×H の大きさとして描く
   ===================================================== */
function drawEventArt(ctx, id, W, H) {
  const x = ctx, INK = '#24252b', t = (typeof tick === 'number' ? tick : 0);
  const S = Math.min(W / 240, H / 150); // 240×150 を基準にした大きさ
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  x.fillStyle = '#f7f9fc'; x.fillRect(0, 0, W, H);
  x.translate(W / 2 - 120 * S, H / 2 - 75 * S); x.scale(S, S); // ここから 240×150 の座標
  const P = (...pts) => { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); };
  const fs = (fill, lw = 2.4) => { if (fill) { x.fillStyle = fill; x.fill(); } x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); };
  const circ = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); };
  const ell = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); };
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const spark = (cx, cy, r, col = '#ffd23f') => { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, q = k % 2 ? r * 0.4 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fillStyle = col; x.fill(); };
  const face = (cx, cy, r, col, mood = 'smile') => { // ラクガキのキャラ（丸い顔と足）
    P(cx - r * 0.35, cy + r * 0.9, cx - r * 0.45, cy + r * 1.6); P(cx + r * 0.35, cy + r * 0.9, cx + r * 0.45, cy + r * 1.6); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke();
    P(cx - r * 0.35, cy + r * 0.9, cx - r * 0.45, cy + r * 1.6); x.stroke();
    circ(cx, cy, r); fs('#fff', 3); circ(cx, cy, r - 3); x.strokeStyle = col; x.lineWidth = 3; x.stroke();
    x.fillStyle = INK; circ(cx - r * 0.33, cy - r * 0.12, r * 0.1); x.fill(); circ(cx + r * 0.33, cy - r * 0.12, r * 0.1); x.fill();
    x.beginPath();
    if (mood === 'smile') x.arc(cx, cy + r * 0.12, r * 0.35, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood === 'sad') x.arc(cx, cy + r * 0.55, r * 0.3, 1.15 * Math.PI, 1.85 * Math.PI);
    else { x.moveTo(cx - r * 0.25, cy + r * 0.35); x.lineTo(cx + r * 0.25, cy + r * 0.35); }
    x.strokeStyle = INK; x.lineWidth = 2; x.stroke();
  };
  const card = (cx, cy, rot, col = '#fff') => { x.save(); x.translate(cx, cy); x.rotate(rot); rr(-14, -19, 28, 38, 4); fs(col, 2.2); rr(-9, -13, 18, 14, 2); fs('#d6e2f1', 1.4); x.restore(); };
  const cloud = (list, fill = '#fff', lw = 5) => { // まるの集まり。中の線は見せない
    const path = () => { x.beginPath(); for (const [cx, cy, r] of list) { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, Math.PI * 2); } };
    if (lw) { path(); x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); } path(); x.fillStyle = fill; x.fill();
  };
  /* ---- 背景：イベントごとの場所を書きこむ（枠いっぱいにぬる） ---- */
  let seed = 7; for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; // いつも同じ並びになる乱数
  const LX = -60, RX = 300, TOP = -40, BOT = 190;
  const grad = (stops, y0 = TOP, y1 = 128) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  const sky = stops => { x.fillStyle = grad(stops); x.fillRect(LX, TOP, RX - LX, BOT - TOP); };
  const soft = (a = 0.35) => `rgba(36,37,43,${a})`;
  const glow = (gx, gy, r, col) => { const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2); };
  const hills = (base, amp, n, fill, line = soft(0.3)) => { x.beginPath(); x.moveTo(LX, BOT); x.lineTo(LX, base); const w = (RX - LX) / n; for (let i = 0; i < n; i++) { const x0 = LX + i * w; x.quadraticCurveTo(x0 + w / 2, base - amp * (0.6 + rnd() * 0.8), x0 + w, base); } x.lineTo(RX, BOT); x.closePath(); x.fillStyle = fill; x.fill(); x.strokeStyle = line; x.lineWidth = 2; x.stroke(); };
  const sun = (sx, sy, r = 13) => { glow(sx, sy, r * 3, 'rgba(255,240,160,0.75)'); circ(sx, sy, r); fs('#ffe066', 2); };
  const stars = (n, y1 = 90) => { for (let k = 0; k < n; k++) { const sx = rnd() * 240, sy = rnd() * y1, r = 0.8 + rnd() * 1.4; x.fillStyle = `rgba(255,250,220,${0.5 + rnd() * 0.5})`; circ(sx, sy, r); x.fill(); } spark(rnd() * 240, 10 + rnd() * 30, 4, '#fff6c8'); };
  const tree = (tx, ty, s, leaf = '#6fbf73', trunk = '#9a6b45') => { rr(tx - 2.5 * s, ty - 18 * s, 5 * s, 18 * s, 1.5 * s); x.fillStyle = trunk; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.4; x.stroke(); cloud([[tx, ty - 27 * s, 10 * s], [tx - 8 * s, ty - 20 * s, 7.5 * s], [tx + 8 * s, ty - 20 * s, 7.5 * s]], leaf, 3); };
  const floorFill = (y, top, bottom) => { x.fillStyle = grad([top, bottom], y, BOT); x.fillRect(LX, y, RX - LX, BOT - y); };
  const groundLine = y => { P(LX, y, RX, y); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke(); };
  const grass = (y, col, dark, flowers = 9) => {
    floorFill(y, col, dark); groundLine(y);
    x.strokeStyle = dark; x.lineWidth = 1.5;
    for (let k = 0; k < 28; k++) { const gx = rnd() * 260 - 10, gy = y + 5 + rnd() * 22; P(gx - 3, gy - 4, gx, gy, gx + 3, gy - 5); x.stroke(); }
    for (let k = 0; k < 18; k++) { const gx = rnd() * 260 - 10; P(gx - 2, y + 1, gx, y - 4 - rnd() * 3, gx + 2, y + 1); x.stroke(); }
    for (let k = 0; k < flowers; k++) { const fx = rnd() * 240, fy = y + 7 + rnd() * 16; x.fillStyle = ['#fff', '#ffc2d4', '#ffe58a'][k % 3]; for (let a = 0; a < 5; a++) { circ(fx + Math.cos(a * 1.26) * 2.3, fy + Math.sin(a * 1.26) * 2.3, 1.7); x.fill(); } x.fillStyle = '#f2a65a'; circ(fx, fy, 1.2); x.fill(); }
  };
  const mushroom = (mx, my, s = 1) => { rr(mx - 2.5 * s, my - 7 * s, 5 * s, 7 * s, 2); fs('#fff4dc', 1.4); x.beginPath(); x.ellipse(mx, my - 7 * s, 7 * s, 6 * s, 0, Math.PI, 0); x.closePath(); fs('#e8305f', 1.6); x.fillStyle = '#fff'; circ(mx - 3 * s, my - 10 * s, 1.3 * s); x.fill(); circ(mx + 2.5 * s, my - 9 * s, 1.1 * s); x.fill(); };
  const SCENE = { inkpool: 'meadow', dropped: 'meadow', rope: 'meadow', catch: 'meadow', spring: 'forest', lost: 'forest', vending: 'dusk', thief: 'night', sharpener: 'room', mirror: 'room', bookstore: 'shop', nap: 'sky', dice: 'sky', cursedbox: 'cave', eraserbite: 'cave', swamp: 'swamp', trap: 'swamp', cups: 'castle', guard: 'castle', simon: 'castle', taiko: 'festival',
    picnic: 'meadow', rainbow: 'sky', crayon: 'room', fairy: 'forest', star: 'night', bell: 'dusk', stamp: 'town', onsen: 'valley', omikuji: 'festival', janken: 'castle', bridge: 'valley', painter: 'town', well: 'forest', dojo: 'dojo', doors: 'castle', ghost: 'night', merchant: 'dusk', cake: 'room', favor: 'valley', capsule: 'meadow',
    tug: 'beach', whack: 'meadow', stack: 'room', sheet: 'rainy', rain: 'rainy', maze: 'cave', sleepy: 'meadow', forget: 'swamp', storm: 'valley' };
  const kind = SCENE[id] || 'meadow';
  let groundFn = y => grass(y, '#93d06f', '#5fa54a');
  if (kind === 'meadow') {
    sky(['#8fcdf9', '#cfeaff', '#f2faff']); sun(208, 24);
    cloud([[30, 26, 7], [40, 21, 9], [52, 26, 6]], '#fff', 3); cloud([[140, 14, 6], [150, 10, 8], [161, 15, 6]], '#fff', 3);
    hills(100, 26, 3, '#c9e8b4'); for (let k = 0; k < 6; k++) tree(10 + k * 42 + rnd() * 16, 104 + rnd() * 4, 0.45, '#a6d78e', '#a98a6a');
    hills(114, 14, 4, '#a9da8f');
    // 柵
    x.strokeStyle = '#a07a52'; x.lineWidth = 2; for (let k = 0; k < 5; k++) { P(4 + k * 11, 128, 4 + k * 11, 112); x.stroke(); } P(0, 116, 50, 116); x.stroke(); P(0, 122, 50, 122); x.stroke();
  } else if (kind === 'forest') {
    sky(['#a9d39a', '#d3eabf', '#ecf5dc']);
    for (let k = 0; k < 10; k++) { const tx = -20 + k * 28 + rnd() * 12, w = 5 + rnd() * 6; x.fillStyle = 'rgba(96,140,88,0.28)'; x.fillRect(tx - w / 2, -40, w, 170); }
    x.save(); x.globalAlpha = 0.3; x.fillStyle = '#fffbe0'; for (const [a, b] of [[54, 80], [124, 142], [176, 190]]) { P(a, -40, b, -40, b + 46, 130, a + 30, 130); x.fill(); } x.restore();
    for (const [tx, w] of [[6, 20], [38, 10], [206, 13], [236, 22]]) {
      P(tx - w / 2, -40, tx + w / 2, -40, tx + w / 2, 120, tx + w / 2 + 5, 129, tx - w / 2 - 5, 129, tx - w / 2, 120); x.closePath(); fs('#8a6a4a', 2);
      x.strokeStyle = 'rgba(60,40,24,0.45)'; x.lineWidth = 1.3; for (let k = 0; k < 4; k++) { const by = 20 + rnd() * 90, bx = tx - w / 4 + rnd() * w / 2; P(bx, by, bx + 1, by + 8 + rnd() * 6); x.stroke(); }
    }
    const top = []; for (let k = -1; k < 12; k++) top.push([k * 24 + rnd() * 8, -4 + rnd() * 12, 16 + rnd() * 9]);
    cloud(top, '#5fa65c', 4); const hi = top.filter((_, i) => i % 2).map(([cx, cy, r]) => [cx - 3, cy - 4, r * 0.55]); x.save(); x.globalAlpha = 0.35; cloud(hi, '#9fd38a', 0); x.restore();
    groundFn = y => { grass(y, '#86c06a', '#4f8f45', 4); mushroom(20, y + 12, 1.1); mushroom(30, y + 15, 0.8); mushroom(222, y + 14, 1); for (const fx of [52, 196]) for (let a = -2; a <= 2; a++) { x.strokeStyle = '#3f7d3a'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(fx, y + 6); x.quadraticCurveTo(fx + a * 5, y - 6, fx + a * 9, y - 4 + Math.abs(a) * 2); x.stroke(); } };
  } else if (kind === 'dusk' || kind === 'night') {
    const night = kind === 'night';
    sky(night ? ['#1d2558', '#353a7a', '#5a559c'] : ['#5f62c0', '#d88ab5', '#ffc48a']);
    if (night) { stars(26); circ(204, 26, 12); fs('#fff4c2', 2); x.fillStyle = 'rgba(200,190,140,0.5)'; circ(200, 23, 2.5); x.fill(); circ(207, 30, 2); x.fill(); }
    else { glow(46, 100, 60, 'rgba(255,210,140,0.8)'); circ(46, 104, 20); fs('#ffa66b', 2); for (const [cx, cy] of [[150, 30], [190, 46]]) cloud([[cx, cy, 6], [cx + 9, cy - 3, 7], [cx + 18, cy, 5]], '#f6b9cc', 3); }
    let bx = -12;
    while (bx < 250) { const w = 24 + rnd() * 18, h = 30 + rnd() * 42, by = 128 - h; x.beginPath(); x.moveTo(bx, 128); x.lineTo(bx, by); if (rnd() < 0.45) { x.lineTo(bx + w / 2, by - 12); } x.lineTo(bx + w, by); x.lineTo(bx + w, 128); x.closePath(); fs(night ? '#363b70' : '#7a5f9c', 1.6);
      for (let wy = by + 7; wy < 120; wy += 12) for (let wx = bx + 5; wx < bx + w - 6; wx += 9) { x.fillStyle = rnd() < 0.45 ? '#ffe58a' : night ? '#262a55' : '#62498a'; x.fillRect(wx, wy, 5, 6); }
      bx += w + 2 + rnd() * 6; }
    const lx = night ? 30 : 214; glow(lx, 56, 34, 'rgba(255,230,140,0.75)'); rr(lx - 2, 56, 4, 72, 2); fs('#4a4d6b', 1.6); rr(lx - 8, 48, 16, 12, 4); fs('#ffe58a', 2);
    groundFn = y => { floorFill(y, night ? '#6a6893' : '#b7a9c4', night ? '#47466e' : '#8d7fa6'); x.fillStyle = night ? '#7f7da6' : '#cdbfd8'; x.fillRect(LX, y, RX - LX, 5); groundLine(y); P(LX, y + 5, RX, y + 5); x.strokeStyle = soft(0.35); x.lineWidth = 1.4; x.stroke(); x.strokeStyle = soft(0.18); for (let k = -6; k <= 6; k++) { P(120 + k * 22, y + 5, 120 + k * 40, BOT); x.stroke(); } P(LX, y + 15, RX, y + 15); x.stroke(); };
  } else if (kind === 'room') {
    x.fillStyle = '#fbeed6'; x.fillRect(LX, TOP, RX - LX, 170); x.fillStyle = '#f4dfbb'; for (let i = -40; i < 280; i += 20) x.fillRect(i, TOP, 8, 170);
    x.fillStyle = '#e2bf8e'; x.fillRect(LX, 96, RX - LX, 32); P(LX, 96, RX, 96); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.strokeStyle = 'rgba(122,82,54,0.35)'; x.lineWidth = 1.2; for (let i = -40; i < 280; i += 16) { P(i, 98, i, 128); x.stroke(); }
    rr(14, 18, 52, 56, 3); x.fillStyle = grad(['#8fcdf9', '#e6f5ff'], 18, 74); x.fill(); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke(); cloud([[30, 40, 5], [37, 37, 6], [45, 40, 4]], '#fff', 2.5); P(40, 18, 40, 74); x.stroke(); P(14, 46, 66, 46); x.stroke();
    for (const [cx0, s] of [[8, 1], [72, -1]]) { x.beginPath(); x.moveTo(cx0, 12); x.quadraticCurveTo(cx0 + s * 12, 50, cx0 + s * 2, 84); x.lineTo(cx0 - s * 6, 84); x.lineTo(cx0 - s * 6, 12); x.closePath(); fs('#f7a9bf', 2); }
    rr(2, 10, 76, 5, 2); fs('#c99a68', 1.8);
    if (id === 'sharpener') { rr(200, 26, 30, 24, 2); fs('#fff', 2); x.strokeStyle = '#5b8def'; x.lineWidth = 2; x.beginPath(); x.moveTo(205, 44); x.quadraticCurveTo(212, 30, 218, 42); x.quadraticCurveTo(222, 48, 226, 32); x.stroke(); rr(196, 64, 40, 4, 1); fs('#c99a68', 1.6); for (const [px, c] of [[204, '#e8305f'], [214, '#5b8def'], [224, '#33b06a']]) { rr(px - 3, 50, 6, 14, 1); fs(c, 1.4); } }
    else { rr(212, 100, 18, 22, 3); fs('#e8925a', 1.8); for (const a of [-0.6, 0, 0.6]) { x.save(); x.translate(221, 100); x.rotate(a); ell(0, -12, 5, 11); fs('#6fbf73', 1.6); x.restore(); } }
    groundFn = y => { floorFill(y, '#d4a167', '#b07f47'); groundLine(y); x.strokeStyle = 'rgba(90,55,25,0.35)'; x.lineWidth = 1.3; for (const dy of [9, 21, 36]) { P(LX, y + dy, RX, y + dy); x.stroke(); } for (let k = 0; k < 14; k++) { const px = rnd() * 260 - 10, row = [0, 9, 21][k % 3]; P(px, y + row, px, y + row + (row === 21 ? 15 : row === 9 ? 12 : 9)); x.stroke(); } };
  } else if (kind === 'shop') {
    x.fillStyle = grad(['#8a5f3a', '#b88a5c'], TOP, 128); x.fillRect(LX, TOP, RX - LX, 170); x.strokeStyle = 'rgba(60,35,15,0.3)'; x.lineWidth = 1.4; for (let i = -40; i < 280; i += 14) { P(i, TOP, i, 128); x.stroke(); }
    rr(196, 22, 36, 38, 3); x.fillStyle = grad(['#3a3f86', '#8b7cc9'], 22, 60); x.fill(); x.strokeStyle = INK; x.lineWidth = 2.2; x.stroke(); circ(222, 32, 5); fs('#fff4c2', 1.4); P(214, 22, 214, 60); x.strokeStyle = INK; x.stroke();
    glow(26, 40, 46, 'rgba(255,214,120,0.7)'); P(26, -40, 26, 24); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke(); P(16, 34, 36, 34, 30, 22, 22, 22); x.closePath(); fs('#2f6b4f', 2); circ(26, 38, 4); fs('#ffe58a', 1.4);
    groundFn = y => { floorFill(y, '#8f6038', '#6c4526'); groundLine(y); x.strokeStyle = 'rgba(40,20,5,0.35)'; x.lineWidth = 1.2; for (const dy of [10, 24]) { P(LX, y + dy, RX, y + dy); x.stroke(); }
      const books = (bx, n) => { for (let k = 0; k < n; k++) { const w = 26 - (k % 2) * 4 + rnd() * 4; rr(bx - w / 2 + (rnd() - 0.5) * 4, y - 7 - k * 7, w, 7, 1.5); fs(['#e8305f', '#5b8def', '#33b06a', '#ffd23f', '#b693e8'][(k + n) % 5], 1.5); } };
      books(28, 4); books(210, 3); books(232, 2); };
  } else if (kind === 'sky') {
    sky(['#6fb8f0', '#acd8fa', '#e4f4ff']); sun(30, 26, 12);
    for (let k = 0; k < 6; k++) { const cx = 64 + rnd() * 176, cy = 30 + rnd() * 60, r = 5 + rnd() * 5; x.fillStyle = 'rgba(255,255,255,0.75)'; for (const [dx, dy, s] of [[0, 0, 1], [r, 2, 0.75], [-r, 2, 0.7]]) { circ(cx + dx, cy + dy, r * s); x.fill(); } }
    x.strokeStyle = soft(0.55); x.lineWidth = 1.6; for (const [bx, by] of [[196, 30], [208, 24], [186, 40]]) { x.beginPath(); x.moveTo(bx - 5, by); x.quadraticCurveTo(bx - 2, by - 4, bx, by); x.quadraticCurveTo(bx + 2, by - 4, bx + 5, by); x.stroke(); }
    const bank = (y, fill, lw) => { const l = []; for (let k = -2; k < 13; k++) l.push([k * 22 + rnd() * 8, y + rnd() * 6, 14 + rnd() * 8]); cloud(l, fill, lw); x.fillStyle = fill; x.fillRect(LX, y + 8, RX - LX, BOT); };
    bank(124, '#d5eafb', 0); bank(140, '#eef7ff', 3);
    groundFn = y => { const l = []; for (let k = -2; k < 13; k++) l.push([k * 22 + rnd() * 6, y + 10, 14 + rnd() * 6]); cloud(l, '#fff', 4.5); x.fillStyle = '#fff'; x.fillRect(LX, y + 10, RX - LX, BOT); x.fillStyle = '#e1effb'; for (const [cx, cy, r] of l) { ell(cx, cy + r * 0.7, r * 0.7, 3); x.fill(); } };
  } else if (kind === 'cave') {
    sky(['#463b70', '#5c5190', '#7368a6']);
    hills(104, 34, 4, '#5f5592', soft(0.4)); hills(118, 18, 5, '#6c62a0', soft(0.35));
    for (let k = 0; k < 11; k++) { const tx = -10 + k * 25 + rnd() * 10, len = 12 + rnd() * 26, w = 6 + rnd() * 5; P(tx - w, -40, tx + w, -40, tx + 1, -2 + len); x.closePath(); fs('#4a4078', 1.6); }
    for (let k = 0; k < 7; k++) { x.fillStyle = 'rgba(190,170,255,0.5)'; circ(rnd() * 240, 20 + rnd() * 80, 1 + rnd()); x.fill(); }
    groundFn = y => { floorFill(y, '#7f74b0', '#584d88'); groundLine(y); for (let k = 0; k < 12; k++) { ell(rnd() * 250 - 5, y + 6 + rnd() * 20, 3 + rnd() * 5, 2 + rnd() * 2); fs('#9b90c8', 1.2); }
      const crystal = (cx, cy, h, a, col) => { x.save(); x.translate(cx, cy); x.rotate(a); P(-4, 0, -5, -h * 0.7, 0, -h, 5, -h * 0.7, 4, 0); x.closePath(); fs(col, 1.8); x.fillStyle = 'rgba(255,255,255,0.45)'; P(-2, -2, -3, -h * 0.65, 0, -h * 0.9); x.fill(); x.restore(); };
      for (const [cx, col] of [[22, '#8fe3f2'], [216, '#d2a8f5']]) { glow(cx, y - 10, 30, col === '#8fe3f2' ? 'rgba(143,227,242,0.55)' : 'rgba(210,168,245,0.55)'); crystal(cx - 8, y + 2, 18, -0.4, col); crystal(cx, y + 2, 28, 0, col); crystal(cx + 8, y + 2, 16, 0.45, col); } };
  } else if (kind === 'swamp') {
    sky(['#7f9a8e', '#a9bda0', '#cfd9bb']);
    x.strokeStyle = 'rgba(64,80,64,0.35)'; x.lineCap = 'round';
    for (let k = 0; k < 5; k++) { const tx = 20 + k * 50 + rnd() * 20; x.lineWidth = 5; P(tx, 128, tx + 2, 60 + rnd() * 20); x.stroke(); x.lineWidth = 2.5; P(tx + 1, 86, tx - 12, 72); x.stroke(); P(tx + 2, 78, tx + 14, 66); x.stroke(); }
    for (const [fy, a] of [[96, 0.35], [112, 0.45]]) { x.fillStyle = `rgba(255,255,255,${a})`; for (let k = 0; k < 4; k++) { ell(k * 70 + rnd() * 20, fy + rnd() * 6, 50, 6); x.fill(); } }
    for (const [tx, s] of [[8, 1], [232, -1]]) { P(tx - 7, 129, tx - 5, 40, tx - 2, -40, tx + 6, -40, tx + 5, 40, tx + 8, 129); x.closePath(); fs('#6d6650', 2); x.strokeStyle = INK; x.lineWidth = 3; P(tx + s * 4, 60, tx + s * 26, 44, tx + s * 34, 48); x.stroke(); P(tx + s * 24, 46, tx + s * 28, 34); x.stroke(); }
    for (let k = 0; k < 7; k++) { const fx = 30 + rnd() * 180, fy = 30 + rnd() * 70; glow(fx, fy, 6, 'rgba(255,240,120,0.9)'); x.fillStyle = '#fff6a0'; circ(fx, fy, 1.4); x.fill(); }
    groundFn = y => { floorFill(y, '#7c8858', '#58623f'); groundLine(y); for (let k = 0; k < 5; k++) { ell(rnd() * 240, y + 10 + rnd() * 14, 10 + rnd() * 8, 2.5); x.fillStyle = 'rgba(60,75,95,0.55)'; x.fill(); }
      for (const rx of [18, 26, 34, 206, 214, 226]) { const h = 18 + rnd() * 14; x.strokeStyle = '#4c5a35'; x.lineWidth = 1.8; P(rx, y + 4, rx + (rnd() - 0.5) * 4, y - h); x.stroke(); if (rnd() < 0.6) { ell(rx, y - h + 3, 2.4, 6); fs('#7a5134', 1.2); } } };
  } else if (kind === 'castle') {
    x.fillStyle = grad(['#b5aac9', '#d8d0e4'], TOP, 128); x.fillRect(LX, TOP, RX - LX, 170); x.strokeStyle = soft(0.16); x.lineWidth = 1.2;
    for (let r = 0; r * 12 + TOP < 128; r++) { const yy = TOP + r * 12; P(LX, yy, RX, yy); x.stroke(); for (let c = -4; c < 22; c++) { const xx = c * 22 + (r % 2) * 11; P(xx, yy, xx, yy + 12); x.stroke(); } }
    for (const wx of [18, 198]) { x.beginPath(); x.moveTo(wx, 70); x.lineTo(wx, 30); x.arc(wx + 12, 30, 12, Math.PI, 0); x.lineTo(wx + 24, 70); x.closePath(); x.fillStyle = grad(['#2f3a80', '#7d8fd6'], 18, 70); x.fill(); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke(); P(wx + 12, 18, wx + 12, 70); x.lineWidth = 1.6; x.stroke(); x.fillStyle = '#fff4c2'; circ(wx + 6, 32, 1.4); x.fill(); circ(wx + 18, 44, 1.2); x.fill(); }
    for (const bx of [64, 160]) { P(bx, -40, bx + 16, -40, bx + 16, 40, bx + 8, 34, bx, 40); x.closePath(); fs('#c9374f', 2); x.strokeStyle = '#ffd23f'; x.lineWidth = 1.6; P(bx + 3, -40, bx + 3, 34); x.stroke(); P(bx + 13, -40, bx + 13, 34); x.stroke(); rr(bx + 3, 10, 10, 7, 2); fs('#fbe6ee', 1.2); x.fillStyle = '#5b8def'; x.fillRect(bx + 3, 10, 3.5, 7); }
    for (const tx of [6, 234]) { glow(tx, 74, 22, 'rgba(255,180,90,0.7)'); rr(tx - 3, 78, 6, 14, 2); fs('#6b5a4a', 1.6); x.beginPath(); x.moveTo(tx, 64); x.quadraticCurveTo(tx + 7, 74, tx, 79); x.quadraticCurveTo(tx - 7, 74, tx, 64); fs('#ffb347', 1.6); }
    groundFn = y => { floorFill(y, '#a99dc0', '#8b7fa6'); groundLine(y); x.strokeStyle = soft(0.2); x.lineWidth = 1.2; for (let k = -6; k <= 6; k++) { P(120 + k * 24, y, 120 + k * 44, BOT); x.stroke(); } for (const dy of [9, 22]) { P(LX, y + dy, RX, y + dy); x.stroke(); }
      P(96, y, 144, y, 168, BOT, 72, BOT); x.closePath(); fs('#c9374f', 2); x.strokeStyle = '#ffd23f'; x.lineWidth = 1.6; P(100, y + 1, 79, BOT); x.stroke(); P(140, y + 1, 161, BOT); x.stroke(); };
  } else if (kind === 'festival') {
    sky(['#1f2660', '#38387f', '#6b4f99']); stars(22, 70);
    for (const [fx, fy, r, cs] of [[120, 38, 17, ['#ff7a9c', '#ffd23f']], [22, 58, 10, ['#8fe3f2', '#fff']], [220, 60, 11, ['#b6f08a', '#ffd23f']]]) { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; x.strokeStyle = cs[k % 2]; x.lineWidth = 1.8; P(fx + Math.cos(a) * r * 0.35, fy + Math.sin(a) * r * 0.35, fx + Math.cos(a) * r, fy + Math.sin(a) * r); x.stroke(); x.fillStyle = cs[k % 2]; circ(fx + Math.cos(a) * (r + 3), fy + Math.sin(a) * (r + 3), 1.1); x.fill(); } }
    for (const [sx, w, s] of [[-6, 56, 1], [190, 56, -1]]) { const roofY = 82; rr(sx, roofY + 8, w, 38, 1); fs('#7b4a3a', 1.8); for (let k = 0; k < 5; k++) { P(sx + k * w / 5, roofY, sx + (k + 1) * w / 5, roofY, sx + (k + 1) * w / 5 + 2, roofY + 12, sx + k * w / 5 + 2, roofY + 12); x.closePath(); fs(k % 2 ? '#fff' : '#e8305f', 1.4); } glow(sx + w / 2, roofY + 24, 24, 'rgba(255,200,120,0.55)'); }
    x.strokeStyle = INK; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-20, 0); x.quadraticCurveTo(120, 30, 260, 0); x.stroke();
    for (let k = 0; k <= 10; k++) { const u = k / 10, lx = (1 - u) * (1 - u) * -20 + 2 * (1 - u) * u * 120 + u * u * 260, ly = 2 * (1 - u) * u * 30 + 4; glow(lx, ly + 4, 12, 'rgba(255,170,100,0.6)'); ell(lx, ly + 4, 5, 6.5); fs(k % 3 === 1 ? '#ffd23f' : '#ff7a59', 1.4); }
    groundFn = y => { floorFill(y, '#c29a70', '#94704c'); groundLine(y); for (let k = 0; k < 10; k++) { ell(rnd() * 240, y + 6 + rnd() * 20, 2 + rnd() * 2, 1.4); x.fillStyle = 'rgba(90,60,30,0.45)'; x.fill(); } for (const gx of [40, 120, 200]) { x.fillStyle = 'rgba(255,214,140,0.35)'; ell(gx, y + 10, 34, 5); x.fill(); } };
  }
  if (kind === 'town') { // 昼の町なみ
    sky(['#86c9f7', '#c7e6fb', '#eef8ff']); sun(30, 22, 11); cloud([[150, 18, 6], [160, 14, 8], [171, 19, 6]], '#fff', 3);
    const cols = ['#ffd8a8', '#ffc2d4', '#c9e6ff', '#d8f0c4', '#fff1a8', '#e2d4ff']; let bx = -14, k = 0;
    while (bx < 250) {
      const w = 30 + rnd() * 14, h = 40 + rnd() * 34, by = 128 - h; k++;
      rr(bx, by, w, h + 4, 2); fs(cols[k % cols.length], 1.8);
      P(bx - 3, by, bx + w / 2, by - 10 - rnd() * 6, bx + w + 3, by); x.closePath(); fs(['#e8925a', '#c9374f', '#5b8def', '#7a5f9c'][k % 4], 1.8);
      for (let wy = by + 8; wy < 100; wy += 14) for (let wx = bx + 5; wx < bx + w - 8; wx += 11) { rr(wx, wy, 7, 8, 1); fs('#eaf6ff', 1.2); }
      if (rnd() < 0.55) for (let a = 0; a < 4; a++) { P(bx + a * w / 4, 106, bx + (a + 1) * w / 4, 106, bx + (a + 1) * w / 4, 113, bx + a * w / 4, 113); x.closePath(); fs(a % 2 ? '#fff' : '#33b06a', 1); }
      bx += w + 3 + rnd() * 4;
    }
    groundFn = y => { floorFill(y, '#d9d2c4', '#b9b0a0'); x.fillStyle = '#ece6da'; x.fillRect(LX, y, RX - LX, 6); groundLine(y); x.strokeStyle = soft(0.22); x.lineWidth = 1.2; P(LX, y + 6, RX, y + 6); x.stroke(); for (let k = -2; k < 14; k++) { P(k * 22, y + 6, k * 22 - 6, BOT); x.stroke(); } P(LX, y + 20, RX, y + 20); x.stroke(); };
  }
  if (kind === 'valley') { // 山と谷
    sky(['#9ec9ea', '#d3e6f2', '#f4efe2']); sun(206, 26, 11);
    const mtn = (base, col, cap, hmin, hmax) => { let mx = -50; while (mx < 280) { const w = 50 + rnd() * 40, h = hmin + rnd() * (hmax - hmin); P(mx, base, mx + w / 2, base - h, mx + w, base); x.closePath(); fs(col, 1.6); if (cap) { P(mx + w / 2 - w * 0.11, base - h * 0.78, mx + w / 2, base - h, mx + w / 2 + w * 0.11, base - h * 0.78, mx + w / 2, base - h * 0.72); x.closePath(); fs('#fff', 1.2); } mx += w * 0.62; } };
    mtn(112, '#a8b6d0', true, 50, 82); mtn(124, '#8fa58b', false, 22, 42);
    for (const [cx, cy] of [[60, 30], [120, 18]]) cloud([[cx, cy, 5], [cx + 8, cy - 3, 7], [cx + 16, cy, 5]], '#fff', 2.5);
    groundFn = y => { floorFill(y, '#c9a77a', '#a07e55'); groundLine(y); for (let k = 0; k < 14; k++) { ell(rnd() * 250 - 5, y + 5 + rnd() * 20, 2 + rnd() * 4, 1.5 + rnd() * 1.5); fs('#b39068', 1); } for (const gx of [14, 228]) { ell(gx, y + 1, 12, 7); fs('#9a8b7a', 1.8); ell(gx - 3, y - 1, 4, 2); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fill(); } };
  }
  if (kind === 'dojo') { // 道場（板のかべ・かけじく・しょうじ・たたみ）
    x.fillStyle = grad(['#e9d2a6', '#f2e2c0'], TOP, 128); x.fillRect(LX, TOP, RX - LX, 170);
    x.strokeStyle = 'rgba(122,82,54,0.3)'; x.lineWidth = 1.2; for (let i = -40; i < 280; i += 30) { P(i, TOP, i, 128); x.stroke(); }
    rr(LX, 6, RX - LX, 8, 0); fs('#8a5f3a', 2);
    rr(108, 18, 24, 60, 2); fs('#fffaf0', 2); rr(104, 15, 32, 4, 2); fs('#6b4a2a', 1.4); rr(104, 77, 32, 4, 2); fs('#6b4a2a', 1.4); x.fillStyle = INK; x.font = '900 17px serif'; x.textAlign = 'center'; x.fillText('心', 120, 54);
    for (const sx0 of [-34, 182]) { rr(sx0, 22, 66, 76, 1); fs('#fbf7ec', 2); x.strokeStyle = 'rgba(122,82,54,0.6)'; x.lineWidth = 1.4; for (let i = 1; i < 4; i++) { P(sx0 + i * 16.5, 22, sx0 + i * 16.5, 98); x.stroke(); } for (let j = 1; j < 5; j++) { P(sx0, 22 + j * 15.2, sx0 + 66, 22 + j * 15.2); x.stroke(); } }
    groundFn = y => { floorFill(y, '#d3d89f', '#aab46e'); groundLine(y); x.strokeStyle = 'rgba(90,107,44,0.22)'; x.lineWidth = 1; for (let k = 1; k < 16; k++) { P(LX, y + k * 3.4, RX, y + k * 3.4); x.stroke(); } x.strokeStyle = '#5a6b2c'; x.lineWidth = 2.4; for (const dx of [-40, 60, 160, 260]) { P(dx, y, dx - 24, BOT); x.stroke(); } P(LX, y + 24, RX, y + 24); x.stroke(); };
  }
  if (kind === 'beach') { // 海べ
    sky(['#7cc6f5', '#bfe5fb', '#f2fbff']); sun(204, 22, 12); cloud([[40, 24, 6], [50, 20, 8], [61, 25, 6]], '#fff', 3); cloud([[130, 14, 5], [139, 11, 6], [148, 15, 5]], '#fff', 2.5);
    x.fillStyle = grad(['#3e9ad6', '#86cdee'], 86, 126); x.fillRect(LX, 86, RX - LX, 44); P(LX, 86, RX, 86); x.strokeStyle = INK; x.lineWidth = 1.8; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1.6; for (let k = 0; k < 10; k++) { const wx = rnd() * 240, wy = 92 + rnd() * 26; x.beginPath(); x.moveTo(wx - 6, wy); x.quadraticCurveTo(wx - 3, wy - 3, wx, wy); x.quadraticCurveTo(wx + 3, wy - 3, wx + 6, wy); x.stroke(); }
    P(174, 97, 198, 97, 193, 103, 179, 103); x.closePath(); fs('#c9374f', 1.4); P(186, 96, 186, 76, 198, 94); x.closePath(); fs('#fff', 1.4);
    x.beginPath(); x.moveTo(18, 132); x.quadraticCurveTo(10, 92, 26, 58); x.strokeStyle = INK; x.lineWidth = 8; x.stroke(); x.strokeStyle = '#a77a4e'; x.lineWidth = 5.4; x.stroke();
    for (const a of [-2.7, -2.1, -1.4, -0.7, -0.1]) { x.beginPath(); x.moveTo(26, 58); x.quadraticCurveTo(26 + Math.cos(a) * 15, 58 + Math.sin(a) * 15 - 8, 26 + Math.cos(a) * 30, 58 + Math.sin(a) * 30 + 8); x.strokeStyle = INK; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#3f9a4a'; x.lineWidth = 4.6; x.stroke(); }
    circ(23, 62, 3.5); fs('#8a5f3a', 1.4); circ(30, 63, 3.5); fs('#8a5f3a', 1.4);
    groundFn = y => { floorFill(y - 2, '#f5deaa', '#e2c084'); x.beginPath(); x.moveTo(LX, y); for (let i = LX; i < RX; i += 12) x.quadraticCurveTo(i + 6, y - 5, i + 12, y); x.strokeStyle = INK; x.lineWidth = 2.2; x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(LX, y - 3); for (let i = LX; i < RX; i += 12) x.quadraticCurveTo(i + 6, y - 7, i + 12, y - 3); x.stroke();
      for (let k = 0; k < 4; k++) { const sx = 30 + rnd() * 190, sy = y + 10 + rnd() * 14; x.beginPath(); x.moveTo(sx, sy + 3); x.arc(sx, sy + 3, 5, Math.PI * 1.1, Math.PI * 1.9); x.closePath(); fs('#ffc2d4', 1.2); } spark(214, y + 14, 6, '#f2a65a'); };
  }
  if (kind === 'rainy') { // 雨の町
    sky(['#6f7d93', '#98a4b5', '#c3cad3']);
    let bx = -10; while (bx < 250) { const w = 20 + rnd() * 20, h = 24 + rnd() * 40; rr(bx, 128 - h, w, h, 1); x.fillStyle = 'rgba(80,92,112,0.45)'; x.fill(); bx += w + 4; }
    for (const [cx, cy, s] of [[20, 10, 1.2], [104, 2, 1.5], [196, 12, 1.3]]) cloud([[cx, cy, 10 * s], [cx + 12 * s, cy - 5 * s, 12 * s], [cx + 26 * s, cy, 10 * s], [cx + 12 * s, cy + 5 * s, 9 * s]], '#7b8699', 3);
    x.strokeStyle = 'rgba(45,58,102,0.45)'; x.lineWidth = 1.4; for (let k = 0; k < 70; k++) { const rx = rnd() * 280 - 20, ry = rnd() * 150 - 10; P(rx, ry, rx - 3, ry + 9); x.stroke(); }
    groundFn = y => { floorFill(y, '#7d8594', '#5e6574'); groundLine(y); for (let k = 0; k < 5; k++) { const px = 20 + k * 48 + rnd() * 14, py = y + 8 + rnd() * 14; ell(px, py, 14 + rnd() * 8, 3); x.fillStyle = 'rgba(170,190,220,0.55)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 1; x.beginPath(); x.ellipse(px, py, 6, 1.4, 0, 0, Math.PI * 2); x.stroke(); } x.strokeStyle = 'rgba(45,58,102,0.45)'; x.lineWidth = 1.4; for (let k = 0; k < 20; k++) { const rx = rnd() * 260 - 10, ry = y + rnd() * 40; P(rx, ry, rx - 3, ry + 8); x.stroke(); } };
  }
  const ground = (y = 128) => groundFn(y);
  const king = (kx, ky, s = 1, mood = 'smile', crown = true) => { // 消しゴム大王
    x.save(); x.translate(kx, ky); x.scale(s, s);
    if (crown) { P(-12, -18, -10, -30, -4, -22, 0, -32, 4, -22, 10, -30, 12, -18); x.closePath(); fs('#ffd23f', 1.8); }
    rr(-22, -18, 44, 36, 6); fs('#fbe6ee', 2.4); x.save(); rr(-22, -18, 44, 36, 6); x.clip(); x.fillStyle = '#5b8def'; x.fillRect(-22, -18, 14, 36); x.restore(); rr(-22, -18, 44, 36, 6); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke();
    x.fillStyle = INK; circ(0, -5, 2.4); x.fill(); circ(11, -5, 2.4); x.fill();
    x.beginPath(); if (mood === 'sad') x.arc(5.5, 10, 5, 1.15 * Math.PI, 1.85 * Math.PI); else x.arc(5.5, 2, 6, 0.15 * Math.PI, 0.85 * Math.PI); x.strokeStyle = INK; x.lineWidth = 2; x.stroke();
    x.restore();
  };
  const bob = Math.sin(t / 20) * 2;
  switch (id) {
    case 'inkpool': { // インクだまりからカードが出てくる
      ground(); ell(120, 122, 70, 16); fs('#2d3a66'); ell(105, 118, 22, 4); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fill();
      card(122, 92 + bob, -0.15, '#ffe58a'); spark(150, 70, 9); spark(92, 78, 6); spark(165, 100, 5, '#8fd0e8');
      for (const [dx, r] of [[-45, 10], [48, 8]]) { x.beginPath(); x.ellipse(120 + dx, 122, r, 3, 0, 0, Math.PI * 2); x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 1.5; x.stroke(); }
      break;
    }
    case 'sharpener': { // えんぴつけずり
      ground(); rr(78, 70, 64, 50, 8); fs('#e8305f'); rr(90, 82, 22, 22, 4); fs('#ffd8e2', 2);
      x.save(); x.translate(100, 93); x.rotate(-0.12); P(0, -6, 95, -6, 95, 6, 0, 6); fs('#ffd84a'); P(95, -6, 110, -6, 110, 6, 95, 6); fs('#f2a3b3'); P(0, -6, -14, 0, 0, 6); fs('#e9c69a'); P(-14, 0, -6, -2.4, -6, 2.4); fs(INK, 1); x.restore();
      for (const [sx, sy, a] of [[62, 124, 0.4], [150, 126, -0.3], [70, 112, 1.2]]) { x.save(); x.translate(sx, sy); x.rotate(a); P(-6, 0, 0, -4, 6, 0); fs('#e9c69a', 1.6); x.restore(); }
      spark(160, 62, 7); break;
    }
    case 'spring': { // げんきの泉
      ground(); ell(120, 120, 62, 14); fs('#9fd3f4'); rr(108, 72, 24, 48, 6); fs('#c9d2df');
      x.strokeStyle = '#3e8fd6'; x.lineWidth = 3;
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(120, 72); x.quadraticCurveTo(120 + s * 30, 40 + bob, 120 + s * 48, 112); x.stroke(); }
      for (const [hx, hy, s] of [[70, 58, 7], [170, 52, 9], [150, 28, 6]]) { x.save(); x.translate(hx, hy + bob); x.beginPath(); x.moveTo(0, s * 0.9); x.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.6, -s * 1.3, 0, -s * 0.5); x.bezierCurveTo(s * 0.6, -s * 1.3, s * 1.4, -s * 0.2, 0, s * 0.9); fs('#f27eb1', 1.8); x.restore(); }
      break;
    }
    case 'dropped': case 'cursedbox': { // たからばこ（のろいは黒い箱）
      const curse = id === 'cursedbox';
      ground();
      if (curse) { const g = x.createRadialGradient(120, 96, 10, 120, 96, 80); g.addColorStop(0, 'rgba(140,80,200,0.45)'); g.addColorStop(1, 'rgba(140,80,200,0)'); x.fillStyle = g; x.fillRect(30, 10, 180, 140); }
      else { x.save(); x.globalAlpha = 0.5; x.strokeStyle = '#ffd23f'; x.lineWidth = 4; for (let k = 0; k < 7; k++) { const a = -Math.PI * (0.15 + k * 0.7 / 6); P(120 + Math.cos(a) * 30, 80 + Math.sin(a) * 30, 120 + Math.cos(a) * 64, 80 + Math.sin(a) * 64); x.stroke(); } x.restore(); }
      rr(80, 84, 80, 42, 5); fs(curse ? '#3b2f55' : '#c99a68'); P(80, 100, 160, 100); x.stroke();
      x.save(); x.translate(80, 84); x.rotate(curse ? -0.08 : -0.5); rr(0, -22, 80, 22, 8); fs(curse ? '#4b3a6b' : '#d9ad7c'); x.restore();
      rr(114, 94, 12, 14, 2); fs(curse ? '#9a7bd0' : '#ffd23f', 2);
      if (curse) { circ(120, 58 + bob, 13); fs('#f0eaff', 2); x.fillStyle = INK; circ(115, 56 + bob, 3); x.fill(); circ(125, 56 + bob, 3); x.fill(); P(114, 66 + bob, 126, 66 + bob); x.stroke(); }
      else { spark(108, 70, 8); spark(136, 64, 6); spark(150, 78, 5); rr(176, 112, 26, 14, 4); fs('#fbe6ee', 2); x.fillStyle = '#5b8def'; x.fillRect(176, 112, 9, 14); } // 落ちている消しゴム
      break;
    }
    case 'vending': { // あやしい自動はんばいき
      ground(); rr(78, 22, 84, 106, 8); fs('#5b8def'); rr(88, 32, 46, 56, 4); fs('#d9e4ff', 2);
      const goods = ['#ffe58a', '#ffd8e2', '#c9f0d2', '#d9e4ff'];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { rr(94 + c * 20, 38 + r * 24, 14, 18, 3); fs(goods[r * 2 + c], 1.6); P(92, 58 + r * 24, 132, 58 + r * 24); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke(); }
      for (let k = 0; k < 4; k++) { circ(148, 40 + k * 12, 4); fs(k === 1 ? '#e8305f' : '#fff', 1.6); }
      rr(100, 90, 40, 10, 3); fs('#fff', 1.6); x.fillStyle = '#e8305f'; x.font = '900 9px sans-serif'; x.textAlign = 'center'; x.fillText('HPで買う', 120, 98.5);
      rr(92, 104, 56, 14, 3); fs('#24252b', 2);
      x.fillStyle = '#ffd23f'; x.font = '900 26px sans-serif'; x.fillText('?', 184, 52 + bob); break;
    }
    case 'lost': { // 迷子のラクガキ
      ground(); P(178, 128, 178, 62); fs(null, 4); P(160, 64, 206, 64, 214, 72, 206, 80, 160, 80); fs('#ffe58a'); P(176, 84, 132, 84, 124, 92, 132, 100, 176, 100); fs('#d9e4ff');
      face(84, 96, 18, '#8fd0e8', 'sad'); x.fillStyle = '#8fd0e8'; ell(74, 104 + Math.abs(bob), 3, 5); x.fill(); ell(95, 106 - Math.abs(bob), 2.5, 4); x.fill();
      x.fillStyle = INK; x.font = '900 16px sans-serif'; x.textAlign = 'center'; x.fillText('?', 110, 70 + bob); break;
    }
    case 'dice': { // サイコロの神さま
      cloud([[120, 34, 26], [94, 42, 18], [146, 42, 19], [108, 50, 16], [134, 50, 16]]);
      x.fillStyle = INK; circ(111, 34, 2.6); x.fill(); circ(129, 34, 2.6); x.fill(); // 目
      x.beginPath(); x.arc(120, 38, 7, 0.15 * Math.PI, 0.85 * Math.PI); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); // にっこり
      x.fillStyle = '#ffd23f'; P(108, 12, 112, 2, 120, 10, 128, 2, 132, 12); x.closePath(); fs('#ffd23f', 1.8); // かんむり
      ground();
      x.save(); x.translate(120, 100 + bob); x.rotate(0.25 + t / 200); rr(-22, -22, 44, 44, 8); fs('#fff', 2.6); x.fillStyle = '#e8305f';
      for (const [dx, dy] of [[-10, -10], [10, 10], [0, 0]]) { circ(dx, dy, 4); x.fill(); } x.restore();
      spark(70, 90, 6); spark(176, 84, 7); break;
    }
    case 'eraserbite': { // 光る消しゴムのかけら
      ground(); const g = x.createRadialGradient(120, 92, 4, 120, 92, 60); g.addColorStop(0, 'rgba(255,230,120,0.8)'); g.addColorStop(1, 'rgba(255,230,120,0)'); x.fillStyle = g; x.fillRect(50, 30, 140, 110);
      x.save(); x.translate(120, 96 + bob); x.rotate(-0.25); P(-26, -14, 22, -18, 30, 6, -18, 16); fs('#fbe6ee', 2.6); P(-26, -14, -12, -15, -6, 15, -18, 16); fs('#5b8def', 2); x.restore();
      for (const [sx, sy, r] of [[80, 60, 7], [160, 58, 9], [172, 98, 5], [70, 100, 5]]) spark(sx, sy + bob, r);
      for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(251,230,238,0.9)'; circ(100 + k * 9, 124 - (t / 3 + k * 9) % 30, 2.2); x.fill(); }
      break;
    }
    case 'bookstore': { // 古い本屋
      ground(); rr(56, 26, 128, 102, 4); fs('#c99a68'); for (const y of [58, 92]) { P(56, y, 184, y); x.stroke(); }
      const cols = ['#e8305f', '#5b8def', '#33b06a', '#ffd23f', '#b693e8', '#f2a65a'];
      for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) { const h = 22 + ((k * 7 + row * 3) % 6), w = 12 + (k % 3) * 2, X = 62 + k * 17; x.save(); if ((k + row) % 5 === 0) { x.translate(X, 30 + row * 34 + 26); x.rotate(-0.25); rr(0, -h, w, h, 1); } else rr(X, 30 + row * 34 + 26 - h, w, h, 1); fs(cols[(k + row) % cols.length], 1.6); x.restore(); }
      rr(96, 6, 48, 20, 4); fs('#fff', 2); x.fillStyle = INK; x.font = '900 13px sans-serif'; x.textAlign = 'center'; x.fillText('本', 120, 21); break;
    }
    case 'nap': { // ふかふかの雲で昼寝
      x.save(); x.translate(0, bob);
      cloud([[80, 102, 22], [108, 88, 30], [144, 92, 26], [172, 106, 18], [100, 110, 18], [130, 112, 20], [158, 112, 16]]);
      face(118, 74, 15, '#e8305f', 'flat'); x.fillStyle = INK; x.font = '900 14px sans-serif'; x.fillText('Z', 150, 50); x.font = '900 11px sans-serif'; x.fillText('z', 164, 38); x.font = '900 9px sans-serif'; x.fillText('z', 174, 28);
      x.restore(); break;
    }
    case 'mirror': { // 鏡のラクガキ
      ground(); rr(118, 20, 76, 108, 30); fs('#e8d6a8', 3); rr(126, 28, 60, 92, 24); fs('#d9f1ff', 2);
      x.save(); x.beginPath(); rr(126, 28, 60, 92, 24); x.clip(); face(156, 74, 15, '#5b3a9a', 'flat'); x.fillStyle = 'rgba(255,255,255,0.4)'; P(132, 40, 150, 30, 136, 70); x.fill(); x.restore();
      face(72, 92, 16, '#e8305f', 'smile');
      x.fillStyle = '#e8305f'; x.font = '900 16px sans-serif'; x.textAlign = 'center'; x.fillText('!', 100, 60 + bob); x.fillStyle = '#5b3a9a'; x.fillText('!', 200, 30 + bob); break;
    }
    case 'swamp': { // インクの沼
      ground(122); x.beginPath(); x.moveTo(40, 122); x.quadraticCurveTo(120, 150 + bob, 200, 122); x.quadraticCurveTo(120, 112, 40, 122); fs('#2d3a66');
      for (const [bx, r] of [[90, 5], [130, 7], [160, 4]]) { circ(bx, 118 - ((t / 2 + bx) % 12), r); x.strokeStyle = 'rgba(160,180,240,0.8)'; x.lineWidth = 1.6; x.stroke(); }
      P(30, 128, 30, 86); fs(null, 3.5); P(14, 86, 50, 86, 56, 94, 50, 100, 14, 100); fs('#ffe58a'); x.fillStyle = INK; x.font = '900 10px sans-serif'; x.textAlign = 'center'; x.fillText('→', 34, 97);
      face(214, 96, 13, '#e8305f', 'flat'); break;
    }
    case 'trap': { // 大王のわな（トラバサミ）
      ground(); ell(120, 124, 58, 9); fs('#9aa3b5');
      x.save(); x.translate(120, 120);
      for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.rotate(-0.35 + Math.sin(t / 10) * 0.05); P(0, 0, 50, 0); x.quadraticCurveTo(50, -40, 0, -46); fs(null, 3.5); for (let k = 0; k < 5; k++) { P(8 + k * 9, -2, 12 + k * 9, -12, 16 + k * 9, -2); fs('#c9d2df', 1.6); } x.restore(); }
      x.restore(); circ(120, 120, 6); fs('#6b7080');
      rr(170, 28, 44, 30, 6); fs('#fbe6ee', 2.4); x.fillStyle = '#5b8def'; x.fillRect(170, 28, 14, 30); x.fillStyle = INK; x.font = '900 12px sans-serif'; x.textAlign = 'center'; x.fillText('ケシ', 199, 48); // 大王のしるし
      x.fillStyle = '#d1293f'; x.font = '900 24px sans-serif'; x.fillText('!', 64, 62 + bob); break;
    }
    case 'thief': { // 消しカスどろぼう
      ground();
      x.save(); x.translate(120, 92 + bob);
      x.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, r = 30 + (k % 2 ? 6 : 0); x.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.85); } x.closePath(); fs('#e9e1ea', 2.6);
      rr(-26, -12, 52, 14, 6); fs(INK, 1); x.fillStyle = '#fff'; circ(-11, -5, 3.5); x.fill(); circ(11, -5, 3.5); x.fill();
      P(-8, 12, 0, 8, 8, 12); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.restore();
      x.save(); x.translate(176, 100 + bob); circ(0, 0, 18); fs('#c99a68', 2.4); P(-6, -18, 0, -24, 6, -18); fs('#c99a68', 2); card(0, 2, 0.2, '#ffe58a'); x.restore();
      for (const [sx, sy] of [[60, 118], [70, 110], [52, 104]]) { circ(sx, sy, 2.5); x.fillStyle = '#e9e1ea'; x.fill(); }
      break;
    }
    case 'rope': { // 大なわとび
      ground();
      x.beginPath(); x.moveTo(40, 92); x.quadraticCurveTo(120, -30, 200, 92); x.strokeStyle = '#7a4fd0'; x.lineWidth = 3.5; x.stroke();
      for (const ex of [28, 212]) { rr(ex - 14, 84, 28, 44, 6); fs('#fbe6ee', 2.2); x.fillStyle = '#5b8def'; x.fillRect(ex - 14, 106, 28, 9); x.fillStyle = INK; circ(ex - 5, 96, 2); x.fill(); circ(ex + 5, 96, 2); x.fill(); }
      face(100, 74 - bob, 13, '#e8305f', 'smile'); face(140, 70 + bob, 13, '#2a5bd7', 'smile');
      x.fillStyle = 'rgba(36,37,43,0.15)'; ell(100, 129, 11, 2.5); x.fill(); ell(140, 129, 11, 2.5); x.fill();
      spark(120, 40, 6); break;
    }
    case 'catch': { // ハートキャッチ
      ground();
      for (const [hx, hy, sz] of [[78, 34, 8], [140, 22, 7], [172, 58, 9]]) { x.save(); x.translate(hx, hy + bob); x.beginPath(); x.moveTo(0, sz * 0.9); x.bezierCurveTo(-sz * 1.4, -sz * 0.2, -sz * 0.6, -sz * 1.3, 0, -sz * 0.5); x.bezierCurveTo(sz * 0.6, -sz * 1.3, sz * 1.4, -sz * 0.2, 0, sz * 0.9); fs('#f27eb1', 1.8); x.restore(); }
      card(106, 56 - bob, 0.3, '#ffe58a');
      P(84, 98, 156, 98, 148, 126, 92, 126); x.closePath(); fs('#d9ad7c'); for (let k = -2; k <= 2; k++) { P(120 + k * 12, 100, 120 + k * 10, 124); x.strokeStyle = 'rgba(122,82,54,0.6)'; x.lineWidth = 1.5; x.stroke(); }
      break;
    }
    case 'cups': { // 大王のカップあて
      ground();
      for (let k = 0; k < 3; k++) { const cx = 70 + k * 50, lift = k === 1 ? 18 + bob : 0; if (k === 1) spark(cx, 116, 9); P(cx - 16, 96 - lift, cx + 16, 96 - lift, cx + 21, 128 - lift, cx - 21, 128 - lift); x.closePath(); fs('#e8305f'); }
      rr(186, 30, 44, 26, 5); fs('#fbe6ee', 2.2); x.fillStyle = '#5b8def'; x.fillRect(186, 30, 13, 26); x.fillStyle = INK; circ(209, 41, 2.2); x.fill(); circ(219, 41, 2.2); x.fill();
      x.font = '900 20px sans-serif'; x.textAlign = 'center'; x.fillText('?', 120, 70 + bob); break;
    }
    case 'taiko': { // インクだいこ
      ground(); ell(120, 96, 46, 14); fs('#c99a68'); x.beginPath(); x.moveTo(74, 96); x.lineTo(78, 124); x.quadraticCurveTo(120, 136, 162, 124); x.lineTo(166, 96); fs('#e8305f'); ell(120, 96, 46, 14); fs('#fff4dc');
      for (const [sx, a, c] of [[70, -0.6, '#e8305f'], [170, 0.6, '#2a5bd7']]) { x.save(); x.translate(sx, 62 + bob); x.rotate(a); rr(-4, -30, 8, 40, 4); fs('#d9ad7c', 2); circ(0, -32, 7); fs(c, 2); x.restore(); }
      x.fillStyle = '#ffd23f'; x.font = '900 18px sans-serif'; x.textAlign = 'center'; x.fillText('♪', 34, 40 + bob); x.fillText('♫', 210, 36 - bob); break;
    }
    case 'guard': { // たからをまもれ
      ground(); rr(102, 104, 36, 24, 4); fs('#d9ad7c'); rr(116, 110, 8, 8, 2); fs('#ffd23f', 1.5);
      for (const [px, c] of [[84, '#ffd8e2'], [156, '#cfe0ff']]) { rr(px - 22, 80, 44, 9, 4); fs(c, 2.4); }
      for (const [sx, sy] of [[60, 30], [120, 20], [188, 40]]) { x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, r = 6 + (k % 2) * 3; x.lineTo(sx + Math.cos(a) * r, sy + bob + Math.sin(a) * r); } x.closePath(); fs('#9aa3b5', 1.8); }
      rr(196, 8, 38, 22, 5); fs('#fbe6ee', 2); x.fillStyle = '#5b8def'; x.fillRect(196, 8, 11, 22); break;
    }
    case 'simon': { // おぼえて！大王のまね
      ground(); const cs = ['#e8305f', '#f2a65a', '#2a5bd7', '#33b06a'];
      cs.forEach((c, i) => { circ(48 + i * 48, 96, 18); fs(i === Math.floor(t / 30) % 4 ? c : '#fff', 3); x.strokeStyle = c; x.lineWidth = 4; circ(48 + i * 48, 96, 18); x.stroke(); });
      rr(98, 26, 44, 26, 6); fs('#fbe6ee', 2.2); x.fillStyle = '#5b8def'; x.fillRect(98, 26, 13, 26); x.fillStyle = INK; circ(122, 38, 2.3); x.fill(); circ(132, 38, 2.3); x.fill();
      x.font = '900 16px sans-serif'; x.textAlign = 'center'; x.fillText('?', 156, 34 + bob); break;
    }
    case 'picnic': { // ピクニック広場
      ground(); P(54, 134, 186, 134, 168, 110, 72, 110); x.closePath(); fs('#fff', 2.2);
      x.save(); x.clip(); x.fillStyle = 'rgba(232,48,95,0.5)'; for (let k = 0; k < 9; k++) x.fillRect(52 + k * 16, 106, 8, 30); for (let k = 0; k < 3; k++) x.fillRect(50, 114 + k * 8, 140, 4); x.restore();
      P(54, 134, 186, 134, 168, 110, 72, 110); x.closePath(); x.strokeStyle = INK; x.lineWidth = 2.2; x.stroke();
      rr(96, 96, 32, 20, 4); fs('#c99a68'); x.beginPath(); x.arc(112, 96, 11, Math.PI, 0); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke();
      P(136, 120, 147, 102, 158, 120); x.closePath(); fs('#fff', 2); rr(142, 113, 11, 7, 1); fs(INK, 1);
      face(70, 96, 13, '#e8305f', 'smile'); face(174, 96, 13, '#2a5bd7', 'smile'); spark(122, 74 + bob, 5); break;
    }
    case 'rainbow': { // 虹のすべり台
      ground(); ['#e8305f', '#f2a65a', '#ffd23f', '#33b06a', '#5b8def', '#7a4fd0'].forEach((c, i) => { x.beginPath(); x.arc(120, 142, 94 - i * 5.5, Math.PI, 0); x.strokeStyle = c; x.lineWidth = 6; x.stroke(); });
      x.beginPath(); x.arc(120, 142, 97, Math.PI, 0); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke(); x.beginPath(); x.arc(120, 142, 63, Math.PI, 0); x.stroke();
      face(196, 106 + bob, 12, '#e8305f', 'smile'); card(218, 86 - bob, 0.3, '#ffe58a'); spark(60, 40, 7); spark(160, 30, 5); break;
    }
    case 'crayon': { // 新品のクレヨン
      ground(); ['#e8305f', '#f2a65a', '#ffd23f', '#33b06a', '#5b8def', '#7a4fd0'].forEach((c, i) => { const cx = 93 + i * 11, h = 30 + (i % 3) * 5; rr(cx - 4, 96 - h, 8, h, 1); fs(c, 1.6); P(cx - 4, 96 - h, cx, 88 - h, cx + 4, 96 - h); x.closePath(); fs(c, 1.6); });
      rr(84, 84, 72, 44, 4); fs('#ffd23f', 2.4); rr(92, 94, 56, 20, 3); fs('#fff', 1.6); x.fillStyle = '#e8305f'; x.font = '900 11px sans-serif'; x.textAlign = 'center'; x.fillText('クレヨン', 120, 108);
      x.strokeStyle = '#5b8def'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(24, 112); x.quadraticCurveTo(36, 98, 46, 112); x.quadraticCurveTo(56, 124, 70, 104); x.stroke();
      spark(176, 66 + bob, 7); spark(70, 76 - bob, 5); break;
    }
    case 'fairy': { // 消しゴムの妖精
      ground(); face(90, 100, 15, '#33b06a', 'smile'); x.save(); x.setLineDash([3, 4]); circ(90, 100, 20); x.strokeStyle = '#33b06a'; x.lineWidth = 2; x.stroke(); x.restore();
      const fy = 60 + bob; glow(152, fy, 32, 'rgba(255,240,170,0.85)');
      for (const s of [-1, 1]) { x.save(); x.translate(152 + s * 8, fy - 4); x.rotate(s * 0.5); ell(0, 0, 10, 5.5); x.fillStyle = 'rgba(190,230,255,0.8)'; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.4; x.stroke(); x.restore(); }
      P(147, fy + 2, 157, fy + 2, 160, fy + 15, 144, fy + 15); x.closePath(); fs('#ffc2d4', 1.6); circ(152, fy - 4, 5.5); fs('#fff4dc', 1.6);
      P(145, fy + 7, 124, fy + 22); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke(); spark(122, fy + 23, 6);
      for (let k = 0; k < 5; k++) spark(100 + k * 5, 84 - k * 2 + Math.sin(t / 10 + k) * 2, 2.6, '#fff6c8'); break;
    }
    case 'star': { // 流れ星
      ground(); const g = x.createLinearGradient(36, 14, 162, 52); g.addColorStop(0, 'rgba(255,246,200,0)'); g.addColorStop(1, 'rgba(255,246,200,0.95)');
      x.strokeStyle = g; x.lineWidth = 5; P(36, 14, 162, 52); x.stroke(); spark(166, 54, 11, '#fff6c8'); spark(166, 54, 5, '#ffd23f');
      face(98, 100, 13, '#e8305f', 'smile'); face(142, 100, 13, '#2a5bd7', 'smile');
      for (const hx of [98, 142]) { P(hx - 3, 117, hx, 111, hx + 3, 117); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); } break;
    }
    case 'bell': { // しあわせの鐘
      ground(); rr(87, 40, 7, 88, 2); fs('#8a5f3a', 2); rr(146, 40, 7, 88, 2); fs('#8a5f3a', 2);
      P(76, 44, 120, 16, 164, 44); x.closePath(); fs('#c9374f', 2.4); rr(86, 42, 68, 5, 1); fs('#8a5f3a', 1.8);
      x.save(); x.translate(120, 50); x.rotate(Math.sin(t / 12) * 0.25);
      x.beginPath(); x.moveTo(-6, 0); x.quadraticCurveTo(-14, 4, -15, 26); x.lineTo(-20, 34); x.lineTo(20, 34); x.lineTo(15, 26); x.quadraticCurveTo(14, 4, 6, 0); x.closePath(); fs('#ffd23f', 2.4); circ(0, 37, 4); fs('#c99a2e', 1.6); x.restore();
      x.strokeStyle = '#fff6c8'; x.lineWidth = 2.4; for (const r of [34, 44]) { x.beginPath(); x.arc(120, 70, r, -0.45, 0.45); x.stroke(); x.beginPath(); x.arc(120, 70, r, Math.PI - 0.45, Math.PI + 0.45); x.stroke(); }
      x.fillStyle = '#ffd23f'; x.font = '900 16px sans-serif'; x.textAlign = 'center'; x.fillText('♪', 52, 42 + bob); x.fillText('♫', 188, 36 - bob); break;
    }
    case 'stamp': { // スタンプラリー
      ground(); rr(62, 30, 112, 74, 6); fs('#fff', 2.4); x.fillStyle = INK; x.font = '900 10px sans-serif'; x.textAlign = 'center'; x.fillText('スタンプラリー', 118, 44);
      for (let k = 0; k < 6; k++) { const sx = 82 + (k % 3) * 36, sy = 63 + Math.floor(k / 3) * 25; circ(sx, sy, 10); x.strokeStyle = '#e8305f'; x.lineWidth = 2.4; x.stroke(); spark(sx, sy, 5.5, '#e8305f'); }
      x.save(); x.translate(198, 86 + bob); rr(-8, -26, 16, 20, 6); fs('#8a5f3a', 2); rr(-14, -7, 28, 11, 3); fs('#e8305f', 2); x.restore();
      face(38, 104, 12, '#2a5bd7', 'smile'); break;
    }
    case 'onsen': { // インク温泉
      ground(); for (let k = 0; k < 7; k++) { const a = Math.PI + k / 6 * Math.PI; ell(120 + Math.cos(a) * 74, 116 + Math.sin(a) * 16, 11, 7); fs('#a39c92', 1.8); }
      ell(120, 116, 72, 15); fs('#9fd8e8', 2.4);
      face(120, 106, 14, '#e8305f', 'smile'); rr(108, 88, 24, 6, 2); fs('#fff', 1.6);
      x.save(); ell(120, 116, 70, 13.5); x.clip(); x.fillStyle = 'rgba(159,216,232,0.94)'; x.fillRect(40, 111, 160, 30); x.restore();
      x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(120, 112, 22, 3, 0, 0, Math.PI * 2); x.stroke();
      for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI; ell(120 + Math.cos(a) * 74, 117 + Math.sin(a) * 16, 12, 7.5); fs('#b4ada3', 1.8); }
      for (const sx of [70, 168, 194]) { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(sx, 100); x.bezierCurveTo(sx - 8, 86 + bob, sx + 8, 74, sx, 60 - bob); x.stroke(); } break;
    }
    case 'omikuji': { // おみくじ
      ground(); x.save(); x.translate(98, 100); x.rotate(-0.15);
      rr(-2, -42, 4, 18, 1); fs('#e9c69a', 1.6);
      P(-15, -26, 15, -26, 19, 0, 15, 26, -15, 26, -19, 0); x.closePath(); fs('#c9374f', 2.4); x.fillStyle = '#fff'; x.font = '900 11px serif'; x.textAlign = 'center'; x.fillText('みくじ', 0, 4); x.restore();
      x.save(); x.translate(158, 82 + bob); x.rotate(0.12); rr(-14, -30, 28, 60, 2); fs('#fffaf0', 2.2); x.fillStyle = '#c9374f'; x.font = '900 14px serif'; x.textAlign = 'center'; x.fillText('大', 0, -6); x.fillText('吉', 0, 13); x.restore();
      spark(186, 50, 6); spark(132, 50, 4); break;
    }
    case 'janken': { // 大王とじゃんけん
      ground(); king(180, 92, 1.4, 'smile');
      [['グー', '#ffd8e2'], ['チョキ', '#fff1a8'], ['パー', '#cfe0ff']].forEach(([s, c], i) => { const hx = 38 + i * 40, hy = 80 + (i === 1 ? -12 : 0) + Math.sin(t / 15 + i) * 2; circ(hx, hy, 18); fs(c, 2.4); x.fillStyle = INK; x.font = '900 10px sans-serif'; x.textAlign = 'center'; x.fillText(s, hx, hy + 4); });
      x.fillStyle = '#d1293f'; x.font = '900 18px sans-serif'; x.textAlign = 'center'; x.fillText('?!', 214, 52 + bob); break;
    }
    case 'bridge': { // おんぼろのつり橋
      x.fillStyle = grad(['#8fa58b', '#56664f'], 116, BOT); x.fillRect(LX, 116, RX - LX, BOT - 116);
      x.fillStyle = 'rgba(255,255,255,0.55)'; ell(120, 138, 54, 9); x.fill();
      for (const [a, b, top, edge] of [[LX, 70, 100, 70], [170, RX, 96, 170]]) { x.fillStyle = grad(['#c9a77a', '#8a6a48'], top, BOT); x.fillRect(a, top, b - a, BOT - top); x.strokeStyle = INK; x.lineWidth = 2.4; P(a, top, b, top); x.stroke(); P(edge, top, edge + (edge === 70 ? -6 : 6), BOT); x.stroke(); x.fillStyle = '#93d06f'; x.fillRect(a, top - 3, b - a, 3); }
      const by = u => (1 - u) * (1 - u) * 100 + 2 * (1 - u) * u * (124 + bob) + u * u * 96;
      x.strokeStyle = '#8a6a48'; x.lineWidth = 2; for (const dy of [0, -14]) { x.beginPath(); x.moveTo(70, 100 + dy); x.quadraticCurveTo(120, 124 + dy + bob, 170, 96 + dy); x.stroke(); }
      for (let k = 1; k < 10; k++) { const u = k / 10, bx = 70 + u * 100, yy = by(u); P(bx, yy, bx, yy - 14); x.strokeStyle = '#8a6a48'; x.lineWidth = 1.2; x.stroke(); if (k !== 6) { rr(bx - 4.5, yy - 2, 9, 4, 1); fs('#c99a68', 1.2); } }
      rr(198, 76, 28, 18, 3); fs('#c99a68', 2); rr(209, 80, 6, 6, 1); fs('#ffd23f', 1.2); spark(224, 68, 5);
      face(38, 74, 12, '#e8305f', 'flat'); break;
    }
    case 'painter': { // まちかどの絵かき
      ground(); x.strokeStyle = '#8a5f3a'; x.lineWidth = 3.5; P(134, 130, 150, 50); x.stroke(); P(190, 130, 170, 50); x.stroke(); P(162, 130, 162, 60); x.stroke();
      rr(128, 42, 66, 54, 2); fs('#fff', 2.4);
      x.save(); rr(131, 45, 60, 48, 1); x.clip(); x.fillStyle = '#bfe3fb'; x.fillRect(131, 45, 60, 48); x.fillStyle = '#93d06f'; ell(150, 96, 40, 16); x.fill(); ell(182, 98, 30, 12); x.fill(); circ(178, 58, 7); x.fillStyle = '#ffd23f'; x.fill(); x.restore();
      rr(126, 96, 70, 4, 1); fs('#8a5f3a', 1.6);
      face(86, 96, 14, '#7a4fd0', 'smile'); ell(86, 82, 15, 5); fs('#c9374f', 2); circ(93, 78, 3); fs('#c9374f', 1.6);
      x.save(); x.translate(50, 110); x.rotate(-0.3); ell(0, 0, 16, 10); fs('#e9c69a', 2); for (const [dx, dy, c] of [[-8, -3, '#e8305f'], [-1, -5, '#ffd23f'], [6, -2, '#5b8def'], [2, 4, '#33b06a']]) { circ(dx, dy, 2.6); x.fillStyle = c; x.fill(); } x.restore(); break;
    }
    case 'well': { // ねがいの井戸
      ground(); rr(91, 50, 6, 52, 2); fs('#8a5f3a', 2); rr(143, 50, 6, 52, 2); fs('#8a5f3a', 2);
      P(80, 54, 120, 30, 160, 54); x.closePath(); fs('#8a5f3a', 2.4);
      P(120, 54, 120, 72); x.strokeStyle = INK; x.lineWidth = 1.4; x.stroke(); rr(113, 72, 14, 12, 2); fs('#c99a68', 1.6);
      glow(120, 94, 30, 'rgba(180,220,255,0.65)');
      rr(86, 96, 68, 32, 4); fs('#b9b4ad', 2.4); x.strokeStyle = 'rgba(36,37,43,0.35)'; x.lineWidth = 1.2; for (const yy of [106, 117]) { P(86, yy, 154, yy); x.stroke(); } for (let k = 0; k < 4; k++) { const bx = 100 + k * 15 + (k % 2) * 4; P(bx, 96, bx, 106); x.stroke(); P(bx - 7, 106, bx - 7, 117); x.stroke(); }
      ell(120, 96, 34, 6); fs('#2d3a66', 2);
      for (let k = 0; k < 4; k++) spark(104 + k * 11, 88 - ((t / 2 + k * 9) % 26), 2.6, '#d9f1ff'); break;
    }
    case 'dojo': { // ラクガキ道場
      ground(); face(76, 94, 16, '#33b06a', 'flat'); rr(60, 83, 32, 5, 2); fs('#e8305f', 1.6); P(92, 85, 102, 80, 100, 92); x.closePath(); fs('#e8305f', 1.2);
      rr(160, 60, 16, 68, 3); fs('#d9b77a', 2.2); x.strokeStyle = '#8a5f3a'; x.lineWidth = 2; for (const yy of [72, 92, 112]) { P(160, yy, 176, yy); x.stroke(); }
      rr(150, 124, 36, 6, 2); fs('#8a5f3a', 1.6);
      spark(146, 86 + bob, 6); x.fillStyle = INK; x.font = '900 13px sans-serif'; x.textAlign = 'center'; x.fillText('せいっ！', 124, 104 + bob); break;
    }
    case 'doors': { // 2つのとびら
      ground(); for (const [dx, c, k] of [[54, '#e8305f', '#ffd23f'], [138, '#2a5bd7', '#fff']]) {
        x.beginPath(); x.moveTo(dx, 128); x.lineTo(dx, 60); x.arc(dx + 24, 60, 24, Math.PI, 0); x.lineTo(dx + 48, 128); x.closePath(); fs(c, 2.6);
        x.strokeStyle = 'rgba(36,37,43,0.4)'; x.lineWidth = 1.4; rr(dx + 8, 62, 32, 24, 3); x.stroke(); rr(dx + 8, 94, 32, 26, 3); x.stroke(); circ(dx + 39, 96, 3.5); fs(k, 1.6);
      }
      x.fillStyle = INK; x.font = '900 22px sans-serif'; x.textAlign = 'center'; x.fillText('?', 120, 54 + bob); break;
    }
    case 'ghost': { // おばけのラクガキ
      ground(); x.save(); x.setLineDash([3, 5]); x.strokeStyle = 'rgba(244,241,255,0.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(56, 124); x.quadraticCurveTo(86, 100, 108, 112); x.stroke(); x.restore();
      x.save(); x.translate(124, 74 + bob * 2); glow(0, 0, 44, 'rgba(220,215,255,0.45)');
      x.beginPath(); x.moveTo(-24, 30); x.lineTo(-24, -6); x.arc(0, -6, 24, Math.PI, 0); x.lineTo(24, 30); for (let k = 0; k < 4; k++) x.quadraticCurveTo(18 - k * 12, k % 2 ? 22 : 38, 12 - k * 12, 30); x.closePath(); fs('#f4f1ff', 2.4);
      x.fillStyle = INK; ell(-8, -6, 3.5, 5); x.fill(); ell(8, -6, 3.5, 5); x.fill(); ell(0, 8, 5, 4); x.fill();
      P(-24, 6, -36, -4); x.strokeStyle = INK; x.lineWidth = 2.4; x.stroke(); P(24, 6, 36, -6); x.stroke(); x.restore();
      face(198, 104, 12, '#e8305f', 'sad'); break;
    }
    case 'merchant': { // 旅の商人
      ground(); rr(110, 70, 92, 44, 3); fs('#c99a68', 2.4); x.beginPath(); x.moveTo(106, 72); x.quadraticCurveTo(156, 28, 206, 72); x.closePath(); fs('#f2e6c8', 2.4);
      card(138, 92, -0.2, '#ffe58a'); card(164, 90, 0.12, '#d9e4ff'); spark(186, 82, 5);
      for (const wx of [128, 186]) { circ(wx, 116, 12); fs('#8a5f3a', 2.4); circ(wx, 116, 4); fs('#c99a68', 1.6); }
      face(70, 96, 15, '#f2a65a', 'smile'); P(52, 82, 88, 82, 80, 68, 60, 68); x.closePath(); fs('#5b3a9a', 2); rr(46, 80, 48, 5, 2); fs('#5b3a9a', 2); break;
    }
    case 'cake': { // 大きなケーキ
      ground(); rr(54, 102, 132, 8, 2); fs('#c99a68', 2.2); for (const lx of [64, 170]) { rr(lx, 110, 6, 18, 1); fs('#8a5f3a', 1.6); }
      rr(80, 74, 80, 28, 4); fs('#fff4dc', 2.4); x.fillStyle = '#f7a9bf'; x.fillRect(81.5, 84, 77, 6); rr(90, 54, 60, 22, 4); fs('#fff4dc', 2.4); x.fillStyle = '#f7a9bf'; x.fillRect(91.5, 62, 57, 5);
      for (let k = 0; k < 4; k++) { circ(98 + k * 15, 53, 5); fs('#e8305f', 1.6); }
      glow(120, 28, 16, 'rgba(255,200,120,0.7)'); rr(118, 34, 4, 16, 1); fs('#5b8def', 1.4); x.beginPath(); x.moveTo(120, 22 + bob); x.quadraticCurveTo(126, 30, 120, 34); x.quadraticCurveTo(114, 30, 120, 22 + bob); fs('#ffb347', 1.4); break;
    }
    case 'favor': { // 大王のおねがい
      ground(); king(70, 102, 1.25, 'sad', false);
      cloud([[168, 114, 16], [188, 104, 19], [208, 114, 15], [152, 120, 10]], '#4f8f45', 3.5);
      x.strokeStyle = INK; x.lineWidth = 1.6; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, cx = 184 + Math.cos(a) * 26, cy = 112 + Math.sin(a) * 13; P(cx, cy, cx + Math.cos(a) * 5, cy + Math.sin(a) * 5); x.stroke(); }
      P(178, 100, 181, 90, 187, 96, 192, 87, 197, 96, 203, 90, 205, 100); x.closePath(); fs('#ffd23f', 2); spark(208, 84, 5);
      x.fillStyle = INK; x.font = '900 14px sans-serif'; x.textAlign = 'center'; x.fillText('…', 104, 70); break;
    }
    case 'capsule': { // タイムカプセル
      ground(); tree(198, 128, 1.6, '#6fbf73', '#9a6b45');
      ell(112, 126, 30, 7); fs('#6b4f35', 2);
      x.save(); x.translate(112, 118); x.rotate(-0.3); rr(-12, -16, 24, 30, 8); fs('#c9d2df', 2.4); rr(-12, -16, 24, 7, 4); fs('#e8305f', 2); x.restore();
      ell(78, 127, 14, 4); fs('#8a6a48', 1.6);
      x.save(); x.translate(152, 102); x.rotate(0.5); rr(-2, -26, 4, 30, 1); fs('#8a5f3a', 1.6); P(-8, 4, 8, 4, 6, 16, 0, 20, -6, 16); x.closePath(); fs('#9aa3b5', 2); x.restore();
      spark(98, 92 + bob, 5); break;
    }
    case 'tug': { // 大王とつなひき
      ground(); x.strokeStyle = INK; x.lineWidth = 6; P(30, 100, 210, 100); x.stroke(); x.strokeStyle = '#c4986a'; x.lineWidth = 3.6; x.stroke();
      P(120 + bob, 100, 120 + bob, 76, 137 + bob, 83, 120 + bob, 90); x.closePath(); fs('#ffd23f', 1.8);
      face(42, 94, 12, '#e8305f', 'flat'); face(74, 96, 12, '#2a5bd7', 'flat'); king(198, 96, 1.1, 'smile');
      x.save(); x.setLineDash([4, 4]); x.strokeStyle = '#e8305f'; x.lineWidth = 2; P(100, 106, 100, 128); x.stroke(); x.restore(); break;
    }
    case 'whack': { // 消しカスたたき
      ground(); for (const [hx, k] of [[60, 'crumb'], [120, null], [180, 'king']]) {
        ell(hx, 120, 24, 7); fs('#5b4a3a', 2.2);
        x.save(); x.beginPath(); x.rect(hx - 30, 60, 60, 60); x.ellipse(hx, 120, 24, 7, 0, 0, Math.PI); x.clip();
        if (k === 'crumb') { const y = 106 - Math.abs(bob); x.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2, r = 13 + (j % 2) * 4; x.lineTo(hx + Math.cos(a) * r, y + Math.sin(a) * r); } x.closePath(); fs('#9aa3b5', 2); x.fillStyle = INK; circ(hx - 5, y - 2, 2); x.fill(); circ(hx + 5, y - 2, 2); x.fill(); }
        if (k === 'king') king(hx, 104 + Math.abs(bob), 0.7, 'smile');
        x.restore();
      }
      x.save(); x.translate(132, 66); x.rotate(-0.6 + Math.sin(t / 8) * 0.2); rr(-3, 0, 6, 34, 2); fs('#c99a68', 1.8); rr(-16, -12, 32, 16, 4); fs('#e8305f', 2.2); x.restore();
      spark(70, 82, 6); break;
    }
    case 'stack': { // ラクガキつみき
      ground(); [[120, 50, '#c99a68'], [116, 46, '#ffd8e2'], [122, 42, '#cfe0ff'], [119, 38, '#ffd8e2'], [121, 34, '#cfe0ff']].forEach(([bx, w, c], i) => { rr(bx - w / 2, 116 - i * 12, w, 12, 2); fs(c, 2); });
      const sx = 120 + Math.sin(t / 25) * 50; rr(sx - 16, 40, 32, 12, 2); fs('#ffd8e2', 2);
      x.save(); x.setLineDash([3, 4]); x.strokeStyle = 'rgba(36,37,43,0.45)'; x.lineWidth = 1.5; P(sx, 54, sx, 64); x.stroke(); P(58, 46, 80, 46); x.stroke(); P(160, 46, 182, 46); x.stroke(); x.restore();
      face(48, 102, 11, '#e8305f', 'smile'); face(192, 102, 11, '#2a5bd7', 'smile'); break;
    }
    case 'sheet': { // インクの雨をうけとめろ
      ground(); rr(70, 129, 100, 9, 2); fs('#fff', 2); x.strokeStyle = '#e8305f'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(80, 135); x.quadraticCurveTo(110, 128, 130, 134); x.quadraticCurveTo(150, 138, 160, 132); x.stroke();
      x.beginPath(); x.moveTo(60, 98); x.quadraticCurveTo(120, 116 + bob, 180, 98); x.lineTo(180, 94); x.quadraticCurveTo(120, 110 + bob, 60, 94); x.closePath(); fs('#b693e8', 2.2);
      face(48, 106, 11, '#e8305f', 'flat'); face(192, 106, 11, '#2a5bd7', 'flat');
      for (const [dx, dy] of [[92, 30], [132, 14], [162, 44], [112, 58]]) { const yy = dy + (t / 2 % 20); x.beginPath(); x.moveTo(dx, yy - 10); x.quadraticCurveTo(dx + 6, yy - 1, dx, yy + 5); x.quadraticCurveTo(dx - 6, yy - 1, dx, yy - 10); fs('#2d3a66', 1.6); } break;
    }
    case 'rain': { // インクのどしゃぶり
      ground(); ell(120, 134, 38, 5); x.fillStyle = 'rgba(170,190,220,0.75)'; x.fill();
      face(120, 100, 16, '#2a5bd7', 'sad'); x.fillStyle = '#8fd0e8'; ell(110, 106 + Math.abs(bob), 2.4, 4); x.fill();
      for (const [dx, dy] of [[100, 66], [140, 62], [86, 86], [154, 90], [120, 56]]) { const yy = dy + (t / 2 % 14); x.beginPath(); x.moveTo(dx, yy - 7); x.quadraticCurveTo(dx + 4, yy - 1, dx, yy + 3); x.quadraticCurveTo(dx - 4, yy - 1, dx, yy - 7); fs('#2d3a66', 1.2); }
      for (const s of [-1, 1]) { x.strokeStyle = '#d9f1ff'; x.lineWidth = 2; P(120 + s * 30, 132, 120 + s * 38, 124); x.stroke(); }
      x.fillStyle = '#fff'; x.font = '900 13px sans-serif'; x.textAlign = 'center'; x.fillText('ザーー', 196, 60); break;
    }
    case 'maze': { // 消しゴムの迷路
      ground(); const W = [[40, 48, 70, 12], [40, 48, 12, 72], [130, 48, 70, 12], [188, 48, 12, 62], [70, 80, 80, 12], [100, 80, 12, 48], [40, 110, 50, 12], [150, 110, 50, 12]];
      W.forEach(([wx, wy, w, h]) => { rr(wx, wy, w, h, 3); fs('#fbe6ee', 2); });
      x.fillStyle = 'rgba(91,141,239,0.85)'; W.forEach(([wx, wy, w, h]) => { if (w > h) x.fillRect(wx + 1.5, wy + h - 4.5, Math.min(18, w - 3), 3); else x.fillRect(wx + 1.5, wy + h - 14, w - 3, 12); });
      face(130, 106, 9, '#e8305f', 'sad'); x.fillStyle = '#fff'; x.font = '900 15px sans-serif'; x.textAlign = 'center'; x.fillText('?', 150, 86 + bob); break;
    }
    case 'sleepy': { // ねむりの花畑
      ground(); glow(120, 84, 80, 'rgba(210,168,245,0.5)');
      for (const [fx, fy, c, s] of [[42, 90, '#d2a8f5', 1.2], [198, 86, '#f7a9bf', 1.3], [78, 108, '#f7a9bf', 0.8], [166, 110, '#d2a8f5', 0.8]]) {
        x.strokeStyle = '#4f8f45'; x.lineWidth = 2.4; P(fx, fy + 6, fx + Math.sin(t / 20) * 2, 130); x.stroke();
        for (let a = 0; a < 6; a++) { ell(fx + Math.cos(a * 1.05) * 9 * s, fy + Math.sin(a * 1.05) * 9 * s, 6 * s, 6 * s); fs(c, 1.4); } circ(fx, fy, 5 * s); fs('#ffe58a', 1.4);
      }
      face(120, 104, 14, '#e8305f', 'flat'); x.fillStyle = INK; x.font = '900 13px sans-serif'; x.textAlign = 'center'; x.fillText('Z', 144, 80); x.font = '900 10px sans-serif'; x.fillText('z', 156, 70); break;
    }
    case 'forget': { // わすれんぼう草
      ground(); for (const [gx, h] of [[56, 62], [80, 44], [176, 56]]) {
        x.strokeStyle = '#4c7a3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(gx, 128); x.quadraticCurveTo(gx - 10, 128 - h / 2, gx, 128 - h); x.stroke();
        x.strokeStyle = '#b693e8'; x.lineWidth = 2.6; x.beginPath(); for (let a = 0; a < 12; a += 0.3) { const r = a * 0.9; x.lineTo(gx + Math.cos(a + t / 20) * r, 120 - h + Math.sin(a + t / 20) * r); } x.stroke();
      }
      face(124, 100, 14, '#2a5bd7', 'flat'); x.fillStyle = INK; x.font = '900 16px sans-serif'; x.textAlign = 'center'; x.fillText('?', 124, 76 + bob);
      x.save(); x.globalAlpha = 0.6; card(204, 74 - bob, 0.25, '#ffe58a'); x.restore(); x.fillStyle = '#9aa3b5'; x.font = '900 12px sans-serif'; x.fillText('★', 204, 52 - bob); break;
    }
    case 'storm': { // 消しカスあらし
      ground(); x.strokeStyle = '#6b707d'; x.lineWidth = 2.4; for (let k = 0; k < 8; k++) { x.beginPath(); x.ellipse(176 + Math.sin(t / 8 + k) * 4, 22 + k * 13, 38 - k * 4, 5, 0, 0, Math.PI * 2); x.stroke(); }
      for (let k = 0; k < 9; k++) { const a = t / 10 + k * 0.7, cx = 176 + Math.cos(a) * (32 - k * 2), cy = 28 + k * 10; x.beginPath(); for (let j = 0; j < 7; j++) { const b = j / 7 * Math.PI * 2, r = 3 + (j % 2) * 2; x.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); } x.closePath(); fs('#9aa3b5', 1.2); }
      ell(112, 120, 18, 10); fs('#9a8b7a', 2);
      face(62, 100, 14, '#e8305f', 'sad'); x.strokeStyle = soft(0.5); x.lineWidth = 2; for (const yy of [92, 100, 108]) { P(28, yy, 42, yy); x.stroke(); } break;
    }
    default: x.fillStyle = INK; x.font = '900 40px sans-serif'; x.textAlign = 'center'; x.fillText('？', 120, 90);
  }
  x.restore();
}
