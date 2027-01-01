// Exercise the actual workshop iframe and town with isolated, deterministic saves.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const game=require('../rules.js');
const Notes=require('../school/notebook.js');
const key='xiaoman.courtyard.2d.v1';
const touch=process.env.TOUCH_TOWN==='1';
const url=pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const now=new Date(2026,11,28,9,15);
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const errors=[];
  async function check(low){
    const p=await b.newPage({offline:true,hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1280,height:800}});
    p.setDefaultTimeout(28000);
    p.on('pageerror',e=>errors.push(e.message));
    const frame=p.frameLocator('#school-frame');
    const click=(sel,where=p)=>where.locator(sel)[touch?'tap':'click']();
    const f=sel=>click(sel,frame);
    const pick=id=>click('[data-kit-pick="'+id+'"]');
    const act=id=>p.locator('[data-kit-do="'+id+'"]').last()[touch?'tap':'click']();
    const aid=async(...steps)=>{
      for(const id of steps)await click('#aid nav [data-aid='+id+']');
    };
    const leaveAid=async()=>{
      await see('#aid[data-step=end]');await click('#aid header [data-aid=exit]');
      await see('#stage #yard');
    };
    const see=sel=>p.locator(sel).waitFor();
    const shot=async name=>{
      if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,(touch?'m':'d')+name+'.jpg')});
    };
    const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const open=async()=>{await click('[data-tool=bag]');await click('#book [data-tool=schoolKit]');};
    const care=async text=>{
      await see('#activity-needs[open]');
      assert.match(await p.locator('#activity-needs').innerText(),text);
      assert.equal(await p.locator('#activity-needs [data-help]').count(),2);
    };
    const s=game.firstMorning(now.getTime());
    if(low)Object.assign(s.life,{full:7,water:11});
    else{
      Notes.get(s.life,'chinese math science exercise book pencil eraser ruler pens sketch paper scissors glue lens rope water lunch firstaid hat umbrella'.split(' '));
      Object.assign(s.life,{flask:2,packedWater:true,packedLunch:true,lunchBox:['tomatoEgg']});
    }
    await p.clock.setFixedTime(now);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addInitScript(({s,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s));},{s,key});
    try{
      await p.goto(url,{timeout:60000});await click('[data-tool=start]');await see('#yard[data-character=blender]');
      if(low){
        await click('#town-gallery');await care(/又饿又渴/);await shot('blocked');await click('[data-continue]');
        await click('#town-studio');await frame.locator('#a-list button').first().waitFor();await shot('studio');
        await f('#a-use');await act('help');await aid('near','call','field');
        await see('#aid[data-step=bag]');assert.match(await p.locator('#aid p').innerText(),/备用包/);
        await aid('borrow','here');await leaveAid();await act('pack');
        await frame.locator('[data-pack-need=umbrella]').waitFor();
        await f('[data-pack-item=firstaid]');await shot('partial');
        await f('.pk-light');await frame.locator('.pack-desk').waitFor({state:'detached'});
        await f('#a-use');await shot('inv');await pick('firstaid');await shot('aid');
        await aid('near','call','room');assert.match(await p.locator('#aid p').innerText(),/跑道/);
        await aid('field','bag');await shot('give');await aid('firstaid','here');
        await leaveAid();await shot('done');
        let saved=await read();
        assert.equal(saved.life.full,7);assert.equal(saved.life.water,11);
        assert.deepEqual(saved.life.notebook.items,['firstaid']);
        assert.ok(saved.memories.some(x=>x.includes('朵朵摔倒')));
        await act('close');await f('#a-go');await care(/去上学/);await click('[data-continue]');
        await f('#a-pack');assert.equal(await frame.locator('[data-pack-item=firstaid]').getAttribute('aria-pressed'),'true');
        await f('[data-pack-item=hat]');await f('.pk-exit');await f('#a-use');
        assert.equal(await p.locator('[data-kit-pick=hat]').count(),0);
        await act('close');await f('#a-town');await click('#routes [data-visit=study]');await care(/读书/);
        await click('[data-continue]');await click('#routes [data-tool=work]');await click('#boutique .job-list button:first-child');
        await care(/赚零钱/);await click('[data-continue]');await click('#boutique [data-shop=close]');
        await p.reload();await see('#yard[data-character=blender]');await open();await see('[data-kit-pick=firstaid]');
        await act('pack');await f('.pk-exit');
        await f('#a-ride');await care(/骑车送信/);await click('[data-help=water]');
        await see('#interact[data-object=kitchen]');assert.equal(await p.locator('dialog[open]').count(),0);
      }else{
        await open();assert.equal(await p.locator('[data-kit-pick]').count(),20);
        await shot('all');
        await pick('firstaid');await aid('near','call','field','bag','chinese');await shot('choices');
        assert.match(await p.locator('#aid p').innerText(),/绿色/);
        await aid('firstaid','stay');await leaveAid();
        await pick('lens');await act('zoom');await shot('lens');
        const n=await p.locator('.kit-scene [fill="#46342c"][stroke-width]').count();
        await act(n);await see('[data-kit-do=again]');await act('back');
        await pick('ruler');await shot('ruler');
        for(let i=3;i<=6;++i)if(await p.locator('[data-kit-do="'+i+'"]').count())await act(i);
        await see('[data-kit-do=again]');await act('back');
        await pick('glue');await act('pink');await act('heart');await act('paste');await shot('craft');await act('back');
        await pick('hat');await act('wear');await act('switch');await act('wear');await shot('weather');await act('bring');
        await click('button[data-area=yard]');await see('#yard[data-outdoor=umbrella]');
        for(let i=0;i<4;i++)await click('[data-tool=zoomIn]');
        await shot('umbrella');
        await click('button[data-area=home]');await click('#routes [data-visit=kitchen]');await see('#yard[data-outdoor=""]');
        await click('button[data-area=yard]');await see('#yard[data-outdoor=umbrella]');
        await open();await pick('hat');await act('wear');await act('bring');await see('#yard[data-outdoor=hat]');await shot('hat');
        await open();await pick('hat');await act('wear');await act('bring');await see('#yard[data-outdoor=""]');await open();
        await pick('rope');for(let i=0;i<5;i++)await act('hop');
        await see('[data-kit-do=again]');await act('back');
        const saved=await read();
        assert.equal(saved.life.water,69);assert.equal(saved.life.full,37);
        assert.equal(saved.life.flask,2);assert.deepEqual(saved.life.lunchBox,['tomatoEgg']);
        await pick('lunch');assert.match(await p.locator('#school-kit p').innerText(),/番茄炒鸡蛋/);await act('back');
        await pick('water');assert.match(await p.locator('#school-kit p').innerText(),/2 杯/);await act('back');
        await pick('pencil');await see('#lesson[open] #lesson-paper');
        await see('[data-lesson-item=pencil][aria-pressed=true]');await shot('lesson');
        await click('[data-lesson-exit]');await click('[data-lesson-exit]');await see('#stage #yard');
        await click('button[data-area=school]');await see('#interact[data-object=school]');
        await click('#routes [data-visit=nurse]');await click('[data-kit-at=firstaid]');
        await see('#aid[data-mode=practice][open]');await click('#aid header [data-aid=exit]');
      }
      console.log(low?'Workshop, help, recovery and partial packing OK':'Item use, diary, meals, classroom and nurse OK');
    }catch(e){await shot('error');console.error(errors);throw e;}finally{await p.close();}
  }
  try{await check(true);await check(false);assert.deepEqual(errors,[]);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
