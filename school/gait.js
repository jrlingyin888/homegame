// Distance-driven locomotion for the school rig. Work in the figure's local
// frame (+Z forward), so corners, camera rotation and growing up don't affect IK.
window.makeGait=function makeGait(T,model){
 const {sin,cos,PI,exp,sqrt}=Math,tau=PI*2;
 const V=(...xyz)=>new T.Vector3(...xyz),Q=()=>new T.Quaternion();
 const turn=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 const {lerp,smoothstep}=T.MathUtils;
 const bone={},rest={},idle={},fingers=[];
 model.scene.traverse(b=>{
  for(const name of ['GripLeft','GripRight']){
   const i=b.morphTargetDictionary?.[name];
   if(i!==undefined)fingers.push(value=>{b.morphTargetInfluences[i]=value});
  }
  if(!b.isBone)return;
  const id=b.userData.name||b.name;
  bone[id]=b;
  const parent=b.parent;
  rest[id]=parent.isBone?rest[parent.userData.name||parent.name].clone().multiply(b.quaternion):b.quaternion.clone();
 });
 // Match the current Idle or CarryIdle keyframe when taking the first step
 // and when coming to rest. A tool stays cradled even during a sprint.
 for(const name of ['Idle','CarryIdle']){
  const clip=model.animations.find(c=>c.name===name),tracks={};
  for(const t of clip.tracks)if(t.name.endsWith('.quaternion')||t.name==='pelvis.position')
   tracks[t.name]=t.createInterpolant();
  idle[name]={duration:clip.duration,tracks};
 }
 const legs=[1,-1].map(side=>{
  const suffix=side===1?'.L':'.R',thigh='thigh'+suffix,shin='shin'+suffix,foot='foot'+suffix;
  return {side,thigh,shin,foot,upper:'upper_arm'+suffix,lower:'forearm'+suffix,hand:'hand'+suffix,
   a:bone[shin].position.length(),b:bone[foot].position.length()};
 });
 const up=V(0,1,0);
 let phase=0,speed=0,running=0,active=false,bag=null,bagHeight=0;
 function reset(){
  if(!active)return;
  if(bag){
   bag.position.y=bagHeight;bag.rotation.x=bag.rotation.z=0;
   bag.userData.charm.rotation.z=0;bag=null;
  }
  for(const curl of fingers)curl(0);
  active=false;phase=speed=running=0;
 }
 // Plant the heel, roll the sole flat and pivot off the toe. The planted
 // contact moves back by exactly the distance the figure has moved forward.
 // The swing Hermite curve matches this velocity at both ends of the stride.
 const walkSupport=.60,runSupport=.34;
 // Align the moment each ankle passes under its hip in both cycles. That
 // keeps a planted shoe in place when the child toggles running mid-step.
 const walkContact=walkSupport*.5,runContact=runSupport*.414;
 const alignment=walkContact-runContact;
 function step(p,stride,run){
  const support=run?runSupport:walkSupport,heel=run?-.095:-.205,toe=run?.72:.47;
  const t=Math.max(0,(p-support)/(1-support));
  let pitch=0,lift=0,z=stride*((run?runContact:walkContact)-p);
  if(!t){
   pitch=heel*(1-smoothstep(p,0,run?.066:.116))+toe*smoothstep(p,run?.191:.427,support);
  }else{
   const swing=smoothstep(t,0,1);
   z+=stride*swing;
   // Fold the lower leg early, then bring the knee forward under the
   // chest. Keep a little more bend while reaching for the landing.
   if(run)z+=.078*sin(PI*t)**2-.047*sin(PI*smoothstep(t,.60,1));
   pitch=lerp(toe,heel,smoothstep(t,.13,.90))+(run?.32:.088)*sin(PI*smoothstep(t,0,.56));
   lift=sin(PI*t)**2*(run?.231*(1-.064*sin(t*tau)):.070*(1+.37*sin(t*tau)));
  }
  return {pitch,z,lift};
 }
 // Each shoe rotates around the farthest ground-side point of its sole.
 function target(leg,p,stride,blend,weight){
  const a=step(p,stride,false),b=step((p+1-alignment)%1,stride,true);
  const pitch=weight*lerp(a.pitch,b.pitch,blend),pivot=pitch<0?-.079:.193;
  leg.pitch=pitch;
  leg.goal=V(leg.side*(.113-weight*(.017+.011*blend)),
   .091*cos(pitch)+pivot*sin(pitch)+weight*lerp(a.lift,b.lift,blend),
   weight*lerp(a.z,b.z,blend)+.091*sin(pitch)+pivot*(1-cos(pitch)));
 }
 function pointAlong(id,direction){
  const bind=rest[id];
  return Q().setFromUnitVectors(up.clone().applyQuaternion(bind),direction.normalize()).multiply(bind);
 }
 function solve({side,thigh,shin,foot,a,b,goal,hip,pitch}){
  const line=goal.sub(hip),d=line.length();
  line.normalize();
  const forward=(d*d+a*a-b*b)/(2*d);
  const knee=V(side*.106,0,1).projectOnPlane(line).normalize().multiplyScalar(sqrt(Math.max(0,a*a-forward*forward)))
    .addScaledVector(line,forward);
  const upper=pointAlong(thigh,knee.clone()),lower=pointAlong(shin,line.multiplyScalar(d).sub(knee));
  bone[thigh].quaternion.copy(bone.pelvis.quaternion).invert().multiply(upper);
  bone[shin].quaternion.copy(upper).invert().multiply(lower);
  bone[foot].quaternion.copy(lower).invert().multiply(turn(pitch)).multiply(rest[foot]);
 }
 function sample({moved,dt,time,run,held,weight,scale}){
  if(!active){
   // Begin on a passing step so one foot stays near the standing position
   // while the opposite knee lifts. Starting at heel strike splits both legs.
   phase=.283;
   bag=bone.spine.getObjectByName('小满的书包');
   if(bag)bagHeight=bag.position.y;
   active=true;
  }
  // Speed changes affect stride length and cadence separately. Never restart
  // the foot cycle when changing from walking to running mid-step.
  const distance=moved/scale,velocity=dt>0?distance/dt:speed;
  if(dt>0){
   speed+=(velocity-speed)*(1-exp(-dt*16));
   running+=((run?smoothstep(speed,1.05,2.46):0)-running)*(1-exp(-dt*12));
  }
  const pace=smoothstep(speed,.52,1.93),r=running;
  const stance=weight*(.36+.64*smoothstep(velocity,.04,.63));
  const stride=lerp(.894+.302*pace,1.48+.39*smoothstep(speed,1.64,3.18),r);
  phase=(phase+distance/stride)%1;
  const u=(phase-alignment*r)*tau,beat=sin(u-.116),swing=cos(u-.038),bounce=cos(2*u-.65);
  const {tracks,duration}=idle[held?'CarryIdle':'Idle'],at=time*.35%1*duration;
  function pose(id,q,mix=weight){
   const joint=bone[id];
   if(mix>.99999){joint.quaternion.copy(q);return}
   joint.quaternion.fromArray(tracks[joint.name+'.quaternion'].evaluate(at));
   if(mix>0)joint.quaternion.slerp(q,mix);
  }
  // The leading hip rotates toward the landing shoe. Shoulders turn the
  // other way, and the neck absorbs most of that motion to keep her gaze steady.
  const yaw=(.093+.025*pace+.04*r)*swing;
  const shoulders=(held?.036:.082+.075*r)*cos(u-.17);
  const roll=(.049-.009*r)*beat;
  pose('pelvis',turn(.043+.030*r,-yaw,roll));
  pose('spine',turn(.025+.11*r+.016*bounce,yaw+shoulders,-1.59*roll));
  pose('neck',turn(-.041-.072*r,-.65*shoulders,.46*roll));
  pose('head',turn(-.023-.086*r+.020*sin(2*u-1.17),-.31*shoulders+.049*sin(time*2.1),.046*sin(u-.61)));
  const hips=bone.pelvis.position;
  hips.fromArray(tracks['pelvis.position'].evaluate(at)).lerp(V((.029-.014*r)*beat,
    lerp(.721-.024*bounce,.702-.046*cos(2*u-2.00),r),.006*sin(2*u-.38)),weight);
  for(const leg of legs){
   target(leg,(phase+(leg.side===1?0:.5))%1,stride,r,stance);
   leg.hip=bone[leg.thigh].position.clone().applyQuaternion(bone.pelvis.quaternion);
   const dx=leg.goal.x-leg.hip.x-hips.x,dz=leg.goal.z-leg.hip.z-hips.z;
   // Lower the centre of mass slightly on a long step rather than stretching
   // bones or letting a knee flip through full extension.
   const reach=leg.a+leg.b-.00032-.004*weight;
   const limit=leg.goal.y-leg.hip.y+sqrt(Math.max(0,reach*reach-dx*dx-dz*dz));
   const radius=(.026+.012*r)*weight;
   hips.y=Math.min(hips.y,limit)-(radius?Math.max(0,radius-Math.abs(hips.y-limit))**2/(4*radius):0);
  }
  for(const leg of legs){
   leg.hip.add(hips);
   solve(leg);
   const {side,upper,lower,hand}=leg;
   if(held){
    for(const id of [upper,lower,hand])pose(id,null,0);
    bone[upper].quaternion.premultiply(turn(side*.048*swing*weight-.10*r*weight));
    continue;
   }
   const drive=side*cos(u+.22*r);
   const arm=(.034+.251*r)+drive*(.260+.112*pace+.319*r);
   const elbow=arm-.266-1.421*r+(.145+.084*r)*side*cos(u-.57)-r*.176*sin(u+1.08)**2;
   const wrist=elbow-.047+.123*side*cos(u-.83);
   const armQ=turn(arm,0,-side*(.012-.110*r)),foreQ=turn(elbow,-.16*side*r,-side*(.082+.03*r));
   const handQ=turn(wrist,-side*(.13+.13*r),-side*.14);
   const upperQ=armQ.multiply(rest[upper]),lowerQ=foreQ.multiply(rest[lower]);
   pose(upper,upperQ);
   pose(lower,upperQ.invert().multiply(lowerQ));
   pose(hand,lowerQ.invert().multiply(handQ).multiply(rest[hand]));
  }
  for(const curl of fingers)curl(weight*(held?.40:.17+.55*r));
  if(bag){
   bag.position.y=bagHeight+weight*(.005+.010*r)*sin(2*u-.86);
   bag.rotation.x=weight*(.027+.046*r)*sin(2*u-1.57);
   bag.rotation.z=weight*.033*sin(u-1.38);
   bag.userData.charm.rotation.z=weight*(.145+.13*r)*sin(u-2.17);
  }
 }
 return {sample,reset};
};
