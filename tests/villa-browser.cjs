// Exercise the shipped villa controls against the school bundle or TOWN_URL.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1';
const saveKey='xiaoman.courtyard.2d.v1';
const decor={
  seat1:'peach',table1:'oak',rug1:'carpet',plant1:'sun',art1:'morn',doll1:'bunny',little1:'heart',
  lamp2:'berryLamp',plant2:'rose',art2:'eve',doll2:'bear',little2:'clock',
  seat3:'sea',table3:'cream',rug3:'weave',lamp3:'pond',plant3:'leaf',doll3:'panda',little3:'house'
};

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{
    const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:820},
      hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
    p.setDefaultTimeout(20000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    // Capture the actual projection and mounts. The tests still tap the
    // rendered meshes and all interactions go through the regular UI.
    await p.addInitScript(()=>{
      let make,decor,houses;
      Object.defineProperty(window,'makeGardenHomes',{get:()=>houses,set:create=>{
        houses=(...args)=>(window.familyHome=create(...args));
      }});
      Object.defineProperty(window,'makeYard',{get:()=>make,set:create=>{
        make=(...args)=>(window.villaScene=create(...args));
      }});
      Object.defineProperty(window,'XiaomanDecor',{get:()=>decor,set:api=>{
        decor={...api,mount(args){window.villaSpots=args.spots;return api.mount(args);}};
      }});
    });
    const press=s=>touch?p.tap(s):p.click(s);
    const shop=cmd=>press('#boutique[open] [data-shop="'+cmd+'"]');
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
    const level=async n=>{
      await press('[data-level="'+n+'"]');
      await p.waitForSelector('#yard[data-floor="'+n+'"]');
    };
    const shot=async label=>{
      if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
        'villa-'+(touch?'mobile-':'')+label+'.png')});
    };
    async function visitParent(id,job,pay){
      const at=await p.evaluate(id=>{
        const r=document.querySelector('#yard').getBoundingClientRect(),point=window.villaScene.project(id);
        return point&&[r.left+r.width*point.x,r.top+r.height*point.y];
      },id);
      assert.ok(at,id+' should be in view');
      if(touch)await p.touchscreen.tap(...at);else await p.mouse.click(...at);
      await p.waitForSelector('#interact [data-tool="'+id+'"]');
      await shot(id);
      await press('#interact [data-tool="'+id+'"]');
      await shop('chat:'+id);
      const before=await saved();
      assert.ok(before.life.estate.family.includes(id));
      assert.equal(await p.locator('[data-shop="chat:'+id+'"]').count(),0);
      await shop('job:'+job);
      // Read the visible list, rather than using the game's answer function.
      const list=await p.locator('.job-ticket span').allTextContents();
      assert.ok(list.length>1);
      for(const item of list){
        const index=(await p.locator('.job-pool button').allTextContents()).indexOf(item);
        assert.notEqual(index,-1,item);
        await shop('pick:'+index);
      }
      const after=await saved();
      assert.equal(after.coins,before.coins+pay);
      assert.equal(after.life.estate.funds,before.life.estate.funds+pay);
      assert.ok(await p.locator('#boutique [data-shop="job:'+job+'"]').isDisabled());
    }

    await p.goto(url,{timeout:60000});
    await press('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender]');
    await press('#routes [data-tool=villa]');
    await p.waitForSelector('#yard[data-view=villa]');
    await shot('outside');
    await press('button[data-house="peach"]');
    await p.waitForSelector('#house-tour[open][data-style=peach]');
    await press('[data-tour=close]');
    assert.equal((await saved()).life.estate?.house,undefined);
    await press('#routes [data-tool=parents]');
    await p.waitForSelector('#yard[data-view="parents"]');
    await shot('parents');
    await press('#routes [data-visit="parentsDoor"]');
    await p.waitForSelector('#yard[data-target="parentsDoor"][data-motion="idle"]');
    await shot('interior');
    // Check each parent moves relative to the floor, independent of the camera.
    const initial=await p.evaluate(()=>['mom','dad'].map(id=>familyHome.spots[id].anchor.slice()));
    await p.waitForFunction(initial=>['mom','dad'].every((id,i)=>{
      const a=familyHome.spots[id].anchor;
      return Math.hypot(a[0]-initial[i][0],a[2]-initial[i][2])>.18;
    }),initial,{timeout:16000});
    await visitParent('mom','laundry',6);
    await shop('close');
    await visitParent('dad','bench',8);
    await shop('sky');
    await p.waitForSelector('#yard[data-floor="3"]');
    await press('#st-back');

    // A complete save fixture covers all 19 surfaces, including slots with
    // built-in furnishings and the parent nodes that lift out of view.
    await p.evaluate(([key,placed])=>{
      const state=JSON.parse(localStorage.getItem(key));
      Object.assign(state.life.estate,{owned:Object.values(placed),placed});
      localStorage.setItem(key,JSON.stringify(state));
    },[saveKey,decor]);
    await p.reload({timeout:60000});
    await p.waitForSelector('#yard[data-character=blender]');
    assert.deepEqual((await saved()).life.estate.family,['mom','dad']);
    assert.deepEqual(await p.evaluate(()=>window.villaSpots.map(s=>s.id).sort()),Object.keys(decor).sort());
    for(const floor of [1,2,3]){
      await press('#routes [data-tool=furnish]');
      await press('[data-arrange="room-'+(floor===1?0:floor)+'"]');
      await press('[data-arrange=save]');
      await p.waitForSelector('#yard[data-view=furnishing][data-floor="'+floor+'"]');
      const mounted=await p.evaluate(placed=>window.villaSpots.flatMap(s=>{
        const m=s.parent.getObjectByName(placed[s.id]);
        if(!m?.isMesh||!m.geometry.attributes.position.count)throw Error('Missing '+s.id);
        for(let node=m;node;node=node.parent)if(!node.visible)return [];
        return [s.id];
      }).sort(),decor);
      // The ground floor remains under both cutaway views; the selected
      // storey's own mounts must all show and the other upper floor must lift.
      const expected=Object.keys(decor).filter(s=>s.endsWith(floor)).sort();
      assert.deepEqual(mounted.filter(s=>floor===1||!s.endsWith('1')),expected);
      await shot('floor-'+floor);
    }
    await press('#routes [data-tool=villa]');
    await p.waitForSelector('#yard[data-view=villa][data-floor="1"]');
    await p.waitForSelector('#routes [data-tool=parents]');
    assert.equal(await p.getAttribute('button[data-house=peach]','aria-pressed'),'false');
    await press('[data-visit=frontDoor]');
    await p.waitForSelector('#yard[data-target=frontDoor][data-motion=idle]');
    await level(2);
    await p.waitForSelector('#routes [data-visit=piano]');
    assert.equal(await p.locator('#routes [data-visit=dad]').count(),0);
    await shot('decorated');
    assert.deepEqual(errors,[]);
    console.log('三层别墅、父母互动、家务、观星与家具挂点通过',touch?'手机':'桌面');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
