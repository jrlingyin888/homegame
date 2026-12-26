// Take the town's own WebGL canvas into the top layer for a close view.
// The same character, wardrobe and current street/room remain in the scene.
window.makeRoutine=function(env){
  const {T,canvas,scene,figure,renderer,model,player,expression,shelf,counter,resize}=env;
  const tools=window.makeKitchenTools(env);
  const moves=window.KitchenMoves.create({T,model,tools,expression});
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,16);
  const lamp=new T.DirectionalLight(0xffedce,.72);
  const pane=document.createElement('dialog');
  pane.id='routine';pane.setAttribute('aria-labelledby','routine-title');
  pane.innerHTML='<div id="routine-touch" aria-hidden="true"></div><header><strong id="routine-title"></strong><button type="button">完成</button></header>'+
    '<footer><span>按住画面，左右拖动控制小满的动作</span><progress max="1" value="0" aria-label="动作进度"></progress></footer>';
  document.body.append(pane);
  const pad=pane.querySelector('#routine-touch'),bar=pane.querySelector('progress');
  let current=null,phase=0,last=null,drag=null;
  function play(action){
    if(current)return;
    const slot=document.createComment('town canvas');
    const saved={slot,rotation:figure.rotation.clone(),position:figure.position.clone(),
      counter:counter.visible,shelf:shelf.visible};
    current={...action,saved};
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)current.duration=.75;
    env.prepare();
    if(action.stove){counter.visible=shelf.visible=false;figure.rotation.set(0,Math.PI,0);}
    if(action.id==='packMeal')figure.rotation.set(0,Math.PI,0);
    else if(!action.stove)figure.rotation.set(0,env.heading()+.35,0);
    figure.position.set(0,0,0);
    player.sample('Idle',0,0);
    tools.root.visible=true;
    scene.add(lamp,lamp.target);
    phase=0;last=null;bar.value=0;
    pane.querySelector('strong').textContent=action.title;
    canvas.dataset.routine=action.id;
    canvas.before(slot);pane.prepend(canvas);pane.showModal();resize();
  }
  function close(){
    if(!current)return;
    const {saved}=current;
    current=null;drag=null;
    tools.root.visible=false;lamp.removeFromParent();lamp.target.removeFromParent();
    moves.reset();
    counter.visible=saved.counter;shelf.visible=saved.shelf;
    figure.position.copy(saved.position);figure.rotation.copy(saved.rotation);
    delete canvas.dataset.routine;delete canvas.dataset.phase;
    saved.slot.replaceWith(canvas);pane.close();
    env.finish();resize();
  }
  function frame(now){
    if(!current)return;
    if(last!==null&&drag===null)phase+=Math.min((now-last)/1000,.13)/current.duration;
    last=now;
    if(phase>=1&&drag===null){close();return}
    const t=Math.min(1,phase);
    canvas.dataset.phase=t.toFixed(3);
    bar.value=t;
    moves.pose(current,t);
    // The near plane cuts away the wall behind the hob, never the hands.
    const scale=figure.scale.x,aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const half=Math.max(.92,.76/Math.max(.2,aspect))*scale;
    cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half;
    cam.near=(current.stove||current.id==='packMeal'?3.65:4.32)*scale;cam.far=22;
    const food=current.id==='eat'||current.id==='eatBox'||current.id==='drink';
    const yaw=food?-.66:current.id==='fillFlask'?.41:current.id==='packMeal'?-.18:-.39;
    const centre=figure.localToWorld(new T.Vector3(0,1.28,.16));
    const axis=new T.Vector3(Math.sin(yaw),food?.245:.385,Math.cos(yaw)).normalize();
    axis.applyQuaternion(figure.getWorldQuaternion(new T.Quaternion()));
    cam.position.copy(centre).addScaledVector(axis,5*scale);
    cam.lookAt(centre);cam.updateProjectionMatrix();
    lamp.target.position.copy(centre);lamp.position.copy(cam.position);lamp.position.y+=1;
    renderer.shadowMap.needsUpdate=true;
    // Cut away the wall on the camera side and the ordinary table mesh
    // whenever the close-up table is in use. Restore town picking immediately.
    const cut=current.stove?[env.backWall]:current.id==='packMeal'?[env.table,env.tableSeats,shelf,counter,env.backWall]:[];
    const visible=cut.filter(node=>node.visible);
    for(const node of visible)node.visible=false;
    try{renderer.render(scene,cam)}finally{for(const node of visible)node.visible=true}
  }
  const scrub=e=>{
    if(e.pointerId!==drag)return;
    const r=pad.getBoundingClientRect();
    phase=T.MathUtils.clamp((e.clientX-r.left)/r.width,0,1);
  };
  pad.onpointerdown=e=>{
    if(drag!==null||e.button!==0)return;
    e.preventDefault();drag=e.pointerId;pad.setPointerCapture(drag);scrub(e);
  };
  pad.onpointermove=scrub;
  pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
    if(e.pointerId===drag){drag=null;last=null;}
  };
  pane.querySelector('button').onclick=close;
  pane.oncancel=e=>{e.preventDefault();close()};
  return {play,frame,get active(){return !!current},dispose(){close();pane.remove()}};
};
