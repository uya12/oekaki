'use strict';

/* =====================================================
   ふしぎのマスのミニゲーム（2人で協力。とても難しい）
   - P1（ランナー・赤）：PCはキーボード（A・D／←→で動く、W・スペースで決定）。オンラインではホストのタップ
   - P2（サポーター・青）：PCはマウス。オンラインではゲストのタップ
   - ホストがゲームを動かし、ゲストには 60ms ごとにようすを送る（ゲストは操作をホストへ送る）
   - rope：大なわとび  catch：ハートキャッチ  cups：大王のカップあて
   - taiko：インクだいこ  guard：たからをまもれ  simon：おぼえて！大王のまね
   - tug：大王とつなひき  whack：消しカスたたき  stack：ラクガキつみき  sheet：インクの雨をうけとめろ
   結果は tier：2 = 大成功 / 1 = 成功 / 0 = 失敗
   ===================================================== */
const MG_W = 480, MG_H = 300, MG_INK = '#24252b', P1C = '#e8305f', P2C = '#2a5bd7';
let miniStop = null, miniCtl = null, miniView = null, miniS = null; // miniS：いま遊んでいるミニゲームのようす（たしかめ用）
const mgNewCtl = () => ({ x: null, dir: 0, step: 0, press: false, pick: null });
function mgPaper(x) {
  x.fillStyle = '#f7f9fc'; x.fillRect(0, 0, MG_W, MG_H); x.strokeStyle = 'rgba(150,185,220,0.35)'; x.lineWidth = 1; x.beginPath();
  for (let i = 0; i <= MG_W; i += 24) { x.moveTo(i, 0); x.lineTo(i, MG_H); } for (let j = 0; j <= MG_H; j += 24) { x.moveTo(0, j); x.lineTo(MG_W, j); } x.stroke();
}
function mgText(x, s, X, Y, size = 20, col = MG_INK) { x.font = `900 ${size}px 'Zen Maru Gothic', sans-serif`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#fff'; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y); }
function mgRR(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function mgHeart(x, cx, cy, s, col) { x.beginPath(); x.moveTo(cx, cy + s * 0.9); x.bezierCurveTo(cx - s * 1.4, cy - s * 0.2, cx - s * 0.6, cy - s * 1.3, cx, cy - s * 0.5); x.bezierCurveTo(cx + s * 0.6, cy - s * 1.3, cx + s * 1.4, cy - s * 0.2, cx, cy + s * 0.9); x.fillStyle = col; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2; x.stroke(); }
function mgLegend(x, S, p1, p2) { // 下に、だれがどう操作するか
  const on = S.online;
  x.font = "900 12px 'Zen Maru Gothic', sans-serif"; x.textAlign = 'left'; x.fillStyle = P1C; x.fillText(on ? 'P1：ホストがタップ' : `P1 ランナー：${p1}`, 10, MG_H - 8);
  x.textAlign = 'right'; x.fillStyle = P2C; x.fillText(on ? 'P2：ゲストがタップ' : `P2 サポーター：${p2}`, MG_W - 10, MG_H - 8);
}

const MG = {
  /* ---- 大なわとび：なわが下に来たら、2人ともジャンプ。20回めざす（3回ひっかかったらおしまい） ---- */
  rope: {
    AIR: 320, HJ: 42, CLEAR: 12, GOAL: 20, LIVES: 3, // セーフになるのは、なわが来る前後 0.13秒くらいのジャンプだけ
    init: () => ({ t: 0, th: Math.PI, per: 1400, jumps: 0, miss: 0, pl: [{ jt: -9999, who: '' }, { jt: -9999, who: '' }], stop: 1300, msg: 'なわが下に来たら、2人ともジャンプ！', msgT: 0, msgC: '#5d6170', endT: 0, over: false, tier: 0 }),
    h(S, i) { const R = MG.rope, u = (S.t - S.pl[i].jt) / R.AIR; return u > 0 && u < 1 ? 4 * R.HJ * u * (1 - u) : 0; },
    base: S => Math.max(680, 1400 - S.jumps * 40), // とぶたびに、だんだん速く
    say(S, msg, col) { S.msg = msg; S.msgT = S.t; S.msgC = col; },
    update(S, dt, C) {
      S.t += dt; const R = MG.rope;
      for (const i of [0, 1]) if (C[i + 1].press && S.t - S.pl[i].jt >= R.AIR) { S.pl[i].jt = S.t; SFX.jump(); } // 空中ではとべない
      if (S.endT) { if (S.t > S.endT) S.over = true; return; }
      if (S.stop > 0) { S.stop -= dt; return; }
      const prev = S.th; S.th += dt / S.per * Math.PI * 2;
      if (Math.floor(prev / (Math.PI * 2)) === Math.floor(S.th / (Math.PI * 2))) return;
      // なわが足もとを通った：2人とも空中ならセーフ
      const caught = [0, 1].filter(i => R.h(S, i) < R.CLEAR);
      if (caught.length) {
        S.miss++; SFX.hurt(); S.stop = 1100; S.th = Math.PI; S.per = R.base(S);
        R.say(S, caught.length === 2 ? '2人ともひっかかった！' : `${caught[0] ? 'P2' : 'P1'}がひっかかった！`, '#d1293f');
        if (S.miss >= R.LIVES) { S.endT = S.t + 1300; S.tier = S.jumps >= 12 ? 1 : 0; R.say(S, `おしまい！ ${S.jumps}回とべた`, S.tier ? '#2a9d5c' : '#d1293f'); }
        return;
      }
      S.jumps++; SFX.pick();
      if (S.jumps >= R.GOAL) { S.endT = S.t + 1300; S.tier = 2; R.say(S, `${R.GOAL}回とべた！ 大成功！`, '#e0a100'); return; }
      const b = R.base(S), fast = S.jumps >= 8 && Math.random() < 0.22; // ときどき「はやまわし」
      S.per = fast ? b * 0.68 : S.jumps >= 5 ? b * (0.88 + Math.random() * 0.24) : b;
      if (fast) R.say(S, 'はやまわし！', '#e07a00');
    },
    draw(S, x) {
      mgPaper(x); const R = MG.rope, GY = 240, L = 92, RR = 388, HY = 150;
      mgText(x, `大なわとび　${S.jumps} / ${R.GOAL}回`, MG_W / 2, 28, 19);
      for (let k = 0; k < R.LIVES; k++) mgHeart(x, MG_W / 2 - 20 + k * 20, 48, 7, k < R.LIVES - S.miss ? '#f27eb1' : '#dfe3ea');
      x.fillStyle = '#e3e6ee'; x.fillRect(0, GY, MG_W, MG_H - GY); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, GY); x.lineTo(MG_W, GY); x.stroke();
      const ry = HY + 90 * Math.cos(S.th), front = Math.sin(S.th) < 0; // おりてくるときは手前
      const rope = () => { x.beginPath(); x.moveTo(L, HY); x.quadraticCurveTo(MG_W / 2, 2 * ry - HY, RR, HY); x.strokeStyle = '#7a4fd0'; x.lineWidth = front ? 4.5 : 2.5; x.stroke(); };
      if (!front) { x.globalAlpha = 0.5; rope(); x.globalAlpha = 1; }
      for (const [ex, hx] of [[50, L], [430, RR]]) { // なわをまわす消しゴム
        mgRR(x, ex - 22, 160, 44, 70, 8); x.fillStyle = '#fbe6ee'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#5b8def'; x.fillRect(ex - 22, 196, 44, 14);
        x.fillStyle = MG_INK; x.beginPath(); x.arc(ex - 7, 178, 3, 0, Math.PI * 2); x.arc(ex + 7, 178, 3, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.moveTo(ex, 190); x.lineTo(hx, HY); x.lineWidth = 3; x.stroke();
      }
      [[214, P1C], [266, P2C]].forEach(([px, col], i) => { // P1・P2
        const h = R.h(S, i), y = GY - 30 - h;
        x.fillStyle = 'rgba(36,37,43,0.15)'; x.beginPath(); x.ellipse(px, GY + 3, 15 - h / 6, 3, 0, 0, Math.PI * 2); x.fill();
        x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px - 5, y + 14); x.lineTo(px - 7 + (h ? 3 : 0), y + 28 - (h ? 6 : 0)); x.moveTo(px + 5, y + 14); x.lineTo(px + 7 - (h ? 3 : 0), y + 28 - (h ? 6 : 0)); x.stroke();
        x.beginPath(); x.arc(px, y, 15, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 3; x.stroke(); x.beginPath(); x.arc(px, y, 12, 0, Math.PI * 2); x.strokeStyle = col; x.lineWidth = 3; x.stroke();
        x.fillStyle = MG_INK; x.beginPath(); x.arc(px - 5, y - 2, 1.8, 0, Math.PI * 2); x.arc(px + 5, y - 2, 1.8, 0, Math.PI * 2); x.fill();
        mgText(x, i ? 'P2' : 'P1', px, GY + 22, 13, col);
      });
      if (front) rope();
      if (S.msg && S.t - S.msgT < (S.msgT ? 1300 : 2600)) mgText(x, S.msg, MG_W / 2, 102, S.msg.length > 12 ? 17 : 22, S.msgC);
      mgLegend(x, S, 'W・スペースでジャンプ', 'クリックでジャンプ');
    }
  },
  /* ---- ハートキャッチ：2つのかごで受け止める。金のハートは2人のかごをそろえないと取れない（15秒） ---- */
  catch: {
    init: () => ({ t: 0, dur: 15000, items: [], b: [{ x: 170 }, { x: 310 }], score: 0, next: 600, pops: [], id: 0, over: false, tier: 0 }),
    update(S, dt, C) {
      S.t += dt; const left = S.dur - S.t;
      S.b.forEach((b, i) => { const c = C[i + 1]; if (c.x != null) b.x += (c.x - b.x) * Math.min(1, 0.3 * dt / 16.7); else b.x += c.dir * 0.5 * dt; b.x = Math.max(32, Math.min(MG_W - 32, b.x)); });
      if (S.t >= S.next && left > 600) {
        const q = Math.random(), k = q < 0.34 ? 'crumb' : q < 0.43 ? 'gold' : q < 0.72 ? 'heart' : 'card';
        S.items.push({ i: ++S.id, x: Math.round(26 + Math.random() * (MG_W - 52)), y: -20, v: (0.2 + S.t / S.dur * 0.22 + Math.random() * 0.08) * (k === 'gold' ? 0.75 : 1), k });
        S.next = S.t + 190 + Math.random() * 170 - S.t / S.dur * 70;
      }
      const BY = MG_H - 56;
      for (const it of S.items) {
        it.y += it.v * dt;
        if (it.done || it.y < BY - 10) continue;
        const near = S.b.map(b => Math.abs(b.x - it.x) < 32);
        if (it.y <= BY + 12) {
          if (it.k === 'gold') { if (near[0] && near[1]) { it.done = 1; S.score += 5; S.pops.push({ x: it.x, y: BY - 20, s: '+5 2人で！', c: '#e0a100', t: S.t }); SFX.pick(); } }
          else if (near[0] || near[1]) { it.done = 1; const p = it.k === 'crumb' ? -3 : 1; S.score = Math.max(0, S.score + p); S.pops.push({ x: it.x, y: BY - 20, s: p > 0 ? '+1' : '−3', c: p > 0 ? '#2a9d5c' : '#d1293f', t: S.t }); if (p > 0) SFX.pick(); else SFX.hurt(); }
        } else if (it.k === 'gold' && !it.done) { it.done = 2; S.pops.push({ x: it.x, y: BY, s: '2人でそろえて！', c: '#d1293f', t: S.t }); }
      }
      S.items = S.items.filter(it => !it.done && it.y < MG_H + 30);
      S.pops = S.pops.filter(p => S.t - p.t < 700);
      if (left <= 0) { S.over = true; S.tier = S.score >= 30 ? 2 : S.score >= 16 ? 1 : 0; }
    },
    draw(S, x) {
      mgPaper(x); const BY = MG_H - 56;
      for (const it of S.items) {
        if (it.k === 'heart') mgHeart(x, it.x, it.y, 11, '#f27eb1');
        else if (it.k === 'gold') { mgHeart(x, it.x, it.y, 17, '#ffd23f'); mgText(x, '2人', it.x, it.y + 4, 11, '#8a5a00'); }
        else if (it.k === 'card') { mgRR(x, it.x - 10, it.y - 13, 20, 26, 3); x.fillStyle = '#ffe58a'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2; x.stroke(); }
        else { x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, r = 11 + (k % 2) * 4; x.lineTo(it.x + Math.cos(a) * r, it.y + Math.sin(a) * r); } x.closePath(); x.fillStyle = '#9aa3b5'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2; x.stroke(); }
      }
      S.b.forEach((b, i) => {
        x.beginPath(); x.moveTo(b.x - 32, BY); x.lineTo(b.x + 32, BY); x.lineTo(b.x + 24, BY + 28); x.lineTo(b.x - 24, BY + 28); x.closePath(); x.fillStyle = i ? '#cfe0ff' : '#ffd8e2'; x.fill(); x.strokeStyle = i ? P2C : P1C; x.lineWidth = 3; x.stroke();
        mgText(x, i ? 'P2' : 'P1', b.x, BY + 20, 12, i ? P2C : P1C);
      });
      for (const p of S.pops) mgText(x, p.s, p.x, p.y - (S.t - p.t) / 25, 15, p.c);
      mgText(x, `ハートキャッチ　のこり ${Math.max(0, Math.ceil((S.dur - S.t) / 1000))}秒`, MG_W / 2, 28, 18); mgText(x, `とくてん ${S.score} / 30`, MG_W - 70, 54, 14, '#5b3a9a');
      if (S.t < 2200) mgText(x, '灰色の消しカスは −3。金のハートは2人のかごをそろえて！', MG_W / 2, MG_H / 2, 14, '#5d6170');
      mgLegend(x, S, 'A・D／←→で動かす', 'マウスで動かす');
    }
  },
  /* ---- 大王のカップあて：5つのカップ・2つの星。2人で1つずつ当てる ---- */
  cups: {
    init() {
      const st = []; while (st.length < 2) { const k = Math.floor(Math.random() * 5); if (!st.includes(k)) st.push(k); }
      const sw = []; for (let k = 0; k < 16; k++) { const a = Math.floor(Math.random() * 5); let b = Math.floor(Math.random() * 4); if (b >= a) b++; sw.push([a, b]); }
      return { t: 0, stars: st, sw, sel: [null, null], cur: 0, resT: null, over: false, tier: 0 };
    },
    dur: k => Math.max(140, 340 - k * 14),
    pos(S) { // いまのカップの位置（並んでいる場所の番号と、動いている途中のずれ）
      const p = [0, 1, 2, 3, 4]; let acc = 1700, mv = null;
      for (let k = 0; k < S.sw.length; k++) {
        const d = MG.cups.dur(k); if (S.t < acc) break;
        const [a, b] = S.sw[k], ca = p.indexOf(a), cb = p.indexOf(b);
        if (S.t < acc + d) { mv = { ca, cb, f: (S.t - acc) / d }; break; }
        p[ca] = b; p[cb] = a; acc += d;
      }
      return { p, mv, end: 1700 + S.sw.reduce((s, _, k) => s + MG.cups.dur(k), 0) };
    },
    cx: i => 56 + i * 92,
    update(S, dt, C) {
      S.t += dt; const { p, end } = MG.cups.pos(S);
      if (S.resT != null) { if (S.t - S.resT > 1500) S.over = true; return; }
      if (S.t < end + 100) return;
      const cupAt = ([X, Y]) => { for (let c = 0; c < 5; c++) if (Math.abs(X - MG.cups.cx(p[c])) < 40 && Math.abs(Y - 170) < 70) return c; return null; };
      const choose = (who, c) => { if (c == null || S.sel[who] != null || S.sel[1 - who] === c) return; S.sel[who] = c; SFX.pick(); };
      // P1：キーボードで選んでWで決定、またはタップ
      if (C[1].step) S.cur = (S.cur + C[1].step + 5) % 5;
      if (C[1].pick) choose(0, cupAt(C[1].pick)); else if (C[1].press) choose(0, p.indexOf(S.cur));
      if (C[2].pick) choose(1, cupAt(C[2].pick));
      if (S.sel[0] != null && S.sel[1] != null) { S.tier = S.sel.filter(c => S.stars.includes(c)).length; S.resT = S.t; }
    },
    draw(S, x) {
      mgPaper(x); const { p, mv, end } = MG.cups.pos(S), CY = 170, res = S.resT != null;
      const phase = S.t < 1500 ? 'show' : S.t < end + 100 ? 'shuffle' : res ? 'result' : 'pick', n = res ? S.tier : 0;
      mgText(x, '大王のカップあて', MG_W / 2, 28, 18);
      mgText(x, phase === 'show' ? '星は2つ！ よく見て…' : phase === 'shuffle' ? 'シャッフル中…' : phase === 'pick' ? '2人で1つずつ、星のカップをえらぼう' : n === 2 ? '2人とも当たり！' : n === 1 ? '1人だけ当たり…' : 'ふたりともはずれ…', MG_W / 2, 56, res ? 22 : 15, res ? (n === 2 ? '#e0a100' : n === 1 ? '#2a9d5c' : '#d1293f') : '#5d6170');
      mgRR(x, 14, 10, 46, 26, 6); x.fillStyle = '#fbe6ee'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2; x.stroke(); x.fillStyle = '#5b8def'; x.fillRect(14, 10, 14, 26); x.fillStyle = MG_INK; x.beginPath(); x.arc(40, 21, 2.3, 0, 7); x.arc(50, 21, 2.3, 0, 7); x.fill();
      for (let c = 0; c < 5; c++) {
        let cx = MG.cups.cx(p[c]), dy = 0;
        if (mv && (c === mv.ca || c === mv.cb)) { const to = c === mv.ca ? p[mv.cb] : p[mv.ca], e = (1 - Math.cos(mv.f * Math.PI)) / 2; cx = MG.cups.cx(p[c]) + (MG.cups.cx(to) - MG.cups.cx(p[c])) * e; dy = -Math.sin(mv.f * Math.PI) * 22 * (c === mv.ca ? 1 : -1); }
        const lift = phase === 'show' || (res && (S.stars.includes(c) || S.sel.includes(c))) ? 42 : 0, y = CY - lift + dy;
        if (S.stars.includes(c) && lift) { x.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 6 : 14; x.lineTo(cx + Math.cos(a) * r, CY + 22 + Math.sin(a) * r); } x.closePath(); x.fillStyle = '#ffd23f'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2; x.stroke(); }
        x.beginPath(); x.moveTo(cx - 24, y - 26); x.lineTo(cx + 24, y - 26); x.lineTo(cx + 32, y + 36); x.lineTo(cx - 32, y + 36); x.closePath(); x.fillStyle = '#e8305f'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.stroke();
        x.fillStyle = 'rgba(255,255,255,0.45)'; x.fillRect(cx - 17, y - 18, 7, 48);
        S.sel.forEach((s, w) => { if (s === c) { x.strokeStyle = w ? P2C : P1C; x.lineWidth = 4; x.strokeRect(cx - 38 + w * 4, y - 32 + w * 4, 76 - w * 8, 74 - w * 8); mgText(x, w ? 'P2' : 'P1', cx, y - 38, 13, w ? P2C : P1C); } });
        if (phase === 'pick' && !S.online && S.sel[0] == null && p[c] === S.cur) { x.setLineDash([5, 4]); x.strokeStyle = P1C; x.lineWidth = 2.5; x.strokeRect(cx - 36, y - 30, 72, 70); x.setLineDash([]); }
      }
      x.fillStyle = '#c9d2df'; x.fillRect(0, CY + 36, MG_W, 4);
      mgLegend(x, S, 'A・Dでえらんで W で決定', 'クリックでえらぶ');
    }
  },
  /* ---- インクだいこ：P1は赤の列、P2は青の列のノーツをたたく。金のノーツは2人同時に（約20秒） ---- */
  taiko: {
    init() {
      const notes = []; let tt = 1600, gap = 650;
      for (let k = 0; k < 34; k++) { const q = Math.random(); notes.push({ t: Math.round(tt), l: q < 0.2 ? 2 : q < 0.6 ? 0 : 1, h: [0, 0], miss: 0 }); tt += gap * (0.6 + Math.random() * 0.6); gap = Math.max(300, gap - 12); }
      return { t: 0, notes, hit: 0, need: notes.reduce((s, n) => s + (n.l === 2 ? 2 : 1), 0), pops: [], over: false, tier: 0, end: notes[notes.length - 1].t + 900 };
    },
    TRAVEL: 1150, LINE: 226,
    update(S, dt, C) {
      S.t += dt;
      for (const w of [0, 1]) if (C[w + 1].press) { // たたいた：いちばん近いノーツ
        let best = null, bd = 1e9;
        for (const n of S.notes) { if ((n.l !== w && n.l !== 2) || n.h[w] || n.miss) continue; const d = Math.abs(S.t - n.t); if (d < bd) { bd = d; best = n; } }
        if (best && bd <= 75) { best.h[w] = 1; S.hit++; S.pops.push({ x: w ? 310 : 170, s: bd <= 30 ? 'ぴったり' : 'よし', c: bd <= 30 ? '#e0a100' : '#2a9d5c', t: S.t }); SFX.pick(); }
        else { S.hit = Math.max(0, S.hit - 1); S.pops.push({ x: w ? 310 : 170, s: 'からうち −1', c: '#d1293f', t: S.t }); } // れんだはできない
      }
      for (const n of S.notes) if (!n.miss && S.t > n.t + 120) { const need = n.l === 2 ? [0, 1] : [n.l]; if (need.some(w => !n.h[w])) { n.miss = 1; for (const w of need) if (!n.h[w]) S.pops.push({ x: w ? 310 : 170, s: n.l === 2 ? 'そろえて！' : 'ミス', c: '#d1293f', t: S.t }); } }
      S.pops = S.pops.filter((p, i) => S.t - p.t < 600 && !S.pops.some((q, j) => j > i && q.x === p.x)); // 列ごとに、いちばん新しい表示だけ
      if (S.t > S.end) { S.over = true; const r = S.hit / S.need; S.tier = r >= 0.9 ? 2 : r >= 0.72 ? 1 : 0; }
    },
    draw(S, x) {
      mgPaper(x); const L = MG.taiko.LINE, T = MG.taiko.TRAVEL;
      mgText(x, 'インクだいこ', MG_W / 2, 26, 18); mgText(x, `${Math.round(S.hit / S.need * 100)}%（90%で大成功・からうちは−1）`, MG_W / 2, 50, 13, '#5b3a9a');
      for (const [lx, col, soft] of [[170, P1C, '#ffd8e2'], [310, P2C, '#cfe0ff']]) { x.fillStyle = soft; x.fillRect(lx - 34, 62, 68, MG_H - 92); x.beginPath(); x.arc(lx, L, 24, 0, Math.PI * 2); x.strokeStyle = col; x.lineWidth = 4; x.stroke(); }
      for (const n of S.notes) {
        const y = L - (n.t - S.t) / T * 190; if (y < 74 || y > MG_H) continue; x.globalAlpha = Math.min(1, (y - 74) / 26); // 上の文字にかからないように、すっと出てくる
        const lanes = n.l === 2 ? [0, 1] : [n.l];
        if (n.l === 2) { x.fillStyle = '#ffd23f'; x.fillRect(170, y - 4, 140, 8); }
        for (const w of lanes) { if (n.h[w]) continue; x.beginPath(); x.arc(w ? 310 : 170, y, 18, 0, Math.PI * 2); x.fillStyle = n.l === 2 ? '#ffd23f' : w ? P2C : P1C; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.stroke(); }
      }
      x.globalAlpha = 1;
      for (const p of S.pops) mgText(x, p.s, p.x, L - 40 - (S.t - p.t) / 20, 15, p.c);
      if (S.t < 1500) mgText(x, '線の円に来たらたたく！ 金のノーツは2人同時に', MG_W / 2, 120, 15, '#5d6170');
      mgLegend(x, S, 'W・スペースでたたく', 'クリックでたたく');
    }
  },
  /* ---- たからをまもれ：大王が投げる消しカスを、左右の盾で止める（20秒） ---- */
  guard: {
    init: () => ({ t: 0, dur: 20000, shots: [], pads: [{ x: 180 }, { x: 300 }], hits: 0, blocks: 0, next: 900, pops: [], over: false, tier: 0, id: 0 }),
    PY: 150, TX: 240, TY: 262,
    update(S, dt, C) {
      S.t += dt; const G = MG.guard, left = S.dur - S.t;
      S.pads.forEach((p, i) => { const c = C[i + 1]; if (c.x != null) p.x += (c.x - p.x) * Math.min(1, 0.3 * dt / 16.7); else p.x += c.dir * 0.45 * dt; p.x = i ? Math.max(245, Math.min(455, p.x)) : Math.max(25, Math.min(235, p.x)); });
      if (S.t >= S.next && left > 800) {
        const sx = 20 + Math.random() * 440, sy = -10, sp = (0.15 + S.t / S.dur * 0.17 + Math.random() * 0.05) * (S.t > 7000 && Math.random() < 0.3 ? 1.5 : 1), d = Math.hypot(G.TX - sx, G.TY - sy);
        S.shots.push({ i: ++S.id, x: sx, y: sy, vx: (G.TX - sx) / d * sp, vy: (G.TY - sy) / d * sp, py: sy });
        S.next = S.t + Math.max(230, 520 - S.t / S.dur * 300) * (0.7 + Math.random() * 0.6);
      }
      for (const s of S.shots) {
        s.py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
        if (!s.done && s.py < G.PY && s.y >= G.PY) { const w = s.x < 240 ? 0 : 1; if (Math.abs(s.x - S.pads[w].x) < 24) { s.done = 1; S.blocks++; S.pops.push({ x: s.x, y: G.PY - 14, s: 'ガード', c: w ? P2C : P1C, t: S.t }); SFX.pick(); } }
        if (!s.done && Math.hypot(s.x - G.TX, s.y - G.TY) < 22) { s.done = 2; S.hits++; S.pops.push({ x: G.TX, y: G.TY - 30, s: 'あたった！', c: '#d1293f', t: S.t }); SFX.hurt(); }
      }
      S.shots = S.shots.filter(s => !s.done && s.y < MG_H + 20);
      S.pops = S.pops.filter(p => S.t - p.t < 600);
      if (left <= 0) { S.over = true; S.tier = S.hits <= 1 ? 2 : S.hits <= 4 ? 1 : 0; }
    },
    draw(S, x) {
      mgPaper(x); const G = MG.guard;
      mgText(x, `たからをまもれ　のこり ${Math.max(0, Math.ceil((S.dur - S.t) / 1000))}秒`, MG_W / 2, 26, 18); mgText(x, `あたった ${S.hits}回（1回までで大成功）`, MG_W / 2, 50, 13, S.hits > 1 ? '#d1293f' : '#5b3a9a');
      x.setLineDash([4, 5]); x.strokeStyle = '#c9d2df'; x.lineWidth = 2; x.beginPath(); x.moveTo(240, G.PY - 40); x.lineTo(240, G.PY + 20); x.stroke(); x.setLineDash([]);
      mgRR(x, G.TX - 22, G.TY - 14, 44, 28, 5); x.fillStyle = '#d9ad7c'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#ffd23f'; x.fillRect(G.TX - 5, G.TY - 6, 10, 10);
      mgRR(x, 14, 8, 46, 26, 6); x.fillStyle = '#fbe6ee'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2; x.stroke(); x.fillStyle = '#5b8def'; x.fillRect(14, 8, 14, 26);
      for (const s of S.shots) { x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, r = 7 + (k % 2) * 3; x.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); } x.closePath(); x.fillStyle = '#9aa3b5'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 1.8; x.stroke(); }
      S.pads.forEach((p, i) => { mgRR(x, p.x - 24, G.PY - 5, 48, 10, 5); x.fillStyle = i ? '#cfe0ff' : '#ffd8e2'; x.fill(); x.strokeStyle = i ? P2C : P1C; x.lineWidth = 3; x.stroke(); mgText(x, i ? 'P2' : 'P1', p.x, G.PY + 22, 11, i ? P2C : P1C); });
      for (const p of S.pops) mgText(x, p.s, p.x, p.y - (S.t - p.t) / 25, 13, p.c);
      mgLegend(x, S, 'A・D／←→で左の盾', 'マウスで右の盾');
    }
  },
  /* ---- おぼえて！大王のまね：光った順番をおぼえて、2人で手分けしてたたく ---- */
  simon: {
    init: () => ({ t: 0, seq: [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)], ph: 'show', phT: 600, idx: 0, flash: -1, flashT: 0, best: 0, over: false, tier: 0, msg: '' }),
    PX: [96, 192, 288, 384], PY: 168,
    gap: S => Math.max(260, 470 - S.seq.length * 28),
    update(S, dt, C) {
      S.t += dt; const M = MG.simon;
      if (S.ph === 'show') { // 順番に光らせる
        const k = Math.floor((S.t - S.phT) / M.gap(S));
        S.flash = k >= 0 && k < S.seq.length && (S.t - S.phT) % M.gap(S) < M.gap(S) * 0.7 ? S.seq[k] : -1;
        if (k >= S.seq.length) { S.ph = 'input'; S.idx = 0; S.phT = S.t; S.flash = -1; }
        return;
      }
      if (S.ph === 'wait') { if (S.t > S.phT) { S.ph = 'show'; S.phT = S.t + 300; } return; }
      if (S.ph === 'end') { if (S.t > S.phT) S.over = true; return; }
      const presses = [];
      if (C[1].step) presses.push(C[1].step < 0 ? 0 : 1); // P1：A＝1つめ、D＝2つめ
      for (const w of [1, 2]) if (C[w].pick) { const [X, Y] = C[w].pick; M.PX.forEach((px, i) => { if (Math.hypot(X - px, Y - M.PY) < 44 && (w === 1 ? i < 2 : i >= 2)) presses.push(i); }); }
      for (const pad of presses) {
        S.flash = pad; S.flashT = S.t;
        if (pad === S.seq[S.idx]) {
          SFX.pick(); S.idx++;
          if (S.idx >= S.seq.length) { S.best = S.seq.length; if (S.seq.length >= 9) { S.ph = 'end'; S.phT = S.t + 1000; S.msg = '大成功！'; S.tier = 2; return; } S.seq.push(Math.floor(Math.random() * 4)); S.ph = 'wait'; S.phT = S.t + 700; S.msg = 'せいかい！'; return; }
        } else { SFX.hurt(); S.ph = 'end'; S.phT = S.t + 1200; S.tier = S.best >= 6 ? 1 : 0; S.msg = `まちがい…（${S.best}こまで）`; return; }
      }
      if (S.t - Math.max(S.phT, S.flashT) > 4000) { S.ph = 'end'; S.phT = S.t + 1200; S.tier = S.best >= 6 ? 1 : 0; S.msg = '時間切れ…'; }
      if (S.t - S.flashT > 220) S.flash = -1;
    },
    draw(S, x) {
      mgPaper(x); const M = MG.simon, cols = ['#e8305f', '#f2a65a', '#2a5bd7', '#33b06a'];
      mgText(x, `おぼえて！大王のまね　${S.seq.length}こ`, MG_W / 2, 26, 18); mgText(x, '9こ全部できたら大成功（6こで成功）', MG_W / 2, 50, 13, '#5b3a9a');
      M.PX.forEach((px, i) => {
        const on = S.flash === i; x.beginPath(); x.arc(px, M.PY, on ? 42 : 36, 0, Math.PI * 2); x.fillStyle = on ? cols[i] : '#fff'; x.fill(); x.strokeStyle = cols[i]; x.lineWidth = 6; x.stroke();
        mgText(x, i < 2 ? (S.online ? 'P1' : ['A', 'D'][i]) : 'P2', px, M.PY + 7, 18, on ? MG_INK : cols[i]);
      });
      mgText(x, S.ph === 'show' ? 'よく見て…' : S.ph === 'input' ? `たたいて！（${S.idx} / ${S.seq.length}）` : S.msg, MG_W / 2, 248, 17, S.ph === 'end' && S.tier === 0 ? '#d1293f' : '#5d6170');
      mgLegend(x, S, '左の2つ：A・D', '右の2つ：クリック');
    }
  },
  /* ---- 大王とつなひき：2人が同時に引くと強い。連打はつかれて効かない ---- */
  tug: {
    GOAL: 100, REST: 260, SYNC: 200,
    init: () => ({ t: 0, dur: 15000, pos: 0, last: [-9999, -9999], pull: [-9999, -9999], pops: [], over: false, tier: 0, endT: 0, msg: '' }),
    update(S, dt, C) {
      S.t += dt; const T = MG.tug;
      if (S.endT) { if (S.t > S.endT) S.over = true; return; }
      for (const i of [0, 1]) {
        if (!C[i + 1].press) continue;
        if (S.t - S.last[i] < T.REST) { if (!S.pops.some(p => p.who === i)) S.pops.push({ x: i ? 330 : 150, y: 262, s: `P${i + 1} つかれた！`, c: '#d1293f', t: S.t, who: i }); S.last[i] = S.t; continue; } // 連打しすぎ
        S.last[i] = S.t; S.pull[i] = S.t; S.pos -= 1.4;
        if (S.t - S.last[1 - i] < T.SYNC && S.pull[1 - i] === S.last[1 - i]) { S.pos -= 6; S.pops.push({ x: 120, y: 120, s: 'そろった！', c: '#e0a100', t: S.t }); SFX.pick(); } // 2人そろって引いた
      }
      S.pos += (0.0105 + S.t / S.dur * 0.006) * dt; // 大王が引っぱる
      S.pops = S.pops.filter(p => S.t - p.t < 600);
      if (S.pos <= -T.GOAL) { S.endT = S.t + 1100; S.tier = 2; S.msg = '大王に勝った！'; SFX.pick(); }
      else if (S.pos >= T.GOAL) { S.endT = S.t + 1100; S.tier = 0; S.msg = '引っぱられた…'; SFX.hurt(); }
      else if (S.t >= S.dur) { S.endT = S.t + 1100; S.tier = S.pos < 0 ? 1 : 0; S.msg = S.pos < 0 ? '時間切れ！ こちらが優勢' : '時間切れ…'; }
    },
    draw(S, x) {
      mgPaper(x); const T = MG.tug, cx = 240 + S.pos * 1.2, Y = 170;
      mgText(x, `大王とつなひき　のこり ${Math.max(0, Math.ceil((S.dur - S.t) / 1000))}秒`, MG_W / 2, 26, 18); mgText(x, '2人同時に引くと、力が何倍にも！（連打はつかれる）', MG_W / 2, 50, 13, '#5b3a9a');
      x.fillStyle = '#e3e6ee'; x.fillRect(0, 214, MG_W, MG_H - 214); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 214); x.lineTo(MG_W, 214); x.stroke();
      for (const [lx, c, s] of [[240 - T.GOAL * 1.2, P1C, 'ゴール'], [240 + T.GOAL * 1.2, '#7a7f8c', '負け']]) { x.setLineDash([6, 5]); x.strokeStyle = c; x.lineWidth = 2.5; x.beginPath(); x.moveTo(lx, 100); x.lineTo(lx, 214); x.stroke(); x.setLineDash([]); mgText(x, s, lx, 94, 12, c); }
      x.strokeStyle = '#a07a52'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 170, Y); x.lineTo(cx + 170, Y); x.stroke();
      x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(cx, Y); x.lineTo(cx, Y - 30); x.lineTo(cx + 20, Y - 23); x.lineTo(cx, Y - 16); x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2; x.stroke();
      [[cx - 110, P1C], [cx - 70, P2C]].forEach(([px, col], i) => { const lean = S.t - S.pull[i] < 180 ? -6 : 0; x.beginPath(); x.arc(px + lean, Y - 14, 15, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = col; x.lineWidth = 3.5; x.stroke(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px - 4, Y + 1); x.lineTo(px - 10, Y + 42); x.moveTo(px + 4, Y + 1); x.lineTo(px + 4, Y + 42); x.stroke(); mgText(x, i ? 'P2' : 'P1', px, Y + 60, 13, col); });
      const kx = cx + 110; mgRR(x, kx - 26, Y - 52, 52, 90, 9); x.fillStyle = '#fbe6ee'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#5b8def'; x.fillRect(kx - 26, Y - 8, 52, 18); x.fillStyle = MG_INK; x.beginPath(); x.arc(kx - 9, Y - 30, 3, 0, Math.PI * 2); x.arc(kx + 9, Y - 30, 3, 0, Math.PI * 2); x.fill();
      for (const p of S.pops) mgText(x, p.s, p.x, p.y - (S.t - p.t) / 25, 15, p.c);
      if (S.msg) mgText(x, S.msg, MG_W / 2, 84, 22, S.tier ? '#2a9d5c' : '#d1293f');
      mgLegend(x, S, 'W・スペースで引く', 'クリックで引く');
    }
  },
  /* ---- 消しカスたたき：6つのあな。左3つはP1、右3つはP2。大王はたたかない ---- */
  whack: {
    HX: [50, 125, 200, 280, 355, 430], HY: 196, GOAL: 24, OK: 15,
    init: () => ({ t: 0, dur: 20000, holes: [0, 1, 2, 3, 4, 5].map(() => ({ k: null, t0: 0, t1: 0, hit: 0 })), score: 0, next: 700, pops: [], over: false, tier: 0 }),
    update(S, dt, C) {
      S.t += dt; const W = MG.whack, left = S.dur - S.t;
      if (S.t >= S.next && left > 700) { // あいているあなに、出てくる
        const free = S.holes.map((h, i) => h.k ? -1 : i).filter(i => i >= 0);
        if (free.length) { const i = free[Math.floor(Math.random() * free.length)], h = S.holes[i], up = Math.max(620, 1150 - S.t / S.dur * 520); h.k = Math.random() < 0.16 ? 'king' : 'crumb'; h.t0 = S.t; h.t1 = S.t + up; h.hit = 0; }
        S.next = S.t + Math.max(260, 560 - S.t / S.dur * 260) * (0.7 + Math.random() * 0.6);
      }
      const hits = [];
      if (C[1].pick) { const i = W.HX.findIndex((hx, j) => j < 3 && Math.abs(C[1].pick[0] - hx) < 38 && Math.abs(C[1].pick[1] - W.HY + 20) < 50); if (i >= 0) hits.push(i); }
      else { if (C[1].step) hits.push(C[1].step < 0 ? 0 : 2); if (C[1].press) hits.push(1); } // P1：A・W・D
      if (C[2].pick) { const i = W.HX.findIndex((hx, j) => j >= 3 && Math.abs(C[2].pick[0] - hx) < 38 && Math.abs(C[2].pick[1] - W.HY + 20) < 50); if (i >= 0) hits.push(i); }
      for (const i of hits) {
        const h = S.holes[i]; if (!h.k || h.hit) continue;
        h.hit = 1; h.t1 = Math.min(h.t1, S.t + 260);
        if (h.k === 'king') { S.score = Math.max(0, S.score - 3); S.pops.push({ x: W.HX[i], y: W.HY - 50, s: '大王！ −3', c: '#d1293f', t: S.t }); SFX.hurt(); }
        else { S.score++; S.pops.push({ x: W.HX[i], y: W.HY - 50, s: '+1', c: '#2a9d5c', t: S.t }); SFX.pick(); }
      }
      for (const h of S.holes) if (h.k && S.t > h.t1) h.k = null;
      S.pops = S.pops.filter(p => S.t - p.t < 600);
      if (left <= 0) { S.over = true; S.tier = S.score >= W.GOAL ? 2 : S.score >= W.OK ? 1 : 0; }
    },
    draw(S, x) {
      mgPaper(x); const W = MG.whack;
      mgText(x, `消しカスたたき　のこり ${Math.max(0, Math.ceil((S.dur - S.t) / 1000))}秒`, MG_W / 2, 26, 18); mgText(x, `たたいた ${S.score} / ${W.GOAL}（大王は −3）`, MG_W / 2, 50, 13, '#5b3a9a');
      x.fillStyle = '#cfe8bd'; x.fillRect(0, 130, MG_W, MG_H - 130); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 130); x.lineTo(MG_W, 130); x.stroke();
      x.setLineDash([4, 5]); x.strokeStyle = '#9aa3b5'; x.lineWidth = 2; x.beginPath(); x.moveTo(240, 140); x.lineTo(240, 250); x.stroke(); x.setLineDash([]);
      W.HX.forEach((hx, i) => {
        const h = S.holes[i];
        x.fillStyle = '#5b4a3a'; x.beginPath(); x.ellipse(hx, W.HY, 32, 11, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.stroke();
        if (h.k) {
          const u = Math.min(1, (S.t - h.t0) / 120, (h.t1 - S.t) / 120), y = W.HY - u * 34; x.save(); x.beginPath(); x.rect(hx - 40, 60, 80, W.HY - 60); x.clip();
          if (h.k === 'king') { mgRR(x, hx - 20, y - 22, 40, 44, 6); x.fillStyle = '#fbe6ee'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#5b8def'; x.fillRect(hx - 20, y + 4, 40, 10); x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(hx - 12, y - 22); x.lineTo(hx - 8, y - 32); x.lineTo(hx, y - 24); x.lineTo(hx + 8, y - 32); x.lineTo(hx + 12, y - 22); x.fill(); }
          else { x.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, r = 18 + (k % 2) * 5; x.lineTo(hx + Math.cos(a) * r, y + Math.sin(a) * r); } x.closePath(); x.fillStyle = h.hit ? '#c9d2df' : '#9aa3b5'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.2; x.stroke(); }
          x.fillStyle = MG_INK; if (h.hit) { mgText(x, '×', hx - 7, y - 2, 12); mgText(x, '×', hx + 7, y - 2, 12); } else { x.beginPath(); x.arc(hx - 7, y - 4, 2.5, 0, Math.PI * 2); x.arc(hx + 7, y - 4, 2.5, 0, Math.PI * 2); x.fill(); }
          x.restore();
        }
        x.fillStyle = '#5b4a3a'; x.beginPath(); x.ellipse(hx, W.HY + 1, 32, 6, 0, 0, Math.PI); x.fill();
        mgText(x, i < 3 ? (S.online ? 'P1' : ['A', 'W', 'D'][i]) : 'P2', hx, W.HY + 32, 14, i < 3 ? P1C : P2C);
      });
      for (const p of S.pops) mgText(x, p.s, p.x, p.y - (S.t - p.t) / 25, 15, p.c);
      mgLegend(x, S, '左の3つ：A・W・D', '右の3つ：クリック');
    }
  },
  /* ---- ラクガキつみき：P1とP2が交代で、ゆれるつみきを落とす ---- */
  stack: {
    GOAL: 10, OK: 6, BH: 17, BY: 262,
    init: () => ({ t: 0, blocks: [{ x: 240, w: 112 }], cur: { x: 80, w: 112, dir: 1 }, turn: 0, fall: null, over: false, tier: 0, endT: 0, msg: 'P1の番：W・スペースで落とす', pops: [] }),
    speed: S => 0.2 + S.blocks.length * 0.03,
    update(S, dt, C) {
      S.t += dt; const K = MG.stack;
      if (S.endT) { if (S.t > S.endT) S.over = true; return; }
      if (S.fall) { S.fall.y += dt * 0.5; if (S.fall.y > MG_H + 40) S.fall = null; }
      const c = S.cur; c.x += c.dir * K.speed(S) * dt; if (c.x > MG_W - 30) { c.x = MG_W - 30; c.dir = -1; } if (c.x < 30) { c.x = 30; c.dir = 1; }
      const me = C[S.turn + 1], other = C[2 - S.turn];
      if (other.press && !S.pops.some(p => p.warn)) S.pops.push({ x: MG_W / 2, y: 120, s: `いまは P${S.turn + 1} の番！`, c: '#d1293f', t: S.t, warn: 1 });
      if (!me.press) { S.pops = S.pops.filter(p => S.t - p.t < 700); return; }
      const top = S.blocks[S.blocks.length - 1]; let dx = c.x - top.x;
      if (Math.abs(dx) < 4) { dx = 0; c.x = top.x; S.pops.push({ x: c.x, y: K.BY - S.blocks.length * K.BH - 20, s: 'ぴったり！', c: '#e0a100', t: S.t }); }
      const w = c.w - Math.abs(dx);
      if (w <= 4) { S.fall = { x: c.x, w: c.w, y: K.BY - S.blocks.length * K.BH }; S.endT = S.t + 1300; S.tier = S.blocks.length - 1 >= K.OK ? 1 : 0; S.msg = `くずれた！ ${S.blocks.length - 1}だん`; SFX.hurt(); return; }
      if (dx) S.fall = { x: c.x + Math.sign(dx) * w / 2, w: Math.abs(dx), y: K.BY - S.blocks.length * K.BH }; // はみ出した分が落ちる
      S.blocks.push({ x: top.x + dx / 2, w, p: S.turn }); SFX.pick();
      if (S.blocks.length - 1 >= K.GOAL) { S.endT = S.t + 1300; S.tier = 2; S.msg = `${K.GOAL}だん！ 大成功！`; return; }
      S.turn = 1 - S.turn; S.cur = { x: Math.random() < 0.5 ? 40 : MG_W - 40, w, dir: 0 }; S.cur.dir = S.cur.x < 240 ? 1 : -1;
      S.msg = `P${S.turn + 1}の番`;
    },
    draw(S, x) {
      mgPaper(x); const K = MG.stack, h = S.blocks.length, sh = Math.max(0, (h - 9) * K.BH); // 高くなったら少し下げて見せる
      mgText(x, `ラクガキつみき　${h - 1} / ${K.GOAL}だん`, MG_W / 2, 26, 18); mgText(x, '交代で落とそう。はみ出した分は消える（6だんで成功）', MG_W / 2, 50, 13, '#5b3a9a');
      x.save(); x.translate(0, sh);
      x.fillStyle = '#e2bf8e'; x.fillRect(0, K.BY + K.BH / 2, MG_W, 60); x.strokeStyle = MG_INK; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, K.BY + K.BH / 2); x.lineTo(MG_W, K.BY + K.BH / 2); x.stroke();
      const blk = (bx, y, w, col) => { mgRR(x, bx - w / 2, y - K.BH / 2, w, K.BH, 3); x.fillStyle = col; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.2; x.stroke(); };
      S.blocks.forEach((b, i) => blk(b.x, K.BY - i * K.BH, b.w, i === 0 ? '#c99a68' : b.p ? '#cfe0ff' : '#ffd8e2'));
      if (S.fall) blk(S.fall.x, S.fall.y, S.fall.w, '#dfe3ea');
      if (!S.endT) { const y = K.BY - h * K.BH - 26; x.setLineDash([3, 5]); x.strokeStyle = '#c9d2df'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(S.cur.x, y + 10); x.lineTo(S.cur.x, K.BY - (h - 1) * K.BH - 10); x.stroke(); x.setLineDash([]); blk(S.cur.x, y, S.cur.w, S.turn ? '#cfe0ff' : '#ffd8e2'); mgText(x, `P${S.turn + 1}`, S.cur.x, y + 5, 12, S.turn ? P2C : P1C); }
      x.restore();
      for (const p of S.pops) mgText(x, p.s, p.x, p.y - (p.warn ? 0 : (S.t - p.t) / 25), 14, p.c);
      mgText(x, S.msg, MG_W / 2, 76, 16, S.endT ? (S.tier ? '#2a9d5c' : '#d1293f') : S.turn ? P2C : P1C);
      mgLegend(x, S, 'W・スペースで落とす', 'クリックで落とす');
    }
  },
  /* ---- インクの雨をうけとめろ：2人で布のはしを持つ。はなれすぎるとやぶれる ---- */
  sheet: {
    SY: 214, MAXD: 190, MIND: 34, OK1: 3, OK2: 8,
    init: () => ({ t: 0, dur: 20000, h: [{ x: 170 }, { x: 310 }], drops: [], leak: 0, caught: 0, next: 500, pops: [], id: 0, over: false, tier: 0 }),
    update(S, dt, C) {
      S.t += dt; const Q = MG.sheet, left = S.dur - S.t;
      S.h.forEach((b, i) => { const c = C[i + 1]; if (c.x != null) b.x += (c.x - b.x) * Math.min(1, 0.3 * dt / 16.7); else b.x += c.dir * 0.42 * dt; b.x = Math.max(16, Math.min(MG_W - 16, b.x)); });
      if (S.t >= S.next && left > 900) {
        const big = S.t > 6000 && Math.random() < 0.2;
        S.drops.push({ i: ++S.id, x: Math.round(30 + Math.random() * (MG_W - 60)), y: -16, v: 0.15 + S.t / S.dur * 0.11 + Math.random() * 0.04, big });
        S.next = S.t + Math.max(280, 600 - S.t / S.dur * 300) * (0.7 + Math.random() * 0.6);
      }
      const a = Math.min(S.h[0].x, S.h[1].x), b = Math.max(S.h[0].x, S.h[1].x), d = b - a, okSheet = d >= Q.MIND && d <= Q.MAXD;
      for (const dr of S.drops) {
        const py = dr.y; dr.y += dr.v * dt;
        if (!dr.done && py < Q.SY && dr.y >= Q.SY && okSheet && dr.x > a - 4 && dr.x < b + 4) { dr.done = 1; S.caught++; S.pops.push({ x: dr.x, y: Q.SY - 16, s: 'キャッチ', c: '#2a9d5c', t: S.t }); SFX.pick(); }
        if (!dr.done && dr.y >= 254) { dr.done = 2; S.leak += dr.big ? 2 : 1; S.pops.push({ x: dr.x, y: 244, s: dr.big ? 'ぽたっ ×2' : 'ぽたっ', c: '#d1293f', t: S.t }); SFX.hurt(); }
      }
      S.drops = S.drops.filter(dr => !dr.done);
      S.pops = S.pops.filter(p => S.t - p.t < 600);
      if (left <= 0) { S.over = true; S.tier = S.leak <= Q.OK1 ? 2 : S.leak <= Q.OK2 ? 1 : 0; }
    },
    draw(S, x) {
      mgPaper(x); const Q = MG.sheet, a = Math.min(S.h[0].x, S.h[1].x), b = Math.max(S.h[0].x, S.h[1].x), d = b - a, torn = d > Q.MAXD, tight = d < Q.MIND;
      mgText(x, `インクの雨をうけとめろ　のこり ${Math.max(0, Math.ceil((S.dur - S.t) / 1000))}秒`, MG_W / 2, 26, 17); mgText(x, `もれた ${S.leak}こ（3こまでで大成功）`, MG_W / 2, 50, 13, S.leak > Q.OK1 ? '#d1293f' : '#5b3a9a');
      mgRR(x, 30, 254, 420, 24, 4); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 2.2; x.stroke(); // 守る絵
      x.strokeStyle = '#e8305f'; x.lineWidth = 3; x.beginPath(); x.moveTo(60, 270); x.quadraticCurveTo(120, 256, 180, 268); x.quadraticCurveTo(240, 280, 300, 264); x.quadraticCurveTo(360, 256, 420, 268); x.stroke();
      for (const dr of S.drops) { const r = dr.big ? 9 : 6; x.fillStyle = 'rgba(45,58,102,0.18)'; x.beginPath(); x.ellipse(dr.x, Q.SY + 4, r, 2.5, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(dr.x, dr.y - r * 1.8); x.quadraticCurveTo(dr.x + r, dr.y - r * 0.2, dr.x, dr.y + r); x.quadraticCurveTo(dr.x - r, dr.y - r * 0.2, dr.x, dr.y - r * 1.8); x.fillStyle = '#2d3a66'; x.fill(); x.strokeStyle = MG_INK; x.lineWidth = 1.5; x.stroke(); }
      x.beginPath(); x.moveTo(a, Q.SY); x.quadraticCurveTo((a + b) / 2, Q.SY + (torn ? 2 : 18), b, Q.SY); x.strokeStyle = torn ? '#d1293f' : tight ? '#c08a00' : '#7a4fd0'; x.lineWidth = 6; if (torn) x.setLineDash([8, 8]); x.stroke(); x.setLineDash([]);
      if (torn) mgText(x, 'はなれすぎ！ 布がやぶれる', (a + b) / 2, Q.SY - 22, 14, '#d1293f'); else if (tight) mgText(x, 'くっつきすぎ！', (a + b) / 2, Q.SY - 22, 14, '#c08a00');
      S.h.forEach((p, i) => { const col = i ? P2C : P1C; x.beginPath(); x.arc(p.x, Q.SY + 20, 13, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = col; x.lineWidth = 3.5; x.stroke(); mgText(x, i ? 'P2' : 'P1', p.x, Q.SY + 25, 11, col); });
      for (const p of S.pops) mgText(x, p.s, p.x, p.y - (S.t - p.t) / 25, 13, p.c);
      mgLegend(x, S, 'A・D／←→で動かす', 'マウスで動かす');
    }
  }
};

/* ---------- ホスト（ひとりで遊ぶときも）：ゲームを動かす ---------- */
function startMini(kind, cv, done, opt = {}) { // opt.screen：遊ぶ画面（ふつうはごほうび画面）／opt.offline：1台で遊ぶ
  if (miniStop) miniStop();
  const G = MG[kind], x = cv.getContext('2d'), online = !opt.offline && rewardOnline(), scr = opt.screen || 'scr-reward';
  const S = miniS = G.init(); S.online = online;
  const C = miniCtl = { 1: mgNewCtl(), 2: mgNewCtl() };
  let alive = true, raf = 0, last = performance.now(), sent = 0;
  const toCanvas = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * MG_W, (e.clientY - r.top) / r.height * MG_H]; };
  const me = () => C[online ? 1 : opt.ptr ? opt.ptr() : 2]; // この画面の指・マウスは、オンラインなら P1、ひとりなら P2（れんしゅうでは切りかえられる）
  const onDown = e => { e.preventDefault(); const q = toCanvas(e), c = me(); c.x = q[0]; c.press = true; c.pick = q; };
  const onMove = e => { me().x = toCanvas(e)[0]; };
  const onKey = e => {
    const dn = e.type === 'keydown', c = C[1];
    if (['Space', 'Enter', 'KeyW', 'ArrowUp'].includes(e.code)) { e.preventDefault(); if (dn && !e.repeat) c.press = true; }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); c.dir = dn ? -1 : c.dir === -1 ? 0 : c.dir; if (dn && !e.repeat) c.step = -1; c.x = null; }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); c.dir = dn ? 1 : c.dir === 1 ? 0 : c.dir; if (dn && !e.repeat) c.step = 1; c.x = null; }
  };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  const stop = () => { alive = false; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); if (miniStop === stop) miniStop = null; miniCtl = null; };
  miniStop = stop;
  const send = () => { if (online) netSend({ t: 'mg', k: kind, s: S }); };
  const loop = () => {
    if (!alive) return; if (curScreen !== scr) { stop(); return; } raf = requestAnimationFrame(loop); // 画面が変わったら止める
    const tm = performance.now(), dt = Math.min(50, tm - last); last = tm;
    G.update(S, dt, C);
    for (const k of [1, 2]) { C[k].press = false; C[k].pick = null; C[k].step = 0; }
    x.setTransform(cv.width / MG_W, 0, 0, cv.height / MG_H, 0, 0); G.draw(S, x); // 大きなキャンバスでも 480×300 の座標で描く
    if (tm - sent > 60) { sent = tm; send(); }
    if (S.over) { send(); stop(); setTimeout(() => done(S.tier), 1200); } // 結果を少し見せてから
  };
  raf = requestAnimationFrame(loop); // 画面の切りかえのあとで動きはじめる
}
// ゲストの操作がとどいたとき（P2）
function miniGuestInput(m) { if (!miniCtl) return; const c = miniCtl[2]; c.x = m.x; if (m.d) { c.press = true; c.pick = [m.x, m.y]; } }

/* ---------- ゲスト：ホストから届いたようすを描き、操作を送る ---------- */
function startMiniView(kind, cv) {
  if (miniStop) miniStop();
  const x = cv.getContext('2d'); let alive = true, raf = 0, lastMove = 0;
  miniView = { kind, S: null };
  const toCanvas = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * MG_W, (e.clientY - r.top) / r.height * MG_H]; };
  const onDown = e => { e.preventDefault(); const [X, Y] = toCanvas(e); netSend({ t: 'mgin', x: Math.round(X), y: Math.round(Y), d: 1 }); };
  const onMove = e => { const tm = performance.now(); if (tm - lastMove < 40) return; lastMove = tm; const [X, Y] = toCanvas(e); netSend({ t: 'mgin', x: Math.round(X), y: Math.round(Y), d: 0 }); };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  const stop = () => { alive = false; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); if (miniStop === stop) miniStop = null; miniView = null; };
  miniStop = stop;
  const loop = () => {
    if (!alive) return; if (curScreen !== 'scr-reward') { stop(); return; } raf = requestAnimationFrame(loop);
    x.setTransform(cv.width / MG_W, 0, 0, cv.height / MG_H, 0, 0);
    if (miniView && miniView.S) MG[kind].draw(miniView.S, x);
    else { mgPaper(x); mgText(x, 'まもなく始まります…', MG_W / 2, MG_H / 2, 18, '#5d6170'); }
  };
  raf = requestAnimationFrame(loop);
}
function miniGuestState(m) { if (miniView && miniView.kind === m.k) miniView.S = m.s; }

/* ---------- デバッグ：ミニゲームのれんしゅう画面 ---------- */
const MDBG = { kind: 'rope', back: 'scr-title', ptr: 2 };
const MINI_LIST = () => Object.keys(EVENTS).filter(id => EVENTS[id].mini && MG[EVENTS[id].mini]);
function mdbgPlay(id) {
  MDBG.kind = id; MDBG.n = (MDBG.n || 0) + 1; const E = EVENTS[id], n = MDBG.n;
  $$('#mdbgPick .btn').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  $('#mdbgDesc').textContent = (E.opts && E.opts[0] && E.opts[0].desc) || '';
  $('#mdbgRes').textContent = ''; $('#mdbgRes').className = 'mdbg-res';
  SFX.init();
  startMini(E.mini, $('#mdbgCv'), tier => {
    if (curScreen !== 'scr-minidbg' || MDBG.n !== n) return; // とちゅうで別のゲームにしたときは出さない
    $('#mdbgRes').textContent = `けっか：${['失敗', '成功', '大成功'][tier]}`; $('#mdbgRes').className = 'mdbg-res t' + tier;
  }, { screen: 'scr-minidbg', offline: true, ptr: () => MDBG.ptr });
}
function openMiniDebug() {
  if (curScreen === 'scr-game' || curScreen === 'scr-minidbg') return;
  if (NET.role) { netToast('オンライン中は、れんしゅうできません', 3000); return; }
  MDBG.back = curScreen;
  $('#mdbgPick').innerHTML = MINI_LIST().map(id => `<button class="btn sm" data-id="${id}">${EVENTS[id].mark} ${EVENTS[id].title}</button>`).join('');
  $$('#mdbgPick .btn').forEach(b => b.addEventListener('click', () => { b.blur(); mdbgPlay(b.dataset.id); }));
  show('scr-minidbg'); mdbgPlay(MINI_LIST().includes(MDBG.kind) ? MDBG.kind : MINI_LIST()[0]);
}
$('#btnDbgMini').addEventListener('click', e => { e.currentTarget.blur(); openMiniDebug(); });
const mdbgPtrUI = () => { $('#mdbgPtr').textContent = `マウス・タップで動かす：P${MDBG.ptr}`; $('#mdbgPtr').classList.toggle('p1', MDBG.ptr === 1); };
$('#mdbgPtr').addEventListener('click', e => { e.currentTarget.blur(); MDBG.ptr = 3 - MDBG.ptr; mdbgPtrUI(); });
mdbgPtrUI();
$('#mdbgRetry').addEventListener('click', e => { e.currentTarget.blur(); mdbgPlay(MDBG.kind); });
$('#mdbgBack').addEventListener('click', () => { // もとの画面へ（ごほうび画面は作り直す）
  MDBG.n++; if (miniStop) miniStop();
  const run = typeof curRun === 'function' && COOP ? curRun() : null;
  if (MDBG.back === 'scr-reward') { if (run && run.pending) showReward(); else show('scr-story'); }
  else show(MDBG.back);
});
