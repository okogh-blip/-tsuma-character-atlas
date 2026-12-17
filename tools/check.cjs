const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'..');
fs.mkdirSync('../scratch',{recursive:true});
const mime={'.css':'text/css','.webp':'image/webp','.html':'text/html','.json':'application/json','.js':'text/javascript'};
const server=http.createServer((req,res)=>{
 if(process.argv[2] && req.url==='/single.html'){res.setHeader('Content-Type','text/html');fs.createReadStream(path.resolve(process.argv[2])).pipe(res);return}
 const file=path.resolve(root,req.url.slice('/tsuma-character-atlas/'.length)||'index.html');
 if(!file.startsWith(root+'/')||!fs.existsSync(file)||!req.url.startsWith('/tsuma-character-atlas/')){res.writeHead(404).end();return}
 res.setHeader('Content-Type',mime[path.extname(file)]||'text/plain');fs.createReadStream(file).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/tsuma-character-atlas/';
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1360,height:960},acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>{errors.push(String(e));console.log(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});await p.goto(home);p.setDefaultTimeout(5000);await p.waitForSelector('#lens');
 await p.waitForTimeout(400);await p.screenshot({path:'../scratch/desktop.png',fullPage:true});
 const count=await p.evaluate(()=>ready.length);
 console.log('Ready:',count);
 assert.equal(await p.locator('#picks select').count(),11);
 const loaded=await p.evaluate(async()=>{
  let loaded=0,failed=[];
  for(let i=0;i<ready.length;i+=24)await Promise.all(ready.slice(i,i+24).map(async r=>{const img=new Image;img.src=r.pic.src;try{await img.decode();if(img.naturalWidth!==r.pic.width||img.naturalHeight!==r.pic.height)throw Error();loaded++}catch{failed.push(r.id)}}));
  return {loaded,failed}
 });
 console.log(loaded);assert.equal(loaded.failed.length,0);
 const downloadPromise=p.waitForEvent('download');await p.click('#save');const download=await downloadPromise;
 const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 assert.equal(hash(await download.path()),hash('assets/images/characters/T001_daily.webp'));
 await p.click('#lens');await p.screenshot({path:'../scratch/lens.png'});await p.click('#close');
 await p.click('[data-act="compare"]');await p.waitForTimeout(300);await p.screenshot({path:'../scratch/compare.png'});assert.equal(await p.locator('#art img').count(),3);
 await p.click('[data-act="T001_home"]');assert.equal(await p.inputValue('#p-scene'),'自宅');
 await p.click('#star');await p.click('[data-tab=fav]');assert.equal(await p.locator('.card').count(),1);
 await p.click('.cover');await p.click('#openChar');
 await p.click('[data-lock=age]');const age=await p.inputValue('#p-age');
 await p.click('#shuffle');assert.equal(await p.inputValue('#p-age'),age);
 await p.reload();await p.waitForSelector('#lens');assert.equal(await p.inputValue('#p-age'),age);assert(await p.locator('#p-age').isDisabled());
 await p.click('#unset');
 assert.equal(await p.inputValue('#p-age'),age);assert.equal(await p.inputValue('#p-hair'),'');
 await p.click('#reset');await p.selectOption('#p-age',{index:1});await p.selectOption('#p-clothing','くすみピンクのカシュクールワンピース');
 assert.equal(await p.locator('#art img').count(),0);
 await p.click('[data-lock=age]');await p.click('[data-lock=clothing]');assert(await p.isDisabled('#shuffle'));
 await p.reload();await p.waitForSelector('#art .empty');assert(await p.isDisabled('#shuffle'));
 await p.click('#reset');
 await p.click('[data-tab=atlas]');await p.waitForTimeout(550);await p.screenshot({path:'../scratch/atlas.png'});await p.fill('#search','水野');assert.equal(await p.locator('.card').count(),1);
 await p.click('#clear');await p.selectOption('#filter-decade','50代');assert(await p.locator('.card').count()>0);
 await p.click('#clear');await p.selectOption('#filter-occupation','看護師');assert(await p.locator('.card').count()>0);
 await p.click('#clear');await p.selectOption('#filter-hair','ショート');assert(await p.locator('.card').count()>0);
 await p.click('#clear');await p.selectOption('#filter-attribute','甘え上手');assert(await p.locator('.card').count()>0);
 await p.click('#clear');await p.click('[data-tab=studio]');await p.click('#dark');await p.screenshot({path:'../scratch/night.png'});await p.click('#dark');
 await p.context().grantPermissions(['clipboard-write','clipboard-read']);
 await p.click('#generator summary');await p.click('#copy');assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),await p.inputValue('#prompt'));
 await p.click('#share');assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),p.url());
 const locksTest=await p.evaluate(()=>{
   const failures=[];
   for(const key of keys){
    locks.clear();rounds.clear();choose(ready[0]);locks.add(key);const start=selected[key],pool=eligible(),ids=new Set([active.id]);
    for(let i=1;i<pool.length;i++){
      roll();ids.add(active.id);if(selected[key]!==start)failures.push(key)
    }
    if(ids.size!==pool.length)failures.push(key+' length');
   }
   locks.clear();rounds.clear();choose(ready[0]);return failures;
 });
 assert.deepEqual(locksTest,[]);console.log('Locks and clipboard OK');
 const cycle=await p.evaluate(()=>{
   rounds.clear();const results=[active];let mismatch=0;
   for(let i=1;i<=ready.length;i++){
    roll();results.push(active);
    if(keys.some(k=>document.querySelector('#p-'+k).value!==String(active[k]))||!document.querySelector('#art img').src.endsWith(active.pic.src))mismatch++;
   }
   const adjacent=key=>results.filter((r,i)=>i&&r[key]===results[i-1][key]).length;
   return {distinct:new Set(results.slice(0,-1).map(r=>r.id)).size,samePerson:adjacent('characterId'),sameHair:adjacent('hair'),sameType:adjacent('type'),mismatch}
 });
 console.log(cycle);assert.equal(cycle.distinct,count);assert.equal(cycle.samePerson,0);assert.equal(cycle.mismatch,0);
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 mobile.on('pageerror',e=>errors.push(String(e)));await mobile.goto(home);await mobile.waitForSelector('#lens');await mobile.waitForTimeout(350);
 await mobile.screenshot({path:'../scratch/mobile.png',fullPage:true});
 for(const width of [390,320,430,768,900,1024]){
  await mobile.setViewportSize({width,height:844});
  for(const t of ['studio','atlas']){
   await mobile.tap('[data-tab='+t+']');
   assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+t+' '+width);
  }
 }
 await mobile.setViewportSize({width:390,height:844});await mobile.tap('[data-tab=studio]');await mobile.tap('#shuffle');await mobile.tap('#lens');await mobile.tap('#close');await mobile.tap('#more');await mobile.tap('#close');
 if(process.argv[2]){
  const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(new URL('/single.html',home).href);await page.context().setOffline(true);await page.waitForSelector('#lens',{timeout:7000});
  await page.click('#shuffle');await page.evaluate(()=>document.querySelector('#art img').decode());console.log('Offline OK');
 }
 assert.deepEqual(errors,[]);console.log('UI checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
