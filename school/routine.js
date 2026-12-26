// The classroom and kitchen keep using the town canvas and Xiaoman's own rig.
window.makeRoutine=function(env){
  'use strict';
  const {T,canvas,scene,figure,renderer,model,player,expression,shelf,counter,resize}=env;
  const H=window.KitchenHands,tools=window.makeKitchenTools(env),desk=window.makeLunchDesk(env);
  const moves=window.KitchenMoves.create({T,model,tools,expression});
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,16);
  const lamp=new T.DirectionalLight(0xffedce,.72);
  const pane=document.createElement('dialog');
  pane.id='routine';pane.setAttribute('aria-labelledby','routine-title');
  pane.innerHTML=`<div id="routine-touch">
      <svg class="route-line" aria-hidden="true"><path/><path/></svg>
      <i class="landing" hidden></i><div class="pickups"></div></div>
    <header><strong id="routine-title"></strong><button type="button" class="leave"></button></header>
    <footer><small class="stock" hidden></small><span role="status" id="hand-hint"></span>
      <button type="button" class="wash" hidden>先洗手</button>
      <progress max="1" value="0" aria-label="操作进度"></progress>
      <small class="key-assist">也可以按住回车键帮忙</small></footer>`;
  document.body.append(pane);
  const find=s=>pane.querySelector(s),pad=find('#routine-touch'),bar=find('progress');
  const title=find('strong'),hint=find('#hand-hint'),stock=find('.stock');
  const icons=find('.pickups'),landing=find('.landing'),paths=find('.route-line'),wash=find('.wash');
  const exit=find('.leave'),keys=find('.key-assist');
  let current=null,last=null,drag=null,selected=null,scaleX=1,scaleY=1;
  const name=t=>t.id==='eatBox'||t.id==='eat'?window.YardRules.recipes[t.food]?.name||'食物':t.hint;
  function play(action){
    const slot=document.createComment('town canvas');
    const saved={slot,rotation:figure.rotation.clone(),position:figure.position.clone(),
      counter:counter.visible,shelf:shelf.visible};
    const seated=action.id==='desk';
    current={action,saved,desk:seated,placed:{lunch:false,water:false},clock:0};
    env.prepare();
    if(action.stove)counter.visible=shelf.visible=false;
    figure.rotation.set(0,seated?0:action.stove||action.id==='packMeal'?Math.PI:env.heading()+.35,0);
    figure.position.set(0,0,0);
    player.sample('Idle',0,0);
    if(seated)desk.enter();
    tools.root.visible=true;scene.add(lamp,lamp.target);
    last=null;bar.value=0;
    exit.textContent=seated?'离开座位':'先放下';
    canvas.dataset.routine=action.id;
    canvas.before(slot);pane.prepend(canvas);pane.showModal();resize();
    if(seated)atDesk();
    else start([H.task(action.id==='serveFood'&&action.food==='tomatoEgg'?'fry':action.id,
      {food:action.food,slot:action.id==='packMeal'?action.portions.length:action.portions.indexOf(action.food)>0?1:0})]);
    frame(performance.now());
    icons.firstChild?.focus({preventScroll:true});
  }
  function close(){
    if(!current)return;
    const {saved}=current;
    if(current.desk)desk.leave();
    current=null;drag=null;selected=null;
    tools.root.visible=false;lamp.removeFromParent();lamp.target.removeFromParent();
    moves.reset();counter.visible=saved.counter;shelf.visible=saved.shelf;
    figure.position.copy(saved.position);figure.rotation.copy(saved.rotation);
    for(const key of ['routine','task','amount','flow','tilt'])delete canvas.dataset[key];
    saved.slot.replaceWith(canvas);pane.close();
    env.finish();resize();
  }
  function atDesk(message=''){
    const s=current,l=s.life=s.action.read();
    const make=id=>H.task(id,{desk:true});
    const choices=[];
    if(l.packedLunch&&!s.placed.lunch)choices.push(make('setLunch'));
    else if(l.packedWater&&!s.placed.water)choices.push(make('setWater'));
    else{
      if(s.placed.lunch&&l.clean>60&&l.full<95){
        l.lunchBox.forEach((food,slot)=>choices.push(H.task('eatBox',{desk:true,slot,food})));
        choices.sort((a,b)=>Number(b.food===s.action.food)-Number(a.food===s.action.food));
      }
      if(s.placed.water&&l.packedWater){
        if(l.cup&&l.water<100)choices.push(make('drink'));
        else if(!l.cup&&l.flask)choices.push(make('pour'));
      }
    }
    const dirty=s.placed.lunch&&l.clean<=60&&l.lunchBox.length>0;
    const empty=!s.placed.lunch&&!s.placed.water;
    const idle=empty?'今天没带饭盒和水壶，可以回家准备。':dirty?'先洗洗手，再吃午餐吧。':
      l.full>=95&&l.packedLunch?'已吃饱，剩下的留到下一餐。':l.cup&&l.packedWater?'已经喝够了，杯里的水先留着。':'吃好喝好啦，可以离开座位了。';
    start(choices,choices.length?message:idle);
    wash.hidden=!dirty;
    stock.textContent=(l.packedLunch?'饭盒 · '+l.lunchBox.map(k=>window.YardRules.recipes[k].name).join('、'):s.placed.lunch?'饭盒空了':'未带饭盒')+
      '　'+(l.packedWater?'水壶 · '+l.flask+' 杯'+(l.cup?'，已倒好一杯':''):s.placed.water?'水壶空了':'未带水壶');
  }
  function start(choices,message=''){
    const s=current;
    s.task=choices[0];s.choices=choices;
    s.success=false;s.pause=0;drag=null;selected=null;
    title.textContent=s.task?.id==='fry'?'和大人一起翻炒番茄和鸡蛋':s.action.title;
    bar.hidden=keys.hidden=!choices.length;bar.value=0;
    stock.hidden=!s.desk;wash.hidden=true;
    canvas.dataset.task=s.task?.id||'rest';
    s.hint=message||(choices.length>1?'从桌上拿起饭菜、水壶或杯子，跟着标记移动':s.task?.hint);
    hint.textContent=s.hint;
    icons.replaceChildren();
    choices.forEach((t,i)=>{
      const btn=document.createElement('button');
      btn.type='button';btn.dataset.grab=t.id;btn.dataset.slot=t.slot;
      btn.setAttribute('aria-label',name(t)+'，按住回车键操作');
      btn.setAttribute('aria-describedby','hand-hint');
      btn.onfocus=()=>{if(!drag)selected=i};
      pin(btn,project(t.start));icons.append(btn);
    });
    pad.classList.remove('holding','settled');
  }
  function finish(){
    const s=current,t=s.task;
    if(s.success)return;
    const assisted=drag?.key;
    s.success=true;wash.hidden=true;drag=null;selected=null;
    pad.classList.remove('holding');pad.classList.add('settled');
    let msg='做好啦！';
    if(t.id==='fry'){
      msg='炒香啦，接下来盛到盘子里。';
      s.next=()=>{start([H.task('serveFood',{food:t.food})]);if(assisted&&enterDown)begin(0,{key:true,seconds:0})};
    }else if(s.desk){
      if(t.id==='setLunch'||t.id==='setWater'){
        const meal=t.id==='setLunch';
        s.placed[meal?'lunch':'water']=true;
        msg=meal?'饭盒放好啦':'水壶放好啦';
      }else{
        const result=s.action.commit(t.id==='eatBox'?'eatBox:'+t.food:t.id);
        msg=result.message;
      }
      s.next=()=>atDesk();
    }else{
      if(!s.action.commit())msg='进度变了，请再试一次。';
      s.next=close;
    }
    // No more input can spend this serving while its confirmation is visible.
    s.pause=s.desk?.51:.36;
    hint.textContent=msg;keys.hidden=true;bar.value=1;
  }
  function camera(){
    const s=current,action=s.action;
    const w=canvas.clientWidth,h=Math.max(1,canvas.clientHeight),aspect=w/h,scale=figure.scale.x;
    const mix=s.task?.kind==='mix';
    const half=Math.max(s.desk?1.16:.92,(s.desk?.895:.722)/Math.max(.2,aspect))*scale;
    cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half;
    cam.near=(action.stove||action.id==='packMeal'?3.65:4.14)*scale;cam.far=22;
    const yaw=s.desk?-.22:mix?-.19:action.id==='fillFlask'?.235:-.17;
    const centre=figure.localToWorld(new T.Vector3(s.desk?-.087:0,s.desk?1.012:1.263,.25));
    const axis=new T.Vector3(Math.sin(yaw),mix?.76:s.desk?.44:.39,Math.cos(yaw)).normalize();
    axis.applyQuaternion(figure.getWorldQuaternion(new T.Quaternion()));
    cam.position.copy(centre).addScaledVector(axis,5*scale);
    cam.lookAt(centre);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    lamp.target.position.copy(centre);lamp.position.copy(cam.position);lamp.position.y+=1;
    const p=project([0,0,0]);
    scaleX=project([1,0,0])[0]-p[0];scaleY=p[1]-project([0,1,0])[1];
  }
  function project(point){
    const a=figure.localToWorld(new T.Vector3(...point)).project(cam);
    return [(a.x+1)*canvas.clientWidth*.5,(1-a.y)*canvas.clientHeight*.5];
  }
  function pin(el,[x,y]){
    el.style.left=x+'px';el.style.top=y+'px';
  }
  function guide(){
    const s=current,t=s.task;
    const active=t&&!s.success&&(s.choices.length===1||drag||selected!==null);
    s.choices.forEach((item,i)=>pin(icons.children[i],project(item.pos)));
    landing.hidden=!(active&&t.goal);
    paths.style.display=active?'':'none';
    if(!active)return;
    const [x,y]=project(t.pos);
    const [line,arrow]=paths.children;
    let path='',head='';
    if(t.goal){
      const [a,b]=project(t.goal);
      pin(landing,[a,b]);
      landing.classList.toggle('ready',!!t.aligned);
      const d=Math.hypot(a-x,b-y);
      if(d>55){
        const ux=(a-x)/d,uy=(b-y)/d,c=a-ux*23,e=b-uy*23;
        path='M'+[x+ux*21,y+uy*21]+' L'+[c,e];
        head='M'+[c-ux*9+uy*5,e-uy*9-ux*5]+' L'+[c,e]+' L'+[c-ux*9-uy*5,e-uy*9+ux*5];
      }
    }else if(t.kind==='mix'&&!drag){
      const r=Math.max(28,scaleX*.126);
      path='M'+[x+r,y]+'a'+[r,r*.72,0,1,1,-r*.35,-r*.55];
      head='M'+[x+r*.72,y-r*.8]+' l-4 9 -10 -2';
    }
    line.setAttribute('d',path);arrow.setAttribute('d',head);
  }
  function frame(now){
    if(!current)return;
    const dt=last===null?0:H.clamp((now-last)/1000,0,.095);last=now;
    const s=current;s.clock+=dt;
    if(s.success&&(s.pause-=dt)<=0){
      s.next();if(!current)return;
    }
    const t=s.task;
    if(t&&!s.success){
      if(drag?.key)H.assist(t,drag.seconds+=dt);
      H.tick(t,dt);
      if(t.amount>=1)finish();
      else if(drag&&t.kind==='pour'){
        const label=t.flow?'倒得很好，稳住壶把':Math.abs(t.angle)<.6?'先往上提，再向杯口倾斜':'挪一挪，让壶嘴对准开口';
        if(hint.textContent!==label)hint.textContent=label;
      }
      bar.value=t.amount;
    }
    canvas.dataset.amount=(t?.amount||0).toFixed(3);
    canvas.dataset.flow=(t?.flow||0).toFixed(3);
    canvas.dataset.tilt=(t?.angle||0).toFixed(3);
    moves.pose(s,s.clock,dt);
    if(s.desk)desk.pose();
    window.XiaomanCharacter.tick(model,s.clock,dt,s.desk?'seat':'idle');
    camera();guide();
    renderer.shadowMap.needsUpdate=true;
    const cut=s.action.stove?[env.backWall]:s.action.id==='packMeal'?[env.table,env.tableSeats,shelf,counter,env.backWall]:[];
    const visible=cut.filter(node=>node.visible);
    for(const node of visible)node.visible=false;
    try{renderer.render(scene,cam)}finally{for(const node of visible)node.visible=true}
  }
  function begin(index,control){
    const s=current,t=s.choices[index];
    if(!t||drag||s.success)return;
    drag=control;s.task=t;canvas.dataset.task=t.id;
    hint.textContent=t.hint;pad.classList.add('holding');
    H.move(t,t.start);
  }
  pad.onpointerdown=e=>{
    if(!current||current.success||drag||e.button!==0)return;
    let best=Math.max(32,.21*scaleX),index=-1;
    current.choices.forEach((t,i)=>{
      const [x,y]=project(t.start),d=Math.hypot(e.clientX-x,e.clientY-y);
      if(d<best){best=d;index=i}
    });
    if(index<0)return;
    e.preventDefault();pad.setPointerCapture(e.pointerId);
    begin(index,{pointer:e.pointerId,x:e.clientX,y:e.clientY});
  };
  function motion(e){
    if(drag?.pointer!==e.pointerId)return;
    const t=current.task;
    const [x,y,z]=t.start,dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const [u,v]=project(t.start);
    // A spoon moves back in depth on its way to the lips. Correct the two
    // projected axes for that depth and the camera's off-centre viewpoint.
    let depth=z;
    if(t.goal&&t.goal[2]!==z){
      const [a,b]=project(t.goal);
      depth+=(t.goal[2]-z)*H.clamp((dx*(a-u)+dy*(b-v))/((a-u)**2+(b-v)**2));
    }
    const offset=project([x,y,depth]);
    const x1=x+(dx+u-offset[0])/scaleX;
    const y1=y+(project([x1,y,depth])[1]-v-dy)/scaleY;
    H.move(t,[x1,y1]);
  }
  pad.onpointermove=motion;
  function drop(cancel=false){
    if(!drag||!current)return;
    drag=null;selected=null;
    const t=current.task;
    H.release(t,cancel);
    if(t.amount>=1){finish();return}
    hint.textContent=current.hint;
    pad.classList.remove('holding');
  }
  pad.onpointerup=e=>{if(drag?.pointer===e.pointerId){motion(e);drop()}};
  pad.onlostpointercapture=pad.onpointercancel=e=>{if(drag?.pointer===e.pointerId)drop(true)};
  let enterDown=false;
  pane.onkeydown=e=>{
    if(!current||!['Enter',' '].includes(e.key)||[exit,wash].includes(e.target))return;
    e.preventDefault();
    enterDown=true;
    if(!e.repeat)begin(selected??0,{key:true,seconds:0});
  };
  pane.onkeyup=e=>{enterDown=false;if(drag?.key&&['Enter',' '].includes(e.key))drop()};
  function blur(){enterDown=false;drop(true);last=null}
  window.addEventListener('blur',blur);
  exit.onclick=close;
  wash.onclick=()=>{
    if(!current?.desk||current.success||drag)return;
    const result=current.action.commit('wash');
    atDesk(result.ok?'洗好手啦，可以吃午餐了。':result.message);
  };
  pane.oncancel=e=>{e.preventDefault();close()};
  return {play,frame,get active(){return !!current},dispose(){close();pane.remove();window.removeEventListener('blur',blur)}};
};
