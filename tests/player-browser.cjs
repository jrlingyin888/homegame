// Use an isolated browser for each run. No player data is read or published.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1',touch=process.env.TOUCH_TOWN==='1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},isMobile:touch,hasTouch:touch,offline:!process.env.TOWN_URL});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,300))});
 const shot=async n=>{if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(touch?'touch-':'')+'name-'+n+'.jpg')})};
 const read=k=>p.evaluate(k=>localStorage.getItem(k),k);
 const tap=(sel,frame=p)=>frame.locator(sel).first()[touch?'tap':'click']();
 const label=()=>p.locator('#today-label').innerText();
 const school=p.frameLocator('#school-frame');
 const input=p.locator('#player-name');
 const nickname=process.env.TEST_NICKNAME||'小禾';
 const see=sel=>p.locator(sel).waitFor();
 p.setDefaultTimeout(20000);
 await p.clock.setFixedTime(new Date(2026,11,28,9,20));
 try{
  await p.goto(file,{timeout:90000});await see('#welcome[open] #player-name');await shot('welcome');
  await input.fill('   ');await tap('[data-tool=start]');assert.ok(await input.isVisible());
  await input.fill('<b>');await input.press('Enter');assert.equal(await read(key+'.nickname'),null);
  await input.fill(nickname);await shot('filled');await input.press('Enter');
  await see('#yard[data-character=blender]');await p.locator('#welcome').waitFor({state:'hidden'});
  assert.ok((await label()).includes(nickname));assert.equal(await read(key+'.nickname'),nickname);
  await shot('home');
  await p.reload();await see('#yard[data-character=blender]');assert.equal(await input.isVisible(),false);
  assert.ok((await label()).includes(nickname));assert.ok((await p.title()).includes(nickname));
  await tap('#clock');
  const clock=p.frameLocator('#time-room iframe');
  await clock.locator('#garden').waitFor({state:'attached'});
  assert.ok((await clock.locator('#garden').getAttribute('aria-label')).includes(nickname));
  await tap('#leave-time');
  await tap('#town-studio');await school.locator('#a-use').waitFor();
  assert.ok((await school.locator('.a-brand').innerText()).includes(nickname));await shot('studio');
  await tap('#a-use',school);
  await p.emulateMedia({reducedMotion:'reduce'});
  await tap('[data-kit-do=help]');
  for(const id of ['near','call','field','borrow','here'])await tap('#aid nav [data-aid='+id+']');
  await see('#aid[data-step=end]');
  assert.ok((await p.locator('#aid p').innerText()).includes(nickname));
  await tap('#aid header [data-aid=exit]');await p.emulateMedia({reducedMotion:'no-preference'});
  await tap('[data-kit-do=close]');
  await tap('#a-town',school);await tap('[data-tool=settings]');await shot('settings');
  const before=JSON.parse(await read(key));
  await tap('[data-tool=rename]');await input.fill('小松');await tap('#book [data-tool=settings]');
  assert.equal(await read(key+'.nickname'),nickname);
  await tap('[data-tool=rename]');await input.fill('小松');await tap('#save-name');
  assert.equal(await read(key+'.nickname'),'小松');
  assert.match(await label(),/小松/);assert.match(await p.locator('#book').innerText(),/小松/);
  await tap('#book [data-tool=close]');await tap('[data-tool=bag]');
  assert.match(await p.locator('#book-title').innerText(),/小松的随身篮/);
  await tap('#book [data-tool=close]');await tap('#town-outfit');await see('#wd-title');
  assert.match(await p.locator('#wd-title').innerText(),/小松/);
  await p.reload();await see('#yard[data-character=blender]');assert.match(await label(),/小松/);
  const after=JSON.parse(await read(key));
  for(const field of ['coins','day','plots','bag','meals','memories'])assert.deepEqual(after[field],before[field]);
  // An existing player should see the new name choice exactly once.
  await p.evaluate(k=>localStorage.removeItem(k+'.nickname'),key);
  await p.reload();await see('#welcome[open] #player-name');await input.fill('小溪');await tap('[data-tool=start]');
  await see('#yard[data-character=blender]');assert.match(await label(),/小溪/);
  assert.deepEqual(JSON.parse(await read(key)).plots,before.plots);
  if(!touch){
    await tap('button[data-area=school]');await see('#interact[data-object=school]');
    await tap('[data-lesson=math]');await tap('[data-lesson-item=math]');await tap('[data-lesson-next]');
    await p.getByText(/小溪摘走两个/).first().waitFor();
    await shot('desk');
  }
  assert.deepEqual(errors,[]);console.log(touch?'Touch OK':'Desktop OK');
 }catch(e){await shot('error');throw e;}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
