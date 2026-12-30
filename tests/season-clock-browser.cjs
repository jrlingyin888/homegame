// Open the self-contained study offline. Only this test controls the local clock.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const file=pathToFileURL(path.resolve(__dirname,'../release/本地试玩/小满的四季时钟.html')).href;

async function check(browser,mobile){
  const p=await browser.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:1300,height:820},
    hasTouch:mobile,isMobile:mobile});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
  const click=s=>mobile?p.tap(s):p.click(s);
  async function at(month,day,h,m){
    await p.clock.setFixedTime(new Date(2026,month-1,day,h,m,0));
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  }
  async function shot(name){
    if(!process.env.SCREENSHOT_DIR)return;
    await p.waitForTimeout(380);
    await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(mobile?'touch-':'')+name+'.jpg'),quality:95,fullPage:true});
  }
  async function point(n,r=.31){
    const box=await p.locator('#face').boundingBox();
    return [box.x+box.width*(.5+r*Math.sin(n*Math.PI/6)),box.y+box.height*(.5-r*Math.cos(n*Math.PI/6))];
  }
  const angle=selector=>p.getAttribute(selector,'transform');
  await at(12,30,8,30);
  await p.goto(file);
  assert.equal(await angle('#face .hour'),'rotate(255)');
  assert.equal(await angle('#face .minute'),'rotate(180)');
  assert.match(await p.innerText('#seasonName'),/冬天/);
  for(let i=0;i<3;i++)await click('#play');
  assert.match(await p.innerText('#play'),/重新堆/);
  if(process.env.SCREENSHOT_DIR)await p.waitForSelector('#sceneTip:empty',{state:'attached'});
  await shot('小满的冬日早晨');
  await click('#practice');
  await at(12,30,8,31);
  assert.equal(await angle('#tiny .minute'),'rotate(186)');
  assert.equal(await angle('#face .minute'),'rotate(0)');
  const tap=async n=>mobile?p.touchscreen.tap(...await point(n)):p.mouse.click(...await point(n));
  await tap(7);
  assert.equal(await p.isVisible('#next'),false);
  await click('#help');
  for(const [i,target] of [8,12,4,6,6,3,9,1,.4,12].entries()){
    if(i===3&&!mobile){
      await p.mouse.move(...await point(0,.25));
      await p.mouse.down();
      for(let k=1;k<=12;k++)await p.mouse.move(...await point(k/2,.25));
      await p.mouse.up();
    }else await tap(target);
    if(i===3)assert.equal(await angle('#face .hour'),'rotate(225)');
    if(i===5)await shot('小满拨一拨');
    assert.ok(await p.isVisible('#next'),'Lesson '+(i+1));
    await click('#next');
  }
  assert.equal(await angle('#face .minute'),'rotate(186)');
  await at(12,31,20,59);
  assert.doesNotMatch(await p.innerText('#play'),/小满睡着啦/);
  await at(12,31,21,0);
  assert.match(await p.innerText('#play'),/小满睡着啦/);
  await click('#play');
  await at(12,31,23,59);
  assert.equal(await p.innerText('#wall'),'晚上 11:59');
  await shot('小满的冬夜');
  await at(1,1,0,0);
  assert.equal(await p.innerText('#wall'),'凌晨 12:00');
  await at(1,1,6,30);
  assert.doesNotMatch(await p.innerText('#play'),/小满睡着啦/);
  await at(3,1,8,0);
  assert.match(await p.innerText('#seasonName'),/春天/);
  await shot('小满的春天');
  await at(6,1,12,0);
  assert.match(await p.innerText('#seasonName'),/夏天/);
  assert.equal(await p.innerText('#wall'),'中午 12:00');
  await at(9,1,15,30);
  assert.match(await p.innerText('#seasonName'),/秋天/);
  await click('#seasons button:last-child');await click('#today');
  assert.match(await p.innerText('#seasonName'),/秋天/);
  assert.deepEqual(errors,[]);
  console.log(mobile?'Touch':'Desktop','10 lessons, real/practice, sleep, midnight, noon, four seasons OK');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{for(const mobile of [false,true])await check(b,mobile);}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
