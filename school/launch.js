(async function(){
'use strict';
const $=id=>document.getElementById(id),canvas=$('game');
const host=window.frameElement.school;
let music=host.music;
function song(){
 music=!music;host.setMusic(music);updateMusic();
}
function updateMusic(){
 for(const id of ['music','a-song'])$(id).setAttribute('aria-pressed',String(music));
}
const chime=host.ring;
updateMusic();
if(host.flat){
 const studio=makeStudio({T:window.THREE,flat:true},{song,collection:host.collection,leave(to){if(to==='school')studio.nextDay();host.leave({school:to==='school'})}});
 studio.show();document.body.dataset.ready='yes';return;
}
const env=parent.makeYard(canvas,()=>{},{rideOnly:true});
env.loadRider=parent.XiaomanCharacter.load;
window.releaseSchool=()=>env.dispose();
const {T,scene,renderer,camera,box,cyl,twig,oval,piece,bake,part,girl,sun}=env;
const cycle=await makeCycle(env);
BagModel.syncSkin(scene,cycle.body);
const vec=(...v)=>new T.Vector3(...v),pi=Math.PI,tau=2*pi,{sin,cos,hypot}=Math,clamp=T.MathUtils.clamp;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
let s=host.routeState||Ride.start(),wide=false,portraitZoom=false,paused=false,width=0,height=0;
let overlay=false,toSchool=false,parked=0,worn,dayOver=false,rideStarted=false;
const keys=new Set(),input={x:0,z:0,brake:false};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const stiff=(x,b,t,dt)=>x+(b-x)*(1-Math.exp(-t*dt));
const cream='#fff8d8',wood='#8f5638',gold='#ffbd45',ink='#4c3b2b';
const follow={x:s.x+.9,z:s.z,zoom:1};
const boxes=Ride.stops.map((place,i)=>{
 const {x,z,bx,bz,color}=place;
 const root=piece(scene,bx,0,bz);
 box(root,0,.57,0,.137,.96,.137,wood,.028);
 box(root,0,.19,0,.254,.17,.254,wood,.022);
 box(root,0,1.09,0,.57,.443,.42,color,.071);
 box(root,0,1.292,0,.634,.105,.49,color,.047);
 box(root,0,1.16,.206,.42,.06,.024,ink,.009);
 box(root,0,1.221,.225,.464,.039,.085,cream,.014);
 box(root,0,1.026,.221,.208,.115,.026,cream,.01);
 for(const sign of [-1,1])twig(root,[sign*.087,1.063,.239],[0,1.005,.24],.008,.008,color);
 const flag=piece(root,.291,1.09,0);
 cyl(flag,0,.167,0,.016,.016,.362,wood);
 box(flag,0,.283,.09,.036,.127,.206,gold,.009);
 oval(root,.308,1.09,0,.021,.041,.041,gold);
 bake(root);
 const zone=new T.Group();scene.add(zone);zone.position.set(x,.144,z);
 function ring(a,b,c,opacity){
  const m=new T.Mesh(new T.RingGeometry(a,b,60),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,opacity,depthWrite:false}));
  m.rotation.x=-pi/2;zone.add(m);return m;
 }
 const fill=ring(0,.98,'#ffdc64',.34),edge=ring(.945,1.0,'#fffde6',1);
 const sunburst=ring(.865,.9,'#ffbd32',.8);
 const travelling=piece(scene);cycle.letter(travelling,color);bake(travelling);travelling.visible=false;
 const pin=document.createElement('div'),stamp=document.createElement('div');
 pin.className='pin';stamp.className='stamp';
 for(const el of [pin,stamp]){el.style.setProperty('--color',color);el.innerHTML=icon('mail')+place.name;}
 stamp.append(document.createElement('em'));
 $('pins').append(pin);$('stamps').append(stamp);
 const sparkles=Array.from({length:12},(_,k)=>{
   const mesh=new T.Mesh(new T.OctahedronGeometry(.04+(k%4)*.009),new T.MeshBasicMaterial({color:[cream,color,gold][k%3]}));
   mesh.visible=false;scene.add(mesh);return mesh;
 });
 return {place,flag,zone,fill,edge,sunburst,pin,stamp,travelling,sparkles};
});
const here=document.createElement('div');here.className='me';$('pins').append(here);
const dust=new T.Group();scene.add(dust);
const petals=Array.from({length:45},(_,i)=>{
 const m=new T.Mesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:i%3?'#ffcab7':'#fff7da',transparent:true,opacity:.84}));
 m.scale.set(.045,.011,.024);dust.add(m);return m;
});
const shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:'#693f29',opacity:.16,transparent:true,depthWrite:false}));
shadow.rotation.x=-pi/2;shadow.scale.set(.272,.84,1);cycle.body.add(shadow);shadow.position.y=.021;
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.013;
const extra=[
 [-12.06,-11.03,-.5,-4.02],[-11.96,-3.88,-.6,.05],[13.64,4.04,18.53,8.1],[19.59,4.04,24.47,8.1],
 [32.85,-10.83,51.17,-4.2],[35.62,1.64,41.26,5.24],[49.14,-1.98,55.78,1.68],
 [52.14,-9.74,56.92,-6.15],[49,3.52,55.6,6.96],[16.58,7.94,17.25,8.68],
 [22.54,7.94,23.21,8.68],[38.95,4.96,39.69,5.72],[25.01,-13,29.99,8.56],[25.01,10.13,29.99,18]
];
const rideable=(x,z)=>env.walkable([x,z])&&!extra.some(b=>x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3]);
function floor(x,z){
 if(x>24.88&&x<30.12&&Math.abs(z-9.35)<1.4)return .12+.043*clamp(Math.min(x-24.88,30.12-x)/.5,0,1);
 if(((x-41.43)/8.46)**2+((z-12.75)/3.67)**2<1)return .166;
 return Math.max(.117,env.floorAt(x,z));
}
const count=()=>Ride.stops.filter(p=>p.bit&s.done).length;
let toastUntil=0,bellUntil=0,lastBell=-1;
function notify(message,time=2.5){
 $('notice').textContent=message;toastUntil=s.clock+time;
}
function bell(){
 if(paused||s.clock-lastBell<.29)return;
 chime();lastBell=s.clock;s.bellAt=s.clock;bellUntil=s.clock+.8;
}
function closeup(){
 if(wide)map();
 portraitZoom=!portraitZoom;
 $('closeup').setAttribute('aria-pressed',String(portraitZoom));
}
function map(){
 if(portraitZoom)closeup();
 wide=!wide;$('map').setAttribute('aria-pressed',String(wide));
}
let pointer=null,brake=null;
function clearMotion(){
 pointer=null;brake=null;keys.clear();
 $('knob').style.transform='';$('brake').classList.remove('active');
}
function pause(){
 if(paused){$('help').close();paused=false;last=null;canvas.focus();return;}
 clearMotion();paused=true;
 $('record').textContent='骑了 '+Math.round(s.distance)+' 米，已送到 '+count()+' 家。';
 $('help').showModal();
}
function reset(){
 if(paused)pause();if(wide)map();if(portraitZoom)closeup();
 s=Ride.start();last=null;follow.x=s.x+.9;follow.z=s.z;follow.zoom=1;
 toastUntil=bellUntil=0;lastBell=-1;clearMotion();lastShadow=-10;
}
$('pause').onclick=pause;$('help').oncancel=e=>{e.preventDefault();pause()};$('again').onclick=reset;$('resume').onclick=pause;
$('closeup').onclick=closeup;$('music').onclick=song;$('map').onclick=map;$('bell').onclick=bell;
$('brake').onpointerdown=e=>{e.preventDefault();brake=e.pointerId;$('brake').setPointerCapture(brake);$('brake').classList.add('active')};
const hot=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','KeyB','KeyR','KeyP','KeyM','KeyV','KeyC','KeyH'];
window.addEventListener('keydown',e=>{
 if(overlay||e.metaKey||e.ctrlKey||e.altKey||!hot.includes(e.code))return;
 if(paused){if(e.code==='KeyP'&&!e.repeat)pause();return;}
 e.preventDefault();if(e.repeat)return;
 if(e.code==='KeyP')return pause();
 if(e.code==='KeyM')return song();
 if(e.code==='KeyR')return reset();
 if(e.code==='KeyV')return map();
 if(e.code==='KeyC')return closeup();
 if(e.code==='KeyB')return bell();
 if(e.code==='KeyH')return $('raise-hand').click();
 keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',clearMotion);
document.addEventListener('visibilitychange',()=>{
 clearMotion();last=null;
});
function grab(e){
 if(paused||pointer||e.button!==0)return;
 e.preventDefault();const el=e.currentTarget;el.setPointerCapture(e.pointerId);
 pointer={id:e.pointerId,el,x:e.clientX,y:e.clientY};
}
$('stick').onpointerdown=canvas.onpointerdown=grab;
window.addEventListener('pointermove',e=>{
 if(e.pointerId!==pointer?.id)return;
 pointer.x=e.clientX;pointer.y=e.clientY;
});
function lift(e){
 if(e.pointerId===brake){brake=null;$('brake').classList.remove('active')}
 if(e.pointerId===pointer?.id){pointer=null;$('knob').style.transform=''}
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(k,lift);
let az=.255,el=.51;
function project(x,y,z){
 const v=vec(x,y,z).project(camera);return [(v.x+1)*width*.5,(1-v.y)*height*.5];
}
function controls(){
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 let x=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),z=held('ArrowDown','KeyS')-held('ArrowUp','KeyW');
 if(pointer){
  const rect=pointer.el.getBoundingClientRect();
  const stick=pointer.el===$('stick');
  const [ox,oy]=stick?[rect.width/2,rect.height/2]:project(s.x,follow.zoom>1.6?.4:.75,s.z);
  const u=pointer.x-rect.left-ox,v=pointer.y-rect.top-oy;
  if(stick){
   x=u;z=v;
  }else{
   const scale=Math.max(.21,sin(el));
   x=u*cos(az)+v*sin(az)/scale;z=v*cos(az)/scale-u*sin(az);
  }
  const mag=hypot(x,z),r=stick?rect.width*.31:76;
  const mult=mag<(stick?6:14)?0:1/Math.max(mag,r);
  x*=mult;z*=mult;
 }
 const norm=Math.max(1,hypot(x,z));input.x=x/norm;input.z=z/norm;
 input.brake=keys.has('Space')||brake!==null;
 $('knob').style.transform='translate('+(input.x*54)+'%,'+(input.z*54)+'%)';
 $('brake').classList.toggle('active',input.brake);
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(w===width&&h===height)return;
 width=w;height=h;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65,1870/Math.max(w,h)));
 renderer.setSize(w,h,false);
}
function frameCamera(dt){
 const portrait=width<height*.94;
 const k=follow.zoom=stiff(follow.zoom,wide?2:portraitZoom?0:1,9,dt);
 const t=clamp(k-1,0,1),close=clamp(1-k,0,1),ratio=width/height;
 az=.245*(1-t)+.102*close;el=.527+.098*(portrait?1:0)+t*.37-.178*close;
 const lead=clamp((s.v*.185+.4),0,1.38)*(1-close*.7);
 follow.x=stiff(follow.x,s.x+cos(s.theta)*lead+(s.distance===0?.5*(1-close):0),6.2,dt);
 follow.z=stiff(follow.z,s.z+sin(s.theta)*lead,6.2,dt);
 const view=(Math.max(portrait?5.85:8.5,(portrait?11.5:6.28)*ratio)+s.v*.21)*(1-close*(portrait?.35:.411));
 const mapWidth=Math.max(80,ratio*34);
 const w=view+(mapWidth-view)*t,h=w/ratio;
 camera.left=-w/2;camera.right=w/2;camera.bottom=-h/2;camera.top=h/2;
 camera.near=.1;camera.far=168;
 const target=vec(follow.x+(19.7-follow.x)*t,1.21-(portrait?.71:0)+t*.76-close*(portrait?-.24:.085),follow.z+(2.54-follow.z)*t);
 camera.position.set(sin(az)*cos(el),sin(el),cos(az)*cos(el)).multiplyScalar(74).add(target);
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function pins(){
 const t=s.clock,small=width<650;
 for(const entry of boxes){
  const {place,pin,zone,stamp,flag,travelling,sparkles}=entry;
  const active=s.gift?.place===place,delivered=!!(place.bit&s.done);
  const y=active?s.gift.t:0;
  zone.visible=!delivered&&!wide;
  zone.scale.setScalar(1+.042*sin(t*3));
  entry.fill.material.color.set(s.near===place?'#70ecbb':'#ffcd45');
  entry.fill.material.opacity=s.near===place?.62:.4;
  flag.rotation.x=delivered?pi*.47:0;
  const [px,py]=project(place.bx,1.73,place.bz);
  const outside=px<37||px>width-37||py<38||py>height-80;
  pin.style.display=(outside||wide&&small||delivered||active)?'none':'flex';
  pin.style.transform='translate(calc('+px+'px - 50%),calc('+py+'px - 100%))';
  if(stamp.classList.contains('sent')!==delivered){
   stamp.classList.toggle('sent',delivered);stamp.lastElementChild.textContent=delivered?'✓':'';
  }
  travelling.visible=active&&y>=.34&&y<1.04;
  if(travelling.visible){
   const phase=clamp((y-.34)/.7,0,1);
   const p=cycle.envelopes[Ride.stops.indexOf(place)].getWorldPosition(vec());
   travelling.position.copy(p).lerp(vec(place.bx,1.16,place.bz+.2),phase);
   travelling.position.y+=1.05*sin(phase*pi);travelling.scale.setScalar(1+.72*sin(phase*pi));
   travelling.rotation.set(-phase*1.22,.4*sin(phase*pi),-.42*sin(phase*tau));
   travelling.quaternion.slerp(cycle.envelopes[Ride.stops.indexOf(place)].getWorldQuaternion(new T.Quaternion()),1-T.MathUtils.smoothstep(phase,0,.42));
  }
  sparkles.forEach((m,i)=>{
   const f=clamp((y-1.02)*2,0,1);
   m.visible=active&&f>0;
   if(m.visible){const a=tau*i/12;m.position.set(place.bx+f*cos(a)*.96,1.26+sin(f*pi*.8)*(.7+i%3*.35),place.bz+sin(a)*f*.84);m.scale.setScalar(1-f*f)}
  });
 }
 const [x,y]=project(s.x,1,s.z);
 here.style.display=wide?'block':'none';here.style.transform='translate('+(x-14)+'px,'+(y-14)+'px) rotate('+s.theta+'rad)';
}
function write(id,value){if($(id).textContent!==value)$(id).textContent=value;}
function hud(){
 const p=Ride.guide(s),n=count();
 write('speed',(s.v*3.6).toFixed(1));write('distance',Math.floor(s.distance)+' m');
 write('district','春日小镇 · '+(s.x<10?'田园小路':s.x<25?(s.z>1?'邻里老街':'早市广场'):s.x<30?'小木桥':'春芽小学'));
 write('score',n+' / 3');
 let title='',caption='',angle=0;
 if(p)angle=Math.atan2(p.z-s.z,p.x-s.x);
 if(wide){title='小镇全景';caption=`橙色标记是${TownPlayer.name}，再点地图回到车旁`;}
 else if(s.gift){title='给'+s.gift.place.name+'送信';caption=s.gift.t<1.03?`${TownPlayer.name}停稳了，取出信件…`:'送到了！';}
 else if(s.near){title=s.near.name+'到了';caption=s.v>.06?'松开方向，或按住刹车停稳':`停稳一下，${TownPlayer.name}就会投信`;}
 else if(s.blocked>0){title='前面过不去啦';caption='换个方向，绕开障碍物';}
 else if(!p){title='三封信都送到了！';caption='继续自由骑行，或在暂停里重新出发';}
 else if(p.id==='bridge'){title='沿着石板路，骑过小木桥';caption='河对岸还有信要送';}
 else {
   title=s.distance<.1?'向右骑，去林奶奶家':p.name+'  ·  '+Math.max(1,Math.round(Ride.len(s,p)))+' 米';
   caption=s.distance<.1?'拖动摇杆，或按 → 开始骑车':'找'+p.noun+'，在信箱前的光圈里停稳';
 }
 write('sign',title);write('subtitle',caption);
 const marker=wide?'mapIcon':s.gift||s.near?'mail':!p?'bicycle':'arrow';
 const use=$('needle').firstElementChild;
 if(use.getAttribute('href')!=='#'+marker)use.setAttribute('href','#'+marker);
 if(marker!=='arrow')angle=0;
 $('guide').classList.toggle('ready',!!s.near);
 $('needle').style.transform='rotate('+angle+'rad)';
 $('ringing').classList.toggle('show',s.clock<bellUntil);$('notice').classList.toggle('show',s.clock<toastUntil);
 $('bell').classList.toggle('active',s.clock<lastBell+.24);
 canvas.dataset.ride=JSON.stringify({x:s.x,z:s.z,speed:s.v,crank:s.crank,done:s.done,paused});
}
let last=null,lastShadow=-10;
const goal={x:42.24,z:-2.58},park=piece(scene,goal.x,.176,goal.z);
for(const [r,R,color,alpha] of [[0,1.21,'#49d4a7',.52],[1.10,1.17,'#fffecc',.98],[.95,1.02,'#1b9773',.97]]){
 const m=new T.Mesh(new T.RingGeometry(r,R,64),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:alpha,depthWrite:false}));
 m.rotation.x=-pi/2;park.add(m);
}
function schoolGuide(){
 const pin=$('school-pin');
 const [x,y]=project(goal.x,.75,goal.z);
 const visible=toSchool&&x>65&&x<width-65&&y>48&&y<height-10;
 pin.style.display=visible?'flex':'none';pin.style.transform='translate(calc('+x+'px - 50%),calc('+y+'px - 100%))';
 park.visible=toSchool&&!wide;park.scale.setScalar(1+sin(s.clock*3)*.045);
 if(!toSchool||s.gift||wide)return;
 const at=Ride.len(s,goal)<1.61,dx=goal.x-s.x;
 let name='向右骑，过小木桥',help='按 → 或拖动摇杆，沿石板路骑车',target={x:30.8,z:9.35};
 if(s.x>29.6){
  target={x:goal.x,z:9.35};
  name='向右骑到操场路口';help='路口还有 '+Math.max(1,Math.ceil(dx))+' 米，到路口后往上骑';
  if(Math.abs(dx)<1.7||s.z<6&&s.x>40.8){
   target=goal;name='往上骑，去教学楼';help='按 ↑ ，到绿色圆圈里停车';
   if(s.z<goal.z-1)name='回到校门口';
  }else if(dx<0){target={x:goal.x,z:Math.max(goal.z,s.z)};name='往左骑，回到教学楼前';help='沿着竖直的石板路往上骑'}
  else if(s.z<6&&s.x<40.8){name='先回到操场上边';help='绕过图书馆，再沿石板路往上骑';target.x=s.x}
 }else if(s.x<24.5&&Math.abs(s.z-9.35)>1.18){
  target={x:23.5,z:9.35};name='先回到老街的石板路';help='找到朵朵家旁边的小木桥';
 }
 if(at){name='校门到了！';help='松开方向，停稳就能进校园'}
 else if(s.blocked>0){name='绕一绕，跟着箭头走';help='试试换个方向，回到石板路'}
 write('sign',name);write('subtitle',help);
 $('needle').firstElementChild.setAttribute('href','#arrow');
 $('needle').style.transform='rotate('+Math.atan2(target.z-s.z,target.x-s.x)+'rad)';
 $('guide').classList.toggle('ready',at);
}
function wear(){
 const b=studio.bag();
 worn=BagModel.wear(T,cycle.spine,b);lastShadow=-10;
 $('currentBag').src=studio.thumb(b);$('bags').title=b.name+' · 打开书包屋';
 canvas.dataset.bag=b.name;
}
function hold(){
 if(paused)pause();
 clearMotion();overlay=true;last=null;
}
function resume(){
 rideStarted=true;
 clearMotion();overlay=false;last=null;canvas.focus();
}
function openStudio(){hold();studio.show()}
function route(school){
 toSchool=school;parked=0;
 write('game-title',school?`${TownPlayer.name}去上学`:`${TownPlayer.name}骑车送信`);
}
function visit(school,spot){
 hold();host.leave({school,spot});
}
// A previous trip may have ended at school. Reopening the studio from home
// uses the town's location until this ride actually starts.
window.ridingOnCampus=()=>rideStarted&&s.x>29;
window.saveRide=()=>({...s,v:0,cadence:0,foot:1,gift:null});
function arrive(){
 hold();chime(true);
 const b=studio.bag(),day=studio.day(),info=Packing.info(day);
 $('a-souvenir').src=studio.thumb(b);
 $('a-memory').textContent='第 '+day+' 天，背着「'+b.name+'」到校。'+studio.provisionsNote()+
   (studio.packed()?'书包里还有'+studio.packedNames().join('、')+'。':'今天上'+info.lessons.join('和')+'课。');
 studio.nextDay();dayOver=true;$('a-arrival').showModal();
}
$('a-enter').onclick=()=>{$('a-arrival').close();route(false);visit(true)};
$('a-free').onclick=()=>{$('a-arrival').close();route(false);resume()};
$('a-tomorrow').onclick=()=>{$('a-arrival').close();route(false);openStudio()};
$('a-arrival').oncancel=e=>{e.preventDefault();$('a-free').click()};
$('bags').onclick=$('changeBag').onclick=openStudio;
$('raise-hand').onclick=()=>{
 if(s.v>.12||s.gift||s.foot<.90){notify('先停稳，再和大家挥手吧',1.3);return}
 if(s.clock-(s.waveAt??-10)<1.65)return;
 s.waveAt=s.clock;notify('嗨，今天也一起玩吧！',1.55);
};

$('walkSchool').onclick=()=>visit(true);
$('step-off').onclick=()=>{
 if(s.gift){notify(`等${TownPlayer.name}把信送到再下车吧！`,1.4);return}
 s.v=0;s.cadence=0;s.foot=1;
 visit(false,{x:s.x,z:s.z,theta:s.theta});
};
const studio=makeStudio(env,{song,collection:host.collection,leave(to){
 wear();
 if(to==='town'){visit(false);return}
 if(to==='school'&&(dayOver||Ride.len(s,goal)<2)){reset();dayOver=false}
 route(to==='school');resume();
}});
wear();
function loop(now){
 if(!paused&&!document.hidden&&!overlay){
   resize();
   const dt=last===null?0:clamp((now-last)*.001,0,.18);
   last=now;controls();
   // Slow down at the turn so children have time to line up with the path.
   if(toSchool){
    if(s.z>6.8&&s.z<11.5&&s.x>39.8&&s.x<42.2&&input.x>.5&&Math.abs(input.z)<.18)
     input.x*=clamp((42.16-s.x)*.39,.12,1);
    if(Ride.len(s,goal)<1.3&&input.z<-.45)input.brake=true;
   }
   const before=s.done;
   Ride.step(s,input,dt,rideable);
   if(before!==s.done){
     const place=Ride.stops.find(v=>(v.bit&s.done)&&!(v.bit&before));
     chime(true);notify(place.name+'  ·  '+TownPlayer.text(place.message));
   }
   const y=floor(s.x,s.z);girl.position.set(s.x,y,s.z);cycle.pose(s,y);
   worn.rotation.z=.015*s.lean+sin(s.crank*2)*.011*s.cadence;
   worn.userData.charm.rotation.z=sin(s.crank)*s.cadence*.15+.6*s.lean;
   frameCamera(dt);
   env.animate(dt,s.clock);
   pins();hud();schoolGuide();
   parked=toSchool&&Ride.len(s,goal)<1.61&&s.v<.07?parked+dt:0;
   if(parked>.42)arrive();
   dust.visible=!reduced&&!wide;
   if(dust.visible)petals.forEach((p,i)=>{
     const a=s.clock,b=(a*.31+i*1.93)%4.1;
     p.position.set(s.x+((i*3.71-s.x+.34*a+1200)%12)-6+.18*sin(b*3),4.1-b,s.z+((i*2.9-s.z+900)%9)-4.5);
     p.rotation.set(b*2+i,a+i,.2*a+2.3*i);
   });
   if(s.clock-lastShadow>(s.v>.1?.083:.36)||before!==s.done){
     renderer.shadowMap.needsUpdate=true;lastShadow=s.clock;
   }
   renderer.render(scene,camera);
 }
 requestAnimationFrame(loop);
}
resize();frameCamera(0);canvas.focus();loop(performance.now());
openStudio();
if(host.mode==='gallery')$('a-stage-show').click();
document.body.dataset.ready='yes';
})().catch(e=>{
 console.error(e);
 const load=document.getElementById('load');
 load.querySelector('b').textContent='暂时没能打开上学日';
 const back=document.createElement('button');
 back.textContent='回小镇，切到画册视角也能整理书包';
 back.onclick=()=>window.frameElement.school.leave();
 load.querySelector('span').replaceChildren(back);
});
