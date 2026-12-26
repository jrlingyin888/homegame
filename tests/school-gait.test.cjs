// Exercise the shipped Blender skeleton, including skin hierarchy and the town mixer.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
global.window=global;global.THREE=T;
require('../vendor/gltf-loader.js');
require('../character.js');
require('../school/gait.js');
const vec=(...v)=>new T.Vector3(...v),quat=()=>new T.Quaternion();
const modelPromise=new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync(path.join(__dirname,'../assets/xiaoman-school.glb'))).buffer,'');
const range=values=>Math.max(...values)-Math.min(...values);
const degrees=radians=>radians*180/Math.PI;
const bend=(a,b,c)=>degrees(a.clone().sub(b).angleTo(b.clone().sub(c)));

async function record(speed,{held=false,run=false,ageScale=1,baseline=false,fps=120,style,action}={}){
 const model=await modelPromise,player=XiaomanCharacter.player(model),bones={};
 model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b});
 const gait=baseline?null:makeGait(T,model);
 const dt=1/fps,frames=[];
 const inv=bones['foot.L'].getWorldQuaternion(quat()).invert();
 for(let i=1;i<=fps*4;i++){
  const time=i*dt;
  player.sample(held?'CarryWalk':'Walk',(time*speed/(held?.90:1))%1,time*.35%1);
  gait?.sample({moved:dt*speed*ageScale,dt,time,run,held,weight:1,scale:ageScale,style,action});
  model.scene.updateMatrixWorld(true);
  if(time<1)continue;
  const point=n=>bones[n].getWorldPosition(vec());
  const feet=['.L','.R'].map(s=>{
   const ankle=point('foot'+s),q=bones['foot'+s].getWorldQuaternion(quat()).multiply(inv);
   const soles=[-.079,.193].map(z=>vec(0,-.091,z).applyQuaternion(q).add(ankle));
   const hip=point('thigh'+s),knee=point('shin'+s);
   const thigh=degrees(Math.atan2(knee.z-hip.z,hip.y-knee.y));
   return {ankle,hip,knee,thigh,flex:bend(hip,knee,ankle),soles,lowest:Math.min(...soles.map(v=>v.y))};
  });
  const head=point('head'),pelvis=point('pelvis'),left=point('hand.L'),right=point('hand.R');
  const shoulder=point('upper_arm.L'),elbow=bend(shoulder,point('forearm.L'),left);
  const twist=shoulder.z-point('upper_arm.R').z;
  const lean=degrees(Math.atan2(head.z-pelvis.z,head.y-pelvis.y));
  frames.push({feet,head,pelvis,left,right,elbow,twist,lean});
 }
 gait?.reset();player.dispose();
 return frames;
}

test('walk uses more arm swing and lateral weight transfer than the original Walk clip',async()=>{
 const before=await record(1.3,{baseline:true}),after=await record(1.3);
 const wrist=frames=>range(frames.map(f=>f.left.z));
 assert.ok(wrist(after)>wrist(before)*1.38,'arm swing '+wrist(after)+' vs '+wrist(before));
 assert.ok(range(after.map(f=>f.pelvis.x))>.045);
 assert.ok(range(after.map(f=>f.head.z))>.012);
});

test('running includes alternating footfalls, an airborne phase and higher knees',async()=>{
 const walk=await record(1.3),run=await record(2.95,{run:true});
 const flight=run.filter(f=>f.feet.every(foot=>foot.lowest>.006)).length/run.length;
 assert.ok(flight>.14&&flight<.50,'running flight fraction '+flight);
 assert.ok(Math.max(...run.map(f=>f.feet[0].knee.y))-Math.max(...walk.map(f=>f.feet[0].knee.y))>.07);
 assert.ok(Math.min(...run.map(f=>f.left.y))>.82);
});

test('the planted thigh extends behind the hip and the recovering foot clears without marching',async()=>{
 const fps=240;
 for(const speed of [.86,1.3,1.76,2.95]){
  const run=speed>2,frames=await record(speed,{run,fps});
  for(const side of [0,1]){
   const feet=frames.map(f=>f.feet[side]),support=feet.filter(f=>f.lowest<.001);
   assert.ok(Math.min(...support.map(f=>f.thigh))<(run?-10:-5),'trailing leg at '+speed);
   assert.ok(Math.max(...feet.map(f=>f.thigh))<(run?68:35),'excess knee lift at '+speed);
   assert.ok(Math.min(...feet.map(f=>f.flex))>6,'locked knee at '+speed);
   const clearance=Math.max(...feet.map(f=>f.lowest));
   assert.ok(run?clearance>.14&&clearance<.235:clearance>.018&&clearance<.060,'clearance '+clearance);
   // A hard switch between the heel and toe pivots used to snap the
   // knee when the recovering shoe passed through level in the air.
   let snap=0;
   for(let i=2;i<feet.length;i++){
    const change=feet[i].flex-2*feet[i-1].flex+feet[i-2].flex;
    snap=Math.max(snap,Math.abs(change)*fps*fps);
   }
   assert.ok(snap<60000,'knee acceleration '+snap+' at '+speed);
  }
 }
});

test('the torso loads on each step while shoulders and arms counter the leading hip',async()=>{
 for(const speed of [1.3,2.95]){
  const run=speed>2,frames=await record(speed,{run});
  const lean=frames.map(f=>f.lean);
  assert.ok(Math.min(...lean)>(run?8:2)&&Math.max(...lean)<(run?20:11));
  assert.ok(range(lean)>(run?4:2),'stiff trunk at '+speed);
  assert.ok(range(frames.map(f=>f.elbow))>12,'elbow stays fixed');
  for(const [i,f] of frames.entries()){
   const [a,b]=f.feet,hip=a.hip.z-b.hip.z;
   if(Math.abs(hip)>.02)assert.ok(f.twist*hip<0,'chest and hips turn together');
   if(!i)continue;
   for(const side of [0,1]){
    if(f.feet[side].lowest>.00001||frames[i-1].feet[side].lowest<=.00001)continue;
    const wrists=[f.left,f.right];
    assert.ok(wrists[side].z<wrists[1-side].z-.30,'opposite arm leads at foot strike');
   }
  }
 }
});

test('bank into a running turn across ±π and recover upright without changing the camera',async()=>{
 const model=await modelPromise,player=XiaomanCharacter.player(model),bones={};
 model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b});
 const figure=new T.Group();figure.add(model.scene);
 const dt=1/60,gait=makeGait(T,model);
 function follow(direction){
  const offsets=[];
  for(let i=1;i<=150;i++){
   const time=i*dt,angle=direction*(2.92+1.6*T.MathUtils.clamp(time-1,0,.6));
   figure.rotation.y=Math.atan2(Math.sin(angle),Math.cos(angle));
   player.sample('Walk',time*2.95%1,time*.35%1);
   gait.sample({moved:2.95*dt,dt,time,run:true,held:false,weight:1,scale:1});
   const local=bone=>figure.worldToLocal(bone.getWorldPosition(vec()));
   offsets.push(local(bones.head).x-local(bones.pelvis).x);
  }
  gait.reset();
  return offsets;
 }
 try{
  const straight=follow(0);
  for(const sign of [-1,1]){
   const turn=follow(sign).map((offset,i)=>(offset-straight[i])*sign);
   assert.ok(turn[90]>.060&&turn[90]<.120,'lean toward the inside of the bend');
   assert.ok(Math.abs(turn.at(-1))<.001,'release the lean on the straight');
   assert.ok(turn.every((v,i)=>!i||Math.abs(v-turn[i-1])<.02),'discontinuous turn');
  }
 }finally{figure.remove(model.scene);player.dispose()}
});

test('contact feet lock to the ground at different speeds, character sizes and loads',async()=>{
 for(const [speed,run,held,ageScale] of [[.66564,false,true,1],[.86,false,false,1],[1.3,false,false,1.1125],[1.76,false,false,1],[2.95,true,false,1],[2.655,true,true,1.0375]]){
  const frames=await record(speed,{run,held,ageScale});
  let flat=0,worstDrift=0;
  for(const [i,f] of frames.entries()){
   assert.ok(Math.min(...f.feet.map(p=>p.lowest))>-.001,'sole below ground');
   if(!run)assert.ok(f.feet.some(p=>p.lowest<.001),'no supporting foot');
   if(!i)continue;
   f.feet.forEach(({ankle,soles},n)=>{
    const prev=frames[i-1].feet[n];
    if([...soles,...prev.soles].some(v=>Math.abs(v.y)>.00001))return;
    flat++;worstDrift=Math.max(worstDrift,Math.abs(ankle.z-prev.ankle.z+speed/120));
   });
  }
  assert.ok(flat>42&&worstDrift<.0001,'speed '+speed+', contacts '+flat+', drift '+worstDrift);
  if(held)assert.ok(range(frames.map(f=>f.right.z))<.16,'keep the tool steady');
 }
});

test('walk, run, slow down and stop blend continuously and release the bag and hands',async()=>{
 const model=await modelPromise,player=XiaomanCharacter.player(model);
 const bones={},fingers=[];
 model.scene.traverse(b=>{
  if(b.isBone)bones[b.userData.name||b.name]=b;
  const i=b.morphTargetDictionary?.GripLeft;
  if(i!==undefined)fingers.push(()=>b.morphTargetInfluences[i]);
 });
 const bag=new T.Group();bag.name='小满的书包';bag.position.y=.151;
 bag.userData.charm=new T.Group();bones.spine.add(bag);
 const gait=makeGait(T,model),dt=1/60;
 let speed=0,weight=0,distance=0,prev=null,curl=0,bounce=0;
 for(let i=1;i<=360;i++){
  const time=i*dt,run=time>1.4&&time<3.5,target=time<4.7?(run?2.95:1.76):0;
  speed+=T.MathUtils.clamp(target-speed,-12*dt,(run?10:7)*dt);
  const moved=dt*speed;
  distance+=moved;
  weight+=((moved?1:0)-weight)*(1-Math.exp(-dt*16));
  const moving=moved>.00001||weight>.025;
  player.sample(moving?'Walk':'Idle',distance%1,time*.35%1,weight);
  if(moving)gait.sample({moved,dt,time,run,held:false,weight,scale:1});
  else gait.reset();
  const head=bones.head.getWorldPosition(vec()),foot=bones['foot.L'].getWorldPosition(vec());
  curl=Math.max(curl,...fingers.map(get=>get()));bounce=Math.max(bounce,Math.abs(bag.position.y-.151));
  if(!prev)assert.ok(Math.abs(foot.z)<.01,'no instant split on takeoff');
  else{
   assert.ok(head.distanceTo(prev.head)<.04,'head jerk at '+time);
   assert.ok(foot.distanceTo(prev.foot)<.12,'foot jerk at '+time);
  }
  prev={head,foot};
 }
 assert.ok(curl>.6&&bounce>.01);
 assert.equal(bag.position.y,.151);assert.equal(bag.userData.charm.rotation.z,0);
 assert.ok(fingers.every(get=>get()===0));
 bag.removeFromParent();player.dispose();
});

test('town defaults to A, retains the preview cadence and swings opposite hands and feet',async()=>{
 const defaultWalk=await record(1.3);
 for(const [style,walkStride,runStride] of [['a',1.062,1.91],['b',1.005,2.04],['c',1.118,1.834]]){
  for(const speed of [.86,1.3,1.76,2.95]){
   const run=speed===2.95;
   const frames=await record(speed,{style,run,action:'auto'});
   const z=frames.map(f=>f.feet[0].ankle.z-f.feet[1].ankle.z);
   const opposite=frames.filter((f,i)=>z[i]*(f.left.z-f.right.z)<0);
   assert.ok(opposite.length/frames.length>.93,'counter swing '+style+' at '+speed);
   if(style==='a'&&speed===1.3)for(const [i,f] of frames.entries()){
    assert.ok(defaultWalk[i].right.distanceTo(f.right)<1e-5);
    assert.ok(defaultWalk[i].feet[0].ankle.distanceTo(f.feet[0].ankle)<1e-5);
   }
   const cycles=[];
   for(let i=1;i<z.length;i++)if(z[i-1]<=0&&z[i]>0)
    cycles.push((i-z[i]/(z[i]-z[i-1]))/120);
   assert.ok(cycles.length>1);
   const spacing=speed*(cycles.at(-1)-cycles[0])/(cycles.length-1);
   const expected=run?runStride:speed===1.3?walkStride:makeStride.lengthAt(style,'walk',speed);
   assert.ok(Math.abs(spacing-expected)<.001,'distance per cycle '+spacing+' at '+speed);
  }
 }
});

test('skipping repeats a foot strike, waving raises one hand and airplane opens both arms',async()=>{
 for(const style of ['a','b','c']){
  const skip=await record(1.86,{action:'skip',style});
  const strikes=[];
  for(let i=1;i<skip.length;i++)for(const side of [0,1]){
   if(skip[i].feet[side].lowest<.00005&&skip[i-1].feet[side].lowest>=.00005)strikes.push(side);
  }
  assert.ok(strikes.length>=11);
  for(let i=2;i<strikes.length;i++)assert.notEqual(strikes[i],strikes[i-2],'skip needs paired landings');
  const wave=await record(1.25,{action:'wave',style});
  assert.ok(wave.filter(f=>f.right.y>f.head.y-.04&&f.left.y<1).length>120);
  assert.ok(wave.some(f=>f.right.y<.9),'relax the hand between greetings');
  const plane=await record(2.62,{action:'plane',style});
  assert.ok(plane.every(f=>f.left.x-f.right.x>1.13));
  assert.ok(plane.some(f=>f.feet.every(p=>p.lowest>.006)));
  for(const frames of [skip,wave,plane]){
   assert.ok(frames.every(f=>f.feet.every(p=>p.lowest>-.0001)));
  }
 }
 for(const [action,speed] of [['skip',1.86],['plane',2.62],['wave',1.25]]){
  const held=await record(speed,{held:true,action});
  assert.ok(range(held.map(f=>f.right.z))<.05);
  assert.ok(held.every(f=>f.right.y<1&&f.left.x-f.right.x<.65));
 }
});

test('switch gestures and styles mid-step without snapping limbs or sinking into the road',async()=>{
 const model=await modelPromise,player=XiaomanCharacter.player(model),gait=makeGait(T,model),bones={};
 model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b;});
 const dt=1/60,footInv=bones['foot.L'].getWorldQuaternion(quat()).invert();
 const route=[['start','a',1.3],['auto','b',2.95],['skip','a',1.86],['plane','a',2.62],
   ['wave','c',1.25],['start','a',1.3],['plane','c',2.62],['skip','b',1.86],['auto','a',0]];
 let speed=0,weight=0,distance=0,prev;
 try{
  for(let i=1;i<route.length*60;i++){
   const time=i*dt,[action,style,target]=route[Math.floor(time)];
   speed+=T.MathUtils.clamp(target-speed,-12*dt,10*dt);
   weight+=((speed?1:0)-weight)*(1-Math.exp(-dt*16));
   distance+=dt*speed;
   const moving=speed>.00001||weight>.025;
   player.sample(moving?'Walk':'Idle',distance%1,time*.35%1,weight);
   if(moving)gait.sample({moved:dt*speed,time,dt,run:target===2.95,style,action,weight,scale:1,held:false});
   else gait.reset();
   model.scene.updateMatrixWorld(true);
   const now={};
   for(const id of ['head','hand.L','hand.R','foot.L','foot.R']){
    now[id]=bones[id].getWorldPosition(vec());
    const limit=id==='head'?.035:id.startsWith('foot')?.095:.15;
    if(prev)assert.ok(prev[id].distanceTo(now[id])<limit,id+' jerk at '+time);
    if(moving&&id.startsWith('foot')){
     const q=bones[id].getWorldQuaternion(quat()).multiply(footInv);
     for(const z of [-.079,.193])
      assert.ok(vec(0,-.091,z).applyQuaternion(q).add(now[id]).y>-.0001,id+' below road at '+time);
    }
   }
   prev=now;
  }
 }finally{gait.reset();player.dispose()}
});

test('a short wave starts on this trip regardless of the town clock or previous action',async()=>{
 const model=await modelPromise,player=XiaomanCharacter.player(model),gait=makeGait(T,model),bones={};
 model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b;});
 try{
  for(const start of [2.56,7.1,18.65]){
   let raised=false;
   for(let i=0;i<=36;i++){
    const dt=1/60,time=start+i*dt;
    player.sample('Walk',i*dt,time*.35%1);
    gait.sample({time,dt,moved:1.25*dt,action:'wave'});
    const height=bones['hand.R'].getWorldPosition(vec()).y;
    if(i===0)assert.ok(height<1,'start with a relaxed arm');
    if(height>bones.head.getWorldPosition(vec()).y-.04)raised=true;
   }
   assert.ok(raised,'wave before the first 0.6 s at '+start);
   gait.reset();
  }
 }finally{gait.reset();player.dispose()}
});
