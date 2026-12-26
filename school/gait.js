// The town supplies distance in world units. Maintain a single continuous
// step cycle in model units through corners, speed changes and growth.
(function(root){
'use strict';
if(typeof module==='object'&&module.exports)require('./stride.js');
root.makeGait=function makeGait(T,model){
 const {sin,cos,exp}=Math,{clamp,smoothstep}=T.MathUtils;
 const stride=root.makeStride(T,model),bones={},fingers=[],idle={};
 model.scene.traverse(b=>{
  for(const name of ['GripLeft','GripRight']){
   const i=b.morphTargetDictionary?.[name];
   if(i!==undefined)fingers.push({name,set:value=>{b.morphTargetInfluences[i]=value}});
  }
  if(b.isBone)bones[b.userData.name||b.name]=b;
 });
 for(const name of ['Idle','CarryIdle']){
  const clip=model.animations.find(c=>c.name===name),tracks={};
  for(const t of clip.tracks)if(t.name.endsWith('.quaternion'))tracks[t.name]=t.createInterpolant();
  idle[name]={duration:clip.duration,tracks};
 }
 const armIds=['upper_arm.L','upper_arm.R','forearm.L','forearm.R','hand.L','hand.R'];
 const neutral=new T.Quaternion();
 function easeToIdle(id,track,t,amount){
  if(amount<=0)return;
  const bone=bones[id];
  neutral.fromArray(track.tracks[bone.name+'.quaternion'].evaluate(t*track.duration));
  bone.quaternion.slerp(neutral,amount);
 }
 let layers=[],phase,speed,bank,heading,acceleration,readiness;
 function reset(){
  if(!layers.length)return;
  layers=[];
  stride.reset();
  for(const finger of fingers)finger.set(0);
 }
 function sample({moved=0,dt=0,time=0,run=false,held=false,weight=1,scale=1,style='a',action='auto'}){
  if(!['a','b','c'].includes(style))style='a';
  const facing=model.scene.parent?.rotation.y??0;
  const distance=moved/scale,starting=!layers.length;
  if(starting){
   phase=.245;heading=facing;bank=acceleration=0;
   speed=dt>0?distance/dt:0;
   readiness=smoothstep(speed,.04,.63);
  }
  if(dt>0){
   const previous=speed;
   speed+=(distance/dt-speed)*(1-exp(-dt*16));
   readiness+=(smoothstep(speed,.04,.63)-readiness)*(1-exp(-dt*14));
   acceleration+=((speed-previous)/dt-acceleration)*(1-exp(-dt*11));
   const turn=facing-heading;
   const yawRate=Math.atan2(sin(turn),cos(turn))/dt;
   bank+=(clamp(speed*yawRate*.055,-.20,.20)-bank)*(1-exp(-dt*10));
  }
  heading=facing;
  // In auto and start, the navigation controller owns acceleration and braking.
  // Align the passing foot and arm swing, not the heel strikes, during a switch.
  const special=['skip','wave','plane'].includes(action);
  const next=special?action:run&&speed>1.55?'run':'walk';
  let target=layers.find(m=>m.style===style&&m.action===next);
  if(!target){
   target={style,action:next,amount:0,drive:0,started:time};
   layers.push(target);
  }
  // Ease in as well as out. A sudden wave or a switch to airplane arms
  // should not yank either hand away from its current position.
  const blend=starting?1:1-exp(-dt*19);
  for(const layer of layers){
   layer.drive+=((layer===target?1:0)-layer.drive)*blend;
   layer.amount+=(layer.drive-layer.amount)*blend;
  }
  layers=layers.filter(m=>m.amount>.0001||m.drive>.0001);
  let length=0,running=0,waving=0,plane=0;
  const total=layers.reduce((sum,m)=>sum+m.amount,0);
  for(const m of layers){
   m.amount/=total;
   length+=root.makeStride.lengthAt(m.style,m.action,speed)*m.amount;
   if(m.action==='run'||m.action==='plane')running+=m.amount;
   if(m.action==='wave')waving+=m.amount;
   if(m.action==='plane')plane+=m.amount;
  }
  phase=(phase+distance/length)%1;
  const stance=weight*(.36+.64*readiness);
  stride.sample({time,phase,speed,weight:stance,layers,bank,held,
   push:.008*clamp(acceleration,-8,9)});
  // Bring the upper body back to its animated idle. When carrying a tool,
  // both hands stay in the Blender carry pose, even while skipping or turning.
  const idleTime=time*.35%1;
  // Pelvis and ankles must stay in the same IK solution at partial weight.
  if(stance<1)for(const id of ['spine','neck','head'])
   easeToIdle(id,idle.Idle,idleTime,1-stance);
  for(const id of armIds)easeToIdle(id,held?idle.CarryIdle:idle.Idle,
   held?time*.32%1:idleTime,held?1:1-stance);
  for(const finger of fingers){
   const open=plane+(finger.name==='GripRight'?waving:0);
   finger.set(weight*(held?.40:(.17+.55*running)*(1-open)));
  }
 }
 return {sample,reset};
};
})(globalThis);
