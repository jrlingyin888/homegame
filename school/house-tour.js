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
    dialog.id='house-tour';dialog.setAttribute('aria-label','逐层参观我的家');
    dialog.innerHTML=`<header><strong>我的家</strong>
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
    const sights=['月亮','北斗七星','土星'];
    const skyNotes=['月亮的亮面反射着太阳光。','七颗星排成了一把勺子。','土星的光环里有许许多多冰粒。'];
    const ray=new T.Raycaster(),pointer=new T.Vector2();
    let path=[],destination=null,travelled=0,tap=null,detail='',action=null;
    function walkTo(x,z,task=null){
      if(!special||action)return;
      path=special.nav.route(guest.position.x-roomsX,guest.position.z+4.12,x,z);
      destination=task;
      dialog.dataset.walking=String(path.length>0);
      if(!path.length)reached();
    }
    function interact(choice){
      if(!special||action||destination)return;
      const [x,z]=special.feature;
      if(style==='mint'){
        const wet=options.care().flowers||0;
        const side=choice??(wet&1?2:1);
        if(wet&(1<<(side-1))){
          detail=wet===3?'今天都浇好啦。明天再来看看！':'这边的土还湿着，看看另一边。';
          paint();return;
        }
        walkTo(x,z,{kind:'flowers',side});
      }else if(style==='sky')walkTo(x,z,{kind:'stars',index:choice??(plays.sky+1)%3});
      else walkTo(x,z,{kind:'timepiece'});
    }
    function reached(){
      dialog.dataset.walking='false';
      const task=destination;destination=null;
      if(!task)return;
      const result=options.doTask(task.kind,task.side);
      if(!result?.ok){detail=result?.message||'先照顾好自己吧。';paint();return;}
      const [x,z,u,v]=special.feature;
      guest.rotation.y=Math.atan2(u-x,v-z);
      started=clock;action=task;dialog.dataset.action=task.kind;
      detail=result.message;
      if(task.kind==='flowers'){
        special.act(clock,task.side);
        guest.rotation.y=task.side===1?-2.066:2.066;
      }else if(task.kind==='stars'){
        plays.sky=task.index;special.act(clock,task.index);
        detail='看见了'+sights[plays.sky]+'！'+skyNotes[plays.sky];
      }else if(task.kind==='timepiece'){
        special.act(clock);plays.peach++;
        detail='练习钟 '+((9+plays.peach)%12+1)+':10  ·  分针一圈，时针走一格。';
      }else guest.rotation.y=Math.PI;
      paint();
    }
    function moveGuest(dt){
      let left=dt*2.78;
      while(path.length&&left>0){
        const [x,z]=path[0],p=guest.position,dx=x+roomsX-p.x,dz=z-4.12-p.z;
        const d=Math.hypot(dx,dz),step=Math.min(left,d);
        if(d>.0001){
          const a=Math.atan2(dx,dz)-guest.rotation.y;
          guest.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*19);
          p.x+=dx/d*step;p.z+=dz/d*step;travelled+=step;left-=step;
        }
        if(d<=step+.0001){path.shift();if(!path.length)reached();}
      }
      const phase=(clock-started)/(action?.kind==='flowers'?2.22:1.65);
      if(action&&phase>=1){action=null;delete dialog.dataset.action;paint();}
      const clip=action?({flowers:'Water',seed:'Sow',timepiece:'Stir',stars:'Curious'})[action.kind]:path.length?'Walk':'Idle';
      player?.sample(clip,action?phase:path.length?travelled/1.52%1:clock/3%1,clock/3%1);
    }
    function roomTap(x,y){
      if(!special||action)return;
      const r=canvas.getBoundingClientRect();
      pointer.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height);
      ray.setFromCamera(pointer,camera);
      const hit=ray.intersectObject(special.root,true).find(h=>h.object.visible&&h.object.parent.visible);
      if(!hit)return;
      const pos=special.root.worldToLocal(hit.point),u=pos.x,v=pos.z;
      if(style==='mint'){
        if(v< -1.85&&u<-.52&&pos.y>.43)return walkTo(-1.12,-1.51,{kind:'seed'});
        if(pos.y>.28&&v> -1.23&&v<3.29){
          if(v>1.08&&v<2.31&&u>.35&&u<1.68)return interact();
          if(Math.abs(u)>.85)return interact(u<0?1:2);
        }
      }else if(style==='peach'&&pos.y>.31&&v<1.17)return interact();
      else if(style==='sky'){
        if(v< -2.26&&pos.y>1.09)return interact(u< -1.77?0:u>1.46?2:1);
        if(Math.hypot(u,v)<1.7&&pos.y>.16)return interact();
      }
      if(special.nav.floor(u,v))walkTo(u,v);
    }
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
          special=data;started=-20;action=destination=null;path=[];detail='';
          data.nav??=window.makePlanNavigation(data);
          if(data.hydrate)data.hydrate(options.care().flowers||0);
          dialog.dataset.walking='false';delete dialog.dataset.action;
          if(!guest){
            guest=new T.Group();
            window.XiaomanCharacter.load().then(m=>{
              player=window.XiaomanCharacter.player(m);
              guest.add(m.scene);m.scene.traverse(o=>{if(o.isMesh)o.castShadow=true;});
            });
          }
          const [x,z]=data.nav.locate(...data.spawn),[,,u,v]=data.feature;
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
      control('close').textContent=special?'回到三楼':'返回游戏';
      if(special){
        const wet=options.care().flowers||0;
        dialog.dataset.watered=String(wet);
        $('footer p').textContent=detail||(style==='sky'?'点天空中的月亮、北斗七星或土星。':style==='peach'?'练习钟 '+((9+plays.peach)%12+1)+':10　点手轮，看看指针怎么走。':'点育苗桌播种，点水壶或两侧的花苗浇水。');
      }else $('footer p').textContent=options.owned(style)?'已拥有 · 搬回这栋房子免费':'售价 '+Household.prices[style]+' 元劳动零钱，买下后从布置箱取出你的家具。';
      $('.tour-tip').textContent=room?'点「整层」返回，或拖动换个方向看':level?'拖动旋转 · 点房间看近景':'拖动旋转 · 选择楼层看里面';
      control('enter').textContent=special?tasks[style]:style===options.chosen?'进入'+levels[level||1].title:options.owned(style)?'搬回这栋':'去买房';
      control('enter').disabled=!!action;
      if(special){
        $('.tour-tip').textContent='点地面走动 · 点实物试试 · 拖动旋转';
        if(style==='mint'){
          const wet=options.care().flowers||0;
          control('enter').textContent=wet===3?'照顾好啦':wet===1?'浇右边':wet===2?'浇左边':'给花浇水';
        }
        if(style==='sky')control('enter').textContent='看'+sights[(plays.sky+1)%3];
      }
      dirty=true;
    }
    function frame(now=performance.now()){
      if(!options)return;
      if(special){
        const dt=Math.min(.1,Math.max(0,now-lastTime)/1000);lastTime=now;clock+=dt;
        for(const animate of special.frames)animate(clock,dt);
        dirty=true;
        moveGuest(dt);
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
        if(special){
          if(style==='mint'&&options.care().flowers===3)close();
          else interact();
          return;
        }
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
      tap=special&&!touches.size?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
      canvas.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY});previous=gesture();
    });
    stage.addEventListener('pointermove',e=>{
      if(!touches.has(e.pointerId))return;
      if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)tap=null;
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
      if(event==='pointerup'&&tap?.id===e.pointerId)roomTap(e.clientX,e.clientY);
      tap=null;touches.delete(e.pointerId);previous=gesture();
    });
    stage.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(-.0014*e.deltaY));},{passive:false});
    function open(data){
      options=data;style=data.style;level=data.level;labels=true;
      placeholder=document.createComment('town');canvas.before(placeholder);
      wasHidden=canvas.hidden;canvas.hidden=false;stage.prepend(canvas);
      dialog.querySelector('header strong').textContent=TownPlayer.name+'的家';
      dialog.showModal();reset();rebuild();paint();resize();frame();
    }
    function close(){
      if(!options)return;
      touches.clear();action=tap=destination=null;path=[];options=null;
      placeholder.replaceWith(canvas);canvas.hidden=wasHidden;
      dialog.close();model.clear();pins.replaceChildren();
      for(const key in cuts)delete cuts[key];
      restore();
    }
    return {open,frame,invalidate(){dirty=true;},get active(){return !!options;},dispose(){close();player?.dispose();sun.shadow.dispose();dialog.remove();}};
  };
})();
