// Exercise the bundled town, including the actual meshes on the walker and rider.
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1',touch=process.env.TOUCH_TOWN==='1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const errors=[];
  async function test(flat){
    const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:800},
      hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
    p.setDefaultTimeout(20000);
    p.on('pageerror',err=>errors.push(err.message));
    p.on('console',msg=>{if(msg.type()==='error'&&!/favicon/.test(msg.text()))errors.push(msg.text().slice(0,200));});
    await p.addInitScript(flat=>{
      if(flat){
        // The town is in picture mode. The fitting room should also work
        // on a device that cannot start a separate WebGL canvas.
        localStorage.setItem('xiaoman.courtyard.2d.v1.prefs',JSON.stringify({picture:true}));
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(id,...args){return /webgl/.test(id)?null:get.call(this,id,...args)};
      }
      let actor;
      window.models=[];
      Object.defineProperty(window,'XiaomanCharacter',{get:()=>actor,set:api=>{
        actor=api;
        const load=api.load;
        api.load=async()=>{const glb=await load();glb.scene.traverse(node=>{
          if(node.userData.schoolWardrobe)window.models.push(node);
        });return glb;};
      }});
    },flat);
    const click=sel=>touch?p.locator(sel).tap():p.locator(sel).click();
    const shot=async name=>{if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
      'outfit-'+(touch?'touch-':'desk-')+name+'.jpg')})};
    const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).life.outfit,key);
    const check=async(look,style,action)=>{
      assert.deepEqual(await save(),{look,style,action});
      assert.equal(await p.evaluate(()=>XiaomanCharacter.look),look);
      if(flat)return;
      await p.waitForSelector('#yard[data-outfit='+look+'][data-gait='+style+'][data-pace='+action+']');
      const actors=await p.evaluate(()=>window.models.slice(0,2).map(n=>({
        helmet:n.userData.helmet,shown:n.children.filter(c=>c.visible&&c.userData.layer)
          .map(c=>c.userData.layer+'-'+c.userData.look).sort()
      })));
      assert.equal(actors.length,2);
      assert.deepEqual(actors.map(o=>o.helmet).sort(),[false,true]);
      for(const actor of actors)assert.deepEqual(actor.shown,['body-'+look,'hair-'+(actor.helmet?'a':look)]);
    };
    async function open(){
      await click('#town-outfit');
      await p.waitForSelector('#wardrobe[open][data-preview='+(flat?'picture':'ready')+']');
    }
    const set=(k,id)=>click('#wardrobe [data-'+k+'="'+id+'"]');
    const wear=async(look,style,action)=>{
      await set('look',look);await set('gait',style);await set('motion',action);
      await click('#wardrobe [data-wear]');
      await p.waitForSelector('#wardrobe[open]',{state:'detached'});
      await check(look,style,action);
    };
    try{
      await p.goto(url,{timeout:60000});
      await click('[data-tool=start]');
      if(!flat)await p.waitForSelector('#yard[data-character=blender][data-bike=parked]');
      await check('b','a','walk');
      await shot('home');
      await open();
      for(const [k,id] of Object.entries({look:'b',gait:'a',motion:'walk'}))
        assert.equal(await p.getAttribute('#wardrobe [data-'+k+'="'+id+'"]','aria-pressed'),'true');
      assert.equal(await p.locator('#wardrobe [data-motion]').count(),8);
      await shot(flat?'fallback':'default');
      if(flat){await wear('a','c','plane');return;}
      await set('look','c');await set('gait','b');
      for(const a of ['slow','walk','fast','run','start','skip','wave','plane']){
        await set('motion',a);
        assert.equal(await p.getAttribute('#wardrobe [data-motion="'+a+'"]','aria-pressed'),'true');
      }
      await set('angle',90);await click('#wardrobe [data-play]');
      await shot('side');
      await click('#wardrobe [data-wardrobe-close]');
      await check('b','a','walk');
      for(const [look,gait,action,motion] of [['c','b','plane','Plane'],['a','c','skip','Skip'],['b','a','wave','WaveWalk'],['c','a','start','Walk']]){
        await open();await wear(look,gait,action);
        await p.keyboard.down('ArrowRight');
        try{await p.waitForSelector('#yard[data-character-motion='+motion+']');}
        finally{await p.keyboard.up('ArrowRight');}
        await p.waitForSelector('#yard[data-character-motion=Idle]');
      }
      await click('[data-pace=run]');await check('c','a','run');
      await click('#town-ride');
      await p.waitForSelector('#yard[data-bike=riding]');
      await open();await wear('a','b','skip');
      await shot('bike');
      await click('#town-ride');
      await p.waitForSelector('#yard[data-bike=parked]');
      await p.reload({timeout:60000});await p.waitForSelector('#yard[data-character=blender][data-bike=parked]');
      await check('a','b','skip');
      const settings=()=>click('[data-tool=settings]:visible');
      await settings();
      const [download]=await Promise.all([p.waitForEvent('download'),click('[data-act=exportSave]')]);
      const buffer=await fs.readFile(await download.path());
      assert.deepEqual(JSON.parse(buffer).state.life.outfit,await save());
      await click('#book [data-tool=close]');
      await open();await wear('b','a','walk');
      await settings();
      const [file]=await Promise.all([p.waitForEvent('filechooser'),click('[data-act=importSave]')]);
      await file.setFiles({name:'小满.json',mimeType:'application/json',buffer});
      await click('[data-act=confirmImport]');
      await check('a','b','skip');
      await click('#districts [data-tool=park]');
      await p.waitForSelector('#park[open] #yard');
      await p.keyboard.down('ArrowRight');
      const before=await p.getAttribute('#park','data-position');
      await p.waitForFunction(value=>document.querySelector('#park').dataset.position!==value,before);
      await p.keyboard.up('ArrowRight');
      await check('a','b','skip');
      await click('[data-pk=exit]');
      await click('[data-pace=walk]');await check('a','b','walk');
      assert.equal(await p.locator('#wardrobe canvas').count(),0);
    }catch(err){
      console.error(await p.locator('#yard').evaluate(e=>({...e.dataset})),errors);
      await shot('failure');throw err;
    }finally{await p.close();}
  }
  try{
    await test(false);if(touch)await test(true);
    assert.deepEqual(errors,[]);
    console.log(touch?'Touch + fallback':'Desktop','outfits, motions, bicycle, park and portable saves OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
