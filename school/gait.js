// Distance-driven locomotion for the school rig. Work in the figure's local
// frame (+Z forward), so corners, camera rotation and growing up don't affect IK.
window.makeGait=function makeGait(T,model){
 const {sin,cos,PI,exp,sqrt}=Math,tau=PI*2;
 const V=(...xyz)=>new T.Vector3(...xyz),Q=()=>new T.Quaternion();
 const turn=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 const {lerp,smoothstep,clamp}=T.MathUtils;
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
 let phase=0,speed=0,running=0,acceleration=0,bank=0,heading=0;
 let active=false,bag=null,bagHeight=0;
 function reset(){
  if(!active)return;
  if(bag){
   bag.position.y=bagHeight;bag.rotation.x=bag.rotation.z=0;
   bag.userData.charm.rotation.z=0;bag=null;
  }
  for(const curl of fingers)curl(0);
  active=false;phase=speed=running=acceleration=bank=0;
 }
 // Plant the heel, roll the sole flat and pivot off the toe. The planted
 // contact moves back by exactly the distance the figure has moved forward.
 // The swing Hermite curve matches this velocity at both ends of the stride.
 const walkSupport=.592,runSupport=.329;
 // Match the passing foot in both gaits when the child speeds up.
 const walkContact=.268,runContact=.122;
 const alignment=walkContact-runContact;
 function step(p,stride,run){
  const support=run?runSupport:walkSupport,heel=run?-.108:-.213;
  const t=Math.max(0,(p-support)/(1-support));
  let lift=0,z=stride*((run?runContact:walkContact)-p);
  // Heel rise continues through toe-off, instead of stopping and
  // restarting when the support phase ends.
  const apex=run?.477:.680,tip=run?1.08:.467;
  const pitch=p<apex ? heel*(1-smoothstep(p,0,run?.069:.115))+
      tip*smoothstep(p,run?.164:.472,apex) :
      lerp(tip,heel,smoothstep(p,apex,run?.902:.924));
  if(t){
   const arc=sin(PI*t)**2;
   // Keep the heel behind a driving knee. Most of the recovery happens
   // early, then the shin unfolds and the shoe skims forward to land.
   z+=stride*smoothstep(t,0,1);
   const lateSwing=Math.max(0,(t-.48)/.52);
   z-=(run?.065:.017)*sin(PI*lateSwing**1.55)**2;
   lift=arc*(run?.183+.050*sin(t*tau):.032+.014*sin(t*tau));
  }
  return {pitch,z,lift};
 }
 // Heel and toe measured in the ankle frame of the school rig.
 const heelZ=-.079,toeZ=.193,soleY=.091;
 const middle=(heelZ+toeZ)/2,halfSole=(toeZ-heelZ)/2;
 function target(leg,p,stride,blend,weight){
  const a=step(p,stride,false),b=step((p+1-alignment)%1,stride,true);
  const pitch=weight*lerp(a.pitch,b.pitch,blend),pivot=pitch<0?heelZ:toeZ;
  const lift=weight*lerp(a.lift,b.lift,blend);
  // Round the heel/toe pivot change in the air. On the ground the
  // clearance term vanishes and both contacts remain exact.
  const margin=(.014+.01*blend)*smoothstep(lift,0,.028);
  const height=soleY*cos(pitch)+middle*sin(pitch)+Math.hypot(halfSole*sin(pitch),margin);
  leg.pitch=pitch;
  leg.goal=V(leg.side*(.113-weight*(.017+.011*blend)),
   height+lift,
   weight*lerp(a.z,b.z,blend)+soleY*sin(pitch)+pivot*(1-cos(pitch)));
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
  const facing=model.scene.parent?.rotation.y??0;
  if(!active){
   // Begin on a passing step so one foot stays near the standing position
   // while the opposite knee lifts. Starting at heel strike splits both legs.
   phase=.283;
   heading=facing;
   bag=bone.spine.getObjectByName('小满的书包');
   if(bag)bagHeight=bag.position.y;
   active=true;
  }
  // Speed changes affect stride length and cadence separately. Never restart
  // the foot cycle when changing from walking to running mid-step.
  const distance=moved/scale,velocity=dt>0?distance/dt:speed;
  if(dt>0){
   const previous=speed;
   speed+=(velocity-speed)*(1-exp(-dt*16));
   acceleration+=((speed-previous)/dt-acceleration)*(1-exp(-dt*11));
   running+=((run?smoothstep(speed,1.05,2.46):0)-running)*(1-exp(-dt*12));
   // Follow the figure's heading, independent of the camera. Round trips
   // across ±π must lean the same way as any other corner.
   const delta=facing-heading;
   const yawRate=Math.atan2(sin(delta),cos(delta))/dt;
   const leanIn=clamp(speed*yawRate*.055,-.20,.20);
   bank+=(leanIn-bank)*(1-exp(-dt*10));
  }
  heading=facing;
  const pace=smoothstep(speed,.52,1.93),r=running;
  const stance=weight*(.36+.64*smoothstep(speed,.04,.63));
  const stride=lerp(.872+.252*pace,1.56+.396*smoothstep(speed,1.55,3.18),r);
  phase=(phase+distance/stride)%1;
  const u=(phase-alignment*r)*tau,beat=sin(u-.04),swing=cos(u-.11);
  const load=cos(2*u-lerp(.62,.95,r));
  const {tracks,duration}=idle[held?'CarryIdle':'Idle'],at=time*.35%1*duration;
  function pose(id,q,mix=weight){
   const joint=bone[id];
   if(mix>.99999){joint.quaternion.copy(q);return}
   joint.quaternion.fromArray(tracks[joint.name+'.quaternion'].evaluate(at));
   if(mix>0)joint.quaternion.slerp(q,mix);
  }
  // The leading hip rotates toward the landing shoe. Shoulders turn the
  // other way, and the neck absorbs most of that motion to keep her gaze steady.
  const yaw=(.115+.032*pace+.038*r)*swing;
  const shoulders=(held?.034:.108+.08*r)*cos(u-.235);
  const roll=(.059-.013*r)*sin(u+.38);
  // Load the hip after landing. Lean into acceleration, then let the
  // shoulders follow through while the head settles back over the feet.
  const push=.008*clamp(acceleration,-8,9);
  const lean=.084+.134*r+(.040+.032*r)*sin(2*u-.31)+push;
  pose('pelvis',turn(.068+.053*r+.016*load+.38*push,-yaw,roll-.23*bank));
  pose('spine',turn(lean,yaw+shoulders,-1.32*roll-.025*beat-.77*bank));
  pose('neck',turn(-.089-.134*r-.014*load-.68*push,-.61*shoulders,.53*roll+.29*bank));
  pose('head',turn(-.036-.047*r-.027*sin(2*u-.83)-.43*push,
    -.30*shoulders+.035*sin(time*2.1)+.45*bank,.019*sin(u-.61)+.24*bank));
  const hips=bone.pelvis.position;
  hips.fromArray(tracks['pelvis.position'].evaluate(at)).lerp(V((.034-.016*r)*beat+.066*bank,
    lerp(.745-.009*pace-.015*load,.732-.029*load,r),.009*sin(2*u-.56)),weight);
  for(const leg of legs){
   target(leg,(phase+(leg.side===1?0:.5))%1,stride,r,stance);
   leg.hip=bone[leg.thigh].position.clone().applyQuaternion(bone.pelvis.quaternion);
   const dx=leg.goal.x-leg.hip.x-hips.x,dz=leg.goal.z-leg.hip.z-hips.z;
   // Lower the centre of mass slightly on a long step rather than stretching
   // bones or letting a knee flip through full extension.
   const reach=leg.a+leg.b-.00032-.0026*weight;
   const limit=leg.goal.y-leg.hip.y+sqrt(Math.max(0,reach*reach-dx*dx-dz*dz));
   const radius=(.023+.02*r)*weight;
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
   // The elbow leads on the backswing and the wrist trails its reversal.
   const drive=side*cos(u-.08+.12*r);
   const arm=(-.05+.215*r)+drive*(.339+.093*pace+.307*r);
   const elbow=arm-.363-1.21*r+(.155+.025*r)*side*cos(u-.39)-.036*sin(2*u+.2);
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
