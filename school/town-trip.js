// Walking and cycling share the town's ground, camera, clock, and interaction layer.
window.makeTownTrip=function(env){
 'use strict';
 const {T,scene,camera,canvas,girl,school}=env;
 const Ride=window.Ride,bar=document.getElementById('town-host');
 const $=id=>document.getElementById(id),tool=id=>bar.querySelector('#town-'+id);
 const {cos,sin,hypot,PI}=Math;
 const speeds=window.TownLife.paces;
 const buttons=Array.from(bar.querySelectorAll('[data-pace]'));
 const keys=new Set(),bikes=[];
 const stick=$('trip-stick'),knob=stick.firstElementChild,brake=$('trip-brake'),pin=$('ride-here');
 const menuOpen=()=>!!document.querySelector('dialog[open]');
 const guide=$('world-guide');
 const hint=t=>{if(guide.textContent!==t)guide.textContent=t};
 let mode='walk',cycle,riderBag,coming=null,saddle=null,s,aimPoint=null,drag=null,stopping=false,signal=null;
 let belling=0,autoBrake=false,style=school.bag(),pending=null;
 const point=new T.Vector3();
 const riding=()=>!!saddle;
 let previousDesign;
 function setOutfit({look,style,action,design}){
   if(previousDesign!==design||look!==canvas.dataset.outfit){
     if(cycle)window.XiaomanCharacter.dress(cycle.body,look,design);
     previousDesign=design;
     if(riderBag)riderBag.parent.visible=design?.bag!==null;
     for(const part of ['hair','top','bottom','shoes',...window.Catalog.extraKeys]){
       if(design?.[part])canvas.dataset[part]=design[part].id;
       else delete canvas.dataset[part];
     }
   }
   mode=action;
   canvas.dataset.outfit=look;
   canvas.dataset.gait=style;
   canvas.dataset.pace=mode;
 }
 function setHUD(){
   const active=riding();
   canvas.dataset.bike=active?'riding':coming?'approach':'parked';
   tool('ride').toggleAttribute('data-on',active);
   tool('ride').querySelector('span').textContent=active?'下车':coming?'去车旁':'找单车';
   tool('pace').hidden=active;tool('saddle').hidden=!active;
   stick.hidden=brake.hidden=!active;
   $('stage').classList.toggle('on-bike',active);
   if(active)canvas.dataset.characterMotion='Cycle';
   pin.hidden=true;
   env.updateShadow();
 }
 function clear(){
   keys.clear();drag=null;aimPoint=null;signal=null;autoBrake=false;
   knob.style.transform='';brake.classList.remove('held');
   if(s){s.v=0;s.cadence=0;s.foot=1}
 }
 function position(b,x,z,theta){
   b.x=x;b.z=z;b.theta=theta;
   b.obj.position.set(x,ground(x,z),z);b.obj.rotation.y=PI/2-theta;
   b.obj.visible=env.floor===1;
 }
 function ground(x,z){
   if(((x-41.43)/8.46)**2+((z-12.75)/3.67)**2<1)return .166;
   return env.floorAt(x,z);
 }
 // Keep wheels outside floors, the river banks and enclosed rooms.
 const indoors=[[-12,-11,-.55,2.58],[13.58,3.97,18.52,8.06],[19.56,3.97,24.52,8.06],
    [32.85,-10.83,51.17,-4.2],[35.62,1.64,41.26,5.24],[49.14,-1.98,55.78,1.68],
    [52.14,-9.74,56.92,-6.15],[49,3.52,55.6,6.96],[25,-13,30,8.56],[25,10.13,30,18]];
 function outdoor(x,z){
   return env.walkable([x,z])&&!indoors.some(b=>x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3]);
 }
 function nearest([x,z]=env.feet()){
   const dist=b=>hypot(b.x-x,b.z-z);
   return bikes.reduce((a,b)=>!a||dist(b)<dist(a)?b:a,null);
 }
 function walkUp(b){
   if(!b||saddle||menuOpen()||canvas.hidden)return;
   if(env.floor!==1)env.setFloor(1);
   if(env.upper)env.goDistrict('locker');
   const [x,z]=env.feet(),side=cos(b.theta)*(z-b.z)-sin(b.theta)*(x-b.x)>0?1:-1;
   // Approach the near pedal. Do not route through the frame to the far side.
   for(const d of [.32*side,-.32*side,0]){
     const end=[b.x-sin(b.theta)*d,b.z+cos(b.theta)*d];
     const path=env.findPath([x,z],end);
     if(!path||!env.begin(null,end,path))continue;
     coming=b;setHUD();env.focusBike();canvas.focus({preventScroll:true});
     hint(`${TownPlayer.name}去取车啦。点别处可以改道。`);
     return;
   }
   hint('这里有点挤，先到开阔的地方再试试。');
 }
 function mount(){
   saddle=coming;coming=null;stopping=false;belling=0;
   clear();
   s={...Ride.start(),x:saddle.x,z:saddle.z,theta:saddle.theta,done:7};
   saddle.obj.visible=girl.visible=false;
   cycle.body.visible=true;
   cycle.pose(s,ground(s.x,s.z));girl.position.copy(cycle.body.position);
   canvas.dataset.motion='riding';canvas.dataset.target='bicycle';
   setHUD();
   hint('点地面、拖动摇杆或按方向键骑车。点下车就能接着逛。');
 }
 function stopBeside(b){
   let x=b.x,z=b.z;
   for(const d of [.72,-.72,.48,-.48]){
     const u=b.x-sin(b.theta)*d,v=b.z+cos(b.theta)*d;
     if(env.walkable([u,v])){x=u;z=v;break}
   }
   canvas.dataset.motion='idle';canvas.dataset.target='ground';
   env.parkAt(x,z,b.theta);env.updateShadow();
 }
 function cancel(){
   if(!saddle&&!coming)return;
   coming=null;
   if(saddle){
     clear();stopping=false;
     position(saddle,s.x,s.z,s.theta);
     girl.visible=true;cycle.body.visible=false;
     stopBeside(saddle);saddle=null;s=null;
     hint('车就停在这里。想再骑，点一下车就好。');
   }
   setHUD();
 }
 function toggle(){
   if(menuOpen()||canvas.hidden)return;
   if(saddle){
     if(s.v>.06){stopping=true;aimPoint=null;hint('慢慢刹车，停稳就下车。')}
     else cancel();
   }else if(!coming)walkUp(nearest());
   canvas.focus({preventScroll:true});
 }
 function bell(){
   if(!s||menuOpen()||s.clock<belling)return;
   belling=s.clock+.38;s.bellAt=s.clock;school.ring?.();hint('叮铃铃，借过一下！');
   canvas.focus({preventScroll:true});
 }
 function wave(){
   if(!s||menuOpen())return;
   if(s.v>.1)hint('先停稳，再和小伙伴挥手。');
   else{s.waveAt=s.clock;hint('嗨，今天也一起玩吧！')}
   canvas.focus({preventScroll:true});
 }
 tool('ride').onclick=toggle;tool('wave').onclick=wave;tool('bell').onclick=bell;
 // A toolbar tap belongs to this world. Keep the arrow keys down while ringing.
 const controls=[tool('ride'),tool('wave'),tool('bell'),...buttons];
 for(const button of controls)button.onmousedown=e=>e.preventDefault();
 pin.onclick=()=>walkUp(nearest());
 function steer(e){
   if(!drag||drag.id!==e.pointerId)return;
   const rect=stick.getBoundingClientRect();
   const x=e.clientX-rect.left-rect.width*.5,z=e.clientY-rect.top-rect.height*.5;
   const length=hypot(x,z),f=length<5?0:1/Math.max(length,rect.width*.30);
   drag.x=x*f;drag.z=z*f;
   knob.style.transform='translate('+drag.x*60+'%,'+drag.z*60+'%)';
 }
 stick.onpointerdown=e=>{
   if(drag||!s)return;
   e.preventDefault();canvas.focus({preventScroll:true});aimPoint=null;
   stick.setPointerCapture(e.pointerId);drag={id:e.pointerId};steer(e);
 };
 stick.onpointermove=steer;
 stick.onlostpointercapture=()=>{drag=null;knob.style.transform=''};
 brake.onpointerdown=e=>{
   e.preventDefault();brake.setPointerCapture(e.pointerId);
   signal=e.pointerId;aimPoint=null;brake.classList.add('held');
 };
 brake.onlostpointercapture=()=>{signal=null;brake.classList.remove('held')};
 const direction=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','KeyD','KeyS','KeyA','KeyW'];
 function keydown(e){
   if(e.altKey||e.metaKey||e.ctrlKey||menuOpen()||canvas.hidden||e.target?.matches('input,textarea,select'))return;
   const code=e.code;
   if(code.startsWith('Shift')){keys.add(code);return}
   if(code==='KeyE'){if(!e.repeat)toggle();return}
   if(!saddle&&!direction.includes(code))return;
   if(!direction.includes(code)&&!['Space','KeyB','KeyH'].includes(code))return;
   e.preventDefault();e.stopPropagation();
   if(e.repeat)return;
   if(code==='KeyB')return bell();
   if(code==='KeyH')return wave();
   keys.add(code);aimPoint=null;
 }
 const keyup=e=>keys.delete(e.code);
 window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);
 window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 function movement(){
   const held=i=>Number(keys.has(direction[i])||keys.has(direction[i+4]));
   let x=drag?.x??(held(0)-held(2)),z=drag?.z??(held(1)-held(3));
   const d=Math.max(1,hypot(x,z));x/=d;z/=d;
   // Keep the street aligned with the arrows until the player turns the camera.
   const a=env.angle;
   if(Math.abs(a)>.5)[x,z]=[cos(a)*x+sin(a)*z,cos(a)*z-sin(a)*x];
   return [x,z];
 }
 function drive(dt){
   let [x,z]=movement();
   if(x||z)autoBrake=false;
   const slow=signal!==null||keys.has('Space')||stopping;
   if(aimPoint){
     x=aimPoint[0]-s.x;z=aimPoint[1]-s.z;
     const l=hypot(x,z);
     if(l<.10+s.v*s.v/32){aimPoint=null;autoBrake=true;x=z=0}
     else{x/=Math.max(.9,l);z/=Math.max(.9,l)}
   }
   Ride.step(s,{x,z,brake:slow||autoBrake},dt,outdoor);
   if(!s.v)autoBrake=false;
   if(stopping&&s.v<.05){cancel();return}
   cycle.pose(s,ground(s.x,s.z));
   if(riderBag)riderBag.userData.charm.rotation.z=.16*sin(s.crank)*s.cadence+.6*s.lean;
   girl.position.copy(cycle.body.position);
   const speed=(s.v*3.6).toFixed(1)+' km/h';
   if(tool('speed').textContent!==speed)tool('speed').textContent=speed;
   if(s.blocked>0){
     aimPoint=null;hint('这里过不去啦。换个方向，或者下车走走吧。');
   }else if(s.v>1)hint('松手减速，按住刹车停稳。点左上角下车。');
 }
 function project(b,y){
   point.set(b.x,b.obj.position.y+y,b.z).project(camera);
   return [(point.x+1)*canvas.clientWidth*.5,(1-point.y)*canvas.clientHeight*.5];
 }
 function hit(x,y){
   if(saddle||env.floor!==1||env.upper||canvas.hidden)return null;
   const r=canvas.getBoundingClientRect(),scale=r.height/(camera.top-camera.bottom);
   for(const b of bikes){
     if(!b.obj.visible)continue;
     const [px,py]=project(b,.57),u=x-r.left-px,v=y-r.top-py;
     // A forgiving hit area includes the gaps between spokes and the frame.
     const reach=.86*scale*Math.abs(cos(b.theta+env.angle));
     // Keep the hit area inside its own block on the whole-town view.
     const min=camera.top>14?Math.min(21,Math.max(6,scale)):21;
     if(Math.abs(u)<Math.max(min,reach+.21*scale)&&Math.abs(v)<Math.max(min,.69*scale))return b;
   }
   return null;
 }
 function layout(){
   for(const b of bikes)b.obj.visible=b!==saddle&&env.floor===1&&!env.upper;
   const b=nearest();
   const available=b&&!canvas.hidden&&!menuOpen();
   if(tool('ride').disabled===!!available)tool('ride').disabled=!available;
   if(!available||saddle||env.upper||env.floor!==1||coming){
     pin.hidden=true;delete canvas.dataset.bikePoint;return;
   }
   const [px,py]=project(b,.57);
   const screen=Math.round(px)+','+Math.round(py);
   if(canvas.dataset.bikePoint!==screen)canvas.dataset.bikePoint=screen;
   const near=hypot(girl.position.x-b.x,girl.position.z-b.z);
   const [x,y]=project(b,near<1.4?2.36:1.41);
   pin.hidden=near>6||x<45||x>canvas.clientWidth-45||y<95||y>canvas.clientHeight-20||
     !$('interact').hidden||camera.top>14||canvas.dataset.view==='north';
   if(!pin.hidden){
     pin.style.left=x+'px';pin.style.top=y+'px';
   }
 }
 function wearBag(bag){
   style=bag;
   if(cycle&&style){
     riderBag=window.BagModel.wear(T,cycle.spine,style);
     riderBag.parent.visible=window.XiaomanCharacter.design?.bag!==null;
   }
 }
 function park(b,x,z,theta){
   // A mission can end on the edge of the narrower garden paths.
   if(!Ride.clear(outdoor,x,z)){
     const safe=Array.from({length:16},(_,k)=>[x+cos(k*PI/8),z+sin(k*PI/8)]).find(([u,v])=>Ride.clear(outdoor,u,v));
     if(!safe)return false;
     [x,z]=safe;
   }
   position(b,x,z,theta);
   return true;
 }
 function parkBike(spot){
   if(!cycle){pending=spot;return true}
   const {x,z,theta}=spot;
   const bike=nearest([x,z]);
   if(!bike||!park(bike,x,z,theta))return false;
   stopBeside(bike);env.focusBike();
   return true;
 }
 async function load(){
   cycle=await window.makeCycle({...env,parkable:true,loadRider:window.XiaomanCharacter.load});
   if(env.stopped)return;
   window.XiaomanCharacter.dress(cycle.body,window.XiaomanCharacter.look,window.XiaomanCharacter.design);
   wearBag(style);
   window.BagModel.syncSkin(scene,cycle.body);
   for(const [x,z] of [[-3.21,4.11],[12.41,9.56],[42.24,-2.62],[18.47,-12.92]]){
     const b={obj:env.group(scene)};
     b.obj.add(cycle.parked.clone());
     if(!park(b,x,z,0)){b.obj.removeFromParent();continue}
     bikes.push(b);
   }
   if(pending){parkBike(pending);pending=null}
   setHUD();
 }
 load().catch(error=>{if(!env.stopped){console.error(error);hint('自行车暂时没装好，可以先走走。')}});
 return {
   setOutfit,
   get speed(){return this.running?speeds.run:speeds[mode]},
   get style(){return canvas.dataset.gait||'a'},
   get action(){return this.running?'auto':mode},
   get running(){return mode==='run'||keys.has('ShiftLeft')||keys.has('ShiftRight')},
   get riding(){return riding()},get approaching(){return !!coming},
   aim(end){autoBrake=false;aimPoint=end},movement,approach:walkUp,hit,mount,cancel,clear,drive,layout,wearBag,parkBike,
   dispose(){
     if(cycle)window.XiaomanCharacter.undress(cycle.body);
     window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup,true);
     window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);
     for(const button of controls)button.onclick=button.onmousedown=null;
     stick.onpointerdown=stick.onpointermove=stick.onlostpointercapture=null;
     brake.onpointerdown=brake.onlostpointercapture=pin.onclick=null;
     stick.hidden=brake.hidden=pin.hidden=true;
     $('stage').classList.remove('on-bike');
   }
 };
};
