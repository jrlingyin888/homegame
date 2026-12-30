// Build using node tools/moving-demo.cjs. Run in an isolated offline context.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const mobile=process.env.TOUCH_TOWN==='1',demo=process.env.DEMO==='1';
const file=demo?'本地试玩/小满搬新家.html':'小满的生活小镇.html';
const url=pathToFileURL(path.resolve(__dirname,'../release/'+file)).href;
const key='xiaoman.courtyard.2d.v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 try{
  const p=await browser.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1240,height:796}});
  p.setDefaultTimeout(27000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const shot=async n=>{if(process.env.SCREENSHOT_DIR){
    await p.waitForTimeout(460);
    await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(mobile?'touch-':'')+n+'.jpg'),quality:91});
  }};
  const click=s=>mobile?p.tap(s):p.click(s),hh=c=>click('#household[open] [data-hh="'+c+'"]');
  const tool=c=>click('#routes [data-tool="'+c+'"]');
  const level=n=>click('#stage [data-level="'+n+'"]');
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  async function start(){
    await p.goto(url);await click('[data-tool=start]');await p.waitForSelector('#yard[data-character=blender]');
  }
  await start();
  if(!demo){
    await tool('houses');assert.ok(await p.isDisabled('[data-hh="ask:mint"]'));await hh('close');
    await p.evaluate(k=>{
      const a=JSON.parse(localStorage.getItem(k));a.coins=308;
      a.life.full=a.life.water=100;a.life.minute=465;
      a.life.estate={funds:300,owned:['bunny','sea','morn','rose','house','dawn','oak'],placed:{doll1:'bunny',seat1:'sea'},
       found:[],done:[],family:[],waste:{bin:['scrap','scrap','scrap','scrap'],bag:[],loads:[0,1,2],round:0,cleared:0}};
      localStorage.setItem(k,JSON.stringify(a));
    },key);
    await p.reload();await p.waitForSelector('#yard[data-character=blender]');
  }
  await tool('walk-homeBin');await p.waitForSelector('[data-hh=tie]');await shot('full-bin');
  await hh('tie');await shot('points');await hh('walk:greenDepot');
  await p.waitForSelector('#yard[data-motion=walking][data-target=greenDepot]');await shot('walking');
  await hh('drop:greenDepot');await hh('close');
  await p.waitForSelector('#yard[data-collection=morning]');await shot('morning');
  if(!demo){
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).life.minute>=480,key);
    assert.equal((await read()).life.estate.waste.cleared,7);
    await shot('clean');
  }
  await click('button[data-area=home]');await tool('houses');await shot('shop');
  const keys=demo?['peach']:['mint','peach','sky'];
  let cash=300;
  for(const id of keys){
    await hh('ask:'+id);await hh('buy:'+id);await p.waitForSelector('#yard[data-house="'+id+'"]');
    cash-=({mint:48,peach:88,sky:128})[id];
    if(!demo)assert.equal((await read()).life.estate.funds,cash);
    await shot(id+'-home');
    await tool('furnish');await click('[data-arrange=room-2]');await click('[data-piece=bunny]');await shot(id+'-edit');await click('[data-arrange=save]');
    if(!demo)assert.equal((await read()).life.estate.layout.bunny.floor,2);
    await level(2);await shot(id+'-second');await level(3);
    await tool('walk-secretRoom');await p.waitForSelector('#house-tour[open][data-inside=true]');
    await click('[data-tour=enter]');await p.waitForTimeout(1480);await shot(id+'-room');await click('[data-tour=close]');
    await level(1);await tool('houses');
    console.log(id,'settled, decorated and visited special room');
  }
  await hh('ask:start');await hh('move:start');
  if(!demo)assert.equal((await read()).life.estate.placed.doll1,'bunny');
  await tool('walk-homeBin');await hh('check:bunny');await hh('discard:bunny');await shot('recover');await hh('restore:bunny');
  await hh('check:sea');await hh('discard:sea');await hh('tie');await hh('walk:marketDepot');
  await hh('drop:marketDepot');await hh('close');await shot('market');
  if(!demo){
    const e=(await read()).life.estate;
    assert.ok(!e.owned.includes('sea')&&e.owned.includes('bunny'));
    assert.deepEqual(e.waste.loads,[0,0,1]);
    await p.reload();await p.waitForSelector('#yard[data-character=blender]');
    assert.deepEqual((await read()).life.estate,e);
    await tool('houses');await hh('ask:mint');await hh('move:mint');
    assert.equal((await read()).life.estate.funds,cash);
    await tool('walk-homeBin');await hh('check:rose');await hh('discard:rose');await hh('tie');
    await hh('walk:groveDepot');await hh('drop:groveDepot');await hh('close');await shot('grove');
    assert.deepEqual((await read()).life.estate.waste.loads,[0,1,1]);
  }else assert.equal(await read(),null);
  await click('button[data-area=home]');await tool('parents');await click('[data-visit=parentsDoor]');
  await p.waitForSelector('#yard[data-target=parentsDoor][data-motion=idle]');await shot('parents');
  await p.waitForTimeout(2230);await shot('parents2');
  assert.deepEqual(errors,[]);
  console.log(demo?'Isolated furnished demo OK':'Purchases, travel, all 3 drops, collection, restoration and zero-cost return OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
