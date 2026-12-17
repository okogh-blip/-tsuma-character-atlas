// 静的配信・公開版（--live）・単体HTML（パスを指定）の動作確認
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),http=require('node:http');
const live=process.argv[2]==='--live',single=!live&&process.argv[2];
const root=path.resolve(__dirname,'..'),base='/-tsuma-character-atlas/';
const mime={'.css':'text/css','.webp':'image/webp','.html':'text/html','.json':'application/json','.js':'text/javascript'};
const server=http.createServer((req,res)=>{
 if(single&&req.url==='/single.html'){res.setHeader('Content-Type','text/html');fs.createReadStream(path.resolve(single)).pipe(res);return}
 const file=path.resolve(root,req.url.split('?')[0].slice(base.length)||'index.html');
 if(!req.url.startsWith(base)||!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404).end();return}
 res.setHeader('Content-Type',mime[path.extname(file)]||'text/plain');fs.createReadStream(file).pipe(res)
});
(async()=>{
 if(!live)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home=live?'https://okogh-blip.github.io'+base:'http://127.0.0.1:'+server.address().port+base;
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 const errors=[];
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',acceptDownloads:true});
  const p=await context.newPage();p.setDefaultTimeout(live?24000:8000);p.on('pageerror',e=>errors.push(String(e)));
  // Favourites saved by the previous version are kept.
  await context.addInitScript(()=>{if(!sessionStorage.seen){sessionStorage.seen=1;localStorage.setItem('tsuma1.fav','["T002","T100"]')}});
  await p.goto(home);await p.waitForSelector('.card');
  const data=k=>JSON.parse(fs.readFileSync(path.join(root,'assets/data/'+k+'.json')));
  const total=data('characters').length,pictures=data('illustrations').length;
  assert.equal(await p.locator('.card').count(),total);
  assert.equal(await p.evaluate(()=>rows.length),pictures);

  const failed=await p.evaluate(async()=>{
   const failed=[];
   for(let i=0;i<photos.length;i+=6)await Promise.all(photos.slice(i,i+6).map(async q=>{
    try{
     const bytes=await(await fetch(q.src)).arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',bytes);
     if([...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')!==q.sha256)throw Error('hash');
     const img=await createImageBitmap(new Blob([bytes]));
     if(img.width!==q.width||img.height!==q.height)throw Error('size');img.close();
    }catch(e){failed.push([q.id,String(e)])}
   }));
   return failed;
  });
  assert.deepEqual(failed,[]);console.log('Pictures:',pictures);

  // Every card opens, and every outfit tab shows its own picture and prompt.
  assert.equal(await p.evaluate(async()=>{
   let seen=new Set();
   for(const id of people.map(c=>c.id)){
    document.querySelector(`.card[data-c="${id}"] .cover`).click();
    for(const t of $('tabs').children){t.click();if(!$('detailImage').src.endsWith(shown.pic.src)||$('prompt').value!==shown.prompt)throw Error(shown.id);seen.add(shown.id)}
    $('detail').close();await new Promise(r=>setTimeout(r,5));
   }
   return seen.size;
  }),pictures);

  // Search, filters and outfits.
  await p.waitForTimeout(100);
  await p.fill('#search','水野');assert.equal(await p.locator('.card').count(),1);
  await p.fill('#search','存在しない言葉');assert.equal(await p.locator('.card').count(),0);
  await p.tap('.empty button');assert.equal(await p.locator('.card').count(),total);
  await p.tap('#filterOpen');let ages=0;
  for(const band of ['25〜29歳','30〜34歳','35〜40歳']){await p.selectOption('#filter-ageBand',band);ages+=await p.locator('.card').count()}
  assert.equal(ages,total);
  await p.tap('#clear');
  for(const k of ['occupation','hair','attribute']){await p.selectOption('#filter-'+k,{index:3});const n=await p.locator('.card').count();assert(n>0&&n<total,k);await p.tap('#clear')}
  await p.selectOption('#filter-occupation','看護師');await p.tap('#filterDone');
  await p.tap('#applied .chip');assert.equal(await p.locator('.card').count(),total);
  for(const code of ['home','dress','work','daily']){await p.selectOption('#listWear',code);assert(await p.evaluate(c=>[...document.querySelectorAll('.figure img')].every(i=>rows.some(r=>r.code===c&&i.src.endsWith(r.pic.src))),code))}
  await p.tap('[data-look=face]');assert.equal(await p.locator('.figure .crop').count(),total);await p.tap('[data-look=body]');

  // Next/previous, the back gesture and favourites.
  await p.locator('.cover').nth(4).tap();await p.tap('#nextChar');assert.match(await p.innerText('#detailMeta'),/^No\.006/);
  await p.tap('#detailStar');await p.goBack();await p.waitForTimeout(200);
  assert(!(await p.evaluate(()=>$('detail').open))&&await p.isVisible('#atlas'));
  await p.tap('[data-tab=fav]');assert.equal(await p.locator('.card').count(),3);
  await p.locator('.like').first().tap();assert.equal(await p.locator('.card').count(),2);

  // Shuffle screen.
  await p.tap('[data-tab=atlas]');await p.tap('.card[data-c=T010] .cover');await p.tap('#openStudio');await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>active.characterId),'T010');assert(await p.isVisible('#studio'));
  const cycle=await p.evaluate(()=>{
   rounds.clear();upcoming=null;const dealt=[active];
   for(let i=1;i<rows.length;i++){shuffle();dealt.push(active)}
   return {distinct:new Set(dealt.map(r=>r.id)).size,samePerson:dealt.filter((r,i)=>i&&r.characterId===dealt[i-1].characterId).length};
  });
  assert.equal(cycle.distinct,pictures);assert.equal(cycle.samePerson,0);
  const before=await p.evaluate(()=>active.id);await p.tap('#shuffle');assert.notEqual(await p.evaluate(()=>active.id),before);
  await p.tap('#undo');assert.equal(await p.evaluate(()=>active.id),before);
  // Every value of every condition leads to a finished picture, and fixed ones hold.
  assert.deepEqual(await p.evaluate(()=>{
   const bad=[];
   for(const k of keys){
    for(const v of new Set(rows.map(r=>r[k]))){pickValue(k,v);if(active[k]!==v||$('poster').textContent)bad.push([k,v])}
    const pool=rows.filter(r=>r[k]===active[k]),ids=new Set([active.id]),value=active[k];
    locks.add(k);rounds.clear();upcoming=null;render();
    for(let i=1;i<pool.length;i++){shuffle();ids.add(active.id);if(active[k]!==value)bad.push(k)}
    if(ids.size!==pool.length)bad.push(k+' round');
    for(const j of keys)if(j!==k)for(const r of pool.slice(0,6)){pickValue(j,r[j]);if(active[k]!==value||active[j]!==r[j])bad.push([k,j])}
    locks.clear();
   }
   render();return bad;
  }),[]);
  await p.tap('.lock');await p.locator('.pick-open').nth(2).tap();
  assert(await p.locator('.option').count()>0);await p.locator('.option[aria-pressed=false]').first().tap();await p.waitForTimeout(150);
  assert(!(await p.evaluate(()=>$('picker').open)));await p.tap('#unlockAll');
  await p.tap('#compare');assert.equal(await p.locator('.frame img').count(),4);await p.tap('#wear button:nth-child(1)');assert.equal(await p.evaluate(()=>active.code),'home');
  // No control may move, whatever the picture, its text or its size.
  for(const [width,height] of [[390,844],[820,1106],[1440,900]]){
   await p.setViewportSize({width,height});
   assert.deepEqual(await p.evaluate(()=>{
    const spots=[];
    for(const r of rows)for(const pair of [false,true]){
     setComparing(pair);choose(r);
     [...$('wear').children,...document.querySelectorAll('#poster,#compare,#wearLock,#attribute,#name,#meta,#bio,.pick,#hint,#save,#undo,#shuffle,#more')].forEach((e,i)=>{
      const b=e.getBoundingClientRect();(spots[i]??={name:e.id||e.textContent,at:new Set()}).at.add([b.x,b.y,b.width,b.height].map(Math.round).join());
     });
    }
    setComparing(false);render();
    return spots.filter(s=>s.at.size>1).map(s=>s.name);
   }),[],'moved at '+width);
  }
  await p.setViewportSize({width:390,height:844});
  // The outfit lock keeps the outfit, or the side-by-side view, while people change.
  assert.deepEqual(await p.evaluate(()=>{
   const bad=[];
   for(const code of Object.keys(roles)){
    locks.clear();setComparing(false);choose(rows.find(r=>r.code===code));rounds.clear();upcoming=null;
    $('wearLock').click();
    const total=rows.filter(r=>r.code===code).length,seen=new Set([active.id]);
    for(let i=1;i<total;i++){$('shuffle').click();seen.add(active.id);if(active.code!==code||comparing)bad.push(code)}
    if(seen.size!==total)bad.push([code,seen.size]);
    const badges=[...document.querySelectorAll('.stage-actions .badge')].map(b=>b.parentNode.textContent);if(badges.join()!==roles[code])bad.push(badges);
    $('compare').click();let last=active.characterId;
    for(let i=0;i<20;i++){$('shuffle').click();if(!comparing||document.querySelectorAll('.frame').length!==4||active.characterId===last)bad.push('compare '+code);last=active.characterId}
    if(document.querySelector('.stage-actions .badge').parentNode.id!=='compare'||!location.hash.includes('compare=1')||!location.hash.includes('lock=code'))bad.push('mark');
    $('unlockAll').click();$('shuffle').click();if(comparing)bad.push('released');
   }
   return bad;
  }),[]);
  await p.tap('#lens');await p.waitForSelector('#poster .crop');await p.tap('#lens');
  const [download]=await Promise.all([p.waitForEvent('download'),p.tap('#save')]);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(await download.path())).digest('hex'),await p.evaluate(()=>active.pic.sha256));
  await p.tap('#more');const id=await p.evaluate(()=>active.id);
  if(!live){
   await context.grantPermissions(['clipboard-write','clipboard-read']);const clip=()=>p.evaluate(()=>navigator.clipboard.readText());
   await p.tap('#copy');assert.equal(await clip(),await p.inputValue('#prompt'));
   await p.tap('#detailShare');assert((await clip()).includes('#id='+id));
  }
  await p.tap('#detail [data-close]');await p.waitForTimeout(150);

  // Links, including those made by the previous version.
  for(const [hash,want] of [['#id=T020_dress&lock=age',{id:'T020_dress',lock:'ageBand'}],['#manual=|52|||||||||&lock=scene',{lock:'code'}],
   ['#manual=清楚で上品|32|ハーフアップ|ダークブラウン|茶|卵型|華奢|パールピアス|微笑み|自宅|',{id:'T001_home'}]]){
   const q=await context.newPage();q.on('pageerror',e=>errors.push(String(e)));await q.goto(home+encodeURI(hash));await q.waitForSelector('#poster img');
   const got=await q.evaluate(()=>({id:active.id,locks:[...locks],studio:!$('studio').hidden}));assert(got.studio);
   if(want.id)assert.equal(got.id,want.id);if(want.lock)assert(got.locks.includes(want.lock));await q.close();
  }
  await p.reload();await p.waitForSelector('#poster img');assert.equal(await p.evaluate(()=>active.id),id);
  for(const width of [320,360,390,430,768,820,1024,1366]){
   await p.setViewportSize({width,height:844});
   for(const t of ['studio','atlas']){await p.tap('[data-tab='+t+']');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),t+' '+width)}
  }
  if(single){
   const q=await browser.newPage();q.on('pageerror',e=>errors.push(e.message));await q.goto(new URL('/single.html',home).href);await q.context().setOffline(true);
   await q.click('[data-tab=studio]');await q.click('#shuffle');await q.waitForTimeout(300);await q.evaluate(()=>document.querySelector('#poster img').decode());console.log('Offline OK');
  }
  assert.deepEqual(errors,[]);console.log('UI checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{if(!live)server.close()});
