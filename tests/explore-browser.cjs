// Start each case with its own profile. Never read or change the player's save.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const game=require('../rules.js');
const url=process.env.TOWN_URL||pathToFileURL(path.resolve(__dirname,'../release/小满的生活小镇.html')).href;
const key='xiaoman.courtyard.2d.v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
 const errors=[];
 async function check(mode,values,touch=false,flat=false){
   const p=await browser.newPage({viewport:touch?{width:375,height:812}:{width:1280,height:790},isMobile:touch,hasTouch:touch,offline:!process.env.TOWN_URL});
   p.setDefaultTimeout(18000);
   p.on('pageerror',e=>errors.push(e.message));
   const state=game.firstMorning();
   Object.assign(state.life,values);
   if(mode==='snack')state.bag.apple=1;
   await p.addInitScript(({key,state,flat})=>{
     localStorage.setItem(key,JSON.stringify(state));
     if(flat)localStorage.setItem(key+'.prefs',JSON.stringify({picture:true}));
   },{key,state,flat});
   const tap=sel=>touch?p.locator(sel).tap():p.locator(sel).click();
   const see=sel=>p.waitForSelector(sel+':visible');
   const shot=async id=>{
     if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,mode+'-'+id+'.jpg')});
   };
   const prompt=async expected=>{
     await see('#activity-needs[open]');
     assert.match(await p.locator('#activity-needs').innerText(),expected);
     assert.equal(await p.locator('#lesson[open],#park[data-mode=ride],#fair-game[data-phase=playing]').count(),0);
   };
   const keep=()=>tap('#activity-needs [data-continue]');
   const enter=()=>tap('#districts [data-tool=park]');
   const park=id=>tap('#park [data-pk='+id+']');
   const subject=id=>tap('#book [data-course='+id+']');
   const classes=()=>tap('#routes [data-tool=classes]');
   const school=async()=>{await tap('[data-area=school]');await see('#interact[data-object=school]');};
   try{
     await p.goto(url,{timeout:60000});
     await tap('[data-tool=start]');
     if(!flat)await see('#yard[data-character=blender]');
     if(mode==='healthy'){
       await tap('#districts [data-tool=locations]');
       await tap('#book [data-tool=classes]');
       assert.equal(await p.locator('#book [data-course]').count(),6);
       await shot('schedule');
       await subject('art');await see('#lesson[open] #yard');
       assert.match(await p.locator('#lesson-heading').innerText(),/美术/);
       await tap('[data-lesson-exit]');await see('#stage #yard');
       await tap('.class-door [data-tool=classes]');await subject('library');await see('#lesson[open] #yard');
       assert.match(await p.locator('#lesson-heading').innerText(),/图书馆/);
       await tap('[data-lesson-exit]');await see('#stage #yard');
     }else if(mode==='snack'){
       await enter();await park('board');await prompt(/饿/);
       await tap('#activity-needs [data-help=full]');
       await tap('#book [data-tool=snack-apple]');
       await see('#routine[open]');await p.keyboard.down('Enter');
       try{await p.waitForSelector('#routine[open]',{state:'hidden'});}
       finally{await p.keyboard.up('Enter');}
       const eaten=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
       assert.equal(eaten.bag.apple,0);
       assert.ok(eaten.life.full>=18);
       await school();await tap('[data-lesson=chinese]');await see('#lesson[open] #yard');
     }else if(flat){
       await enter();await see('#fair-game[data-phase=menu]');
       await tap('[data-booth=fish]');await prompt(/渴/);await keep();
       await tap('#fair-close');
     }else{
       const reason=values.full<18?(/饿/):(/渴/);
       await enter();
       await see('#park[open][data-mode=walk]');
       assert.equal(await p.locator('#activity-needs[open]').count(),0);
       await tap('#park [data-zone="1"]');
       await p.waitForSelector('#park[data-zone="1"]');
       const position=await p.getAttribute('#park','data-position');
       await p.keyboard.down('ArrowRight');
       await p.waitForFunction(pos=>document.querySelector('#park').dataset.position!==pos,position);
       await p.keyboard.up('ArrowRight');
       await park('board');await prompt(reason);await shot('ride');await keep();
       await park('passport');await tap('#park button[data-ride=wheel]');await prompt(reason);await keep();
       await park('hide');await park('fair');await see('#fair-game[data-phase=menu]');
       await tap('button[data-booth=ring]');await prompt(reason);await keep();await tap('#fair-close');
       await park('passport');await tap('#park button[data-ride=fish]');await prompt(reason);
       await keep();await tap('#fair-close');await park('exit');
       await school();await see('[data-lesson=chinese]');await shot('school');
       assert.equal(await p.locator('#activity-needs[open]').count(),0);
       await tap('[data-lesson=chinese]');await prompt(reason);await keep();
       await classes();await subject('math');await prompt(reason);await shot('class');
       if(mode==='hungry'){
         await tap('#activity-needs [data-help=full]');
         await see('#interact[data-object=kitchen]');
       }else if(mode==='thirsty'){
         await tap('#activity-needs [data-help=water]');
         await see('#routine[open]');await see('#routine #yard[data-routine=desk]');
       }else{
         await prompt(/渴/);await keep();await enter();
         await park('fair');await tap('button[data-booth=fish]');await prompt(/饿/);
         await tap('#activity-needs [data-help=water]');
         await see('#interact[data-object=kitchen]');
         assert.equal(await p.locator('#park[open],#fair-game[open]').count(),0);
       }
       const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).life,key);
       assert.equal(saved.notebook?.rides.length||0,0);
       assert.ok(!saved.notebook?.subjects.chinese);
     }
     console.log(mode,'OK');
   }catch(e){await shot('error');throw e;}
   finally{await p.close();}
 }
 try{
   await check('hungry',{full:17,water:54});
   await check('thirsty',{water:12,flask:2,packedWater:true},true);
   await check('both',{full:10,water:15},true);
   await check('picture',{water:10},true,true);
   await check('snack',{full:0,water:54});
   await check('healthy',{},false);
   assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
