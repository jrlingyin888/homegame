// Trial migration and the full outfit -> rack -> backup -> another device loop.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1';
const townKey='xiaoman.courtyard.2d.v1',bagKey='xiaoman.school.bags.v1';
const {extraKeys,favorites,accessory}=require('../school/fashion/catalog.js');
const closet=require('../school/fashion/closet.js');
const Shelf=require('../school/shelf.js');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  let p;
  const errors=[];
  const click=async(sel,frame=p)=>touch?frame.locator(sel).tap():frame.locator(sel).click();
  const f=()=>p.frameLocator('#fashion-frame'),tap=sel=>click(sel,f());
  const life=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).life,townKey);
  const bags=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),bagKey);
  const look=()=>f().locator('body').evaluate(()=>window.fitting.look);
  const settings=()=>click('[data-tool=settings]:visible');
  const shot=async id=>{
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
      'accessories-'+(touch?'touch-':'desktop-')+id+'.jpg')});
  };
  async function town(){
    p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1300,height:843},
      hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
    p.setDefaultTimeout(25000);
    p.on('pageerror',err=>errors.push(err.message));
    p.on('console',msg=>{if(/无法穿上|换用平面/.test(msg.text()))errors.push(msg.text().slice(0,180))});
    await p.goto(url,{timeout:85000});await click('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender][data-bike=parked]');
  }
  async function open(){
    await click('#town-outfit');await click('#wardrobe [data-fashion]');
    await f().locator('body[data-ready=yes]:not(.flat)').waitFor();
  }
  async function importFile(root,sel,buffer){
    const [file]=await Promise.all([p.waitForEvent('filechooser'),click(sel,root)]);
    await file.setFiles({name:'小满.json',mimeType:'application/json',buffer});
  }
  async function closeWith(sel){
    await tap(sel);await p.waitForSelector('#fashion-frame',{state:'detached'});
  }
  async function collect(name,single=false){
    await tap('#save');
    if(single)await tap('[data-collect=pieces]');
    await f().locator('#collectName').fill(name);await tap('#confirmSave');
    await f().locator('#collect').waitFor({state:'hidden'});
  }
  try{
    await town();await open();await shot('start');
    if(!touch){
      const {x,y,width,height}=await f().locator('#stage').boundingBox();
      const left=x+width/2-125,mid=y+height/2;
      await p.mouse.move(left,mid);await p.mouse.down();
      await p.mouse.move(left+250,mid,{steps:7});await p.mouse.up();
      await f().locator('#bag span').filter({hasText:'看正面'}).waitFor();
      await tap('#bag');await f().locator('#bag span').filter({hasText:'看书包'}).waitFor();
    }
    for(const [i,theme] of favorites.entries()){
      await tap('#setlist [data-set="'+(i+9)+'"]');
      assert.deepEqual(await look(),closet.design(theme.look));
    }
    for(const k of extraKeys){
      await tap('[data-tab='+k+']');
      const ids=Object.keys(accessory[k][1]);
      assert.equal(await f().locator('#pieces button').count(),6);
      for(const id of ids){
        await tap('[data-piece='+id+']');assert.equal((await look())[k].id,id);
      }
      await tap('#removeExtra');assert.ok(!(await look())[k]);
      await tap('#undo');assert.equal((await look())[k].id,ids.at(-1));
    }
    await tap('[data-tab=glasses]');await tap('[data-piece=round]');
    await tap('[data-channel=accent]');await tap('#colors .swatch:nth-child(4)');
    const glasses=(await look()).glasses;
    await collect('粉糖镜架',true);
    assert.deepEqual((await life()).closet.pieces,[{name:'粉糖镜架',slot:'glasses',piece:glasses}]);
    await tap('[data-drawer=bags]');await tap('#newBag');
    await tap('[data-option=palette][data-val="3"]');await tap('[data-option=shape][data-val="2"]');
    await tap('#paintbag');await tap('[data-ink="1"]');await tap('[data-brush="4"]');
    await tap('.dd-studio canvas');await tap('[data-draw=save]');
    await f().locator('#bagName').fill('抹茶小爱心');await tap('#bagForm button[type=submit]');
    await f().locator('#designer').waitFor({state:'hidden'});
    const custom=await look();
    assert.equal(custom.bag.name,'抹茶小爱心');assert.equal(custom.bag.drawing[0][1],4);
    assert.equal((await bags()).selected,0,'making a bag does not change what Xiaoman is wearing yet');
    await collect('小满的雪兔');await shot('bag');
    await tap('#unpack');assert.equal((await look()).bag,null);
    await collect('轻装出门');await closeWith('#wear');
    await p.waitForSelector('#yard[data-backpack=hidden]');
    assert.equal((await life()).outfit.design.bag,null);
    await open();await tap('#album');await tap('[data-shelf=sets]');await shot('collection');
    await closeWith('[data-wear="1"]');
    await p.waitForSelector('#yard[data-backpack=worn][data-bag="抹茶小爱心"][data-hat=bunny]');
    assert.deepEqual((await life()).outfit.design,custom);
    assert.deepEqual(Shelf.importFile(JSON.stringify(await bags())).bags[(await bags()).selected],custom.bag);
    await click('[data-pace=run]');await click('#town-ride');await p.waitForSelector('#yard[data-bike=riding]');
    await shot('riding');await click('#town-ride');await p.waitForSelector('#yard[data-bike=parked]');
    await click('#town-studio');
    const school=p.frameLocator('#school-frame');
    p.once('dialog',d=>d.accept());
    await click('#a-delete',school);await click('#a-town',school);await p.locator('#school-frame').waitFor({state:'detached'});
    assert.ok(!(await bags()).custom.some(b=>b.name===custom.bag.name));
    assert.deepEqual((await life()).closet.sets[1].design,custom);
    await open();await tap('#album');await closeWith('[data-wear="1"]');
    assert.equal((await bags()).custom.filter(b=>b.name===custom.bag.name).length,1);
    assert.deepEqual((await life()).outfit.design,custom);
    await settings();
    const [dl]=await Promise.all([p.waitForEvent('download'),click('[data-act=exportSave]')]);
    const backup=await fs.readFile(await dl.path());
    const exported=JSON.parse(backup);
    assert.deepEqual(exported.state.life.closet,(await life()).closet);
    assert.deepEqual(exported.school,await bags());
    await p.close();await town();await settings();
    await importFile(p,'[data-act=importSave]',backup);await click('[data-act=confirmImport]');
    await p.reload({timeout:85000});await p.waitForSelector('#yard[data-character=blender][data-bag="抹茶小爱心"]');
    assert.deepEqual((await life()).closet,exported.state.life.closet);
    assert.deepEqual((await bags()),exported.school);
    await open();assert.deepEqual(await look(),custom);
    await tap('#exit');await click('#wardrobe [data-look=a]');await click('#wardrobe [data-wear]');
    await open();assert.deepEqual((await look()).bag,custom.bag);
    await tap('#album');
    const preview=process.env.ACCESSORY_TRIAL?await fs.readFile(process.env.ACCESSORY_TRIAL):
      Buffer.from(JSON.stringify({format:'xiaoman.preview.accessories.v1',data:{
        bags:[favorites[2].look.bag],pieces:[],sets:[{name:'海边假期',look:favorites[2].look}]}}));
    await importFile(f(),'#importPreview',preview);
    await f().locator('#note').filter({hasText:'导入完成'}).waitFor();
    const after=(await life()).closet;
    assert.ok(after.sets.length>2);assert.deepEqual(after.sets[1].design,custom);
    await importFile(f(),'#importPreview',preview);
    await f().locator('#note').filter({hasText:'没有新搭配'}).waitFor();
    assert.deepEqual((await life()).closet,after);
    await closeWith('[data-wear="2"]');
    await click('[data-area=school]');await p.waitForSelector('#interact[data-object=school]:visible');
    await click('[data-lesson=chinese]');await p.waitForSelector('#lesson[open] #yard');
    await shot('class');
    assert.deepEqual(errors,[]);
    console.log(touch?'Touch':'Desktop','six outfits, 30 accessories, custom patch, bag replacement, backup, fresh restore and preview merge OK');
  }catch(e){
    console.error(errors);await shot('failure');throw e;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
