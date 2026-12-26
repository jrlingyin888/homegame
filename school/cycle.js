// Bike coordinates are +Y up, +Z forward. A pedal and the corresponding
// shoe share one crank sample. The fork and both grips turn as a unit.
window.makeCycle=async function(env){
 const {T,scene,piece,group,part,box,cyl,oval,twig,bake}=env;
 const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),pi=Math.PI,tau=2*pi;
 const sin=Math.sin,cos=Math.cos,clamp=T.MathUtils.clamp;
 const body=group(scene),bank=piece(body),steering=piece(bank,0,0,.45);
 const cream='#fff9e1',tire='#373435',rim='#fff5d8',rubber='#68534a',green='#108674',aqua='#50c8af',
       gold='#ffb334',silver='#b2caca',wood='#9e562e',sand='#dc9650',red='#f0543c',honey='#ffd77c';
 const sides=[-1,1],rod=(p,a,b,r,c)=>twig(p,a,b,r,r,c,10);
 function torus(parent,x,y,z,major,minor,col,arc=tau){
  const m=part(parent,new T.TorusGeometry(major,minor,9,46,arc),col,x,y,z);
  m.rotation.y=pi/2;return m;
 }
 function wheel(parent,z){
  const w=piece(parent,0,.34,z);
  torus(w,0,0,0,.30,.04,tire);
  torus(w,0,0,0,.265,.016,silver);
  for(const side of sides){
   torus(w,.029*side,0,0,.283,.011,rim);
   rod(w,[0,0,0],[.062*side,0,0],.036,silver);
   oval(w,.058*side,0,0,.014,.022,.022,gold);
  }
  for(let i=0;i<16;i++){
   const a=tau*i/16;
   rod(w,[i%2?.022:-.022,0,0],[0,.26*cos(a),.26*sin(a)],.0047,cream);
  }
  for(const side of sides)oval(w,0,side*.209,0,.018,.021,.063,gold);
  return w;
 }
 const rear=wheel(bank,-.515),front=wheel(steering,.085);
 // Mudguards and frame tubes.
 for(const [p,z] of [[bank,-.515],[steering,.085]]){
   for(const side of sides){
     let a=[side*.032,.34+.373*cos(-1.37),z+.373*sin(-1.37)];
     for(let k=1;k<=17;k++){
       const b=[side*.032,.34+.373*cos(-1.37+.15*k),z+.373*sin(-1.37+.15*k)];
       rod(p,a,b,.018,aqua);a=b;
     }
     rod(p,[side*.055,.346,z],[side*.05,.56,z-.29],.009,silver);
   }
 }
 for(const side of sides){
  const x=.062*side;
  rod(bank,[x,.34,-.515],[x,.35,0],.021,green);
  rod(bank,[x,.34,-.515],[x,.68,-.101],.019,aqua);
  rod(steering,[x,.34,.085],[x,.766,0],.026,green);
  rod(bank,[x,.34,-.515],[x,.752,-.60],.012,silver);
 }
 box(bank,0,.758,-.566,.255,.032,.377,green,.014);
 for(let i=-2;i<=2;i++)box(bank,0,.786,-.566+.07*i,.237,.028,.054,sand,.01);
 for(const side of sides)rod(bank,[side*.042,.754,-.72],[side*.032,.694,-.844],.013,green);
 box(bank,0,.69,-.843,.13,.08,.05,green,.015);
 box(bank,0,.69,-.864,.107,.056,.037,red,.012);
 rod(bank,[0,.35,0],[0,.808,-.12],.036,green);
 rod(bank,[0,.35,0],[0,.735,.449],.041,aqua);
 rod(bank,[0,.524,-.045],[0,.54,.145],.03,green);
 rod(bank,[0,.54,.145],[0,.77,.45],.03,green);
 rod(bank,[0,.652,.445],[0,.874,.445],.054,green);
 rod(bank,[0,.764,-.119],[0,.862,-.147],.021,silver);
 oval(bank,0,.842,-.138,.137,.048,.16,wood);
 oval(bank,0,.846,-.013,.066,.036,.104,wood);
 // Swept-back handlebar: support the hands at a relaxed elbow angle.
 const gripBase=V(.145,1.124,-.094),gripEnd=V(.297,1.142,-.17);
 const gripCentre=gripBase.clone().lerp(gripEnd,.566);
 rod(steering,[0,.789,0],[0,1.064,0],.026,silver);
 for(const side of sides){
   const a=[side*gripBase.x,gripBase.y,gripBase.z],b=[side*gripEnd.x,gripEnd.y,gripEnd.z];
   rod(steering,[0,1.058,0],a,.018,silver);
   rod(steering,a,b,.019,wood);
   oval(steering,...b,.022,.025,.025,gold);
 }
 const bell=piece(steering,-.124,1.151,-.078);
 oval(bell,0,.006,0,.043,.035,.043,gold);
 oval(bell,0,0,0,.046,.011,.046,wood);
 rod(bell,[0,.031,0],[0,.047,0],.008,cream);
 rod(bell,[-.025,.005,0],[-.061,.013,-.028],.006,silver);
 oval(bell,-.061,.013,-.028,.012,.012,.012,wood);
 rod(bank,[-.107,.35,0],[.107,.35,0],.026,silver);
 const crank=piece(bank,0,.35,0);
 for(const side of sides){
   const x=side*.103;
   rod(crank,[x,0,0],[x,.14*side,0],.016,rubber);
   rod(crank,[x,.14*side,0],[side*.183,.14*side,0],.012,silver);
 }
 torus(crank,-.087,0,0,.104,.009,silver);
 for(let i=0;i<5;i++)rod(crank,[-.087,0,0],[-.087,.105*cos(i*tau/5),.105*sin(i*tau/5)],.009,silver);
 for(const side of sides)rod(bank,[-.086,.35+.108*side,0],[-.086,.34+.05*side,-.515],.006,tire);
 const pedals=sides.map(side=>{
  const foot=piece(bank);box(foot,0,0,0,.104,.032,.103,rubber,.008);
  box(foot,side*.05,0,0,.011,.017,.077,gold);return foot;
 });
 // Woven basket, daisies, headlamp and the three coloured letters.
 const basket=group(steering,0,.825,.193);
 box(basket,0,0,0,.368,.04,.248,wood,.019);
 for(let i=0;i<6;i++){
   const w=.37+i*.017,d=.235+i*.014;
   for(const s of sides){
    box(basket,0,.025+i*.034,s*d/2,w,.03,.022,i%2?sand:'#e4a253',.008);
    box(basket,s*w/2,.025+i*.034,0,.024,.03,d,i%2?sand:'#e4a253',.008);
   }
 }
 for(let i=-3;i<=3;i++)for(const s of sides)
  rod(basket,[.052*i,0,.125*s],[.071*i,.21,.158*s],.009,honey);
 for(const s of sides){
  rod(basket,[-.236,.212,.156*s],[.236,.212,.156*s],.019,wood);
  rod(basket,[s*.225,.212,-.156],[s*.225,.212,.156],.019,wood);
  for(let i=-2;i<=2;i++)rod(basket,[.189*s,.012,i*.046],[.235*s,.202,i*.065],.01,honey);
 }
 function daisy(p,x,y,z,r){
  for(let i=0;i<6;i++)oval(p,x+cos(i*pi/3)*r*.65,y+sin(i*pi/3)*r*.65,z,r*.43,r*.43,r*.22,cream);
  oval(p,x,y,z+.011,r*.45,r*.45,r*.235,gold);
 }
 daisy(basket,0,.109,.17,.09);
 oval(steering,0,.785,.329,.061,.061,.049,green);
 oval(steering,0,.788,.361,.051,.051,.035,'#ffe9a6');
 function letter(p,color){
   box(p,0,0,0,.307,.197,.023,cream,.012);
   for(const s of sides){
    rod(p,[-.147,.087,s*.014],[0,-.017,s*.014],.007,sand);
    rod(p,[.147,.087,s*.014],[0,-.017,s*.014],.007,sand);
    oval(p,0,-.016,s*.017,.023,.023,.012,color);
    box(p,.109,.059,s*.016,.04,.05,.008,color,.003);
   }
 }
 const slot=i=>.218-.053*i;
 const envelopes=Ride.stops.map((stop,i)=>{
    const p=piece(steering,(1-i)*.042,1.027,slot(i));p.rotation.set(-.16,.14*i,.17*(i-1));
    letter(p,stop.color);return p;
 });
 bake(bank);
 // The user's Blender character in its bind pose.
 // Parked bikes reuse the baked frame and wheels, without a second rider.
 let parked;
 if(env.parkable){
   for(const letter of envelopes)letter.visible=false;
   parked=bank.clone();
   parked.rotation.z=.08;
   rod(parked,[0,.35,-.12],[-.24,.015,-.28],.017,rubber);
   bake(parked);
   body.visible=false;
 }
 const glb=env.loadRider?await env.loadRider():await new window.GLTFLoader().parseAsync(
   Uint8Array.from(atob(document.getElementById('model').textContent),c=>c.charCodeAt(0)).buffer,'');
 const model=glb.scene;bank.add(model);
 const actor=window.XiaomanCharacter||window.parent.XiaomanCharacter;
 actor?.helmet(glb,true);
 let lastPose=0;
 const bone={},rest={},local={};
 model.traverse(o=>{
  if(o.isMesh){o.frustumCulled=false;o.castShadow=true;}
  if(o.isBone)bone[o.userData.name||o.name]=o;
 });
 model.updateMatrixWorld(true);
 for(const [key,b] of Object.entries(bone)){rest[key]=b.getWorldQuaternion(Q());local[key]=b.quaternion.clone();}
 // The front lip clears the brow and the side band sits above the ear.
 const hat=piece(bone.head);
 const cap=(y,w,h,d,c)=>part(hat,new T.SphereGeometry(1,44,18,0,tau,0,pi*.50),c,0,y,-.018,w,h,d);
 cap(.39,.320,.255,.311,'#ffb638');
 oval(hat,0,.396,-.018,.322,.031,.311,'#f28922');
 oval(hat,0,.384,-.017,.320,.015,.312,'#fff2bd');
 oval(hat,0,.393,.198,.243,.020,.154,'#ffbc47');
 for(const side of sides){
   for(let i=0;i<3;i++){
    const z=-.141+i*.116;
    const y=.39+.255*Math.sqrt(1-.38*.38-((z+.018)/.311)**2);
    const m=oval(hat,.121*side,y,z,.049,.009,.019,'#b15623');
    m.rotation.z=-side*.335;m.rotation.x=(z+.018)*3.3;
   }
   const edge=side*.289;
   rod(hat,[edge,.39,.070],[side*.252,.115,.119],.010,'#8f5734');
   rod(hat,[edge,.395,-.092],[side*.252,.115,.119],.011,'#8f5734');
   rod(hat,[side*.252,.115,.119],[side*.127,.008,.116],.011,'#8f5734');
   rod(hat,[side*.127,.008,.116],[0,-.012,.115],.012,'#8f5734');
   oval(hat,side*.248,.114,.124,.021,.017,.018,'#ffba46');
   const fl=group(hat,side*.298,.482,.049);fl.rotation.y=side*pi/2;fl.rotation.x=-.24;
   daisy(fl,0,0,0,.058);
 }
 bake(hat);
 const expression=window.schoolExpression?.(model);
 const ax=V(1,0,0),Y=V(0,1,0);
 const at=(b)=>bank.worldToLocal(b.getWorldPosition(V()));
 const dir=(key,target)=>{
   const b=bone[key],base=rest[key],original=Y.clone().applyQuaternion(base);
   const q=Q().setFromUnitVectors(original,target.normalize()).multiply(base);
   orient(b,q);
 };
 function orient(b,q){
   b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert()).multiply(bank.getWorldQuaternion(Q())).multiply(q);
 }
 // Analytic two-link IK. Bend the knee forward and elbow outward, and
 // preserve each limb's bind-space twist and measured bone lengths.
 function solve(first,second,last,goal,pole){
   const start=at(bone[first]),a=bone[second].position.length(),b=bone[last].position.length();
   const vec=goal.clone().sub(start),d=clamp(vec.length(),Math.abs(a-b)+.0001,a+b-.0001);vec.normalize();
   const f=(d*d+a*a-b*b)/(2*d),k=Math.sqrt(Math.max(0,a*a-f*f));
   const joint=vec.clone().multiplyScalar(f).addScaledVector(pole.addScaledVector(vec,-pole.dot(vec)).normalize(),k);
   dir(first,joint.clone());dir(second,vec.multiplyScalar(d).sub(joint));
 }
 const footPosition=V();
 const placeGrip=side=>V(side*gripCentre.x,gripCentre.y,gripCentre.z)
   .applyQuaternion(steering.quaternion).add(steering.position);
 // The fingers point along -Y in the rest pose. Align the width of each
 // hand with the grip, putting the thumbs inboard and the knuckles up.
 const grips=sides.map(side=>{
   const width=gripBase.clone().sub(gripEnd);width.x*=side;width.normalize();
   const wrist=V(0,.54,-1).projectOnPlane(width).normalize();
   const normal=V().crossVectors(wrist,width).normalize();
   const rotation=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,wrist,width));
   const shapes=[];
   model.traverse(mesh=>{
     const index=mesh.morphTargetDictionary?.[side>0?'GripLeft':'GripRight'];
     if(index!==undefined)shapes.push({weights:mesh.morphTargetInfluences,index});
   });
   return {rotation,shapes};
 });
 const smooth=(lo,hi,n)=>T.MathUtils.smoothstep(n,lo,hi);
 function pose(s,height){
  const t=s.clock,r=s.crank,foot=smooth(0,1,s.foot),press=s.cadence,mail=s.gift?.t??-1;
  // The map follows the envelope's world position from release until landing.
  // Keep it at the release point while hidden, independent of the waving arm.
  const reach=smooth(0,.17,mail)*(1-smooth(.4,.72,mail));
  const raise=smooth(.17,.34,mail),look=smooth(.13,.48,mail)*(1-smooth(1.24,1.54,mail));
  const farewell=smooth(.73,.97,mail)*(1-smooth(1.31,1.54,mail));
  // A planted foot and the opposite hand support the bike. Pulling away
  // blends the raised hand back onto the grip, without delaying the rider.
  const hello=t-(s.waveAt??-10);
  const greet=mail<0?smooth(.07,.42,hello)*(1-smooth(1.23,1.65,hello))*
    smooth(.32,.95,foot)*(1-smooth(0,.68,s.v)):0;
  const facing=clamp(cos(s.theta+.245)*1.8,-1,1);
  const audience=facing<0?1:-1;
  const wave=greet+farewell;
  expression?.(t,wave+.12*foot);
  const flick=greet*sin(14*(hello-.35))+farewell*sin(21*mail);
  // Track the addressee even if the player rode up from the other side.
  const place=s.gift?.place,delta=place?s.theta-Math.atan2(place.bz-s.z,place.bx-s.x):0;
  const bearing=clamp(Math.atan2(sin(delta),cos(delta)),-.97,.97);
  const chime=mail<0?t-(s.bellAt??-10):-1;
  const ring=smooth(0,.115,chime)*(1-smooth(.145,.3,chime));
  const turn=Math.abs(s.steer),breath=sin(t*2.45);
  const restLook=foot*(1-wave)*(1-look);
  const glance=restLook*smooth(.45,.96,sin(t*1.1-.54));
  const sway=press*sin(r-.21),push=press*cos(2*r-.34);
  body.position.set(s.x,height,s.z);body.rotation.y=pi/2-s.theta;
  bank.rotation.z=s.lean+foot*.048;
  steering.rotation.y=-s.steer;
  front.rotation.x=rear.rotation.x=s.spin;crank.rotation.x=r;
  bell.rotation.z=ring*sin(chime*76)*.145;
  const pelvis=bone.pelvis;
  pelvis.position.set(.012*sway-foot*.039,.936-.192*foot+.007*push,-.119+.179*foot+.018*reach);
  pelvis.rotation.set(.028,.039*press*cos(r),-.023*sway);
  const twist=-s.steer*.92-.023*sway+.096*reach+.11*farewell*bearing+.086*audience*greet;
  const bend=.248-.169*foot+.14*turn+.29*reach+.051*greet+.009*breath-.012*push;
  bone.spine.rotation.set(bend,twist,-s.lean*.49+.016*sway-.045*audience*greet,'YXZ');
  bone.neck.rotation.x=-.127+.083*foot;
  const gaze=(-.157-.589*foot+.44*glance)*facing-.28*s.steer+.047*foot*sin(t*1.7)+.22*audience*greet;
  bone.head.rotation.set(-.314+.02*breath-.135*foot-.23*raise*reach+.115*farewell+.09*glance+.042*greet*sin(hello*8),
    gaze+(bearing*.82-gaze)*look+.37*reach*(1-look),
    -.055*foot*facing+.036*flick+.085*audience*greet+.03*glance+.02*sway,'YXZ');
  if(bone.ponytail)bone.ponytail.quaternion.copy(local.ponytail).multiply(Q().setFromAxisAngle(ax,.089*sin(t*5)+press*.20*sin(r*2)+.155*reach));
  if(bone.ponytail_tip)bone.ponytail_tip.quaternion.copy(local.ponytail_tip).multiply(Q().setFromAxisAngle(ax,.22*press*cos(r*2)+.085*cos(t*5)));
  let pickup=null;
  for(let i=0;i<envelopes.length;i++){
   const stop=Ride.stops[i],envelope=envelopes[i],active=s.gift?.place===stop;
   envelope.visible=!(s.done&stop.bit)&&!(active&&mail>=.34);
   envelope.position.set((1-i)*.042,1.027+press*.008*sin(t*14+i),slot(i));
   envelope.rotation.set(-.16,.14*i,.17*(i-1));
   if(active){
    envelope.position.lerp(V(-.058,1.322,.193),raise);
    // Turn the face of the letter outward once it has cleared the basket.
    const reveal=smooth(.22,.34,mail);
    envelope.rotation.y+=(-1.04-envelope.rotation.y)*reveal;
    envelope.rotation.z+=(-.17-envelope.rotation.z)*reveal;
    pickup=V(-.113,.067,0).applyQuaternion(envelope.quaternion).add(envelope.position)
      .applyQuaternion(steering.quaternion).add(steering.position);
   }
  }
  for(let i=0;i<2;i++){
    const side=sides[i],suffix=i?'.L':'.R';
    const pedal=pedals[i];
    pedal.position.set(side*.157,.35+.14*side*cos(r),.14*side*sin(r));
    const pitch=.085+.16*side*sin(r);
    pedal.rotation.x=pitch;
    footPosition.set(0,.109,-.073).applyAxisAngle(ax,pitch).add(pedal.position);
    const amount=i?0:foot;
    footPosition.lerp(V(-.252,.107,.093),amount);
    // Clear the outer edge of the pedal on mounting and dismounting.
    footPosition.x-=.065*sin(pi*amount);
    footPosition.y+=.048*sin(pi*amount);
    solve('thigh'+suffix,'shin'+suffix,'foot'+suffix,footPosition,V(side*.21,0,1));
    orient(bone['foot'+suffix],Q().setFromAxisAngle(ax,pitch*(1-amount)).multiply(rest['foot'+suffix]));
    // The shoulder, wrist and knuckles share one contact target.
    const palm=placeGrip(side);
    const saluting=(side===audience?greet:0)+(i?0:farewell);
    const free=saluting+(i?0:reach);
    const hand=steering.quaternion.clone().multiply(grips[i].rotation);
    const contact=V(-side*.022,-.049,.005).lerp(V(side*.01,-.053,.006),free);
    for(const {weights,index} of grips[i].shapes)weights[index]=(1-free)*(i?1:1-.17*ring);
    if(!i){
     if(pickup){
      palm.lerp(pickup,reach);
      palm.y+=.078*sin(reach*pi);
      hand.slerp(steering.quaternion.clone().multiply(Q().setFromAxisAngle(ax,-1.06-.51*raise)),reach);
     }
     if(ring)hand.multiply(Q().setFromAxisAngle(V(0,0,1),-.15*ring));
    }
    if(saluting){
     // Keep a side-on greeting clear of the eyes, with a little delayed
     // rocking of the wrist. At a mailbox, gesture toward the addressee.
     const beside=greet>0&&sin(s.theta+.245)>0;
     const handPoint=beside
      ? V(side*(.52+.019*flick),1.536+.018*cos(hello*13),.065+.064*flick)
      : V(side*(.39-.026*flick),1.502+.013*cos(hello*13)*greet,.371+.042*flick);
     palm.lerp(handPoint,saluting);
     palm.x+=side*.064*sin(pi*saluting);
     const salute=Q().setFromAxisAngle(Y,-side*.48)
      .multiply(Q().setFromAxisAngle(ax,.40*flick))
      .multiply(Q().setFromAxisAngle(V(0,0,1),-side*(pi+.19*flick)));
     hand.slerp(salute,saluting);
    }
    const wrist=palm.sub(contact.applyQuaternion(hand));
    const lift=i?0:reach;
    solve('upper_arm'+suffix,'forearm'+suffix,'hand'+suffix,wrist,V(side*(.66+.29*wave+.82*lift),-1+.97*lift,-.48));
    orient(bone['hand'+suffix],hand.multiply(rest['hand'+suffix]));
  }
  actor?.tick?.(glb,t,Math.max(0,Math.min(.1,t-lastPose)),'cycle');
  lastPose=t;
 }
 return {body,pose,letter,envelopes,spine:bone.spine,parked};
};
