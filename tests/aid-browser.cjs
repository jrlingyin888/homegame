// Drive the real town renderer, including the trip across campus and a return to class.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const Notes=require('../school/notebook.js'),game=require('../rules.js');
const key='xiaoman.courtyard.2d.v1',touch=process.env.TOUCH_TOWN==='1',packed=!touch;
const url=pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const p=await b.newPage({offline:true,isMobile:touch,hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1280,height:800}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,300))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}});
  p.setDefaultTimeout(20000);
  const tap=sel=>p.locator(sel).first()[touch?'tap':'click']();
  const act=id=>tap('#aid nav [data-aid="'+id+'"]');
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const see=sel=>p.locator(sel).first().waitFor();
  const shot=async name=>{if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(touch?'m':'d')+name+'.jpg')});};
  const step=async id=>{await see('#aid[open][data-step="'+id+'"]');await shot(id);};
  const target='#aid .aid-target';
  const drop=async id=>p.locator('#aid nav [data-carry='+id+']').dragTo(p.locator(target));
  const swipe=async (source,drop)=>{
    const a=await p.locator(source).boundingBox(),z=await p.locator(drop).boundingBox();
    const cdp=await p.context().newCDPSession(p);
    const send=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[
      {x:(a.x+a.width/2)*(1-t)+(z.x+z.width/2)*t,y:(a.y+a.height/2)*(1-t)+(z.y+z.height/2)*t}
    ]});
    await send('touchStart',0);for(let i=1;i<=6;i++)await send('touchMove',i/6);
    await send('touchEnd',1);await cdp.detach();
  };
  const exit=async()=>{await tap('#aid header [data-aid=exit]');await see('#stage #yard');};
  const now=new Date(2026,11,28,9,15);
  const save=game.firstMorning(now.getTime()),items=packed?['math','pencil','rope','firstaid']:['rope'];
  Notes.get(save.life,items);
  await p.clock.setFixedTime(now);
  await p.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save))},{key,save});
  try{
    await p.goto(url,{timeout:60000});await tap('[data-tool=start]');await see('#yard[data-character=blender]');
    await tap('button[data-area=school]');await see('#interact[data-object=school]');
    await tap('#routes [data-visit=track]');await step('fall');await step('notice');
    assert.equal(await p.locator('#aid').getAttribute('data-mode'),'event');
    const due=(await read()).life.notebook.nextRecess;
    assert.ok(due>save.day);
    await tap(target);await step('call');await tap(target);await step('place');
    await act('room');assert.match(await p.locator('#aid p').innerText(),/跑道/);
    await act('field');await step('bag');
    if(packed){
      await tap(target);await step('items');
      await act('math');assert.match(await p.locator('#aid p').innerText(),/绿色/);
      await drop('firstaid');
    }else await act('borrow');
    await step('pass');await p.waitForTimeout(930);await shot('passing');
    await step('comfort');await tap(target);await step('care');await p.waitForTimeout(1020);await shot('caring');await step('end');
    const first=await read();
    assert.ok(first.memories.some(x=>x.includes(packed?'递上医疗包':'备用包')));
    await exit();
    await tap('#routes [data-visit=track]');await see('#interact[data-object=track]');
    await see('[data-kit-at=rope]');await tap('[data-kit-at=firstaid]');
    await see('#aid[open][data-mode=practice]');await exit();
    await tap('#routes [data-tool=classes]');await see('[data-course=firstaid]');await shot('schedule');
    await tap('[data-course=firstaid]');await step('open');
    assert.equal(await p.locator('#aid').getAttribute('data-mode'),'class');
    await tap(target);await step('tools');await act('roll');assert.match(await p.locator('#aid p').innerText(),/绷带/);
    if(touch)await act('gauze');else await drop('gauze');
    await step('pick');await act('gauze');assert.match(await p.locator('#aid p').innerText(),/爱心/);
    if(touch)await swipe('[data-carry=patch]',target);else await drop('patch');
    await step('stick');await p.waitForTimeout(850);await shot('sticking');
    await step('quiz');await act('toy');await act('teacher');await step('end');await shot('learned');
    await exit();
    await tap('[data-lesson=firstaid]');await see('#aid[open][data-mode=class]');
    await tap('#aid header [data-aid=switch]');await see('#aid[open][data-mode=practice]');
    await p.keyboard.press('Escape');await see('#stage #yard');
    const done=await read();
    assert.ok(done.memories.some(x=>x.includes('急救课')));
    assert.deepEqual(done.life.notebook.items,items);assert.equal(done.life.notebook.nextRecess,due);
    assert.equal(done.coins,save.coins);assert.deepEqual(done.life.lunchBox,save.life.lunchBox);
    await p.reload();await see('#yard[data-character=blender]');
    assert.equal((await read()).life.notebook.nextRecess,due);
    await tap('button[data-area=school]');await see('#interact[data-object=school]');
    await tap('#routes [data-visit=track]');await see('[data-kit-at=rope]');await tap('[data-kit-at=rope]');
    await see('#school-kit [data-kit-do=hop]');await tap('#school-kit [data-kit-do=close]');
    assert.deepEqual(errors,[]);console.log(touch?'Touch, borrowed kit OK':'Desktop, carried kit OK');
  }catch(e){await shot('error');console.error(await p.locator('#aid').getAttribute('data-step',{timeout:500}).catch(()=>''));throw e;}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
