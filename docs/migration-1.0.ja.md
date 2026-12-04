<!-- English: [migration-1.0.md](./migration-1.0.md)。片方を直したら、同じコミットでもう片方も直してください -->

# 1.0.0 への移行

*[English](./migration-1.0.md)*

すでに hora-core 0.x で動いているプロジェクトは、7つの手順で 1.0.0 に移れます。**`specs/` は何も変わらず、`.hora/` が過去の実行について持つ記録も変わりません。** 各手順は、何をするかと、飛ばしたときに何が止まるかを述べます。最後の節で、2つのコマンドで結果を確かめます。

---

## 1.0.0 で変わること

Hora Kit は、プロジェクトにインストールされたパッケージからスタックを読むようになりました。**`hora-core resolve` は、人が呼ぶすべての hora skill の冒頭で走り、`.hora/stack/resolved.json` を書きます。** どの skill も、スタックはこのファイルから読みます。確認に失敗すると `resolve` は理由を示して止まり、前のファイルをそのまま残します。そのため、設定の不備は作業が始まる前に表に出ます。

hora-core は `/hora-setup` も自分で配布するようになりました。

---

## 手順

### 1. プロジェクト自前の `/hora-setup` を削除する

**何かを削除する前に、`kit/skills/hora-setup/` と `.claude/skills/hora-setup/` の中で加えた変更を、その両方の外にある自分のコピーへ写してください。この手順が前者を削除し、手順3の回か、それ以降の `hora-core uninstall` が後者を削除するからです。**そのうえで、インストールの手順より前に、hora リポジトリの `kit/skills/hora-setup/` を削除します。**プロジェクトのコピーは配布された skill の場所を取るので、コピーがあるあいだ、配布された `/hora-setup` は走りません。** `resolve` はこれで止まらず、パスを示す警告を出します。

`hora-core install` は、キットをコピーする前に、自分が配布する skill と同じ名前のものをすべて取り除きます。そのため、残っていた `.claude/skills/hora-setup` は手順3の回で配布された skill に置き換わります。`hora-core uninstall` も同じものを取り除き、何もコピーし直さないので、hora-core が入れたものだけでなく、プロジェクトが書いた `.claude/skills/hora-setup` も削除します。`kit/skills/hora-setup/` が無く、`.claude/skills/hora-setup/` を書き換えたこともないプロジェクトは、ここでは何もしません。

### 2. add-on と origin パッケージを上げる

`horaKit` の範囲が 1.0.0 未満で終わる add-on（`>=0.10.0 <1.0.0` など）は、1.0.0 を受け入れるリリースに上げなければなりません。インストールの手順より前に、`@openreachtech/hora` を上げるのと同じ編集で、`package.json` のその版を上げてください。**add-on のインストーラーはプロジェクトの `postinstall` の中で走り、その範囲をインストール済みの hora-core と照らし、範囲の外なら何もインストールしません。**

`kit/hora-package.json` を持つ skills パッケージは、代わりに `resolve` が確認し、`requires hora-core <range>, and this is 1.0.0` で止まります。その範囲は `>=1.0.0 <2.0.0` のような比較子として読まれ、キャレット範囲は読めない範囲になります。

同じ編集で、各 origin パッケージを、`kit/hora-package.json` で自分の origin を宣言するリリースに上げます。`@openreachtech/hora-skills-ort-renchan` は `0.7.0` 以降、`@openreachtech/hora-skills-ort-furo` は `0.10.0` 以降です。**それより古いリリースは origin を宣言しないので、origin は `docs/stack/README.md` の行からしか作られず、template も既定のプロトコルも持ちません。** すると `/hora-setup` はその行を既存のリポジトリを採り入れる行として扱います。その origin が backend で `hora.stack.json` が無いと、スタックに既定のプロトコルが無く、`/hora-spec-backend` はそこで止まります。

### 3. パッケージを上げて、インストーラーをもう一度走らせる

手順2で上げた版と並べて、`package.json` の `@openreachtech/hora` を `1.0.0` にし、引数なしで `npm install` を走らせます。これでプロジェクトの `postinstall` が再実行されます。各インストーラーは最後に走ったときの版を記録していて、版が違うパッケージがあると `resolve` は止まり、走らせ直すインストーラーの名前をメッセージに示します。

`npm install @openreachtech/hora@1.0.0` のようにコマンドラインでパッケージを名指しすると、`postinstall` は再実行されません。そのあとで、origin パッケージのものも含めてすべてのインストーラーを走らせるコマンドを実行してください。boilerplate から作ったプロジェクトなら `npm run hora:init`、そうでなければプロジェクト自身の `postinstall` が走らせるものです。

### 4. `.hora/stack/` を無視する

`.gitignore` に次の行を足します。

```gitignore
.hora/stack/
```

`resolved.json` は毎回作り直され、すぐ隣の一時ファイルを経由して書かれます。だから無視するのはディレクトリです。**hora-core が `.gitignore` を書き換えることはありません。**

自前の初期化スクリプトを持つプロジェクトは、その末尾を `hora-core resolve` にしてもかまいません。確認の失敗が、最初の skill ではなくインストール時に出るようになります。どの skill も `resolve` を走らせるので、これは任意です。入れてよいのは、インストールされた hora-core にそのコマンドがある場合だけです。`hora-core help` が、そのバージョンのコマンドを並べます。

### 5. `hora.stack.json` を残すか、やめるか

このファイルは任意になりました。**無ければ、インストールされたすべての origin が選ばれたものとして数えられ、layout は `multi-repo`、既定のプロトコルは backend origin のものになります。** 各 origin は、origin パッケージが宣言する自分の既定のプロトコルを持ち、スタックとしては backend のものを採ります。

ファイルが要る場合が3つあります。backend の origin を2つ以上インストールしているプロジェクトは残さなければなりません。`resolve` が `More than one backend origin is installed` で止まり、使う1つを指定するよう求めるからです。インストールした origin より少ない数を選ぶプロジェクトも、残してください。backend の既定のプロトコルを、すべての frontend が使うわけではないプロジェクトも同じです。ファイルが無いと `resolve` は `<protocol> is not consumed by <origin>, a frontend` で止まり、ファイルがあれば、全員が使う `defaultProtocol` を指定できます。

残すファイルは、6つのキー（`schemaVersion`、`topology`、`backend`、`frontends`、`defaultProtocol`、`layout`）をすべて持たなければなりません。`resolve` は、キーが足りないとき、インストールされていない origin の名前があるとき、backend が提供しない、または frontend が使わない `defaultProtocol` があるときに止まります。プロトコルを確かめるのはパッケージが宣言した origin だけなので、`docs/stack/` の行でしか名前の挙がらない origin は、これで止まることがありません。各項目は [`stack-formats.ja.md`](./stack-formats.ja.md) にあります。

### 6. `docs/stack/` はプロジェクト自身の上書きとして残す

`docs/stack/` はプロジェクト自身の文書のままです。これまでそこに書いていたハンドブックは、origin パッケージが運ぶようになりました。それでも、その中の2つはパッケージより優先されます。**`docs/stack/` 配下のページは、同じパスにあるパッケージのページをファイル単位で置き換え**、その `README.md` の行の `Role` と `Boilerplate` のセルは、宣言された role と template リポジトリを置き換えます。

どのパッケージも宣言していない origin の行も、origin として成立します。そのため `docs/stack/` だけを残すプロジェクトも、開始時の確認を通ります。**ただし、そのような行は template も既定のプロトコルも持ちません。** `/hora-setup` はその行に既存のリポジトリを採り入れるので、spec のリポジトリ構成はその行に `Directory` を与えなければなりません。その行が backend のもので `hora.stack.json` が無いと、スタックに既定のプロトコルも無く、`/hora-spec-backend` はそこで止まります。`Directory` で片づくのは `/hora-setup` だけで、手順2のとおり origin パッケージを上げれば両方が片づきます。パッケージの文面を使いたいなら、パッケージと同じ内容のページは削除し、プロジェクトが異なる点を述べたページだけを残してください。

### 7. 手で並べているなら、プロトコルパックをインストールする

`hora:init` スクリプトにインストーラーを1つずつ並べているプロジェクトは、`@openreachtech/hora-skills-protocols` がインストールされた時点で、`hora-skills-protocols install` を足し、`npm run hora:init` をもう一度走らせてください。origin パッケージはこのパックを peer として挙げているので、スクリプトが触れていなくても、npm は `node_modules` の最上位にこれを入れます。

**この行が効くのは、パックが skill を持つようになってからです。** `resolve` がパッケージのインストーラーを確かめるのは、そのパッケージに置く skill があるときだけです。パックの `1.0.0` リリースは skill を持たないので、今は行が無くても `resolve` は止まりません。skill を持つリリースのパックでは、`resolve` は `@openreachtech/hora-skills-protocols is installed but not equipped` で止まり、メッセージが足すべきインストーラーを示します。`node_modules/@openreachtech/hora-skills-*` を回すループなど、パッケージを名前で見つけるスクリプトは、変えなくて済みます。

---

## 結果を確かめる

手順4か手順7で初期化スクリプトを変えたなら、先にそれを走らせます。そのあと hora リポジトリのルートで、次を走らせます。

```sh
npx --no hora-core resolve
```

終了コードは 0 で、`Wrote .hora/stack/resolved.json` と表示されます。2回目は `.hora/stack/resolved.json is up to date` です。それ以外の終了では理由が表示され、前のファイルはそのまま残ります。

**終了コードが 0 なだけでは足りません。`resolve` は origin が1つも見つからなくても成功し、空の `origins` を書くからです。** origin は、origin を宣言するインストール済みのパッケージと、`docs/stack/README.md` の各行から作られるので、一覧が空になるのはそのどちらも無いときだけです。パッケージを手順2のとおりに上げていなくても、行があればその origin は一覧に残ります。そのため、一覧に名前があっても、パッケージが新しいことの証明にはなりません。見つかった origin を、次のコマンドで並べてください。

```sh
node -p "require('./.hora/stack/resolved.json').origins.map(it => it.name).join('\n')"
```

プロジェクトが土台にする origin（backend と各 frontend）が、すべてこの一覧に載っていなければなりません。`/hora` も、何かを決める前に、この一覧と `/hora-setup` を確かめます。一覧が空なら止まり、`.claude/skills/hora-setup/` が無くても止まります。これは手順3の回が置くものです。

---

## 次に読むもの

| 知りたいこと | 行き先 |
|---|---|
| `hora.stack.json` と `kit/hora-package.json` の中身 | [`stack-formats.ja.md`](./stack-formats.ja.md) |
| add-on が、自分の対象とする Hora Kit をどう宣言するか | [`addons.ja.md`](./addons.ja.md) |
| `/hora-setup` が何をするか | [`commands.ja.md`](./commands.ja.md) |
