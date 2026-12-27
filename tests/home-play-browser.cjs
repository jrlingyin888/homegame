// Exercise actual 3D furniture picking, including a rearranged, saved home.
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1',key='xiaoman.courtyard.2d.v1';
const layout={
  bunny:{floor:1,x:-5.57,y:0,z:-.32,yaw:.1},
  chair:{floor:1,x:-6.83,y:0,z:.82,yaw:.38},
  peach:{floor:2,x:-6.05,y:0,z:-7.5,yaw:Math.PI/2},
  sofa:{floor:2,x:-2.66,y:0,z:-6.53,yaw:Math.PI},
  bedroom:{floor:1,x:-10.23,y:0,z:-1.31,yaw:Math.PI}
};

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:820},
    hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  p.on('console',m=>{if(m.text().includes('场景载入失败'))console.error(m.text());});
  const press=s=>touch?p.tap(s):p.click(s);
  const shot=label=>process.env.SCREENSHOT_DIR&&p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
    'home-play-'+(touch?'mobile-':'')+label+'.png')});
  async function tap(id){
    const point=await p.evaluate(id=>{
      const canvas=document.querySelector('#yard'),rect=canvas.getBoundingClientRect();
      const pos=window.homeScene.project(id);
      return pos&&[rect.left+pos.x*rect.width,rect.top+pos.y*rect.height];
    },id);
    assert.ok(point,id+' should be on screen');
    if(touch)await p.touchscreen.tap(...point);else await p.mouse.click(...point);
    await p.waitForSelector('#yard[data-target="'+id+'"]',{timeout:2500});
  }
  async function sit(id){
    await tap(id);
    await p.waitForSelector('#yard[data-motion=sitting][data-character-motion=SitIdle]');
  }
  try{
    await p.addInitScript(()=>{
      let factory,createPose;
      Object.defineProperty(window,'makeYard',{get:()=>factory,set:create=>{
        factory=(...args)=>(window.homeScene=create(...args));
      }});
      Object.defineProperty(window,'makeHomePose',{get:()=>createPose,set:create=>{
        createPose=(T,model,expression)=>{
          window.homeActor=model.scene;
          return create(T,model,expression);
        };
      }});
    });
    p.setDefaultTimeout(18000);
    await p.goto(url,{timeout:60000});
    await press('[data-tool=start]');
    await p.waitForSelector('#yard[data-character=blender]');
    await sit('sofa');
    await shot('sofa');
    await sit('diningA');
    // A short keypress must finish the stand-up clip after key release.
    await p.keyboard.down('ArrowDown');
    await p.waitForSelector('#yard[data-character-motion=StandUp]');
    await p.keyboard.up('ArrowDown');
    await p.waitForSelector('#yard[data-motion=idle][data-character-motion=Idle]');
    await p.evaluate(([key,layout])=>{
      const state=JSON.parse(localStorage.getItem(key));
      state.life.estate={funds:0,done:[],family:[],found:[],owned:['peach','bunny'],placed:{},layout};
      localStorage.setItem(key,JSON.stringify(state));
    },[key,layout]);
    await p.reload({timeout:60000});
    await p.waitForSelector('#yard[data-character=blender]');
    await tap('bunny');
    await p.waitForSelector('#yard[data-carrying=bunny]');
    await p.waitForSelector('#put-doll:visible');
    await shot('bunny');
    await tap('chair');
    await p.waitForSelector('#yard[data-carrying=bunny][data-motion=walking][data-character-motion=Walk]');
    await p.waitForSelector('#yard[data-carrying=bunny][data-motion=sitting][data-character-motion=SitIdle]');
    assert.ok(await p.evaluate(()=>window.homeActor.getObjectByName('spine').children.some(n=>n.isMesh)));
    await shot('hug');
    await press('#put-doll');
    await p.waitForSelector('#yard:not([data-carrying])');
    assert.ok(await p.locator('#put-doll').isHidden());
    assert.ok(!await p.evaluate(()=>window.homeActor.getObjectByName('spine').children.some(n=>n.isMesh)));
    if(touch)await press('[data-tool=zoomOut]');
    await tap('bedroom');
    await p.waitForSelector('#yard[data-motion=lying][data-character-motion=LieIdle]');
    await shot('bed');
    await press('#interact [data-world-close]');
    await press('[data-level="2"]');
    await p.waitForSelector('#yard[data-floor="2"]');
    for(const id of ['peach','sofa']){
      await sit(id);
      const {angle,x,z}=await p.evaluate(()=>{
        const actor=window.homeActor,hip=actor.getObjectByName('pelvis').getWorldPosition(new THREE.Vector3());
        return {angle:actor.parent.rotation.y,x:hip.x,z:hip.z};
      });
      const saved=layout[id];
      assert.ok(Math.cos(angle-saved.yaw)>.999,id+' should face its saved direction');
      assert.ok(Math.hypot(x-saved.x,z-saved.z)<.4,id+' should support the hips');
      await shot('moved-'+id);
    }
    assert.deepEqual(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).life.estate.layout,key),layout);
    assert.deepEqual(errors,[]);
    console.log('实景坐卧、抱娃娃走动和放回、跨层旋转后的座位通过',touch?'手机':'桌面');
  }catch(e){
    console.error(await p.evaluate(()=>({...document.querySelector('#yard').dataset})));
    await shot('error');
    throw e;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
