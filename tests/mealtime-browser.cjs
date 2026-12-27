// Run a whole day on the bundled clock, accelerating only the time between meals.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const game=require('../rules.js');
const controls=require('./town-controls.cjs');
const key='xiaoman.courtyard.2d.v1';
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const touch=process.env.TOUCH_TOWN==='1';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  try{
    const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:800},
      isMobile:touch,hasTouch:touch,offline:!process.env.TOWN_URL});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const first=game.firstMorning();
    first.life.portions.plainRice=4;first.life.flask=4;
    await p.addInitScript(({key,first,touch})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(first));
      if(touch&&!localStorage.getItem(key+'.prefs'))localStorage.setItem(key+'.prefs',JSON.stringify({picture:true}));
    },{key,first,touch});
    const click=controls(p,touch);
    const advance=async hour=>{
      const life=await p.evaluate(({key,hour})=>{
        let s=JSON.parse(localStorage.getItem(key));
        while(s.life.minute<hour*60){
          const next=YardRules.act(s,'clock');
          if(!next.ok)throw Error(next.message);
          s=next.state;
        }
        localStorage.setItem(key,JSON.stringify(s));
        window.dispatchEvent(new StorageEvent('storage',{key}));
        return s.life;
      },{key,hour});
      assert.deepEqual(await p.locator('dialog[open],#needs .need-low').evaluateAll(els=>els.map(e=>e.id||e.dataset.need)),[],hour+'h');
      return life;
    };
    const label=()=>p.locator('[data-need=full] b').textContent();
    await p.goto(url,{timeout:90000});await click('[data-tool=start]');
    for(const [hour,name] of [[8,'早餐'],[12,'午餐'],[18,'晚餐']]){
      await advance(hour);
      assert.equal(await label(),name);
      await click('[data-need=full]');
      await click('[data-v-action="taste:plainRice:1"]');
      assert.equal(await label(),'饱啦');
      await click('#interact [data-world-close]');
      await click('[data-need=water]');
      for(const action of ['pour','drink'])await click('[data-water-step="'+action+'"]');
      await click('#book [data-tool=close]');
      if(hour===12)await p.reload({timeout:90000});
      await advance(hour+2);
      assert.equal(await label(),'饱腹');
    }
    const end=await advance(22);
    assert.deepEqual([end.eaten,end.glasses,end.portions.plainRice,end.flask],[3,3,1,1]);
    assert.deepEqual(errors,[]);
    console.log(touch?'Touch':'Desktop','three meals, three glasses, reload and bedtime without hunger or thirst OK');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
