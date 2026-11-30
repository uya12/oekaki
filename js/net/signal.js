'use strict';

/* =====================================================
   オンライン：部屋番号でつなぐ（中継サーバー＝ js/net/signal-config.js の SIGNAL_URL）
   ホストが部屋を作ると4けたの番号が出る。ゲストがその番号で入ると、サーバーが接続コードを
   受けわたして自動でつながる（つながったあとの通信は2台の間で直接。サーバーとの接続は切る）
   ===================================================== */
const SIG = { ws: null, room: null, n: 0 };
const sigBase = () => String(window.SIGNAL_URL || '').trim().replace(/\/+$/, '');
const hasSignal = () => !!sigBase();
const sigHttp = () => sigBase().replace(/^ws(s?):/, 'http$1:');
const sigWs = () => sigBase().replace(/^http(s?):/, 'ws$1:') + '/ws';
// 無料のサーバーは、しばらく使わないと眠る。オンラインの画面を開いたら、先に起こしておく
function sigWake() { if (hasSignal()) fetch(sigHttp() + '/health', { cache: 'no-store', mode: 'no-cors' }).catch(() => {}); }
function sigClose() { const ws = SIG.ws; SIG.ws = null; SIG.room = null; SIG.n++; if (ws) { try { ws.close(); } catch (_e) {} } }
const sigSend = m => { if (SIG.ws && SIG.ws.readyState === 1) SIG.ws.send(JSON.stringify(m)); };
function sigOpen(onMsg, onDrop) {
  sigClose();
  const n = SIG.n, ws = new WebSocket(sigWs()); SIG.ws = ws;
  return new Promise((res, rej) => {
    let opened = false;
    const tm = setTimeout(() => { if (!opened) { rej(new Error('サーバーにつながりませんでした')); try { ws.close(); } catch (_e) {} } }, 75000);
    ws.onopen = () => { opened = true; clearTimeout(tm); res(); };
    ws.onerror = () => {};
    ws.onclose = () => { clearTimeout(tm); if (!opened) rej(new Error('サーバーにつながりませんでした')); else if (SIG.n === n && onDrop) onDrop(); if (SIG.ws === ws) SIG.ws = null; };
    ws.onmessage = e => { if (SIG.n !== n) return; let m; try { m = JSON.parse(e.data); } catch (_e) { return; } onMsg(m); };
  });
}
const inviteLink = room => `${location.origin}${location.pathname}?room=${room}`;

// ---- ホスト：部屋を作って、相手が入ってきたら接続コードを送る ----
async function sigHostStart() {
  $('#hostRoomCode').textContent = '····'; $('#btnCopyRoomLink').disabled = true;
  setStatus('hostStatus', 'サーバーに部屋を作っています…（しばらく使われていないと、30秒〜1分ほどかかることがあります）');
  try {
    await sigOpen(async m => {
      if (m.t === 'created') {
        SIG.room = m.room; $('#hostRoomCode').textContent = m.room; $('#btnCopyRoomLink').disabled = false;
        setStatus('hostStatus', 'この部屋番号を相手に教えてください。相手が入ると、自動でつながります。');
      } else if (m.t === 'peer') {
        setStatus('hostStatus', '相手が入ってきました。つないでいます…');
        try { sigSend({ t: 'signal', data: await netHostCreate() }); } catch (e) { setStatus('hostStatus', 'つなげませんでした：' + e.message, 'err'); }
      } else if (m.t === 'signal') {
        try { await netHostAccept(m.data); } catch (e) { setStatus('hostStatus', 'つなげませんでした：' + e.message, 'err'); }
      } else if (m.t === 'left') { if (!NET.open) setStatus('hostStatus', '相手が抜けました。この番号のまま、もう一度入ってもらえます。'); }
      else if (m.t === 'error') setStatus('hostStatus', m.msg, 'err');
    }, () => { if (!NET.open) setStatus('hostStatus', 'サーバーとの接続が切れました。「戻る」からもう一度部屋を作ってください。', 'err'); });
    sigSend({ t: 'create' });
  } catch (e) { setStatus('hostStatus', e.message + '。下の「コードをコピペしてつなぐ」でもつなげます。', 'err'); }
}
// ---- ゲスト：部屋番号で入って、届いた接続コードに返事をする ----
async function sigGuestJoin(room) {
  room = String(room || '').replace(/\D/g, '');
  if (room.length !== 4) { setStatus('guestStatus', '4けたの部屋番号を入れてください。', 'err'); return; }
  $('#btnGuestJoin').disabled = true;
  setStatus('guestStatus', 'サーバーにつないでいます…（しばらく使われていないと、30秒〜1分ほどかかることがあります）');
  try {
    await sigOpen(async m => {
      if (m.t === 'joined') setStatus('guestStatus', `部屋 ${m.room} に入りました。つないでいます…`);
      else if (m.t === 'signal') {
        try { sigSend({ t: 'signal', data: await netGuestAnswer(m.data) }); } catch (e) { setStatus('guestStatus', 'つなげませんでした：' + e.message, 'err'); }
      } else if (m.t === 'left') { if (!NET.open) { setStatus('guestStatus', 'ホストが部屋を閉じました。番号をたしかめて、もう一度入ってください。', 'err'); $('#btnGuestJoin').disabled = false; } }
      else if (m.t === 'error') { setStatus('guestStatus', m.msg, 'err'); $('#btnGuestJoin').disabled = false; }
    }, () => { $('#btnGuestJoin').disabled = false; });
    sigSend({ t: 'join', room });
  } catch (e) { setStatus('guestStatus', e.message + '。下の「コードをコピペしてつなぐ」でもつなげます。', 'err'); $('#btnGuestJoin').disabled = false; }
}
