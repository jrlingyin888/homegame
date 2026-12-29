(function(){
  'use strict';
  const $=id=>document.getElementById(id),T=THREE;
  const homes={
    mint:{
      name:'薄荷花廊',door:'走进玻璃花房',short:'玻璃花房',
      stories:[
        ['花廊旁的厨房','从花园进门，左边洗菜备餐，右边围坐吃饭。午后可以到花窗边画画。'],
        ['带晾衣廊的卧室','左边是卧室和手作书房，右边洗澡、洗衣，洗好的衣服可以拿到花廊晒。'],
        ['屋顶小菜园','从右侧楼梯上来，穿过香草畦和育苗桌，左边的拱门通往玻璃花房。'],
        ['玻璃花房','小满站到水壶旁，给两边的花苗浇水。看看花朵会开出几种颜色。']
      ]},
    peach:{
      name:'杏桃钟楼',door:'登上钟楼',short:'钟楼内室',
      stories:[
        ['烤炉与圆塔茶座','旋梯在家中央。后面是面包工坊，向前穿过拱门，就能在圆塔里喝下午茶。'],
        ['钢琴旁的秘密书窝','沿旋梯去书墙挑本书，抱到圆塔的软垫上读。卧室和钢琴在另一侧。'],
        ['钟表师的小阁楼','后面修钟，右边画图。走进左前方的圆塔，就能看到大钟的机芯。'],
        ['钟楼内室','转一圈手轮，分针走一圈。看看时针从哪个数字走到了哪里。']
      ]},
    sky:{
      name:'星月阁楼',door:'进入天文台',short:'天文台',
      stories:[
        ['挑空的行星中厅','餐厨和客厅分在两翼，中间是行星仪。穿过拱门，能找到圆形科学角。'],
        ['架在中厅上的连廊','从卧室沿着连廊去火箭实验室，往下看能看到一楼的行星仪。'],
        ['屋脊上的观星台','左边查星图，右前方是露台。右后方的圆顶下，藏着真正的望远镜。'],
        ['圆顶天文台','转动望远镜，在月亮、北斗七星和土星之间切换。金色圆圈标出正在看的目标。']
      ]}
  };
  const levels=['','一楼','二楼','三楼'],objects=['月亮','北斗七星','土星'];
  const stage=$('stage'),canvas=$('scene'),scene=new T.Scene();
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,canvas});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const camera=new T.OrthographicCamera(-10,10,10,-10,.1,100);
  const sun=new T.DirectionalLight(0xffebcc,2.2);
  sun.position.set(-6,13,8);sun.castShadow=true;
  const mobile=matchMedia('(pointer:coarse)').matches;
  sun.shadow.mapSize.setScalar(mobile?1024:2048);
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:43});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.019;sun.shadow.bias=-.0002;
  scene.add(new T.HemisphereLight(0xfff9ec,0xf4e3d7,1.81),sun);
  const floorShadow=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.139}));
  floorShadow.position.y=-.538;floorShadow.rotation.x=-Math.PI/2;floorShadow.receiveShadow=true;
  scene.add(floorShadow);
  const girl=new T.Group();scene.add(girl);
  const target=new T.Mesh(new T.RingGeometry(.189,.232,42),new T.MeshBasicMaterial({color:0xffffc8,transparent:true}));
  target.rotation.x=-Math.PI/2;target.visible=false;scene.add(target);
  let rig,model,house,style,level,path=[],done,animation,animStart=0,dist=0,walkWeight=0;
  let pouring=false,crossing=null;
  let yaw=.293,pitch=.866,zoom=1,panX=0,panZ=0,W,H,time=0,last=0,showNames=true;
  const cache=new Map(),pinList=[],pointers=new Map();
  let messageUntil=0;
  const states={mint:0,peach:0,sky:0};
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function tell(text,seconds=2){
    $('message').textContent=text;
    messageUntil=time+seconds;
  }
  // Test the footprint of the child, allowing seamless transitions between
  // adjoining floor slabs. Build a graph only once per furnished plan.
  function navigation(data){
    const n=97,step=.15,total=n*n;
    const pt=i=>[((i%n)-48)*step,(Math.floor(i/n)-48)*step];
    const within=(a,x,z,r)=>a.r?Math.hypot(x-a.x,z-a.z)<a.r+r:
      Math.abs(x-a.x)<=a.w*.5+r+.0001&&Math.abs(z-a.z)<=a.d*.5+r+.0001;
    const floor=(x,z)=>data.zones.some(a=>within(a,x,z,.001));
    const open=(x,z)=>floor(x,z)&&floor(x-.195,z)&&floor(x+.195,z)&&floor(x,z-.195)&&floor(x,z+.195)
      &&!data.blocks.some(a=>within(a,x,z,.218));
    const grid=new Uint8Array(total);
    for(let i=0;i<total;i++)grid[i]=open(...pt(i))?1:0;
    function nearest(x,z,mask=grid){
      let min=Infinity,idx=-1;
      for(let i=0;i<total;i++)if(mask[i]){
        const [u,v]=pt(i),d=(u-x)**2+(v-z)**2;
        if(d<min){idx=i;min=d;}
      }
      return idx;
    }
    // A diagonal step needs both adjacent cells free.
    function search(start){
      const prev=new Int32Array(total),queue=[start];
      prev[start]=-1;
      for(let j=0;j<queue.length;j++){
        const cur=queue[j];
        for(const a of [0,n,-n])for(const b of [0,1,-1]){
          const next=cur+a+b;
          if(grid[next]&&!prev[next]&&grid[cur+a]&&grid[cur+b]){
            prev[next]=cur;queue.push(next);
          }
        }
      }
      return prev;
    }
    const spawn=nearest(...data.spawn),region=search(spawn);
    const locate=(x,z)=>pt(nearest(x,z,region));
    function route(x0,z0,x,z){
      const start=nearest(x0,z0,region),end=nearest(x,z,region),from=search(start);
      const raw=[];
      for(let v=end;v!==start;v=from[v])raw.push(pt(v));
      raw.reverse();
      // Drop intermediate steps only when the straight path clears furniture.
      const waypoints=[];
      let a=x0,b=z0;
      while(raw.length){
        let i=raw.length;
        while(--i>0){
          const [u,v]=raw[i],count=Math.ceil(Math.hypot(u-a,v-b)/.067);
          let clear=true;
          for(let j=1;j<count;j++)if(!open(a+(u-a)*j/count,b+(v-b)*j/count)){clear=false;break;}
          if(clear)break;
        }
        [a,b]=raw[i];waypoints.push([a,b]);raw.splice(0,i+1);
      }
      return waypoints;
    }
    return {locate,route,floor};
  }
  function walk(x,z,arrive){
    if(crossing)return;
    const p=girl.position;
    path=house.nav.route(p.x,p.z,x,z);
    animation=null;done=arrive;pouring=false;
    if(path.length){
      const [u,v]=path.at(-1);target.position.set(u,.088,v);target.visible=true;
      canvas.dataset.walking='true';
    }else finish();
  }
  function finish(){
    target.visible=false;canvas.dataset.walking='false';
    const cb=done;done=null;cb?.();
  }
  function move(dt){
    if(crossing){
      const {points,to}=crossing;
      crossing.t=Math.min(1,crossing.t+dt/(.165*(points.length-1)));
      const [x,y,z]=VillaStairs.sample(points,crossing.t);
      const dx=x-girl.position.x,dz=z-girl.position.z,angle=Math.atan2(dx,dz)-girl.rotation.y;
      girl.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*18);
      girl.position.set(x,y+.064,z);
      dist+=Math.hypot(dx,dz);
      rig?.sample('Walk',dist/1.25%1,time/3.6%1,1);
      if(crossing.t===1)open(style,to,level);
      return;
    }
    let left=dt*3.25;
    while(path.length&&left>0){
      const [x,z]=path[0],p=girl.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      const angle=Math.atan2(dx,dz)-girl.rotation.y;
      girl.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*17);
      const s=Math.min(left,d);
      if(d>.00001){p.x+=dx/d*s;p.z+=dz/d*s;}
      dist+=s;left-=s;
      if(d<=s+.00001){path.shift();if(!path.length){finish();break;}}
    }
    walkWeight=clamp(walkWeight+dt*(path.length?9:-8),0,1);
    if(!rig)return;
    if(pouring){
      const phase=time-animStart;
      const turn=clamp((phase-1.8)*1.6,0,1);
      girl.rotation.y=Math.PI/2+.495+2.15*turn;
      if(phase<4.3){rig.sample('Water',clamp(phase/4.3,0,1),time/3.6%1,Math.min(1,phase*4,(4.3-phase)*4));return;}
      pouring=false;animation=null;
    }
    const idle=time/3.6%1;
    if(animation){
      const t=(time-animStart)/(rig.duration(animation)||1.5);
      if(t>=1)animation=null;
      else{rig.sample(animation,t,idle,Math.min(1,t*6,(1-t)*6));return;}
    }
    rig.sample(walkWeight?'Walk':'Idle',walkWeight?dist/1.52%1:idle,idle,walkWeight||1);
  }
  function actionText(){
    if(level<4)return homes[style].door+'  ›';
    if(style==='mint')return states.mint?'再浇一次':'给花浇水';
    if(style==='peach')return '转动手轮，加一小时';
    return '看'+objects[(states.sky+1)%3];
  }
  function updateInside(){
    $('enter').textContent=actionText();
    if(level!==4)return;
    const status=style==='peach'?((9+states.peach)%12+1)+':10':style==='sky'?objects[states.sky%3]:'';
    $('title').textContent=homes[style].stories[3][0]+(status?'  ·  '+status:'');
  }
  function interact(){
    const [x,z,u,v]=house.feature;
    walk(x,z,()=>{
      girl.rotation.y=Math.atan2(u-girl.position.x,v-girl.position.z);
      animation=style==='mint'?'Water':style==='peach'?'Stir':'Curious';animStart=time;
      pouring=style==='mint';house.act(time);states[style]++;updateInside();
      if(style==='mint')tell('花苗喝到水，开花啦！',2.1);
    });
  }
  function fit(){
    const [w,d]=house.size,inside=level===4;
    const hx=Math.abs(Math.cos(yaw)),hz=Math.abs(Math.sin(yaw)),p=Math.sin(pitch),q=Math.cos(pitch);
    const elevation=inside?(style==='sky'?5.4:4.22):2.91;
    const span=(w*hx+d*hz)*1.028,depth=(w*hz+d*hx)*p+(elevation+.68)*q;
    const margin=innerWidth>740&&innerWidth/innerHeight>0.8?Math.min(194,W*.22):14;
    const half=.53*Math.max(span*H/(W-margin),depth)/zoom;
    camera.left=-half*W/H;camera.right=-camera.left;camera.top=half;camera.bottom=-half;
    const focus=new T.Vector3(house.center[0]+panX,(elevation-.57)*.5,house.center[1]+panZ);
    camera.position.set(Math.sin(yaw)*q,p,Math.cos(yaw)*q).multiplyScalar(30).add(focus);
    camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    $('plan').setAttribute('aria-pressed',pitch>1.49);
    VillaStairs.cutaway(house.sides,yaw);
    positionPins();
  }
  function resize(){
    W=stage.clientWidth;H=stage.clientHeight;
    if(!H||!W)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    renderer.setSize(W,H,false);fit();
  }
  function reset(top=false){
    yaw=top?0:level===4?.122:.281;pitch=top?1.569:level===4?.617:.884;
    zoom=1;panX=panZ=0;fit();
  }
  function scale(factor,focus){
    const old=zoom;zoom=clamp(old*factor,.71,2.45);
    if(zoom<=1){panX=panZ=0;}
    else if(focus){
      panX=clamp(panX+(focus.x-panX-house.center[0])*(1-old/zoom),-4.6,4.6);
      panZ=clamp(panZ+(focus.z-panZ-house.center[1])*(1-old/zoom),-3.7,3.7);
    }
    fit();
  }
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
  function ground(clientX,clientY){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((clientX-r.left)/W*2-1,1-(clientY-r.top)/H*2),camera);
    return ray.ray.intersectPlane(floor,new T.Vector3());
  }
  function positionPins(){
    const v=new T.Vector3();
    const placed=[];
    // Reserve separate tap areas where both gates project onto one landing.
    for(const {el,x,y,z} of [...pinList].reverse()){
      v.set(x,y,z).project(camera);
      let a=(v.x+1)*W/2,b=(1-v.y)*H/2;
      const r=el.offsetWidth/2;
      a=clamp(a,r+6,W-r-6);
      for(let i=0;i<5&&placed.some(p=>Math.abs(a-p.x)<p.r+r+4&&Math.abs(b-p.y)<35);i++)b+=b<67?75:-36;
      placed.push({x:a,y:b,r});
      el.anchorX=a;el.anchorY=b;
      el.style.transform='translate('+Math.round(a)+'px,'+Math.round(b-4)+'px) translate(-50%,-100%)';
    }
  }
  const projectedHead=new T.Vector3();
  function clearFace(){
    // Keep labels legible without covering the child's face on the narrow screen.
    if(!pinList.length)return;
    projectedHead.copy(girl.position);projectedHead.y+=1.18;projectedHead.project(camera);
    const x=(projectedHead.x+1)*W/2,y=(1-projectedHead.y)*H/2;
    const r=H/(camera.top-camera.bottom)*.31;
    for(const {el} of pinList){
      const close=Math.abs(el.anchorX-x)<el.labelWidth+r&&Math.abs(el.anchorY-18-y)<15+r;
      el.classList.toggle('near',close);
    }
  }
  function pin(kind,text,x,y,z,fn){
    const el=document.createElement('button');el.className=kind;
    el.textContent=text;el.onclick=fn;
    $('markers').append(el);el.labelWidth=el.offsetWidth/2;pinList.push({el,x,y,z});
  }
  function enterPortal(p){
    walk(...p.approach,()=>{
      if(!p.flight||matchMedia('(prefers-reduced-motion: reduce)').matches)return open(style,p.go,level);
      const up=p.go>level,h=Math.min(level,p.go)===1?2.9:2.84;
      const dest=up?house.stairs.top:house.stairs.bottom;
      const points=[[girl.position.x,up?0:h,girl.position.z],
        ...p.flight.map(([x,y,z])=>[x,y*h,z]),[dest[0],up?h:0,dest[1]]];
      if(!up){
        scene.remove(house.root);
        const lower=style+p.go;
        if(!cache.has(lower)){
          const data=window.buildVilla(style,p.go);data.nav=navigation(data);cache.set(lower,data);
        }
        house=cache.get(lower);scene.add(house.root);VillaStairs.cutaway(house.sides,yaw);
      }
      crossing={points,to:p.go,t:0};canvas.dataset.walking='true';
      $('markers').hidden=true;
    });
  }
  function markers(){
    pinList.length=0;$('markers').replaceChildren();
    if(!showNames)return;
    for(const p of house.rooms)pin('room',p.label,p.x,p.y,p.z,()=>walk(p.x,p.z));
    for(const p of house.entries){
      const name=p.go===4?homes[style].short+'  ›':p.go>level?'↑ '+levels[p.go]:'↓ '+levels[p.go];
      pin('entry',name,p.x,p.y,p.z,()=>enterPortal(p));
    }
    positionPins();
  }
  function open(key,n,via){
    const prior=style;crossing=null;$('markers').hidden=false;
    style=key;level=n;
    const id=key+'-'+n;
    if(house)scene.remove(house.root);
    if(!cache.has(id)){
      const item=window.buildVilla(key,n);item.nav=navigation(item);cache.set(id,item);
    }
    house=cache.get(id);scene.add(house.root);
    let start=house.spawn;
    if(via&&prior===style&&n!==4)start=house.entries.find(p=>p.go===via)?.approach||start;
    const [x,z]=house.nav.locate(...start);girl.position.set(x,.075,z);girl.rotation.y=n===4?Math.PI:.214;
    path=[];animation=null;pouring=false;done=null;walkWeight=0;finish();tell('');
    canvas.dataset.home=style;canvas.dataset.level=n;
    document.body.dataset.home=style;
    document.querySelectorAll('#homes button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.home===style));
    document.querySelectorAll('#floors button').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.floor)===Math.min(3,n)));
    const [title,caption]=homes[key].stories[n-1];
    $('title').textContent=levels[n]+' · '+title;
    $('caption').textContent=caption;$('back').hidden=n!==4;
    updateInside();markers();if(via&&via<4&&n<4)fit();else reset();
    if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
  }
  function readHash(){
    const m=location.hash.match(/^#(mint|peach|sky)-([1234])$/);
    open(m?m[1]:'mint',m?Number(m[2]):1);
  }
  function tap(x,y){
    if(crossing)return;
    const pos=ground(x,y);if(!pos)return;
    // Direct hits on the actual clock, flowers, or telescope work with labels off.
    const first=ray.intersectObject(house.root,true).find(h=>h.object.visible&&h.object.parent.visible);
    const hit=first?.point;
    const direction=first?.object.parent.userData.flight;
    if(direction)return enterPortal(house.entries.find(p=>p.go===level+direction));
    if(level===4){
      if(hit&&((style==='peach'&&Math.abs(hit.x)<1.85&&hit.z<1.102&&hit.y>.306)||
        (style==='sky'&&Math.hypot(hit.x,hit.z)<1.522&&hit.y>.29)||
        (style==='mint'&&hit.y>.325&&hit.z>-1.12&&hit.z<2.026)))return interact();
    }
    let nearest=Infinity,choice;
    for(const p of house.entries){
      const distance=v=>Math.hypot(v.x-p.x,v.z-p.z);
      let d=distance(pos);
      if(hit)d=Math.min(d,distance(hit));
      // A tap through the empty middle of the arch otherwise reaches the
      // floor several steps behind it. Use the doorway itself as a hit area.
      if(p.go===4){
        const opening=new T.Box3(new T.Vector3(p.x-.94,0,p.z-.16),new T.Vector3(p.x+.94,2.28,p.z+.16));
        if(ray.ray.intersectsBox(opening))d=0;
      }
      if(p.go===4&&hit){
        if(style==='sky'&&Math.hypot(hit.x-4.01,hit.z+2.833)<2.15)d=0;
        if(style==='peach'&&Math.hypot(hit.x+3.448,hit.z-3.56)<2.23)d=0;
        if(style==='mint'&&hit.x<-.69&&hit.z<-.35)d=0;
      }
      if(d<nearest&&d<(p.go===4?1.13:.93)){nearest=d;choice=p;}
    }
    if(choice)return enterPortal(choice);
    if(house.nav.floor(pos.x,pos.z))walk(pos.x,pos.z);
  }
  let drag=false,previousDistance=0;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    drag=pointers.size>1;previousDistance=0;
  };
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!drag&&Math.hypot(dx,dy)<5)return;
    drag=true;p.x=e.clientX;p.y=e.clientY;
    if(pointers.size===2){
      const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
      if(previousDistance>1)scale(d/previousDistance,ground((a.x+b.x)/2,(a.y+b.y)/2));
      previousDistance=d;
    }else if(e.shiftKey||e.buttons===2){
      const before=ground(p.x-dx,p.y-dy),after=ground(p.x,p.y);
      if(before&&after){panX=clamp(panX+before.x-after.x,-5,5);panZ=clamp(panZ+before.z-after.z,-4,4);fit();}
    }else{yaw-=dx*.009;pitch=clamp(pitch+dy*.008,.32,1.569);fit();}
  };
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(!drag)tap(e.clientX,e.clientY);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.00133),ground(e.clientX,e.clientY));},{passive:false});
  $('outside').onclick=()=>{
    $('facade').src=document.querySelector('#homes button[aria-pressed=true] img').src;
    $('exteriorTitle').textContent=homes[style].name+' · 花园正面';
    document.querySelector('dialog').showModal();
  };
  document.querySelectorAll('#homes button').forEach(el=>el.onclick=()=>open(el.dataset.home,level));
  document.querySelectorAll('#floors button').forEach(el=>el.onclick=()=>open(style,Number(el.dataset.floor)));
  $('names').onclick=()=>{$('names').setAttribute('aria-pressed',showNames=!showNames);markers();};
  $('plan').onclick=()=>reset(pitch<1.49);
  $('reset').onclick=()=>reset();$('plus').onclick=()=>scale(1.2);$('minus').onclick=()=>scale(1/1.2);
  $('back').onclick=()=>open(style,3,4);
  $('enter').onclick=()=>level===4?interact():level===3?enterPortal(house.entries.find(p=>p.go===4)):open(style,4);
  const floorCut=[new T.Plane(new T.Vector3(0,1,0),.82)];
  function draw(now){
    const dt=Math.min(.068,(now-last)/1000);last=now;time+=dt;
    if(time>messageUntil&&$('message').textContent)tell('');
    move(dt);for(const frame of house.frames)frame(time,dt);
    renderer.clippingPlanes=house.stairs&&level>1?floorCut:[];
    clearFace();renderer.render(scene,camera);
    requestAnimationFrame(draw);
  }
  W=stage.clientWidth;H=stage.clientHeight;
  readHash();new ResizeObserver(resize).observe(stage);
  window.addEventListener('hashchange',readHash);
  resize();requestAnimationFrame(draw);
  window.XiaomanCharacter.load().then(m=>{
    model=m;rig=window.XiaomanCharacter.player(model);
    model.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
    girl.add(model.scene);canvas.dataset.character='ready';
  }).catch(error=>{console.error(error);tell('小满加载失败，请重新打开预览。',10);});
})();
