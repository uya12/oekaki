'use strict';

/* =====================================================
   部屋番号でつなぐための中継サーバー（Render）の URL
   - GitHub Pages に公開するとき、GitHub Actions が Variable（SIGNAL_URL）からこのファイルを作り直す
     （.github/workflows/pages.yml・.github/scripts/write-signal-config.js）
   - null のとき（サーバーを用意していないとき）は、今までどおり接続コードのコピペでつなぐ
   ===================================================== */
window.SIGNAL_URL = window.SIGNAL_URL || null;
