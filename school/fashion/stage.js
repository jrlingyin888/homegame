(function(){
'use strict';
window.createFittingStage=async function(canvas,backpack){
  const T=window.THREE,game=window.XiaomanCharacter;
  const model=await game.load(),player=game.player(model),face=schoolExpression(model.scene);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),group=new T.Group(),cam=new T.OrthographicCamera(-1,1,1,-1,.05,30);
  group.add(model.scene);scene.add(group);
  const rig=makeGait(T,model);
  const slots={},sew={hair:sewHair,top:sewTop,bottom:sewBottom,shoes:sewShoes};
  const nodes={};model.scene.traverse(m=>{nodes[m.userData.name||m.name]=nodes[m.name]=m;}); const bone=name=>nodes[name];
  const bag=BagModel.wear(T,bone('spine'),backpack||Shelf.read().bags[0]).parent;
  bag.visible=false;BagModel.syncSkin(scene,model.scene);
  const body=[bone('Apricot_cheeks'),bone('Bright_eyes_and_smile'),bone('Little_hands')];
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
  shade(1.36,1.21).position.set(.05,.001,-.035);
  const feet=['foot.L','foot.R'].map(id=>({b:bone(id),m:shade(.37,.52)}));
  let bagOn=false,current=null,action='idle',clock=0,angle=-13,paused=false,spin=0,zoom=false,resize=true;
  const heading=()=>angle*Math.PI/180;
  const speeds={walk:1.30,run:2.95,wave:1.25,skip:1.86,plane:2.62};
  function dress(look){
    for(const name of Object.keys(sew)){
      const data=look[name],key=JSON.stringify(data)+(name==='shoes'?look.bottom.id:'');
      if(slots[name]?.key===key)continue;
      const kit=makeKit(model,name,data);kit.bottom=look.bottom.id;
      const tick=sew[name](kit,data.id);
      slots[name]?.kit.dispose();
      slots[name]={key,kit,tick:typeof tick==='function'?tick:null};
    }
    current=look;
  }
  function posture(time,dt,act){
    const speed=speeds[act]||0;
    player.sample('Idle',0,(time*.35)%1);
    if(speed)rig.sample({style:'a',action:act,dt,moved:dt*speed,time,run:act==='run',weight:1});
    else rig.reset();
    face(time+.25,act==='wave'||act==='skip'?.88:.53+.062*Math.sin(time*2));
    model.scene.updateMatrixWorld(true);
    for(const piece of Object.values(slots))piece.tick?.({time,action:act,dt});
    for(const {b,m} of feet){
      b.getWorldPosition(m.position);group.worldToLocal(m.position);
      m.material.opacity=Math.exp(-Math.max(0,m.position.y-.09)*14);
      m.position.y=.005;m.position.z+=.055;
    }
  }
  function view(w,h,span,mid,theta,pitch=.55){
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    const half=span*.5;
    cam.left=-half*w/h;cam.right=-cam.left;cam.bottom=-half;cam.top=half;
    cam.position.set(0,mid+pitch,6);cam.lookAt(0,mid,0);cam.updateProjectionMatrix();
    group.rotation.y=theta;
    renderer.render(scene,cam);
  }
  function show(){
    const b=canvas.getBoundingClientRect(),ratio=Math.min(2,devicePixelRatio||1,1500/Math.max(b.width,b.height));
    if(!b.width||!b.height)return;
    const w=Math.round(b.width*ratio),h=Math.round(b.height*ratio);
    const span=zoom?1.55:Math.max(2.5,(action==='plane'?1.95:1.31)*h/w);
    view(w,h,span,zoom?1.31:.985,heading(),zoom?.26:.68);
  }
  function modes(slot){
    for(const [key,v] of Object.entries(slots)){
      v.kit.root.visible=!slot||slot===key;
      for(const m of v.kit.root.children)if(m.userData.skinPatch)m.visible=!slot;
    }
    body.forEach((v,i)=>v.visible=!slot||(slot==='hair'&&i<2));
    bag.visible=!slot&&bagOn;shadows.visible=!slot;
  }
  function snapshot(look,slot=null,w=200,h=260,theta=-.2){
    dress(look);modes(slot);posture(.44,0,'idle');
    let [span,mid,tilt]=({hair:[.85,1.60,.49],top:[.67,1.072,.4],bottom:[.851,.511,.4],shoes:[.365,.144,1.83]})[slot]||[2.22,1,.605];
    if(slot==='bottom'&&['shorts','pleats','bow','ruffle'].includes(look.bottom.id)){
      span=.53;mid=.683;
    }
    if(slot==='shoes')theta=-.53;
    if(slot==='hair')theta=-.22;
    if(slot==='top')theta=-.11;
    view(w,h,span,mid,theta,tilt);
    const out=canvas.toDataURL('image/png');
    modes(null);return out;
  }
  const cards=[],previews={};
  async function prepare(progress){
    const {sets,groups}=Catalog;
    for(let i=0;i<sets.length;i++){
      if(disposed)return;
      const look=sets[i];cards.push(snapshot(look,null,262,326,(i%2?.19:-.21)));
      for(const k of Object.keys(slots)){
        const id=look[k].id;
        previews[k+id]??=snapshot(look,k,200,160);
      }
      progress?.(i+1);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(disposed)return;
    // Include any shape that is not already worn in the six suggestions.
    for(const [name,[,choices]] of Object.entries(groups)){
      const k=name==='pants'||name==='skirt'?'bottom':name;
      for(const id of Object.keys(choices)){
        const look={...sets[0],[k]:{...sets[0][k],id}};
        previews[k+id]??=snapshot(look,k,200,160);
      }
    }
    for(const look of Catalog.mixes){cards.push(snapshot(look));progress?.(cards.length);}
    dress(sets[0]);posture(0,0,'idle');show();
  }
  let last,frameId,disposed=false;
  function frame(now){
    if(disposed)return;
    const dt=Math.max(0,Math.min(.065,((now-last)||0)/1000));last=now;
    if(!document.hidden&&(!paused||spin>0||resize)){
      if(!paused)clock+=dt;
      if(spin>0){const delta=Math.min(dt*218,spin);angle+=delta;spin-=delta;}
      posture(clock,paused?0:dt,action);show();resize=false;
    }
    frameId=requestAnimationFrame(frame);
  }
  function run(){if(!disposed)frameId=requestAnimationFrame(frame);}
  const observer=new ResizeObserver(()=>{resize=true;});
  observer.observe(canvas);
  function dispose(){
    if(disposed)return;
    disposed=true;
    observer.disconnect();cancelAnimationFrame(frameId);
    canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
    for(const part of Object.values(slots))part.kit.dispose();
    player.dispose();
    shadows.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});
    tex.dispose();
    renderer.dispose();renderer.forceContextLoss();
    cards.length=0;for(const k in previews)delete previews[k];
  }
  let drag;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button)return;
    spin=0;drag=[e.clientX,angle,e.pointerId];canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{if(drag&&drag[2]===e.pointerId){angle=drag[1]+(e.clientX-drag[0])*.64;resize=true;}};
  canvas.onlostpointercapture=()=>drag=null;
  return {prepare,run,dispose,cards,previews,model,slots,
    apply(look){dress(look);resize=true;},
    motion(act){action=act;paused=false;clock=0;rig.reset();resize=true;},
    turn(){spin=360;},
    front(){angle=-10;spin=0;resize=true;},
    set angle(v){angle=v;spin=0;resize=true;},
    pause(){paused=!paused;resize=true;return paused;},
    toggleBag(){bag.visible=bagOn=!bagOn;resize=true;return bagOn;},
    zoom(){zoom=!zoom;resize=true;return zoom;},
    capture(w=640,h=790){
      view(w,h,2.31,1,heading(),.6);
      const out=canvas.toDataURL('image/png');show();return out;
    },
    sample(look,w,h,theta,slot=null){
      const old=current;
      try{return snapshot(look,slot,w,h,theta);}
      finally{dress(old);modes(null);posture(clock,0,action);show();}
    }
  };
};
})();
