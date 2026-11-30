'use strict';

/* =====================================================
   オンライン：接続画面のボタン
   ===================================================== */
// コピーボタン：押したあと2.5秒だけ結果を表示する
function bindCopyButton(btnSel, taSel) {
  $(btnSel).addEventListener('click', async e => {
    const b = e.currentTarget; const ok = await copyText($(taSel));
    b.textContent = ok ? 'コピーしました！' : 'うまくコピーできません（文字を選んでコピーしてください）';
    setTimeout(() => { b.textContent = 'コピー'; }, 2500);
  });
}
$('#btnOnline').addEventListener('click', () => { SFX.init(); netClose(false); onShow('onPick'); show('scr-online'); sigWake(); });
// 部屋番号（サーバーあり）か、コードのコピペか
function hostMode(room) {
  $('#hostRoomBox').hidden = !room; $('#hostManual').hidden = room; $('#btnHostManual').hidden = !room;
}
function guestMode(room) {
  $('#guestRoomBox').hidden = !room; $('#guestManual').hidden = room; $('#btnGuestManual').hidden = !room;
}
if (hasSignal()) { // 説明も、部屋番号の遊び方に
  $('#scr-online .screen-head p').textContent = '部屋を作る人が「ホスト」（P1）、入る人が「ゲスト」（P2）です。ホストに出る4けたの部屋番号を、ゲストが入れるだけでつながります。';
  const mc = [...document.querySelectorAll('#scr-title .mode-card p')].find(e => e.textContent.includes('接続コード'));
  if (mc) mc.textContent = '2台のパソコンやスマホで、協力ストーリーと対戦（フリー／先取マッチ）を遊べます。4けたの部屋番号を教え合うだけでつながります。';
}
$('#btnOnHost').addEventListener('click', async () => {
  SFX.init();
  if (typeof RTCPeerConnection === 'undefined') { onShow('onHost'); setStatus('hostStatus', 'このブラウザはオンライン通信（WebRTC）に対応していません。Chrome・Edge・Firefox・Safariの新しいものを使ってください。', 'err'); return; }
  onShow('onHost'); $('#hostCode').value = ''; $('#hostReply').value = ''; $('#onModes').hidden = true; $('#btnHostConnect').disabled = true;
  if (hasSignal()) { hostMode(true); sigHostStart(); return; } // 部屋番号でつなぐ
  hostMode(false);
  setStatus('hostStatus', '接続コードを作っています…（数秒かかります）');
  try {
    $('#hostCode').value = await netHostCreate(); $('#btnHostConnect').disabled = false;
    setStatus('hostStatus', '① のコードをコピーして、相手に送ってください。相手から「返事コード」が届いたら、② に貼り付けて「接続」を押します。');
  } catch (e) { setStatus('hostStatus', '接続コードを作れませんでした：' + e.message, 'err'); }
});
bindCopyButton('#btnCopyHost', '#hostCode');
async function hostManualStart() { // コードのコピペでつなぐ（サーバーを使わない）
  sigClose(); hostMode(false); $('#btnHostConnect').disabled = true;
  setStatus('hostStatus', '接続コードを作っています…（数秒かかります）');
  try {
    $('#hostCode').value = await netHostCreate(); $('#btnHostConnect').disabled = false;
    setStatus('hostStatus', '① のコードをコピーして、相手に送ってください。相手から「返事コード」が届いたら、② に貼り付けて「接続」を押します。');
  } catch (e) { setStatus('hostStatus', '接続コードを作れませんでした：' + e.message, 'err'); }
}
$('#btnHostManual').addEventListener('click', hostManualStart);
$('#btnCopyRoomLink').addEventListener('click', async e => {
  const b = e.currentTarget; if (!SIG.room) return;
  let ok = false; const link = inviteLink(SIG.room);
  try { if (navigator.share && document.body.classList.contains('mobile')) { await navigator.share({ title: 'ラクガキ・ランナーズ', text: `部屋番号 ${SIG.room} で一緒に遊ぼう！`, url: link }); ok = true; } } catch (_e) {}
  if (!ok) { try { await navigator.clipboard.writeText(link); ok = true; } catch (_e) {} }
  b.textContent = ok ? 'コピーしました！' : link; setTimeout(() => { b.textContent = '招待リンクをコピー'; }, 3000);
});
// 貼り付けボタン：キーボードを出さずに、コピーしたコードを入れる（使えないブラウザでは、長押しで貼り付けてもらう）
for (const id of ['#btnPasteHost', '#btnPasteGuest']) {
  $(id).addEventListener('click', async e => {
    const b = e.currentTarget, ta = $(b.dataset.target);
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (t) { ta.value = t; ta.dispatchEvent(new Event('input')); b.textContent = '貼り付けました！'; setTimeout(() => { b.textContent = '貼り付け'; }, 2000); return; }
      b.textContent = 'コピーされたコードがありません';
    } catch (_e) { b.textContent = '欄を長押しして「ペースト」してください'; }
    setTimeout(() => { b.textContent = '貼り付け'; }, 2500);
  });
}
$('#btnHostConnect').addEventListener('click', async () => {
  const t = $('#hostReply').value.trim();
  if (!t) { setStatus('hostStatus', '② の欄に、相手から届いた返事コードを貼り付けてください。', 'err'); return; }
  setStatus('hostStatus', 'つないでいます…');
  try {
    await netHostAccept(t);
    setTimeout(() => { if (!NET.open && NET.role === 'host') setStatus('hostStatus', 'まだつながりません。コードが新しいものか確認してください（ホストがコードを作り直したら、相手も返事コードを作り直す必要があります）。', 'err'); }, 25000);
  } catch (e) { setStatus('hostStatus', '接続できませんでした：' + e.message, 'err'); }
});
$('#btnOnlineGo').addEventListener('click', () => { NET.vsMode = null; startCoop(); });
$('#btnOnlineVs').addEventListener('click', () => netBeginVsHost('free'));
$('#btnOnlineMatch').addEventListener('click', () => netBeginVsHost('match'));
$$('#onModes .target-pick .btn').forEach(b => b.addEventListener('click', () => { MATCH.target = +b.dataset.t; $$('.target-pick .btn').forEach(x => x.classList.toggle('on', +x.dataset.t === MATCH.target)); }));
$('#btnOnGuest').addEventListener('click', () => {
  SFX.init(); onShow('onGuest'); $('#guestCode').value = ''; $('#guestAnswer').value = ''; $('#guestAnswerBox').hidden = true;
  guestMode(hasSignal()); $('#guestRoomInput').value = ''; $('#btnGuestJoin').disabled = false;
  if (hasSignal()) { setStatus('guestStatus', typeof RTCPeerConnection === 'undefined' ? 'このブラウザはオンライン通信（WebRTC）に対応していません。' : 'ホストの画面に出ている4けたの部屋番号を入れて、「入る」を押してください。', typeof RTCPeerConnection === 'undefined' ? 'err' : ''); setTimeout(() => $('#guestRoomInput').focus(), 50); return; }
  setStatus('guestStatus', typeof RTCPeerConnection === 'undefined' ? 'このブラウザはオンライン通信（WebRTC）に対応していません。' : 'ホストから届いた接続コードを ① に貼り付けて、「返事コードを作る」を押してください。', typeof RTCPeerConnection === 'undefined' ? 'err' : '');
});
$('#btnGuestMake').addEventListener('click', async () => {
  const t = $('#guestCode').value.trim();
  if (!t) { setStatus('guestStatus', '① の欄に、ホストから届いた接続コードを貼り付けてください。', 'err'); return; }
  $('#btnGuestMake').disabled = true; setStatus('guestStatus', '返事コードを作っています…（数秒かかります）');
  try {
    $('#guestAnswer').value = await netGuestAnswer(t); $('#guestAnswerBox').hidden = false;
    setStatus('guestStatus', '② の返事コードをコピーして、ホストに送ってください。ホストが「接続」を押すと、自動でつながります。');
  } catch (e) { setStatus('guestStatus', 'うまくいきませんでした：' + e.message, 'err'); }
  $('#btnGuestMake').disabled = false;
});
bindCopyButton('#btnCopyGuest', '#guestAnswer');
$('#btnGuestJoin').addEventListener('click', () => sigGuestJoin($('#guestRoomInput').value));
$('#guestRoomInput').addEventListener('input', e => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v !== e.target.value) e.target.value = v; });
$('#guestRoomInput').addEventListener('keydown', e => { if (e.key === 'Enter') sigGuestJoin(e.target.value); });
$('#btnGuestManual').addEventListener('click', () => { sigClose(); guestMode(false); setStatus('guestStatus', 'ホストから届いた接続コードを ① に貼り付けて、「返事コードを作る」を押してください。'); });
// 招待リンク（?room=1234）で開いたときは、そのまま部屋に入る
(() => {
  const m = /[?&]room=(\d{4})(?:&|$)/.exec(location.search); if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (_e) {}
  if (!hasSignal()) return;
  setTimeout(() => { netClose(false); show('scr-online'); $('#btnOnGuest').click(); $('#guestRoomInput').value = m[1]; sigGuestJoin(m[1]); }, 300);
})();
['#btnOnBack1', '#btnOnBack2', '#btnOnBack0'].forEach(id => $(id).addEventListener('click', () => { sigClose(); if (id === '#btnOnBack0') { netClose(false); show('scr-title'); } else { netClose(false); onShow('onPick'); } }));
$('#btnWaitLeave').addEventListener('click', () => quitToTitle());
$('#btnRedoCancel1').addEventListener('click', netRedoCancel);
$('#btnRedoCancel2').addEventListener('click', netRedoCancel);
window.addEventListener('beforeunload', () => { if (NET.role) netSend({ t: 'bye' }); });
