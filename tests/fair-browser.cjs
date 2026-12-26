// Run the real dialog with a virtual frame clock. Keep the page offline and
// deterministic so touch, trajectory and memory matches are repeatable.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const local=file=>path.join(__dirname,'..',file);
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:790},hasTouch:touch,offline:true});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.setContent('<html><body class="world-first"><dialog id="parent"><button>返回</button></dialog></body></html>');
      for(const file of ['game.css','town.css','school/fair.css'])await page.addStyleTag({path:local(file)});
      await page.addScriptTag({path:local('school/fair.js')});
      await page.evaluate(()=>{
        let ms=1000,id=0;
        const queue=new Map();
        Math.random=()=>.999;
        window.requestAnimationFrame=f=>{queue.set(++id,f);return id};
        window.cancelAnimationFrame=i=>queue.delete(i);
        window.advance=n=>{
          for(let step=0;step<n;step++){
            const pending=[...queue.values()];queue.clear();
            for(const fn of pending)fn(ms);ms+=40;
          }
        };
        document.querySelector('#parent').showModal();
        window.points=[];window.closes=0;
        FunFair.open({friend:'朵朵',score:(...args)=>window.points.push(args),close:()=>window.closes++});
      });
      const snap=async label=>{
        if(!process.env.FAIR_SCREENSHOTS)return;
        const folder=process.env.FAIR_SCREENSHOTS;fs.mkdirSync(folder,{recursive:true});
        await page.screenshot({path:path.join(folder,(touch?'small-':'large-')+label+'.png')});
      };
      const run=steps=>page.evaluate(n=>advance(n),steps);
      const click=selector=>page.evaluate(s=>document.querySelector(s).click(),selector);
      const state=()=>page.evaluate(()=>({...document.querySelector('#fair-game').dataset}));
      const aim=async(x,y)=>{
        const b=await page.locator('#fair-canvas').boundingBox();
        const pos=[b.x+x*b.width/720,b.y+y*b.height/440];
        if(touch)await page.touchscreen.tap(...pos);else await page.mouse.click(...pos);
      };
      await snap('menu');
      assert.equal(await page.locator('#fair-game main button').count(),6);
      for(const id of ['ring','basket','darts','mole','fish','memory']){
        await click('#fair-game button[data-booth="'+id+'"]');await run(1);
        await snap(id);
        const initial=await state();
        assert.equal(initial.booth,id);assert.equal(initial.phase,'playing');
        const fits=await page.evaluate(()=>{
          const box=document.querySelector('#fair-canvas').getBoundingClientRect();
          return box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight;
        });
        assert.ok(fits,id);
        await click('#fair-pause');await run(10);assert.equal((await state()).phase,'paused');
        await click('#fair-again');await run(1);
        if(id==='ring'){
          const x=132+55*Math.sin(.607*1.56);
          await aim(x,131);await run(18);assert.equal((await state()).points,'1');
        }
        if(id==='basket'){
          await aim(48,156);await run(20);assert.equal((await state()).points,'0');
        }
        if(id==='memory'){
          await aim(119,83);await aim(280,83);await run(20);assert.equal((await state()).points,'0');
        }
        await click('#fair-reset');await run(1);
        let t=0;
        for(let i=0;i<12&&(await state()).phase==='playing';i++){
          let n=24;
          if(id==='ring')await aim(132+228*(i%3)+55*Math.sin((t+.607)*1.56+i*1.45),161+154*Math.floor(i/3));
          if(id==='basket')await aim(360+175*Math.sin((t+.653)*1.23),156);
          if(id==='darts'){await aim(87+i%5*137,82+Math.floor(i/5)*127);n=7}
          if(id==='fish'){
            const q=(53+i*2.82)*t+129*i+81;
            await aim(51+(q>618?1236-q:q),73+i%4*95+Math.sin(i*1.16+t*1.787)*29);n=10;
          }
          if(id==='mole'){
            const hole=(4+8*i)%9;
            await aim(139+hole%3*221,112+Math.floor(hole/3)*124);n=12;
          }
          if(id==='memory'){
            if(i>5)break;
            for(const j of [i,i+6])await aim(119+j%4*161,83+Math.floor(j/4)*137);
          }
          await run(n);t+=n*.04;
          if(Number((await state()).left)===0||id==='ring'&&i===5)break;
        }
        await run(40);const done=await state();
        assert.equal(done.phase,'result',JSON.stringify(done));
        assert.ok(Number(done.points)>=(id==='fish'?3:6),JSON.stringify(done));
        await click('#fair-again');assert.equal((await state()).points,'0');
        await click('#fair-pick');
      }
      const scores=await page.evaluate(()=>window.points);
      assert.equal(scores.length,6);
      await page.keyboard.press('Escape');await page.waitForSelector('#fair-game',{state:'detached'});
      assert.equal(await page.evaluate(()=>document.querySelector('#parent').open),true);
      assert.equal(await page.evaluate(()=>window.closes),1);
      await page.evaluate(()=>FunFair.open({id:'mole'}));await run(1);
      await aim(360,236);await run(640);
      assert.equal((await state()).phase,'result');
      await click('#fair-close');assert.deepEqual(errors,[]);
      console.log(touch?'Touch':'Mouse',scores);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
