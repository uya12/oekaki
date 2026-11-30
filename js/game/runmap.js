'use strict';

/* =====================================================
   冒険のマップ：15階の分かれ道。次に進むマスを自分でえらぶ
   - 戦＝ふつうのステージ／強＝強敵ステージ（ごほうび2枚）／休＝休けい（アップグレード）
   - 宝＝たからばこ（ステージなしでごほうび。5階はぜんぶたからばこ）／？＝ふしぎ（何かが起こる）／王＝ボス（8階と15階）
   ===================================================== */
const NODE_T = {
  stage: { mark: '戦', name: 'ステージ', desc: '大王のじゃまを越えてゴールをめざす。クリアするとランナーとサポーターが1つずつごほうびをえらべる' },
  elite: { mark: '強', name: '強敵ステージ', desc: '大王がいつもより強く、敵のダメージも大きい。そのかわり、クリアするとランナーとサポーターが1つずつ、2回ごほうびをえらべる' },
  rest: { mark: '休', name: '休けい', desc: 'ひと休み。「休む」でHPを回復するか、カード・ランナーの強化を1つアップグレードできる' },
  treasure: { mark: '宝', name: 'たからばこ', desc: 'ステージなしで、ごほうびを1つえらべる（EXのカギがえらべることも）' },
  event: { mark: '？', name: 'ふしぎ', desc: '何が起こるかはお楽しみ。いいことがあるかも' },
  boss: { mark: '王', name: 'ボス', desc: '消しゴム大王との対決！' },
  super: { mark: '超', name: '超強敵ステージ', desc: '強敵よりさらに強い大王。クリアするとEXステージのカギ' }
};
const isBattle = t => t === 'stage' || t === 'elite' || t === 'super' || t === 'boss'; // たたかうマス
const BOSS_FLOORS = [7, 14];
const TREASURE_FLOOR = 4; // 5階はぜんぶたからばこ（どの道を通っても、かならず1回はたからばこに入れる）
const MAP_ROWS = 4;
// 階ごとのマスの種類を決める
function mapNodeType(f, rnd) {
  if (f === 0) return 'stage';
  if (BOSS_FLOORS.includes(f)) return 'boss';
  if (f === STORY.length - 2) return 'rest'; // 最後のボスの前はかならず休けい
  if (f === TREASURE_FLOOR) return 'treasure';
  const w = [['stage', 50], ['elite', f >= 3 ? 16 : 0], ['event', 14], ['treasure', f >= 2 ? 8 : 0], ['rest', f >= 4 ? 12 : 0]];
  let t = rnd() * w.reduce((s, [, n]) => s + n, 0);
  for (const [k, n] of w) { if ((t -= n) < 0) return k; }
  return 'stage';
}
// ステージのマスの土台：ボス以外の13ステージ全部から、なるべくばらけるようにえらぶ（強さはその階に合わせる）
// ・マップ全体でまだ使っていないステージを優先 ・同じ階／となりの階と同じステージにしない ・背景（特徴）もなるべく変える
const MAP_TPLS = STORY.map((_, i) => i).filter(i => !BOSS_FLOORS.includes(i));
function assignTemplates(floors, from, rnd) {
  const used = {};
  for (const row of floors) for (const n of row) if (n.f < from && n.tpl != null && n.type !== 'boss') used[n.tpl] = (used[n.tpl] || 0) + 1;
  for (let f = from; f < floors.length; f++) {
    const prevNodes = (floors[f - 1] || []).filter(n => n.type === 'stage' || n.type === 'elite' || n.type === 'super');
    const prev = new Set(prevNodes.map(n => n.tpl)), prevBg = new Set(prevNodes.map(n => (STORY[n.tpl] || {}).bg)), here = new Set(), hereBg = new Set();
    for (const n of floors[f]) {
      if (n.type !== 'stage' && n.type !== 'elite' && n.type !== 'super') continue;
      const score = t => (used[t] || 0) * 3 + (here.has(t) ? 20 : 0) + (prev.has(t) ? 8 : 0) + (hereBg.has(STORY[t].bg) ? 3 : 0) + (prevBg.has(STORY[t].bg) ? 1.5 : 0) + rnd() * 2;
      let best = MAP_TPLS[0], bs = Infinity;
      for (const t of MAP_TPLS) { const s = score(t); if (s < bs) { bs = s; best = t; } }
      n.tpl = best; used[best] = (used[best] || 0) + 1; here.add(best); hereBg.add(STORY[best].bg);
    }
  }
}
function genRunMap() {
  const rnd = Math.random, floors = [];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let id = 0;
  for (let f = 0; f < STORY.length; f++) {
    const n = BOSS_FLOORS.includes(f) ? 1 : f === 0 ? 3 : 2 + Math.floor(rnd() * 3);
    const ys = n === 1 ? [(MAP_ROWS - 1) / 2] : shuffle([0, 1, 2, 3]).slice(0, n).sort((a, b) => a - b);
    floors.push(ys.map(y => {
      const type = mapNodeType(f, rnd);
      return { id: id++, f, y, type, tpl: type === 'boss' ? f : null, next: [] };
    }));
  }
  { // 超強敵ステージ（EXのカギ）：9〜13階のステージ・強敵のどれか1〜2個
    const cand = floors.slice(8, 13).flat().filter(n => n.type === 'stage' || n.type === 'elite');
    shuffle(cand).slice(0, 1 + (rnd() < 0.5 ? 1 : 0)).forEach(n => { n.type = 'super'; });
  }
  assignTemplates(floors, 0, rnd);
  // となりの階どうしを、線が交差しないようにつなぐ（どのマスにも行ける道がある）
  for (let f = 0; f < floors.length - 1; f++) {
    const A = floors[f], B = floors[f + 1], link = (a, b) => { if (!a.next.includes(b.id)) a.next.push(b.id); };
    let i = 0, j = 0; link(A[0], B[0]);
    while (i < A.length - 1 || j < B.length - 1) {
      const fa = i < A.length - 1 ? (i + 1) / (A.length - 1) : 9, fb = j < B.length - 1 ? (j + 1) / (B.length - 1) : 9;
      if (Math.abs(fa - fb) < 1e-6) { i++; j++; const k = rnd(); if (k < 0.35) link(A[i - 1], B[j]); else if (k < 0.7) link(A[i], B[j - 1]); }
      else if (fa < fb) i++; else j++;
      link(A[i], B[j]);
    }
  }
  return { floors, mix: 1 };
}
const mapNodes = run => run && run.map ? run.map.floors.flat() : [];
const mapNode = (run, id) => mapNodes(run).find(n => n.id === id) || null;
// 前の版のセーブ（マップなし）は、いまの階からマップを始める
function ensureRunMap(run) {
  if (run && run.map && !run.map.mix) { // 前の版のマップ：これから進む階のステージを、ばらけるようにえらび直す
    assignTemplates(run.map.floors, run.cur != null ? run.stage + 1 : run.stage, Math.random); run.map.mix = 1; saveStory();
  }
  if (!run || run.map) return run;
  run.map = genRunMap(); run.pos = null; run.cur = null; run.path = []; run.extra = 0; run.rwKind = 'stage';
  return run;
}
// 次にえらべるマス（ステージに負けたときは、そのマスに再挑戦）
function mapReachable(run) {
  if (!run || !run.map || run.stage >= STORY.length) return [];
  if (run.cur != null) return [run.cur];
  const fl = run.map.floors[run.stage] || [];
  if (run.pos == null) return fl.map(n => n.id);
  const p = mapNode(run, run.pos);
  return p ? p.next.filter(id => fl.some(n => n.id === id)) : fl.map(n => n.id);
}
// マスのステージ（強敵は大王が強く、関門が1つ多く、時間が少し長い）
function makeNodePage(nd) {
  if (nd.type === 'boss') return STORY[nd.f];
  const diff = STORY[Math.min(STORY.length - 1, nd.f)], base = STORY[nd.tpl] || diff, sup = nd.type === 'super', elite = nd.type === 'elite' || sup; // 前の版のセーブでステージが決まっていないマスは、その階のステージにする
  const kinds = base.kinds.slice();
  if (elite) kinds.splice(Math.ceil(kinds.length / 2), 0, kinds[0]);
  if (sup) { kinds.splice(Math.ceil(kinds.length / 3), 0, kinds[1] || kinds[0]); kinds.push(kinds[2] || kinds[0]); } // 超強敵：関門がさらに2つ多い
  return Object.assign({}, base, {
    name: sup ? `超強敵！${base.name}` : elite ? `強敵！${base.name}` : base.name, kinds, elite, superElite: sup,
    cpu: Math.round(diff.cpu * (sup ? 1.5 : elite ? 1.25 : 1) * 100) / 100, pool: Math.min(1, diff.pool + (sup ? 0.2 : elite ? 0.1 : 0)),
    time: base.time + (sup ? 30 : elite ? 15 : 0),
    story: nd.f === 0 ? OPENING : base.story, // 1階は冒険のはじまりのお話（ほかのステージのお話は、どの階に出てもつながるように書いてある）
    erase: !!base.erase && nd.f >= 5 // 地面けし（嵐）は6階から
  });
}
// マスに入る
let nodePage = null; // いま遊んでいるマスのステージ（pageDef で使う）
function setNodePage(nd) { nodePage = nd ? { f: nd.f, nd: { f: nd.f, tpl: nd.tpl, type: nd.type }, page: makeNodePage(nd) } : null; }
// マスを通った（ステージをクリア、またはステージ以外のマスに入った）
function completeNode(run, nd) {
  run.pos = nd.id; run.stage = nd.f + 1; run.cur = null; (run.path = run.path || []).push(nd.id);
}
// ステージをクリアしたとき（result.js から）。最後のボスなら冒険クリア
function runStageCleared(sv) {
  const run = sv.run; if (!run) return;
  ensureRunMap(run);
  const nd = mapNode(run, run.cur) || (run.map.floors[storyIdx] || [])[0];
  if (storyIdx >= STORY.length - 1) {
    completeNode(run, nd);
    sv.lastPath = run.path.map(id => { const n = mapNode(run, id); return isBattle(n.type) ? makeNodePage(n).name : NODE_T[n.type].name; });
    sv.run = null; sv.cleared = true; return;
  }
  // HP を引きつぐ。ボスをたおしたら満タンにもどる
  const left = Math.max(1, Math.ceil(P.hp)), heal = Math.min(P.maxHp - left, Math.round(P.maxHp * 0.2)); // クリアしたら最大HPの20%回復
  run.hp = nd.type === 'boss' ? null : left + heal; run.hpMax = P.maxHp; run.bossHeal = nd.type === 'boss'; run.clearHeal = nd.type === 'boss' ? P.maxHp - left : heal;
  completeNode(run, nd); run.curse = null; run.bless = null; // のろい・めぐみは、ステージを1つクリアするまで
  const big = nd.type === 'elite' || nd.type === 'super';
  run.pending = true; run.choices = null; run.rwKind = big ? 'elite' : 'stage'; run.extra = big ? 1 : 0; run.superWin = nd.type === 'super';
  if (nd.type === 'super') exGetKey('b'); // 超強敵をたおした：EXのカギ
  run.rwArea = rewardAreaOf(nd); // ステージによって、出やすいごほうびがちがう
}
// 休けい：アップグレードできるもの（カード・ランナーの強化）から3つ
function rollUpgrades(run) {
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ups = run.deck.filter(id => CARD_UP[id] && ((run.ups || {})[id] || 0) < UP_MAX).map(id => ({ type: 'up', id, lv: ((run.ups || {})[id] || 0) + 1 }));
  const rups = Object.keys(RUN_UP).filter(k => run.boosts[k] && run.boosts[k] < 3).map(k => ({ type: 'rup', id: k, lv: Math.min(3, run.boosts[k]) + 1 }));
  return [{ type: 'heal', pct: 0.3 }].concat(shuffle(ups.concat(rups)).slice(0, 2), exNeedKey('b') ? [{ type: 'key', k: 'b' }] : []); // 休む（HP回復）＋アップグレード2つ（＋休まずにEXのカギ）
}

// 記録（ランク・メダル）を残す場所：ステージごと。強敵は別の記録（ステージ番号 + 100）。EX は EX_IDX
function recKey() {
  if (storyIdx === EX_IDX) return EX_IDX;
  const nd = nodePage && nodePage.f === storyIdx ? nodePage.nd : null;
  if (!nd || nd.type === 'boss') return storyIdx;
  return nd.tpl + (nd.type === 'elite' ? 100 : nd.type === 'super' ? 200 : 0);
}
const nodeRecKey = nd => nd.type === 'boss' ? nd.f : nd.tpl + (nd.type === 'elite' ? 100 : nd.type === 'super' ? 200 : 0);
