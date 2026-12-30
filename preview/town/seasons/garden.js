// The clock on the original clocktower follows local time, even while the
// large practice face is being dragged. This scene never starts the game.
window.gardenClock=function(){
  'use strict';
  const T=THREE,canvas=document.querySelector('#garden'),scene=new T.Scene(),world=new T.Group();
  /* geometry */
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const cam=new T.OrthographicCamera(-12,12,10,-10,.1,145);
  const hemi=new T.HemisphereLight(0xfff3e2,0xe8d3bf,1.95),sun=new T.DirectionalLight(0xffefd3,2.2);
  sun.position.set(-9,19,12);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:15,bottom:-16,near:.2,far:65});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.019;sun.shadow.bias=-.00018;
  scene.add(world,hemi,sun);
  const house=townhouse(),cats=piece(world);
  const clock=piece(house,-3.349,7.077,8.62);
  const minute=piece(clock,0,0,.056),hour=piece(clock,0,0,.012);
  box(hour,0,.156,0,.103,.384,.042,'#145953',.019);
  box(minute,0,.223,0,.066,.539,.043,'#cf4836',.02);
  oval(clock,0,0,.101,.077,.077,.04,'#fff0a7');
  const kitten=[cat(-1.46,0,11.13,1.09,false),cat(1.18,0,11.83,-.51,true)];
  for(const k of kitten)k.root.scale.setScalar(1.15);
  const fence=piece(world),path=piece(world);
  for(let j=0;j<43;j++){
    const z=7.93+j*.766;
    for(const s of [-1,1])box(path,s*.791,.009,z,1.52,.085,.713,j%3?'#edbf93':'#f7d6ab',.042);
  }
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const x=s*(3.98+i*.73);
      box(fence,x,.76,10.05,.46,1.53,.235,'#fff4cc',.105);
      box(fence,x,1.35,10.05,.18,.15,.27,'#deac77',.055);
    }
    for(const y of [.54,1.13])box(fence,s*7.18,y,9.922,7.62,.18,.2,'#df9866',.05);
    box(fence,s*3.83,.91,10.04,.54,1.83,.465,'#b2683f',.057);
    box(fence,s*3.83,1.81,10.04,.68,.18,.57,'#ffda98',.052);
    const lamp=group(fence,s*3.83,2.27,10.04);
    cyl(lamp,0,0,0,.241,.179,.71,'#ffdb65',6);
    cyl(lamp,0,.432,0,.098,.401,.262,'#29665e',6);
    for(const n of [-1,1])twig(lamp,[n*.142,-.36,.108],[n*.22,.316,.108],.024,.024,'#6c5742');
  }
  const sign=piece(world,4.7,0,12.8);
  const man=[piece(sign),piece(sign),piece(sign)];
  const white='#fffef9',snow='#f7fcff',brown='#783f2b';
  oval(man[0],0,.77,0,.95,.88,.95,white);
  oval(man[1],0,2.01,0,.72,.69,.72,white);
  eyes(man[1],2.08,.677,.24,.084);
  for(const s of [-1,1]){
    oval(man[1],s*.38,1.93,.57,.116,.052,.051,'#f9a08a');
    twig(man[2],[s*.77,.99,0],[s*1.33,1.58,0],.072,.031,brown);
    twig(man[2],[s*1.16,1.41,0],[s*1.37,1.39,0],.054,.025,brown);
  }
  for(const y of [.56,.92])oval(man[2],0,y,.94,.073,.073,.061,'#453d4b');
  twig(man[2],[0,1.97,.67],[0,1.91,1.16],.129,.012,'#fc9325');
  cyl(man[2],0,1.51,0,.663,.685,.234,'#de4840',22);
  box(man[2],.31,1.19,.82,.257,.84,.127,'#de4840',.061).rotation.x=-.43;
  const cap=group(man[2],0,2.49,0);cap.rotation.z=.24;
  cyl(cap,0,0,0,.68,.71,.234,'#225853',30);oval(cap,0,.133,0,.618,.474,.632,'#408b81');
  oval(cap,0,.59,0,.189,.178,.18,'#ffc651');
  // Warm windows under the eaves.
  const lit=piece(world);
  for(const [x,y,w,z] of [[3.49,1.78,1.87,6.965],[3.49,4.74,1.87,6.965],[0,4.608,1.64,6.971],[-3.349,4.649,1.21,8.51],[-3.349,1.842,1.21,8.51]]){
    for(const a of [-1,1])for(const b of [-1,1])box(lit,x+a*w*.25,y+b*.357,z,w*.5-.092,.602,.026,'#ffcb68');
  }
  const towerLamps=[];
  for(const s of [-1,1])for(const [x,y,z] of [[3.83,2.25,10.3],[1.45,2.3,7.49]]){
    const lum=new T.PointLight('#ffb851',0,4.8,1.53);lum.position.set(s*x,y,z);scene.add(lum);towerLamps.push(lum);
    const bulb=new T.Mesh(new T.SphereGeometry(.134,10,8),new T.MeshBasicMaterial({color:'#ffed92'}));
    bulb.position.copy(lum.position);bulb.scale.y=1.52;scene.add(bulb);
  }
  bake(world);
  let theme,seasonId=-1,actAt=-10,player,avatar;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const character=group(scene,.04,.06,11.54);
  character.scale.setScalar(1.49);character.rotation.y=.39;
  function dress(){
    if(!avatar)return;
    const wardrobe=Catalog.sets,win=seasonId===3;
    const look=JSON.parse(JSON.stringify(wardrobe[[2,0,4,4][seasonId]]));
    if(win){
      look.bottom=wardrobe[2].bottom;look.top.color='#ed6d43';
      look.scarf=Catalog.make('scarf','knit');look.scarf.color='#facca1';
      look.hat=Catalog.make('hat','beanie');look.hat.color='#c33f4d';look.hat.accent='#fff3c7';
    }else if(seasonId===1)look.hat=Catalog.make('hat','straw');
    XiaomanCharacter.dress(avatar,'b',look);
    avatar.scene.traverse(m=>{if(m.isMesh)m.castShadow=true});
  }
  XiaomanCharacter.load().then(model=>{
    avatar=model;character.add(model.scene);player=XiaomanCharacter.player(model);dress();
  });
  const tints=[
    ['#9dc26e','#fdc4c9','#fa98a7','#ffc9cf','#7aaa6c','#638f57'],
    ['#9bb956','#8ab84c','#619a4b','#b6d568','#8db76a','#477c4f'],
    ['#dca856','#e76632','#f1a734','#ffcd50','#ce8646','#88603a'],
    ['#e3f4fc','#6e998d','#40716d','#91b5a4','#9dbbd0','#7194a9']
  ];
  const fallCount=530,fallGeo=new T.BufferGeometry(),positions=new Float32Array(fallCount*3);
  fallGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const paint=document.createElement('canvas');paint.width=paint.height=48;
  const brush=paint.getContext('2d');brush.fillStyle='white';brush.beginPath();brush.arc(24,24,19,0,tau);brush.fill();
  const particles=new T.Points(fallGeo,new T.PointsMaterial({map:new T.CanvasTexture(paint),transparent:true,depthWrite:false,opacity:.9,sizeAttenuation:false}));
  particles.frustumCulled=false;scene.add(particles);
  const flakes=Array.from({length:fallCount},()=>[random(),random(),random(),random()]);
  function season(n){
    actAt=-10;man.forEach(m=>m.visible=false);
    if(seasonId===n)return;
    seasonId=n;
    if(theme){
      scene.remove(theme);
      theme.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
    }
    seed=14279;
    theme=piece(scene);
    const hues=tints[n],winter=n===3;
    box(theme,0,-.32,11,124,.64,71,hues[0],.18);
    for(let i=-9;i<8;i++){
      const x=i*6,z=-20+random()*4;
      oval(theme,x,-2,z,7+random()*6,5+random()*4,4,hues[4]);
    }
    for(let i=-20;i<17;i++){
      const x=i*2.27,z=-12+random()*7;
      if(Math.abs(x)<5)continue;
      const h=3+random()*4;
      cyl(theme,x,h*.51,z,.1,1.6+random()*.9,h,hues[i%2?4:5],9);
      if(winter)cyl(theme,x,h*.79,z,.018,1.36,h*.63,snow,9);
    }
    function tree(x,z,h){
      const g=group(theme,x,0,z);g.scale.setScalar(h);
      cyl(g,0,1.56,0,.184,.38,3.15,brown,9);
      if(winter){
        for(let k=0;k<3;k++){
          const y=2.72+k*1.35,r=2.14-k*.41;
          cyl(g,0,y,0,.34,r,2.98,hues[k%2+1],10);
          cyl(g,0,y+.43,0,.069,r*.96,2.9,snow,10);
        }
      }else{
        for(let k=0;k<7;k++){
          const a=k*2.4,bx=k===6?0:1.23*Math.cos(a),bz=k===6?0:1.29*Math.sin(a),y=k===6?5.95:3.54+.32*k;
          twig(g,[0,1.6,0],[bx,y,bz],.157,.10,brown);
          oval(g,bx,y,bz,1.51,1.67,1.52,hues[1+k%3]);
          if(n===1)for(let j=0;j<3;j++)oval(g,bx+.73*Math.cos(j*3),y-.49+.7*j,bz+1.28,.176,.193,.178,'#d84026');
        }
      }
    }
    for(const [x,z,h] of [[-10,1,1.47],[-7.9,6.7,1.06],[7.3,1.2,1.27],[10.8,7.5,1.2],[15,5,1.7],[-13,10,1.11],[-21,5,1.59],[-25,13,1.34]])tree(x,z,h);
    for(let i=0;i<430;i++){
      const x=random()*48-29,z=random()*22+3;
      if(Math.abs(x)<2.2||Math.abs(x)<6&&z<8.8||x>2&&x<6&&z>10&&z<14.2)continue;
      if(winter)oval(theme,x,-.16,z,.25+random()*.97,.19+random()*.21,.71,snow,true);
      else{
        rosette(theme,x,.03,z,.2+.4*random(),hues[5],5);
        if(i%3===0)flower(theme,x,.37,z,.27,choose(['#faf9cc','#ed764d','#f6bd35']));
      }
    }
    if(winter){
      for(const [x,y,z,w,h,d] of [[0,6.197,0,5.684,2.932,13.65],[2.891,6.846,5.318,1.73,1.606,3.47]]){
        const a=Math.atan(h/w);
        for(const s of [-1,1])box(theme,x+s*w/2,y+h/2+.37,z,w/Math.cos(a)+.39,.18,d+.49,snow,.08).rotation.z=-s*a;
      }
      for(let i=0;i<7;i++)cyl(theme,-3.349,8.62+i*.36,6.841,1.72-i*.256,1.924-i*.256,.217,snow,10);
      for(const s of [-1,1])for(let i=0;i<10;i++)oval(theme,s*(3.98+i*.73),1.548,10.05,.33,.12,.21,snow,true);
      for(const [x,y,z] of [[3.488,2.873,7.228],[3.488,5.831,7.228],[-3.349,5.69,8.44]])box(theme,x,y,z,2.737,.153,.85,snow,.069).rotation.x=.31;
      for(let i=0;i<10;i++)oval(theme,(i%2?.23:-.23)+.82,.051,12.93+.497*i,.125,.019,.208,'#9fc0d3',true);
    }
    for(const sign of [-1,1]){
      for(let i=0;i<7;i++){
        const x=sign*(6.7+i*1.55),z=16.6+Math.cos(i*1.44)*1.3;
        oval(theme,x,.39,z,1.2,1.15,1.07,hues[5]);
        if(winter)oval(theme,x,1.14,z,1.19,.52,1.02,snow);
        else for(let j=0;j<6;j++)flower(theme,x+Math.sin(j)*.72,1.31,z+Math.cos(j)*.77,.32,j%2?'#ffe784':white);
      }
    }
    bake(theme);dress();
    particles.material.color.set(['#ffb6cc','#fff495','#fa812d','#ffffff'][n]);
    particles.material.size=(winter?5.1:n===2?8.5:6.2)*renderer.getPixelRatio();
  }
  function time(t,asleep){
    character.visible=!asleep;
    cats.visible=!asleep;
    const light=window.TownTime?.environment(Date.now(),window.TownTime.config).light;
    const night=light?light==='night':t<360||t>=1170,late=light?light==='dusk':t>=1020&&!night;
    const daylight=night?['#2b4067','#b193aa']:late?['#e19882','#ffedb7']:
      [['#94cdde','#ffe6bb'],['#68c9e8','#ffedbe'],['#98ccda','#ffe9ba'],['#83b6d1','#f6e4d6']][seasonId];
    document.body.classList.toggle('night',night);
    document.body.style.setProperty('--zenith',daylight[0]);document.body.style.setProperty('--mist',daylight[1]);
    lit.visible=night||late;towerLamps.forEach(l=>l.intensity=night?7:late?4:0);
    sun.color.set(night?'#b9d5ff':late?'#ffdeb0':'#fff2dc');
    hemi.color.set(night?'#9bb9ef':late?'#fff2ea':'#fff8f2');
    sun.intensity=night?1.16:late?1.78:2.09;hemi.intensity=night?1.52:1.8;
    hour.rotation.z=-t*pi/360;minute.rotation.z=-t*pi/30;
  }
  const stage=canvas.parentNode;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight,r=w/h,portrait=matchMedia('(max-width:790px),(max-aspect-ratio:9/10)').matches;
    const height=portrait?Math.max(26,22/r):Math.max(21.7,26/r),width=height*r;
    const u=portrait ? .47 : .677;
    Object.assign(cam,{left:-width*u,right:width*(1-u),top:height*.5,bottom:-height*.5});
    cam.position.set(12,19,61);cam.lookAt(0,portrait?4.39:4.77,5.45);cam.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(stage);resize();
  let last=-1;
  function animate(ms){
    requestAnimationFrame(animate);
    if(document.hidden||ms-last<(reduced.matches?140:31))return;
    last=ms;
    const t=ms*.001,dt=t-actAt,wind=reduced.matches?0:t;
    for(const k of kitten){
      k.tail.rotation.y=.48*Math.sin(wind*2+k.phase);
      k.body.scale.y=1+.018*Math.cos(wind*3+k.phase);
    }
    const clip=!reduced.matches&&dt<1.93&&dt>=0?(seasonId===3?'Sow':'Hello'):'Idle';
    player?.sample(clip,clip==='Idle'?wind/3%1:dt/1.93,wind/3%1);
    const winter=seasonId===3;
    const count=winter?fallCount:seasonId===1?0:dt<3.2?243:61;
    fallGeo.setDrawRange(0,count);
    for(let i=0;i<count;i++){
      const [x,y,z,a]=flakes[i],height=17;
      const b=(y+wind*(winter?.08:.104)*(.65+a))%1;
      positions[i*3]=(x-.65)*42+Math.sin(wind*1.32+a*6)*.48+b*(winter?1.86:4);
      positions[i*3+1]=(1-b)*height;
      positions[i*3+2]=z*20-.36;
      if(!winter&&i>=61&&dt<3.2){
        const k=Math.max(0,dt-.62*a);
        positions[i*3]=(x<.5?-7.9:10.8)+3*(y-.5)+k*(seasonId===2?-2.9:.74)+Math.sin(k*4+a*7);
        positions[i*3+1]=Math.max(.09,5+z*4-k*3.1);
        positions[i*3+2]=8.7+2*a;
      }
    }
    fallGeo.attributes.position.needsUpdate=true;
    renderer.render(scene,cam);
  }
  requestAnimationFrame(animate);
  return {season,time,play(n){
    actAt=performance.now()/1000;
    man.forEach((group,i)=>group.visible=seasonId===3&&n>i);
  }};
};
