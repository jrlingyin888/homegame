// 云朵百货。Each trip owns its canvas and leaves the town camera in place.
window.XiaomanMall=(()=>{
  'use strict';
  const names=['','日常好物','穿搭街','梦想家'];
  const icons={mart:'🥛',value:'⏰',bakery:'🍞',bloom:'🌷',clothes:'👗',jewels:'💍',bags:'🎒',shoes:'👟',toys:'🧸',furniture:'🛋️',lights:'💡',decor:'🖼️'};
  const cloud='<svg viewBox="0 0 60 42" aria-hidden="true"><path fill="#ffcf60" d="M26 9a15 15 0 0 1 28 12H26Z"/><path fill="#eafbfe" stroke="#539aae" stroke-width="2.6" d="M14 37a11 11 0 1 1 0-22 14 14 0 0 1 27 4 9 9 0 0 1 0 18Z"/><path fill="none" stroke="#346481" stroke-width="3" stroke-linecap="round" d="M20 23v2m12-2v2m-9 3q3 4 6 0"/></svg>';
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  // Both rows face the atrium. The same dimensions drive the geometry, walking,
  // tap paths and doorways. A counter faces inwards on each side of the aisle.
  const hall=5.75,sill=7,aisle=8.2,back=14.25,wing=7.62;
  function layout(shop,i){
    const x=i%2?wing:-wing,side=i<2?-1:1;
    const point=(dx,depth)=>({x:x-side*dx,z:side*depth});
    const items=window.TownGoods.items.filter(p=>p.shop===shop.id);
    const extra=items.length-4;
    const displays=items.map((p,j)=>{
      const s=j%2?1:-1;
      const dx=j<2?s*4.61:j<4?s*(extra?3.44:2.15):extra===1?0:s*1.12;
      const depth=j<2?10.82:15.72,angle=j<2?-s*1.33:j<4?-s*.19:0;
      return {p,dx,depth,angle,...point(dx,depth),stop:point(j<2?s*2.39:dx*.85,j<2?11.5:13.42)};
    });
    return {shop,x,side,displays,door:point(0,hall),entry:point(0,aisle),inside:point(0,10)};
  }
  const roomAt=(stores,x,z)=>stores.find(s=>s.side*z>hall&&Math.abs(x-s.x)<=3.32);
  function walkable(stores,x,z){
    if(Math.abs(z)<=hall)return Math.abs(x)<=12.48;
    const s=roomAt(stores,x,z);
    return s&&Math.abs(z)<=back&&(Math.abs(z)>=aisle||Math.abs(x-s.x)<=2.07);
  }
  function route(stores,from,to){
    const a=roomAt(stores,from.x,from.z),b=roomAt(stores,to.x,to.z),path=[];
    // Crossing a wall always uses its doorway, even for a tap across the hall.
    if(a!==b){
      if(a)path.push(a.entry,a.door);
      if(b)path.push(b.door,b.entry);
    }else if(a&&Math.min(Math.abs(from.z),Math.abs(to.z))<aisle)path.push(a.entry);
    path.push(to);
    return path;
  }
  let current;
  function open(host){
    if(current?.dialog.open)return;
    const dlg=document.createElement('dialog');
    current={dialog:dlg,close:leave,money};
    const floors=[1,2,3],shops=f=>host.shops.filter(o=>+o.floor===f);
    const art=o=>{
      const sample=window.TownGoods?.items.find(p=>p.shop===o.id);
      return sample&&window.shopPicture?window.shopPicture(sample):icons[o.id];
    };
    const cell=(o,dir)=>`<button data-mall-${dir?'shop':'store'}="${o.id}" style="--shop:${o.color}">
      <span aria-hidden="true">${art(o)}</span><strong>${o.name}</strong>${dir?`<small>${o.tag}  ›</small>`:''}</button>`;
    dlg.id='mall';dlg.tabIndex=-1;dlg.setAttribute('aria-label','云朵百货');
    dlg.innerHTML=`<canvas aria-label="拖动转头看四周，点地面走过去，进店后点展品查看"></canvas>
      <header><strong>${cloud}云朵百货</strong><b class="ml-money" aria-live="polite" title="能花的劳动零钱"></b>
        <button data-mall="guide">全馆导览</button>${host.onWork?'<button data-mall="work">去赚钱</button>':''}
        ${host.onHome?'<button data-mall="home">布置家</button>':''}<button data-mall="exit">回小镇</button></header>
      <div class="ml-walk">
        <nav aria-label="电梯"><strong>电梯</strong>${[3,2,1].map(f=>`<button data-mall-floor="${f}">${f}F<small>${names[f]}</small></button>`).join('')}</nav>
        <div class="ml-place"><button data-mall="look" aria-label="转身看另一侧">⟳ 转身看</button><button data-mall="out" hidden></button></div>
        <div class="ml-stick" aria-label="移动小满"><i></i></div><div class="ml-prompt"><small></small><button data-mall="enter"></button></div>
        <div class="ml-shops"></div>
      </div>
      <div class="ml-list" hidden><section><div class="ml-top"><strong>${cloud}全馆导览</strong><button data-mall="back">继续逛街</button></div>
        ${floors.map(f=>`<div class="ml-row"><button data-mall-lift="${f}">${f}F <small>${names[f]}</small></button>${shops(f).map(o=>cell(o,true)).join('')}</div>`).join('')}
      </section></div>`;
    document.body.append(dlg);
    const $=q=>dlg.querySelector(q),button=k=>$('[data-mall="'+k+'"]'),canvas=$('canvas');
    const guide=$('.ml-list'),stick=$('.ml-stick'),enter=button('enter'),keys=new Set();
    const events=new AbortController(),listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
    const pos={x:0,z:0,heading:0,yaw:0,pitch:.31},joy={x:0,z:0};
    let stage,floor,stores,visit,pointer,room,near,selected,drag,turn,frame,last,paused,elapsed=0,picture=false,closed=false;
    function money(){$('.ml-money').textContent=host.coins()+' 元';}
    function stop(){
      drag=null;pointer=null;visit=null;turn=null;keys.clear();
      joy.x=joy.z=0;stick.firstChild.style.transform='';
    }
    function nearest(){
      const inside=Math.abs(pos.z)>sill?roomAt(stores,pos.x,pos.z):null;
      const next=inside||stores.find(s=>s.side*pos.z>0&&Math.abs(pos.x-s.x)<5.74&&dist(s.door,pos)<5.6);
      const display=inside?.displays.filter(d=>dist(d,pos)<3.68).sort((a,b)=>dist(pos,a)-dist(pos,b))[0];
      if(inside===room&&next===near&&selected===display)return;
      if(inside!==room){
        room=inside;
        if(room)dlg.dataset.store=room.shop.id;
        else delete dlg.dataset.store;
        button('out').hidden=!room;
        button('out').textContent=room?'出店 · '+room.shop.name:'';
        $('.ml-prompt small').textContent=room?'点展品走近看 · 拖动转视角':'拖动转视角 · 点地面走动 · 点招牌进店';
        $('.ml-shops').innerHTML=room?room.displays.map(({p})=>
          `<button data-mall-item="${p.id}"><span aria-hidden="true">${window.shopPicture(p)}</span><strong>${p.name}</strong></button>`).join(''):
          stores.map(s=>cell(s.shop,false)).join('');
      }
      near=next;selected=display;
      enter.textContent=selected?'看 '+display.p.name:room?'去看展品':near?'进 '+near.shop.name:'电梯 · 选楼层';
      for(const b of dlg.querySelectorAll('.ml-shops button'))b.setAttribute('aria-current',room?b.dataset.mallItem===display?.p.id:b.dataset.mallStore===near?.shop.id);
    }
    function change(f){
      stop();floor=f;stores=shops(f).map(layout);dlg.dataset.floor=f;room=near=selected=undefined;
      for(const b of dlg.querySelectorAll('[data-mall-floor]'))b.setAttribute('aria-pressed',+b.dataset.mallFloor===floor);
      Object.assign(pos,{x:0,z:3.05,heading:.58,yaw:.62,pitch:.227});nearest();stage?.build(stores,floor);
    }
    function directory(show){
      stop();guide.hidden=!show;$('.ml-walk').hidden=show;button('guide').hidden=show;
      if(show){guide.scrollTop=0;if(!picture)button('back').focus();}
      else dlg.focus();
    }
    function fallback(){
      picture=true;canvas.hidden=true;button('back').hidden=true;
      for(const b of dlg.querySelectorAll('[data-mall-lift]'))b.disabled=true;
      dlg.dataset.ready='picture';directory(true);stage?.dispose();stage=null;
    }
    function leave(){
      if(closed)return;
      closed=true;cancelAnimationFrame(frame);events.abort();stage?.dispose();stage=null;
      if(dlg.open)dlg.close();
      dlg.remove();current=null;host.onClose();
    }
    function panel(action){
      stop();paused=true;action();
    }
    function go(to,yaw,display){
      stop();
      visit={path:route(stores,pos,to),display};
      if(yaw!=null){turn=yaw;pos.pitch=.28;}
    }
    function approach(id){
      const shop=host.shops.find(o=>o.id===id);
      if(!shop)return;
      if(picture)return panel(()=>host.onShop(id));
      if(+shop.floor!==floor)change(+shop.floor);
      directory(false);
      const s=stores.find(s=>s.shop.id===id);
      go(s.inside,s.side===1?Math.PI:0);
    }
    function examine(display){
      if(!display||!room)return;
      const yaw=(room.side===1?Math.PI:0)+display.angle;
      go(display.stop,yaw,display);
    }
    function action(){
      if(selected)examine(selected);
      else if(room)examine(room.displays[0]);
      else if(near)approach(near.shop.id);
      else directory(true);
    }
    listen(dlg,'cancel',e=>{e.preventDefault();if(!guide.hidden&&!picture)directory(false);else leave();});
    listen(dlg,'close',leave);
    listen(dlg,'click',e=>{
      const b=e.target.closest('button');
      if(!b){if(e.target===guide&&!picture)directory(false);return;}
      const d=b.dataset;
      if(d.mallFloor)return change(+d.mallFloor);
      if(d.mallLift){change(+d.mallLift);directory(false);return;}
      if(d.mallStore||d.mallShop)return approach(d.mallStore||d.mallShop);
      if(d.mallItem)return examine(room?.displays.find(o=>o.p.id===d.mallItem));
      switch(d.mall){
        case 'exit':leave();break;
        case 'home':panel(host.onHome);break;
        case 'work':panel(host.onWork);break;
        case 'guide':directory(true);break;
        case 'back':directory(false);break;
        case 'enter':action();break;
        case 'out':if(room)go({x:room.x,z:room.side*3.15},room.side===1?0:Math.PI);break;
        case 'look':turn=pos.yaw+Math.PI;pos.pitch=.31;break;
      }
    });
    listen(dlg,'keydown',e=>{
      if(paused||!guide.hidden)return;
      if(e.code==='KeyF'&&!e.repeat)return action();
      if(/^(Key[WASDQE]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code)){
        e.preventDefault();keys.add(e.code);visit=null;turn=null;
      }
    });
    listen(dlg,'keyup',e=>keys.delete(e.code));listen(window,'blur',stop);
    function steer(e){
      if(pointer!==e.pointerId)return;
      const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
      const length=Math.max(Math.hypot(x,z),r.width*.37);
      joy.x=x/length;joy.z=z/length;
      stick.firstChild.style.transform=`translate(${joy.x*r.width*.28}px,${joy.z*r.width*.28}px)`;
    }
    listen(stick,'pointerdown',e=>{
      visit=turn=null;pointer=e.pointerId;stick.setPointerCapture(pointer);steer(e);
    });
    listen(stick,'pointermove',steer);
    listen(stick,'lostpointercapture',e=>{if(e.pointerId===pointer){pointer=null;joy.x=joy.z=0;stick.firstChild.style.transform='';}});
    listen(canvas,'pointerdown',e=>{
      if(!stage||paused||drag||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);turn=null;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:pos.yaw,pitch:pos.pitch};
    });
    listen(canvas,'pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.rotated&&Math.hypot(dx,dy)<6)return;
      drag.rotated=true;
      pos.yaw=drag.yaw-dx*3.9/Math.min(canvas.clientWidth,900);
      pos.pitch=clamp(drag.pitch+dy*.004,.15,.93);
    });
    listen(canvas,'lostpointercapture',e=>{if(e.pointerId===drag?.id)drag=null;});
    listen(canvas,'pointerup',e=>{
      if(e.pointerId!==drag?.id||drag.rotated||!stage||paused)return;
      drag=null;
      const target=stage.pick(e,room);
      if(!target)return;
      if(target.display)return examine(target.display);
      if(target.store)return approach(target.store);
      if(target.lift)return directory(true);
      if(walkable(stores,target.x,target.z))go(target);
    });
    function move(dt){
      const down=(...codes)=>+codes.some(k=>keys.has(k));
      pos.yaw+=dt*2.18*(down('KeyQ')-down('KeyE'));
      if(turn!=null){
        const diff=turn-pos.yaw,a=Math.atan2(Math.sin(diff),Math.cos(diff));
        pos.yaw+=a*(1-Math.exp(-7*dt));if(Math.abs(a)<.01)turn=null;
      }
      const u=joy.x+down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
      const v=joy.z+down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
      let dx=u*Math.cos(pos.yaw)+v*Math.sin(pos.yaw),dz=v*Math.cos(pos.yaw)-u*Math.sin(pos.yaw);
      if(visit){dx=visit.path[0].x-pos.x;dz=visit.path[0].z-pos.z;}
      const run=!!visit||Math.hypot(joy.x,joy.z)>.8||!!down('ShiftLeft','ShiftRight');
      const len=Math.hypot(dx,dz),speed=run?5.8:2.75;
      const step=len>.005?Math.min(len,dt*speed)/len:0;
      const arrive=visit&&len<=Math.max(.005,dt*speed);
      let x=arrive?visit.path[0].x:pos.x+dx*step,z=arrive?visit.path[0].z:pos.z+dz*step;
      if(!walkable(stores,x,z)){
        if(!walkable(stores,x,pos.z))x=pos.x;
        if(!walkable(stores,x,z))z=pos.z;
      }
      const moved=Math.hypot(x-pos.x,z-pos.z);
      if(moved>0){
        const a=Math.atan2(x-pos.x,z-pos.z)-pos.heading;
        pos.heading+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-16*dt));
      }
      pos.x=x;pos.z=z;nearest();
      const here=x.toFixed(2)+','+z.toFixed(2);
      if(dlg.dataset.position!==here)dlg.dataset.position=here;
      if(arrive){
        visit.path.shift();
        if(!visit.path.length){
          const {display}=visit;visit=null;
          if(display&&room){
            pos.heading=Math.atan2(display.x-pos.x,display.z-pos.z);
            panel(()=>host.onShop(room.shop.id,display.p.id));
          }
        }
      }
      elapsed+=dt;stage.draw(pos,dt,elapsed,moved,run);
    }
    function tick(now){
      if(closed)return;
      frame=requestAnimationFrame(tick);
      const dt=Math.min(.08,(now-last)*.001||0);last=now;
      if(paused){
        if(document.querySelector('dialog[open]:not(#mall)'))return;
        money();stage?.refresh();paused=false;dlg.focus();
      }
      if(stage&&guide.hidden&&!document.hidden)move(dt);
    }
    change(1);money();dlg.showModal();dlg.focus();frame=requestAnimationFrame(tick);
    if(host.picture||!window.THREE||!window.XiaomanCharacter){fallback();return;}
    listen(canvas,'webglcontextlost',()=>{if(!picture)fallback();});
    startScene(canvas,host).then(result=>{
      if(closed||picture){result.dispose();return;}
      stage=result;stage.build(stores,floor);stage.refresh();
      stage.draw(pos,0,0,0,false);dlg.dataset.ready='3d';
    }).catch(error=>{if(!closed){console.warn('使用云朵百货导览',error);fallback();}});
  }

  async function startScene(canvas,host){
    const T=window.THREE,C=window.XiaomanCharacter;
    const options={antialias:true,alpha:false,powerPreference:'low-power'};
    const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
    if(!context)throw Error('WebGL 不可用');
    const renderer=new T.WebGLRenderer({canvas,context,...options});
    renderer.outputColorSpace=T.SRGBColorSpace;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.12,80);
    const sunny=new T.DirectionalLight('#fff1de',1.86),rim=new T.DirectionalLight('#ffe6c5',.69);
    sunny.position.set(-11,20,13);rim.position.set(3,5,-4);
    // Only architecture casts a shadow. Reuse the map until the lift moves.
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;sunny.castShadow=true;
    Object.assign(sunny.shadow.camera,{left:-23,right:23,top:25,bottom:-22,near:.5,far:55});
    sunny.shadow.camera.updateProjectionMatrix();
    sunny.shadow.mapSize.set(2048,2048);sunny.shadow.normalBias=.024;sunny.shadow.bias=-.00015;
    scene.background=new T.Color('#bde4ed');scene.add(sunny,rim,new T.HemisphereLight('#fffafa','#ffe6d6',1.57));
    const hero=new T.Group(),building=new T.Group();
    scene.add(hero,building);
    let model;
    try{model=await C.load();}catch(error){renderer.dispose();renderer.forceContextLoss();throw error;}
    const player=C.player(model),face=window.schoolExpression(model.scene),gait=window.makeGait(T,model);
    hero.add(model.scene);
    let spine,skin,width,height,hallView,weight=0;
    window.BagModel?.syncSkin(scene,model.scene);
    model.scene.traverse(o=>{if(o.isBone&&(o.userData.name||o.name)==='spine')spine=o;});
    const shadow=new T.Mesh(new T.CircleGeometry(.5,28),new T.MeshBasicMaterial({color:'#976444',opacity:.21,transparent:true,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.057;shadow.scale.set(1.1,.64,1);hero.add(shadow);
    const friends=window.SchoolFriends?[-1,1].map((side,i)=>{
      const friend=window.SchoolFriends.child(T,i?2:3);
      const shade=shadow.clone();shade.scale.set(.95,.48,1);
      scene.add(friend.root,shade);friend.root.scale.setScalar(1.29);
      return {friend,side,shade};
    }):[];
    let level=1;
    function promenade(p,t){
      for(const {friend,side,shade} of friends){
        const phase=(t+level*2.7+side*3.6)%22;
        const passing=phase<9||phase>11&&phase<20;
        const x=side*(1+clamp(phase>10?20-phase:phase,0,9)*1.22);
        const z=side*2.34+.83*Math.cos(phase*.62);
        // Give Xiaoman the foreground, including when she walks along the railing.
        const avoid=T.MathUtils.smoothstep(3-Math.abs(p.x-x),0,2.2)*T.MathUtils.smoothstep(2.4-Math.abs(z-p.z),0,1.5);
        const depth=z-Math.max(0,z-p.z+1.15)*avoid;
        friend.root.position.set(x,0,depth);shade.position.set(x+.08,.062,depth-.07);
        const target=side*(phase<10?1:-1)*(passing?1.57:0);
        friend.root.rotation.y=target;
        friend.step(t,passing?'walk':'idle');
      }
    }
    function refresh(){
      const bag=host.getBag?host.getBag():host.bag;
      const outfit=JSON.stringify([C.look,C.design,bag]);
      if(outfit===skin)return;
      C.dress(model,C.look,C.design);
      if(spine&&bag)window.BagModel?.wear(T,spine,bag);
      else if(spine?.getObjectByName('xiaoman-backpack'))spine.getObjectByName('xiaoman-backpack').visible=false;
      skin=outfit;
    }
    function clear(){
      building.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();
      });
      building.clear();
    }
    function build(stores,floor){
      clear();level=floor;hallView=makeHall(T,building,stores,floor);
      renderer.shadowMap.needsUpdate=true;
    }
    function draw(p,dt,t,moved,run){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      if(w!==width||h!==height){
        width=w;height=h;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6,1760/Math.max(w,h)));
        renderer.setSize(w,h,false);
        camera.aspect=w/h;
        camera.fov=clamp(55+19*(1.23-camera.aspect),51,70);
        camera.updateProjectionMatrix();
      }
      const radius=camera.aspect<.84?8.6:7.7,reach=radius*Math.cos(p.pitch);
      const eye=1.45;
      camera.position.set(p.x+Math.sin(p.yaw)*reach,eye+radius*Math.sin(p.pitch),p.z+Math.cos(p.yaw)*reach);
      camera.lookAt(p.x,eye,p.z);
      hallView.update(p,camera.position);
      promenade(p,t);
      const action=run?'run':'walk';
      hero.position.set(p.x,0,p.z);hero.rotation.y=p.heading;
      player.sample('Idle',0,t*.35%1);
      weight+=((moved>0?1:0)-weight)*(1-Math.exp(-15*dt));
      if(weight>.01)gait.sample({moved,dt,time:t,run,weight,action,style:host.style||'a'});
      else gait.reset();
      C.tick(model,t,dt,moved?action:'idle');face(t,.5);
      renderer.render(scene,camera);
    }
    function pick(e,room){
      const r=canvas.getBoundingClientRect(),caster=new T.Raycaster(),v=new T.Vector3();
      caster.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
      const hit=hallView.pick(caster.ray,room);
      if(hit)return hit;
      return caster.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v);
    }
    function dispose(){
      friends.forEach(({friend})=>friend.dispose());
      clear();shadow.material.dispose();shadow.geometry.dispose();
      player.dispose();renderer.dispose();renderer.forceContextLoss();
    }
    return {refresh,build,draw,pick,dispose};
  }

  // This is a single static set per floor. Batch the repeated shapes, even
  // small objects on the shelves, so mobile GPUs only draw each shape once.
  function makeHall(T,root,stores,floor){
    const {PI,sin,cos}=Math,cream='#ffefcf',wood='#ac684b',honey='#e6a76a',sun='#ffba42',
      rose='#f8828c',sea='#43858d',green='#62a777',white='#fffdf0',ink='#684035';
    const batches=[],dummy=new T.Object3D();
    function shape(geometry){
      const parts=[];batches.push({geometry,parts});
      return (x,y,z,w,h,d,col,tilt=0,lean=0,yaw=0)=>{
        dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(lean,yaw,tilt);
        dummy.updateMatrix();parts.push([dummy.matrix.clone(),col]);
      };
    }
    const box=shape(new T.BoxGeometry()),ball=shape(new T.SphereGeometry(.5,16,10)),
      drum=shape(new T.CylinderGeometry(.5,.5,1,24)),taper=shape(new T.CylinderGeometry(.29,.5,1,18)),
      ring=shape(new T.TorusGeometry(.43,.07,8,28)),prism=shape(new T.OctahedronGeometry(.5));
    const palette=[rose,'#6db1ba',sun,'#a07db6','#86b675','#ed8657'];
    let layer=root;
    function group(x=0,z=0,yaw=0,parent=root){
      const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;parent.add(g);
      return g;
    }
    function flush(target=layer,cast=true){
      for(const {geometry,parts} of batches){
        if(!parts.length)continue;
        const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.78}),parts.length);
        parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
        mesh.castShadow=cast;mesh.receiveShadow=true;target.add(mesh);parts.length=0;
      }
    }
    function sign(x,y,z,w,h,label){
      const art=document.createElement('canvas');art.width=Math.round(128*w);art.height=Math.round(128*h);
      const ctx=art.getContext('2d'),W=art.width,H=art.height;
      ctx.shadowColor='#6e302e66';ctx.shadowOffsetY=5;ctx.shadowBlur=3;
      ctx.fillStyle=white;ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.font='900 '+Math.floor(Math.min(H*.76,W/(label.length+1)))+'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(label,W/2,H*.54);
      const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;
      const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      face.position.set(x,y,z);layer.add(face);
    }
    function plant(x,y,z,size,flower=false){
      const u=size;
      drum(x,y+.19*u,z,.57*u,.38*u,.57*u,flower?cream:'#dd8861');
      drum(x,y+.37*u,z,.65*u,.1*u,.65*u,flower?sun:cream);
      for(let i=-2;i<=2;i++){
        const a=i*.49,H=.62+.28*cos(a);
        ball(x+.25*u*i,y+H*u,z+sin(a*4)*u*.15,.38*u,.95*u,.39*u,i%2?green:'#8dbf65',-a);
        if(flower){
          const f=palette[i+2],X=x+i*.29*u,Y=y+(H+.41)*u;
          ball(X,Y,z+.16*u,.46*u,.46*u,.44*u,f);
          ball(X,Y,z+.35*u,.18*u,.18*u,.16*u,sun);
        }
      }
    }
    function lamp(x,y,z,u,col){
      drum(x,y+.055*u,z,.68*u,.11*u,.68*u,honey);
      drum(x,y+.53*u,z,.074*u,1.03*u,.074*u,wood);
      taper(x,y+1.03*u,z,1.1*u,.59*u,1.1*u,col);
      drum(x,y+.76*u,z,1.12*u,.08*u,1.12*u,cream);
      ball(x,y+1.36*u,z,.14*u,.17*u,.14*u,sun);
    }
    function bear(x,y,z,u,col){
      const dot=(dx,dy,dz,w,h,d,c)=>ball(x+dx*u,y+dy*u,z+dz*u,w*u,h*u,d*u,c);
      dot(0,.55,0,.86,1,.71,col);dot(0,.58,.25,.64,.74,.31,cream);
      for(const s of [-1,1]){
        dot(s*.39,1.63,0,.41,.43,.31,col);dot(s*.39,1.62,.108,.24,.26,.14,rose);
        dot(s*.35,.21,.22,.42,.43,.5,col);dot(s*.48,.71,0,.33,.52,.36,col);
      }
      dot(0,1.24,0,1.23,1.04,.93,col);dot(0,1.11,.4,.51,.34,.24,cream);dot(0,1.16,.52,.13,.09,.09,ink);
      for(const s of [-1,1]){
        dot(s*.225,1.3,.424,.09,.125,.08,ink);dot(s*.13,.823,.395,.27,.18,.18,sea);
      }
    }
    function merch(id,x,z,side){
      // Merchandising dimensions are local to a 2.55 metre display bay.
      const y=.64,c=side===1?sea:rose;
      function shelf(levels,callback){
        for(let level=0;level<levels;level++){
          const h=y+level*2.33/levels;
          box(x,h,z,2.52,.09,.96,honey);
          for(let i=-1;i<=1;i++)callback(x+i*.79,h+.05,palette[(i+1+level*3+(side+1))%6],i);
        }
      }
      switch(id){
        case 'mart':
          shelf(3,(X,Y,col,i)=>{
            if(i===side){
              ball(X,Y+.34,z,.65,.57,.61,'#e45d49');box(X,Y+.63,z,.046,.16,.041,wood,-.31);
              ball(X+.13,Y+.63,z,.25,.1,.13,green,.56);
            }else if(i===0){
              box(X,Y+.29,z,.45,.58,.44,cream);box(X,Y+.31,z+.222,.45,.23,.03,col);
              box(X,Y+.61,z,.41,.12,.37,col);
            }else{
              drum(X,Y+.245,z,.39,.49,.39,col);drum(X,Y+.245,z,.399,.16,.399,white);
              taper(X,Y+.53,z,.39,.12,.39,col);drum(X,Y+.63,z,.23,.105,.23,sun);
            }
          });break;
        case 'value':
          if(side<0){
            for(const s of [-1,1]){
              ball(x+.53*s,y+1.61,z,.53,.54,.31,wood);
              ball(x+.53*s,y+1.61,z+.14,.29,.29,.16,rose);
              ball(x+.41*s,y+.16,z,.34,.32,.32,wood);
            }
            ball(x,y+.93,z,1.69,1.72,1,sun);
            ball(x,y+.93,z+.35,1.33,1.33,.68,white);
            box(x+.15,y+1.07,z+.71,.077,.52,.06,ink,-.83);
            box(x-.105,y+1,z+.71,.074,.32,.06,ink,.96);
            ball(x,y+.93,z+.78,.14,.14,.12,rose);
            for(let i=0;i<12;i++)ball(x+.51*sin(i*PI/6),y+.93+.51*cos(i*PI/6),z+.58,.08,.08,.08,wood);
          }else{
            for(const s of [-1,1]){
              const X=x+s*.57,h=s===1?1.51:1.04,a=s===1?'#5fb8c5':'#79ccbb';
              ball(X,y+h*.45,z,.99,h*.88,.95,a);
              drum(X,y+h*.9,z,.43,.49,.43,a);drum(X,y+h*.9+.24,z,.56,.12,.56,cream);
              for(let i=-1;i<=1;i++)ball(X+.21*i,y+h*.45,z+.45,.14,.14,.105,cream);
            }
          }break;
        case 'bakery':
          shelf(3,(X,Y,col,i)=>{
            drum(X,Y+.056,z,.8,.11,.73,cream);
            if(i===side){
              box(X,Y+.33,z,.55,.51,.53,honey);ball(X,Y+.525,z,.649,.35,.61,honey);
              box(X,Y+.33,z+.269,.44,.41,.027,cream);ball(X,Y+.52,z+.27,.516,.22,.075,cream);
            }else{
              ball(X,Y+.32,z,.7,.46,.66,honey);
              for(let n=-1;n<=1;n++)ball(X+n*.15,Y+.46,z+.18,.07,.17,.13,cream,-.34);
            }
          });break;
        case 'bloom':
          plant(x,y,z,1.48,true);plant(x-.79,y,z+.39,.55,true);plant(x+.72,y,z+.39,.63,true);break;
        case 'clothes':
          drum(x,y+.08,z,1,.16,.86,honey);drum(x,y+.96,z,.09,1.85,.09,wood);
          taper(x,y+.94,z,1.66,.86,.91,c);
          drum(x,y+.54,z,1.68,.09,.93,cream);box(x,y+1.66,z,.89,.72,.64,c);
          box(x,y+1.36,z,.99,.15,.69,sun);
          for(const s of [-1,1]){
            ball(x+s*.48,y+1.81,z,.43,.5,.52,c,s*.36);
            box(x+s*.135,y+1.88,z+.34,.36,.18,.05,cream,s*.55);
          }
          ball(x,y+2.09,z,.34,.29,.31,honey);
          for(let i=-2;i<=2;i++)ball(x+i*.29,y+.83,z+.405,.12,.12,.1,cream);
          break;
        case 'jewels':
          taper(x,y+.3,z,1.63,.62,.92,wood);drum(x,y+.65,z,1.61,.1,1,cream);
          ring(x,y+1.51,z,1.22,1.23,.84,sun);
          for(let i=0;i<16;i++)ball(x+.528*sin(i*PI/8),y+1.51+.53*cos(i*PI/8),z+.055,.191,.19,.19,white);
          prism(x,y+.934,z+.14,.44,.514,.37,c);
          for(const s of [-1,1]){ring(x+.87*s,y+.96,z,.38,.58,.57,sun);prism(x+.87*s,y+1.29,z,.29,.32,.3,'#68bacf');}
          break;
        case 'bags':
          shelf(2,(X,Y,col)=>{
            ring(X,Y+.77,z,.31,.37,.32,wood);
            box(X,Y+.41,z,.67,.69,.4,col);ball(X,Y+.72,z,.67,.31,.4,col);
            box(X,Y+.25,z+.22,.56,.33,.14,cream);ball(X,Y+.58,z+.209,.14,.14,.08,sun);
          });break;
        case 'shoes':
          for(let i=0;i<3;i++){
            const Y=y+.08+i*.77;
            box(x,Y,z,2.11,.09,.83,honey);
            ball(x,Y+.2,z,1.8,.31,.72,cream);ball(x,Y+.34,z,1.76,.42,.72,palette[i+(side+1)]);
            box(x+side*.42,Y+.45,z,.64,.4,.65,palette[i+(side+1)]);
            for(let j=0;j<3;j++)box(x+side*(.04-j*.115),Y+.5-j*.028,z,.067,.1,.59,white,.17);
          }break;
        case 'toys':
          bear(x,y,z,1.16,side===1?honey:'#e39896');bear(x-.87,y,z+.32,.47,side===1?rose:'#a2bec4');break;
        case 'furniture':
          for(const s of [-1,1])box(x+s*.67,y+.16,z,.14,.34,.54,wood);
          box(x,y+.88,z-.18,1.86,1.29,.58,c);box(x,y+.52,z+.15,1.77,.49,.83,c);
          for(const s of [-1,1])ball(x+s*.89,y+.74,z+.12,.4,.88,.88,c);
          box(x+.28,y+1.04,z+.22,.7,.71,.31,cream,-.19);break;
        case 'lights':
          lamp(x-.36,y,z,1.51,c);lamp(x+.62,y,z+.14,.85,sun);break;
        case 'decor':
          box(x,y+1.4,z,2.07,1.58,.21,wood);box(x,y+1.4,z+.12,1.87,1.41,.11,side===1?'#514c90':'#f8cf78');
          ball(x+.43,y+1.72,z+.21,.47,.47,.082,side===1?cream:'#e88643');
          for(const s of [-1,1])prism(x+.41*s,y+1.09,z+.23,1.09,s===1?.62:.83,.23,s===1?sea:green);
          for(let i=-1;i<2;i++)box(x,y+.27+i*.119,z+.27,1.97,.125,.65,i===0?cream:c);
      }
    }
    // The furniture and plush toys are the same meshes seen back at home.
    // The softer clothing, accessories and food are displayed on stands.
    function sample(p){
      const {kind,form,color:c,accent:a}=p;
      if(window.TownGoods.types[kind]){
        const model=window.XiaomanDecor.model(T,p);
        const scale=['rug','art'].includes(kind)?1.65:kind==='doll'?1.08:1.32;
        model.scale.setScalar(scale);
        model.position.y=.74+(kind==='art'?.73:0);
        if(kind==='rug'){model.rotation.x=1.25;model.position.y=1.59;}
        else if(kind==='art')model.rotation.x=-.1;
        model.castShadow=model.receiveShadow=true;layer.add(model);return;
      }
      if(p.food){
        const contents=Object.keys(p.food).flatMap(id=>Array(p.food[id]).fill(id));
        drum(0,.78,0,1.83,.14,1.45,cream);
        contents.forEach((id,i)=>{
          const x=contents.length===1?0:(i%2?1:-1)*.38,z=i>=2?-.29:.15,y=.85+(i>=2?.43:0);
          if(id==='apple'){
            for(const s of [-1,1])ball(x+.15*s,y+.35,z,.6,.72,.72,'#eb5847',-.22*s);
            box(x,y+.78,z,.07,.29,.06,wood,-.22);ball(x+.15,y+.78,z,.34,.17,.16,green,.37);
          }else if(id==='rice'){
            ball(x,y+.45,z,.87,.94,.7,cream);taper(x,y+.92,z,.47,.2,.37,honey);
            ball(x,y+.48,z+.29,.48,.44,.16,rose);prism(x,y+.48,z+.39,.19,.27,.06,white);
          }else if(id==='milk'){
            box(x,y+.51,z,.64,1,.54,white);box(x,y+.47,z,.66,.46,.56,'#64bdd4');
            ball(x,y+.45,z+.28,.25,.32,.06,white);
            for(const s of [-1,1])box(x,y+1.11,z+s*.145,.66,.1,.37,'#68a1c6',0,s*.59);
            box(x,y+1.23,z,.66,.14,.09,white);
          }else if(id==='fish'){
            ball(x,y+.39,z,.78,.52,.44,'#77bbc9');prism(x+.41,y+.4,z,.3,.51,.35,sea);
            ball(x-.2,y+.43,z+.18,.09,.1,.08,ink);
          }else{
            box(x,y+.36,z,.7,.69,.61,honey);ball(x,y+.66,z,.8,.49,.71,honey);
            box(x,y+.36,z+.31,.57,.59,.02,cream);ball(x,y+.64,z+.316,.64,.36,.03,cream);
          }
        });return;
      }
      if(kind==='shoes'){
        for(const s of [-1,1]){
          const x=s*.414,z=s*.14,y=.825;
          ball(x,y,z,.77,.24,1.23,a);ball(x,y+.18,z,.74,.46,1.22,c);
          box(x,y+.34,z-.18,.65,.36,.73,c);
          if(form==='boots'){
            drum(x,y+.65,z-.23,.69,.85,.67,c);drum(x,y+1.03,z-.23,.74,.14,.73,a);
            ball(x,y+.71,z+.096,.31,.25,.09,cream);
          }else for(let j=0;j<3;j++)box(x,y+.43-j*.04,z+.18+j*.106,.44,.068,.064,a);
        }
        return;
      }
      if(kind==='bag'){
        ring(0,2.07,0,.58,.42,.36,a);
        for(const s of [-1,1])box(s*.65,1.16,0,.24,.69,.58,a);
        box(0,1.33,0,1.21,1.13,.73,c);ball(0,1.86,0,1.21,.53,.73,c);
        box(0,1.09,.37,1.08,.49,.19,a);box(0,1.2,.468,.89,.047,.035,cream);
        const fur=form==='bear'?honey:white;
        for(const s of [-1,1])ball(s*.211,1.807,.413,.166,form==='bunny'?.46:.18,.14,form==='panda'?ink:fur,-s*.24);
        ball(0,1.64,.4,.57,.448,.17,fur);
        for(const s of [-1,1])ball(s*.108,1.68,.485,form==='panda'?.11:.048,.092,.034,ink);
        ball(0,1.585,.49,.073,.05,.047,ink);return;
      }
      drum(0,.785,0,1.06,.15,.82,honey);drum(0,1.55,0,.066,1.46,.066,wood);
      if(kind==='clip'){
        box(0,1.65,.08,1.73,.23,.14,sun);
        if(form==='daisy'){
          for(let n=0;n<7;n++){
            const r=n*2*PI/7;ball(.4*sin(r),1.65+.4*cos(r),.21,.42,.67,.32,c,-r);
          }
          ball(0,1.65,.35,.54,.54,.27,a);
        }else{
          for(const s of [-1,1]){
            ball(s*.36,1.93,.24,.74,.82,.31,c,-s*.45);
            ball(s*.29,1.39,.24,.53,.59,.31,c,s*.35);
            ball(s*.45,1.99,.38,.34,.41,.18,a);
          }
          ball(0,1.68,.403,.23,.82,.25,sun);
        }
      }else if(kind==='scarf'){
        ball(0,1.69,0,1.68,1.61,.94,sea);
        for(let j=0;j<23;j++){
          const r=2*PI*j/23,size=form==='pearl'?.177:.093;
          ball(.63*sin(r),1.78+.61*cos(r),.39,size,size,size,c);
        }
        prism(0,1.14,.488,.51,.59,.34,a);
      }else if(kind==='top'){
        if(form==='hoodie')ball(0,2.15,-.12,1.12,.91,.69,a);
        box(0,1.604,0,1.01,1.17,.48,c);
        for(const s of [-1,1]){
          ball(s*.621,1.957,0,.448,form==='puff'?.57:.84,.51,c,s*.58);
          box(s*.174,2.14,.256,.385,.173,.08,a,s*.44);
        }
        box(0,1.1,0,1.04,.106,.5,a);
        for(let i=0;i<3;i++)ball(0,1.81-i*.208,.242,.09,.091,.079,a);
      }else{
        if(form==='jeans'){
          for(const s of [-1,1])box(s*.279,1.57,0,.49,1.42,.47,c,s*.072);
        }else{
          taper(0,1.442,0,1.823,1.04,.898,c);drum(0,.96,0,1.8,.111,.92,a);
          for(let i=-2;i<=2;i++)ball(i*.268,1.226,.383,.128,.129,.107,a);
        }
        box(0,form==='jeans'?2.184:1.98,0,1.067,.186,.531,a);
      }
    }
    const hits=[],fronts=[],sides=[],backs=[],rims=[],fountains=[];
    function hit(x,z,w,h,d,action,layer){
      const bounds=new T.Box3().setFromCenterAndSize(new T.Vector3(x,h/2,z),new T.Vector3(w,h,d));
      hits.push({bounds,action,layer});
    }
    function display(s,d,parent){
      layer=group(d.dx,-d.depth,d.angle,parent);
      const c=s.shop.color;
      box(0,.34,0,1.95,.68,1.44,c);box(0,.667,0,2.09,.16,1.56,honey);
      box(0,.739,0,1.96,.04,1.42,cream);
      box(0,.106,0,1.99,.088,1.49,cream);
      sign(0,.379,.724,1.856,.4,d.p.name+' '+d.p.price+'元');
      sample(d.p);flush();
      const side=Math.abs(d.angle)>1;
      hit(d.x,d.z,side?1.68:2.07,2.68,side?2.07:1.68,{display:d},layer);
    }
    function shop(s){
      const o=s.shop,c=o.color;
      const local=group(s.x,0,s.side===1?PI:0),face=layer=group(0,-sill,0,local);
      fronts.push({s,face,local});
      hit(s.x,s.side*sill,11.35,5.45,1.14,{store:o.id},face);
      box(0,.025,.36,4.76,.042,2.69,c);
      for(const side of [-1,1]){
        const X=side*4.02;
        box(X,1.72,-.54,3.21,3.44,.32,cream);
        box(X,3.16,.14,1.78,.078,.56,white);
        box(X,1.89,-.34,2.94,2.49,.05,'#ffe7c0');
        box(X,.34,.04,3.17,.61,1.22,c);
        box(X,.34,.66,2.81,.36,.05,cream);box(X,.34,.688,2.65,.27,.04,c);
        box(X,.579,.04,3.18,.129,1.31,honey);
        for(const w of [2.44,5.58]){
          box(side*w,1.87,.12,.21,3.71,1.03,cream);
          box(side*w,.27,.12,.28,.52,1.19,honey);
        }
        merch(o.id,X,.103,side);
        drum(2.54*side,3.07,.88,.038,.86,.035,wood);
        ball(2.54*side,2.59,.88,.33,.46,.33,'#ffe894');
        taper(2.54*side,2.86,.88,.45,.19,.45,wood);
      }
      box(0,3.37,.02,11.41,.36,1.37,wood);
      for(let j=-10;j<=10;j++){
        const X=j*.534,col=j%2?cream:c;
        box(X,3.67,.49,.533,.137,1.41,col,0,.32);
        ball(X,3.452,1.126,.534,.475,.19,col);
      }
      box(0,4.63,-.19,11.39,1.51,1.04,c);
      for(const y of [3.97,5.29])box(0,y,.24,11.41,.093,.35,cream);
      sign(0,4.6,.35,6.59,1.16,o.name);
      for(const side of [-1,1]){
        prism(4.22*side,4.6,.42,.55,.77,.33,sun);
        for(const j of [-1,1])ball((4.22+.46*j)*side,4.6,.41,.15,.15,.16,white);
      }
      box(0,5.49,-.2,11.42,.16,1.83,wood);
      flush(face,false);
      // Warm plank floor and a store-coloured runner lead to the product stands.
      layer=local;
      for(let i=0;i<15;i++)box(0,.006,-7.34-i*.67,11.34,.017,.654,i%2?'#ffddb3':'#f5d4ac');
      box(0,.023,-11.41,4.15,.02,8.32,c);
      box(0,.036,-11.42,3.93,.015,8.24,cream);
      for(const x of [-1.86,1.86])box(x,.047,-11.42,.052,.005,8.09,c);
      flush(local,false);
      layer=group(0,0,0,local);backs.push({layer,s});
      box(0,5,-17.02,11.38,10,.33,cream);
      box(0,4.88,-16.69,11.4,.17,.46,c);
      for(const side of [-1,1]){
        const X=side*4.4;
        drum(X,5.61,-14.83,.044,2.44,.044,honey);
        taper(X,4.53,-14.83,.94,.47,.95,c);
        ball(X,4.28,-14.83,.76,.55,.76,'#ffef9b');
        box(X,6.73,-14.86,.22,.26,4.23,honey);
      }
      box(0,1.41,-16.8,11.38,2.81,.18,c);
      box(0,2.84,-16.75,11.38,.18,.27,honey);
      box(0,3.79,-16.66,7.2,1.18,.24,c);sign(0,3.78,-16.51,6.82,.87,o.name);
      for(const side of [-1,1]){
        for(let j=0;j<3;j++)ball(side*(4+j*.47),3.77,-16.61,.21,.22,.16,j===1?sun:c);
        plant(side*4.9,0,-15.95,1.25,true);
      }
      flush(layer,false);
      for(const side of [-1,1]){
        layer=group(side*5.69,-12,-side*PI/2,local);sides.push({layer,s,side:-s.side*side});
        box(0,5,0,10.15,10,.21,cream);box(0,1,.17,10,2,.19,c);
        box(0,4.88,.18,10,.17,.42,c);
        for(const j of [-1,1]){
          const X=j*2.31;
          box(X,1.805,.227,2.88,3.55,.37,wood);
          box(X,1.83,.434,2.69,3.31,.056,cream);
          box(X,.32,.47,2.82,.63,1.18,honey);
          merch(o.id,X,.42,j);
          box(X,3.34,.49,2.94,.18,1.19,honey);
        }
        flush(layer,false);
      }
      for(const d of s.displays)display(s,d,local);
    }
    function lift(){
      box(0,3.39,-.35,3.92,6.78,1.28,sea);
      for(const s of [-1,1]){
        box(s*.68,1.7,.33,1.33,3.4,.22,'#98bbc0');
        box(s*.67,2.45,.45,.88,1.18,.06,'#53818b');
        box(s*.67,2.45,.49,.72,1.02,.04,'#98d3d9');
        box(s*1.43,1.73,.29,.13,3.48,.61,honey);
        box(s*1.85,3,.33,.14,6,.7,cream);
        ball(s*.31,5.36,.48,1.32,.95,.77,white);
        ball(s*.2,5.49,.92,.094,.147,.082,ink);
        ball(s*.42,5.31,.865,.181,.094,.076,rose);
      }
      box(0,3.51,.35,3.11,.17,.61,honey);
      box(0,.047,.86,3.21,.094,1.21,honey);
      sign(0,4.18,.34,2.94,.88,floor+'F 电梯');
      box(1.63,1.58,.41,.31,.71,.27,wood);
      for(const s of [-1,1])ball(1.63,1.58+s*.145,.56,.197,.2,.1,s===1?sun:cream);
      ball(.56,5.97,.21,1.28,1.28,.63,sun);ball(0,5.7,.54,1.19,1.22,.72,white);
      ball(0,5.36,.934,.163,.093,.11,ink);ball(0,5.38,.969,.17,.065,.085,white);
    }
    const cloth=['','#65aaa9','#d38e97','#a689bb'][floor];
    box(0,-.179,0,55,.31,55,'#ffe3c5');
    // The gallery continues beyond the cutaway shop walls at the edges.
    for(const side of [-1,1]){
      box(0,5,side*24,50,10,.32,cream);box(side*24,5,0,.32,10,50,cream);
      box(0,1.28,side*23.8,50,2.56,.32,cloth);box(side*23.8,1.28,0,.32,2.56,50,cloth);
    }
    for(let i=-11;i<=11;i++){
      for(let j=-4;j<=4;j++){
        box(i*1.6,-.026,j*1.6,1.585,.049,1.585,(i+j)%2?'#fff0d5':'#f5d7ba');
        prism(i*1.6+.8,.001,j*1.6-.8,.26,.01,.26,honey);
      }
    }
    for(const s of [-1,1]){
      for(const v of [-1,1]){
        box(0,.004,s*4.05+v*.096,30,.021,.085,v===1?cloth:honey);
        box(s*wing+v*2,.004,0,.083,.021,12.8,honey);
      }
    }
    for(const x of [0,-wing,wing]){
      drum(x,.011,0,3.76,.016,3.76,cloth);
      drum(x,.021,0,3.49,.009,3.49,cream);
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        prism(x+.81*sin(a),.031,.81*cos(a),.62,.016,1.21,i%2?honey:cloth,0,0,a);
      }
      drum(x,.035,0,.39,.012,.39,sun);
    }
    flush();
    for(const s of stores)shop(s);
    for(const side of [-1,1]){
      layer=group(0,side*sill,side===1?PI:0);
      rims.push({layer,side});
      lift();hit(0,side*sill,3.9,6.61,1.1,{lift:true},layer);
      // Clerestory, balcony and hanging planters above the atrium.
      box(0,7,-2.6,41,6,.41,'#b0e2ec');
      box(0,5.63,-.93,39,.32,3.39,cream);
      for(let i=-19;i<=19;i++){
        if(i%2===0)box(i,7.73,-2.21,.17,5,.45,white);
        if(Math.abs(i)>1)box(i,6.28,.21,.067,1,.067,sea);
        if(i%4===0&&i!==0){
          plant(i,5.8,-.63,.91,true);
          box(i,6.97,-1.82,2.17,2.4,.31,cream);
          box(i,6.97,-1.56,1.92,2.19,.19,cloth);
          for(const j of [-1,1])box(i+.45*j,7.45,-1.35,.54,.085,.063,cream,.65);
        }
      }
      box(0,8.3,-1.76,42,.16,.24,white);
      box(0,6.78,.21,39,.1,.1,honey);
      for(const j of [-1,1]){
        plant(j*1.98,0,1.04,.88,true);
        box(j*15.79,3,-.3,4.92,6,.69,cream);
        box(j*15.79,2.7,.18,4.3,4.91,.45,cloth);
      }
      flush(layer,false);
      // Daylight at both ends of the gallery. A cloud fountain marks the floor.
      layer=group(side*17.99,0,-side*PI/2);
      fountains.push({layer,side});
      box(0,5,0,14.2,10,.31,'#a1d9e6');
      for(let j=-3;j<=3;j++){
        box(j*2.21,4.72,.15,.18,9.57,.28,white);
        if(j%2)plant(j*1.92,0,1.23,1.54,true);
      }
      for(const y of [1,5.4,8.7])box(0,y,.26,14,.23,.24,cream);
      for(const v of [-1,1]){
        box(v*5.02,3.32,3.88,.61,6.68,.57,cream);
        box(v*5.02,.47,3.88,.99,.94,.94,honey);
        plant(v*4.14,0,3.66,1.41);
        box(v*5.02,6.58,3.88,1.22,.34,1.21,honey);
      }
      drum(0,.34,2.61,4.39,.68,4.39,cloth);drum(0,.68,2.61,4.64,.14,4.64,cream);
      drum(0,.76,2.61,4.18,.06,4.18,'#71d4db');
      drum(0,1.13,2.61,.43,.83,.43,honey);
      drum(0,1.58,2.61,2.21,.21,2.21,cream);
      drum(0,1.69,2.61,2.09,.04,2.09,'#71d4db');
      for(let j=0;j<10;j++){
        const a=j*PI/5;
        drum(1.07*sin(a),1.25,2.61+1.07*cos(a),.071,1.04,.071,'#77d6d5');
        ball(1.07*sin(a),.81,2.61+1.07*cos(a),.25,.14,.26,white);
      }
      drum(0,2.12,2.61,.16,1,.16,honey);
      ball(.53,3.21,2.45,1.41,1.41,.54,sun);
      ball(0,2.99,2.61,1.3,1.43,1,white);
      for(const v of [-1,1]){
        ball(v*.62,2.76,2.73,1.11,.94,.86,white);
        ball(v*.27,2.94,3.1,.09,.17,.08,ink);
        ball(v*.53,2.77,3.18,.23,.111,.057,rose);
      }
      flush();
    }
    layer=group();
    for(let i=-7;i<=7;i++){
      box(i*2.51,9.81,0,.16,.31,15.08,cream);
      if(i%2===0){
        drum(i*2.51,8.72,0,.043,2.08,.043,wood);
        taper(i*2.51,7.67,0,1.14,.69,1.14,honey);
        ball(i*2.51,7.39,0,.94,.81,.94,'#fff3a8');
      }
    }
    box(0,10,0,49,.14,49,'#c3e6f1');flush(layer,false);
    // Cut away only architecture between the lens and Xiaoman. The aisle and
    // all the products stay in world space as she crosses the threshold.
    function update(p,eye){
      for(const {s,face,local} of fronts){
        const d=p.z*s.side;
        local.visible=d>sill-1.08||eye.z*s.side<sill-1.27;
        face.visible=d<sill-1.08?eye.z*s.side<sill-1.27:eye.z*s.side>sill+1.04;
      }
      for(const {layer,s} of backs)layer.visible=eye.z*s.side<16.5;
      for(const {layer,s,side} of sides)layer.visible=(eye.x-s.x)*side<4.64;
      for(const {layer,side} of rims)layer.visible=eye.z*side<5.77&&p.z*side<sill-1.1;
      for(const {layer,side} of fountains)layer.visible=eye.x*side<13.4;
      // A pedestal immediately behind Xiaoman can hide her at low angles.
      const vx=eye.x-p.x,vz=eye.z-p.z;
      for(const {action,layer} of hits){
        const d=action.display;
        if(!d)continue;
        const f=clamp(((d.x-p.x)*vx+(d.z-p.z)*vz)/(vx*vx+vz*vz),0,1);
        layer.visible=f===0||eye.y*f>2.4||Math.hypot(p.x+vx*f-d.x,p.z+vz*f-d.z)>1.06;
      }
    }
    function pick(ray,room){
      const v=new T.Vector3();
      let result,distance=Infinity;
      for(const hit of hits){
        if(!hit.layer.visible)continue;
        if(room&&hit.action.store===room.shop.id)continue;
        if(hit.action.display&&!room?.displays.includes(hit.action.display))continue;
        if(ray.intersectBox(hit.bounds,v)){
          const d=v.distanceTo(ray.origin);
          if(d<distance){distance=d;result=hit.action;}
        }
      }
      return result;
    }
    return {update,pick};
  }
  return {open,close:()=>current?.close(),refreshMoney:()=>current?.money()};
})();
