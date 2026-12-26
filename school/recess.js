// A small interactive showcase driven by the same Blender data as the town.
window.makeRecess=function(env,studio){
 'use strict';
 const $=id=>document.getElementById(id),T=env.T;
 const book=$('act-book'),canvas=$('act-canvas'),slider=$('act-phase');
 const poses=[
  ['Hello','挥挥手',34,'#ffead3'],['Straps','理肩带',31,'#ffe1da'],['ReadBook','读课文',26,'#d8eef8'],
  ['Curious','想一想',46,'#f5e5ff'],['Bow','鞠个躬',26,'#e1f3df'],['Hooray','跳起来',24,'#fff0b6']
 ];
 const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
 const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let actor,ready,cam,scene,renderer,group,expression,bag,prop,clips,shadow,spine;
 let selected=0,action,last=null,clock=0,phase=0,near=false,playing=!reduced,slow=false,request=0;
 let yaw=-.25,drag=null,turn=0,baseYaw=0,cache='',layoutTimer;
 async function setup(){
  const glb=await env.loadRider();
  scene=new T.Scene();
  cam=new T.OrthographicCamera(-1,1,1,-1,.1,30);
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.outputColorSpace=T.SRGBColorSpace;
  scene.add(new T.HemisphereLight(0xfff8ee,0xffead8,1.68));
  function sun(x,y,z,col,intensity){
   const lamp=new T.DirectionalLight(col,intensity);lamp.position.set(x,y,z);scene.add(lamp);
  }
  sun(-3,4,3,0xfff1db,1.74);sun(1.3,3,-3,0xffecd8,2.22);sun(1,1,3,0xfffafa,.47);
  group=new T.Group();scene.add(group);
  actor=glb.scene;group.add(actor);
  actor.traverse(o=>{
   if(o.isSkinnedMesh)o.frustumCulled=false;
   if(o.isBone&&(o.userData.name||o.name)==='spine')spine=o;
  });
  const mixer=new T.AnimationMixer(actor);
  clips=new Map(glb.animations.map(c=>[c.name,mixer.clipAction(c)]));
  expression=window.schoolExpression(actor);
  prop=window.schoolBook(T,group);
  const spot=document.createElement('canvas');spot.width=spot.height=128;
  const c=spot.getContext('2d'),rad=c.createRadialGradient(64,64,0,64,64,64);
  rad.addColorStop(0,'#6e4021ae');rad.addColorStop(.42,'#77522968');rad.addColorStop(1,'#80563000');
  c.fillStyle=rad;c.fillRect(0,0,128,128);
  shadow=new T.Mesh(new T.PlaneGeometry(1.28,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(spot),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.001;scene.add(shadow);
 }
 function sample(i,f,t,mini=false){
  const name=poses[i][0],next=clips.get(name);
  if(action!==next){
   action?.stop();action=next;action.reset();action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;
  }
  const d=action.getClip().duration;
  action.time=f*d;action.getMixer().update(0);
  const k=action.time*30,band=(a,b,c,d)=>smooth(a,b,k)*(1-smooth(c,d,k));
  const joy=name==='Hello'?band(7,18,55,68):name==='Hooray'?band(11,19,36,47):name==='ReadBook'?band(55,68,86,102):.16;
  const squint=name==='Bow'?band(10,20,36,48):name==='Hooray'?band(15,20,30,36):0;
  expression(mini?0:t,joy,squint);
  window.parent.XiaomanCharacter?.tick(actor,mini?0:t,mini?0:1/60,'idle');
  expression.grip(name==='Straps'?.58*band(8,16,46,57):0,name==='Straps'?.58*band(15,22,46,57):0);
  prop.root.visible=name==='ReadBook';
  if(prop.root.visible)prop.update(f);
  const lift=name==='Hooray'?band(17,23,25,32):0;
  shadow.material.opacity=.85-.45*lift;
  shadow.scale.setScalar(1+lift*.25);
  shadow.visible=!mini;
  if(bag)bag.userData.charm.rotation.z=.17*Math.sin(t*3.5)+lift*.42;
  group.rotation.y=mini?-.26:yaw;
 }
 function frame(w,h,span,center,tilt){
  const aspect=w/h,hh=span/2;
  cam.left=-hh*aspect;cam.right=hh*aspect;cam.top=hh;cam.bottom=-hh;
  cam.position.set(0,center+tilt,6);cam.lookAt(0,center,0);cam.updateProjectionMatrix();
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
  renderer.render(scene,cam);
 }
 function draw(){
  if(!book.open||!bag)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(2,devicePixelRatio||1,1600/Math.max(w,h));
  sample(selected,phase,clock);
  frame(Math.round(w*dpr),Math.round(h*dpr),near?1.46:2.62,near?1.45:.949,near?.37:.66);
  slider.value=Math.round(phase*1000);
  canvas.dataset.pose=poses[selected][0];
 }
 function landscape(){
  const w=canvas.clientWidth,h=canvas.clientHeight,key=w+'x'+h;
  if(!book.open||cache===key||!w||!h)return;
  cache=key;
  const s=Math.min(2,1340/Math.max(w,h));
  const backdrop=window.schoolBackdrop(env,w*s,h*s);
  $('act-yard').style.backgroundImage='url('+backdrop.toDataURL('image/jpeg',.94)+')';
 }
 function pick(index,f=0){
  selected=index;
  const [name,title,still]=poses[index];
  phase=f===null?still/30/clips.get(name).getClip().duration:f;
  $('act-current').textContent=title;
  Array.from($('act-picks').children).forEach((el,i)=>pressed(el,i===index));
  draw();
 }
 function photos(){
  $('act-picks').replaceChildren();
  poses.forEach(([name,label,still,swatch],i)=>{
   const duration=clips.get(name).getClip().duration;
   sample(i,still/30/duration,0,true);
   const center=[1.40,1.27,1.31,1.39,1.08,1.51][i];
   frame(198,182,i===5?1.54:1.39,center,.78);
   const img=new Image();img.alt='';img.src=canvas.toDataURL();
   const b=document.createElement('button');b.style.setProperty('--swatch',swatch);b.dataset.action=name;
   b.append(img,document.createTextNode(label));b.onclick=()=>{
    pick(i,playing?0:null);if(!reduced)setPlaying(true);
   };
   $('act-picks').append(b);
  });
 }
 function loop(now){
  request=0;
  if(!book.open)return;
  const dt=last===null?0:Math.min(.09,Math.max(0,now-last)/1000);
  last=now;
  if(playing){
   const add=dt*(slow?.4:1);
   clock+=add;
   phase=(phase+add/action.getClip().duration)%1;
  }
  if(turn>0){
   turn=Math.max(0,turn-dt);
   yaw=baseYaw+Math.PI*(1+Math.cos(turn/2.45*Math.PI));
  }
  draw();
  schedule();
 }
 function schedule(){
  if(!request&&book.open&&(turn||playing))request=requestAnimationFrame(loop);
 }
 function setPlaying(play){
  playing=play;
  $('act-play').title=play?'暂停':'播放';$('act-play').setAttribute('aria-label',$('act-play').title);
  $('act-play').innerHTML=play?'<svg><use href="#pauseIcon"/></svg>':'<svg viewBox="0 0 24 24"><path d="M6 3L21 12 6 21Z" fill="currentColor"/></svg>';
  last=null;schedule();
 }
 function lens(close){
  near=close;pressed($('act-full'),!close);pressed($('act-near'),close);
  $('act-yard').style.transform=close?'scale(1.42) translateY(9%)':'';
  draw();
 }
 $('act-near').onclick=()=>lens(true);$('act-full').onclick=()=>lens(false);
 $('act-turn').onclick=()=>{turn=2.45;baseYaw=yaw;last=null;schedule()};
 $('act-slow').onclick=()=>{slow=!slow;pressed($('act-slow'),slow);$('act-slow').textContent=slow?'正常速度':'慢放';setPlaying(true)};
 $('act-play').onclick=()=>setPlaying(!playing);
 slider.oninput=()=>{setPlaying(false);phase=Number(slider.value)/1000;draw()};
 canvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,yaw};turn=0;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag?.id===e.pointerId){yaw=drag.yaw+(e.clientX-drag.x)*.014;draw()}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{
  if(e.key===' '){e.preventDefault();setPlaying(!playing)}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){yaw+=e.key==='ArrowLeft'?-.3:.3;draw();e.preventDefault()}
 };
 new ResizeObserver(()=>{if(!book.open)return;draw();clearTimeout(layoutTimer);layoutTimer=setTimeout(landscape,200)}).observe(canvas);
 $('act-music').onclick=()=>{$('a-song').click();pressed($('act-music'),$('a-song').getAttribute('aria-pressed')==='true')};
 $('act-close').onclick=()=>book.close();book.onclose=()=>{cancelAnimationFrame(request);request=0;last=null};
 $('act-pack').onclick=()=>{book.close();$('a-pack').click()};
 $('act-go').onclick=()=>{book.close();$('a-go').click()};
 $('act-town').onclick=()=>{book.close();$('a-town').click()};
 $('act-bag').onclick=()=>{book.close();$('a-list').scrollIntoView({block:'center'})};
 async function show(b){
  if(book.open)return;
  book.showModal();book.scrollTop=0;
  $('act-day').textContent='春芽小学 · 小兔班  /  第 '+studio.day()+' 天';
  $('act-loading').hidden=false;
  pressed($('act-music'),$('a-song').getAttribute('aria-pressed')==='true');
  $('act-name').textContent=b.name;
  $('act-thumb').src=studio.thumb(b);
  $('act-pack').textContent=studio.packed()?'✓ 已整理好':'整理书包';
  try{
   if(!ready)ready=setup().catch(e=>{ready=null;throw e});
   await ready;if(!book.open)return;
   bag=BagModel.wear(T,spine,b);yaw=-.25;turn=0;clock=0;
   landscape();photos();lens(false);
   pick(0,reduced?null:.20);setPlaying(!reduced);
   $('act-loading').hidden=true;book.focus({preventScroll:true});
  }catch(e){console.error(e);$('act-loading').textContent='动作册加载失败，点右上角返回书包屋'}
 }
 return show;
};
