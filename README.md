# 人妻キャラ属性図鑑

25〜40歳のオリジナルの既婚女性160人を収録した、ブラウザで動くキャラクター資料集です。全員に自宅・日常着・おめかし・仕事着の4着があり、完成イラストは合計640枚です。

[公開版を開く](https://okogh-blip.github.io/-tsuma-character-atlas/)

豊かなバストと自然にくびれた細めのウエストを共通の特徴にし、身長や骨格、全身の肉付きには個人差を持たせています。生成プロンプトには `large bust, natural small waist` を入れています。

## 使い方

- 「図鑑」では、名前、属性、髪型、職業などで検索し、分類と「絞り込み」で人数を減らせます。「服装」を変えると全員の服がまとめて切り替わります。「全身」と「顔」で一覧の見せ方を選べます。
- カードを押すと詳細が開きます。服装の切り替え、前後の人物への移動、プロンプトのコピー、画像の保存ができます。端末の「戻る」操作で閉じます。
- 「シャッフル」では、固定した条件に合う絵を一巡するまで重複なく表示します。「ひとつ前に戻る」で直前の絵に戻せます。
- 条件は見本の絵から選びます。選んだ条件と固定中の条件を守り、ほかの条件が最も近い完成イラストを表示します。完成イラストのない組み合わせは作りません。
- 立ち絵を押すと大きく表示し、丸い小窓を押すと顔を拡大します。「見比べる」で4着を並べます。画像は元のWebPを再圧縮せずに保存します。
- ハートは衣装を問わず人物ごとに記録します。お気に入り、配色、一覧の設定は端末内のブラウザに保存します。
- 「リンクをコピー」で、表示中の絵と固定した条件を含むURLをコピーします。以前の形式のリンクも開けます。単体HTMLをローカルで開く場合は、同じファイルを持つ人と共有できるコードになります。画像やユーザーのデータを送信する機能はありません。

## 配置と検証

このリポジトリ（`-tsuma-character-atlas`）をGitHub Pagesで配信する場合は、配信元に `main` ブランチの `/ (root)` を指定します。パスは相対指定で、ビルドもサーバー処理も不要です。ZIP内のindex.htmlはJSONを取得するためHTTP配信が必要です。オフラインで使う場合は個別配布のtsuma-atlas.htmlをブラウザで開いてください。

参照元は [character-atlas](https://github.com/okogh-blip/character-atlas/tree/50819668d6921778f6ad40e8ffedce07e9355ee7) です。立ち絵、表情の拡大、属性の選択と固定、衣装比較の操作を参考にしました。元の図鑑とは独立しており、画像の読み込みや書き込みを共有しません。

## データと追加制作

- assets/data/characters.json にプロフィール、assets/data/outfits.json に衣装別の設定と生成プロンプト、assets/data/illustrations.json に表示可能な画像のパス、寸法、顔の中心、SHA-256を記録します。IDは T001_daily などの形式です。各コーデは頭から靴まで一緒に描いた1点です。パーツの合成処理はありません。
- assets/generation-log.json には制作対象ごとに ready、pending、failed のいずれかを記録します。追加制作は未生成・失敗のIDだけを対象にし、生成済みのIDは再生成しません。修正が必要な場合は tools/adjust.json の omit にIDと理由を追加し、確認後に対象だけ差し替えてください。
- tools/cast*.txt、tools/stories.txt、tools/mix-profiles.txt と tools/mix.py は人物設定の生成元です。追加分の設定を変更する場合は先にこれらを更新してください。tools/adjust.json は照合後の補正データです。登録済み画像はファイルのハッシュでも検証します。
- 水野紗季の日常着（T001_daily）は体型の基準となる原画を可逆圧縮したWebPです。tools/adjust.json の singleImages に登録した個別の原画は、シートを再処理する際にもハッシュを検証して保持します。
- 作業用の元シートは配布物に含めていません。手元の完成シートから再開する場合、python tools/cut.py シートのディレクトリ で白い余白に沿って分離します。基本の01〜25は各2人×3着、m01〜m25は各4人×2着、w01〜w03は順に仕事着6・6・3点を使います。画像処理にNumPy、SciPy、Pillow、ImageMagickが必要です。
- python tools/build.py で定義からJSONとログを作り、python tools/pack.py で親ディレクトリへ単体版とZIPを出力します。node tools/check.cjs ../tsuma-atlas.html で静的配信と単体版を検証できます。`node tools/check.cjs --live` で公開版と手元の画像の一致も検証できます。PlaywrightとChromiumを使用します。実行環境に合わせてCHROMEで実行ファイルを指定できます。

## デザインの参考資料

公開ページの文章と分類から着想を得ました。イラストは今回生成したオリジナルです。

- [サザエさん公式の人物紹介](https://www.sazaesan.jp/characters.html) から、身近な日課や人間関係、思わぬ特技で人柄を伝える方法を参考にしました。
- [VERY](https://veryweb.jp/fashion/)、[BAILA](https://baila.hpplus.jp/fashion)、[Web éclat](https://eclat.hpplus.jp/fashion/) の用途別の着こなし、通勤の小物、シルエットや素材合わせを参考にしました。
- [ホットペッパービューティー](https://beauty.hotpepper.jp/catalog/ladys/) の長さやスタイルの分類を、髪の長さ・まとめ方・毛先の差に反映しました。
- [ナースリー](https://www.nursery.co.jp/) のスクラブと仕事靴の組み合わせ、[無印良品](https://www.muji.com/jp/ja/idea/) の暮らしと衣類の季節提案を参考にしました。
