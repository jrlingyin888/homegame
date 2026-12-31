// Happy Park uses the town renderer, character and gait. Only the scenery
// and camera are separate, so a trip never changes the current town address.
window.makeHappyPark=function makeHappyPark(env){
  'use strict';
  const {T,canvas,figure,renderer,player,steps,expression,box,cyl,oval,twig,bake,piece}=env;
  const {sin,cos,atan2,PI,hypot,exp}=Math,{clamp,lerp}=T.MathUtils;
  const v=(...args)=>new T.Vector3(...args);
  const zones=[
    ['童话广场',0,0,'#e57373','#ffd6be'],['水上世界',-42,0,'#278796','#ade5e1'],
    ['飞行基地',42,0,'#4e82be','#cadff3'],['冒险山谷',0,-30,'#bf6542','#f0cc9f'],
    ['赛车小镇',-42,-30,'#776ab8','#d3cfee'],['萌宠花园',42,-30,'#4a9661','#cfe8ae']
  ];
  const names=window.SchoolFriends.names;
  const attractions=window.ParkRides.list.map((data,i)=>{
    const [,x,z]=zones[data.zone];
    return {...data,x:x+[0,-13,13][i%3],z:z+(i%6<3?-7:7),time:0};
  });
  const controls={cruise:['转向','加速'],spin:['转动','快转'],swing:['借力','荡高'],jump:['摇摆','弹跳'],
    fly:['转向','升高'],drive:['转向','加速']};
  const dialog=document.createElement('dialog');dialog.id='park';dialog.setAttribute('aria-label','开心乐园');
  dialog.innerHTML=`<div class="pk-field" aria-label="拖动看四周，点路面走过去，点设施乘坐"></div>
    <header><span class="pk-brand">${window.townArt('park')}<strong>开心乐园</strong></span>
      <button data-pk="passport">游园图</button><button data-pk="fair">嘉年华</button>
      <button data-pk="friend"></button><button data-pk="exit">回小镇</button></header>
    <nav class="pk-zones">${zones.map(([name],i)=>'<button data-zone="'+i+'">'+name+'</button>').join('')}</nav>
    <div class="pk-walk"><div class="pk-joystick" aria-label="移动角色"><i></i></div>
      <div class="pk-info"><strong></strong><small>点地面走 · 摇杆拉远快跑</small></div>
      <button data-pk="board"></button></div>
    <div class="pk-ride" hidden>
      <div class="pk-status"><strong></strong><span></span><small role="status"></small></div>
      <aside><button data-pk="view">看我</button><button data-pk="leave">下车</button></aside>
      <div class="pk-panel"><button data-move="left">◀ 左</button><button data-move="power"></button><button data-move="right">右 ▶</button></div>
    </div>
    <div class="pk-map" hidden><section><div><strong>我的游园图</strong><button data-pk="hide">收起</button></div>
      <p>点名字就能和同学一起玩，每项都能收集一枚印章。</p><div class="pk-grid"></div></section></div>`;
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s),button=id=>$('[data-pk="'+id+'"]'),field=$('.pk-field');
  const map=$('.pk-map'),walk=$('.pk-walk'),ride=$('.pk-ride'),stick=$('.pk-joystick');
  const keys=new Set(),held=new Map(),project=new T.Raycaster();
  const camera=new T.PerspectiveCamera(47,1,.07,125);
  const floor=new T.Plane(v(0,1,0),0);
  const world=new T.Scene(),guests=[],walkers=[];
  const visible=[],hero=new T.Group(),target=new T.Group();
  let s=null,built=false,lastZone=0,friend=0,nearest=null,drag=null,thumb=null,clock=0;
  // Garden beds, lamp posts, strings of bunting and soft shadows are
  // baked in local sections to keep the number of draw calls small.
  function decorate(){
    const grass='#92c873',sand='#f6ddaf',cream='#fff3d6',coral='#f56266',gold='#ffbe4a',leaf='#4f9660',teal='#247e74';
    const clouds=piece(world,0,0,0);
    world.background=new T.Color('#a6e1f7');world.fog=new T.FogExp2('#d4eeeb',.027);
    world.add(new T.HemisphereLight(0xfffbef,0xf0d7c6,1.83));
    const sun=new T.DirectionalLight(0xffefd4,2.06);sun.position.set(-6,15,8);world.add(sun);
    const rim=new T.DirectionalLight(0xd7efff,.57);rim.position.set(3,6,-12);world.add(rim);
    box(clouds,0,-.1,-15,174,.14,115,grass);
    for(let i=0;i<44;i++){
      const x=78*sin(i*2.4),z=49*cos(i*2.4)-15;
      oval(clouds,x,-1,z,10,6+3*sin(i*5),10,i%2?leaf:'#8fbc89',true);
      for(let j=-1;j<=1;j++)oval(clouds,x+j*2.1,9+3*sin(i*3),z,2.8,j?1.2:2,2.1,'#fffcf0',true);
    }
    bake(clouds);
    function tree(p,x,z,n){
      const h=1.1+.45*cos(n);
      oval(p,x+.25,.018,z-.14,.96,.022,.68,'#81af5a',true);
      cyl(p,x,.73,z,.083,.136,1.55,'#996742',7);
      oval(p,x,h+1,z,.82,h,.83,n%3?leaf:'#68b968',true);
      oval(p,x-.37,h+1.39,z+.18,.56,h*.68,.53,n%4?'#a6d764':'#ffa791',true);
      oval(p,x+.48,h+.92,z+.24,.62,h*.72,.57,'#8ccd58',true);
    }
    function garland(p,x,z,tint){
      for(const d of [-1,1]){
        cyl(p,x+3.6*d,1.55,z,.056,.085,3.1,teal);
        oval(p,x+3.6*d,3.18,z,.19,.23,.19,cream,true);
        cyl(p,x+3.6*d,.21,z,.22,.29,.42,gold);
      }
      for(let i=0;i<12;i++){
        const point=n=>[x+n*.6-3.6,3.04-.51*sin(n*PI/12),z];
        twig(p,point(i),point(i+1),.013,.013,'#825239',4);
        const [a,b]=point(i+.5);
        cyl(p,a,b-.17,z,.23,.002,.39,[tint,gold,teal,cream][i%4],3).rotation.y=PI/6;
      }
    }
    for(const [i,[,ox,oz,tint,paver]] of zones.entries()){
      const p=piece(world,ox,0,oz);
      box(p,0,-.056,0,41.98,.094,29.98,grass);
      for(const z of [-14,0,14]){
        box(p,0,-.036,z,42,.085,3.48,sand);
        for(let n=-10;n<=10;n++)for(const d of [-1,1]){
          box(p,n*2,.016,z+1.48*d,1.86,.024,.25,n%2?cream:paver);
        }
      }
      for(const x of [-19.46,-6.5,6.5,19.46])box(p,x,-.041,0,3.3,.09,30,sand);
      for(const x of [-13,0,13])for(const z of [-7,7]){
        cyl(p,x,.002,z,5.08,5.22,.049,paver,40);
        cyl(p,x,.022,z,4.62,4.67,.025,cream,40);
        // Low hedges follow the bend in the path. Leave the front open.
        for(let j=0;j<10;j++){
          const a=1.17+j*.44,X=x+4.74*sin(a),Z=z+4.74*cos(a);
          oval(p,X,.16,Z,.42,.28,.43,leaf,true);
          for(let k=-1;k<=1;k++)oval(p,X+.21*k,.38-.04*Math.abs(k),Z,.103,.1,.102,[tint,gold,cream][k+1],true);
        }
        for(const d of [-1,1]){
          tree(p,x+4.35*d,z-4.4,x+z+d);
          const X=x+3.12*d,Z=z+3.72;
          cyl(p,X,.34,Z,.25,.18,.64,coral);
          cyl(p,X,.64,Z,.28,.28,.083,cream);
          for(let j=-1;j<=1;j++){
            const H=1.93+sin(j*4+x)*.22;
            twig(p,[X,.68,Z],[X+j*.28,H,Z],.009,.009,teal,4);
            oval(p,X+j*.28,H,Z+.12*(j*j),.195,.266,.19,[gold,tint,teal][j+1],true);
          }
        }
      }
      for(const z of [-12.86,12.86])garland(p,0,z,tint);
      if(i<3){
          for(let x=-10;x<=10;x+=2)tree(p,2*x,17+x%3*.45,x);
      }else for(let x=-10;x<=10;x+=2)tree(p,2*x,-17+x%3*.45,x);
      if(Math.abs(ox)>1)for(let z=-6;z<=6;z+=2)tree(p,Math.sign(ox)*23,z*2.32,z);
      for(const d of [-1,1]){
        // Candy striped parasols and flower stands at the park boundary.
        const z=i<3?16.5:-16.5,x=d*9;
        cyl(p,x,1.22,z,.061,.069,2.4,teal);
        cyl(p,x,2.19,z,.11,1.47,.83,cream,12);
        for(let j=0;j<12;j++){
          const a=j*PI/6;
          oval(p,x+1.29*sin(a),1.79,z+1.29*cos(a),.36,.18,.35,j%2?cream:tint,true);
        }
        box(p,x,.51,z,2.13,.98,1.2,tint);
        box(p,x,1,z,2.26,.13,1.32,cream);
      }
      bake(p);
    }
    for(let i=0;i<6;i++){
      const child=window.SchoolFriends.child(T,i);
      guests.push(child);world.add(child.root);
    }
    const disc=(size,tint,alpha)=>{
      const shape=new T.Mesh(new T.CircleGeometry(size,28),new T.MeshBasicMaterial({color:tint,opacity:alpha,transparent:true,depthWrite:false}));
      shape.rotation.x=-PI/2;shape.position.y=.047;
      return shape;
    };
    for(const obj of [hero,...guests.map(g=>g.root)]){
      const shade=disc(.36,'#683f24',.18);shade.scale.y=.69;
      world.add(shade);walkers.push({obj,shade});
    }
    const dot=disc(.28,'#27937d',.8);
    target.add(dot);world.add(target,hero);
    built=true;
  }
  function mount(r){
    if(r.model)return r.model;
    const model=window.ParkRides.build(T,r);
    r.model=model;model.root.position.set(r.x,.04,r.z);
    model.root.userData.ride=r.id;
    world.add(model.root);
    model.update(0);
    r.height=new T.Box3().setFromObject(model.root).max.y;
    return model;
  }
  function syncPassport(){
    const n=s.action.read();
    button('passport').textContent='游园图 '+n.rides.length+'/'+window.XiaomanNotes.facilities.length;
    button('friend').textContent='约'+names[friend]+' ↻';
  }
  function passport(){
    stopControls();map.hidden=false;
    const n=s.action.read();
    function tile(id,name){
      const score=n.scores[id],yes=n.rides.includes(id);
      return '<button data-ride="'+id+'"'+(yes?' class="stamped"':'')+'>'+name+(yes?' ✓':'')+(score?' · '+score:'')+'</button>';
    }
    $('.pk-grid').innerHTML=zones.map(([name,,,tint],i)=>'<article style="--tint:'+tint+'"><h3>'+name+'</h3>'+
      attractions.filter(r=>r.zone===i).map(r=>tile(r.id,r.name)).join('')+'</article>').join('')+
      '<article><h3>嘉年华</h3>'+window.FunFair.list.map(r=>tile(r.id,r.name)).join('')+'</article>';
    button('hide').focus();
  }
  function fair(id){
    stopControls();map.hidden=true;s.fair=true;
    window.FunFair.open({id,friend:names[friend],score:s.action.score,
      canStart:(name,leaveFair)=>s.action.canStart(name,()=>{leaveFair();close();}),
      close(){
      if(!s)return;
      s.fair=false;s.last=null;syncPassport();
    }});
  }
  function zone(i){
    lastZone=i;
    for(const b of dialog.querySelectorAll('[data-zone]'))b.setAttribute('aria-pressed',String(+b.dataset.zone===i));
    dialog.dataset.zone=i;
  }
  function place(r){
    stopControls();
    hero.position.set(r.x,0,r.z+7.45);hero.rotation.y=0;
    s.yaw=.12;s.pitch=.26;s.goal=null;s.walk=0;
    const pal=guests[friend].root;
    world.add(pal);pal.visible=true;pal.position.copy(hero.position);pal.position.x+=.83;pal.rotation.y=-.34;
    zone(r.zone);nearest=null;
  }
  function play(action){
    const slot=document.createComment('return to town');
    s={slot,action,parent:figure.parent,pos:figure.position.clone(),rot:figure.rotation.clone(),scale:figure.scale.clone(),
      last:null,ride:null,walk:0,phase:0,yaw:0,goal:null,closeup:false,fair:false};
    env.prepare();
    if(!built)decorate();
    hero.add(figure);figure.scale.setScalar(.675);figure.rotation.set(0,0,0);figure.position.set(0,0,0);
    if(env.bag())env.bag().visible=window.XiaomanCharacter.design?.bag!==null;
    canvas.before(slot);dialog.prepend(canvas);dialog.showModal();
    map.hidden=ride.hidden=true;walk.hidden=false;
    dialog.dataset.mode='walk';env.resize();
    place(attractions[lastZone*6]);syncPassport();frame(performance.now());
  }
  function leave(){
    if(!s.ride)return;
    stopControls();steps.reset();
    const r=s.ride;
    hero.add(figure);figure.position.set(0,0,0);figure.rotation.set(0,0,0);
    if(env.bag())env.bag().visible=window.XiaomanCharacter.design?.bag!==null;
    for(const child of s.passengers)world.add(child.root);
    s.ride=null;s.closeup=false;
    place(r);walk.hidden=false;ride.hidden=true;
    dialog.dataset.mode='walk';delete dialog.dataset.ride;delete dialog.dataset.view;
    syncPassport();button('board').focus({preventScroll:true});
  }
  function close(){
    if(!s)return;
    leave();stopControls();steps.reset();
    s.parent.add(figure);figure.position.copy(s.pos);figure.rotation.copy(s.rot);figure.scale.copy(s.scale);
    s.slot.replaceWith(canvas);dialog.close();s=null;
    env.finish();env.resize();
  }
  function stopControls(){
    keys.clear();held.clear();drag=thumb=null;
    stick.firstChild.style.transform='';stick.classList.remove('sprint');
    for(const node of dialog.querySelectorAll('[data-move]'))node.classList.remove('pressed');
  }
  function board(r){
    if(!r||s.ride)return;
    if(!s.action.canStart(r.name,close)){
      stopControls();s.goal=null;
      return;
    }
    map.hidden=true;place(r);steps.reset();
    const model=mount(r),[left,right]=model.seats;
    left.add(figure);figure.position.set(0,-.231,.205);figure.rotation.set(0,0,0);
    if(env.bag())env.bag().visible=false;
    // Keep the invited classmate beside Xiaoman. Friends from the other
    // classes join in the following cars of a train or the other gondolas.
    const seats=[right,...model.seats.slice(2,7)];
    s.passengers=seats.map((seat,i)=>{
      const child=guests[(friend+i)%guests.length],pal=child.root;
      pal.visible=true;seat.add(pal);pal.position.set(0,0,0);pal.rotation.y=0;
      return child;
    });
    Object.assign(s,{ride:r,closeup:false,steer:0,power:0,progress:0,elapsed:0,hold:0,
      order:r.zone%2?['right','power','left']:['left','power','right'],angle:.23,elevation:.32});
    dialog.dataset.mode='ride';dialog.dataset.ride=r.id;dialog.dataset.view='wide';
    ride.hidden=false;walk.hidden=true;
    $('.pk-status strong').textContent=names[friend]+'和我 · '+r.name;
    $('.pk-status span').textContent=r.hint;
    button('view').textContent=`看${TownPlayer.name}`;
    const [turn,power]=controls[r.control];
    $('[data-move="left"]').textContent='◀ 左'+turn;
    $('[data-move="right"]').textContent='右'+turn+' ▶';
    $('[data-move="power"]').textContent=power;
    showTask();button('view').focus({preventScroll:true});
  }
  function showTask(){
    dialog.dataset.stars=String(s.progress);
    const next=s.order[s.progress];
    const star='★'.repeat(s.progress)+'☆'.repeat(3-s.progress);
    $('.pk-status small').textContent=star+'  '+(next?'按住「'+$('[data-move="'+next+'"]').textContent.replace(/[◀ ▶]/g,'')+'」':
      (s.saved?'收到了'+s.ride.name+'印章！':'本次印章已点亮，浏览器空间不足'));
    for(const btn of dialog.querySelectorAll('[data-move]'))btn.classList.toggle('goal',btn.dataset.move===next);
  }

  function move(x,z,dt){
    const pos=hero.position,before=pos.clone();
    if(s.goal){
      const dx=s.goal.x-pos.x,dz=s.goal.z-pos.z,len=hypot(dx,dz);
      if(len<.17)s.goal=null;
      else {x=dx/len;z=dz/len;}
    }else [x,z]=[x*cos(s.yaw)+z*sin(s.yaw),z*cos(s.yaw)-x*sin(s.yaw)];
    const shift=keys.has('ShiftLeft')||keys.has('ShiftRight');
    const sprint=shift||!!thumb?.sprint;
    const speed=shift?4.6:sprint?3.3:env.trip.speed*figure.scale.x;
    const amount=dt*speed/Math.max(1,hypot(x,z));
    pos.x=clamp(pos.x+x*amount,-61.5,61.5);pos.z=clamp(pos.z+z*amount,-44,14.8);
    let closest=Infinity,choice;
    for(const r of attractions){
      const dx=pos.x-r.x,dz=pos.z-r.z,len=hypot(dx,dz);
      if(len<5.04){
        const k=5.04/Math.max(.01,len);pos.x=r.x+dx*k;pos.z=r.z+dz*k;
        if(s.goal&&len<5)s.goal=null;
      }
      const cost=len-.23*(dx*sin(s.yaw)+dz*cos(s.yaw));
      if(cost<closest){closest=cost;choice=r;}
    }
    if(nearest!==choice){
      nearest=choice;zone(choice.zone);
      $('.pk-info strong').textContent=zones[choice.zone][0]+' · '+names[friend]+'和我';
      button('board').textContent='玩'+choice.name;
    }
    const coords=pos.x.toFixed(2)+','+pos.z.toFixed(2);
    if(dialog.dataset.position!==coords)dialog.dataset.position=coords;
    if(s.goal)target.position.copy(s.goal);
    const moved=pos.distanceTo(before);
    if(moved>.0001){
      const angle=atan2(pos.x-before.x,pos.z-before.z)-hero.rotation.y;
      hero.rotation.y+=atan2(sin(angle),cos(angle))*(1-exp(-17*dt));
    }
    const idle=clock*.31%1;
    s.walk=lerp(s.walk,moved>.0001?1:0,1-exp(-14*dt));s.phase=(s.phase+moved/.675)%1;
    if(s.walk>.014){
      player.sample('Walk',s.phase,idle,s.walk);
      steps.sample({moved,dt,time:clock,run:sprint||env.trip.running,held:false,weight:s.walk,
        scale:figure.scale.x,style:env.trip.style,action:sprint?'auto':env.trip.action});
    }else{
      steps.reset();player.sample('Idle',0,idle);
    }
    const mate=guests[friend],pal=mate.root;
    const goal=pos.clone().add(v(.84*cos(s.yaw),0,-.84*sin(s.yaw)));
    const dist=pal.position.distanceTo(goal);
    if(dist>.07){
      const angle=atan2(goal.x-pal.position.x,goal.z-pal.position.z);
      pal.rotation.y=dist>.23?angle:hero.rotation.y;
      pal.position.lerp(goal,Math.min(1,dt*(dist>1.2?5:9)));
    }else pal.rotation.y=hero.rotation.y-.29;
    mate.step(clock*1.56,dist>.21?'walk':'idle');
    const offset=clamp(1/camera.aspect,.88,1.47);
    const radius=5.18*offset;
    camera.position.copy(pos).add(v(radius*sin(s.yaw),.8+radius*Math.tan(s.pitch),radius*cos(s.yaw)));
    camera.lookAt(pos.clone().add(v(0,1.26,0)));
  }
  const active=key=>[...held.values()].includes(key);
  function riding(dt){
    const r=s.ride;
    const left=active('left')||keys.has('KeyA')||keys.has('ArrowLeft');
    const right=active('right')||keys.has('KeyD')||keys.has('ArrowRight');
    const power=active('power')||keys.has('Space')||keys.has('KeyW')||keys.has('ArrowUp');
    s.steer=lerp(s.steer,Number(right)-Number(left),1-exp(-6*dt));
    s.power=lerp(s.power,Number(power),1-exp(-4.4*dt));
    const next=s.order[s.progress];
    if(next){
      const reach=next==='power'?s.power:s.steer*(next==='left'?-1:1);
      s.hold=reach>.54?s.hold+dt:0;
      if(s.hold>.28){
        s.hold=0;s.progress++;
        if(s.progress===3){s.saved=s.action.score(r.id);syncPassport();}
        showTask();
      }
    }
    s.elapsed+=dt;
    r.time+=dt*(.72+.78*s.power);
    r.model.update(r.time,s.steer,s.power);r.model.root.updateMatrixWorld();
    player.sample('SitIdle',clock*.39%1,0);
    figure.rotation.z=-s.steer*.061;
    for(const passenger of s.passengers)passenger.step(clock,'ride');
    const ratio=clamp(1/camera.aspect,.76,2.28);
    if(s.closeup){
      const a=r.model.seats[0],b=r.model.seats[1];
      const mid=a.getWorldPosition(v()).lerp(b.getWorldPosition(v()),.5);
      mid.y+=.545;
      const distance=Math.max(1.88,ratio*1.54);
      const lift=['mine','swan','caterpillar'].includes(r.id)?.65:.078;
      const direction=v(sin(s.angle),lift+sin(s.elevation)*.45,cos(s.angle)).normalize();
      direction.applyQuaternion(a.getWorldQuaternion(new T.Quaternion()));
      camera.position.copy(mid).addScaledVector(direction,distance);
      camera.lookAt(mid);
    }else{
      const h=Math.max(r.height,({drop:8.5,hammer:7,castle:8,rocket:8,balloon:7.4,firetruck:6.6}[r.id]||3));
      const distance=Math.max(11,12.2*ratio,h*1.79);
      const mid=v(r.x,h*.45+.1,r.z);
      camera.position.copy(mid).addScaledVector(v(sin(s.angle)*cos(s.elevation),sin(s.elevation),cos(s.angle)*cos(s.elevation)),distance);
      camera.lookAt(mid);
    }
  }
  function frame(now){
    if(!s||s.fair||!map.hidden)return;
    const dt=s.last===null?0:clamp((now-s.last)*.001,0,.065);
    s.last=now;clock+=dt;
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    if(!aspect)return;
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();}
    const inRide=!!s.ride;
    if(inRide)riding(dt);
    else{
      let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      let z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      if(thumb){x=thumb.x;z=thumb.z;}
      move(x,z,dt);
    }
    expression(clock,inRide?.84:.58);
    window.XiaomanCharacter.tick(env.model,clock,dt,inRide?'seat':s.walk>.1?(env.trip.running?'run':env.trip.action):'idle');
    const heroPos=hero.position;
    // Passers-by use the avenues between rows, leaving the seats free.
    for(const [i,g] of guests.entries()){
      if(i===friend||inRide&&s.passengers.includes(g))continue;
      g.root.visible=!inRide;
      if(inRide)continue;
      const x=59*sin(clock*.053+i*1.7);
      const z=[0,-14,-30,13.9,-44,0][i]+.54*sin(i*4.7+clock);
      g.root.position.set(x,0,z);g.root.rotation.y=cos(clock*.053+i*1.7)>0?PI/2:-PI/2;
      g.step(clock*1.3,'walk');
    }
    for(const {obj,shade} of walkers){
      shade.visible=!inRide;
      shade.position.x=obj.position.x;shade.position.z=obj.position.z;
    }
    target.visible=!inRide&&!!s.goal;
    visible.length=0;
    const centre=s.ride||heroPos;
    for(const r of attractions){
      const dist=hypot(r.x-centre.x,r.z-centre.z);
      const cameraDistance=hypot(r.x-camera.position.x,r.z-camera.position.z);
      const ahead=(r.x-centre.x)*(camera.position.x-centre.x)+(r.z-centre.z)*(camera.position.z-centre.z)<0;
      const seen=r===s.ride||dist<39&&(inRide?ahead:cameraDistance>5.6);
      if(!seen){
        if(r.model)r.model.root.visible=false;
        continue;
      }
      const model=mount(r);model.root.visible=true;
      if(r!==s.ride){
        r.time+=dt*.49;
        model.update(r.time,0,0);
      }
      visible.push(model.root);
    }
    renderer.render(world,camera);
  }
  function tap(e){
    const b=field.getBoundingClientRect();
    project.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},camera);
    const hit=project.intersectObjects(visible,true)[0];
    const goal=project.ray.intersectPlane(floor,v());
    let root=hit?.object;
    while(root&&!root.userData.ride)root=root.parent;
    const entry=attractions.find(r=>r.id===root?.userData.ride||(goal&&hypot(goal.x-r.x,goal.z-r.z)<4.8));
    if(entry&&!s.ride){board(entry);return;}
    if(goal&&!s.ride&&goal.distanceTo(hero.position)<32)s.goal=goal;
  }
  field.onpointerdown=e=>{
    if(drag)return;
    field.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:s.ride?s.angle:s.yaw,b:s.ride?s.elevation:s.pitch,moved:false};
  };
  field.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(hypot(dx,dy)<6&&!drag.moved)return;
    drag.moved=true;
    if(s.ride){s.angle=drag.a-dx*.009;s.elevation=clamp(drag.b+dy*.006,.05,1.22);}
    else{s.yaw=drag.a-dx*.008;s.pitch=clamp(drag.b+dy*.005,.03,1.08);}
  };
  field.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved&&!s.ride)tap(e);
    drag=null;
  };
  field.onpointercancel=()=>{drag=null};
  stick.onpointerdown=e=>{
    const b=stick.getBoundingClientRect();
    s.goal=null;stick.setPointerCapture(e.pointerId);
    thumb={id:e.pointerId,cx:b.left+b.width/2,cy:b.top+b.height/2,r:b.width*.33,x:0,z:0};
    stick.onpointermove(e);
  };
  stick.onpointermove=e=>{
    if(thumb?.id!==e.pointerId)return;
    const x=e.clientX-thumb.cx,z=e.clientY-thumb.cy,len=Math.max(thumb.r,hypot(x,z));
    // The full circle still gives the selected stride. Pull beyond its rim
    // to cross long avenues quickly, with a little slack to avoid flicker.
    thumb.sprint=len>thumb.r*(thumb.sprint?1.55:2);
    stick.classList.toggle('sprint',thumb.sprint);
    thumb.x=x/len;thumb.z=z/len;
    stick.firstChild.style.transform='translate('+thumb.x*thumb.r+'px,'+thumb.z*thumb.r+'px)';
  };
  stick.onlostpointercapture=stick.onpointercancel=()=>{thumb=null;stick.firstChild.style.transform='';stick.classList.remove('sprint')};
  for(const btn of dialog.querySelectorAll('[data-move]')){
    btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);held.set(e.pointerId,btn.dataset.move);btn.classList.add('pressed');};
    btn.onlostpointercapture=btn.onpointercancel=e=>{held.delete(e.pointerId);btn.classList.remove('pressed');};
  }
  dialog.onkeydown=e=>{
    if(!map.hidden||s?.fair||!s)return;
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyS','KeyW','Space','ShiftLeft','ShiftRight'].includes(e.code))return;
    e.preventDefault();e.stopPropagation();keys.add(e.code);s.goal=null;
  };
  dialog.onkeyup=e=>keys.delete(e.code);
  dialog.onclick=e=>{
    const btn=e.target.closest('button');
    if(!s||!btn)return;
    if(btn.dataset.zone!==undefined){
      leave();place(attractions[+btn.dataset.zone*6]);return;
    }
    if(btn.dataset.ride){
      const r=attractions.find(t=>t.id===btn.dataset.ride);
      leave();if(r)board(r);else fair(btn.dataset.ride);
      return;
    }
    switch(btn.dataset.pk){
      case 'board':board(nearest);break;
      case 'leave':leave();break;
      case 'view':
        s.closeup=!s.closeup;s.angle=s.closeup?.04:.23;s.elevation=s.closeup?.128:.32;
        dialog.dataset.view=s.closeup?'close':'wide';
        btn.textContent=s.closeup?'看全景':`看${TownPlayer.name}`;break;
      case 'friend':{
        const r=s.ride;if(r)leave();
        friend=(friend+1)%names.length;
        const pal=guests[friend].root;
        pal.position.copy(hero.position);pal.position.x+=.86;pal.visible=true;
        syncPassport();nearest=null;if(r)board(r);break;
      }
      case 'passport':passport();break;
      case 'fair':fair();break;
      case 'hide':map.hidden=true;break;
      case 'exit':close();break;
    }
  };
  dialog.oncancel=e=>{e.preventDefault();if(!map.hidden)map.hidden=true;else if(s.ride)leave();else close();};
  window.addEventListener('blur',stopControls);
  return {play,frame,get active(){return !!s;},dispose(){
    close();window.removeEventListener('blur',stopControls);dialog.remove();
    const mats=new Set();
    world.traverse(o=>{
      o.geometry?.dispose();
      if(o.material&&!o.userData.batchRoot)mats.add(o.material);
    });
    for(const mat of mats)mat.dispose();world.clear();
  }};
};
