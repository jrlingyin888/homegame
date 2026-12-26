// Metres on the existing town's X/Z plane. East is +X and up is -Z.
(function(root){
 const stops=[
  {id:'lin',bit:1,x:16.12,z:9.42,bx:16.91,bz:8.26,color:'#d85a43',name:'林奶奶家',noun:'红屋顶',message:'是老朋友的信呀，谢谢小满！'},
  {id:'duo',bit:2,x:22.02,z:9.42,bx:22.86,bz:8.26,color:'#25896f',name:'朵朵家',noun:'绿屋顶',message:'明信片上是我们一起放的风筝！'},
  {id:'library',bit:4,x:38.48,z:6.65,bx:39.31,bz:5.32,color:'#3c80b1',name:'图书馆',noun:'蓝屋顶',message:'新书单到了，小邮差辛苦啦！'}
 ];
 const bridge={id:'bridge',x:27.5,z:9.35,name:'小木桥'};
 const len=(s,p)=>Math.hypot(s.x-p.x,s.z-p.z);
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const ease=(a,b,f,dt)=>a+(b-a)*(1-Math.exp(-f*dt));
 const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
 // Leave room for either axle to swing round while stopped. Overlap the
 // samples along each quadrant so a square corner cannot catch a wheel.
 const footprint=[[0,0]];
 for(const a of [-1,1]){
  footprint.push([.56*a,0],[0,.56*a]);
  for(const b of [-1,1]){
   for(const [x,z] of [[.56,.21],[.52,.39],[.39,.52],[.21,.56]])footprint.push([x*a,z*b]);
  }
 }
 function clear(ok,x,z){
  for(const [dx,dz] of footprint)if(!ok(x+dx,z+dz))return false;
  return true;
 }
 function start(){
  return {x:12.16,z:9.54,theta:0,v:0,spin:0,crank:1.82,lean:0,steer:0,done:0,distance:0,clock:0,
   settle:0,gift:null,near:null,blocked:0,foot:1,cadence:0};
 }
 function guide(s){
   const p=stops.filter(p=>!(s.done&p.bit)).sort((a,b)=>len(s,a)-len(s,b))[0];
   if(!p)return null;
   return (p.x>27.5&&s.x<29.8||p.x<27.5&&s.x>25.2)&&!(s.x>=25.1&&s.x<=29.9&&Math.abs(s.z-9.35)<1.1)?bridge:p;
 }
 function step(s,input,dt,ok){
  const h=Math.min(0.25,dt),n=Math.ceil(h*90);
  for(let i=0;i<n;i++)advance(s,input,h/n,ok);
 }
 function advance(s,input,dt,ok){
  s.clock+=dt;s.blocked=Math.max(0,s.blocked-dt);
  if(s.gift){
   s.gift.t+=dt;
   if(s.gift.t>=1.03)s.done|=s.gift.place.bit;
   if(s.gift.t>=1.54)s.gift=null;
  }
  const strength=input.brake||s.gift?0:Math.min(1,Math.hypot(input.x,input.z));
  const moving=strength>.07;
  let err=moving?delta(Math.atan2(input.z,input.x)-s.theta):0;
  const aligning=moving&&Math.abs(input.z)<.085*Math.abs(input.x)&&Math.abs(s.x-bridge.x)<3.8&&Math.abs(s.z-bridge.z)<1.16;
  if(aligning){
   err=delta(Math.atan2(clamp((bridge.z-s.z)*1.45,-.75,.75),Math.sign(input.x))-s.theta);
  }
  const turnLimit=4.65-s.v*.41;
  const turn=clamp(err*8,-turnLimit,turnLimit);
  s.steer=ease(s.steer,clamp(turn*.22,-.51,.51),13,dt);
  s.lean=ease(s.lean,clamp(turn*s.v*.042,-.215,.215),9,dt);
  const speed=moving?4.45*strength*clamp(1-Math.abs(err)*.6,0,1):0;
  const rate=input.brake?16:!moving?(s.near?10:6.9):Math.abs(err)>1?14:6.1;
  s.v+=clamp(speed-s.v,-rate*dt,rate*dt);
  s.theta=delta(s.theta+turn*dt);
  const u=Math.cos(s.theta),v=Math.sin(s.theta);
  const dx=u*s.v*dt,dz=v*s.v*dt;
  let distance=0;
  if(s.v>0){
    if(clear(ok,s.x+dx,s.z+dz)){
      s.x+=dx;s.z+=dz;distance=s.v*dt;
    }else if(Math.abs(u)>.34&&clear(ok,s.x+dx,s.z)){
      s.x+=dx;distance=Math.abs(dx);
    }else if(Math.abs(v)>(aligning?.035:.34)&&clear(ok,s.x,s.z+dz)){
      s.z+=dz;distance=Math.abs(dz);
    }else {s.v=0;if(moving)s.blocked=.32;}
  }
  s.distance+=distance;s.spin+=distance/.34;
  s.cadence=ease(s.cadence,moving&&s.v>.04?1:0,11,dt);
  s.crank+=s.cadence*distance*1.68;
  s.foot=ease(s.foot,s.v<.19?1:0,13,dt);
  s.near=stops.find(p=>!(s.done&p.bit)&&len(s,p)<1.32&&s.z>p.bz+.14)||null;
  if(!s.gift&&s.near&&!moving&&s.v<.05){
    s.settle+=dt;
    if(s.settle>.37){
      s.gift={place:s.near,t:0};s.settle=0;s.v=0;
    }
  }else s.settle=0;
 }
 const api={start,step,stops,guide,len,clear};
 if(typeof module==='object')module.exports=api;else root.Ride=api;
})(globalThis);
