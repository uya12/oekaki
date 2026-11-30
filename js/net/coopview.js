'use strict';

/* =====================================================
   オンライン協力：準備のようすを相手にも見せる・役割えらび
   - キャラを描くところ：描いている人（ランナー）の絵を、もう片方の画面にそのまま映す
   - マップ：ホストがえらんでいるマスを、ゲストの画面にも映す（ゲストは見るだけ）
   - 冒険が終わったら（負けたら）：次はどちらがランナーをやるか、2人ともえらべる
   ===================================================== */
const coopOnline = () => !!NET.role && NET.open && COOP && !NET.vsMode;
let drawWatch = false, drawSig = '';

// ---- キャラを描くところ ----
function drawSnapshot() {
  const all = D.cur ? D.strokes.concat([D.cur]) : D.strokes;
  return all.map(s => ({ c: s.color, w: s.size, e: s.eraser ? 1 : 0, p: s.pts.map(q => [Math.round(q.x), Math.round(q.y)]) }));
}
function drawApply(m) {
  D.strokes = (m.s || []).map(s => ({ color: s.c, size: s.w, eraser: !!s.e, pts: (s.p || []).map(([x, y]) => ({ x, y })) })); D.cur = null;
  if (typeof m.n === 'string') $('#charName').value = m.n;
  redrawDrawing(); analyzeAndShow();
}
function drawWatchMode(on, who) {
  drawWatch = on; document.body.classList.toggle('draw-watch', on);
  if (on) $('#drawSub').textContent = `${who}がキャラを描いています。ここでは見ているだけです（描き終わると、自動でマップに進みます）`;
}
// 描いている側：変わったら相手に送る（少しずつまとめて）
setInterval(() => {
  if (!coopOnline() || curScreen !== 'scr-draw' || drawWatch) return;
  const all = D.cur ? D.strokes.concat([D.cur]) : D.strokes;
  const sig = all.length + ':' + all.reduce((n, s) => n + s.pts.length, 0) + ':' + $('#charName').value;
  if (sig === drawSig) return; drawSig = sig;
  netSend({ t: 'dr', s: drawSnapshot(), n: $('#charName').value });
}, 150);
// ホストがキャラを描く画面を出したとき：ランナーの人が描く。もう片方は見るだけ
function coopDrawOnShow() {
  if (NET.role === 'guest') return;
  if (!coopOnline()) { drawWatchMode(false); return; }
  const hostDraws = netIAmRunner();
  drawWatchMode(!hostDraws, 'ゲスト（P1ランナー）'); drawSig = '';
  netSend({ t: 'drv', drawer: hostDraws ? 'host' : 'guest', lv: COOP_LV, s: drawSnapshot(), n: $('#charName').value });
}
// ゲスト：描く画面を出す（描く人／見る人）
function guestDrawView(m) {
  document.body.classList.add('net-guest');
  NET.guestReady = false; NET.live = false; $('#result').classList.add('hidden');
  COOP = true; COOP_LV = m.lv; MATCH.on = false; setSetupTexts();
  const iDraw = m.drawer === 'guest';
  drawWatchMode(!iDraw, 'ホスト（P1ランナー）');
  drawApply(m); drawSig = '';
  $('#btnGo').disabled = !(D.analysis && D.analysis.enough);
  show('scr-draw');
}
// ゲストが描き終わった：ホストがその絵でキャラを作って、マップへ
function hostDrawDone(m) {
  if (curScreen !== 'scr-draw' || netIAmRunner()) return;
  drawApply(m); drawWatchMode(false);
  if (D.analysis && D.analysis.enough) goDeck();
}

// ---- マップ：ホストの画面のようすを送る／ゲストが映す ----
const runShareFull = run => run ? Object.assign(runShare(run), { map: run.map, pos: run.pos, path: run.path || [], cur: run.cur }) : null;
function coopSendStory(run, sv) {
  if (NET.role !== 'host' || !coopOnline()) return;
  netSend({ t: 'stv', lv: COOP_LV, sel: mapSel, ex: storySel === EX_IDX, exOk: exUnlocked(), keys: exKeyCount(COOP_LV), cleared: !!sv.cleared, run: runShareFull(run) });
}
function guestStoryView(m) {
  document.body.classList.add('net-guest');
  NET.guestReady = false; NET.live = false; $('#result').classList.add('hidden');
  COOP = true; COOP_LV = m.lv; MATCH.on = false; NET.stv = m; NET.mrun = m.run || null;
  mapSel = m.sel; storySel = m.ex ? EX_IDX : 0;
  showStory();
}

// ---- 役割えらび（冒険が終わったあと） ----
function coopRoleScreen() { // ホスト
  renderRole(); show('scr-role');
  netSend({ t: 'rolev', rs: NET.runnerSide, lv: COOP_LV });
}
function renderRole() {
  const me = NET.role === 'guest' ? 'guest' : 'host';
  $$('#scr-role .role-btn').forEach(b => {
    const rs = b.dataset.rs, mine = rs === me;
    b.querySelector('b').textContent = mine ? 'あなたがランナー' : 'あいてがランナー';
    b.querySelector('small').textContent = mine ? 'あなた：キャラを描いて走る（P1）／あいて：サポーター（P2）' : 'あいて：キャラを描いて走る（P1）／あなた：サポーター（P2）';
    b.classList.toggle('on', rs === NET.runnerSide);
  });
  $('#roleNote').textContent = `いまのランナー：${NET.runnerSide === me ? 'あなた' : 'あいて'}。どちらの画面からでもえらべます。ランナーが変わったら、新しいランナーがキャラを描きます。`;
}
function guestRoleView(m) {
  document.body.classList.add('net-guest');
  NET.guestReady = false; NET.live = false; $('#result').classList.add('hidden');
  COOP = true; COOP_LV = m.lv; NET.runnerSide = m.rs; renderRole(); show('scr-role');
}
function coopRolePick(rs) { // ホスト：決める
  if (rs !== 'host' && rs !== 'guest') return;
  const changed = rs !== NET.runnerSide;
  NET.runnerSide = rs; netSend({ t: 'roleset', rs }); netApplyRoleClasses(); updateScoreUI(); SFX.pick();
  if (changed || !storyCH) { storyCH = null; storyStrokes = null; D.strokes = []; D.cur = null; setSetupTexts(); show('scr-draw'); redrawDrawing(); analyzeAndShow(); }
  else { storySel = 0; mapSel = null; showStory(); }
}
$$('#scr-role .role-btn').forEach(b => b.addEventListener('click', () => {
  if (NET.role === 'guest') { netSend({ t: 'rolepick', rs: b.dataset.rs }); b.classList.add('wait'); return; }
  if (NET.role === 'host') coopRolePick(b.dataset.rs);
}));
$('#btnRoleTitle').addEventListener('click', () => quitToTitle());
