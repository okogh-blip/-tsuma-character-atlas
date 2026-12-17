# 人妻キャラ属性図鑑

25〜40歳のオリジナルの既婚女性150人を収録した、ブラウザで動くキャラクター資料集です。基本50人に自宅・日常・おめかしの3着を用意し、うち15人には仕事着を追加しました。性格と職業を掛け合わせた追加100人は、外出着と仕事着の2着です。完成イラストは合計365枚です。

[公開版を開く](https://okogh-blip.github.io/-tsuma-character-atlas/)

豊かなバストと自然にくびれた細めのウエストを共通の特徴にし、身長や骨格、全身の肉付きには個人差を持たせています。生成プロンプトには `large bust, natural small waist` を入れています。

## 使い方

- 「一枚絵をシャッフル」で全身イラストを切り替えます。鍵で残す属性を指定できます。抽選は固定の組み合わせごとに一巡するまで重複しません。候補が同一人物だけの場合は衣装違いが続きます。1枚しかない場合はそのことをお知らせします。
- 手動で変更したときは「指定なし」を除くすべての項目が一致する絵を表示します。「未固定をクリア」で必要な項目だけ残せます。候補がなくても設定を保持し、下部のプロンプトをコピーできます。
- 立ち絵を押すと全身、丸い小窓を押すと顔を拡大します。衣装の見比べは固定条件を満たす衣装が2着以上ある場合に使えます。見比べ中の画像保存は選択元の1枚が対象です。元のWebPを再圧縮せずに保存します。
- 「図鑑」では名前、属性、髪型、職業、年齢などで検索できます。ハートは衣装を問わず人物ごとに記録します。お気に入りと配色は端末内のブラウザに保存します。
- Web配信時はリンクアイコンで選択内容を含むURLをコピーします。単体HTMLをローカルで開く場合は、同じファイルを持つ人と共有できる選択コードを使えます。画像やユーザーのデータを送信する機能はありません。

## 配置と検証

このリポジトリ（`-tsuma-character-atlas`）をGitHub Pagesで配信する場合は、配信元に `gh-pages` ブランチの `/ (root)` を指定します。パスは相対指定で、ビルドもサーバー処理も不要です。ZIP内のindex.htmlはJSONを取得するためHTTP配信が必要です。オフラインで使う場合は個別配布のtsuma-atlas.htmlをブラウザで開いてください。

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
