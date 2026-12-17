'use strict';
function show(html,zoom=false){
 $('#modal').className=zoom?'zoom':'';
 $('#content').innerHTML=html;
 if(!$('#modal').open)$('#modal').showModal();
 $('#modal').scrollTop=0
}
function detail(c,oid){
 const rows=looks(c.id), r=rows.find(x=>x.id===oid)||rows[0];
 const attrs={'カテゴリー':c.category,'基本情報':c.age+'歳 ・ '+c.height+'cm ・ '+frameLabel(c.body),'シルエット':c.figure,'職業':c.occupation,'結婚年数':c.marriageYears+'年','性格':c.personality,'輪郭・目元':[c.face,c.eyeShape,c.eyeColor+'の瞳',c.eyebrows].join('、'),'髪':c.hairColor+'の'+c.hair+'、'+c.bangs,'メイク':c.makeup,'表情':r?.expression||c.expression,'装飾':[r?.accessory,c.weddingRing].filter(x=>x&&x!=='結婚指輪').join('、'),'仕草':c.gesture,'口調':c.speech,'意外な一面':c.secret,'好相性':c.compatible.join(' ・ '),'デザイン':c.design};
 if(r) Object.assign(attrs,{'コーデ':r.clothing,'足元':r.shoes,'バッグ':r.bag,'持ち物':r.item});
 const dl=Object.entries(attrs).map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('');
 show('<div class="detail"><figure>'+(r?imageRow(r)+'<div class="row">'+rows.map(a=>btn(a.id,a.scene,roles[a.code],a===r)).join('')+'</div><button class="primary" id="openChar">作成画面で開く</button>':'<p>イラスト未生成</p>')+'</figure><section><div class="labels"><span class="tag">'+esc(c.attribute)+'</span>'+c.id+'</div><h2>'+esc(c.name)+'</h2><p>'+esc(c.bio)+'</p><blockquote>「'+esc(c.quote)+'」</blockquote><dl>'+dl+'</dl></section></div>');
 if(!r)return;
 all('#content [data-act]').forEach(b=>b.onclick=()=>detail(c,b.dataset.act));
 $('#openChar').onclick=()=>{
   if(!passes(r,[...locks])){ $('#openChar').insertAdjacentHTML('afterend','<p role="status">現在の固定条件と異なります。作成画面で固定を解除してください。</p>');$('#openChar').disabled=true;return }
   $('#modal').close();useLook(r);switchTab('studio');
 };
}
function switchTab(t){
 tab=t;
 all('nav button').forEach(b=>b.ariaPressed=String(b.dataset.tab===t));
 $('#studio').hidden=t!=='studio';$('#atlas').hidden=t==='studio';
 if(t!=='studio'){ $('#listTitle').textContent=t==='fav'?'お気に入り':'キャラクター図鑑';list() }
 scrollTo(0,0);updateURL();
}
const ageBand=age=>age<30?'25〜29歳':age<35?'30〜34歳':'35〜40歳';
const filters={attribute:'属性',ageBand:'年齢',occupation:'職業',hair:'髪型'};
function initAtlas(){
 const cats=['',...new Set(people.map(c=>c.category))];
 $('#cats').innerHTML=cats.map(x=>btn(x,x||'すべて',x||'すべて',!x)).join('');
 $('#filters').innerHTML=Object.entries(filters).map(([k,label])=>{
 const values=k==='ageBand'?people.map(c=>ageBand(c.age)):k==='attribute'?people.slice(0,50).map(c=>c.attribute):people.map(c=>c[k]);
 return '<select id="filter-'+k+'" aria-label="'+label+'別フィルター"><option value="">すべての'+label+'</option>'+options(values)+'</select>'
 }).join('');
 $('#search').oninput=list; $('#filters').onchange=list;
 $('#cats').onclick=e=>{const b=e.target.closest('button');if(b){category=b.dataset.act;list()}};
 $('#clear').onclick=()=>{$('#search').value='';all('#filters select').forEach(s=>s.value='');category='';list()};
 $('#cards').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const id=b.closest('.card').dataset.c;
   if(b.classList.contains('like'))toggleFav(id);
   else detail(people.find(c=>c.id===id),b.dataset.id)
 };
}
function list(){
 const tokens=$('#search').value.trim().toLowerCase().split(/\s+/);
 const f=Object.fromEntries(Object.keys(filters).map(k=>[k,$('#filter-'+k).value]));
 all('#cats button').forEach(b=>b.ariaPressed=String(category===b.dataset.act));
 const results=people.filter(c=>{
  if(tab==='fav'&&!fav.has(c.id)||category&&category!==c.category)return false;
  if(f.ageBand&&ageBand(c.age)!==f.ageBand||f.hair&&c.hair!==f.hair||f.occupation&&c.occupation!==f.occupation)return false;
  if(f.attribute&&![...c.attribute.split(' × '),c.personality].includes(f.attribute)&&!(people.slice(26,42).some(x=>x.attribute===f.attribute&&x.occupation===c.occupation)))return false;
  const text=[c.id,c.name,c.name.replace(' ',''),c.attribute,c.personality,c.age+'歳',c.occupation,c.hair,c.hairColor,c.face,c.body,c.figure,c.eyeColor,c.bio,c.secret,...looks(c.id).map(x=>x.clothing)].join(' ').toLowerCase();
  return tokens.every(t=>text.includes(t))
 });
 $('#total').textContent=results.length+' 人';
 $('#cards').innerHTML=results.map(c=>{
  const rows=looks(c.id),r=rows.find(a=>a.code==='daily')||rows[0];
  return '<article class="card" data-c="'+c.id+'" style="--tone:'+c.themeColor+'"><button class="cover" data-id="'+(r?.id||'')+'">'+(r?portrait(r,true):'<span class="empty">未生成</span>')+'<span class="info"><span>'+esc(c.attribute)+'</span><b>'+esc(c.name)+'</b><small>'+c.age+'歳 ・ '+esc(c.occupation)+' ・ '+rows.length+'コーデ</small></span></button><button class="like icon" aria-label="'+esc(c.name)+'のお気に入り" aria-pressed="'+fav.has(c.id)+'">'+icon('heart')+'</button></article>'
 }).join('')||'<p class="empty">'+(tab==='fav'&&!fav.size?'ハートを押すと、ここにお気に入りが並びます。':'条件に一致するキャラクターはいません。')+'</p>';
}
function toggleFav(id){
 if(fav.has(id))fav.delete(id);else fav.add(id);
 storeLocal('fav',[...fav]);$('#favN').textContent=fav.size;$('#star').ariaPressed=String(fav.has(active?.characterId));
 if(tab!=='studio')list()
}
function updateURL(){
 const params=new URLSearchParams();
 if(active)params.set('id',active.id);
 if(manual)params.set('manual',keys.map(k=>selected[k]||'').join('|'));
 if(locks.size)params.set('lock',[...locks].join(','));
 if(comparison)params.set('compare','1');
 if(tab!=='studio')params.set('tab',tab);
 const hash='#'+params;
 if(location.hash!==hash){try{history.replaceState(null,'',hash)}catch{location.hash=hash}}
}
function restore(){
 const p=new URLSearchParams(location.hash.slice(1)),id=p.get('id')||'T001_daily';
 manual=p.has('manual');const vals=(p.get('manual')||'').split('|');
 const r=available().find(x=>x.id===id);
 selected=manual?Object.fromEntries(keys.map((k,i)=>[k,vals[i]||''])):r?props(r):{};
 locks.clear();(p.get('lock')||'').split(',').filter(k=>keys.includes(k)&&selected[k]).forEach(k=>locks.add(k));
 active=manual?(r&&passes(r,keys)?r:available().find(x=>passes(x,keys))):r;
 anchor=active;comparison=!!active&&p.get('compare')==='1';
 tab=['fav','atlas'].includes(p.get('tab'))?p.get('tab'):'studio';
 render();switchTab(tab)
}
async function copyValue(v,message){
 try{await navigator.clipboard.writeText(v);toast(message)}
 catch{const t=document.createElement('textarea');t.value=v;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();if(ok)toast(message);else{show('<h2>コピー用テキスト</h2><textarea readonly rows="8">'+esc(v)+'</textarea>');$('#content textarea').select()}}
}
function bind(){
 all('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
 $('#star').onclick=()=>toggleFav(active.characterId);
 $('#more').onclick=()=>detail(people.find(c=>c.id===active.characterId),active.id);
 $('#wear').onclick=e=>{
   const k=e.target.closest('button')?.dataset.act;if(!k)return;
   if(k==='compare'){comparison=!comparison;render()}else useLook(available().find(r=>r.id===k));
 };
 $('#art').onclick=e=>{const id=e.target.closest('button')?.dataset.zoom;if(id)show(imageRow(ready.find(r=>r.id===id),'large'),true)};
 $('#zoomBox').onclick=()=>show(portrait(active),true);
 $('#close').onclick=()=>$('#modal').close();
 $('#modal').onclick=e=>{if(e.target===$('#modal')||$('#modal').classList.contains('zoom'))$('#modal').close()};
 $('#shuffle').onclick=roll;
 $('#reset').onclick=()=>{locks.clear();choose(anchor||available()[0]);toast('選択を元に戻し、固定を解除しました')};
 $('#share').onclick=()=>{
   if(location.protocol==='file:'){
    show('<h2>選択状態を共有</h2><p>同じHTMLを持つ相手に下のコードを渡してください。受け取ったコードをここに貼り付けて開くこともできます。</p><textarea aria-label="共有コード" rows="4" id="stateCode"></textarea><div class="row"><button id="exportCode">コードをコピー</button><button id="importCode">コードを開く</button></div>');
    const code=$('#stateCode');code.value=location.hash;
    $('#exportCode').onclick=async()=>{code.select();try{await navigator.clipboard.writeText(code.value);$('#exportCode').textContent='コピーしました'}catch{if(document.execCommand('copy'))$('#exportCode').textContent='コピーしました'}};
    $('#importCode').onclick=()=>{const hash=code.value.trim().split('#').pop(),q=new URLSearchParams(hash);if((q.has('manual')&&q.get('manual').split('|').length===keys.length)||ready.some(r=>r.id===q.get('id'))){$('#modal').close();location.hash=hash}else $('#importCode').textContent='コードを確認してください'};
   }else copyValue(location.href,'共有URLをコピーしました')
 };
 $('#copy').onclick=()=>copyValue($('#prompt').value,'プロンプトをコピーしました');
 $('#save').onclick=()=>{const a=document.createElement('a');a.href=active.pic.src;a.download=active.id+'.webp';document.body.append(a);a.click();a.remove()};
 $('#information').onclick=()=>show('<h2>人妻キャラ属性図鑑</h2><p>25〜40歳の架空の既婚女性を描いたオリジナルのキャラクター資料集です。</p><h3>一枚絵をシャッフル</h3><p>表示中の絵から一巡するまで、同じ絵を抽選しません。鍵を閉じると、その項目だけを引き継いで抽選します。候補が一人に限られる場合は同じ人物の別の衣装が続きます。</p><h3>手動カスタマイズ</h3><p>選んだ条件がすべて一致したときだけ完成イラストを表示します。「未固定をクリア」で固定していない項目をまとめて「指定なし」に戻せます。絵がない設定もプロンプトにできます。</p><h3>保存と共有</h3><p>ハートで人物をこのブラウザに保存します。画像保存では表示中の一枚絵を元のWebPで保存します。見比べ中は切り替え前の衣装が対象です。リンクのアイコンで選択と固定の状態をコピーします。</p>');
 document.addEventListener('error',e=>{
  const id=e.target.dataset?.art;if(!id||broken.has(id))return;
  broken.add(id);if(active?.id===id)active=null;render();if(tab!=='studio')list();toast('画像を読み込めませんでした。'+id)
 },true);
 window.addEventListener('hashchange',restore)
}
async function start(){
 [people,outfits,photos]=window.atlasData||await Promise.all(['characters','outfits','illustrations'].map(async k=>{const res=await fetch('assets/data/'+k+'.json?v=2');if(!res.ok)throw Error(k);return res.json()}));
 if(!window.atlasData)for(const p of photos)p.src+='?v='+p.sha256.slice(0,12);
 const index=new Map(people.map(c=>[c.id,c])),images=new Map(photos.map(p=>[p.id,p]));
 allRows=outfits.map(o=>({...index.get(o.characterId),...o,pic:images.get(o.id)}));
 ready=allRows.filter(r=>r.pic);
 $('#stats').textContent='全 '+people.length+' 人　・　完成イラスト '+ready.length+' 枚';
 setupPicks();initAtlas();bind();restore();
}
start().catch(e=>{console.error(e);$('#error').hidden=false;$('#error').textContent='データを読み込めませんでした。配布版HTMLか、HTTPサーバーから開いてください。';$('#studio').hidden=true});
