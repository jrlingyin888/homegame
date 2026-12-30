// Test the shipped scene with its own geometry, pathfinder and ray caster.
// The probe is installed only in a temporary offline copy of the release.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-gpu']});
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'xiaoman-nav-'));
  try{
    const file=path.join(dir,'probe.html');
    const bundle=fs.readFileSync(path.resolve(__dirname,'../release/小满的生活小镇.html'),'utf8');
    fs.writeFileSync(file,bundle.replace('return {update,focus,turn,editHome,',
      'return window.yardProbe={houseCats,roamCat,clearLine,findPath,walkableOn,pick,spots,rotate(a){wantedAngle=angle=a;frameCamera()},update,focus,turn,editHome,'));
    const page=await b.newPage({offline:true,viewport:{width:1152,height:736}});
    await page.goto(pathToFileURL(file).href);
    await page.click('[data-tool=start]');await page.waitForSelector('#yard[data-character=blender]');
    console.log(await page.evaluate(()=>{
      const api=window.yardProbe,rect=document.querySelector('#yard').getBoundingClientRect();
      let state=YardRules.firstMorning(),picks=0,walks=0,crossings=0;
      state.coins=450;
      for(const home of ['start','mint','peach','sky','start']){
        if(home!=='start'||state.life.estate)state=YardRules.act(state,home==='start'?'houseStyle':'buyHouse',home).state;
        api.update(state);
        if(home!=='start')for(const floor of [1,2,3]){
          api.showFurnishing(floor);
          for(let j=0;j<4;j++){
            api.rotate(.29+j*Math.PI/2);
            for(const id of floor===2?['attic','downstairs']:[floor===1?'stairs':'downstairs']){
              const v=api.project(id);
              const target=v&&api.pick(rect.left+rect.width*v.x,rect.top+rect.height*v.y);
              if(target?.id!==id)throw Error(home+' '+floor+' angle '+j+' missed '+id);
              picks++;
            }
          }
        }
        api.goDistrict('coop');
        for(const cat of api.houseCats){
          const {x,z}=cat.root.position;
          for(const end of cat.stops){
            if(!api.findPath([x,z],end,0))throw Error(home+' cannot reach '+end);
          }
        }
        const moves=[0,0],passes=[0,0];
        // Several shared journeys with a moving obstacle in the doorway.
        for(let i=0;i<8000;i++)api.houseCats.forEach((cat,k)=>{
          const pos=cat.root.position,a=[pos.x,pos.z];
          if(api.roamCat(cat,.06)>0)moves[k]++;
          const u=[pos.x,pos.z];
          if(!api.walkableOn(u,0)||!api.clearLine(a,u,0))throw Error(home+' clipped geometry near '+u);
          if((a[1]<2.714)!==(u[1]<2.714)&&u[0]<-.67&&u[0]>-12.01){
            if(Math.abs(u[0]+6.344)>.18)throw Error(home+' bypassed the door '+u);
            passes[k]++;
          }
          if(u[0]>-1&&u[0]<-.4&&u[1]<2.714)throw Error(home+' crossed the chicken-side wall');
        });
        if(moves.some(n=>n<200)||passes.some(n=>n<1))throw Error(home+' stalled '+moves+' door '+passes);
        walks+=moves[0]+moves[1];crossings+=passes[0]+passes[1];
        // Arrange a pending route before moving. No waypoint in the previous
        // house may survive the rebuild, including when returning home.
        for(const cat of api.houseCats)cat.path=[[-4,-3]];
      }
      return {picks,walks,crossings};
    }));
  }finally{await b.close();fs.rmSync(dir,{force:true,recursive:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
