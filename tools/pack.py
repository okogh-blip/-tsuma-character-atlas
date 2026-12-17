from pathlib import Path
import hashlib,re,base64,json,zipfile
from collections import Counter
from mix import root, FIGURE_PROMPT, FIGURE_LABEL
out=root.parent
def get(k):
 return json.loads((root/'assets/data'/f'{k}.json').read_text())
C,O,I=map(get,['characters','outfits','illustrations'])
assert len(C)==len(set(c['name'] for c in C))==len(set(c['id'] for c in C))
assert len(O)==len(set(o['id'] for o in O))
assert len(set(p['sha256'] for p in I))==len(set(p['id'] for p in I))==len(I)
assert all(25<=c['age']<=40 and c['age']-c['marriageYears']>=20 for c in C)
odd=[r['id'] for r in C+O if FIGURE_PROMPT not in r['prompt']]+[r['id'] for r in C if r['figure']!=FIGURE_LABEL]
if odd:print('共通の体型表記と異なる記録:',len(odd),'件',odd[:3])
assert {p['id'] for p in I}=={o['id'] for o in O}
assert set(c['age'] for c in C)==set(range(25,41))
for p in I:
 raw=(root/p['src']).read_bytes()
 assert raw[8:12]==b'WEBP' and p['sha256']==hashlib.sha256(raw).hexdigest()
 p['src']='data:image/webp;base64,'+base64.b64encode(raw).decode()
markup=(root/'index.html').read_text()
for file in re.findall(r'<link href="(assets/css/[^"]+)" rel="stylesheet">',markup):
 markup=markup.replace(f'<link href="{file}" rel="stylesheet">','<style>'+ (root/file.split('?')[0]).read_text()+'</style>')
payload=json.dumps([C,O,I],ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
markup=markup.replace('<script src="assets/js/', '<script>window.atlasData='+payload+';</script>\n<script src="assets/js/',1)
for file in re.findall(r'<script src="(assets/js/[^"]+)"></script>',markup):
 markup=markup.replace(f'<script src="{file}"></script>','<script>'+ (root/file.split('?')[0]).read_text()+'</script>')
(out/'tsuma-atlas.html').write_text(markup)
with zipfile.ZipFile(out/'tsuma-character-atlas.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(root.rglob('*')):
  if any(x in {'.git','__pycache__','node_modules'} for x in p.parts):continue
  z.write(p,p.relative_to(root))
with zipfile.ZipFile(out/'tsuma-character-atlas.zip') as z:
 assert z.testzip() is None
print(len(I),'illustrations',Counter(Counter(p['characterId'] for p in I).values()),len(markup),'HTML characters')
