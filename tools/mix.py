from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
FIGURE_PROMPT='moderate waist, large breasts, gently curved waistline, realistic torso width and balanced hips, natural adult proportions, fully clothed'
FIGURE_LABEL='自然なくびれのある標準的なウエストと豊かなバスト'
def cast():
 return [line.split('|') for name in ('cast','cast2') for line in (root/f'tools/{name}.txt').read_text().splitlines()]
def people():
 base=cast()
 profiles={uid:(int(age),hair) for uid,age,hair in (line.split('|') for line in (root/'tools/mix-profiles.txt').read_text().splitlines())}
 assert len(base)==50 and len(profiles)==100
 names='茜 渚 千里 奈々 杏子 洋子 瑞希 亜紀 夕子 桜 澄香 理沙 真由 ゆかり かえで 沙織 澄江 鈴 ひかり 明日香 春香 喜美子 麻衣 絵里 小春 夕美 樹里 涼 さつき 悠里 葵 美里 里香 結月 巴 里奈 朋子 志保 静香 和佳 葉月 詩織 ひとみ 真澄 美帆 晶子 美香 友香 弥生 空'.split()
 families='高橋 中村 原田 長谷川 西尾 野口 柳 宮川 佐伯 宇佐美 小野 川口 安達 浅野 日野 小谷 大野 後藤 木村 今井'.split()
 for i in range(100):
  a=(i*5)%14
  b=27+(i*7)%15
  d=(i*13+5)%50
  p=base[d].copy()
  p[0]=base[a][0]+' × '+base[b][0]
  p[1]=families[i%20]+' '+names[(i*19+i//50*7)%50]
  age,p[6]=profiles[f'T{i+51:03}']
  p[2]=str(age)
  p[3]=str(int(p[3])+i%5-2)
  p[5]=['ショート','ハーフアップ','ストレートロング','ローポニー','お団子','ゆるウェーブ','外ハネ','ボブ','サイド編み','ポニーテール','カールボブ'][(i*3)%11]
  p[7]=['茶','黒','ヘーゼル','琥珀','グレー'][i%5]
  p[8]=base[a][8];p[9]=base[b][9]
  p[10]=p[12]=''
  p[11]=base[(i*17+3+i//50)%50][11] if i<50 else base[(i*11+2)%50][12]
  yield p
work=['ネイビーの通勤スーツ,通勤バッグ','青のスクラブと白スニーカー,カルテ','ベージュのジャケットと黒パンツ,教科書','黒のサロンエプロンと白シャツ,シザーベルト','赤いエプロンとストライプシャツ,泡立て器','焦げ茶のカフェエプロンとシャツ,カップ','カーキの作業エプロンとデニム,花束','白いコックコートと茶のエプロン,バゲット','藤色の着物に白い割烹着','ボルドーのパンツスーツ,書類','紺のパーカとジョガー,タブレット','スポーツトップとレギンス,ボトル','グレーのベストと長いスカート,本','白衣に青のスクラブ,聴診器','緑の作業着と長靴,野菜かご']
def uniform(p):
 return work[[r[9] for r in cast()[27:42]].index(p[9])]
def description(p):
 return '、'.join([p[2]+'歳の成人女性',*p[4:7],p[7]+'の瞳',p[8],p[9],FIGURE_PROMPT])
if __name__=='__main__':
 ps=list(people());jobs={}
 for i in range(0,100,4):
  lines=[]
  for k,p in enumerate(ps[i:i+4]):
   lines.append(['Top left pair','Top right pair','Bottom left pair','Bottom right pair'][k]+': '+description(p)+'. Left '+p[11]+' / right '+uniform(p))
  jobs['m%02d'%(i//4+1)]='\n'.join(lines)
 (root.parent/'scratch').mkdir(exist_ok=True)
 Path('../scratch/mixjobs.json').write_text(json.dumps(jobs,ensure_ascii=False))
 print(len(set(p[0] for p in ps)), len(set(p[1] for p in ps)))
