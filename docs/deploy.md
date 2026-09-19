# GitHub Pages へのデプロイ手順

replicad studio を GitHub Pages（`gh-pages` ブランチ）にデプロイする手順。

デプロイ先は `https://ikeji.github.io/replicad/` で、ベースパスは `/replicad/`。
`gh-pages` ブランチの中身は `packages/studio/dist` のビルド成果物そのもの。

## 1. ビルド

```sh
# 依存関係のインストール（package.json の packageManager に従い corepack 経由で npm を使う）
corepack npm ci

# studio が依存するワークスペースパッケージ（replicad 本体など）をビルド
corepack npm run prepare-packages

# studio 本体をベースパス付きでビルド（-- 以降が vite build に渡る）
cd packages/studio
corepack npm run build -- --base=/replicad/
```

upstream が v1.1.0 で pnpm から npm に移行したため、`corepack pnpm ...` は
packageManager の不一致でエラーになる。

ビルド後、`packages/studio/dist/index.html` 内のアセット参照が
`/replicad/assets/...` になっていることを確認する。

## 2. gh-pages ブランチの更新

worktree を使って `gh-pages` ブランチの中身を新しいビルドで置き換える。

```sh
cd <リポジトリルート>
git fetch origin gh-pages
# ローカルの gh-pages を checkout する（無ければ origin/gh-pages から自動で作られる）
git worktree add /tmp/gh-pages gh-pages

cd /tmp/gh-pages
# origin 側が進んでいれば取り込む。ローカルが先行しているだけなら何も起きない
git merge --ff-only origin/gh-pages
git rm -rq .
cp -r <リポジトリルート>/packages/studio/dist/. .

# GitHub Pages 用の追加ファイル
cp index.html 404.html   # SPA のクライアントサイドルーティング用フォールバック
touch .nojekyll          # Jekyll 処理の無効化

git add -A
git commit -m "Deploy replicad studio (<変更内容の要約>)"
```

コミットメッセージにはビルド元の main ブランチのコミットハッシュを書いておくと
後から追跡しやすい。

`git worktree add ... -B gh-pages origin/gh-pages` は使わない。ローカルの `gh-pages` を
`origin/gh-pages` に強制的に合わせ直すため、まだ push していないデプロイコミットが
あると捨ててしまう。`git merge --ff-only` が失敗した場合はローカルと origin が
分岐しているので、どちらを残すか確認してから進める。

## 3. push と後片付け

```sh
git push origin gh-pages

cd <リポジトリルート>
git worktree remove /tmp/gh-pages
```

push から反映まで少し時間がかかることがある。studio は PWA（Service Worker）なので、
ブラウザで古い表示が残る場合はリロードして Service Worker の更新を待つ。

## 補足

- `404.html` と `.nojekyll` はビルド成果物には含まれないため、デプロイのたびに追加する。
- upstream の CI（`.github/workflows/publish-studio.yml`）は Cloudflare Pages への
  デプロイ用であり、この GitHub Pages デプロイとは別物。
- サブパス配信への対応（アセット URL への `import.meta.env.BASE_URL` 付与や
  `BrowserRouter` の `basename` 設定）はコミット
  "Support subpath deployment (GitHub Pages)" で実装済み
  （upstream への rebase でハッシュが変わるため、タイトルで参照する）。
