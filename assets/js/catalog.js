'use strict';
// 図鑑の一覧、詳細・選択・絞り込みのシート、共有リンク、起動

/* ---------- 一覧 ---------- */
const filters={attribute:'属性',ageBand:'年齢',occupation:'職業',hair:'髪型'};
const filterValue={};
let tab='',category='',listed=[],searchText;
const unique=values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,'ja',{numeric:true}));
function initAtlas(){
 searchText=new Map(people.map(c=>[c.id,norm([c.id,c.name,c.name.replace(' ',''),c.category,c.attribute,c.personality,c.age+'歳',c.occupation,c.hair,c.hairColor,c.face,c.body,c.figure,c.eyeColor,c.bio,c.secret,...looks(c.id).map(x=>x.clothing)].join(' '))]));
 for(const name of ['',...new Set(people.map(c=>c.category))]){
  const b=el('button','chip',name||'すべて');
  b.dataset.name=name;
  b.onclick=()=>{category=name;list(true)};
  $('cats').append(b);
 }
 for(const [k,title] of Object.entries(filters)){
  const values=unique(k==='attribute'?people.filter(c=>!c.attribute.includes(' × ')).map(c=>c.attribute):people.map(c=>c[k]));
  const box=el('label','',title),select=el('select');
  select.id='filter-'+k;
  select.add(new Option('すべて',''));
  values.forEach(v=>select.add(new Option(v,v)));
  select.onchange=()=>{filterValue[k]=select.value;list(true)};
  box.append(select);
  $('filters').append(box);
 }
 const wear=read('wear','daily'),look=read('look','body');
 if(roles[wear])$('listWear').value=wear;
 $('listWear').onchange=()=>{storeLocal('wear',$('listWear').value);list()};
 all('[data-look]').forEach(b=>{
  b.setAttribute('aria-pressed',String(b.dataset.look===look));
  b.onclick=()=>{
   storeLocal('look',b.dataset.look);
   all('[data-look]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   list();
  };
 });
 $('search').oninput=()=>list(true);
 $('clearSearch').onclick=()=>{$('search').value='';list(true);$('search').focus()};
 $('filterOpen').onclick=()=>openSheet($('filterSheet'));
 $('clear').onclick=clearAll;
 $('cards').onclick=e=>{
  const b=e.target.closest('button'),id=b?.closest('.card')?.dataset.c;
  if(!id)return;
  if(!b.classList.contains('like'))return openDetail(lookOf(id,$('listWear').value));
  toggleFav(id);
  if(tab==='fav')list();
 };
}
function clearFilter(k){filterValue[k]='';$('filter-'+k).value=''}
function clearAll(){$('search').value='';category='';Object.keys(filters).forEach(clearFilter);list(true)}
// A combined attribute such as 甘え上手 × 花屋 also counts as each of its parts.
const hasAttribute=(c,name)=>[...c.attribute.split(' × '),c.personality].includes(name)||
 people.slice(26,42).some(x=>x.attribute===name&&x.occupation===c.occupation);
function list(toTop=false){
 const words=terms($('search')),used=Object.keys(filters).filter(k=>filterValue[k]),code=$('listWear').value;
 const face=document.querySelector('[data-look=face]').getAttribute('aria-pressed')==='true';
 listed=people.filter(c=>(tab!=='fav'||fav.has(c.id))&&(!category||category===c.category)&&
  used.every(k=>k==='attribute'?hasAttribute(c,filterValue[k]):c[k]===filterValue[k])&&
  words.every(w=>searchText.get(c.id).includes(w)));
 const base=tab==='fav'?fav.size:people.length,head=tab==='fav'?'お気に入り':'全';
 set('total',listed.length===base?`${head}${base}人`:`${listed.length}人 ／ ${head}${base}人`);
 set('filterDone',`${listed.length}人を見る`);
 set('filterN',used.length);$('filterN').hidden=!used.length;
 $('clearSearch').hidden=!$('search').value;
 [...$('cats').children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.name===category)));
 $('applied').replaceChildren(...used.map(k=>{
  const b=el('button','chip',filters[k]+'：'+filterValue[k]);
  b.setAttribute('aria-label',filters[k]+'の絞り込み「'+filterValue[k]+'」を外す');
  b.insertAdjacentHTML('beforeend',icon('x'));
  b.onclick=()=>{clearFilter(k);list()};
  return b;
 }));
 $('cards').className=face?'face':'';
 const cards=listed.map(c=>{
  const r=lookOf(c.id,code),card=el('article','card'),cover=el('button','cover'),figure=el('span','figure'),info=el('span','info'),like=el('button','like icon');
  card.dataset.c=c.id;
  card.style.setProperty('--tone',c.themeColor);
  figure.append(face?portrait(r,true):picture(r,'',true));
  info.append(el('span','',c.attribute),el('b','',c.name),el('small','',c.age+'歳・'+c.occupation));
  cover.setAttribute('aria-label',`${c.name}（${c.attribute}、${c.age}歳、${c.occupation}）の詳細を開く`);
  cover.append(figure,info);
  like.setAttribute('aria-label',c.name+'をお気に入りに入れる');
  like.setAttribute('aria-pressed',String(fav.has(c.id)));
  like.innerHTML=icon('heart');
  card.append(cover,like);
  return card;
 });
 if(!cards.length){
  const none=tab==='fav'&&!fav.size,box=el('div','empty',none?'ハートを押した人物が、ここに並びます。':'条件に合うキャラクターがいません。'),b=el('button','',none?'図鑑を見る':'条件をリセット');
  b.onclick=none?()=>switchTab('atlas'):clearAll;
  box.append(b);
  cards.push(box);
 }
 $('cards').replaceChildren(...cards);
 if(toTop){
  const top=$('atlas').getBoundingClientRect().top+scrollY;
  if(scrollY>top)scrollTo(0,top);
 }
}

/* ---------- 画面の切り替え ---------- */
const scrolls={};
function switchTab(next,top=false){
 if(next===tab){scrollTo({top:0,behavior:smooth()});return}
 if(tab)scrolls[tab]=scrollY;
 tab=next;
 all('[data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 $('studio').hidden=tab!=='studio';
 $('atlas').hidden=tab==='studio';
 if(tab==='studio')prepareNext();else list();
 scrollTo(0,top?0:scrolls[tab]||0);
 storeLocal('tab',tab);
 updateURL();
}

/* ---------- シート共通：戻る操作で閉じる ---------- */
// One history entry stands for the open sheet. `leaving` marks our own step
// back after a close button, so it never closes a sheet opened meanwhile.
let leaving=false;
function markSheet(){
 try{
  if(history.state?.sheet)return;
  history.scrollRestoration='manual';
  history.pushState({sheet:true},'');
 }catch{/* sandboxed preview */}
}
function openSheet(sheet){
 sheet.showModal();
 document.documentElement.classList.add('locked');
 if(!leaving)markSheet();
}
addEventListener('popstate',()=>{
 const open=document.querySelector('dialog[open]');
 if(leaving){
  leaving=false;
  if(open)return markSheet();
 }else open?.close();
 try{history.scrollRestoration='auto'}catch{/* unsupported */}
 updateURL();
});
for(const sheet of all('dialog')){
 sheet.addEventListener('close',()=>{
  if(document.querySelector('dialog[open]'))return;
  document.body.append($('toast'));
  document.documentElement.classList.remove('locked');
  if(history.state?.sheet&&!leaving){leaving=true;history.back()}
 });
 sheet.addEventListener('click',e=>{
  if(e.target.closest('[data-close]'))return sheet.close();
  if(e.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
 });
}
$('information').onclick=()=>openSheet($('info'));

/* ---------- 詳細 ---------- */
let shown=null,fromStudio=false;
const facts=list=>{
 const dl=el('dl','facts');
 for(const [k,v] of list)if(v)dl.append(el('dt','',k),el('dd','',v));
 return dl;
};
function openDetail(r,studio=false){
 fromStudio=studio;
 fillDetail(r);
 openSheet($('detail'));
 $('detailScroll').scrollTop=0;
 $('detail').querySelector('[data-close]').focus();
}
function fillDetail(r){
 shown=r;
 const c=person.get(r.characterId);
 set('detailMeta','No.'+c.id.slice(1)+' ／ '+c.attribute);
 set('detailName',c.name);
 set('detailQuote','「'+c.quote+'」');
 set('detailBio',c.bio);
 $('detailTags').replaceChildren(...[c.age+'歳',c.height+'cm',c.occupation,'結婚'+c.marriageYears+'年目'].map(t=>el('span','',t)));
 $('detailFrame').classList.remove('big');
 $('detailScroll').scrollTop=0;
 $('profile').replaceChildren(
  el('h3','','人柄'),facts([['分類',c.category],['性格',c.personality],['口調',c.speech],['仕草',c.gesture],['意外な一面',c.secret],['好相性',c.compatible.join('・')]]),
  el('h3','','見た目'),facts([['体格',frameLabel(c.body)],['シルエット',c.figure],['顔',[c.face,c.eyeShape,c.eyeColor+'の瞳',c.eyebrows].join('、')],['髪',c.hairColor+'の'+c.hair+'、'+c.bangs],['メイク',c.makeup],['デザイン',c.design]]));
 const at=listed.indexOf(c);
 $('prevChar').hidden=$('nextChar').hidden=$('openStudio').hidden=fromStudio;
 $('prevChar').disabled=at<1;
 $('nextChar').disabled=at<0||at===listed.length-1;
 const same=looks(c.id);
 $('tabs').replaceChildren(...same.map((a,i)=>{
  const b=el('button','',roles[a.code]);
  b.id='tab-'+a.code;
  b.setAttribute('role','tab');
  b.setAttribute('aria-controls','outfitPanel');
  b.onclick=()=>showLook(a);
  b.onkeydown=e=>{
   const n=same.length,j={ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[e.key];
   if(j===undefined)return;
   e.preventDefault();showLook(same[j]);$('tabs').children[j].focus();
  };
  return b;
 }));
 showLook(r);
}
function showLook(r){
 shown=r;
 $('detailImage').src=r.pic.src;
 $('detailImage').alt=altText(r);
 [...$('tabs').children].forEach(b=>{const on=b.id==='tab-'+r.code;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1});
 $('outfitPanel').setAttribute('aria-labelledby','tab-'+r.code);
 $('outfitPanel').replaceChildren(el('h3','','コーデ'),facts([['服',r.clothing],['足元',r.shoes],['バッグ',r.bag],['持ち物',r.item],['装飾',[r.accessory,r.weddingRing].filter((x,i,a)=>x&&a.indexOf(x)===i&&x!=='結婚指輪').join('、')],['表情',r.expression]]));
 $('prompt').value=r.prompt;
 $('prompt').scrollTop=0;
 resetCopy();
 syncHearts();
 // Opened from the shuffle screen, the detail and the poster are the same picture.
 if(fromStudio&&r!==active){setComparing(false);choose(r)}
}
// Step through the filtered list, keeping the same kind of outfit on show.
function stepCharacter(by){
 const c=listed[listed.indexOf(person.get(shown.characterId))+by];
 if(!c)return;
 fillDetail(lookOf(c.id,shown.code));
 document.querySelector(`.card[data-c="${c.id}"]`)?.scrollIntoView({block:'nearest'});
}
$('prevChar').onclick=()=>stepCharacter(-1);
$('nextChar').onclick=()=>stepCharacter(1);
$('detail').addEventListener('keydown',e=>{
 if(fromStudio||e.target.closest('input,select,textarea,[role=tab]'))return;
 if(e.key==='ArrowLeft')stepCharacter(-1);
 if(e.key==='ArrowRight')stepCharacter(1);
});
$('detail').addEventListener('close',()=>{
 if($('detail').open)return;
 const id=shown?.characterId;
 shown=null;
 if(fromStudio)return $('more').focus({preventScroll:true});
 if(tab==='fav')list();
 document.querySelector(`.card[data-c="${id}"] .cover`)?.focus({preventScroll:true});
});
$('detailZoom').onclick=()=>$('detailZoom').setAttribute('aria-label',$('detailFrame').classList.toggle('big')?'立ち絵を元の大きさに戻す':'立ち絵を拡大');
$('detailStar').onclick=()=>toggleFav(shown.characterId);
$('detailSave').onclick=()=>saveImage(shown);
$('detailShare').onclick=()=>copyLink('id='+shown.id+'&tab=studio');
let copyTimer=0;
function resetCopy(){clearTimeout(copyTimer);set('copy','プロンプトをコピー')}
$('copy').onclick=async()=>{
 const ok=await copyText($('prompt').value);
 resetCopy();
 if(ok)set('copy','コピーしました ✓');else{$('prompt').focus();$('prompt').select();set('copy','長押し（Ctrl+C）でコピー')}
 copyTimer=setTimeout(resetCopy,2200);
};
$('openStudio').onclick=()=>{
 const r=shown;
 $('detail').close();
 locks.clear();setComparing(false);setCloseup(false);
 choose(r);
 switchTab('studio',true);
};

/* ---------- 絵で選ぶ ---------- */
let picking='',pickerCode='';
function openPicker(key){
 picking=key;
 pickerCode='';
 $('pickerSearch').value='';
 set('pickerTitle',fields[key]+'を選ぶ');
 $('pickerTools').hidden=!['clothing','hair'].includes(key);
 const chips=key==='clothing'&&!locks.has('code');
 $('pickerChips').hidden=!chips;
 $('pickerChips').replaceChildren(...(chips?['',...Object.keys(roles)]:[]).map(code=>{
  const b=el('button','chip',roles[code]||'すべて');
  b.setAttribute('aria-pressed',String(!code));
  b.onclick=()=>{
   pickerCode=code;
   [...$('pickerChips').children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   renderPicker();$('pickerScroll').scrollTop=0;
  };
  return b;
 }));
 renderPicker();
 openSheet($('picker'));
 const current=$('pickerGrid').querySelector('[aria-pressed=true]');
 if(current){current.focus({preventScroll:true});current.scrollIntoView({block:'center'})}
 else $('picker').querySelector('[data-close]').focus();
}
function renderPicker(){
 const key=picking,held=[...locks].filter(k=>k!==key),pool=rows.filter(r=>passes(r,held)&&(!pickerCode||r.code===pickerCode));
 const groups=new Map();
 for(const r of pool){if(!groups.has(r[key]))groups.set(r[key],[]);groups.get(r[key]).push(r)}
 const words=terms($('pickerSearch')),order=key==='code'?Object.keys(roles):unique([...groups.keys()]);
 const values=order.filter(v=>groups.has(v)&&words.every(w=>norm(label(key,v)).includes(w)));
 set('pickerNote',held.length?'固定中の条件に合う候補だけを表示しています':`${values.length}種類`);
 const whole=['code','clothing','body'].includes(key);
 $('pickerGrid').replaceChildren(...values.map(v=>{
  const group=groups.get(v),sample=group.find(r=>r.characterId===active.characterId)||group.find(r=>r.code==='daily')||group[0];
  const b=el('button','option'+(whole?' whole':'')),box=el('span','pick-thumb'),text=el('span','',label(key,v));
  box.append(whole?picture(sample,'full',true):portrait(sample,true));
  box.querySelector('img').alt='';
  text.append(el('small','',group.length+'枚'));
  b.append(box,text);
  b.setAttribute('aria-pressed',String(active[key]===v));
  b.onclick=()=>{$('picker').close();if(active[key]!==v){setComparing(false);pickValue(key,v)}};
  return b;
 }));
 if(!values.length)$('pickerGrid').append(el('p','empty','当てはまる候補がありません。'));
}
$('pickerSearch').oninput=()=>{renderPicker();$('pickerScroll').scrollTop=0};

/* ---------- 共有リンク ---------- */
let written='';
function stateCode(where=tab){
 const p=new URLSearchParams({id:active.id});
 if(locks.size)p.set('lock',[...locks].join(','));
 if(comparing)p.set('compare','1');
 p.set('tab',where);
 return p.toString();
}
function updateURL(){
 // While a sheet is open its history entry is temporary; write after it closes.
 if(!active||!tab||history.state?.sheet||leaving)return;
 const hash='#'+stateCode();
 if(location.hash===hash){written=hash;return}
 try{history.replaceState(history.state,'',hash)}catch{return}
 written=location.hash;
}
// Links from the previous version: 11 values in this order, and older lock names.
const oldKeys=['personality','age','hair','hairColor','eyeColor','face','body','accessory','expression','scene','clothing'], renamed={age:'ageBand',scene:'code'};
function restore(){
 const p=new URLSearchParams(location.hash.slice(1));
 let r=rows.find(x=>x.id===p.get('id'));
 if(p.has('manual')){
  const want=p.get('manual').split('|'),score=x=>oldKeys.filter((k,i)=>want[i]&&String(x[k])===want[i]).length;
  const best=rows.reduce((a,b)=>score(b)>score(a)?b:a);
  if(!r||score(best)>score(r))r=best;
 }
 active=r||rows.find(x=>x.id==='T001_daily')||rows[0];
 locks.clear();
 (p.get('lock')||'').split(',').map(k=>renamed[k]||k).filter(k=>keys.includes(k)).forEach(k=>locks.add(k));
 comparing=p.get('compare')==='1';
 const where=p.get('tab')||(p.has('id')||p.has('manual')?'studio':read('tab','atlas'));
 render();
 const next=['studio','atlas','fav'].includes(where)?where:'atlas';
 if(next!==tab)switchTab(next,true);
}
addEventListener('hashchange',()=>{if(location.hash!==written&&!leaving)restore()});

/* ---------- 起動 ---------- */
async function start(){
 const data=window.atlasData||await Promise.all(['characters','outfits','illustrations'].map(async k=>{const res=await fetch('assets/data/'+k+'.json?v=4');if(!res.ok)throw Error(k);return res.json()}));
 people=data[0].map(c=>({...c,ageBand:ageBand(c.age)}));
 photos=data[2];
 if(!window.atlasData)for(const p of photos)p.src+='?v='+p.sha256.slice(0,12);
 person=new Map(people.map(c=>[c.id,c]));
 const images=new Map(photos.map(p=>[p.id,p]));
 rows=data[1].map(o=>({...person.get(o.characterId),...o,pic:images.get(o.id)})).filter(r=>r.pic);
 const order=Object.keys(roles);
 rows.sort((a,b)=>a.characterId<b.characterId?-1:a.characterId>b.characterId?1:order.indexOf(a.code)-order.indexOf(b.code));
 people=people.filter(c=>looks(c.id).length);
 set('stats',people.length+'人・イラスト'+rows.length+'枚 ／ 創作用のオリジナル設定資料');
 if(location.protocol==='file:')addCodeBox();
 setupPicks();initAtlas();
 all('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
 restore();
}
// The standalone HTML file has no address to share, so it trades short codes.
function addCodeBox(){
 const input=el('input'),open=el('button','','開く'),row=el('div','quick');
 input.setAttribute('aria-label','共有コード');input.placeholder='#id=…';
 open.onclick=()=>{
  const code=input.value.trim().split('#').pop();
  if(!rows.some(r=>r.id===new URLSearchParams(code).get('id')))return toast('コードを確認してください');
  $('info').close();setTimeout(()=>{location.hash=code},60);
 };
 row.append(input,open);
 $('infoBody').append(el('h3','','共有コードを開く'),row);
}
start().catch(e=>{console.error(e);$('error').hidden=false;set('error','データを読み込めませんでした。配布版HTMLか、HTTPサーバーから開いてください。')});
