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

async function record(speed,{held=false,run=false,ageScale=1,baseline=false,fps=120}={}){
 const model=await modelPromise,player=XiaomanCharacter.player(model),bones={};
 model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b});
 const gait=baseline?null:makeGait(T,model);
 const dt=1/fps,frames=[];
 const inv=bones['foot.L'].getWorldQuaternion(quat()).invert();
 for(let i=1;i<=fps*4;i++){
  const time=i*dt;
  player.sample(held?'CarryWalk':'Walk',(time*speed/(held?.90:1))%1,time*.35%1);
  gait?.sample({moved:dt*speed*ageScale,dt,time,run,held,weight:1,scale:ageScale});
  model.scene.updateMatrixWorld(true);
  if(time<1)continue;
  const point=n=>bones[n].getWorldPosition(vec());
  const feet=['.L','.R'].map(s=>{
   const ankle=point('foot'+s),q=bones['foot'+s].getWorldQuaternion(quat()).multiply(inv);
   const soles=[-.079,.193].map(z=>vec(0,-.091,z).applyQuaternion(q).add(ankle));
   return {ankle,knee:point('shin'+s),soles,lowest:Math.min(...soles.map(v=>v.y))};
  });
  frames.push({feet,head:point('head'),pelvis:point('pelvis'),left:point('hand.L'),right:point('hand.R')});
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
