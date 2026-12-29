// Drag actual room meshes with a mouse or native Chromium touch events.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1',key='xiaoman.courtyard.2d.v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:820},
   hasTouch:touch,isMobile:touch,offline:!process.env.TOWN_URL});
 p.setDefaultTimeout(20000);
 const cdp=touch&&await p.context().newCDPSession(p),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 const press=s=>touch?p.tap(s):p.click(s);
 const action=a=>press('[data-arrange="'+a+'"]');
 const piece=id=>press('[data-piece="'+id+'"]');
 const saved=()=>p.evaluate(k=>JSON.parse(localStorage[k]).life.estate,key);
 const position=id=>p.evaluate(id=>window.edit.furnishing.items.get(id).pos,id);
 const shot=async id=>{
   if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,
     'arrange-'+(touch?'touch-':'desktop-')+id+'.png')});
 };
 async function drag(id,dx,dz){
   const [x,y,u,v]=await p.evaluate(([id,dx,dz])=>{
     const {camera,furnishing,canvas,floorY}=window.edit;
     const {pos,seat,doll,wall}=furnishing.items.get(id);
     const r=canvas.getBoundingClientRect();
     function project(x,z){
       const vec=new THREE.Vector3(x,floorY[pos.floor]+pos.y+(wall?0:doll?.49:seat||.15),z).project(camera);
       return [r.left+r.width*(vec.x+1)/2,r.top+r.height*(1-vec.y)/2];
     }
     return [...project(pos.x,pos.z),...project(pos.x+dx,pos.z+dz)];
   },[id,dx,dz]);
   if(touch){
     const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
     await send('touchStart',x,y);
     for(let i=1;i<=5;i++)await send('touchMove',x+(u-x)*i/5,y+(v-y)*i/5);
     await send('touchEnd');
   }else{
     await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:6});await p.mouse.up();
   }
   await p.waitForSelector('#room-editor[data-selected="'+id+'"]');
 }
 try{
   await p.addInitScript(()=>{
     let editor;
     Object.defineProperty(window,'makeRoomEditor',{get:()=>editor,set:create=>{
       editor=opts=>{window.edit=opts;return create(opts)};
     }});
   });
   await p.goto(url,{timeout:75000});await press('[data-tool=start]');
   await p.waitForSelector('#yard[data-character=blender]');
   await p.evaluate(k=>{
     const s=JSON.parse(localStorage[k]);
     s.life.estate={funds:0,done:[],found:[],family:[],owned:['peach','sea','bear','bunny'],placed:{doll1:'bear'}};
     localStorage[k]=JSON.stringify(s);window.dispatchEvent(new StorageEvent('storage',{key:k}));
   },key);
   const open=()=>press('#routes [data-tool=furnish]');
   await open();await action('base');
   assert.deepEqual(await p.evaluate(()=>Object.keys(HomeLayout.originals).filter(id=>!edit.furnishing.items.has(id))),[]);
   await shot('before');
   await piece('kitchen');await action('left');await action('clear');
   const original=await position('sofa');
   await drag('sofa',-.1,1.63);
   const moved=await position('sofa');
   assert.ok(Math.abs(moved.z-original.z-1.63)<.07);
   await action('left');await action('undo');
   assert.deepEqual(await position('sofa'),moved);
   await action('right');await action('room-3');await action('bring');await shot('terrace');
   await action('room-2');await piece('portrait');
   const origin=await position('portrait');
   await drag('portrait',-6.29-origin.x,0);
   const centered={floor:2,x:-6.29,z:-10.23,y:1.94,yaw:0};
   assert.deepEqual(await position('portrait'),centered,'drag from piano to the central wall');
   await action('undo');assert.deepEqual(await position('portrait'),origin);
   await action('center');assert.deepEqual(await position('portrait'),centered);
   await shot('wall');
   await piece('art2');await action('center');
   assert.deepEqual(await position('art2'),centered);
   assert.ok(Math.abs((await position('portrait')).x-centered.x)>1);
   await action('undo');assert.deepEqual(await position('portrait'),centered);
   await action('wall');await action('mine');
   await piece('bunny');
   const before=await position('bunny');
   await drag('bunny',1.08,.19);
   assert.ok(Math.abs((await position('bunny')).x-before.x-1.08)<.08);
   await action('right');await shot('doll');
   await piece('peach');await action('left');await piece('sea');
   await action('view');await action('turn');await action('save');
   const estate=await saved();
   assert.deepEqual(estate.layout.portrait,centered);
   assert.deepEqual(estate.placed,{doll1:'bear'});
   assert.equal(estate.layout.sofa.floor,3);
   for(const id of ['bunny','peach','sea'])assert.equal(estate.layout[id].floor,2);
   assert.equal(estate.layout.bunny.yaw,-Math.PI/4);
   await p.reload({timeout:75000});await p.waitForSelector('#yard[data-character=blender]');
   assert.equal(await p.locator('#routine').count(),1,'moving the stove must preserve the kitchen tools on reload');
   await open();await action('room-2');
   for(const id of Object.keys(estate.layout))assert.deepEqual(await position(id),estate.layout[id]);
   await piece('bunny');await action('box');await action('cancel');
   assert.deepEqual((await saved()).layout,estate.layout);
   await open();await piece('bunny');await action('box');await action('save');
   assert.equal((await saved()).layout.bunny,undefined);
   await press('[data-tool=view]');await open();
   await press('[data-shop="floor:1"]');
   await press('[data-shop="select:bunny"]');
   const plan=await p.locator('.room-plan').boundingBox(),x=plan.x+plan.width*.77,y=plan.y+plan.height*.56;
   if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
   await press('[data-shop=rotate]');
   assert.equal((await saved()).layout.bunny.yaw,Math.PI/4);
   assert.deepEqual(errors,[]);
   console.log(touch?'Touch':'Desktop','free placement, dragging, rotation, undo, relocation, cancel and reload passed');
 }catch(e){await shot('failure');throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
