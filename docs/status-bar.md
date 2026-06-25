# ステータスバー（ビルド情報表示）

replicad studio のビジュアライザ（3D プレビュー）右下に、最後のビルド情報を表示するステータスバーを追加した。

> 本ドキュメント内のファイルパスはすべて `packages/studio/` 起点（例: `src/...` = `packages/studio/src/...`）。

## 表示内容

ステータスバーは以下の 3 項目を表示する。

| 表示 | 内容 |
| --- | --- |
| `Built at HH:MM:SS` | 最後にビルドが完了した時刻（ローカルタイム） |
| `N s ago` | 最後のビルドからの経過時間。秒 → 分 → 時で単位を自動切替し、1 秒ごとにライブ更新 |
| `took N ms` / `N.NN s` | ビルドの所要時間（形状生成 `buildShapesFromCode` の実行時間） |

状態による表示の切替:

- **ビルド中**: `Building…` を表示
- **初回ビルド前**（まだ一度もビルドしていない）: 非表示

「ビルド」とは、エディタのコードを評価して 3D 形状を生成する処理（`buildShapesFromCode`）を指す。デフォルトパラメータの抽出時間は所要時間に含めていない。

## 実装

### 1. ビルド計測 — `src/visualiser/editor/state.js`

`AppState`（mobx-state-tree モデル）の `process` アクションで、ビルドの完了時刻と所要時間を記録する。

- volatile に 2 フィールドを追加:
  - `lastBuildAt`: 最後のビルド完了時刻（`Date.now()` のタイムスタンプ、初期値 `null`）
  - `lastBuildDuration`: 所要時間（ミリ秒、初期値 `null`）
- `process` アクション内でビルド開始時刻 `startedAt` を記録し、`buildShapesFromCode` の完了直後に `lastBuildAt` / `lastBuildDuration` を更新する。

```js
process: flow(function* process(params) {
  self.ui.deHighlight();
  self.processing = true;
  const startedAt = Date.now();
  try {
    const mesh = yield api.buildShapesFromCode(self.currentValues.code, params);
    // ... mesh / error の処理 ...
    self.lastBuildAt = Date.now();
    self.lastBuildDuration = self.lastBuildAt - startedAt;
    self.shapeLoaded = true;
  } catch (e) {
    // ...
  }
  // ...
});
```

### 2. 表示コンポーネント — `src/components/StatusBar.jsx`（新規）

`mobx-react` の `observer` でストアを購読する styled-components 製コンポーネント。

- ストアは `useEditorStore` で取得。
- `useEffect` + `setInterval` で 1 秒ごとに再描画し、「N s ago」の経過時間をライブ更新する（クリーンアップで `clearInterval`）。
- フォーマット用ヘルパー:
  - `formatDuration(ms)`: 1000ms 未満は `ms`、以上は秒（小数 2 桁）
  - `formatAgo(ms)`: `just now` / `N s ago` / `N min ago` / `N h ago`
  - `formatTime(timestamp)`: `toLocaleTimeString()`
- 右下にフローティング配置（`position: absolute; bottom: 0; right: 0`）。マウス操作を妨げないよう `pointer-events: none`、テキスト選択も無効化。

### 3. 配置 — `src/workbench/VisualizerPane.jsx`

`VisualizerPane` の末尾に `<StatusBar />` を追加。左下の既存フローティング（面/辺情報・ローディング表示）と重ならないよう右下に配置している。

## 変更ファイル一覧

- `src/visualiser/editor/state.js` — ビルド時刻・所要時間の計測を追加
- `src/components/StatusBar.jsx` — 新規。ステータスバー表示コンポーネント
- `src/workbench/VisualizerPane.jsx` — `<StatusBar />` を組み込み

## 動作確認

- `pnpm lint` — エラーなし
- `pnpm build`（vite production build）— 成功
- `pnpm start`（dev サーバー）— 起動・表示確認済み

> 補足: dev サーバーで `pnpm build` を実行する際は、ワークスペース依存（`replicad` / `replicad-threejs-helper` / `replicad-evaluator`）の `dist`/`lib` を先にビルドしておく必要がある（studio 固有の変更とは無関係の初回セットアップ要件）。
