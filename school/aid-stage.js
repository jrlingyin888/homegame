// One close-up camera, the town's dressed character and the same articulated
// pupils as the classroom. Props have their own pivots so a hand can carry them.
window.makeAidStage=function(env){
  'use strict';
  const {T,figure,player,model,expression,renderer,canvas}=env;
  const {child,parts,release}=SchoolFriends;
  const {sin,cos,PI}=Math, v=(...p)=>new T.Vector3(...p);
  const smooth=(x,a=0,b=1)=>T.MathUtils.smoothstep(x,a,b);
  const mix=T.MathUtils.lerp,lerp=(a,b,t)=>a.clone().lerp(b,t);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,120);
  scene.background=new T.Color('#bfe7f1');
  const sun=new T.DirectionalLight(0xffeacb,2.08);
  sun.position.set(-4,7,5);
  scene.add(new T.HemisphereLight(0xfffbed,0xffdfce,1.72),sun);
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const white='#fff8e6',gold='#ffbb45',green='#23766b',mint='#73c8b2',ink='#583544',red='#ed6650';
  const {oval,box,cyl,dot,bake}=parts(T);
  const grounds=group(scene),room=group(scene),table=group(room),track=group(grounds);
  const board='#296557',wood='#cd8650',pale='#ffda97';
  // Running lanes, goal net, the school wing and a pennant string.
  box(track,0,-.07,0,40,.1,58,'#9dc779');
  box(track,0,-.029,.45,40,.047,3.85,'#de7954');
  for(const z of [-1.37,-.18,1.06,2.26])box(track,0,-.003,z,40,.004,.043,'#ffedc6');
  for(let i=-11;i<=11;i++){
    const x=i*.98;
    box(track,x,.32,-3.98,.066,.82,.09,white);
    oval(track,x,.4,-5,.9,.48+.16*cos(i*7),.73,i%2?'#639e74':'#7cb477');
    if(i%4===0){
      cyl(track,x,1,-5.85,.084,.15,2,wood);
      oval(track,x,2.13,-5.5,1.16,1.3,1,'#79ab5d');
      oval(track,x+.61,2.22,-5.37,.78,.89,.86,'#9ac868');
    }
    box(track,x,1.65,-6.3,.94,1.4,.17,'#78b4c4');
    box(track,x,1.65,-6.22,.049,1.4,.037,white);
    box(track,x,1.46,-6.2,.99,.065,.047,white);
    box(track,x,2.39,-6.25,.99,.12,.25,red);
  }
  box(track,0,.61,-3.98,32,.078,.064,white);
  box(track,0,.29,-3.98,32,.074,.064,white);
  box(track,0,1.81,-6.5,28,3.78,.33,'#ffe0ac');
  // A low picket rail and daisies frame the pitch without covering the runners.
  for(let i=-19;i<=19;i++){
    const x=i*.46;
    box(track,x,.32,-3.99,.093,.64,.066,white);
    if(i%3){
      for(let j=0;j<5;j++)dot(track,x+.055*sin(j*1.257),.127+.055*cos(j*1.257),-3.81,.043,.043,.031,i%2?gold:white);
      dot(track,x,.127,-3.776,.039,.039,.031,'#ee8949');
      oval(track,x+.09,.048,-3.88,.12,.053,.061,'#628f48',.39);
    }
    if(i%2){
      for(let j=-1;j<=1;j++)dot(track,x+.07*j,.033,3.59+cos(i)*.44,.022,.07,.033,'#81b259',-.44*j);
    }
  }
  for(const x of [-3.5,-1.26])cyl(track,x,.81,-2.95,.048,.048,1.66,white);
  box(track,-2.38,1.63,-2.95,2.31,.096,.094,white);
  for(let i=0;i<10;i++){
    box(track,-3.4+i*.226,.8,-2.97,.012,1.6,.02,white);
    box(track,-2.38,.07+i*.16,-2.97,2.2,.011,.02,white);
  }
  for(const x of [-3.62,3.62])cyl(track,x,1.39,-3.3,.033,.034,2.8,wood);
  for(let i=-10;i<=10;i++){
    const y=2.27+i*i*.004;
    box(track,.346*i,y,-3.3,.36,.02,.02,white,i*.023);
    const flag=[red,gold,mint,'#719ecb'][Math.abs(i)%4];
    for(let j=0;j<8;j++)box(track,.346*i,y-.032*j,-3.3,.28-.033*j,.035,.024,flag);
  }
  const ball=group(grounds);
  oval(ball,0,0,0,.178,.178,.178,white);
  for(let i=0;i<5;i++)dot(ball,.14*sin(1.257*i),.14*cos(1.257*i),.066,.042,.043,.054,green);
  dot(ball,0,0,.162,.067,.066,.021,green);
  // Practice desk with a chalkboard and a window looking onto the schoolyard.
  box(room,0,-.06,0,30,.1,22,wood);
  for(let i=0;i<22;i++)box(room,0,-.02,-2+i*.44,30,.04,.436,i%2?'#e8ad71':'#efbc80');
  box(room,0,3,-2.35,30,7,.15,'#ffedc3');
  box(room,0,.48,-2.23,30,.96,.1,mint);
  box(room,0,.96,-2.17,30,.1,.12,green);
  box(room,0,2.21,-2.16,3.82,1.73,.13,wood);
  box(room,0,2.21,-2.08,3.66,1.58,.05,board);
  box(room,0,1.37,-2,3.91,.075,.22,pale);
  for(const side of [-1,1]){
    const x=side*3;
    box(room,x,1.92,-2.12,1.77,1.74,.15,white);
    box(room,x,1.92,-2,1.6,1.6,.15,'#a5e3ef');
    box(room,x,1.92,-1.9,.063,1.64,.03,white);
    box(room,x,1.92,-1.9,1.64,.058,.03,white);
    box(room,x,1.06,-1.94,1.85,.08,.34,wood);
    cyl(room,x+.39,.49,-1.25,.32,.23,.53,'#d98156');
    for(let i=-2;i<=2;i++)oval(room,x+.39+i*.118,.89+.14*cos(i),-1.25,.144,.44,.113,'#67a567',-i*.48);
    for(const z of [.23,.71])box(table,side*.99,.39,z,.11,.79,.09,wood);
    box(table,side*.97,.396,.47,.148,.76,.55,mint);
  }
  box(table,0,.805,.46,2.41,.14,.89,wood);
  box(table,0,.87,.46,2.43,.066,.91,pale);
  box(table,0,.72,.78,2.03,.164,.075,green);
  box(table,.02,.908,.5,1.93,.012,.7,'#92d5c1');
  const chalk=document.createElement('canvas');chalk.width=960;chalk.height=360;
  const ctx=chalk.getContext('2d');
  ctx.font='bold 80px "Kaiti SC",serif';ctx.textAlign='center';ctx.fillStyle=white;
  ctx.fillText('小 熊 急 救 课',480,134);
  ctx.font='bold 53px sans-serif';ctx.fillStyle='#ffe399';ctx.fillText('先找老师  ·  说清地点',480,260);
  const map=new T.CanvasTexture(chalk);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(3.51,1.33),new T.MeshBasicMaterial({map,transparent:true}));
  sign.position.set(0,2.21,-2.04);room.add(sign);
  const plush=group(table,.365,.918,.303),paw=group(plush,-.214,.298,.01);
  const fur='#bf7541',tan='#ffdb9e';
  oval(plush,0,.25,0,.237,.259,.206,fur);
  oval(plush,0,.234,.167,.134,.155,.039,tan);
  for(const s of [-1,1]){
    oval(plush,s*.235,.729,0,.119,.122,.086,fur);
    oval(plush,s*.235,.729,.05,.081,.081,.049,tan);
    oval(plush,s*.164,.104,.15,.113,.103,.134,fur);
    dot(plush,s*.164,.105,.26,.077,.068,.036,tan);
    dot(plush,s*.09,.6,.22,.026,.032,.018,ink);
    dot(plush,s*.09-.005,.612,.237,.007,.009,.005,white);
    oval(plush,s*.073,.39,.196,.084,.058,.042,red,s*.3);
  }
  oval(plush,0,.597,0,.293,.257,.235,fur);
  oval(plush,0,.534,.221,.113,.078,.031,tan);
  dot(plush,0,.566,.257,.034,.024,.018,ink);
  oval(plush,.242,.27,.059,.093,.172,.106,fur,.49);
  oval(paw,-.086,0,.084,.173,.092,.089,fur);
  dot(paw,-.197,0,.143,.064,.066,.033,tan);
  const kit=group(scene),lid=group(kit,0,.081,-.109);
  box(kit,0,0,0,.419,.207,.234,green);
  box(kit,0,.006,.014,.398,.165,.232,white);
  box(kit,0,.107,0,.354,.016,.184,'#83bdac');
  for(let i=-1;i<=1;i++)cyl(kit,.106*i,.11,.02,.044,.044,.077,i?white:gold);
  box(lid,0,.054,.107,.425,.103,.245,mint);
  box(lid,0,.081,.112,.406,.073,.232,white);
  for(const side of [-1,1])cyl(lid,.078*side,.139,.121,.015,.015,.092,green);
  box(lid,0,.183,.121,.179,.033,.03,green);
  cyl(kit,0,.011,.138,.082,.016,.082,green,0,PI/2);
  for(const i of [-1,1])box(kit,0,.011,.15,i===1?.114:.03,i===1?.03:.114,.01,white);
  const patch=group(scene);
  const gauze=group(room);
  box(gauze,0,0,0,.233,.025,.233,'#46857e');
  box(gauze,0,.01,0,.225,.018,.225,'#cef1e9');
  box(gauze,0,.022,0,.189,.014,.189,white);
  for(let i=-3;i<=3;i++){
    box(gauze,i*.024,.03,0,.005,.003,.169,'#94c4bc');
    box(gauze,0,.03,i*.024,.169,.003,.005,'#94c4bc');
  }
  box(patch,0,0,0,.162,.072,.013,'#ffdf8a');
  for(const s of [-1,1]){
    cyl(patch,s*.076,0,0,.036,.014,.036,'#ffdf8a',0,PI/2);
    dot(patch,s*.012,.004,.009,.012,.022,.006,red,-s*.55);
  }
  const teacher=child(T,6),friend=child(T,0);
  scene.add(teacher.root);grounds.add(friend.root);
  teacher.root.scale.setScalar(1.65);friend.root.scale.setScalar(1.375);
  const {limbs}=teacher.joints,teacherHands=limbs.map(l=>group(l.elbow,0,-.149,.01));
  const knee=group(friend.joints.limbs[1].shin,.012,-.023,.058);
  // Contact shadows share a single soft radial texture.
  const shade=document.createElement('canvas');shade.width=shade.height=64;
  const sc=shade.getContext('2d'),grad=sc.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'#481f1390');grad.addColorStop(1,'#481f1300');sc.fillStyle=grad;sc.fillRect(0,0,64,64);
  const shadowMaterial=new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shade),depthWrite:false});
  const shadows=[1,.95,1.23,.46].map(w=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(w,w*.73),shadowMaterial);
    mesh.rotation.x=-PI/2;scene.add(mesh);return mesh;
  });
  bake();
  const bones={};
  model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b;});
  const upper=bones['upper_arm.L'],lower=bones['forearm.L'],hand=bones['hand.L'];
  const right=[bones['upper_arm.R'],bones['forearm.R'],bones['hand.R']];
  const where=node=>node.getWorldPosition(v());
  // Aim each joint in world space. The original bent-elbow plane is unreliable
  // while changing between the town walk clip and a reaching action.
  function reach(a,b,h,goal,pole,weight){
    if(weight<=0)return;
    const origin=where(a),mid=where(b),end=where(h),l1=mid.distanceTo(origin),l2=mid.distanceTo(end);
    const axis=goal.clone().sub(origin);
    const d=T.MathUtils.clamp(axis.length(),Math.abs(l1-l2)+.002,l1+l2-.001);
    axis.normalize();
    const x=(d*d+l1*l1-l2*l2)/(2*d);
    const elbow=pole.projectOnPlane(axis).normalize().multiplyScalar(Math.sqrt(Math.max(0,l1*l1-x*x)))
      .addScaledVector(axis,x).add(origin);
    function aim(joint,tip,to){
      const from=where(tip).sub(where(joint)).normalize();
      const delta=new T.Quaternion().setFromUnitVectors(from,to.clone().sub(where(joint)).normalize());
      const local=joint.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(delta).multiply(joint.getWorldQuaternion(new T.Quaternion()));
      joint.quaternion.slerp(local,weight);
    }
    aim(a,b,elbow);aim(b,h,goal);
  }
  function stumble(m,t,happy){
    const run=smooth(m.fall,0,.63),sit=smooth(m.fall,.52,.88),wobble=sin(sit*PI);
    const {hips,body,head,limbs,smile}=friend.joints;
    const root=friend.root;
    friend.step(run<1?run*1.9:t,run<1?'walk':'idle');
    root.position.set(1.59-1.22*run,.076*wobble,.2);
    root.rotation.y=mix(-1.38,-.41,sit);
    hips.position.y=mix(hips.position.y,.107,sit);
    body.rotation.x+=-.49*wobble+.07*sit;
    smile.rotation.z=sit>.35&&happy<.6?PI:0;
    head.rotation.x+=sit*(.3-.48*happy);
    head.rotation.y-=sit*(.14+.24*happy);
    for(const {s,arm,elbow,thigh,shin} of limbs){
      thigh.rotation.x=mix(thigh.rotation.x,-2.18,sit);
      thigh.rotation.y=s*.22*sit;
      shin.rotation.x=mix(shin.rotation.x,1.65,sit);
      arm.rotation.z=s*(.185+.97*wobble+.09*sit);
      arm.rotation.x=mix(arm.rotation.x,-.36,sit);
      elbow.rotation.x=-.28-.74*sit;
    }
    const roll=smooth(m.fall,.11,1);
    ball.position.set(1.22-3.83*roll,.179+.082*Math.abs(sin(roll*PI*3)),.66+.72*roll);
    ball.rotation.z=roll*20;
    return where(knee);
  }
  const cleanPose=new Map();
  function clearPose(){
    for(const [joint,rotation] of cleanPose)joint.quaternion.copy(rotation);
    cleanPose.clear();
  }
  function draw(s){
    const {m,t,mode,packed}=s,lesson=mode==='class',happy=lesson?m.answer:m.care;
    grounds.visible=!lesson;room.visible=lesson;
    const walk=smooth(m.walk),wave=smooth(m.wave),arrive=smooth(m.arrive),pass=smooth(m.pass);
    const kneel=smooth(m.pass,.48,1),rest=smooth(m.care,0,.58),unzip=smooth(m.unzip);
    const apply=lesson?smooth(m.stick,.17,.81):smooth(m.care,.19,.75);
    const goal=lesson?null:stumble(m,t,happy);
    const walkTo=walk*1.4;
    const sort=smooth(m.sort,.15,.8);
    const stretch=lesson?smooth(m.stick,0,.56)*(1-smooth(m.stick,.78,1))+
      .82*smooth(m.sort,0,.7)*(1-smooth(m.sort,.77,1)):0;
    figure.position.set(lesson?-.552:-2.19+walkTo+.047*rest,0,lesson?-.04:-.04+.16*rest);
    figure.rotation.set(0,lesson?.52:1.18-.41*walk+.05*rest,0);
    // The animation mixer can skip unchanged tracks. Restore additive pose
    // offsets before sampling again, including when reduced motion freezes time.
    for(const [joint,rotation] of cleanPose)joint.quaternion.copy(rotation);
    const signal=lesson?m.answer:m.wave;
    const idle=t*.31%1;
    if(m.walk>0&&m.walk<1)player.sample('Walk',walkTo%1,idle,sin(PI*walk)**.4);
    else if(signal>0&&signal<1)player.sample('Hello',signal,idle,sin(PI*signal)**.4);
    else if(rest>0)player.sample('Pet',.29+.024*sin(t*2),idle,rest);
    else player.sample('Idle',idle,idle);
    for(const joint of [bones.spine,bones.head,bones.neck,upper,lower,...right]){
      if(!cleanPose.has(joint))cleanPose.set(joint,new T.Quaternion());
      cleanPose.get(joint).copy(joint.quaternion);
    }
    if(signal>0&&signal<1){
      // Raise a visible hand above shoulder level instead of the usual hello nod.
      const raised=figure.position.clone().add(v(-.36+.094*sin(4*PI*signal),1.68,.15));
      reach(...right,raised,v(-1,-.26,.3),smooth(signal,0,.26)*(1-smooth(signal,.72,1)));
    }
    expression?.(t,happy>.7?.8:lesson?.34:0,0);
    if(rest){
      bones.spine.rotation.x=mix(bones.spine.rotation.x,.285,rest);
      bones.neck.rotation.x*=1-rest;
    }
    if(stretch)bones.spine.rotation.x+=.28*stretch;
    const leaning=lesson?.12:walk*.063;
    bones.head.rotation.x+=leaning;
    bones.head.rotation.y+=lesson?.1:.24-.34*wave*(1-kneel);
    if(rest){
      bones.head.rotation.x=mix(bones.head.rotation.x,-.115,rest);
      bones.head.rotation.y=mix(bones.head.rotation.y,.17,rest);
      reach(upper,lower,hand,v(-.276,.65,.305),v(-.6,-1,.1),rest);
    }
    const teacherRoot=teacher.root;
    const {hips,body,head}=teacher.joints;
    teacher.step(arrive>0&&arrive<1?arrive*2.5:t,arrive>0&&arrive<1?'walk':'idle');
    if(lesson){
      teacherRoot.position.set(1.11,0,-.424);teacherRoot.rotation.y=-.47;
    }else{
      teacherRoot.position.set(1.94-1.87*arrive+1.26*kneel-.23*sin(apply*PI),0,-1.36+.96*arrive+.76*kneel);
      teacherRoot.rotation.y=-.83+.24*arrive-.71*kneel;
    }
    hips.position.y-=kneel*.217;
    body.rotation.x+=kneel*(.268+.087*sin(apply*PI));
    head.rotation.x+=.14+.013*kneel;
    for(const {s,arm,thigh,shin} of limbs){
      arm.rotation.z=s*.21;
      thigh.rotation.x=mix(thigh.rotation.x,s===1?-1.09:-.43,kneel);
      shin.rotation.x=mix(shin.rotation.x,s===1?1.02:1.96,kneel);
    }
    if(lesson){
      limbs[0].arm.rotation.x=-.81;limbs[0].elbow.rotation.x=-.58;
      plush.rotation.z=.051*sin(t*3)*m.stick;
      paw.rotation.z=-.23-.36*m.stick-.13*sin(4*t)*m.stick;
    }
    const bearSpot=paw.localToWorld(v(-.153,0,.186));
    const deskKit=v(-.426,1.019,.395),handoff=v(-.307,1.026,.187);
    // A carried kit travels to the teacher's outstretched hand. The school
    // spare starts at the teacher's side when the child has no kit.
    const transfer=packed?smooth(pass,0,.39):1,lowerBag=smooth(pass,.48,1);
    const parcel=lerp(packed?v(-1.04,1.23,-.24):v(.57,1.04,-.27),handoff,transfer);
    parcel.y+=.084*sin(PI*transfer);
    parcel.lerp(v(.977,.129,.75),lowerBag);
    if(!packed)parcel.lerp(v(.62,1.018,-.12),1-smooth(pass,0,.38));
    // Keep the case on the teacher's side of the seated child while she moves.
    parcel.z-=.53*sin(lowerBag*PI);
    parcel.x+=.24*sin(lowerBag*PI);
    kit.visible=lesson||m.pass>0;
    kit.scale.setScalar(lesson?1:smooth(m.pass,0,.13));
    kit.position.copy(lesson?deskKit:parcel);
    kit.rotation.y=lesson?.18:-.31*lowerBag;
    lid.rotation.x=-1.95*(lesson?unzip:smooth(pass,.74,1));
    const packet=kit.position.clone().add(v(.012,.15,.04));
    const desk=v(-.046,.932,.524);
    gauze.visible=m.sort>.11;
    gauze.position.lerpVectors(packet,desk,sort);
    gauze.position.y+=.169*sin(PI*sort);
    gauze.rotation.set(1.07*sin(PI*sort),.19,0);
    const target=lesson?bearSpot:goal;
    patch.visible=lesson?m.stick>.12:m.care>.16;
    patch.position.lerpVectors(packet,target,apply);
    patch.position.y+=.158*sin(PI*apply);patch.position.z+=.135*sin(PI*apply);
    patch.rotation.set(lesson?-.3:-.49,lesson?0:-.25,-.29);
    if(lesson){
      const handGoal=m.sort>0&&m.sort<1?gauze.position.clone().add(v(0,.047,-.058)):
        lerp(deskKit.clone().add(v(0,.14,.045)),patch.position,smooth(m.stick,0,.2));
      const weight=sin(PI*unzip)*.94+smooth(m.stick,0,.2)*(1-smooth(m.stick,.78,1))+
        smooth(m.sort,0,.2)*(1-smooth(m.sort,.77,1));
      reach(upper,lower,hand,handGoal,v(-.4,-1,-.6),weight);
    }else{
      const supply=parcel.clone().add(v(.015,.23,0));
      if(packed)reach(upper,lower,hand,supply,v(-1,-1,.12),smooth(pass,0,.23)*(1-smooth(pass,.38,.63)));
      reach(limbs[0].arm,limbs[0].elbow,teacherHands[0],supply,v(.7,-1,.53),
        smooth(pass,0,.32)*(1-smooth(pass,.54,.91)));
      const weight=smooth(pass,.55,.95)*(1-smooth(m.care,.77,1));
      reach(limbs[1].arm,limbs[1].elbow,teacherHands[1],patch.position,v(.7,-1,.83),weight);
    }
    window.XiaomanCharacter.tick(model,t,s.dt,rest?'seat':'idle');
    [figure,friend.root,teacherRoot,ball].forEach((obj,i)=>{
      shadows[i].position.set(obj.position.x,.004,obj.position.z);
      shadows[i].visible=!lesson||i===0||i===2;
    });
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const close=lesson?1:walk*.48+arrive*.52;
    const width=lesson?3.52:mix(5.38,3.28,close);
    const half=Math.max(lesson?1.823:mix(1.92,1.59,close),width/(2*aspect));
    const centre=lesson?v(.067,1.49,.11):v(mix(-.089,.078,close),1.26-.313*kneel,-.07);
    camera.left=-half*aspect;camera.right=-camera.left;camera.top=half;camera.bottom=-half;
    camera.position.copy(centre).add(v(0,lesson?1.89:2.45+.45*kneel,8).multiplyScalar(3));
    camera.lookAt(centre);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    renderer.render(scene,camera);
    const project=p=>{p.project(camera);return [(1+p.x)/2,(1-p.y)/2];};
    return {friend:project(where(friend.joints.head)),teacher:project(where(head)),
      me:project(where(bones.spine)),kit:project(where(kit)),bear:project(bearSpot),desk:project(desk)};
  }
  return {scene,draw,clearPose,dispose(){release(scene);}};
};
