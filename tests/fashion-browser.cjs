// Test the complete release in a new browser profile, including its embedded fitting room.
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1',touch=process.env.TOUCH_TOWN==='1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const errors=[];
  let p;
  async function town(){
    p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:840},
      hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
    p.setDefaultTimeout(30000);
    p.on('pageerror',err=>errors.push(err.message));
    p.on('console',msg=>{
      if((msg.type()==='error'&&!/favicon/.test(msg.text()))||/无法穿上|换用平面/.test(msg.text()))errors.push(msg.text().slice(0,200));
    });
    // Observe real skinned meshes, including the second model underneath the helmet.
    await p.addInitScript(()=>{
      let actor;
      window.actors=[];
      Object.defineProperty(window,'XiaomanCharacter',{get:()=>actor,set:api=>{
        actor=api;
        const load=api.load;
        api.load=async()=>{
          const model=await load();
          model.scene.traverse(o=>{if(o.userData.schoolWardrobe)window.actors.push(o)});
          return model;
        };
      }});
    });
    await p.goto(url,{timeout:90000});
    await click('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender][data-bike=parked]');
  }
  const click=async(sel,root=p)=>touch?root.locator(sel).tap():root.locator(sel).click();
  const f=()=>p.frameLocator('#fashion-frame'),tap=sel=>click(sel,f());
  const life=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).life,key);
  const fitting=()=>f().locator('body').evaluate(()=>window.fitting.look);
  const closed=()=>p.waitForSelector('#fashion-panel[open]',{state:'detached'});
  const shot=async name=>{if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
    'fashion-'+(touch?'touch-':'desk-')+name+'.jpg')})};
  async function open(){
    await click('#town-outfit');
    await click('#wardrobe [data-fashion]');
    await f().locator('body[data-ready=yes]').waitFor();
  }
  async function nameIt(name){
    await f().locator('#collectName').fill(name);
    await tap('#confirmSave');
    await f().locator('#collect').waitFor({state:'hidden'});
  }
  async function verify(design){
    assert.deepEqual((await life()).outfit.design,design);
    assert.deepEqual(await p.evaluate(()=>XiaomanCharacter.design),design??null);
    const visible=await p.evaluate(()=>actors.slice(0,2).map(actor=>({
      helmet:!!actor.userData.helmet,
      classic:actor.children.some(c=>c.visible&&c.userData.layer),
      parts:actor.children.filter(c=>c.visible&&c.name.startsWith('atelier-')&&c.children.length)
        .map(c=>c.name.slice(8)).sort()
    })));
    assert.equal(visible.length,2);
    for(const model of visible){
      const parts=Object.keys(design||{}).filter(k=>k!=='bag'&&design[k]&&(!model.helmet||!['hat','clip'].includes(k))).sort();
      assert.equal(model.classic,!design);assert.deepEqual(model.parts,parts);
    }
  }
  async function upload(button,buffer,root=p){
    const [input]=await Promise.all([p.waitForEvent('filechooser'),click(button,root)]);
    await input.setFiles({name:'小满.json',mimeType:'application/json',buffer});
  }
  try{
    await town();
    await open();
    await shot('start');
    await tap('#pickSet');assert.equal(await f().locator('#trysets [data-set]').count(),15);
    await tap('#trysets [data-set="8"]');
    await tap('[data-drawer=clothes]');
    for(const [tab,id] of Object.entries({hair:'braids',pants:'jeans',skirt:'pleats',shoes:'boots',top:'puff'})){
      await tap('[data-tab='+tab+']');await tap('[data-piece='+id+']');
    }
    await tap('#colors .swatch:nth-child(3)');await tap('[data-channel=accent]');
    await tap('#colors .swatch:nth-child(7)');await tap('[data-pattern=paint]');
    const board=f().locator('#board');await board.scrollIntoViewIfNeeded();
    const {x,y,width:w,height:h}=await board.boundingBox();
    if(touch){
      await board.tap({position:{x:Math.round(w*.4),y:Math.round(h*.6)}});
    }else{
      await p.mouse.move(x+.16*w,y+.5*h);await p.mouse.down();
      await p.mouse.move(x+.45*w,y+.78*h,{steps:5});await p.mouse.move(x+.84*w,y+.23*h,{steps:7});
      await p.mouse.up();
    }
    await tap('#apply');await tap('#bag');await shot('design');
    const design=await fitting();
    assert.deepEqual(['hair','top','bottom','shoes'].map(k=>design[k].id),['braids','puff','pleats','boots']);
    assert.equal(design.top.pattern,'paint');assert.ok(design.top.paint[0].points.length);
    assert.equal(design.top.color,'#ff935b');assert.equal(design.top.accent,'#678dda');
    await tap('#save');await tap('[data-collect=pieces]');await nameIt('我的印花衫');
    await tap('#save');await nameIt('周末出发');
    await tap('#album');await tap('[data-shelf=sets]');await tap('[data-rename="0"]');await nameIt('橘子汽水');
    await tap('[data-shelf=pieces]');await tap('[data-get="0"]');
    assert.deepEqual(await fitting(),design);await tap('#wear');await closed();await verify(design);
    const expected={sets:[{name:'橘子汽水',design}],pieces:[{name:'我的印花衫',slot:'top',piece:design.top}]};
    assert.deepEqual((await life()).closet,expected);
    await click('[data-pace=run]');await verify(design);
    await click('#town-ride');await p.waitForSelector('#yard[data-bike=riding]');await verify(design);
    await shot('ride');await click('#town-ride');await p.waitForSelector('#yard[data-bike=parked]');
    await click('#town-outfit');await p.waitForSelector('#wardrobe[data-preview=ready]');
    await click('#wardrobe [data-look=c]');await click('#wardrobe [data-current]');
    await click('#wardrobe [data-motion=skip]');await shot('motion');await click('#wardrobe [data-wear]');
    await verify(design);
    await click('[data-tool=settings]:visible');
    const [file]=await Promise.all([p.waitForEvent('download'),click('[data-act=exportSave]')]);
    const backup=await fs.readFile(await file.path());
    const snapshot=JSON.parse(backup);
    assert.deepEqual(snapshot.state.life.closet,expected);
    assert.deepEqual(snapshot.state.life.outfit.design,design);
    assert.ok(snapshot.school);
    await p.close();
    // Import the downloaded file into a separate profile with no saved outfits.
    await town();await click('[data-tool=settings]:visible');
    await upload('[data-act=importSave]',backup);
    await click('[data-act=confirmImport]');await verify(design);
    await p.reload({timeout:90000});await p.waitForSelector('#yard[data-character=blender][data-bike=parked]');
    assert.deepEqual((await life()).closet,expected);await verify(design);
    await open();assert.deepEqual(await fitting(),design);
    await tap('#random');await tap('#exit');await click('#wardrobe [data-look=a]');await click('#wardrobe [data-wear]');
    await verify(undefined);assert.deepEqual((await life()).closet,expected);
    await open();
    const other=await fitting();
    await tap('#album');await tap('[data-shelf=pieces]');await tap('[data-wear="0"]');await closed();
    await verify({...other,top:design.top});
    await open();await tap('#album');await tap('[data-shelf=sets]');
    const preview=process.env.PREVIEW_FILE?await fs.readFile(process.env.PREVIEW_FILE):
      Buffer.from(JSON.stringify([{title:'试玩收藏',look:other}]));
    await upload('#importPreview',preview,f());
    await f().locator('#note').filter({hasText:'导入完成'}).waitFor();
    assert.equal((await life()).closet.sets.length,2);
    await upload('#importPreview',preview,f());await f().locator('#note').filter({hasText:'没有新搭配'}).waitFor();
    await upload('#importPreview',Buffer.from('[{}]'),f());await f().locator('#note').filter({hasText:'没有读到'}).waitFor();
    await shot('album');
    await tap('[data-delete="1"]');await tap('[data-delete="1"]');
    assert.deepEqual((await life()).closet,expected);
    await tap('[data-wear="0"]');await closed();await verify(design);
    await click('#districts [data-tool=park]');await p.waitForSelector('#park[open] #yard');await shot('park');
    await click('[data-pk=exit]');await verify(design);
    await click('[data-area=school]');await p.waitForSelector('#interact[data-object=school]:visible');
    await click('[data-lesson=chinese]');await p.waitForSelector('#lesson[open] #yard');
    await shot('lesson');await verify(design);assert.deepEqual(errors,[]);
    console.log(touch?'Touch':'Desktop','custom patterns, saved pieces & outfits, fresh-device restore, preview migration, bike, park and class OK');
  }catch(e){
    console.error(errors,await f().locator('body').count()?await f().locator('body').innerText():await p.title());
    await shot('failure');throw e;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
