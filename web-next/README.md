# Arukeru Web

Node.js 24 を使用する。

1. `npm ci` で依存関係をインストールする。
2. `.env.example` を `.env.local` にコピーし、ブラウザ用 Google Maps API キーを設定する。Google Maps JavaScript API、Geocoding API、Directions API (Legacy)、Elevation API に対応したプロジェクトを使い、ブラウザキーを利用するサイトと API に制限する。
3. `npm run dev` で検索画面を起動する。静的配信用の出力は `npm run build` で `out/` に生成される。ブラウザ用キーはビルド時にも設定する。

`npm test` は計算の単体テストを実行する。`npx playwright install chromium` の後に `npm run test:e2e` を実行すると、外部 API をテスト用レスポンスに差し替えて検索画面を検証できる。
