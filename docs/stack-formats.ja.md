<!-- English: [stack-formats.md](./stack-formats.md)。片方を直したら、同じコミットでもう片方も直してください -->

# 技術スタックの書式

*[English](./stack-formats.md)*

プロジェクトがどの技術を使うかを、2つのファイルで Kit に伝えます。**スキルのパッケージは自分が何者かを `kit/hora-package.json` に宣言し、プロジェクトは何を入れるかを `hora.stack.json` に書きます。** `hora-core resolve` が両方を読み、結果を `.hora/stack/` に書きます。JSON Schema は [`schemas/`](./schemas/) にあります。通る例は [`schemas/examples/`](./schemas/examples/) に、断られなければならない例は [`schemas/invalid/`](./schemas/invalid/) に置いています。

**どちらのファイルも `"schemaVersion": 1` を持ちます。** 版1を読む側が取り違える変更をするときに、この値を上げます。ファイルを書く道具は、この値でどの版を持っているかを確かめられます。

---

## `kit/hora-package.json`

パッケージの build が、このファイルを [`hora-package.schema.json`](./schemas/hora-package.schema.json) で確かめ、`dist/` に写します。**このファイルを持たないパッケージは、どの行でも使えます。** support・review のパッケージや add-on が、変更なしで動き続けるのはこのためです。

| 項目 | 種類 | 意味 |
|---|---|---|
| `kind` | すべて | `origin`・`protocol`・`language`・`principles` のどれか |
| `horaKit` | すべて。`origin` では必須 | 合う hora-core の版の範囲。`>=1.0.0 <2.0.0` のように書く |
| `name` | `origin` | spec の行と `hora.stack.json` が使う origin の名前。例：`django` |
| `displayName` | `origin` | 人に見せる名前。例：`React (Next.js)` |
| `role` | `origin` | `backend`・`frontend`・`fullstack` のどれか。`fullstack` の origin は、それ用のトポロジーを足すまで `hora.stack.json` に書けない |
| `language` | `origin`・`language` | その origin が書かれている言語。例：`js-ts`・`python` |
| `serves`・`consumes` | `origin` | その origin が受けるプロトコルと、呼ぶプロトコルの ID |
| `defaultProtocol` | `origin` | `hora.stack.json` が無いプロジェクトに使うプロトコル。バックエンドと fullstack なら `serves` の、フロントエンドなら `consumes` の中から選ぶ。書かなければ、その一覧の最初のもの |
| `template` | `origin` | 実装のテンプレートの `{ repository, tags }`。既存のリポジトリを採り入れるだけの origin は `null` |
| `requires` | `origin` | その origin が要るデータストア（`datastores`）と、ジョブの動かし方（`jobs`） |
| `protocols` | `protocol` | このパックが知っているすべてのプロトコル。スキルがまだ無いものも含む |
| `skillProtocols` | `protocol` | スキルごとの、どのプロトコルのものか |
| `skillLanguages` | `principles` | スキルごとの、書かれている言語。言語に依らないものは `any` |

**`skillProtocols`・`skillLanguages` に無いスキルを、build は断ります。** 印が抜けると、JavaScript のスキルが Python の行に黙って入るためです。

スキーマが確かめるのは、`horaKit` と `template.tags` が空でない文字列であることだけです。`hora-core resolve` がこれを版の範囲として読み、読めなければ止まります。

### ハンドブックのページ

origin のパッケージは、hora のスキルがその行のために読むページを `kit/stack/` に持ち、build が `dist/stack/` に写します。パスはプロジェクトの `docs/stack/` と同じなので、同じパスのファイルをプロジェクトが置けば、パッケージのページの代わりになります。

| パス | 中身 |
|---|---|
| `origins/<origin>.md` | テンプレートをどこから取るか、何を埋め、何を置くか、取ったあと何を読むか、環境に何が要るか（jest の `--worker-memory` の値を含む） |
| `middleware.md` | その origin の既定のミドルウェアと版、外してはいけないもの |
| `artifacts.md` | API の操作の種類ごとに、実装の層ごとに何ができるか |

### peer

origin のパッケージは、要る言語とプロトコルのパックを `peerDependencies` に書きます。npm は peer を `node_modules` の一番上に入れるので、装備のスクリプトが拾えます。

- **peer が指すパッケージは、それを書くパッケージより先に公開します。** 公開されていない peer があると、`npm install` が止まります。
- **peer の版の範囲は広く書きます。** `>=0.2.0 <1.0.0` のように、1.0.0 から出すパックなら `>=1.0.0 <2.0.0` のようにします。0.x のパックを `^` で書くと、パックの minor を上げるたびにすべての origin も出し直すことになります。範囲が重ならない組では、`npm install` が `ERESOLVE` で止まります。
- **peer を省略可にしないでください。`dependencies` にも書かないでください。** 省略可の peer は npm が入れません。`dependencies` に書くと入れ子になり、装備のスクリプトが見つけません。build はどちらも断ります。同じ理由で、`dependencies` にある `@openreachtech/hora-skills-*` のパッケージも断ります。

---

## `hora.stack.json`

プロジェクトは、このファイルを hora リポジトリの一番上に置きます。**このファイルが決めるのは、何を入れるかだけです。** 行ごとの origin と、サーバーごとのプロトコルは spec が決めます。`resolve` は、名前を挙げた各 origin の role を、行の `Role` セルか宣言が与えるとおりに確かめ、`defaultProtocol` を、パッケージが宣言する提供と利用に照らします（下記）。このファイルは人か、プロジェクトを作る道具が書きます。hora のスキルは書き換えません。

| 項目 | 意味 |
|---|---|
| `topology` | `spa`：バックエンドの origin が1つあり、1つ以上のフロントエンドの origin に応える |
| `backend` | バックエンドの origin の名前 |
| `frontends` | フロントエンドの origin の名前。1つ以上 |
| `defaultProtocol` | spec がプロトコルを書かなかったサーバーに使うプロトコル |
| `layout` | 実装のリポジトリの置き方（下の表） |

**`defaultProtocol` は、バックエンドの `serves` と、すべてのフロントエンドの `consumes` の両方に入っていなければなりません。** スキーマは宣言を見られないので、`resolve` が確かめ、合わなければ理由を出して止まります。`hora.stack.json` が無いプロジェクトは、入っている origin をすべて使い、`multi-repo` とし、バックエンドの origin の `defaultProtocol` を使います。バックエンドの origin が入っていなければ、ただ1つの `fullstack` の origin がバックエンドを務め、その `defaultProtocol` を使います。

### `layout` の値

| 値 | 形 | hora-core の対応 |
|---|---|---|
| `multi-repo` | 行ごとに実装のリポジトリが1つ | 対応している。既定 |
| `shared-repo` | 2つの行が実装のリポジトリを1つ共有する。例：フロントエンドがバックエンドのリポジトリの `web/` にある | まだ |
| `monorepo` | 実装を hora リポジトリに置く | まだ |

後の2つも今から書式に入れておきます。今書いたファイルが、hora-core が対応したあとも通るようにするためです。

---

## `.hora/stack/resolved.json`

このファイルは `hora-core resolve` だけが書きます。Git では管理しません。hora のスキルはスタックをここから読み、`docs/stack/README.md` と宣言を読むのは `resolve` だけです。書式は [`hora-stack-resolved.schema.json`](./schemas/hora-stack-resolved.schema.json) にあります。

| 項目 | 意味 |
|---|---|
| `horaCore` | このファイルを書いた hora-core の版 |
| `stack` | 読んだ `hora.stack.json`。ファイルが無いときは `source` が `installed-origins` で、入っている origin をすべて使い、`multi-repo` とし、バックエンドの origin の `defaultProtocol` を使う |
| `packages` | 入っている `@openreachtech` のパッケージと、その版と、宣言の `kind`（宣言が無ければ `null`）。機能ファイルの `scope:` は、ここから版を一度だけ写す |
| `origins` | すべての origin。宣言の項目、その origin を書いた `docs/stack/README.md` の行、ハンドブックの各ページの場所 |
| `skills.anyRow` | どの行でも照合してよいスキル：言語に依らない principles のスキル、宣言の無いパッケージ、プロジェクトが自分で書いたスキル |
| `skills.byOrigin` | origin ごとに、そのパッケージのスキル、その origin の `language` を宣言する `language` パッケージのすべてのスキル、印のプロトコルがその origin の `serves`・`consumes` に入るプロトコルのスキル、その origin の言語の印が付いた principles のスキル |

**同じ origin では、`docs/stack/README.md` の行が宣言に勝ちます**（セルごと）。宣言の無い行も origin になるので、`docs/stack/` しか持たないプロジェクトも開始の確認を通ります。**`docs/stack/` のページは、同じパスのパッケージのページに勝ちます**（ファイルごと）。今あるプロジェクトは `docs/stack/` をそのまま上書きとして使い、新しいプロジェクトはパッケージのページだけで動きます。

`resolve` は、人が呼ぶすべての hora のスキルの最初に走ります。一時ファイルに書いてから名前を替えるので、同時に動くセッションが書きかけを読むことはありません。中身が変わらなければファイルに触りません。その間に別の実行がファイルを変えていたら、その結果を残して止まります。もう一度走らせれば、今入っているものからスタックを決め直します。確かめに通らなければ、理由を出して止まり、前のファイルをそのまま残します。

親ディレクトリの `node_modules/@openreachtech` が `EACCES` を返すときは、Node の解決と同じくそこを飛ばし、`resolve` はそのディレクトリを示す警告を出します。そこにしか入っていないパッケージは、ファイルに載りません。**scope を読むときのそれ以外のエラーでは、`resolve` は止まります。** プロジェクト自身の `node_modules/@openreachtech` が読めないときも止まります。

---

## プロトコルの ID

ID は、名前と大きい版の番号でできています。プロトコルのパックは `@openreachtech/hora-skills-protocols` です。

| ID | 対象 |
|---|---|
| `graphql@1` | GraphQL の API |
| `rest@1` | REST の API。受ける側と、外部のサービスを呼ぶ側の両方 |
| `action-call@1` | action の名前と引数を受ける、1つの `POST` の入口 |
| `json-rpc@1` | JSON-RPC 2.0。名前だけ取ってある |
