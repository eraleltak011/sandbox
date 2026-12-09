# エピソード制作手順

> ゲームを新規作成するのではなく、既存の札付き探偵に一話を登録する手順です。第一話の真相を読みたくない場合は、開発用の [最小サンプル](../tests/fixture-episode/episode.js) から始めてください。

## どこを編集するか

| やること | ファイル |
|---|---|
| 第一話の冒頭・札説明・福引券選択 | `episodes/01-prize/opening.js`、`interview-story.js`、`investigation.js` |
| 事件、証拠、登場人物、場所を変える | 各話の `case-story.js`、`characters.js`、`investigation.js` |
| 聞き込みの解放と勝利時の結果 | 各話の `investigation.js` |
| バトルの目標・反応・難易度 | 各話の `battles.js` と `battle-dialogue.js`（第一話の事前・事後会話は `interview-story.js`） |
| 推理・エンディング | 各話の `deduction.js` と `ending.js`。進行にかかわる分岐は `investigation.js` |
| 立ち絵、小物、操作ガイド、ボタン文言 | 各話の `presentation.js`、`props.js`、`guides.js`、画像は `assets/` |
| 捜査手帳、文字送り、保存、ライフなど全話共通の変更 | `core/` |
| 心理や札の共通ルール | `psychology-battle/` |
| 第三話以降の追加 | `episodes/03-任意の名前/`、入口のHTML、素材、テスト |

### 1. エピソードとセーブを用意

`episodes/<番号>-<名前>/episode.js` に `id`、`title`、一意の `saveKey`、`chapterVersion`、`assetsBase` を指定します。同一ドメインの `localStorage` は他話・練習場でも共有されるので、**エピソードごとに別のキー**を使います。第一話のキーは変えません。文字送り設定は既定で同じキーに `:instant-text` を足したものです。

`story` に `people`、`locations`、`scenes`、`files`、`questions`（推理）を登録します。人物や場所に新しいIDを振っても、`core/` は変更不要です。話す人は共有の志摩・ニイナを使うか、新規人物を登録します。場所の `actor` は主な人物、聞き込みの `location` は必要なら個別に指定できます。

`rules.initial` に開始場所と冒頭シーン、`rules.investigationLives` にその事件のライフ数を設定します。日常パートがあれば `opening:true` で開始し、事件開始のシーン出口で解除します。特殊な入口・出口・分岐は、各話の短いJSフックに置きます。第一話の福引場面は景品を台詞にも含むので、別の景品にする際は `opening.js` 内の福引描写と事件側の証拠を一緒に確認してください。

### 2. 台詞、調査、証拠

シーンはIDをキーとするビート配列です。各ビートは `{who, text}` が基本。必要に応じ `pose`、`prop`、`backdrop`、`marks` といった指定を足します。公開済みセーブは台詞インデックスを持ちます。台詞の挿入・削除・並べ替えや、読み返してほしい変更をしたら `rules.scriptRevision` を上げ、`rules.sameLines(raw, scene)` で旧版と読み位置が互換の場面だけ `true` を返します。変更した場面・互換性が不明な場面は先頭から再開します。証拠・フラグ・進行や会話ログは維持されます。台本の更新だけなら `saveKey` と `chapterVersion` は変更しません。

`rules.topics[場所ID]` に `'inspect:机': [表示名, シーンID, 証拠ID]` や `'talk:雑談': [表示名, シーンID]` のように追加します。シーン終了時の証拠取得は `rules.grants[シーンID]` に登録します。第三要素は既読表示用で、取得処理とは別です。同じ物をもう一度見ても重複取得しません。普通の雑談は証拠を持たせなくて構いません。移動時のシーンは `travelScene`、移動の制約は `canTravel` か `travelOptions` で指定します。`intelDestinations` は通知に出してよい解放先だけを返します。

### 3. 質問、勝利、バトルの調整

```js
{
  id: 'ep02-ask-signature',
  actor: 'ep02-curator',
  location: 'ep02-archive',
  label: '署名について尋ねる',
  scenario: 'ep02-battle-signature',
  entryScene: 'ep02-signature-lead-in',
  battleType: 'psychology-b',
  unlock: { evidence: ['rough-paper'], questions: ['ep02-ask-catalog'] },
  required: true,
  allowRetry: true,
  onSuccess: { grantEvidence: ['signed-slip'], setFlags: ['verified'], nextScene: 'ep02-signature-exit' }
}
```

- これは `rules.interviews` の項目です。札を使わない聞き込みは `scenario` の代わりに `scene` を指定します。前提となる証拠が「いずれか一つ」の場合は `any`、例外条件は `unlock.when` を使えます。
- 任意の練習を用意する場合は、定義を `rules.tutorial` に一つだけ置きます。本編と画面はこの定義を共通で参照します。
- `scenario` はバトル登録のIDです。人物IDと別に管理するので、同じ人物の二戦を別の難易度・別の反応にできます。複数話を同じ練習場に登録する場合、バトルIDと新規人物IDは話番号などで名前空間を分けます。
- `rules.knownFlags` に保存するカスタムフラグを含めます。完了・失敗・撤退は共通の結果。証拠や本音を失敗時に渡す専用シナリオは不要です。
- `psychData.defineInterview` に初手順・三つの心理状態×六札の遷移・閾値などを渡し、`psychData.registerEpisode` で `characters`、`scenarios`、`dialogue`、`lab` を登録します。実例は [仮の第二話のバトル定義](../tests/fixture-episode/battles.js)。練習場で選ぶ相手は `lab.entries`、連戦順は `lab.series.ids` です。練習場の編集・JSON入出力はその試遊の設定だけに反映されます。採用する値は話の `battles.js` に戻してください。
- 将来別のバトルを使う場合は、その実装を登録し `episode.battleAdapters` にアダプターを置きます。質問の `battleType` で選択できます。既定は `defaultBattleType` または単独の `battleAdapter`。アダプターは `mount`（開始・再開、通知、`destroy`）、スナップショット・結果の検証、再試行番号、終端結果を扱います。章は信頼点・札・心理の仕様を読みません。具体的な境界は [B案のアダプター](../psychology-battle/chapter-adapter.js) を参照してください。

### 4. 推理、結末、素材、入口

`story.questions` に `{prompt, choices:[{id,label}], answer, evidence:[id,id]}` を登録します。問題数は任意ですが、問題ごとに答え1つ・証拠2つの形式は共通です。推理解放は、既定では全証拠と必須指定した聞き込み。特別な場合は `rules.deduction.requiresEvidence` と `canStart` を指定します。全問通過後は `rules.deduction.win` で結末へ進め、最後のシーン出口で `done:true` を指定します。

立ち絵の `portrait`、背景の `bg`、小物の `src` は `assets/` 内からの相対パス。心理切り替えのバトル表情は `psychology-battle/` からの相対パスです。既存素材を再利用できます。話固有の素材は新しいパスで登録し、既存のファイルを必要なく移動しないでください。

ブラウザ入口は [第一話のHTML](../prize/index.html) を土台に、読み込むエピソードと相対パスを置き換えます。共通のHTMLの枠・CSS・操作JSは触らず、バトル定義登録→章定義→ `mountEpisodeUI(createEpisodeChapter(episode))` の順。開発だけの入口は `tests/` または `tools/` に置き公開一覧に入れません。新話の公開ページが決まってから入口とライブラリのリンクを登録します。

### 5. 検証

`node --test games/satsutsuki/tests/*.test.cjs` を実行。新しい話の定義を `core/validate-episode.js` に渡すと、人物・場所・シーン・証拠・バトル・選択肢・素材参照の誤りを検出できます。JSフック内の任意の分岐は静的チェックできないので、実際に通るルートをテストします。

保存時の確認：別の話のセーブを上書きしない、バトルの途中から戻れる、失敗・撤退でライフが一度だけ減る。公開後にIDや台詞順を変える必要がある場合は、互換処理と既存セーブのfixtureをセットで更新してください。
