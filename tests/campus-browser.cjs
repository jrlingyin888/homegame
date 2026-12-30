// Play through the shipped controls in both Three.js and the touch fallback.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const townControls=require('./town-controls.cjs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=process.env.TOWN_URL||pathToFileURL(path.join(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1',touch=process.env.TOUCH_TOWN==='1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1360,height:840},hasTouch:touch,offline:!process.env.TOWN_URL,reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',e=>{if(!touch&&e.text().includes('场景载入失败'))errors.push(e.text())});
 await p.addInitScript(t=>{
   if(t){
     const get=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(k,...args){return k.includes('webgl')?null:get.call(this,k,...args)};
   }
 },touch);
 p.setDefaultTimeout(14000);
 const townClock=await require('./town-clock.cjs')(p);
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const click=townControls(p,touch);
 const tool=id=>click('[data-tool="'+id+'"]');
 const area=id=>click('button[data-area="'+id+'"]');
 const panel=id=>p.waitForSelector('#interact[data-object="'+id+'"]:visible');
 const visit=async id=>{await click('[data-visit="'+id+'"]');await panel(id);};
 const play=(id,n)=>click('#interact [data-v-action="story:'+id+':'+n+'"]');
 const launch=async id=>{
   await tool('journeys');await click('#book [data-tool="startStory-'+id+'"]');
   await p.waitForSelector('#interact [data-story="'+id+'"]:visible');
 };
 const next=async (id,where)=>{
   await click('#interact [data-tool="startStory-'+id+'"]');await panel(where);
 };
 const close=()=>click('[data-world-close]');
 const lunch='#interact [data-world-action="eat:lunch"]';
 const sleep=async()=>{
   const day=(await read()).day;
   await area('home');await visit('bedroom');await townClock.tomorrow();
   assert.equal((await read()).day,day+1);await close();
 };
 const breakfast=async portions=>{
   await area('home');await visit('kitchen');
   await click('#interact [data-world-action="meal:plainRice"]');
   const pick=id=>click('#interact [data-v-action="'+id+'"]');
   await pick('cook:plainRice');
   for(let i=0;i<3;i++){if(i===2)await townClock.cooked();await pick('take');await pick('use');}
   await click('#interact [data-world-action="walk:table"]');await panel('table');
   await pick('taste:plainRice:'+portions);
   assert.equal((await read()).life.portions.plainRice,2-portions);await close();
 };
 const shot=async name=>{
   if(!process.env.SCREENSHOT_DIR)return;
   await p.waitForTimeout(300);
   await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(touch?'mob-':'desk-')+name+'.png')});
 };
 try{
   await p.goto(url);await tool('start');
   if(!touch)await click('button[data-pace=run]');
   assert.equal(await p.locator('#yard').isVisible(),!touch,errors.join());
   await visit('kitchen');
   await click('#interact [data-tool=boilWater]');
   for(const id of ['fillKettle','boil','fillFlask','pour','drink'])await click('#book [data-water-step="'+id+'"]');
   await click('#book [data-tool=close]');
   await breakfast(2);
   await area('street');await shot('street');
   assert.equal(await p.locator('[data-visit="duoduoHome"]').count(),1);
   await visit('duoduoHome');await shot('friend');await play('visit',1);await play('visit',2);
   assert.equal((await read()).journal.box,1);
   await close();await tool('locations');
   assert.equal(await p.locator('#book .illustrated-map button').count(),9);await shot('map');
   await click('#book [data-tool="rooms"]');
   assert.equal(await p.locator('#book .illustrated-map button').count(),6);
   await shot('rooms');await click('#book .illustrated-map [data-tool="walk-musicRoom"]');
   await panel('musicRoom');await shot('musicRoom');
   for(const n of [2,1,3])await play('music',n);
   assert.equal((await read()).journal.tune,'213');await close();
   await area('school');await panel('school');await shot('class');
   await play('duty',2);await close();await visit('canteen');
   assert.equal(await p.locator(lunch).count(),0,'no free lunch before the class harvest');
   await play('canteen',1);await play('canteen',2);await close();
   await visit('greenhouse');await play('garden',1);await play('garden',2);
   assert.equal((await read()).journal.watered,1);await close();
   await visit('track');await shot('track');await close();
   if(!touch){
     await tool('showCampus');await shot('campus');
     assert.equal(await p.locator('#yard').getAttribute('data-view'),'campus');
   }
   await visit('bridge');await shot('bridge');await close();
   await tool('journeys');await shot('ideas');
   assert.equal(await p.locator('#book .day-idea').count(),12);
   await click('#book [data-tool="startStory-savings"]');
   await panel('home');await play('savings',1);assert.equal((await read()).journal.bank,1);
   await close();await launch('umbrella');await play('umbrella',1);
   await next('umbrella','library');await play('umbrella',2);
   await next('umbrella','bridge');await shot('rain');await play('umbrella',3);
   await next('umbrella','duoduoHome');await play('umbrella',5);
   await p.reload();assert.equal((await read()).journal.ending,2);
   await sleep();
   assert.equal((await read()).journal.garden,2);
   await launch('umbrella');
   assert.match(await p.locator('#interact').innerText(),/蜗牛/);
   await close();await area('school');await panel('school');await close();
   await visit('greenhouse');await play('garden',2);await close();
   if((await read()).life.full<50)await breakfast(1);
   await sleep();
   assert.equal((await read()).journal.garden,3);
   await area('school');await panel('school');await close();
   await visit('greenhouse');await play('garden',3);await close();
   assert.equal((await read()).journal.lunch,1);
   await visit('canteen');await shot('lunch');await click(lunch);
   const fed=await read();
   assert.equal(fed.life.eaten,1);assert.equal(fed.journal.lunch,0);
   assert.equal(await p.locator(lunch).count(),0,'one class harvest provides one lunch');
   await close();
   if(!touch)await tool('resetView');
   await shot('panorama');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);
   console.log('Campus, cottage, room map, savings, lunch, classroom, story resumption and next day OK.',touch?'touch':'desktop');
 }catch(e){
   console.error(errors,await p.locator('body').innerText().then(s=>s.slice(0,1100)).catch(()=>''));await shot('failure');throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
