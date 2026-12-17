'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const paths={
  pen:'M14 5l5 5m-16 11 5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16zM14 21h7',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  heart:'M12 21C10 19 2 14 2 8.5A5.5 5.5 0 0 1 12 5.5 5.5 5.5 0 0 1 22 8.5C22 14 14 19 12 21Z',
  moon:'M21 14a9 9 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z',
  sun:'M12 2v2M2 12h2M20 12h2M12 20v2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',
  sliders:'M3 6h3m5 0h10M3 18h10m5 0h3M11 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  shuffle:'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-2 4-3m4-6c1-2 2-3 4-3h3m-4-4 4 4-4 4',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  link:'M9 15l6-6M7 11l-2 2a4.3 4.3 0 0 0 6 6l3-3M10 8l3-3a4.3 4.3 0 0 1 6 6l-2 2',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  open:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8-1M12 15v2',
  code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 4l-4 16',
  copy:'M8 8h12v13H8zM4 16H3V3h12v1',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
  zoom:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6M6 10h8M10 6v8',
  x:'M5 5l14 14M5 19 19 5',
  home:'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
  daily:'M5 8h14l2 13H3zM9 10V6a3 3 0 0 1 6 0v4',
  dress:'M4 6l5-3a3 3 0 0 0 6 0l5 3 3 6-5 2-1-2v9H7v-9l-1 2-5-2z',
  work:'M2 7h20v13H2zM8 7V3h8v4M2 12h20M12 11v3',
  compare:'M2 4h8v16H2zM14 4h8v16h-8z',
  blank:'M3 3h18v18H3zM3 18l6-6 5 5 3-3 4 4M15 8h1'
};
const icon=k=>'<svg aria-hidden="true" class="'+k+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
all('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(id,label,content,pressed)=>'<button data-act="'+id+'" aria-label="'+esc(label)+'" aria-pressed="'+pressed+'">'+content+'</button>';
const fields={personality:'性格',age:'年齢',hair:'髪型',hairColor:'髪色',eyeColor:'瞳の色',face:'顔立ち',body:'骨格・体格',accessory:'アクセサリー',expression:'表情',scene:'シーン',clothing:'衣装'};
const keys=Object.keys(fields), roles={home:'自宅',daily:'日常着',dress:'おめかし',work:'仕事着'};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('tsuma1.'+key))??fallback}catch{return fallback}};
function storeLocal(key,v){try{localStorage.setItem('tsuma1.'+key,JSON.stringify(v))}catch{toast('この環境では端末に保存できません')}}
let timer;
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3200)}
function theme(dark){document.documentElement.classList.toggle('dark',dark);$('#dark').innerHTML=icon(dark?'sun':'moon');$('#dark').ariaPressed=String(dark)}
theme(read('dark',matchMedia('(prefers-color-scheme: dark)').matches));
$('#dark').onclick=()=>{const d=!document.documentElement.classList.contains('dark');theme(d);storeLocal('dark',d)};
const fav=new Set(read('fav',[])), locks=new Set(), rounds=new Map();
let people,outfits,photos,ready,allRows,loading,active,anchor,manual=false,selected={},comparison=false,tab='studio',category='',broken=new Set();
const frameLabel=value=>value==='華奢'?'華奢な骨格':value;
const options=(arr,key='')=>Array.from(new Set(arr)).sort((a,b)=>String(a).localeCompare(String(b),'ja',{numeric:true})).map(x=>'<option value="'+esc(x)+'">'+esc(key==='body'?frameLabel(x):x)+(key==='age'?'歳':'')+'</option>').join('');
const props=r=>Object.fromEntries(keys.map(k=>[k,String(r[k])]));
const available=()=>ready.filter(r=>!broken.has(r.id));
const looks=id=>available().filter(r=>r.characterId===id);
const passes=(r,which)=>which.every(k=>!selected[k]||String(r[k])===selected[k]);
const eligible=()=>available().filter(r=>passes(r,[...locks]));
function imageRow(r,cls='',lazy=false){
 return '<img '+(lazy?'loading="lazy" ':'')+'class="'+cls+'" data-art="'+r.id+'" src="'+r.pic.src+'" alt="'+esc(r.name+'・'+r.clothing)+'" style="--fx:-'+r.pic.focus+'%">';
}
const portrait=(r,lazy=false)=>'<span class="crop">'+imageRow(r,'',lazy)+'</span>';
function choose(r,custom=false){
 active=r;anchor=r;selected=props(r);manual=custom;comparison=false;render();
}
function roll(){
 const pool=eligible();
 if(!pool.length){toast('固定条件に一致する一枚絵がありません');return}
 const key=JSON.stringify([...locks].sort().map(k=>[k,selected[k]]));
 let seen=rounds.get(key)||new Set();
 if(active&&pool.includes(active))seen.add(active.id);
 let fresh=pool.filter(r=>!seen.has(r.id));
 if(!fresh.length){seen.clear();fresh=pool}
 if(pool.length===1&&active===pool[0]){toast('固定条件に一致するのは表示中の1枚だけです');return}
 const prev=active||anchor;
 const counts={};for(const r of fresh)counts[r.characterId]=(counts[r.characterId]||0)+1;
 const diff=fresh.filter(r=>r.characterId!==prev?.characterId);
 let candidates=diff.length?diff:fresh;
 // If one person accounts for half the remaining cards, deal that person early.
 const necessary=candidates.filter(r=>counts[r.characterId]*2>=fresh.length);
 if(necessary.length)candidates=necessary;
 const weight=r=>1+(r.hair!==prev?.hair?4:0)+(r.type!==prev?.type?4:0)+(r.body!==prev?.body?2:0)+(Math.abs(r.age-prev?.age)>=7?2:0);
 const scores=candidates.map(r=>weight(r)+Math.random()*3);
 const r=candidates[scores.indexOf(Math.max(...scores))];
 seen.add(r.id);rounds.set(key,seen);choose(r);
}
function matchManual(){
 manual=true;comparison=false;
 const matches=available().filter(r=>passes(r,keys));
 active=matches.find(r=>r.id===anchor?.id)||matches.find(r=>r.characterId===anchor?.characterId)||matches[0];
 if(active)anchor=active;
 render();
}
function setupPicks(){
 $('#unset').onclick=()=>{keys.forEach(k=>{if(!locks.has(k))selected[k]=''});matchManual()};
 $('#picks').innerHTML=keys.map(k=>'<div class="pick '+(k==='clothing'?'wide':'')+'"><label for="p-'+k+'">'+fields[k]+'</label><div class="picker"><select id="p-'+k+'"><option value="">指定なし</option>'+options(allRows.map(a=>a[k]),k)+'</select><button class="lock" data-lock="'+k+'" aria-label="'+fields[k]+'を固定"></button></div></div>').join('');
 keys.forEach(k=>{
  $('#p-'+k).onchange=e=>{
   selected[k]=e.target.value;
   matchManual()
  };
  $('[data-lock="'+k+'"]').onclick=()=>{
    if(!selected[k]){toast(fields[k]+'を選択してから固定してください');return}
    if(locks.has(k))locks.delete(k);else locks.add(k);
    render()
  };
 });
}
function useLook(r){
 if(!passes(r,[...locks])){toast('固定した属性と異なるため切り替えられません');return false}
 choose(r);return true
}
function render(){
 let oldAge=false;
 keys.forEach(k=>{
  const box=$('#p-'+k),b=$('[data-lock="'+k+'"]');
  box.querySelector('[data-legacy]')?.remove();
  box.value=selected[k]||'';box.disabled=locks.has(k);
  if(selected[k]&&box.selectedIndex===-1){
   // Preserve unavailable selections from an older shared link without substituting a different image.
   const opt=new Option('対象外の'+fields[k],selected[k],false,true);
   opt.disabled=true;opt.dataset.legacy='1';box.add(opt);
   if(k==='age')oldAge=true;
  }
  b.ariaPressed=String(locks.has(k));b.title=fields[k]+(locks.has(k)?'の固定を解除':'を固定');
  b.innerHTML=icon(locks.has(k)?'lock':'open');
 });
 const r=active,other=r?looks(r.characterId).filter(a=>passes(a,[...locks])):[];
 $('#no').innerHTML=r?'<span>No.</span> '+r.characterId.slice(1):'';
 $('#topline').innerHTML='<span class="tag">'+esc(r?r.attribute:'条件を指定')+'</span>'+(manual?'手動カスタマイズ':'完成イラスト');
 $('#name').textContent=r?r.name:'該当する一枚絵なし';
 $('#meta').textContent=r?r.age+'歳　 /　'+r.height+' cm　 /　'+r.occupation+'　 /　結婚'+r.marriageYears+'年目':'選択した属性を保持しています。';
 $('#bio').textContent=oldAge?'以前の年齢条件は対象外です。固定中の場合は鍵を開き、25〜40歳から選んでください。':r?r.bio:'条件を調整するか、残したい属性を固定してシャッフルしてください。';
 $('#star').hidden=!r;$('#star').ariaPressed=String(fav.has(r?.characterId));$('#more').hidden=!r;
 $('#save').disabled=!r;$('#favN').textContent=fav.size;
 const pair=comparison&&other.length>1;
 $('#art').innerHTML=r?(pair?other:[r]).map(a=>'<button class="'+(pair?'pair':'')+'" data-zoom="'+a.id+'" aria-label="'+roles[a.code]+'の全身を拡大">'+imageRow(a)+(pair?'<span>'+roles[a.code]+'</span>':'')+'</button>').join(''):'<div class="empty">'+icon('blank')+'一致する完成イラストがありません</div>';
 $('#zoomBox').innerHTML=r&&!pair?'<button id="lens" aria-label="顔を拡大">'+portrait(r)+'<span>'+icon('zoom')+'</span></button>':'';
 $('#wear').innerHTML=other.map(a=>btn(a.id,a.scene,icon(a.code)+roles[a.code],a===r&&!pair)).join('')+(other.length>1?btn('compare','衣装を見比べる',icon('compare')+'見比べ',pair):'');
 $('#wear').hidden=!other.length;
 if(r&&other.length<looks(r.characterId).length)$('#wear').insertAdjacentHTML('beforeend','<span class="protected">固定中</span>');
 $('#copy').disabled=oldAge;
 $('#prompt').value=oldAge?'':r?r.prompt:'Original adult married Japanese woman, aged '+(selected.age||'25 to 40')+' years, moderate waist, large breasts, gently curved waistline, realistic torso width and balanced hips, natural adult proportions, fully clothed, contemporary Japanese anime, full body head to shoes on pure white, refined lineart and soft cel shading. '+keys.filter(k=>k!=='age'&&selected[k]).map(k=>fields[k]+'「'+(k==='body'?frameLabel(selected[k]):selected[k])+'」').join('、');
 const count=eligible().length;
 if(manual){const n=available().filter(a=>passes(a,keys)).length;$('#topline').append(' ・ 一致 '+n+' 枚')}
 $('#hint').textContent=locks.size?(count?'固定 '+locks.size+' 項目 ・ 抽選対象 '+count+' 枚':'固定条件に一致する一枚絵はありません'):'残したい属性は鍵で固定できます。';
 $('#shuffle').disabled=!count;
 updateURL();
}
