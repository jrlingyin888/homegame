// The lofted details live in Xiaoman's bind coordinates. +Z is forward.
(function(){
'use strict';
const {PI,sin,cos,abs,pow}=Math,TAU=2*PI;
const sides=[-1,1],head='head',gold='#ffbb45';
const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i));
function palette({T},base){
 const rgb=c=>new T.Color(typeof c==='string'&&/^[0-9a-f]{6}$/i.test(c)?'#'+c:c).convertLinearToSRGB();
 return (t,dye='#fff7e5')=>rgb(base).lerp(rgb(dye),t).convertSRGBToLinear();
}
// Sweep a tapering oval along a curve. The reference vector gives the wider
// axis of a ribbon or lock of hair at every section of the curve.
function sweep(k,path,profile,axis,tone,bone,print=false,n=16,count=10){
 const {T}=k,p=[],idx=[],V=(...v)=>new T.Vector3(...v);
 for(let i=0;i<=n;i++){
  const t=i/n,[w,h]=profile(t),c=V(...path(t));
  const d=V(...path(Math.min(1,t+.002))).sub(V(...path(Math.max(0,t-.002)))).normalize();
  const a=V(...axis).projectOnPlane(d).normalize(),b=d.clone().cross(a);
  for(let j=0;j<count;j++){
   const u=TAU*j/count;
   p.push(...c.clone().addScaledVector(a,w*cos(u)).addScaledVector(b,h*sin(u)).toArray());
   if(i){
    const s=(i-1)*count+j,r=(i-1)*count+(j+1)%count;
    idx.push(s,r,s+count,r,r+count,s+count);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
 return k.part(g,tone,bone,print);
}
// A pinched centre, two curled silk loops and a pair of loose tails.
function ribbon(k,x,y,z,r,tilt=0){
 const {accent,white,oval,thread}=k,tint=palette(k,accent);
 const point=(a,b,c)=>[x+r*(a*cos(tilt)-b*sin(tilt)),y+r*(a*sin(tilt)+b*cos(tilt)),z+r*c];
 for(const side of sides){
  const line=t=>point(side*(.035+.94*t),.24*t+.054*sin(PI*t),.17*sin(PI*t));
  sweep(k,line,t=>[r*(.12+.38*pow(t,.72))*pow(Math.max(0,1-t**9),.47),r*(.025+.16*sin(PI*t))],
   [-sin(tilt),cos(tilt),0],accent,head,true,14,12);
  thread(run(6,t=>point(side*(.09+.57*t),.20*t,.12+.2*sin(2*t))),r*.022,tint(.31,'#692440'),head);
  sweep(k,t=>point(side*(.11+.37*t),-.65*t,-.011+.08*sin(PI*t)),t=>[r*(.088+.075*t),r*.038],
   [cos(tilt),sin(tilt),0],tint(.14,'#6b223c'),head,true,8);
 }
 oval(x,y,z+.152*r,.195*r,.189*r,.18*r,tint(.12),head,tilt);
 oval(x,y,z+.307*r,.092*r,.092*r,.050*r,white,head);
}
// Relative morphs move only the new locks and their attached ribbons.
// Keep the cap, face and original expression targets untouched.
function swing(k,start,pony){
 const pieces=k.root.children.slice(start);
 for(const m of pieces){
  const g=m.geometry,p=g.attributes.position,dx=[],dz=[],lift=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const f=pony?k.T.MathUtils.smoothstep(.24-z+1.97-y,.43,.98):
      k.T.MathUtils.smoothstep(1.56-y,0,.41);
   dx.push(f*(pony?.06:.025),f*(pony?.014:.006),0);
   dz.push(0,f*(pony?.04:.01),f*(pony?-.052:.043));
   if(!pony){
    // The tip sweeps up behind the shoulder when she stretches out her arms.
    const a=.78*k.T.MathUtils.smoothstep(1.55-y,0,.17),u=abs(x)-.253,v=y-1.51;
    lift.push(Math.sign(x)*(u*(cos(a)-1)-v*sin(a)),v*(cos(a)-1)+u*sin(a),-.14*f);
   }
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=(pony?[dx,dz]:[dx,dz,lift]).map(a=>new k.T.Float32BufferAttribute(a,3));
  m.updateMorphTargets();
 }
 let level=0,spread=0;
 return ({time,action,dt})=>{
  const energy=action==='idle'||action==='seat'?0:action==='skip'?1:action==='run'||action==='plane'?.82:action==='slow'?.36:.54;
  level=dt?level+(energy-level)*(1-Math.exp(-8*dt)):energy;
  const arms=action==='plane'?1:.06*energy;
  spread=dt?spread+(arms-spread)*(1-Math.exp(-12*dt)):arms;
  const a=level*sin(7.62*time-.55),b=level*sin(15.24*time-1.14);
  for(const m of pieces){
   m.morphTargetInfluences[0]=a;
   m.morphTargetInfluences[1]=b;
   if(!pony)m.morphTargetInfluences[2]=spread;
  }
 };
}
window.sewHair=function sewHair(k,id){
 const {copy,oval,thread,color,accent,white}=k;
 const look=id==='beret'?'c':['buns','braids','pony'].includes(id)?'b':'a';
 const dye=palette(k,color),trim=palette(k,accent);
 const shade=dye(.38,'#1f1625'),lock=dye(.07,'#ffd5a0'),sheen=dye(.25,'#ffdaa7');
 // Material numbers are shared across the three caps in xiaoman-wardrobe.glb.
 const piece=(i,c,print=false)=>copy(look,'hair',i,c,print);
 piece(12,color);piece(13,shade);piece(14,lock);piece(15,sheen);
 if(id==='buns'){
  piece(33,shade);piece(34,lock);piece(35,color);
  piece(36,accent,true);piece(37,trim(.33),true);piece(38,white);piece(39,gold);
 }else if(id==='beret'){
  piece(47,accent,true);piece(48,trim(.42,'#1c2140'));piece(49,trim(.64));piece(50,gold);
  piece(38,white);piece(39,gold);
 }else if(id==='braids'){
  const start=k.root.children.length;
  for(const s of sides){
   // Three plaits cross over and under one another while the braid tapers.
   const path=(t,a=0)=>{
    const f=TAU*1.6*t+a,r=.029*(1-.38*t);
    return [s*(.232+.104*sin(1.84*t)+r*sin(f)),1.565-.365*t,-.072+.096*t+.018*sin(2*f)];
   };
   for(let i=0;i<3;i++){
    sweep(k,t=>path(t,i*TAU/3),t=>[.031-.011*t,.032-.014*t],[1,0,0],[lock,color,shade][i],head,false,42);
   }
   for(const a of [-1,0,1]){
    sweep(k,t=>[s*(.334+.022*sin(PI*t)+.021*a*t),1.216-.103*t,.027+.02*t-.016*abs(a)],
     t=>[.019*(1-t*t),.027*(1-t*t)],[1,0,0],a?color:lock,head);
   }
   oval(.334*s,1.207,.025,.043,.022,.042,accent,head,0,true);
   ribbon(k,.333*s,1.208,.056,.067,s*.21);
  }
  return swing(k,start,false);
 }else if(id==='pony'){
  // Gather the tied hair high at the crown and sweep the tail to one side.
  oval(.111,1.892,-.144,.092,.083,.077,accent,head,-.18,true);
  const start=k.root.children.length;
  const spline=new k.T.CatmullRomCurve3([[.107,1.889,-.15],[.181,1.956,-.214],[.293,1.928,-.271],
   [.36,1.799,-.285],[.366,1.609,-.275],[.384,1.506,-.238],[.438,1.493,-.208]].map(p=>new k.T.Vector3(...p)));
  const point=(t,a=0,scale=0)=>{
   const v=spline.getPoint(t),r=(.054+.051*sin(PI*t))*(1-t**4)*scale;
   return [v.x+r*cos(a+.9*t),v.y+r*.32*cos(a-.8*t),v.z+r*sin(a+.9*t)];
  };
  sweep(k,t=>point(t),t=>{
   const r=(.053+.051*sin(PI*t))*(1-t**4);
   return [r,r*.88];
  },[0,0,1],color,head,false,28,18);
  for(let i=0;i<11;i++){
   const a=i*TAU/11;
   sweep(k,t=>point(t,a,.81),t=>[.022*(1-t**4),.024*(1-t**4)],[0,0,1],
    [lock,color,shade][i%3],head,false,22);
  }
  ribbon(k,.156,1.946,-.109,.107,-.22);
  return swing(k,start,true);
 }else if(id==='bow'){
  const band=(t,offset=0)=>{
   const a=(t-.5)*3.32;
   return [(.313+offset)*sin(a),1.598+(.373+offset)*cos(a),.018+.09*cos(a)];
  };
  sweep(k,t=>band(t),()=>[.038,.016],[0,0,1],accent,head,true,32,12);
  for(const d of [-.027,.027])thread(run(23,t=>{
   const p=band(t,.011);p[2]+=d;return p;
  }),.003,trim(.56),head);
  ribbon(k,-.091,1.932,.174,.147,.17);
 }else{
  piece(16,accent,true);piece(17,gold);
  oval(-.155,1.766,.224,.012,.012,.012,white,head);
  oval(-.145,1.79,.219,.007,.007,.007,gold,head);
 }
};

// A shoe last is a sequence of transverse arches from heel to toe. The shoe
// top, rubber toe cap, edge stitching, straps and eyelets share this profile.
function last(k,x,foot,rows){
 function point(u,z,pad=0){
  const i=rows.findIndex(r=>r[0]>=z),b=rows[Math.max(0,i)],a=rows[Math.max(0,i-1)];
  const t=a===b?1:(z-a[0])/(b[0]-a[0]),w=a[1]+t*(b[1]-a[1]),h=a[2]+t*(b[2]-a[2]);
  const y=.024+(h-.024)*pow(Math.max(0,1-u*u),.34);
  return [x+(w+pad)*u,y+pad,z];
 }
 function cover(points,tone,print=false,width=1,pad=0){
  const p=[],idx=[],n=20;
  points.forEach((z,j)=>{
   for(let i=0;i<=n;i++){
    p.push(...point(width*cos(PI*i/n),z,pad));
    if(i&&j){
     const s=j*(n+1)+i;
     idx.push(s-n-2,s-n-1,s-1,s-n-1,s,s-1);
    }
   }
  });
  const geo=new k.T.BufferGeometry();
  geo.setAttribute('position',new k.T.Float32BufferAttribute(p,3));geo.setIndex(idx);
  return k.part(geo,tone,foot,print);
 }
 return {point,cover,outline:rows.map(r=>r[0])};
}
window.sewShoes=function sewShoes(k,id){
 const {color,accent,white,oval,loft,thread,copy,blend}=k;
 const dye=palette(k,color),trim=palette(k,accent);
 const mary=id==='mary',sport=id==='sport',boots=id==='boots',jeans=k.bottom==='jeans';
 const sole=mary?dye(.62,'#281527'):boots?trim(.27,'#251d38'):white;
 // Retain every heel and toe contact vertex used by the town's gait solver.
 copy('a','body',24,sole);
 for(const sign of sides){
  const x=.113*sign,suffix=sign>0?'.L':'.R',foot='foot'+suffix,shin='shin'+suffix;
  const ankle=p=>blend(foot,shin,k.T.MathUtils.smoothstep(p.y,.065,.144));
  const rows=(profile,tone,bone=ankle,print=false)=>
   loft(profile.map(([y,w,d,z=0])=>[x,y,z,w,d]),tone,bone,26,print);
  const sewnIn=!k.socks||k.socks==='none';
  if(sewnIn){
   // Soft ankle interpolation covers the heel even during the final toe roll.
   const h=jeans?.193:mary?.202:boots?.297:sport?.246:.219;
   rows([[.054,.047,.053,.012],[.09,.05,.056,.006],[.13,.052,.058],[.153,.052,.057],
    [h-.028,.054,.059],[h-.008,.056,.061],[h,.053,.058],[h+.002,.042,.047]],white);
   if(!jeans&&!boots){
    if(mary){
     rows([[h-.025,.055,.061],[h-.020,.056,.062]],accent,shin);
     const edge=new k.T.TorusGeometry(.056,.007,7,72);
     edge.rotateX(PI/2);
     const v=edge.attributes.position;
     for(let i=0;i<v.count;i++){
      const a=Math.atan2(v.getZ(i),v.getX(i));
      v.setXYZ(i,x+v.getX(i),h-.009+v.getY(i)+.005*sin(12*a),v.getZ(i)*1.07);
     }
     edge.computeVertexNormals();k.part(edge,white,shin);
    }else{
     for(const [offset,width,tone] of [[.035,.008,accent],[.019,.007,color]])
      rows([[h-offset,.056,.062],[h-offset+width,.057,.063]],tone,shin);
    }
   }
  }
  const profile=[[-.080,.005,.027],[-.077,.031,.063],[-.061,.052,mary?.083:.104],
   [-.03,.060,mary?.078:sport?.15:.112],[.00,.062,mary?.059:sport?.153:.114],
   [.037,.064,mary?.046:sport?.146:.119],[.059,.065,mary?.047:sport?.138:.114],
   [.083,.067,mary?.055:sport?.126:.101],[.107,.067,mary?.068:sport?.107:.087],
   [.13,.065,mary?.077:sport?.089:.074],[.156,.059,mary?.076:sport?.079:.067],
   [.179,.046,.059],[.193,.029,.046],[.2,.012,.035],[.201,.001,.026]];
  const {point,cover,outline}=last(k,x,foot,profile);
  cover(outline,color,true);
  const across=(z,span,pad=0)=>run(13,t=>point(span*(2*t-1),z,pad));
  const border=(tone,width,height)=>{
   const side=profile.slice(1,-1);
   const line=sides.flatMap(s=>(s>0?side:side.slice().reverse()).map(([z,w])=>[x+s*(w+.0005),height,z]));
   thread(line,width,tone,foot,true);
  };
  if(mary){
   // The stocking is visible between the rounded patent toe and heel cup.
   if(sewnIn)oval(x,.067,.061,.047,.033,.085,white,foot);
   sweep(k,t=>[x+.060*cos(PI*t),.051+.055*sin(PI*t),.069-.005*sin(PI*t)],
    ()=>[.015,.005],[0,0,1],accent,foot,false,16);
   oval(x+sign*.058,.071,.067,.008,.013,.015,gold,foot);
   oval(x+sign*.064,.073,.067,.004,.007,.009,white,foot);
   for(const s of sides)oval(x+s*.018,.082,.141,.022,.012,.015,accent,foot,s*.3);
   oval(x,.086,.141,.009,.01,.013,gold,foot);
   thread(across(.133,.92,.002),.0022,dye(.47),foot);
  }else if(boots){
   // Tuck a narrow shaft beneath full-length trousers.
   const rim=jeans?.196:.263,wide=jeans?.058:.068;
   rows([[.044,.058,.065],[.078,.061,.071],[.108,.063,.071],[.145,.056,.064],
    [rim-.026,wide,.074],[rim-.012,wide,.074],[rim-.008,.051,.057]],color,ankle,true);
   if(!jeans){
    rows([[rim-.032,.070,.076],[rim-.025,.072,.078],
     [rim-.007,.071,.078],[rim,.067,.074],[rim+.003,.051,.057]],accent,shin);
    rows([[rim-.046,.068,.074],[rim-.04,.069,.075]],white,shin);
    thread([[x+sign*.06,rim-.018,-.021],[x+sign*.074,rim+.02,-.02],
     [x+sign*.074,rim+.02,.012],[x+sign*.06,rim-.018,.022]],.006,accent,shin);
    // Little enamel duck on the front of each boot.
    oval(x,.166,.069,.033,.027,.011,'#ffca39',shin);
    for(const s of sides)oval(x+s*.013,.173,.078,.0039,.0044,.003,'#493128',shin);
    oval(x,.16,.081,.013,.006,.006,'#f57836',shin);
   }
   border(accent,.004,.029);
  }else if(sport){
   // A padded tongue, wraparound foam rail and two hook-and-loop straps.
   const heel=rows([[.097,.058,.065],[.139,.062,.068],[.149,.063,.069],
    [.157,.060,.067],[.159,.048,.054]],dye(.27),ankle);
   heel.name='Padded collar';
   border(white,.0075,.031);
   for(const z of [.073,.105]){
    cover([z-.012,z,z+.012],white,false,.87,.004);
    thread(across(z,.83,.007),.003,accent,foot);
   }
   for(const s of sides){
    thread([[x+s*.056,.095,-.025],[x+s*.066,.055,.016],[x+s*.067,.064,.062],
     [x+s*.063,.044,.117]],.007,accent,foot);
    thread([[x+s*.052,.076,-.04],[x+s*.062,.051,-.01],[x+s*.065,.046,.045]],.0035,white,foot);
   }
   thread([[x-.013,.103,-.052],[x-.013,.171,-.071],[x+.013,.171,-.071],[x+.013,.103,-.052]],
    .006,accent,ankle);
  }else{
   cover([.126,...outline.slice(10)],white,false,1,.0015);
   thread(across(.126,.97,.002),.003,accent,foot);
   border(accent,.003,.030);
   for(const s of sides){
    for(let j=0;j<3;j++){
     const z=.062+j*.021;
     const a=point(s*.46,z,.002);
     oval(...a,.007,.006,.007,accent,foot);
     thread(run(7,t=>point(s*.46*(1-2*t),z+.014*t,.006)),.0037,white,foot);
    }
    oval(x+s*.06,.073,-.004,.0055,.021,.022,white,foot);
    oval(x+s*.065,.073,-.004,.005,.014,.015,accent,foot);
   }
  }
 }
};
})();
