from mix import *
import re,hashlib
from collections import Counter
D=root/'assets'
tmp=root.parent/'scratch'
cuts={}
for source in [D/'data/illustrations.json',tmp/'cuts.json']:
 if source.exists():cuts.update({row['id']:row for row in json.loads(source.read_text())})
if not cuts:raise RuntimeError("No illustration manifest found")
stories=[s.split('|') for s in (root/'tools/stories.txt').read_text().splitlines()]
assert len(stories)==100

cast1=cast()
people1=cast1+list(people())
characters=[];outfits=[];pics=[];log=[];seen=set()
palette=['#a75f70','#bc7453','#698574','#405778','#a36c36','#843542','#836998','#b08432','#98624d','#48566e','#60527f','#758594']
scenes=dict(home='自宅',daily='日常の外出',dress='おしゃれな外出',work='仕事')
personas=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,0,2,9,13,3,1,7,9,0,3,2,11,4,9,4,9,8,13,11,7,13,0,5,6,5,6,9,7,1,11,4,7,11,5,2,0]
gestures=['髪を耳にかける','肩を寄せて首をかしげる','両手を前で重ねる','あごを引いて目線を上げる','袖口を軽くまくる','腰に片手を当てる','指先をそっと重ねる','顔を上げて手を振る','片目をつぶる','考え込むとあごに指を添える','ゆっくり振り返る','肩の力を抜いてほほえむ','手元を何度も確かめる','笑うと目尻が下がる']
tone=['上品な敬語','甘く柔らかな語尾','間を置いて話す','簡潔で端正','温かく世話好き','歯切れのよい言葉','ためらいがちな小声','明るい早口','冗談交じり','丁寧で正確','声を落として話す','穏やかな低音','こまめに確認する','弾むような語り口']
group=['性格・内面','ファッション・外見','職業・生活環境','家庭環境・人物背景','複合属性']
style=f'Contemporary 2020s Japanese anime and manga character illustration. Original adult married Japanese woman, {FIGURE_PROMPT}. Age-appropriate mature facial features, finely detailed expressive eyes, natural proportions and anatomy, distinct silhouette, refined clean lineart, dynamic line weight, individual strands of hair, soft cel shading, subtle gradients, fabric texture, natural folds, upper left lighting. Personality-driven full body standing pose from head to shoes, pure white background, no lettering. '
corrections=json.loads((root/'tools/adjust.json').read_text()) if (root/'tools/adjust.json').exists() else {}
for n,p in enumerate(people1,1):
 attr,name,age,ht,body,hair,color,eyes,expression,job,home,daily,dress,bio,quote,secret=p
 age=int(age);uid=f'T{n:03}'; mix=n>50
 cat=group[sum(n>k for k in [14,26,42,50])]
 persona=personas[n-1] if not mix else next(i for i,x in enumerate(cast1) if x[0]==attr.split(' × ')[0])
 assert 25<=age<=40, (uid,age)
 years={43:1,44:15,45:6}.get(n,1+(n*13+age)%(age-22))
 assert 1<=years<=age-20, (uid,years)
 face={'ふくよか':'丸顔','長身':'面長','骨太':'柔らかな輪郭','華奢':'卵型','小柄':'丸顔','スポーツ体型':'シャープ','健康的':'卵型','標準':'柔らかな輪郭'}[body]
 face={4:'シャープ',10:'面長',19:'シャープ'}.get(n,face)
 glasses=n in [10,14,22,30,38,40]
 eyeShape=['優しい目元','丸い目','タレ目','切れ長','優しい目元','つり目','奥二重','丸い目','猫目','切れ長','切れ長','落ち着いた目元','タレ目','笑い目'][persona]
 bangs='流し前髪' if hair not in ['ボブ','ショート','ストレートロング'] else ('センター分け' if hair=='ストレートロング' else '軽い前髪')
 brow='直線眉' if persona in [3,5,9,10] else '緩やかなアーチ眉'
 accessories='眼鏡' if glasses else '結婚指輪'
 ring='左手薬指に細い結婚指輪'
 makeup='ローズ系リップ' if age>=40 else 'ナチュラルメイク'
 if mix:
  bio,quote=stories[n-51]
  secret=cast1[(n*17+n//50)%50][15]
 background=bio.split('。')[0]+'。'
 jobs={'home':home,'daily':daily,'dress':dress}
 if n>100:jobs['dress']=jobs.pop('daily')
 if mix or 28<=n<=42:jobs['work']=uniform(p)
 c=dict(id=uid,name=name,attribute=attr,category=cat,age=age,height=int(ht),body=body,figure=FIGURE_LABEL,personality=cast1[persona][0],occupation=job,marriageYears=years,background=background,bio=bio,appearance=color+'の'+hair+'と'+eyeShape,face=face,eyeShape=eyeShape,eyeColor=eyes,eyebrows=brow,hair=hair,hairColor=color,bangs=bangs,makeup=makeup,expression=expression,accessory=accessories,weddingRing=ring,gesture=gestures[persona],speech=tone[persona],quote=quote,secret=secret,compatible=[cast1[(persona+4)%14][0],cast1[(n*5)%12+14][0]],themeColor=palette[(n-1)%len(palette)])
 c.update(corrections.get(uid,{}))
 c['appearance']=c['hairColor']+'の'+c['hair']+'と'+c['eyeShape']+'。'+c['figure']+'。'
 c['design']=c['face']+'に'+c['eyeShape']+'。'+c['hair']+'のシルエットと'+c['expression']+'で「'+c['personality']+'」を表現。'
 frame='肩幅が狭めの華奢な骨格' if c['body']=='華奢' else c['body']
 c['prompt']=style+f"{age}歳、{ht}cm、{frame}、{job}。性格は「{c['personality']}」。{c['face']}、{c['eyeShape']}、{c['eyeColor']}の瞳、{brow}、{c['hairColor']}の{c['hair']}、{c['bangs']}、{makeup}、{c['expression']}、{ring}。"
 c['outfits']=[]
 for code,look in jobs.items():
  if not look:continue
  oid=uid+'_'+code
  cut=cuts.get(oid)
  cloth,_,prop=look.partition(',')
  bag=bool(re.search('かご|鞄|バッグ|ショルダー|トート|リュック|クラッチ|ケース|手提げ',prop))
  shoes={'home':'ルームシューズ','daily':'外履き','dress':'パンプス','work':'仕事靴'}[code]
  if '浴衣' in cloth or '訪問着' in cloth or '着物' in cloth:shoes='和装の履物'
  if re.search('ジーンズ|デニム|レギンス|パーカ|スクラブ|ジャージ',cloth):shoes='スニーカー'
  if '長靴' in cloth:shoes='長靴'
  if 'スーツ' in cloth:shoes='パンプス'
  if 'ドレス' in cloth:kind='ドレス'
  else:kind=next((x for x in ['エプロン','スーツ','ワンピース','デニム','着物','ジャケット','スカート','ニット','コート','パーカ','作務衣','ブラウス','シャツ','パンツ'] if x in cloth),cloth)
  o=dict(id=oid,characterId=uid,code=code,scene=scenes[code],clothing=cloth,type=kind,shoes=shoes,bag=prop if bag else 'なし',item=prop if not bag and prop else 'なし',expression=c['expression'],accessory=c['accessory'])
  o.update(corrections.get(oid,{}))
  o['prompt']=c['prompt']+f"{o['scene']}。{o['clothing']}、{o['shoes']}。"+'、'.join(x for x in [o['bag'],o['item'],o['accessory']] if x!='なし')+'。'
  if o['expression']!=c['expression']:o['prompt']=o['prompt'].replace(c['expression'],o['expression'])
  o['prompt']+=' '+('持ち物は'+o['item']+'。' if o['item']!='なし' else ('バッグを持つ。' if o['bag']!='なし' else c['gesture']+'。'))+'頭から靴まで全身を画面に収める。'
  outfits.append(o); c['outfits'].append(oid)
  status='pending';reason=None
  if cut:
   dest=root/cut['src']
   if not dest.is_file():status='failed';reason='画像なし'
   elif hashlib.sha256(dest.read_bytes()).hexdigest()!=cut['sha256']:status='failed';reason='登録済みの画像とファイル内容が異なります'
   elif cut['sha256'] in seen:status='failed';reason='重複ファイル'
   elif oid in corrections.get('omit',{}):status='failed';reason=corrections['omit'][oid]
   else:
    seen.add(cut['sha256']);status='ready'
    pics.append({**cut,'characterId':uid,'outfitId':oid})
  log.append(dict(id=oid,status=status,reason=reason,source=cut['source'] if cut else None,sha256=cut['sha256'] if status=='ready' else None))
 characters.append(c)
for fn,data in {'data/characters':characters,'data/outfits':outfits,'data/illustrations':pics,'generation-log':dict(summary={state:sum(a['status']==state for a in log) for state in ['ready','pending','failed']},entries=log)}.items():
 (D/(fn+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(len(characters),len(outfits),len(pics),len(set(x['characterId'] for x in pics)))
