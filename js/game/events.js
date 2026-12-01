'use strict';

/* =====================================================
   冒険のふしぎのマス：イベント
   - いいことだけ・えらぶもの（リスクとごほうび）・悪いことしか起きないもの
   - のろい（run.curse）は「次のステージだけ」：ステージをクリアするまで続く
       hp：はじめのHPが減る（0.3 = 30%へる）／time：制限時間がへる（秒）／cpu：大王が強い（倍）／energy0：エネルギー0から
   - run.maxHpDown：最大HPがずっと減る
   ===================================================== */
const pickOne = a => a.length ? a[Math.floor(Math.random() * a.length)] : null;
// 小さな部品（どれも、起きたことの文を返す。できないときは null）
const EV = {
  newCards: run => SUPPORT_DECK.filter(id => !run.deck.includes(id)),
  upCards: run => run.deck.filter(id => CARD_UP[id] && ((run.ups || {})[id] || 0) < UP_MAX),
  downCards: run => run.deck.filter(id => (run.ups || {})[id] > 0),
  boostable: run => Object.keys(RUN_UP).filter(k => (run.boosts[k] || 0) < 3),
  addCard(run) { const id = pickOne(EV.newCards(run)); if (!id) return null; applyReward(run, { type: 'card', id }); return `「${CARD[id].name}」を手に入れた`; },
  upCard(run) { const id = pickOne(EV.upCards(run)); if (!id) return null; const lv = ((run.ups || {})[id] || 0) + 1; applyReward(run, { type: 'up', id, lv }); return `「${CARD[id].name}」が ${stars(lv)} になった`; },
  addBoost(run) { const k = pickOne(EV.boostable(run)); if (!k) return null; const had = run.boosts[k] || 0; run.boosts[k] = had + 1; return had ? `ランナーの「${BOOSTS[k].name}」が ${stars(had)} になった` : `ランナーが「${BOOSTS[k].name}」を身につけた`; },
  loseCard(run) { // 最初の3枚より少なくはならない
    if (run.deck.length <= 3) return null;
    const id = pickOne(run.deck.filter(c => !START_DECK.includes(c))) || pickOne(run.deck); if (!id) return null;
    run.deck = run.deck.filter(c => c !== id); if (run.ups) delete run.ups[id]; return `「${CARD[id].name}」をなくしてしまった`;
  },
  downCard(run) { const id = pickOne(EV.downCards(run)); if (!id) return null; run.ups[id]--; return `「${CARD[id].name}」の★が1つへった`; },
  loseBoost(run) { const k = pickOne(Object.keys(run.boosts).filter(k => run.boosts[k] > 0 && BOOSTS[k].who === 'runner')); if (!k) return null; run.boosts[k]--; if (!run.boosts[k]) delete run.boosts[k]; return `ランナーの「${BOOSTS[k].name}」が弱くなった`; },
  curse(run, c) {
    const cu = run.curse = run.curse || {}, out = [];
    if (c.hp) { cu.hp = Math.min(0.6, (cu.hp || 0) + c.hp); out.push(`はじめにHPが最大HPの${Math.round(c.hp * 100)}%へる`); }
    if (c.time) { cu.time = Math.min(60, (cu.time || 0) + c.time); out.push(`制限時間が${c.time}秒へる`); }
    if (c.cpu) { cu.cpu = Math.min(1.6, (cu.cpu || 1) * c.cpu); out.push('消しゴム大王が強い'); }
    if (c.energy0) { cu.energy0 = true; out.push('エネルギーが0から'); }
    return `のろい（次のステージだけ）：${out.join('・')}`;
  },
  heal(run, pct) { const h = healRun(run, runMaxHp(run) * pct); return h > 0 ? `HPが ${h} 回復した` : null; }, // 満タンなら null
  maxHpDown(run, n) { run.maxHpDown = Math.min(60, (run.maxHpDown || 0) + n); return `ランナーの最大HPがずっと ${n} へった`; },
  maxHpUp(run, n) { run.maxHpDown = Math.max(-30, (run.maxHpDown || 0) - n); return `ランナーの最大HPがずっと ${n} ふえた`; },
  hurt(run, pct) { const m = runMaxHp(run), now = runHpNow(run), nx = Math.max(1, Math.round(now - m * pct)); if (nx >= now) return null; run.hp = nx; return `HPが ${now - nx} へった`; }, // HPは1より下がらない
  bless(run, c) { // めぐみ（次のステージだけ）：time 制限時間がふえる／energy エネルギー満タンから／cpu 大王が弱い（倍）
    const b = run.bless = run.bless || {}, out = [];
    if (c.time) { b.time = Math.min(40, (b.time || 0) + c.time); out.push(`制限時間が${c.time}秒ふえる`); }
    if (c.energy) { b.energy = true; out.push('エネルギー満タンから'); }
    if (c.cpu) { b.cpu = Math.max(0.7, (b.cpu || 1) * c.cpu); out.push('消しゴム大王が弱い'); }
    return `めぐみ（次のステージだけ）：${out.join('・')}`;
  },
  anyGift(run) { for (const f of [EV.addCard, EV.upCard, EV.addBoost].sort(() => Math.random() - 0.5)) { const s = f(run); if (s) return s; } return null; }
};
const evLines = (...a) => a.filter(Boolean).map(t => /[。！？」…]$/.test(t) ? t : t + '。').join('');
// イベントの一覧。opts がないものは、入ったとたんに起きる。cond：出てくる条件
const EVENTS = {
  // ---- いいことだけ ----
  inkpool: { title: 'ふしぎなインクだまり', mark: '💧', good: 1, cond: r => EV.newCards(r).length, text: 'インクの中から、何か出てきた！', act: r => ({ text: evLines(EV.addCard(r)) }) },
  sharpener: { title: 'えんぴつけずり', mark: '✎', good: 1, cond: r => EV.upCards(r).length, text: '道ばたのえんぴつけずりで、カードをとがらせた！', act: r => ({ text: evLines(EV.upCard(r)) }) },
  spring: { title: 'げんきの泉', mark: '♥', good: 1, cond: r => EV.boostable(r).length, text: '泉の水を飲んだ！', act: r => ({ text: evLines(EV.heal(r, 0.3), EV.addBoost(r)) }) },
  dropped: { title: '大王の落とし物', mark: '宝', good: 1, text: '消しゴム大王が、たからばこを落としていった。ごほうびを2枚えらべる！', act: () => ({ text: 'ごほうびを2枚えらぼう。', treasure: 2 }) },
  picnic: { title: 'ピクニック広場', mark: '弁', good: 1, text: '見晴らしのいい丘で、2人でお弁当を食べた！', act: r => ({ text: evLines(EV.heal(r, 0.2), EV.bless(r, { time: 15 })) }) },
  rainbow: { title: '虹のすべり台', mark: '虹', good: 1, text: '虹をすべりおりたら、ポケットにカードが入っていた！', act: r => ({ text: evLines(EV.addCard(r) || EV.upCard(r) || EV.addBoost(r)) }) },
  crayon: { title: '新品のクレヨン', mark: '✏', good: 1, text: 'まっさらなクレヨンを見つけた。線がくっきり描けそうだ！', act: r => ({ text: evLines(EV.upCard(r) || EV.addBoost(r), EV.bless(r, { energy: 1 })) }) },
  fairy: { title: '消しゴムの妖精', mark: '✧', good: 1, text: 'ちいさな妖精が、消えかけた線を描きなおしてくれた。', act: r => ({ text: evLines(EV.maxHpUp(r, 10), EV.heal(r, 0.1)) }) },
  star: { title: '流れ星', mark: '☆', good: 1, cond: r => EV.boostable(r).length, text: '夜空に流れ星！ 2人でいそいでおねがいした。', act: r => ({ text: evLines(EV.addBoost(r)) }) },
  bell: { title: 'しあわせの鐘', mark: '鐘', good: 1, text: '鐘を鳴らすと、きれいな音がひびいた。大王の力が少し弱まったみたいだ。', act: r => ({ text: evLines(EV.bless(r, { cpu: 0.85 }), EV.heal(r, 0.1)) }) },
  stamp: { title: 'スタンプラリー', mark: '印', good: 1, text: '道のとちゅうのスタンプが、全部そろった！ ごほうびを1枚えらべる。', act: () => ({ text: 'ごほうびを1枚えらぼう。', treasure: 1 }) },
  onsen: { title: 'インク温泉', mark: '♨', good: 1, cond: r => runHpNow(r) < runMaxHp(r), text: 'ほかほかの温泉を見つけた。ゆっくりつかって、つかれがとれた！', act: r => ({ text: evLines(EV.heal(r, 0.5)) }) },
  // ---- えらぶ（リスクとごほうび） ----
  vending: { title: 'あやしい自動はんばいき', mark: '¥', text: '「HPとひきかえに、カードを売ります」と書いてある…',
    opts: [{ label: 'HPで買う', desc: 'カードを1枚もらう。のろい：次のステージ、はじめのHPが30%へる', act: r => ({ text: evLines(EV.addCard(r) || EV.upCard(r), EV.curse(r, { hp: 0.3 })) }) },
      { label: 'けとばす', safe: 1, desc: '4割の確率で、おまけが出てくる（アップグレード1つ）', act: r => Math.random() < 0.4 ? ({ text: evLines('ガコン！ おまけが出てきた', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: 'ガコン！…何も出てこなかった。' }) }] },
  cursedbox: { title: 'のろいのたからばこ', mark: '☠', text: '黒いたからばこがある。開けると、何かがおこりそうだ…',
    opts: [{ label: '開ける', desc: 'ごほうびを2枚えらべる。のろい：次のステージは消しゴム大王が強い', act: r => ({ text: evLines('たからばこを開けた', EV.curse(r, { cpu: 1.3 })) + ' ごほうびを2枚えらぼう。', treasure: 2 }) },
      { label: '開けない', desc: '何もしない', act: () => ({ text: '開けないでおいた。' }) }] },
  lost: { title: '迷子のラクガキ', mark: '?', text: '小さなラクガキが泣いている。道に迷ったらしい。',
    opts: [{ label: '送っていく', desc: 'ランナーの強化を1つもらう。のろい：次のステージ、制限時間が20秒へる', act: r => ({ text: evLines('ラクガキを家まで送った。お礼をもらった', EV.addBoost(r) || EV.upCard(r), EV.curse(r, { time: 20 })) }) },
      { label: '道を教える', safe: 1, desc: 'HPが最大HPの10%回復する（お礼に歌ってくれる）', act: r => ({ text: evLines('道を教えてあげた。ラクガキがお礼に歌ってくれた', EV.heal(r, 0.1) || 'いい歌だった') }) }] },
  dice: { title: 'サイコロの神さま', mark: '🎲', text: '「ふってみるか？ 運がよければいいことがあるぞ」',
    opts: [{ label: 'ふる', desc: '半分の確率で、カードのアップグレード2つ。外れると、カードを1枚なくす', act: r => Math.random() < 0.5
      ? ({ text: evLines('当たり！', EV.upCard(r) || EV.addBoost(r), EV.upCard(r) || EV.addBoost(r)) })
      : ({ text: evLines('外れ…', EV.loseCard(r) || EV.curse(r, { hp: 0.3 })) }) },
      { label: 'サイコロをみがく', safe: 1, desc: 'めぐみ：次のステージ、制限時間が10秒ふえる', act: r => ({ text: evLines('ぴかぴかにみがいた。「気がきくのう」', EV.bless(r, { time: 10 })) }) }] },
  eraserbite: { title: '消しゴムのかけら', mark: '◇', text: '光る消しゴムのかけらが落ちている。体にふれると力がわいてくる…でも、体が少し消えそうだ。',
    opts: [{ label: '体にとりこむ', desc: 'カードのアップグレード2つ。ずっと最大HPが10へる', act: r => ({ text: evLines(EV.upCard(r) || EV.addBoost(r), EV.upCard(r) || EV.addBoost(r), EV.maxHpDown(r, 10)) }) },
      { label: 'さわらない', desc: '何もしない', act: () => ({ text: 'あぶないので、さわらないでおいた。' }) }] },
  bookstore: { title: '古い本屋', mark: '本', cond: r => r.deck.length > 3 && EV.newCards(r).length >= 2, text: '「そのカード1枚と、うちのカード2枚を交換しないかい？」',
    opts: [{ label: '交換する', desc: '持っているカードを1枚手放して、新しいカードを2枚もらう', act: r => ({ text: evLines(EV.loseCard(r), EV.addCard(r), EV.addCard(r)) }) },
      { label: '立ち読みする', safe: 1, desc: 'めぐみ：次のステージ、エネルギー満タンから', act: r => ({ text: evLines('カードの使い方の本を読んだ', EV.bless(r, { energy: 1 })) }) }] },
  nap: { title: 'ふかふかの雲', mark: '☁', text: 'ふかふかの雲がある。ひと眠りしたら気持ちよさそうだ。',
    opts: [{ label: '昼寝する', desc: 'ランナーの強化を1つもらう。のろい：次のステージ、エネルギーが0から', act: r => ({ text: evLines('ぐっすり眠った', EV.addBoost(r) || EV.upCard(r), EV.curse(r, { energy0: true })) }) },
      { label: '少しだけ休む', safe: 1, desc: 'HPが最大HPの15%回復する', act: r => ({ text: evLines('雲の上で、少しだけ横になった', EV.heal(r, 0.15) || 'でも、つかれていなかった') }) }] },
  mirror: { title: '鏡のラクガキ', mark: '鏡', text: '鏡の中のランナーが、勝負をいどんできた！',
    opts: [{ label: '勝負する', desc: '7割の確率で、ランナーの強化2つ。負けると、のろい：次のステージ、はじめのHPが50%へる', act: r => Math.random() < 0.7
      ? ({ text: evLines('勝った！', EV.addBoost(r) || EV.upCard(r), EV.addBoost(r) || EV.upCard(r)) })
      : ({ text: evLines('負けてしまった…', EV.curse(r, { hp: 0.5 })) }) },
      { label: '鏡をみがく', safe: 1, desc: 'めぐみ：次のステージは消しゴム大王が少し弱い', act: r => ({ text: evLines('鏡をみがいたら、大王のすきがうつって見えた', EV.bless(r, { cpu: 0.92 })) }) }] },
  omikuji: { title: 'おみくじ', mark: '吉', text: 'お祭りの屋台に、おみくじがある。「大吉が出たら、いいことがあるよ」',
    opts: [{ label: 'ひく', desc: '大吉（3割）：ランナーの強化2つ／吉（4割）：アップグレード1つ／凶（3割）：のろい（次のステージ、制限時間が15秒へる）', act: r => { const q = Math.random(); return q < 0.3 ? ({ text: evLines('大吉！', EV.addBoost(r) || EV.upCard(r), EV.addBoost(r) || EV.upCard(r)) }) : q < 0.7 ? ({ text: evLines('吉！', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: evLines('凶…', EV.curse(r, { time: 15 })) }); } },
      { label: 'わたあめを食べる', safe: 1, desc: 'HPが最大HPの10%回復する', act: r => ({ text: evLines('おみくじはやめて、わたあめを食べた', EV.heal(r, 0.1) || 'あまくておいしかった') }) }] },
  janken: { title: '大王とじゃんけん', mark: '拳', text: '消しゴム大王「じゃんけんで勝負じゃ！」 勝ち：ごほうび2枚／あいこ：アップグレード1つ／負け：のろい（次のステージ、はじめのHPが30%へる）',
    opts: [0, 1, 2].map(h => ({ label: ['グー', 'チョキ', 'パー'][h], desc: '', act: r => jankenAct(r, h) }))
      .concat([{ label: 'にげる', desc: '何もしない', act: () => ({ text: '「おくびょうものめ！」' }) }]) },
  bridge: { title: 'おんぼろのつり橋', mark: '橋', text: '谷の向こうに、たからばこが見える。でも、つり橋はぐらぐらだ…',
    opts: [{ label: 'わたる', desc: '6割の確率で、ごほうびを1枚えらべる。落ちると、HPが最大HPの25%へる', act: r => Math.random() < 0.6 ? ({ text: 'わたりきった！ ごほうびを1枚えらぼう。', treasure: 1 }) : ({ text: evLines('橋の板がはずれて、谷に落ちてしまった…', EV.hurt(r, 0.25)) }) },
      { label: '引き返す', desc: '何もしない', act: () => ({ text: 'あぶないので、引き返した。' }) }] },
  painter: { title: 'まちかどの絵かき', mark: '画', cond: r => r.deck.length > 3 && EV.upCards(r).length, text: '「きみのカードを1枚、ぼくの絵の具にしてくれたら、ほかのカードをぴかぴかにしてあげる」',
    opts: [{ label: 'カードをわたす', desc: '持っているカードを1枚手放して、アップグレード2つ', act: r => ({ text: evLines(EV.loseCard(r), EV.upCard(r) || EV.addBoost(r), EV.upCard(r) || EV.addBoost(r)) }) },
      { label: '絵をほめる', safe: 1, desc: 'HPが最大HPの10%回復する（お茶をごちそうになる）', act: r => ({ text: evLines('「うれしいなあ」と、お茶をいれてくれた', EV.heal(r, 0.1) || 'おいしいお茶だった') }) }] },
  well: { title: 'ねがいの井戸', mark: '井', cond: r => EV.newCards(r).length, text: '「井戸に元気を少し分けてくれたら、ねがいをひとつかなえよう」と声がする。',
    opts: [{ label: '元気を分ける', desc: 'HPが最大HPの20%へる。新しいカードを1枚もらう', act: r => ({ text: evLines(EV.hurt(r, 0.2), EV.addCard(r) || EV.upCard(r)) }) },
      { label: '小石を投げる', safe: 1, desc: '半分の確率で、アップグレード1つ', act: r => Math.random() < 0.5 ? ({ text: evLines('ぽちゃん。「その気持ち、受けとった」', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: 'ぽちゃん…返事はなかった。' }) }] },
  dojo: { title: 'ラクガキ道場', mark: '道', cond: r => EV.boostable(r).length, text: '師範「きびしい修行にたえられたら、ひとつ強くしてやろう」',
    opts: [{ label: '修行する', desc: 'ランナーの強化を1つもらう。のろい：次のステージ、はじめのHPが25%へる', act: r => ({ text: evLines('くたくたになるまで修行した', EV.addBoost(r), EV.curse(r, { hp: 0.25 })) }) },
      { label: '見学する', safe: 1, desc: 'めぐみ：次のステージ、制限時間が10秒ふえる（コツをおぼえる）', act: r => ({ text: evLines('修行のようすを見て、走るコツをおぼえた', EV.bless(r, { time: 10 })) }) }] },
  doors: { title: '2つのとびら', mark: '扉', text: '赤いとびらと青いとびらがある。どちらか1つしか開けられない。',
    opts: [{ label: '赤いとびら', desc: 'ごほうびを2枚えらべる。のろい：次のステージは消しゴム大王が強い', act: r => ({ text: evLines('中にはたからが山ほど！', EV.curse(r, { cpu: 1.25 })) + ' ごほうびを2枚えらぼう。', treasure: 2 }) },
      { label: '青いとびら', desc: 'HPが最大HPの30%回復する', act: r => ({ text: evLines('中は静かな休けい室だった', EV.heal(r, 0.3) || 'でも、つかれていなかった') }) }] },
  ghost: { title: 'おばけのラクガキ', mark: '霊', text: '消しのこしの線から、おばけが出てきた！「あそんでくれないと、のろっちゃうぞ〜」',
    opts: [{ label: 'あそんであげる', desc: 'ランナーの強化を1つもらう。のろい：次のステージ、エネルギーが0から', act: r => ({ text: evLines('夜おそくまであそんだ。お礼をもらった', EV.addBoost(r) || EV.upCard(r), EV.curse(r, { energy0: true })) }) },
      { label: 'おどかしかえす', desc: '半分の確率でアップグレード1つ。失敗すると、のろい：次のステージは消しゴム大王が強い', act: r => Math.random() < 0.5 ? ({ text: evLines('おばけはびっくりして、カードを落としていった', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: evLines('おばけはおこってしまった…', EV.curse(r, { cpu: 1.2 })) }) }] },
  merchant: { title: '旅の商人', mark: '商', text: '「おまえさんの線を少し分けてくれたら、いい品物を2つ見せてやろう」',
    opts: [{ label: '線を分ける', desc: 'ずっと最大HPが10へる。ごほうびを2枚えらべる', act: r => ({ text: evLines(EV.maxHpDown(r, 10)) + ' ごほうびを2枚えらぼう。', treasure: 2 }) },
      { label: 'うわさ話を聞く', safe: 1, desc: 'めぐみ：次のステージは消しゴム大王が少し弱い（弱点を教えてもらう）', act: r => ({ text: evLines('「大王はくすぐりに弱いらしいぞ」', EV.bless(r, { cpu: 0.92 })) }) }] },
  cake: { title: '大きなケーキ', mark: '菓', text: 'テーブルの上に、大きなケーキがのっている。とてもおいしそうだ。',
    opts: [{ label: 'ぜんぶ食べる', desc: 'HPが最大HPの45%回復する。のろい：次のステージ、エネルギーが0から（おなかいっぱい）', act: r => ({ text: evLines('おなかいっぱい！', EV.heal(r, 0.45), EV.curse(r, { energy0: true })) }) },
      { label: 'ひと口だけ', desc: 'HPが最大HPの15%回復する', act: r => ({ text: evLines('ひと口だけ食べた', EV.heal(r, 0.15) || 'おいしかった！') }) }] },
  favor: { title: '大王のおねがい', mark: '頼', text: '消しゴム大王「わしの王冠を、いばらの中に落としてしまった…見つけてくれたら、少し手かげんしてやろう」',
    opts: [{ label: 'さがしてあげる', desc: 'HPが最大HPの15%へる。めぐみ：次のステージは消しゴム大王が弱い', act: r => ({ text: evLines('いばらの中から、王冠を見つけてあげた', EV.hurt(r, 0.15), EV.bless(r, { cpu: 0.8 })) }) },
      { label: 'ことわる', desc: 'のろい：次のステージは消しゴム大王が強い（おこられる）', act: r => ({ text: evLines('「ふん！ おぼえておれ！」', EV.curse(r, { cpu: 1.15 })) }) }] },
  capsule: { title: 'タイムカプセル', mark: '缶', text: '木の下に、だれかが埋めたタイムカプセルがある。掘り出すには時間がかかりそうだ。',
    opts: [{ label: '掘り出す', desc: 'カード・アップグレード・強化のどれか1つ。のろい：次のステージ、制限時間が10秒へる', act: r => ({ text: evLines('中からなつかしい宝物が出てきた', EV.anyGift(r), EV.curse(r, { time: 10 })) }) },
      { label: '手紙を入れる', safe: 1, desc: 'HPが最大HPの15%回復する（いい気持ちになる）', act: r => ({ text: evLines('2人で手紙を書いて、そっと入れておいた', EV.heal(r, 0.15) || '未来がちょっと楽しみになった') }) }] },
  // ---- ミニゲーム（2人で協力。とても難しい。tier：2 大成功 / 1 成功 / 0 失敗） ----
  rope: { title: '大なわとび', mark: '∩', mini: 'rope', text: '消しゴム大王の手下が、大なわをまわしている。「2人そろって20回とべたら、カードをとがらせてやろう」',
    opts: [{ label: '2人でとぶ', desc: 'なわが下に来たら、P1とP2が2人ともジャンプ。20回とべたら大成功：アップグレード2つ／12回で成功：1つ（3回ひっかかったらおしまい）', act: () => ({ play: 'rope' }) }, { label: 'やめておく', desc: '何もしない', act: () => ({ text: 'なわとびは見ているだけにした。' }) }],
    result: (r, t) => t === 2 ? ({ text: evLines('大成功！', EV.upCard(r) || EV.addBoost(r), EV.upCard(r) || EV.addBoost(r)) }) : t === 1 ? ({ text: evLines('成功！', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: 'ざんねん…何ももらえなかった。' }) },
  catch: { title: 'ハートキャッチ', mark: '♥', mini: 'catch', text: '空からハートとカードがどしゃぶり！ 2つのかごで受け止めよう。金のハートは2人のかごをそろえないと取れない。',
    opts: [{ label: '2人であそぶ', desc: '15秒で30点めざす（消しカスは−3）。大成功：ごほうび2枚＋HP回復／成功：HP回復', act: () => ({ play: 'catch' }) }, { label: 'やめておく', desc: '何もしない', act: () => ({ text: 'ぬれないように、木のかげで待った。' }) }],
    result: (r, t) => t === 2 ? ({ text: evLines('大成功！', EV.heal(r, 0.2)) + ' ごほうびを2枚えらぼう。', treasure: 2 }) : t === 1 ? ({ text: evLines('成功！', EV.heal(r, 0.3) || EV.upCard(r) || EV.addBoost(r)) }) : ({ text: 'ざんねん…あまり受け止められなかった。' }) },
  cups: { title: '大王のカップあて', mark: '?', mini: 'cups', text: '消しゴム大王「ケシシ…5つのカップのどれかに、星が2つ。2人とも当てられるかな？ はずれたら、のろいをかけてやる！」',
    opts: [{ label: '2人で勝負する', desc: '2人とも当たり：ごほうび2枚／1人だけ：ごほうび1枚／2人ともはずれ：のろい（次のステージ、はじめにHPが最大HPの25%へる）', act: () => ({ play: 'cups' }) }, { label: 'ことわる', desc: '何もしない', act: () => ({ text: '「つまらんのう」と大王は去っていった。' }) }],
    result: (r, t) => t === 2 ? ({ text: '2人とも当たり！ 大王はくやしそうだ。ごほうびを2枚えらぼう。', treasure: 2 }) : t === 1 ? ({ text: '1人だけ当たり！ ごほうびを1枚えらぼう。', treasure: 1 }) : ({ text: evLines('ふたりともはずれ…大王に笑われた', EV.curse(r, { hp: 0.25 })) }) },
  taiko: { title: 'インクだいこ', mark: '♪', mini: 'taiko', text: 'インクの太鼓がおいてある。「2人のリズムがぴったりなら、いいものをあげよう」',
    opts: [{ label: '2人であそぶ', desc: '赤の列はP1、青の列はP2、金のノーツは2人同時。90%で大成功：カード＋アップグレード／72%で成功：アップグレード', act: () => ({ play: 'taiko' }) }, { label: 'やめておく', desc: '何もしない', act: () => ({ text: '太鼓は聞くだけにしておいた。' }) }],
    result: (r, t) => t === 2 ? ({ text: evLines('大成功！', EV.addCard(r) || EV.upCard(r), EV.upCard(r) || EV.addBoost(r)) }) : t === 1 ? ({ text: evLines('成功！', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: 'リズムがばらばらだった…何ももらえなかった。' }) },
  guard: { title: 'たからをまもれ', mark: '盾', mini: 'guard', text: '消しゴム大王が、たからばこに消しカスを投げてくる！ 2人の盾で守りきろう。',
    opts: [{ label: '2人でまもる', desc: '20秒守る。当たり1回まで：ごほうび2枚／4回まで：ごほうび1枚／5回以上：のろい（制限時間−15秒）', act: () => ({ play: 'guard' }) }, { label: 'にげる', desc: '何もしない（たからはあきらめる）', act: () => ({ text: 'たからばこはあきらめて、そっとにげた。' }) }],
    result: (r, t) => t === 2 ? ({ text: '守りきった！ ごほうびを2枚えらぼう。', treasure: 2 }) : t === 1 ? ({ text: 'なんとか守った！ ごほうびを1枚えらぼう。', treasure: 1 }) : ({ text: evLines('たからばこが消されてしまった…', EV.curse(r, { time: 15 })) }) },
  simon: { title: 'おぼえて！大王のまね', mark: '◇', mini: 'simon', text: '消しゴム大王「わしが光らせた順番を、まねできるかな？」 左の2つはP1、右の2つはP2の担当。',
    opts: [{ label: '2人でまねする', desc: '9こ全部できたら大成功：ランナーの強化2つ／6こまでできたら成功：1つ', act: () => ({ play: 'simon' }) }, { label: 'ことわる', desc: '何もしない', act: () => ({ text: '「おくびょうものめ」と大王は笑った。' }) }],
    result: (r, t) => t === 2 ? ({ text: evLines('大成功！', EV.addBoost(r) || EV.upCard(r), EV.addBoost(r) || EV.upCard(r)) }) : t === 1 ? ({ text: evLines('成功！', EV.addBoost(r) || EV.upCard(r)) }) : ({ text: 'ざんねん…大王に笑われた。' }) },
  tug: { title: '大王とつなひき', mark: '綱', mini: 'tug', text: '消しゴム大王「わしに力で勝てるかな？」 2人が同時に引くと、力が何倍にもなる。',
    opts: [{ label: '2人で引く', desc: '15秒以内に旗をこちらの線まで引けたら大成功：ごほうび2枚／まん中よりこちらなら成功：アップグレード1つ', act: () => ({ play: 'tug' }) }, { label: 'やめておく', desc: '何もしない', act: () => ({ text: '「なんじゃ、つまらん」と大王は去っていった。' }) }],
    result: (r, t) => t === 2 ? ({ text: '大王に勝った！ ごほうびを2枚えらぼう。', treasure: 2 }) : t === 1 ? ({ text: evLines('なんとか持ちこたえた！', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: 'ずるずる引っぱられてしまった…何ももらえなかった。' }) },
  whack: { title: '消しカスたたき', mark: '槌', mini: 'whack', text: 'あなから消しカスが顔を出す！ 左の3つはP1、右の3つはP2がたたこう。大王はたたいちゃだめ。',
    opts: [{ label: '2人でたたく', desc: '20秒で24こたたけたら大成功：カード＋アップグレード／15こで成功：アップグレード1つ（大王をたたくと−3）', act: () => ({ play: 'whack' }) }, { label: 'やめておく', desc: '何もしない', act: () => ({ text: '消しカスは、あなにもぐっていった。' }) }],
    result: (r, t) => t === 2 ? ({ text: evLines('大成功！', EV.addCard(r) || EV.upCard(r), EV.upCard(r) || EV.addBoost(r)) }) : t === 1 ? ({ text: evLines('成功！', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: 'ざんねん…あまりたたけなかった。' }) },
  stack: { title: 'ラクガキつみき', mark: '積', mini: 'stack', text: 'ゆれるつみきを、P1とP2が交代で落として積みあげよう。はみ出した分は消えてしまう。',
    opts: [{ label: '2人で積む', desc: '10だん積めたら大成功：ランナーの強化2つ／6だんで成功：1つ', act: () => ({ play: 'stack' }) }, { label: 'やめておく', desc: '何もしない', act: () => ({ text: 'つみきは、きれいに片づけておいた。' }) }],
    result: (r, t) => t === 2 ? ({ text: evLines('大成功！', EV.addBoost(r) || EV.upCard(r), EV.addBoost(r) || EV.upCard(r)) }) : t === 1 ? ({ text: evLines('成功！', EV.addBoost(r) || EV.upCard(r)) }) : ({ text: 'つみきがくずれてしまった…' }) },
  sheet: { title: 'インクの雨をうけとめろ', mark: '☂', mini: 'sheet', text: 'インクの雨がふってきた！ 2人で大きな布のはしを持って、下の絵を守ろう。はなれすぎると布がやぶれる。',
    opts: [{ label: '2人で守る', desc: '20秒守る。もれたしずく3こまで：ごほうび1枚＋HP回復／8こまで：HP回復／9こ以上：のろい（はじめのHP −15%）', act: () => ({ play: 'sheet' }) }, { label: 'やめておく', desc: '何もしない', act: () => ({ text: '絵をくるくる丸めて、雨やどりした。' }) }],
    result: (r, t) => t === 2 ? ({ text: evLines('絵を守りきった！', EV.heal(r, 0.2)) + ' ごほうびを1枚えらぼう。', treasure: 1 }) : t === 1 ? ({ text: evLines('なんとか守った！', EV.heal(r, 0.25) || EV.upCard(r) || EV.addBoost(r)) }) : ({ text: evLines('絵がインクでよごれてしまった…', EV.curse(r, { hp: 0.15 })) }) },
  // ---- 悪いことしか起きない（えらべるのは、どちらの悪いことにするか） ----
  swamp: { title: 'インクの沼', mark: '〰', bad: 1, text: '道がインクの沼でふさがれている！ どうやって進む？',
    opts: [{ label: '泳いでわたる', desc: 'のろい：次のステージ、はじめのHPが40%へる', act: r => ({ text: evLines('インクまみれになった', EV.curse(r, { hp: 0.4 })) }) },
      { label: '遠回りする', desc: 'のろい：次のステージ、制限時間が25秒へる', act: r => ({ text: evLines('ずいぶん遠回りした', EV.curse(r, { time: 25 })) }) }] },
  trap: { title: '大王のわな', mark: '!', bad: 1, text: '消しゴム大王のわなにかかった！',
    act: r => ({ text: evLines(EV.downCard(r) || EV.loseBoost(r) || EV.curse(r, { hp: 0.3 })) }) },
  thief: { title: '消しカスどろぼう', mark: '盗', bad: 1, cond: r => r.deck.length > 3, text: '消しカスのどろぼうがあらわれた！',
    opts: [{ label: 'カードをわたす', desc: '持っているカードを1枚なくす', act: r => ({ text: evLines(EV.loseCard(r)) }) },
      { label: '追いはらう', desc: 'のろい：次のステージは消しゴム大王が強い・はじめのHPが20%へる', act: r => ({ text: evLines('どろぼうは「おぼえてろ！」とにげていった', EV.curse(r, { cpu: 1.2, hp: 0.2 })) }) }] },
  rain: { title: 'インクのどしゃぶり', mark: '雨', bad: 1, text: 'とつぜんのどしゃぶり！ 雨やどりする場所もない…', act: r => ({ text: evLines('びしょぬれになった', EV.hurt(r, 0.15) || EV.curse(r, { hp: 0.15 })) }) },
  maze: { title: '消しゴムの迷路', mark: '迷', bad: 1, text: '消しゴム大王の迷路にまよいこんだ！',
    opts: [{ label: 'かべを消して進む', desc: 'ずっと最大HPが5へる', act: r => ({ text: evLines('かべを消して、まっすぐ進んだ。体が少しすりへった', EV.maxHpDown(r, 5)) }) },
      { label: '出口をさがす', desc: '半分の確率でぶじに出られる。だめなら、のろい：次のステージ、制限時間が25秒へる', act: r => Math.random() < 0.5 ? ({ text: 'うまく出口を見つけた！' }) : ({ text: evLines('ずっと迷ってしまった…', EV.curse(r, { time: 25 })) }) }] },
  sleepy: { title: 'ねむりの花畑', mark: '花', bad: 1, text: 'あまいにおいの花畑で、うとうとしてしまった…', act: r => ({ text: evLines(EV.curse(r, { energy0: true, time: 10 })) }) },
  forget: { title: 'わすれんぼう草', mark: '草', bad: 1, text: 'わすれんぼう草のにおいをかいで、カードの使い方を少しわすれてしまった！', act: r => ({ text: evLines(EV.downCard(r) || EV.curse(r, { cpu: 1.15 })) }) },
  storm: { title: '消しカスあらし', mark: '嵐', bad: 1, text: '消しカスのあらしが近づいてくる！',
    opts: [{ label: '走りぬける', desc: 'HPが最大HPの25%へる', act: r => ({ text: evLines('消しカスまみれで走りぬけた', EV.hurt(r, 0.25) || 'でも、もうHPはぎりぎりだった') }) },
      { label: '岩かげで待つ', desc: 'のろい：次のステージ、制限時間が20秒へる・消しゴム大王が強い', act: r => ({ text: evLines('あらしが過ぎるまで待った', EV.curse(r, { time: 20, cpu: 1.1 })) }) }] }
};
// じゃんけん：勝ち・あいこ・負けは3分の1ずつ（大王の手は、結果に合わせて決まる）
function jankenAct(r, h) {
  const H = ['グー', 'チョキ', 'パー'], o = Math.floor(Math.random() * 3), k = o === 0 ? (h + 1) % 3 : o === 1 ? h : (h + 2) % 3, say = `大王は${H[k]}を出した。`;
  return o === 0 ? ({ text: say + '勝った！ ごほうびを2枚えらぼう。', treasure: 2 }) : o === 1 ? ({ text: say + evLines('あいこ！ 大王が「もう一回…はなしじゃ」と、カードをとがらせてくれた', EV.upCard(r) || EV.addBoost(r)) }) : ({ text: say + evLines('負けてしまった…', EV.curse(r, { hp: 0.3 })) });
}
// ふしぎのマスに入ったとき：イベントを1つえらぶ（いいこと・えらぶ・悪いこと が、だいたい 3：5：2）
function runEvent(run) {
  const ok = Object.keys(EVENTS).filter(id => !EVENTS[id].cond || EVENTS[id].cond(run));
  const good = ok.filter(id => EVENTS[id].good), bad = ok.filter(id => EVENTS[id].bad), mini = ok.filter(id => EVENTS[id].mini);
  const choice = ok.filter(id => !good.includes(id) && !bad.includes(id) && !mini.includes(id));
  const q = Math.random(), pool = q < 0.25 ? good : q < 0.45 ? mini : q < 0.82 ? choice : bad;
  const id = pickOne(pool.length ? pool : ok), E = EVENTS[id];
  if (!E.opts) { const res = E.act(run); return { id, title: E.title, mark: E.mark, text: E.text + ' ' + res.text, done: true, treasure: res.treasure, card: res.card }; }
  return { id, title: E.title, mark: E.mark, text: E.text, opts: E.opts.map(o => ({ label: o.label, desc: o.desc })) };
}
// えらんだ選択肢を実行する
function resolveEvent(run, i) {
  const ev = run.evt, E = ev && EVENTS[ev.id]; if (!E || !E.opts || !E.opts[i] || ev.done) return null;
  const res = E.opts[i].act(run);
  if (res.play) { run.evt = Object.assign({}, ev, { playing: res.play }); return run.evt; } // ミニゲームをあそぶ
  run.evt = { id: ev.id, title: ev.title, mark: ev.mark, text: res.text, done: true, picked: E.opts[i].label, treasure: res.treasure };
  return run.evt;
}
// ミニゲームが終わったとき（tier：2 大成功 / 1 成功 / 0 失敗）
function finishMini(run, tier) {
  const ev = run.evt, E = ev && EVENTS[ev.id]; if (!E || !E.result || ev.done) return null;
  const res = E.result(run, tier);
  run.evt = { id: ev.id, title: ev.title, mark: ev.mark, text: res.text, done: true, picked: ['失敗', '成功', '大成功'][tier], treasure: res.treasure };
  return run.evt;
}
// のろい・最大HPダウンの表示
function curseSummary(run) {
  const c = run && run.curse, out = [];
  if (c) {
    if (c.hp) out.push(`はじめのHP −${Math.round(c.hp * 100)}%`);
    if (c.time) out.push(`制限時間 −${c.time}秒`);
    if (c.cpu && c.cpu > 1) out.push(`大王が強い ×${c.cpu.toFixed(2)}`);
    if (c.energy0) out.push('エネルギー0から');
  }
  const chips = out.length ? `<span class="rw-chip curse">☠ のろい（次のステージ）：${out.join('・')}</span>` : '';
  const b = run && run.bless, bo = b ? [b.time ? `制限時間 +${b.time}秒` : '', b.energy ? 'エネルギー満タンから' : '', b.cpu && b.cpu < 1 ? `大王が弱い ×${b.cpu.toFixed(2)}` : ''].filter(Boolean) : [];
  const md = run && run.maxHpDown || 0;
  return chips + (bo.length ? `<span class="rw-chip bless">✦ めぐみ（次のステージ）：${bo.join('・')}</span>` : '') + (md > 0 ? `<span class="rw-chip curse">最大HP −${md}（ずっと）</span>` : md < 0 ? `<span class="rw-chip bless">最大HP +${-md}（ずっと）</span>` : '');
}
const runCurse = () => inRun() && curRun().curse || null;
const runBless = () => inRun() && curRun().bless || null;
