// GitHub Actions から呼ぶ：Variable の SIGNAL_URL（Render の中継サーバーの URL）で js/net/signal-config.js を作り直す。
// 無いときは何もしない（今までどおり、接続コードのコピペでつなぐ）。
const fs = require('fs');
const url = (process.env.SIGNAL_URL || '').trim().replace(/\/+$/, '');
if (!url) { console.log('SIGNAL_URL が Variables に無いので、部屋番号なし（コピペだけ）で公開します。'); process.exit(0); }
if (!/^(https|wss):\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(url)) { console.log('SIGNAL_URL の形が正しくないので使いません（例：https://oekaki-signal.onrender.com）。'); process.exit(0); }
fs.writeFileSync('js/net/signal-config.js', `'use strict';\n// GitHub Actions が Variables から作ったファイル\nwindow.SIGNAL_URL = window.SIGNAL_URL || ${JSON.stringify(url)};\n`);
console.log('部屋番号の中継サーバーを設定しました：' + url);
