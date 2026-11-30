'use strict';
// Render の中継サーバーを、リポジトリのいちばん上からでも起動できるようにする入り口（本体は server/index.js）
// ゲーム本体（index.html）とは関係ありません
require('./server/index.js');
