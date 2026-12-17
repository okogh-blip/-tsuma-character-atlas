'use strict';
// 基本：データ、現在の一枚絵、シャッフル画面
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const paths={
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  heart:'M12 21C10 19 2 14 2 8.5A5.5 5.5 0 0 1 12 5.5 5.5 5.5 0 0 1 22 8.5C22 14 14 19 12 21Z',
  moon:'M21 14a9 9 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z',
  sun:'M12 2v2M2 12h2M20 12h2M12 20v2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  right:'M9 5l7 7-7 7',
  sliders:'M3 6h3m5 0h10M3 18h10m5 0h3M11 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  shuffle:'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-2 4-3m4-6c1-2 2-3 4-3h3m-4-4 4 4-4 4',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  link:'M9 15l6-6M7 11l-2 2a4.3 4.3 0 0 0 6 6l3-3M10 8l3-3a4.3 4.3 0 0 1 6 6l-2 2',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  open:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8-1M12 15v2',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
  zoom:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6M6 10h8M10 6v8',
  x:'M5 5l14 14M5 19 19 5',
  undo:'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  left:'M15 5l-7 7 7 7',
  expand:'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7h.01',
};
const icon=k=>'<svg aria-hidden="true" class="i-'+k+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
all('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;if(tag==='button')n.type='button';return n};
const set=(id,text)=>$(id).textContent=text;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('tsuma1.'+key))??fallback}catch{return fallback}};
function storeLocal(key,v){try{localStorage.setItem('tsuma1.'+key,JSON.stringify(v))}catch{toast('この環境では端末に保存できません')}}
let toastTimer;
function toast(message){
 // A modal dialog covers the rest of the page, so show the message inside it.
 (document.querySelector('dialog[open]')||document.body).append($('toast'));
 set('toast',message);$('toast').hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2600);
}
function theme(dark){
 document.documentElement.classList.toggle('dark',dark);
 $('dark').innerHTML=icon(dark?'sun':'moon');
 $('dark').setAttribute('aria-pressed',String(dark));
 document.querySelector('meta[name=theme-color]').content=dark?'#2b2427':'#fffefd';
}
theme(read('dark',matchMedia('(prefers-color-scheme: dark)').matches));
$('dark').onclick=()=>{const d=!document.documentElement.classList.contains('dark');theme(d);storeLocal('dark',d)};
const smooth=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';

const roles={home:'自宅',daily:'日常着',dress:'おめかし',work:'仕事着'};
const fields={personality:'性格',ageBand:'年齢',hair:'髪型',hairColor:'髪色',code:'服装の種類',clothing:'衣装',body:'体格',face:'顔立ち',eyeColor:'瞳の色',accessory:'アクセサリー',expression:'表情'};
const keys=Object.keys(fields), moreKeys=['body','face','eyeColor','accessory','expression'];
const frameLabel=value=>value==='華奢'?'華奢な骨格':value;
const ageBand=age=>age<30?'25〜29歳':age<35?'30〜34歳':'35〜40歳';
const label=(key,value)=>key==='code'?roles[value]:key==='body'?frameLabel(value):value;
const norm=s=>String(s).normalize('NFKC').toLowerCase();
const terms=input=>norm(input.value.trim()).split(/\s+/).filter(Boolean);

const fav=new Set(read('fav',[])), locks=new Set(), rounds=new Map(), controls={};
let people,photos,rows,person,active,comparing=false;
const looks=id=>rows.filter(r=>r.characterId===id);
const lookOf=(id,code)=>looks(id).find(r=>r.code===code)||looks(id)[0];
const passes=(r,which,from=active)=>which.every(k=>r[k]===from[k]);
const eligible=()=>rows.filter(r=>passes(r,[...locks]));
const altText=r=>r.name+'・'+r.clothing;
function picture(r,cls,lazy=false){
 const img=el('img',cls);
 img.decoding='async';
 if(lazy)img.loading='lazy';
 img.alt=altText(r);
 img.src=r.pic.src;
 return img;
}
// The face, cut from the same full-length drawing.
function portrait(r,lazy=false){
 const box=el('span','crop'),img=picture(r,'',lazy);
 img.style.setProperty('--fx','-'+r.pic.focus+'%');
 img.alt='';
 box.append(img);
 return box;
}

/* ---------- シャッフル ---------- */
const lockKey=()=>JSON.stringify([...locks].sort().map(k=>[k,active[k]]));
// Deals every eligible picture once before any repeats.
function draw(){
 const pool=eligible(),key=lockKey();
 if(pool.length<2)return null;
 const seen=rounds.get(key)||new Set();
 rounds.set(key,seen);
 seen.add(active.id);
 let fresh=pool.filter(r=>!seen.has(r.id));
 if(!fresh.length){seen.clear();seen.add(active.id);fresh=pool.filter(r=>r!==active)}
 const counts={};for(const r of fresh)counts[r.characterId]=(counts[r.characterId]||0)+1;
 const others=fresh.filter(r=>r.characterId!==active.characterId);
 let candidates=others.length?others:fresh;
 // If one person accounts for half the remaining cards, deal that person early.
 const necessary=candidates.filter(r=>counts[r.characterId]*2>=fresh.length);
 if(necessary.length)candidates=necessary;
 const weight=r=>1+(r.hair!==active.hair?4:0)+(r.type!==active.type?4:0)+(r.body!==active.body?2:0)+(Math.abs(r.age-active.age)>=7?2:0);
 const scores=candidates.map(r=>weight(r)+Math.random()*3);
 return candidates[scores.indexOf(Math.max(...scores))];
}
// Decide the next card ahead of time and load its picture, so it appears at once.
let upcoming=null;
function prepareNext(){
 const next=draw();
 upcoming=next&&{from:active.id,key:lockKey(),next};
 if(next&&!navigator.connection?.saveData)
  for(const r of comparing&&locks.has('code')?looks(next.characterId):[next])new Image().src=r.pic.src;
}
function shuffle(){
 const ready=upcoming&&upcoming.from===active.id&&upcoming.key===lockKey();
 const next=ready?upcoming.next:draw();
 if(!next)return;
 choose(next);
 prepareNext();
 if($('poster').getBoundingClientRect().top<0)scrollTo({top:0,behavior:smooth()});
}
const past=[];
function choose(r,remember=true){
 if(remember&&active&&r!==active){past.push(active);if(past.length>80)past.shift()}
 active=r;
 render();
}
$('undo').onclick=()=>{const last=past.pop();if(last)choose(last,false)};
// The outfit lock keeps the kind of outfit, and the side-by-side view if open.
const releaseView=()=>{if(!locks.has('code'))setComparing(false)};
$('shuffle').onclick=()=>{releaseView();shuffle()};

/* ---------- 条件 ---------- */
function setupPicks(){
 for(const k of keys){
  const row=el('div','pick'),open=el('button','pick-open'),thumb=el('span','pick-thumb'),text=el('span','pick-text'),value=el('b'),lock=el('button','lock');
  open.setAttribute('aria-haspopup','dialog');
  text.append(el('small','',fields[k]),value);
  open.append(thumb,text);
  open.insertAdjacentHTML('beforeend',icon('right'));
  open.onclick=()=>openPicker(k);
  lock.setAttribute('aria-label',fields[k]+'を固定');
  lock.onclick=()=>{if(!locks.delete(k))locks.add(k);render();prepareNext()};
  row.append(open,lock);
  $(moreKeys.includes(k)?'morePicks':'picks').append(row);
  controls[k]={open,thumb,value,lock};
 }
}
$('unlockAll').onclick=()=>{locks.clear();render();$('shuffle').focus({preventScroll:true})};
// Any choice leads to a finished picture: the one that keeps every fixed
// condition and the most of the others, staying with the same person if it can.
function pickValue(key,value){
 const held=[...locks].filter(k=>k!==key);
 const pool=rows.filter(r=>r[key]===value&&passes(r,held));
 const score=r=>keys.filter(k=>r[k]===active[k]).length+(r.characterId===active.characterId?keys.length:0);
 if(pool.length)choose(pool.reduce((best,r)=>score(r)>score(best)?r:best));
}
function renderPicks(){
 for(const k of keys){
  const {thumb,value,lock}=controls[k],word=k==='ageBand';
  thumb.className='pick-thumb'+(word?' word':'');
  thumb.replaceChildren(word?active.age+'歳':['code','clothing','body'].includes(k)?picture(active,'full'):portrait(active));
  value.textContent=label(k,active[k]);
  const on=locks.has(k);
  lock.setAttribute('aria-pressed',String(on));
  lock.innerHTML=icon(on?'lock':'open')+'<span>'+(on?'固定中':'固定')+'</span>';
 }
 if(moreKeys.some(k=>locks.has(k)))$('moreBox').open=true;
 const count=eligible().length;
 $('unlockAll').hidden=!locks.size;
 $('shuffle').disabled=count<2;
 set('hint',count<2?'この条件の絵は1枚だけです。シャッフルするには固定を外してください。':
  comparing&&locks.has('code')?`見比べる表示のまま、${count}人からシャッフルします。`:
  locks.size===1&&locks.has('code')?`${roles[active.code]}の${count}枚からシャッフルします。`:
  locks.size?`固定した条件に合う${count}枚からシャッフルします。`:
  `全${count}枚からシャッフルします。残したい条件は「固定」を押してください。`);
}

$('wearLock').onclick=()=>controls.code.lock.click();
function renderWearLock(){
 const held=locks.has('code'),button=$('wearLock');
 button.innerHTML=icon(held?'lock':'open')+'<span>'+(held?'固定中':'固定')+'</span>';
 button.setAttribute('aria-pressed',String(held));
 button.setAttribute('aria-label',(comparing?'見比べる表示':roles[active.code])+'を固定してシャッフル');
 for(const b of [...$('wear').children,$('compare')]){
  b.querySelector('.badge')?.remove();
  if(!held||b.getAttribute('aria-pressed')!=='true')continue;
  const badge=el('span','badge');
  badge.innerHTML=icon('lock');
  b.append(badge);
 }
}

/* ---------- 立ち絵 ---------- */
let posterToken=0;
function setComparing(on){
 comparing=on;
 if(on)setCloseup(false);
}
function render(){
 const r=active,same=looks(r.characterId),poster=$('poster');
 set('no','No.'+r.characterId.slice(1));
 set('attribute',r.attribute);
 set('name',r.name);
 set('meta',[r.age+'歳',r.height+'cm',r.occupation,'結婚'+r.marriageYears+'年目'].join('・'));
 set('bio',r.bio);
 $('undo').disabled=!past.length;
 $('wear').replaceChildren(...same.map(a=>{
  const b=el('button','',roles[a.code]);
  b.setAttribute('aria-pressed',String(!comparing&&a===r));
  b.onclick=()=>{setComparing(false);choose(a)};
  return b;
 }));
 $('compare').disabled=same.length<2;
 $('compare').setAttribute('aria-pressed',String(comparing));
 renderWearLock();
 poster.classList.toggle('pair',comparing);
 if(comparing)poster.classList.remove('zoomed');
 $('lens').hidden=comparing;
 const token=++posterToken;
 if(comparing){
  const frames=el('span','frames'+(same.length===4?' four':''));
  frames.style.setProperty('--n',same.length);
  frames.append(...same.map(a=>{const f=el('span','frame');f.append(picture(a,'full'),el('span','frame-name',roles[a.code]));return f}));
  poster.replaceChildren(frames);
 }else{
  const closeup=poster.classList.contains('closeup'),img=closeup?portrait(r):picture(r,'full'),source=closeup?img.firstChild:img;
  // Keep the last picture up until the new one has loaded.
  const show=()=>{if(token===posterToken)poster.replaceChildren(img)};
  if(source.complete&&source.naturalWidth||!poster.children.length)show();
  else{
   source.onload=show;
   source.onerror=()=>{if(token===posterToken){poster.replaceChildren(el('span','empty','画像を読み込めませんでした'));toast('画像を読み込めませんでした')}};
  }
 }
 renderLens();
 renderPicks();
 syncHearts();
 updateURL();
}
function renderLens(){
 const close=$('poster').classList.contains('closeup'),lens=$('lens');
 lens.setAttribute('aria-pressed',String(close));
 lens.setAttribute('aria-label',close?'全身に戻る':'顔を拡大');
 if(close){lens.textContent='全身に戻る';return}
 const glass=el('span','glass');
 glass.innerHTML=icon('zoom');
 lens.replaceChildren(portrait(active),glass);
}
function setCloseup(on){$('poster').classList.toggle('closeup',on);$('poster').classList.remove('zoomed')}
$('lens').onclick=()=>{setCloseup(!$('poster').classList.contains('closeup'));render()};
$('poster').onclick=()=>{
 const poster=$('poster');
 if(comparing)return;
 if(poster.classList.contains('closeup')){setCloseup(false);render();return}
 poster.setAttribute('aria-label',poster.classList.toggle('zoomed')?'立ち絵を縮小':'立ち絵を拡大');
};
$('compare').onclick=()=>{setComparing(!comparing);render()};
$('more').onclick=()=>openDetail(active,true);

/* ---------- お気に入り・保存・リンク ---------- */
function syncHearts(){
 const n=fav.size;
 set('favN',n);$('favN').hidden=!n;
 $('star').setAttribute('aria-pressed',String(fav.has(active.characterId)));
 if(shown)$('detailStar').setAttribute('aria-pressed',String(fav.has(shown.characterId)));
 all('.card').forEach(c=>c.querySelector('.like').setAttribute('aria-pressed',String(fav.has(c.dataset.c))));
}
function toggleFav(id){
 if(!fav.delete(id))fav.add(id);
 storeLocal('fav',[...fav]);
 syncHearts();
}
$('star').onclick=()=>toggleFav(active.characterId);
function saveImage(r){const a=el('a');a.href=r.pic.src;a.download=r.id+'.webp';document.body.append(a);a.click();a.remove()}
$('save').onclick=()=>saveImage(active);
async function copyText(text){
 try{await navigator.clipboard.writeText(text);return true}
 catch{
  const t=el('textarea');t.value=text;(document.querySelector('dialog[open]')||document.body).append(t);t.select();
  let ok=false;try{ok=document.execCommand('copy')}catch{/* unsupported */}
  t.remove();return ok;
 }
}
async function copyLink(code){
 const hash='#'+code,file=location.protocol==='file:';
 const ok=await copyText(file?hash:location.href.split('#')[0]+hash);
 toast(ok?(file?'共有コードをコピーしました':'リンクをコピーしました'):'コピーできませんでした');
}
$('share').onclick=()=>copyLink(stateCode('studio'));
