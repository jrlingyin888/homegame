(function(){
'use strict';
window.createFittingStage=async function(canvas,backpack,onTurn){
  const T=window.THREE,game=window.XiaomanCharacter;
  const model=await game.load(),player=game.player(model),face=schoolExpression(model.scene);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),group=new T.Group(),cam=new T.OrthographicCamera(-1,1,1,-1,.05,30);
  group.add(model.scene);scene.add(group);
  const rig=makeGait(T,model);
  const slots={},parts=['hair','top','bottom','shoes',...Catalog.extraKeys];
  const nodes={};model.scene.traverse(m=>{nodes[m.userData.name||m.name]=nodes[m.name]=m;}); const bone=name=>nodes[name];
  let bag=null,bagId=null;BagModel.syncSkin(scene,model.scene);
  scene.add(new T.HemisphereLight(0xfffbf7,0xffdae2,1.74));
  for(const [h,n,x,y,z] of [[0xfff5e9,1.87,-3,5,4],[0xffebc7,2.22,3,3,-4],[0xe6f4ff,.68,3,1,5]]){
    const sun=new T.DirectionalLight(h,n);sun.position.set(x,y,z);scene.add(sun);
  }
  const shadow=document.createElement('canvas');shadow.width=shadow.height=128;
  const c=shadow.getContext('2d'),g=c.createRadialGradient(64,64,1,64,64,64);
  g.addColorStop(0,'#82452acf');g.addColorStop(.45,'#99513356');g.addColorStop(1,'#aa4d2200');c.fillStyle=g;c.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(shadow);tex.colorSpace=T.SRGBColorSpace;
  const shadows=new T.Group();group.add(shadows);
  function shade(w,h){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
    m.rotation.x=-Math.PI/2;shadows.add(m);return m;
  }
  shade(1.21,1.11).position.set(.05,.001,-.035);
  const feet=['foot.L','foot.R'].map(id=>({b:bone(id),m:shade(.37,.52)}));
  const {favorites,sets,groups}=Catalog;
  const cards=[],previews={};
  const pace={walk:1.30,run:2.95,wave:1.25,skip:1.86,plane:2.62};
  const height=look=>look.hat?.id==='bunny'?2.54:look.hat?.id==='beanie'?2.43:2.32;
  let current,action='idle',clock=0,yaw=-.18,spin=0,goal=null,focus=null,paused=false,dirty=true,drag;
  function dress(look){
    for(const k of parts){
      const item=look[k],code=game.fashionKey(k,item,look);
      if(code===slots[k]?.code)continue;
      slots[k]?.kit?.dispose();
      slots[k]=item?{code,...game.fashionKit(model,k,item,look)}:{code};
    }
    const pack=Object.hasOwn(look,'bag')?look.bag:backpack;
    const next=pack?Shelf.key(pack):null;
    if(next!==bagId){
      if(bag)BagModel.dispose(bag);
      bag=next?BagModel.wear(T,bone('spine'),pack).parent:null;
      bagId=next;
    }
    current=look;dirty=true;
  }
  function posture(time,dt,act){
    const speed=pace[act]||0;
    player.sample('Idle',0,(time*.35)%1);
    if(speed)rig.sample({style:'a',action:act,dt,moved:dt*speed,time,run:act==='run',weight:1});
    else rig.reset();
    face(time+.25,act==='wave'||act==='skip'?.88:.53+.062*Math.sin(time*2));
    if(bag)bag.children[0].userData.charm.rotation.z=.09*Math.sin(time*3.5)+(speed?.23*Math.sin(9*time):0);
    model.scene.updateMatrixWorld(true);
    for(const {kit,onPose} of Object.values(slots)){
      if(onPose){onPose({time,action:act,dt});kit.flush();}
    }
    for(const {b,m} of feet){
      b.getWorldPosition(m.position);group.worldToLocal(m.position);
      m.material.opacity=Math.exp(-Math.max(0,m.position.y-.09)*14);
      m.position.y=.005;m.position.z+=.055;
    }
  }
  function view(w,h,span,mid,theta,pitch=.55){
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    const half=span*.5;
    cam.left=-half*w/h;cam.right=half*w/h;cam.bottom=-half;cam.top=half;
    cam.position.set(0,mid+pitch,6);cam.lookAt(0,mid,0);cam.updateProjectionMatrix();
    group.rotation.y=theta;renderer.render(scene,cam);
  }
  function show(){
    if(!current)return;
    const b=canvas.getBoundingClientRect(),ratio=Math.min(2,devicePixelRatio||1,1470/Math.max(b.width,b.height));
    if(!b.width||!b.height)return;
    const w=Math.round(b.width*ratio),h=Math.round(b.height*ratio);
    const span=height(current)+.16;
    const views={head:[1.35,1.595,.31],foot:[.91,.367,.90],body:[1.49,1.02,.4]};
    const [size,mid,tilt]=views[focus]||[span,span*.405,.6];
    view(w,h,Math.max(size,(focus?.99:action==='plane'?1.99:1.35)*h/w),mid,yaw,tilt);
  }
  const pic=()=>canvas.toDataURL('image/png');
  function outfit(look,w=230,h=310,theta=-.22,act='idle',time=.34){
    dress(look);posture(time,0,act);
    const span=height(look);
    view(w,h,span,span*.455,theta,.47);return pic();
  }
  // Draw preview swatches in the same renderer. This keeps the colours,
  // fabric prints and embroidery identical to those on the live character.
  const still=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,16);
  for(const lamp of scene.children.filter(m=>m.isLight))still.add(lamp.clone());
  function product(root,w,h,theta,pitch){
    const holder=new T.Group();
    holder.add(root);still.add(holder);
    holder.rotation.set(pitch,theta,0,'XYZ');
    const box=new T.Box3().setFromObject(holder,true);
    if(box.isEmpty()){holder.removeFromParent();return '';}
    const middle=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
    const half=Math.max(size.y,size.x*h/w)*.55;
    camera.left=-half*w/h;camera.right=half*w/h;camera.bottom=-half;camera.top=half;
    camera.position.copy(middle);camera.position.z+=4;camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);renderer.render(still,camera);holder.removeFromParent();
    return pic();
  }
  function bagPicture(data,w=196,h=190,angle=-.32){
    const root=BagModel.create(T,data,w<300);
    try{return product(root,w,h,angle,.12)}finally{BagModel.dispose(root)}
  }
  function itemPicture(k,data){
    if(k==='hair'){
      const wearing={...favorites[0].look,hair:data,bag:null,hat:null,glasses:null,clip:null,scarf:null};
      dress(wearing);posture(.27,0,'idle');
      view(246,168,.91,1.64,-.24,.51);return pic();
    }
    const {kit}=game.fashionKit(model,k,data,null,true);
    const root=new T.Group();
    try{
      for(const m of kit.root.children){
        if(m.userData.skinPatch||!m.geometry)continue;
        root.add(new T.Mesh(m.geometry,m.material));
      }
      return product(root,250,166,...({hat:[-.32,.2],glasses:[-.12,.16],socks:[-.25,.09],shoes:[-.48,.23],clip:[0,.03]}[k]||[-.11,.085]));
    }finally{kit.dispose()}
  }
  function restore(fn){
    const old=current;
    try{return fn()}finally{if(old){dress(old);posture(clock,0,action);show()}}
  }
  function snap(){
    const span=height(current);
    view(1160,1460,span,span*.455,yaw,.44);const image=pic();show();return image;
  }
  function angle(v,instant=false){
    spin=0;
    const distance=Math.atan2(Math.sin(v-yaw),Math.cos(v-yaw));
    if(instant){yaw=v;goal=null}else goal=yaw+distance;
    dirty=true;
  }
  async function prepare(progress){
    const all=sets.concat(Catalog.mixes,favorites.map(s=>s.look));
    for(const [i,look] of all.entries()){
      if(disposed)return;
      cards.push(outfit(look,236,296,i%2?.18:-.2));
      progress(i+1);
      await new Promise(r=>setTimeout(r,0));
    }
  }
  function choices(tab){
    const k=tab==='pants'||tab==='skirt'?'bottom':tab;
    const ids=Object.keys((groups[tab]||Catalog.accessory[tab])[1]);
    restore(()=>{
      for(const id of ids){
        const data=Catalog.make(k,id)||sets.find(set=>set[k].id===id)[k];
        previews[k+id]??=itemPicture(k,data);
      }
    });
  }
  function sample(look,w,h,theta,k){
    return restore(()=>k?itemPicture(k,look[k]):outfit(look,w,h,theta));
  }
  let disposed=false,frameId,last;
  function dispose(){
    if(disposed)return;
    disposed=true;observer.disconnect();cancelAnimationFrame(frameId);
    canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
    for(const part of Object.values(slots))part.kit?.dispose();
    player.dispose();
    shadows.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});
    tex.dispose();renderer.dispose();renderer.forceContextLoss();
    cards.length=0;for(const k in previews)delete previews[k];
  }
  const behind=()=>Math.cos(goal??yaw)<0;
  let showingBack=false;
  function frame(now){
    if(disposed)return;
    const dt=Math.min(.075,Math.max(0,((now-last)||0)*.001));last=now;
    if(!document.hidden&&current&&(!paused||dirty||goal!==null||spin>0)){
      if(!paused)clock+=dt;
      if(spin>0){const move=Math.min(dt*3.65,spin);yaw+=move;spin-=move;}
      if(goal!==null){
        yaw+=(goal-yaw)*(1-Math.exp(-dt*10));
        if(Math.abs(yaw-goal)<.001){yaw=goal;goal=null;}
      }
      const back=behind();
      if(back!==showingBack){showingBack=back;onTurn?.(back)}
      posture(clock,paused?0:dt,action);show();dirty=false;
    }
    frameId=requestAnimationFrame(frame);
  }
  const observer=new ResizeObserver(()=>{dirty=true});observer.observe(canvas);
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button)return;
    spin=0;goal=null;drag=[e.pointerId,e.clientX,yaw];canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{if(drag&&drag[0]===e.pointerId){yaw=drag[2]+(e.clientX-drag[1])*.012;dirty=true}};
  canvas.onlostpointercapture=()=>drag=null;
  return {prepare,dispose,cards,previews,choices,sample,restore,bagPicture,
    apply:dress,capture:snap,
    front(){angle(-.19);focus=null;dirty=true},
    back(){angle(Math.PI-.18);focus=null;dirty=true},
    get behind(){return behind()},
    turn(){goal=null;spin=2*Math.PI},
    run(){if(!frameId)frameId=requestAnimationFrame(frame)},
    get current(){return current},get yaw(){return yaw},get paused(){return paused},get focus(){return focus},
    zoom(target){focus=focus?null:target;dirty=true;return !!focus},
    pause(){paused=!paused;dirty=true;return paused},
    motion(a){action=a;clock=0;paused=false;rig.reset();dirty=true;}
  };
};
})();
