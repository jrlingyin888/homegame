// Run against the locally packaged, isolated moving demo.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const mobile=process.env.TOUCH_TOWN==='1',out=process.env.SCREENSHOT_DIR;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await b.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:1152,height:736},isMobile:mobile,hasTouch:mobile});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.setDefaultTimeout(22000);
 const click=s=>mobile?p.tap(s):p.click(s);
 const shot=async n=>{if(out)await p.screenshot({path:path.join(out,n+'.jpg'),quality:94})};
 try{
  await p.addInitScript(()=>{
   let make;
   Object.defineProperty(window,'makeYard',{get:()=>make,set:create=>{
     make=(...args)=>(window.testYard=create(...args));
   }});
  });
  await p.goto(pathToFileURL(path.resolve(__dirname,'../release/本地试玩/小满搬新家.html')).href);
  await click('[data-tool=start]');await p.waitForSelector('#yard[data-character=blender]');await click('[data-pace=fast]');
  for(const key of (process.env.HOUSES||'peach,mint,sky').split(',')){
   await click('#routes [data-tool=houses]');await click('[data-hh="ask:'+key+'"]');await click('[data-hh="buy:'+key+'"]');
   await p.waitForSelector('#yard[data-house="'+key+'"]');await p.waitForTimeout(500);await shot(key+'-1');
   let from=1;
   for(const [id,n] of [['stairs',2],['attic',3],['downstairs',2],['downstairs',1]]){
     assert.equal(await p.locator('#routes .stair-links button').count(),from===2?2:1);
     const sel='#routes .stair-links [data-visit="'+id+'"]';
     // Use the rendered landing itself when it is in view. On a small
     // screen it may be off the edge of the camera, so also exercise the HUD.
     const point=await p.evaluate(id=>{
       const pt=testYard.project(id),r=document.querySelector('#yard').getBoundingClientRect();
       if(!pt)return null;
       const x=r.left+pt.x*r.width,y=r.top+pt.y*r.height;
       return document.elementFromPoint(x,y)?.id==='yard'?[x,y]:null;
     },id);
     if(point&&!mobile)await p.mouse.click(...point);
     else await click(sel);
     await p.waitForSelector('#yard[data-motion="walking"][data-target="'+id+'"]');
     await p.waitForSelector('#yard[data-traversal="'+from+'-'+n+'"]');
     if(out){await p.waitForTimeout(1420);await shot(key+'-'+from+'to'+n);}
     await p.waitForSelector('#yard[data-floor="'+n+'"][data-motion=idle]');
     await p.waitForTimeout(340);await shot(key+'-'+n);
     console.log(key,from,'->',n,await p.getAttribute('#yard','data-position'));
     from=n;
   }
  }
  assert.deepEqual(errors,[]);
 }catch(e){await shot('fail');throw e;}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
