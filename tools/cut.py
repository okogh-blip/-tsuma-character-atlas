"""Find whitespace boundaries. ImageMagick exports each complete panel as one WebP."""
from pathlib import Path
from PIL import Image
import numpy as np, json, subprocess, sys, hashlib
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
from mix import root
D=root/'assets'
# Preserve whole illustrations supplied separately from the multi-character sheets.
singles=json.loads((root/'tools/adjust.json').read_text()).get('singleImages',{})
def standalone(ident,path):
 meta=singles[ident]
 target=D/path
 digest=hashlib.sha256(target.read_bytes()).hexdigest()
 if digest!=meta['sha256']:raise ValueError(f'Unexpected standalone illustration: {ident}')
 with Image.open(target) as im: im.load();ww,hh=im.size
 return dict(id=ident,src='assets/'+str(path),width=ww,height=hh,focus=meta['focus'],flags=[],source='standalone',sha256=digest)

S=Path(sys.argv[1] if len(sys.argv)>1 else '../scratch/sheets')
def boundary(m,center,rad):
 start,end=max(0,int(center-rad)),min(m.shape[1],int(center+rad))
 colors=m[:,start:end]
 x=np.arange(start,end)
 # Follow the path through white space. Do not change any part of a figure.
 cost=colors*1e4 + (abs(x-center)/rad)**2*.05 + np.maximum(0,6-nd.distance_transform_edt(~colors))*.4
 back=np.zeros_like(cost,dtype=np.int8)
 for y in range(1,len(cost)):
  prev=np.pad(cost[y-1],1,constant_values=np.inf)
  choices=np.stack((prev[1:-1],prev[:-2]+.18,prev[2:]+.18))
  cost[y]+=choices.min(axis=0)
  back[y]=choices.argmin(axis=0)
 pos=cost[-1].argmin();path=[]
 for y in range(len(cost)-1,-1,-1):
  path.append(pos+start);pos+=[0,-1,1][back[y,pos]]
 return np.array(path[::-1])
def split(p):
 m=np.min(np.array(Image.open(p).convert('RGB')),axis=2)<214
 lab,n=nd.label(m);m=np.bincount(lab.ravel())[lab]>60;m[lab==0]=False
 h,w=m.shape; key=p.stem
 mix=key.startswith('m'); job=key.startswith('w')
 cols=4 if mix else 3; lines=2
 if job:cols=3;lines=2
 num=int(key.lstrip('mw'))-1
 def edge(values,i,count):
  estimate=len(values)*i/count
  radius=len(values)*.28/count
  x=np.arange(len(values))
  return int(np.argmin(values+abs(x-estimate)/radius*.25+(abs(x-estimate)>radius)*9999))
 ys=[0,edge(m.sum(1),1,2),h]
 mid=boundary(m.T,h*.5,h*.085)
 gy,gx=np.indices(m.shape)

 results=[]
 for row,(top,btm) in enumerate(zip(ys,ys[1:])):
  xs=[0]+[edge(m[top:btm].sum(0),k,cols) for k in range(1,cols)]+[w]
  adj=m & ((gy<mid) if row==0 else (gy>=mid))
  bounds=[np.zeros(h)] + [boundary(adj,w*k/cols,w*.36/cols) for k in range(1,cols)] + [np.full(h,w)]
  for col,(l,r) in enumerate(zip(xs,xs[1:])):
   if mix:
    cid=51+num*4+row*2+col//2; code=('daily' if cid<=100 else 'dress') if col%2==0 else 'work'
   elif job:
    cid=28+num*6+row*3+col;code='work'
    if cid>42:continue
   else:cid=1+2*num+row;code=['home','daily','dress'][col]
   ident='T%03d_%s'%(cid,code)
   group='mix' if mix else ('characters' if code=='daily' else 'outfits')
   path=Path('images',group,ident+'.webp')
   if ident in singles:
    results.append(standalone(ident,path))
    continue
   lo,hi=bounds[col:col+2]
   mask=adj & (gx>=lo[:,None]) & (gx<hi[:,None])
   sy,sx=np.where(mask)
   if not sy.size: print(key,ident,'empty');continue
   y0,y1,x0,x1=sy.min(),sy.max(),sx.min(),sx.max()
   flags=[]
   if y0==0 or y1==h-1:flags.append('vertical')
   if x0==0 or x1==w-1:flags.append('side')
   if (m[np.clip(mid,0,h-1),np.arange(w)][x0:x1]).any():flags.append('rows-touch')
   if ((mask & ((gx==lo[:,None])|(gx==hi[:,None]-1)))[:,1:-1]).any():flags.append('touch')
   if y1-y0<h*.33:flags.append('short')
   if flags:print(key,ident,flags)
   a=max(0,x0-5);b=min(w,x1+6);c=max(0,y0-5);d=min(h,y1+6)
   # An irregular crop outline separates adjacent silhouettes whose bounding boxes intersect.
   export=[]
   if (m[c:d,a:b] & ~mask[c:d,a:b]).any():
    def polygon(points):
     points=np.array(points,dtype=int)
     turns=np.where((np.diff(points,2,axis=0)!=0).any(1))[0]+1
     return ' '.join(str(x)+','+str(y) for x,y in points[[0,*turns,len(points)-1]])
    def clip(points):
     export.extend(['-fill','white','-stroke','none','-draw','polygon '+polygon(points)])
    if col:clip([(0,0)]+[(lo[y]-a-1,y-c) for y in range(c,d)]+[(0,d-c-1)])
    if col<cols-1:clip([(b-a-1,0)]+[(hi[y]-a,y-c) for y in range(c,d)]+[(b-a-1,d-c-1)])
    v=0 if row else d-c-1
    clip([(0,v)]+[(x-a,mid[x]-c-row) for x in range(a,b)]+[(b-a-1,v)])
   mask=mask[c:d,a:b]
   # The top 15% of the silhouette determines the centre of the face lens.
   fy,fx=np.where(mask[:int((d-c)*.15)])
   focus=round((np.median(fx)+9)/(b-a+18)*100,1) if fx.size else 50
   dest=D/path
   if not dest.exists() or dest.stat().st_mtime<max(p.stat().st_mtime,Path(__file__).stat().st_mtime):
    subprocess.run(['convert',str(p),'-crop',f'{b-a}x{d-c}+{a}+{c}','+repage',*export,'-bordercolor','white','-border','9x9','-quality','96','-define','webp:method=5',str(dest)],check=True)
   with Image.open(dest) as im: im.load();ww,hh=im.size
   results.append(dict(id=ident,src='assets/'+str(path),width=ww,height=hh,focus=focus,flags=flags,source=key,sha256=hashlib.sha256(dest.read_bytes()).hexdigest()))
 return results
if __name__=='__main__':
 if not S.exists() or not any(S.glob('*.png')):sys.exit('Supply contact sheets directory')
 Path('../scratch').mkdir(exist_ok=True)
 with ThreadPoolExecutor(4) as t:
  res=sum(t.map(split,sorted(S.glob('*.png'))),[])
 Path('../scratch/cuts.json').write_text(json.dumps(res,indent=1))
 print(len(res),'panels')
