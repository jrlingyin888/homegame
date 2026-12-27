// The entire shopping trip starts without earned coins and finishes with a
// portable backup restored in a new browser profile.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const goods=require('../school/goods.js');
const key='xiaoman.courtyard.2d.v1',touch=process.env.TOUCH_TOWN==='1';
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 let p;
 const errors=[];
 const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const click=s=>touch?p.locator(s).first().tap():p.locator(s).first().click();
 const shop=id=>click('#boutique[open] [data-shop="'+id+'"]');
 const arrange=id=>click('[data-arrange="'+id+'"]');
 const mall=id=>click('[data-mall="'+id+'"]');
 const tool=id=>click('[data-tool="'+id+'"]:visible');
 const shot=async id=>{
   if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
     'shops-'+(touch?'touch-':'desktop-')+id+'.jpg')});
 };
 async function start(){
   p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:800},
     hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
   p.setDefaultTimeout(18000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.on('console',m=>{if(/无法穿上|换用平面/.test(m.text()))errors.push(m.text().slice(0,150))});
   await p.goto(url,{timeout:90000});await tool('start');
   await p.waitForSelector('#yard[data-character=blender]');
 }
 async function buy(store,id){
   await mall('guide');await click('[data-mall-shop="'+store+'"]');
   await p.waitForSelector('#mall[data-store="'+store+'"] [data-mall-item="'+id+'"]');
   assert.equal(await p.locator('#boutique[open]').count(),0);
   await click('[data-mall-item="'+id+'"]');
   await p.waitForSelector('#boutique[open] [data-product="'+id+'"]');await shot(store);
   await shop('buy:'+id);await p.waitForSelector('.shop-news:not(:empty)');
   assert.ok((await read()).life.estate.owned.includes(id)||goods.get(id).food);
 }
 try{
   await start();await tool('work');
   await shot('work');
   for(const job of goods.jobs){
     await shop('job:'+job.id);
     const order=goods.order(job.id,1);
     if(job.id==='laundry'){
       await shop('pick:'+order[1]);assert.equal((await read()).coins,8);
       if(!touch){
         const b=await p.locator('[data-shop="pick:'+order[0]+'"]').boundingBox();
         const drop=await p.locator('.job-box').boundingBox();
         await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();
         await p.mouse.move(drop.x+drop.width/2,drop.y+20,{steps:8});await p.mouse.up();
         assert.equal(await p.locator('.job-ticket .right').count(),1);
         order.shift();
       }
     }
     if(job.id==='flowers')await shot('job');
     for(const i of order)await shop('pick:'+i);
     assert.ok((await read()).life.estate.done.includes(job.id));
   }
   assert.equal((await read()).coins,44);await shop('mall');await p.waitForSelector('#mall[data-ready="3d"]');
   await buy('value','clock');await shop('close');
   await buy('toys','bunny');await shop('use:bunny');
   await arrange('room-2');await arrange('bring');await arrange('left');await shot('placed');await arrange('save');
   assert.equal((await read()).life.estate.layout.bunny.floor,2);
   await tool('mall');await p.waitForSelector('#mall[data-ready="3d"]');
   await buy('jewels','pearl');await shop('use:pearl');
   assert.equal((await read()).life.outfit.design.scarf.id,'pearl');
   await buy('bags','bamboo');await shop('use:bamboo');
   assert.equal((await read()).life.outfit.design.bag.name,'竹叶熊猫');
   await buy('bakery','breakfast');await shop('close');
   assert.equal((await read()).life.estate.funds,1);
   assert.equal((await read()).bag.milk,1);
   await mall('home');await shop('floor:1');await shop('home:1');
   await click('[data-piece=clock]');await arrange('save');
   await p.waitForSelector('#mall',{state:'detached'});
   await click('[data-level="3"]');await tool('stars');
   await click('[data-star=moon]');await click('#st-aim');await p.waitForTimeout(650);
   await click('#st-record:text-is("放大观察")');await p.waitForTimeout(650);await shot('moon');
   await click('#st-record:text-is("记入手记")');await click('#st-back');
   const state=await read();
   assert.deepEqual(state.life.estate.found,['moon']);
   assert.deepEqual(state.life.estate.placed,{});
   assert.equal(state.life.estate.layout.clock.floor,1);
   assert.equal(state.life.estate.layout.bunny.yaw,Math.PI/4);
   await tool('settings');
   const [dl]=await Promise.all([p.waitForEvent('download'),click('[data-act=exportSave]')]);
   const backup=await fs.readFile(await dl.path());
   assert.ok(JSON.parse(backup).school.custom.some(b=>b.name==='竹叶熊猫'));
   await p.close();await start();await tool('settings');
   const [file]=await Promise.all([p.waitForEvent('filechooser'),click('[data-act=importSave]')]);
   await file.setFiles({name:'百货.json',mimeType:'application/json',buffer:backup});
   await click('[data-act=confirmImport]');await p.reload({timeout:80000});
   await p.waitForSelector('#yard[data-character=blender][data-bag="竹叶熊猫"]');
   assert.deepEqual((await read()).life.estate,state.life.estate);
   await click('#town-outfit');await click('#wardrobe [data-fashion]');
   await p.frameLocator('#fashion-frame').locator('body[data-ready=yes]:not(.flat)').waitFor();
   await shot('necklace');assert.deepEqual(errors,[]);
   console.log(touch?'Touch':'Desktop','4 jobs, shopping, outfit, placement, telescope, export and restore passed');
 }catch(error){
   if(p&&!p.isClosed())await shot('failure');throw error;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
