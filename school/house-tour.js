// The inspection camera renders the game's meshes without moving Xiaoman,
// changing the stored house or applying any furniture edits.
(() => {
  'use strict';
  const levels=[{title:'外观',size:[12.7,15,11],z:-4.06,y:4.84,rooms:[]},
    {title:'一楼'},{title:'二楼'},{title:'三楼'}];
  const styles=window.HomeLayout.styles;
  const features={mint:'双山墙和花廊',peach:'红瓦和钟楼',sky:'圆顶和星窗'};
  const button=(key,label,attr='')=>'<button type="button" data-tour="'+key+'" '+attr+'>'+label+'</button>';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const roomsX=-6.29;
  window.makeHouseTour=function({T,canvas,renderer,resize,floorY,villa,homes,floors,walls,restore}){
    const dialog=document.createElement('dialog');
    dialog.id='house-tour';dialog.setAttribute('aria-label','逐层参观小满的家');
    dialog.innerHTML=`<header><strong>小满的家</strong>
      <nav aria-label="选择外观">${Object.entries(styles).map(([id,name],i)=>
        button(id,'<b>'+String.fromCharCode(65+i)+'</b>'+name)).join('')}</nav>
      ${button('close','返回游戏')}</header>
      <div class="tour-stage">
        <div class="tour-pins"></div>
        <nav class="tour-levels" aria-label="选择楼层">${levels.map((f,i)=>button('level'+i,f.title)).join('')}</nav>
        <nav class="tour-tools" aria-label="调整视角">${button('look','俯视')}${button('pins','标注')}
          ${button('minus','−','aria-label="缩小"')}${button('plus','＋','aria-label="放大"')}${button('reset','复位')}</nav>
        <span class="tour-tip">拖动旋转 · 滚轮或双指缩放 · 点房间看近景</span>
      </div>
      <footer><div aria-live="polite"><strong class="tour-title"></strong><p></p></div>
      ${button('enter','进入一楼','class="tour-enter"')}</footer>`;
    document.body.append(dialog);
    const $=s=>dialog.querySelector(s),stage=$('.tour-stage'),pins=$('.tour-pins');
    const control=k=>$('[data-tour="'+k+'"]');
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,110);
    const sun=new T.DirectionalLight(0xffeed7,2.08);
    scene.background=new T.Color('#e8efdf');
    sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
    Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:80});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.018;sun.shadow.bias=-.00038;
    const model=new T.Group();
    scene.add(model,new T.HemisphereLight(0xfff9ed,0xe9d0be,1.95),sun,sun.target);
    let options,placeholder,style,level,yaw,pitch,zoom,focus,dirty,labels=true,wasHidden;
    const specialNames={mint:'玻璃花房',peach:'钟楼内室',sky:'圆顶天文台'};
    const tasks={mint:'给花浇水',peach:'转手轮，加一小时',sky:'转动望远镜'};
    let special=null,lastTime=0,clock=0,guest=null,player=null,started=-20;
    const plays={mint:0,peach:0,sky:0};
    let lastW=0,lastH=0,previous,roomPoints=[];
    const touches=new Map(),cuts={},sides={};
    const stairCut=new T.Plane(new T.Vector3(0,1,0),0);
    const wallNames=new Map(Object.entries(walls).map(([name,node])=>[node,name]));
    // Clones have independent transforms and visibility. Geometry and materials
    // belong to the town and must not be disposed when the preview closes.
    function copy(source){
      const clone=source.clone(false);
      if(source.userData.side)sides[source.userData.side]=clone;
      if(wallNames.has(source))cuts[wallNames.get(source)]=clone;
      for(const child of source.children)clone.add(copy(child));
      return clone;
    }
    function rebuild(){
      model.clear();special=null;
      for(const key in sides)delete sides[key];
      for(const key in cuts)delete cuts[key];
      if(level===0){
        const shell=copy(villa.shells[style]);
        shell.position.copy(villa.outside.position);shell.visible=true;model.add(shell);
      }else{
        const data=homes.preview(style,options.inside?4:level);
        const real=!options.inside&&homes.active?.key===style;
        const group=real?copy(homes.active.floors[level]):options.inside?data.root:copy(data.root);
        group.visible=true;
        if(!real)group.position.set(roomsX,floorY[level],-4.12);
        model.add(group);
        const rooms=data.rooms.map(p=>[p.label,roomsX+p.x*(real?.91:1),-4.12+p.z*(real?1.15:1)]);
        if(level===3&&!options.inside){
          const door=data.entries.find(p=>p.go===4);
          rooms.push([specialNames[style],roomsX+door.x*(real?.91:1),-4.12+door.z*(real?1.15:1)]);
        }
        if(options.inside){
          special=data;started=-20;
          if(!guest){
            guest=new T.Group();
            window.XiaomanCharacter.load().then(m=>{
              player=window.XiaomanCharacter.player(m);
              guest.add(m.scene);m.scene.traverse(o=>{if(o.isMesh)o.castShadow=true;});
            });
          }
          const [x,z,u,v]=data.feature;
          guest.position.set(roomsX+x,floorY[level]+.065,-4.12+z);
          guest.rotation.y=Math.atan2(u-x,v-z);model.add(guest);
        }
        levels[level]={title:['','一楼','二楼','三楼'][level],size:options.inside?[9.7,9.4,5.1]:[12.8,13.1,3.49],
          z:-4.12,y:options.inside?1.92:1.13,rooms:options.inside?[]:rooms};
      }
      const floor=levels[level];
      sun.target.position.set(roomsX,floorY[level],floor.z);
      sun.position.copy(sun.target.position).add(new T.Vector3(-12,26,15));
      roomPoints=floor.rooms.map(([,x,z])=>new T.Vector3(x,floorY[level]+.89,z));
      pins.innerHTML=floor.rooms.map(([name],i)=>button('spot'+i,name)).join('');
      dirty=true;
    }
    function reset(){
      yaw=level?.135:.35;pitch=options?.inside?.587:level===3?.78:level?.889:.442;zoom=1;focus=-1;
    }
    function paint(){
      const floor=levels[level],room=floor.rooms[focus];
      dialog.dataset.style=style;dialog.dataset.level=level;dialog.dataset.room=room?.[0]||'';
      for(const name of Object.keys(styles))control(name).setAttribute('aria-pressed',String(name===style));
      levels.forEach((_,i)=>control('level'+i).setAttribute('aria-pressed',String(level===i)));
      control('look').textContent=pitch>1.48?'斜看':'俯视';
      pins.hidden=!labels||!!room||!level;
      control('pins').disabled=!level||!!room;
      control('pins').setAttribute('aria-pressed',String(labels&&!!level&&!room));
      control('reset').textContent=room?'整层':'复位';
      $('.tour-title').textContent=styles[style]+' · '+(special?specialNames[style]:floor.title+(room?' · '+room[0]:level?'':' · '+features[style]));
      dialog.dataset.inside=String(!!special);
      if(special){
        const n=plays[style];
        $('footer p').textContent=style==='sky'?'正在看'+['月亮','北斗七星','土星'][n%3]:style==='peach'?'钟面时间　'+((9+n)%12+1)+':10':'给两边的花苗浇水，看看花开了几种颜色。';
      }else $('footer p').textContent=options.owned(style)?'已拥有 · 搬回这栋房子免费':'售价 '+Household.prices[style]+' 元劳动零钱，买下后从布置箱取出你的家具。';
      $('.tour-tip').textContent=room?'点「整层」返回，或拖动换个方向看':level?'拖动旋转 · 点房间看近景':'拖动旋转 · 选择楼层看里面';
      control('enter').textContent=special?tasks[style]:style===options.chosen?'进入'+levels[level||1].title:options.owned(style)?'搬回这栋':'去买房';
      if(special)$('.tour-tip').textContent='拖动旋转 · 点右下角和小满一起试试';
      dirty=true;
    }
    function frame(now=performance.now()){
      if(!options)return;
      if(special){
        const dt=Math.min(.1,Math.max(0,now-lastTime)/1000);lastTime=now;clock+=dt;
        for(const animate of special.frames)animate(clock,dt);
        dirty=true;
        const phase=clock-started;
        const [x,z,u,v]=special.feature;
        guest.rotation.y=style==='mint'&&phase<4.3?Math.PI/2+.495+2.15*clamp((phase-1.8)*1.6,0,1):Math.atan2(u-x,v-z);
        const t=phase/(style==='mint'?4.3:1.7);
        player?.sample(t<1?({mint:'Water',peach:'Stir',sky:'Curious'})[style]:'Idle',t<1?t:clock/3%1,clock/3%1);
      }
      const w=canvas.clientWidth,h=canvas.clientHeight;
      // A floor description can wrap on a phone. Resize the drawing buffer
      // before drawing so a later ResizeObserver cannot erase the still view.
      if(w!==lastW||h!==lastH)resize();
      if(!w||!h||(!dirty&&w===lastW&&h===lastH))return;
      dirty=false;lastW=w;lastH=h;
      const f=levels[level],room=f.rooms[focus],aspect=w/h;
      const [sx,sz,sy]=f.size,cs=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const wide=sx*Math.abs(cs)+sz*Math.abs(sn),deep=sx*Math.abs(sn)+sz*Math.abs(cs);
      const frameH=room?Math.max(5.84,6.85/aspect):Math.max((wide+.44)/aspect,deep*sp+sy*cp+.61);
      const half=frameH*.5/zoom;
      camera.top=half;camera.bottom=-half;camera.right=half*aspect;camera.left=-camera.right;
      const center=new T.Vector3(room?room[1]:roomsX,floorY[level]+(room?1.06:f.y),room?room[2]:f.z);
      camera.position.set(sn*cp,sp,cs*cp).multiplyScalar(46).add(center);
      camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      window.VillaStairs.cutaway(sides,yaw);
      for(const [key,node] of Object.entries(cuts)){
        if(key==='sideWall')node.visible=sn>-.24;
        else if(key==='backWall')node.visible=cs>-.13&&!(room&&room[2]<-3.6);
        else node.visible=cs>-.13;
      }
      renderer.shadowMap.needsUpdate=true;
      // Keep the top few steps visible through the landing. Do not let
      // the rest of a lower flight hang below the displayed storey.
      const previousPlanes=renderer.clippingPlanes;
      if(level>1){
        stairCut.constant=.86-floorY[level];
        renderer.clippingPlanes=[stairCut];
      }
      try{renderer.render(scene,camera);}finally{renderer.clippingPlanes=previousPlanes;}
      const bounds=[];
      if(!pins.hidden)roomPoints.forEach((point,i)=>{
        const v=point.clone().project(camera),pin=pins.children[i];
        const x=(v.x+1)*w/2,y=(1-v.y)*h/2;
        pin.hidden=false;
        const r=pin.offsetWidth/2;
        pin.hidden=x<r||x>w-r||y<37||y>h-8||bounds.some(([a,b,m])=>Math.abs(x-a)<m+r+3&&Math.abs(y-b)<32);
        if(!pin.hidden){pin.style.left=x+'px';pin.style.top=y+'px';bounds.push([x,y,r]);}
      });
    }
    function scale(ratio){zoom=clamp(zoom*ratio,.65,3.2);dirty=true;}
    function change(cmd){
      if(Object.hasOwn(styles,cmd)){
        style=cmd;
        reset();rebuild();
      }else if(cmd.startsWith('level')){
        level=Number(cmd.slice(5));reset();rebuild();
      }else if(cmd.startsWith('spot')){
        focus=Number(cmd.slice(4));zoom=1;yaw=.12;
        pitch=levels[level].rooms[focus][0]==='照片墙'?.31:.772;
      }else if(cmd==='reset')reset();
      else if(cmd==='look'){pitch=pitch>1.48?.814:1.569;yaw=0;}
      else if(cmd==='pins')labels=!labels;
      else if(cmd==='plus'||cmd==='minus')scale(cmd==='plus'?1.24:1/1.24);
      else if(cmd==='close'){close();return;}
      else if(cmd==='enter'){
        if(special){started=clock;special.act(clock);plays[style]++;paint();return;}
        const session=options;
        close();
        const problem=session.enter(style,level||1);
        if(problem){open({...session,style,level});$('footer p').textContent=problem;}
        return;
      }
      paint();
    }
    dialog.addEventListener('click',e=>{
      const cmd=e.target.closest('[data-tour]')?.dataset.tour;
      if(cmd)change(cmd);
    });
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    function gesture(){
      const [a,b]=touches.values();
      return !a?null:b?{d:Math.hypot(b.x-a.x,b.y-a.y)}:a;
    }
    stage.addEventListener('pointerdown',e=>{
      if(e.target!==canvas||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});previous=gesture();
    });
    stage.addEventListener('pointermove',e=>{
      if(!touches.has(e.pointerId))return;
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      const now=gesture();
      if(now.d!==undefined){
        if(previous.d>0)scale(now.d/previous.d);
      }else{
        yaw-=(now.x-previous.x)*5.7/Math.max(480,canvas.clientWidth);
        pitch=clamp(pitch+(now.y-previous.y)*1.78/canvas.clientHeight,.238,1.569);
        control('look').textContent=pitch>1.48?'斜看':'俯视';dirty=true;
      }
      previous=now;
    });
    for(const event of ['lostpointercapture','pointerup','pointercancel'])stage.addEventListener(event,e=>{
      touches.delete(e.pointerId);previous=gesture();
    });
    stage.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-.0014*e.deltaY));},{passive:false});
    function open(data){
      options=data;style=data.style;level=data.level;labels=true;
      placeholder=document.createComment('town');canvas.before(placeholder);
      wasHidden=canvas.hidden;canvas.hidden=false;stage.prepend(canvas);
      dialog.showModal();reset();rebuild();paint();resize();frame();
    }
    function close(){
      if(!options)return;
      touches.clear();options=null;
      placeholder.replaceWith(canvas);canvas.hidden=wasHidden;
      dialog.close();model.clear();pins.replaceChildren();
      for(const key in cuts)delete cuts[key];
      restore();
    }
    return {open,frame,invalidate(){dirty=true;},get active(){return !!options;},dispose(){close();player?.dispose();sun.shadow.dispose();dialog.remove();}};
  };
})();
