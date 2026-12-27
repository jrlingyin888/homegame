// Xiaoman's school skeleton. X is the child's left, Y is up, Z is forward.
// Blend ankle goals first, then solve the two legs once for the whole pose.
(function(root){
'use strict';
const styles={
 a:{stride:1.062,run:1.91,contact:.249,support:.588,heel:.19,roll:.64,clear:.036,shoulder:.112,arm:.39,bend:.24,up:.010,lean:.032,sway:.026},
 b:{stride:1.005,run:2.04,contact:.225,support:.558,heel:.154,roll:.702,clear:.048,shoulder:.143,arm:.46,bend:.55,up:.019,lean:.057,sway:.024},
 c:{stride:1.118,run:1.834,contact:.239,support:.604,heel:.211,roll:.54,clear:.031,shoulder:.086,arm:.328,bend:.193,up:.006,lean:.017,sway:.033}
};
const {sin,cos,PI,abs,sqrt,min,max}=Math,TAU=2*PI;
const wrap=x=>x-Math.floor(x);
function smooth(t,start=0,end=1){
 const x=min(1,max(0,(t-start)/(end-start)));
 return x*x*(3-2*x);
}
function length(style='a',action='walk',speed=1.3){
 const config=styles[style];
 if(action==='skip')return {a:1.61,b:1.76,c:1.55}[style];
 if(action==='run'||action==='plane')return config.run*(.84+.16*smooth(speed,1.85,2.95));
 return config.stride*(.865+.135*smooth(speed,.73,1.3)+.102*smooth(speed,1.3,1.8));
}
function makeStride(T,model){
 const V=(...xyz)=>new T.Vector3(...xyz),Q=()=>new T.Quaternion(),up=V(0,1,0);
 const q=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 const bones={},bind={};
 model.scene.traverse(b=>{
   if(!b.isBone)return;
   const id=b.userData.name||b.name;bones[id]=b;
   bind[id]=b.parent.isBone?bind[b.parent.userData.name||b.parent.name].clone().multiply(b.quaternion):b.quaternion.clone();
 });
 const pelvis=bones.pelvis,legs=[1,-1].map(side=>{
   const suffix=side===1?'.L':'.R';
   const [thigh,shin,foot,arm,elbow,wrist]=['thigh','shin','foot','upper_arm','forearm','hand'].map(id=>id+suffix);
   return {side,thigh,shin,foot,arm,elbow,wrist,a:bones[shin].position.length(),b:bones[foot].position.length()};
 });
 // Each planted foot has a fixed sidewalk coordinate. The three contact
 // patches are the heel, ball and bevel on the front edge of this shoe.
 function footfall(p,d,c,run,skip){
   const stance=skip?.382:run?.318:c.support;
   const start=skip?.068:run?.105:c.contact;
   const t=max(0,(p-stance)/(1-stance));
   const apex=run?.474:skip?.503:stance+.087;
   const push=run?1.105:skip?.73:c.roll;
   const heel=run?.087:skip?.104:c.heel;
   let tilt=-heel*(1-smooth(p,0,run?.051:skip?.06:.118)) +
     push*smooth(p,run?.147:skip?.277:stance-(c===styles.b?.125:.162),apex)-
     (push+heel)*smooth(p,apex,run?.925:skip?.953:.936);
   // A skip has a second landing on the SAME foot, then a longer flight.
   // A short loading and release interval removes the impression of a
   // toe skimming forward before the foot has cleared the floor.
   const release=t*t*t*(10+t*(6*t-15));
   let progression=.82*smooth(t)+.18*release,clear=0;
   if(skip){
     const hop=smooth(p,.104,.269);
     progression=.203*hop+.797*smooth(t);
     tilt+=.364*(smooth(p,.061,.159)-smooth(p,.159,.26));
     clear+=.026*sin(PI*max(0,min(1,(p-.104)/.165)))**2;
   }
   const arc=max(0,sin(PI*t))**(run?1.85:1.48);
   clear+=arc*(run?.153+.046*sin(TAU*t):skip?.154+.05*sin(TAU*t):c.clear+.009*sin(TAU*t));
   const pivot=tilt<0?-.079:.193,sole=.091;
   const clearance=.035*smooth(t,0,.35)*(1-smooth(t,.88,1));
   let y=sole*cos(tilt)+(clearance?-nearMin(.079*sin(tilt),-.193*sin(tilt),clearance):pivot*sin(tilt));
   let z=(start-p+progression)*d+sole*sin(tilt)+pivot*(1-cos(tilt));
   // Roll across the rounded front edge without lengthening the leg.
   if(tilt>.6435){
     y+=.008*sin(tilt)-.006*cos(tilt);
     z+=.010-.006*sin(tilt)-.008*cos(tilt);
   }
   if(t){
     // The knee leads the ankle, then the foot reaches out and retracts
     // into contact at the same speed as the ground.
     z-=(run?.033:skip?.067:.019)*sin(PI*smooth(t,.36,.95))**2;
     y+=.009*arc*Math.exp(-((tilt/.135)**2));
   }
   return {z,y:y+clear,tilt};
 }
 function orient(id,dir){
   return Q().setFromUnitVectors(up.clone().applyQuaternion(bind[id]),dir.normalize()).multiply(bind[id]);
 }
 function solve(l,hip){
   const {side,a,b,thigh,shin,foot,goal,tilt}=l;
   const line=goal.clone().sub(hip),dist=line.length();
   line.normalize();
   const base=(a*a-b*b+dist*dist)/(2*dist);
   const knee=V(.045*side,0,1).projectOnPlane(line).normalize()
     .multiplyScalar(sqrt(max(0,a*a-base*base))).addScaledVector(line,base);
   const upper=orient(thigh,knee.clone()),lower=orient(shin,line.multiplyScalar(dist).sub(knee));
   bones[thigh].quaternion.copy(pelvis.quaternion).invert().multiply(upper);
   bones[shin].quaternion.copy(upper).invert().multiply(lower);
   bones[foot].quaternion.copy(lower).invert().multiply(q(tilt)).multiply(bind[foot]);
 }
 const nearMin=(a,b,k)=>min(a,b)-Math.pow(max(0,k-abs(a-b)),2)/(4*k);
 let bag=null,restY=0;
 function reset(){
   if(!bag)return;
   bag.position.y=restY;bag.rotation.x=bag.rotation.z=0;
   bag.userData.charm.rotation.z=0;bag=null;
 }
 // The running cycle begins slightly earlier so its opposite wrist and
 // passing ankle cross at the same time as in the walking cycle.
 function pose({time,phase,speed,weight:w,bank,held,push,layers,clipPhase},{style,action,started=0}){
   const c=styles[style],run=action==='run'||action==='plane',skip=action==='skip';
   const offset=layers?(run?.775/TAU:skip?.065:0):0;
   const d=length(style,action,speed),cycle=wrap(phase-offset),u=cycle*TAU;
   const tempo=smooth(speed,.77,1.73);
   const drivePhase=u+(run?.775:0);
   const swing=cos(drivePhase-.027),transfer=sin(u+.07),rot=cos(drivePhase-.19);
   const spring=cos(2*u-(run?1.68:.91)),flight=skip?cos(4*u-1.46):0;
   // Hold the head independently of the chest, keeping the horizon stable.
   const twist=w*(held?.034:run?.156:skip?.133:c.shoulder)*rot;
   const load=run?.296:skip?.106:c.lean+.067;
   const lean=w*(load+(run?.063:.031)*sin(2*u-.29)+.008*sin(u-.8)+push);
   const hip=q(.031*w,-w*(run?.126:skip?.10:.094)*swing,w*((run?.022:.029)*sin(u-.305)-.23*bank));
   const chest=q(lean,twist,-w*((run?.031:.022)*sin(u-.48)+bank));
   const clip=clipPhase==null?null:TAU*clipPhase;
   const glide=clip===null?time*3.5:clip*2;
   const look=style==='c'?.115*sin(clip??time*1.98):.026*sin(clip??time*2.31);
   let headTurn=look+w*(.015*cos(u-.5)+.45*bank),headLift=-.026+w*.012*sin(2*u-1.31);
   let headTilt=w*(.019*sin(u-1.11)-.47*bank);
   // Begin the greeting on this trip, even if the town clock happens
   // to be in the quiet interval between two waves.
   const beat=(time-started)%3.2;
   const greet=action==='wave'&&!held?smooth(beat,.06,.48)*(1-smooth(beat,2.25,2.99)):0;
   headTurn-=.55*greet;headLift-=.044*greet;headTilt+=greet*.092;
   if(action==='plane'&&!held)headTilt+=.11*sin(glide);
   const head=q(headLift,headTurn,headTilt);
   const neck=q((lean+headLift)*.45,twist*.23+headTurn*.50,headTilt*.5-.45*w*bank);
   const x=w*((run?.016:skip?.034:c.sway)*transfer+.066*bank);
   const h=run?.76-.052*spring:skip?.756-.011*cos(2*u-.99)-.038*flight:
     .751+c.up*.48-(.016+c.up*.59)*spring;
   const position=V(x,.76+(h-.76)*w,0);
   const limbs=legs.map(l=>{
     const p=wrap(cycle+(l.side===1?0:.5)),f=footfall(p,d,c,run,skip);
     const tilt=f.tilt*w;
     const goal=V(l.side*(.113-w*(run?.051:skip?.037:.035)),(f.y-soleHeight(f.tilt))*w,f.z*w);
     const side=l.side;
     const drive=side*cos(drivePhase-(run?.075:.108));
     const elbowDelay=side*cos(drivePhase-.453);
     // Wrist follows the elbow instead of swinging as one rigid lever.
     const arm=(run?.22:skip?.076:.014)+drive*(run?.78:skip?.576:c.arm*(.85+.26*tempo));
     const elbow=arm-(run?1.46:skip?.77:c.bend)+elbowDelay*(run?.227:skip?.152:.119);
     const wrist=elbow+.124*side*cos(drivePhase-.74)-.053;
     let upper=q(arm*w,0,side*(.021+w*(skip?.175:.026)));
     let lower=q(elbow*w,-side*w*(run?.31:.136),side*(.031+w*(skip?.094:.004)));
     let hand=q(wrist*w,-side*w*.16,side*.05);
     if(action==='plane'){
       const flap=.071*cos(2*u-.23)-side*.12*sin(glide);
       upper=q(.13,0,side*(1.21+flap));lower=q(-.08,0,side*(1.39+flap));hand=q(-.12,0,side*(1.18+flap));
     }else if(greet&&side===-1){
       const wave=sin((beat-.48)*TAU*1.91);
       upper.slerp(q(-.58,0,-1.09),greet);
       lower.slerp(q(-.14,0,-2.91+.215*wave),greet);
       hand.slerp(q(-.08,0,-2.93+.47*wave),greet);
     }
     return {goal,tilt,upper,lower,hand};
   });
   return {hip,chest,neck,head,position,limbs,
    reach:.00035+w*(run||skip?.00545:.00285),margin:.006+w*(run?.074:skip?.056:.022),
    bounce:w*(run?.016:skip?.022:.006)*sin(2*u-1.32),
    pitch:w*(run?.076:.032)*cos(2*u-1.26),
    roll:w*.04*sin(u-.8),charm:w*(run?.39:.231)*sin(u-2.29)};
 }
 function soleHeight(tilt){
   const heel=tilt<0?-.079:.193;
   return .091*cos(tilt)+heel*sin(tilt)+(tilt>.6435?.008*sin(tilt)-.006*cos(tilt):0);
 }
 function blend(a,b,t){
   a.position.lerp(b.position,t);
   for(const key of ['hip','chest','neck','head'])a[key].slerp(b[key],t);
   for(const key of ['reach','margin','bounce','pitch','roll','charm'])a[key]+=t*(b[key]-a[key]);
   for(let i=0;i<legs.length;i++){
     const m=a.limbs[i],n=b.limbs[i];
     m.goal.lerp(n.goal,t);m.tilt+=t*(n.tilt-m.tilt);
     for(const key of ['upper','lower','hand'])m[key].slerp(n[key],t);
   }
 }
 function sample(input){
   // The workshop can also sample a single absolute pose for a given distance.
   const {style='a',action='walk',time=0,speed=1.3,distance=time*speed}=input;
   const {layers=[{style,action,amount:1}]}=input;
   if(!input.layers)input={time,speed,weight:1,bank:0,push:0,...input,
     phase:input.phase??distance/length(style,action,speed)};
   const frame=pose(input,layers[0]);
   let total=layers[0].amount;
   for(let i=1;i<layers.length;i++){
     const layer=layers[i];
     total+=layer.amount;
     blend(frame,pose(input,layer),layer.amount/total);
   }
   const {hip,chest,neck,head,position,limbs}=frame;
   pelvis.quaternion.copy(hip);
   bones.spine.quaternion.copy(hip).invert().multiply(chest);
   bones.neck.quaternion.copy(chest).invert().multiply(neck);
   bones.head.quaternion.copy(neck).invert().multiply(head);
   for(let i=0;i<legs.length;i++){
     const l=legs[i],{goal,tilt}=limbs[i];
     // Blend clearance relative to the sole. Blending absolute ankle height
     // would leave the foot floating when the two poses differ in tilt.
     goal.y+=soleHeight(tilt);
     l.goal=goal;l.tilt=tilt;
     l.hip=bones[l.thigh].position.clone().applyQuaternion(hip);
     const dx=goal.x-position.x-l.hip.x,dz=goal.z-l.hip.z;
     const reach=l.a+l.b-frame.reach;
     const limit=goal.y-l.hip.y+sqrt(max(.00001,reach*reach-dx*dx-dz*dz));
     position.y=nearMin(position.y,limit,frame.margin);
   }
   pelvis.position.copy(position);
   for(let i=0;i<legs.length;i++){
     const l=legs[i],{upper,lower,hand}=limbs[i];
     solve(l,l.hip.add(position));
     upper.multiply(bind[l.arm]);lower.multiply(bind[l.elbow]);hand.multiply(bind[l.wrist]);
     bones[l.arm].quaternion.copy(chest).invert().multiply(upper);
     bones[l.elbow].quaternion.copy(upper).invert().multiply(lower);
     bones[l.wrist].quaternion.copy(lower).invert().multiply(hand);
   }
   // Changing a bag also detaches the old shoulder harness. The next step
   // should animate the new bag, without waiting for the character to stop.
   if(!bag||(bag.parent!==bones.spine&&bag.parent?.parent!==bones.spine)){
     bag=bones.spine.getObjectByName('小满的书包');
     if(bag)restY=bag.position.y;
   }
   if(bag){
     bag.position.y=restY+frame.bounce;
     bag.rotation.x=frame.pitch;
     bag.rotation.z=frame.roll;
     bag.userData.charm.rotation.z=frame.charm;
   }
 }
 return {sample,reset};
}
makeStride.lengthAt=length;root.makeStride=makeStride;
})(globalThis);
