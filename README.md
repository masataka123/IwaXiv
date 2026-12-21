# IwaXiv

ノート・サーベイ、アプリ・開発、漫画、予想・問題・パズル、その他の資料を公開日順に並べる、日英両対応の個人アーカイブです。

## 手元で確認する

[Ruby](https://www.ruby-lang.org/ja/downloads/) 3.3.11 と Bundler を用意し、リポジトリのルートで実行します。

```sh
bundle install
bundle exec jekyll serve --livereload
```

[Jekyllのローカルプレビュー](http://localhost:4000/)を開きます。英語版は [/en/](http://localhost:4000/en/) にあります。

## 作品を追加する

[`_data/works.yml`](_data/works.yml) に1件追加します。公開日と固定番号、種類、題材を1回定義し、題名・著者・概要・本文を `ja` と `en` に記入します。岩井単独のノート・サーベイでは著者欄の `authors` を省略します。著者名を掲載する場合は日英それぞれに `authors` を記入します。`comments` を指定すると一覧と個別ページの備考欄に表示され、省略すると一覧の備考欄に概要が表示されます。本文はMarkdownです。種類と題材のキーは [`_data/taxonomy.yml`](_data/taxonomy.yml) に定義されています。

```yaml
- id: "2611.0001"
  published_on: "2026-11-19"
  type: notes
  topics: [AG, DG]
  human_verified: false
  ja:
    title: 日本語のタイトル
    summary: 一覧に表示する概要
    body: |
      ## 本文
      ここに本文を書きます。
  en:
    title: English title
    summary: A short summary for the archive.
    body: |
      ## Text
      Write the English text here.
```

固定番号の形式は `YYMM.NNNN` です。初回公開の年月に、その月の連番4桁を付けます。公開後は `id` と `published_on` を維持すると、個別ページのURLと掲載順が安定します。Jekyllが `/abs/2611.0001/` と `/en/abs/2611.0001/` を生成します。

分野は `AG`（代数幾何学）、`CV`（多変数複素解析）、`DG`（微分幾何学）、`CO`（組合せ論）、`GT`（幾何学的トポロジー）、`UM`（学部数学）、`HM`（高校数学）、`others`（その他）から指定します。`CO` と `GT` は arXiv の `math.CO` と `math.GT` に対応します。絞り込みの指定はURLに残ります。たとえば `?type=notes&topic=DG` は微分幾何学のノート・サーベイに絞り込みます。

全種類の作品で、人間による検証の状況を日英の一覧と個別ページに表示します。`human_verified` は作品の共通項目で、`true` は「✓ 検証済み」、`false` は「× 未検証」、省略時は「– 記載なし」です。

アプリや開発プロジェクトは、作品の種類に `type: development` を指定します。

ゲーム・ぬいぐるみ・神社の資料は、作品の種類に `type: other` を指定します。

## PDF・漫画画像を掲載する

`assets/works/固定番号/` にファイルを置き、`_data/works.yml` の該当する項目にパスを書きます。GitHubのブラウザ画面からファイルを追加するときは、リポジトリの **Add file → Upload files** を使います。 [GitHub Docs](https://docs.github.com/ja/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)

- **PDF** は `pdf` に指定します。一覧に `[abs, pdf]`、個別ページに `PDF` リンクが出ます。漫画をPDFで配布する場合も同じ指定です。
- **画像** は `images` に閲覧順で並べます。PNG、JPEG、WebPなどを使えます。`alt` には各画像の内容を日英で記入できます。

### 漫画の掲載

`type: comic` の作品に `images` を登録すると、個別ページの要旨の下にビューアーが自動で入ります。画像は本編の1ページ目から順に指定します。初期表示は縦読みで、画像を押すと次のページへ進みます。見開きでは右に奇数ページ、左に偶数ページを表示します。個別ページのURLは従来どおりです。

- 表紙がある場合は `cover` に指定します。表紙は単独で表示され、本編のページ数には含まれません。
- 各画像に `title.ja`、`title.en` を追加するとページ一覧に見出しが付きます。
- 画像は共通の `images` と `cover` を使えます。言語ごとに異なる場合は `ja` と `en` の中で指定します。日本語版しかない場合は英語の備考にも明記します。
- PDFは任意です。表紙の文字版を掲載する場合は `2612.0002` の `cover.label` と `cover.transcript` を参照してください。
- 従来どおり画像だけを並べる例外は作品に `viewer: false` を指定します。写真など漫画以外の画像は従来の表示です。

作品データのうち、画像の指定例を示します。

```yaml
  type: comic
  cover:
    src: /assets/works/YYMM.NNNN/cover.png
    alt: { ja: 表紙, en: Cover }
  images:
    - src: /assets/works/YYMM.NNNN/01.png
      alt: { ja: 旅先から手紙が届く。, en: A letter arrives from abroad. }
    - src: /assets/works/YYMM.NNNN/02.png
      alt: { ja: 二人が手紙を開く。, en: Two friends open the letter. }
```

次の例の `pdf` と `images` は作品項目の `type` や `topics` と同じ階層に追加します。どちらも任意です。

```yaml
  pdf: /assets/works/2611.0001/book.pdf
  images:
    - src: /assets/works/2611.0001/01.webp
      alt:
        ja: アリが紙の帯を歩きはじめる。
        en: An ant starts walking along a strip of paper.
    - src: /assets/works/2611.0001/02.webp
      alt:
        ja: アリが帯のひねりを通り過ぎる。
        en: The ant walks past the twist in the strip.
```

共通のファイルを日英両版で使えます。言語ごとに異なるPDFや画像を掲載する場合は、`ja` または `en` の中にも `pdf` や `images` を指定します。ファイルだけを掲載する作品では `body` を省略できます。

## GitHub Pagesで公開する

リポジトリの **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選びます。デフォルトブランチへのpush、またはActionsタブからの手動実行で、[`pages.yml`](.github/workflows/pages.yml) がJekyllをビルドして公開します。GitHub Pagesが返すベースパスをビルドに渡すため、リポジトリ名を含むプロジェクトサイトURLにも対応します。

一覧の構成と番号の形式は [LiuXiv](https://jihaoliu.org/liuxiv.html) を参考にしています。
