// 云朵百货。Each trip owns its canvas and leaves the town camera in place.
window.XiaomanMall=(()=>{
  'use strict';
  const names=['','日常好物','穿搭街','梦想家'];
  const icons={mart:'🥛',value:'⏰',bakery:'🍞',bloom:'🌷',clothes:'👗',jewels:'💍',bags:'🎒',shoes:'👟',toys:'🧸',furniture:'🛋️',lights:'💡',decor:'🖼️'};
  const cloud='<svg viewBox="0 0 60 42" aria-hidden="true"><path fill="#ffcf60" d="M26 9a15 15 0 0 1 28 12H26Z"/><path fill="#eafbfe" stroke="#539aae" stroke-width="2.6" d="M14 37a11 11 0 1 1 0-22 14 14 0 0 1 27 4 9 9 0 0 1 0 18Z"/><path fill="none" stroke="#346481" stroke-width="3" stroke-linecap="round" d="M20 23v2m12-2v2m-9 3q3 4 6 0"/></svg>';
  const coords=[-14.25,-6.05,6.05,14.25],clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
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
    dlg.innerHTML=`<canvas aria-label="点地面走过去，点橱窗进店"></canvas>
      <header><strong>${cloud}云朵百货</strong><b class="ml-money" aria-live="polite" title="能花的劳动零钱"></b>
        <button data-mall="guide">全馆导览</button>${host.onWork?'<button data-mall="work">去赚钱</button>':''}
        ${host.onHome?'<button data-mall="home">布置家</button>':''}<button data-mall="exit">回小镇</button></header>
      <div class="ml-walk">
        <nav aria-label="电梯"><strong>电梯</strong>${[3,2,1].map(f=>`<button data-mall-floor="${f}">${f}F<small>${names[f]}</small></button>`).join('')}</nav>
        <div class="ml-stick" aria-label="移动小满"><i></i></div><div class="ml-prompt"><small>点橱窗进店 · 点地面走动 · 摇杆拉远快跑</small><button data-mall="enter"></button></div>
        <div class="ml-shops"></div>
      </div>
      <div class="ml-list" hidden><section><div class="ml-top"><strong>${cloud}全馆导览</strong><button data-mall="back">继续逛街</button></div>
        ${floors.map(f=>`<div class="ml-row"><button data-mall-lift="${f}">${f}F <small>${names[f]}</small></button>${shops(f).map(o=>cell(o,true)).join('')}</div>`).join('')}
      </section></div>`;
    document.body.append(dlg);
    const $=q=>dlg.querySelector(q),button=k=>$('[data-mall="'+k+'"]'),canvas=$('canvas');
    const guide=$('.ml-list'),stick=$('.ml-stick'),enter=button('enter'),keys=new Set();
    const events=new AbortController(),listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
    const pos={x:0,z:4.4,heading:0},joy={x:0,z:0};
    let stage,floor,stores,visit,pointer,near,frame,last,paused,elapsed=0,picture=false,closed=false;
    function money(){$('.ml-money').textContent=host.coins()+' 元';}
    function stop(){
      pointer=null;visit=null;keys.clear();
      joy.x=joy.z=0;stick.firstChild.style.transform='';
    }
    function nearest(){
      const i=coords.reduce((best,x,j)=>Math.abs(x-pos.x)<Math.abs(coords[best]-pos.x)?j:best,0);
      const next=Math.abs(coords[i]-pos.x)<4.05?stores[i]:null;
      if(next===near)return;
      near=next;
      enter.textContent=near?'进 '+near.name:'电梯 · 选楼层';
      for(const b of dlg.querySelectorAll('[data-mall-store]'))b.setAttribute('aria-current',b.dataset.mallStore===near?.id);
    }
    function change(f){
      stop();floor=f;stores=shops(f);dlg.dataset.floor=f;near=undefined;
      $('.ml-shops').innerHTML=stores.map(o=>cell(o,false)).join('');
      for(const b of dlg.querySelectorAll('[data-mall-floor]'))b.setAttribute('aria-pressed',+b.dataset.mallFloor===floor);
      pos.x=0;pos.z=4.4;pos.heading=0;nearest();stage?.build(stores,floor);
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
    function shop(id){
      const target=host.shops.find(o=>o.id===id);
      if(!target)return;
      if(+target.floor!==floor)change(+target.floor);
      pos.x=coords[stores.indexOf(target)];pos.z=1.45;pos.heading=Math.PI;nearest();
      if(!picture)directory(false);
      panel(()=>host.onShop(id));
    }
    function approach(i){visit={x:coords[i],z:1.45,id:stores[i].id};}
    listen(dlg,'cancel',e=>{e.preventDefault();if(!guide.hidden&&!picture)directory(false);else leave();});
    listen(dlg,'close',leave);
    listen(dlg,'click',e=>{
      const b=e.target.closest('button');
      if(!b){if(e.target===guide&&!picture)directory(false);return;}
      const d=b.dataset;
      if(d.mallFloor)return change(+d.mallFloor);
      if(d.mallLift){change(+d.mallLift);directory(false);return;}
      if(d.mallStore)return approach(stores.findIndex(o=>o.id===d.mallStore));
      if(d.mallShop)return shop(d.mallShop);
      switch(d.mall){
        case 'exit':leave();break;
        case 'home':panel(host.onHome);break;
        case 'work':panel(host.onWork);break;
        case 'guide':directory(true);break;
        case 'back':directory(false);break;
        case 'enter':near?shop(near.id):directory(true);break;
      }
    });
    listen(dlg,'keydown',e=>{
      if(paused||!guide.hidden)return;
      if(/^(Key[WASD]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code)){
        e.preventDefault();keys.add(e.code);visit=null;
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
      visit=null;pointer=e.pointerId;stick.setPointerCapture(pointer);steer(e);
    });
    listen(stick,'pointermove',steer);
    listen(stick,'lostpointercapture',e=>{if(e.pointerId===pointer)stop();});
    listen(canvas,'click',e=>{
      if(!stage||paused)return;
      const {x,z,wall}=stage.pick(e);
      if(wall){
        const i=coords.findIndex(center=>Math.abs(center-x)<4.1);
        if(i!==-1)return approach(i);
        if(Math.abs(x)<2)return directory(true);
      }
      visit={x:clamp(x,-17.6,17.6),z:clamp(z,1.45,7.1)};
    });
    function move(dt){
      const down=(...codes)=>+codes.some(k=>keys.has(k));
      let dx=joy.x+down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
      let dz=joy.z+down('ArrowDown','KeyS')-down('ArrowUp','KeyW');
      if(visit){dx=visit.x-pos.x;dz=visit.z-pos.z;}
      const run=!!visit||Math.hypot(joy.x,joy.z)>.8||!!down('ShiftLeft','ShiftRight');
      const len=Math.hypot(dx,dz),speed=run?3.6:1.75;
      const step=len>.06?Math.min(len,dt*speed)/len:0;
      const x=clamp(pos.x+dx*step,-17.6,17.6),z=clamp(pos.z+dz*step,1.45,7.1);
      const moved=Math.hypot(x-pos.x,z-pos.z);
      if(moved>0){
        const a=Math.atan2(x-pos.x,z-pos.z)-pos.heading;
        pos.heading+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-16*dt));
      }
      pos.x=x;pos.z=z;nearest();
      const here=x.toFixed(2)+','+z.toFixed(2);
      if(dlg.dataset.position!==here)dlg.dataset.position=here;
      elapsed+=dt;stage.draw(pos,dt,elapsed,moved,run);
      if(visit&&len<.08){
        const id=visit.id;visit=null;
        if(id)shop(id);
      }
    }
    function tick(now){
      if(closed)return;
      frame=requestAnimationFrame(tick);
      const dt=Math.min(.08,(now-last)*.001||0);last=now;
      if(paused){
        if(document.querySelector('dialog[open]:not(#mall)'))return;
        money();stage?.refresh();paused=false;pos.heading=0;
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
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
    const sunny=new T.DirectionalLight('#fff1de',1.86),rim=new T.DirectionalLight('#ffe6c5',.69);
    sunny.position.set(-11,20,13);rim.position.set(3,5,-4);
    // Only architecture casts a shadow. Reuse the map until the lift moves.
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;sunny.castShadow=true;
    Object.assign(sunny.shadow.camera,{left:-18,right:23,top:18,bottom:-17,near:.5,far:55});
    sunny.shadow.camera.updateProjectionMatrix();
    sunny.shadow.mapSize.set(2048,2048);sunny.shadow.normalBias=.024;sunny.shadow.bias=-.00015;
    scene.background=new T.Color('#bde4ed');scene.add(sunny,rim,new T.HemisphereLight('#fffafa','#ffe6d6',1.57));
    const hero=new T.Group(),building=new T.Group();
    scene.add(hero,building);
    let model;
    try{model=await C.load();}catch(error){renderer.dispose();renderer.forceContextLoss();throw error;}
    const player=C.player(model),face=window.schoolExpression(model.scene),gait=window.makeGait(T,model);
    hero.add(model.scene);
    let spine,skin,width,height,center,weight=0;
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
        const x=side*(3.5+clamp(phase>10?20-phase:phase,0,9)*1.37);
        const z=5.4+.55*side+.64*Math.cos(phase*.62);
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
      clear();center=null;level=floor;makeHall(T,building,stores,floor);
      renderer.shadowMap.needsUpdate=true;
    }
    function draw(p,dt,t,moved,run){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      if(w!==width||h!==height){
        width=w;height=h;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7,1920/Math.max(w,h)));
        renderer.setSize(w,h,false);
        const span=Math.max(11.4,Math.min(16,8.1*h/w));
        camera.top=span/2;camera.bottom=-span/2;camera.right=span*w/h/2;camera.left=-camera.right;
        camera.updateProjectionMatrix();
      }
      const x=clamp(p.x,-Math.max(0,18.9-camera.right),Math.max(0,18.9-camera.right));
      center=center==null||Math.abs(center-x)>5?x:center+(x-center)*(1-Math.exp(-8*dt));
      const z=2.35+.37*(p.z-4.4);
      camera.position.set(center,14.6,z+27);camera.lookAt(center,1.85,z);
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
    function pick(e){
      const r=canvas.getBoundingClientRect(),caster=new T.Raycaster(),v=new T.Vector3();
      caster.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
      caster.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v);
      return {x:v.x,z:v.z,wall:v.z<.86};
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
    function flush(){
      for(const {geometry,parts} of batches){
        if(!parts.length){geometry.dispose();continue;}
        const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.78}),parts.length);
        parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
        mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh);
      }
    }
    function sign(x,y,z,w,h,label){
      const art=document.createElement('canvas');art.width=Math.round(182*w);art.height=Math.round(182*h);
      const ctx=art.getContext('2d'),W=art.width,H=art.height;
      ctx.shadowColor='#6e302e66';ctx.shadowOffsetY=5;ctx.shadowBlur=3;
      ctx.fillStyle=white;ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.font='900 '+Math.floor(Math.min(H*.76,W/(label.length+1)))+'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(label,W/2,H*.54);
      const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;
      const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
      face.position.set(x,y,z);root.add(face);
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
    function shop(o,x){
      const c=o.color;
      box(x,2.81,-1.23,8.19,5.62,1.15,c);
      box(x,1.56,-.49,2.14,3.11,.4,'#536675');
      box(x,1.55,-.25,.059,3.1,.05,honey);
      box(x,2.45,-.23,1.83,.068,.05,cream);
      box(x,.049,.58,2.15,.094,1.48,c);box(x,.102,.75,1.92,.012,.09,cream);
      for(const s of [-1,1]){
        box(x+s*.17,1.39,-.16,.07,.62,.11,sun);
        box(x+s*.54,.3,-.267,.96,.39,.076,c);
        box(x+s*.55,2.12,-.26,.37,.056,.024,'#97b5be',.72);
        box(x+s*.55,1.98,-.26,.58,.038,.024,'#97b5be',.72);
        const X=x+s*2.47;
        box(X,1.72,-.54,2.71,3.38,.34,cream);
        box(X,3.16,.14,1.78,.078,.56,white);
        box(X,1.89,-.34,2.43,2.49,.05,'#ffe7c0');
        box(X,.34,.04,2.68,.61,1.22,c);
        box(X,.34,.66,2.34,.36,.05,cream);box(X,.34,.688,2.23,.27,.04,c);
        box(X,.579,.04,2.78,.129,1.31,honey);
        for(const w of [1.08,3.91]){
          box(x+s*w,1.87,.12,.19,3.71,1.03,cream);
          box(x+s*w,.27,.12,.28,.52,1.19,honey);
        }
        merch(o.id,X,.103,s);
      }
      box(x,3.37,.02,8.07,.36,1.37,wood);
      for(let j=-7;j<=7;j++){
        const X=x+j*.527,col=j%2?cream:c;
        box(X,3.67,.49,.526,.137,1.41,col,0,.32);
        ball(X,3.452,1.126,.526,.475,.19,col);
      }
      box(x,4.63,-.19,8.13,1.51,1.04,c);
      for(const y of [3.97,5.29])box(x,y,.24,8.1,.093,.35,cream);
      sign(x,4.6,.35,5.36,1.16,o.name);
      for(const s of [-1,1]){
        prism(x+3.07*s,4.6,.42,.55,.77,.33,sun);
        for(const j of [-1,1])ball(x+(3.07+.46*j)*s,4.6,.41,.15,.15,.16,white);
      }
      box(x,5.49,-.2,8.14,.16,1.83,wood);
      plant(x-3.94,0,.93,.85);
      // Little hanging shop lanterns at the sill.
      for(const s of [-1,1]){
        drum(x+3.8*s,3.07,.88,.038,.86,.035,wood);
        ball(x+3.8*s,2.59,.88,.33,.46,.33,'#ffe894');
        taper(x+3.8*s,2.86,.88,.45,.19,.45,wood);
      }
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
    box(0,-.169,2,68,.31,31,'#ffe8c9');
    for(let i=-12;i<=12;i++){
      for(let j=0;j<7;j++){
        box(i*1.67,-.026,j*1.67,1.648,.049,1.648,(i+j)%2?'#fff0d5':'#f5d7ba');
        prism(i*1.67+.835,.001,j*1.67-.835,.26,.01,.26,honey);
      }
    }
    for(const s of [-1,1]){
      box(0,.004,4.08+s*2.17,38,.021,.103,cloth);
      box(0,.005,4.08+s*2.31,38,.018,.044,honey);
      box(s*24,4,-.42,11.4,8,1,cloth);
      box(s*18.64,3.35,4,.45,6.7,9,cream);plant(s*17.66,0,1.15,1.28,true);
    }
    for(const x of [0,...coords]){
      drum(x,.011,4.08,3.54,.016,3.54,cloth);
      drum(x,.021,4.08,3.27,.009,3.27,cream);
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        prism(x+.81*sin(a),.031,4.08+.81*cos(a),.62,.016,1.21,i%2?honey:cloth,0,0,a);
      }
      drum(x,.035,4.08,.39,.012,.39,sun);
    }
    // The clerestory, balcony of the next level and the railing at the atrium edge.
    box(0,7,-2.6,48,6,.41,'#b0e2ec');
    box(0,5.63,-.93,39,.32,3.39,cream);
    for(let i=-19;i<=19;i++){
      if(i%2===0)box(i,7.73,-2.21,.17,5,.45,white);
      if(Math.abs(i)>1)box(i,6.28,.21,.067,1,.067,sea);
      box(i,.596,9.08,.071,1.17,.071,sea);
      if(i%4===0&&i!==0){
        plant(i,5.8,-.63,.91,true);
        box(i,6.97,-1.82,2.17,2.4,.31,cream);
        box(i,6.97,-1.56,1.92,2.19,.19,cloth);
        for(const s of [-1,1])box(i+.45*s,7.45,-1.35,.54,.085,.063,cream,.65);
      }
    }
    box(0,8.3,-1.76,49,.16,.24,white);
    for(const h of [.2,1.15])box(0,h,9.08,39,.11,.12,honey);
    box(0,6.78,.21,39,.1,.1,honey);
    for(const x of [-16,-9,9,16]){
      plant(x,0,8.6,1.04,true);plant(x+.95,0,8.6,.87);
    }
    stores.forEach((o,i)=>shop(o,coords[i]));lift();flush();
  }
  return {open,close:()=>current?.close(),refreshMoney:()=>current?.money()};
})();
