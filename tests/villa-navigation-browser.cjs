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
      'return window.yardProbe={furnishing,houseCats,roamCat,clearLine,findPath,walkableOn,pick,spots,rotate(a){wantedAngle=angle=a;frameCamera()},update,focus,turn,editHome,'));
    const page=await b.newPage({offline:true,viewport:{width:1152,height:736}});
    await page.goto(pathToFileURL(file).href);
    await page.click('[data-tool=start]');await page.waitForSelector('#yard[data-character=blender]');
    console.log(await page.evaluate(()=>{
      const api=window.yardProbe,rect=document.querySelector('#yard').getBoundingClientRect();
      let state=YardRules.firstMorning(),picks=0,walks=0,crossings=0,objects=0,trips=0;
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
        const door=api.spots.frontDoor.stand;
        for(const id of ['coop','bed0','gardenEntry','can','well','market','parentsDoor']){
          const outside=api.spots[id].stand;
          for(const [from,to] of [[outside,door],[door,outside]]){
            const route=api.findPath(from,to);
            if(!route)throw Error(home+' unreachable '+id);
            let prev=from,crossed=false;
            for(const next of route){
              const [x,z]=prev,[u,v]=next;
              if(!api.clearLine(prev,next))throw Error(home+' cut a corner');
              // At the first outward passage through the front wall,
              // her centre must be between the two doorposts.
              if((z<2.714)!==(v<2.714)){
                const gate=x+(u-x)*(2.714-z)/(v-z);
                if(gate>-12.01&&gate<-.674){
                  if(Math.abs(gate+6.344)>1.001)throw Error(home+' bypassed the door');
                  crossed=true;
                }
              }
              prev=next;
            }
            if(!crossed)throw Error(home+' missing threshold '+id);
            trips++;
          }
        }
        for(const [id,it] of api.furnishing.items){
          if(it.node.visible&&!api.spots[id]?.furniture)throw Error('Missing action '+id);
        }
        for(const f of [1,2,3]){
          api.showFurnishing(f);
          const start=f===1?door:api.spots.downstairs.stand;
          for(const [id,s] of Object.entries(api.spots)){
            if(!s.furniture||s.floor!==f)continue;
            if(![s.stand,...s.sides].some(v=>api.findPath(start,v,f)))throw Error(home+' cannot use '+id);
            let hit=false;
            for(const angle of [.255,1.86,-1.29,3.39]){
              api.rotate(angle);
              const pos=api.project(id);
              if(!pos)continue;
              const x=pos.x*rect.width+rect.left,y=pos.y*rect.height+rect.top;
              hit=[[0,0],[0,-12],[0,12],[-12,0],[12,0]].some(([a,b])=>api.pick(x+a,y+b)?.id===id);
              if(hit)break;
            }
            if(!hit)throw Error(home+' cannot tap '+id);
            objects++;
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
      return {picks,walks,crossings,objects,trips};
    }));
  }finally{await b.close();fs.rmSync(dir,{force:true,recursive:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
