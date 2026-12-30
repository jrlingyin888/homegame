// This editor borrows the real town camera and canvas. Until "完成" the changes
// are a draft, so undoing a move or cancelling never touches the saved game.
(function(root){
  'use strict';
  root.makeRoomEditor=function({T,canvas,camera,scene,floorY,furnishing,showRoom,redraw,resize,leave}){
    const {originals}=root.HomeLayout,goods=root.TownGoods;
    let {rooms,roomOf,gallery,stairs}=root.HomeLayout;
    const within=p=>root.HomeLayout.within(p,draft.homeKey);
    const {items}=furnishing;
    const pane=document.createElement('dialog');
    pane.id='room-editor';pane.setAttribute('aria-label','自由布置家');
    const btn=(cmd,text,extra='')=>'<button type="button" data-arrange="'+cmd+'" class="'+extra+'">'+text+'</button>';
    pane.innerHTML=`<header><strong>布置我的家</strong>${btn('cancel','取消')}
      <div class="room-tabs">${rooms.map((r,i)=>btn('room-'+i,r.name)).join('')}</div>
      ${btn('undo','撤销')}${btn('save','完成','done')}</header>
      <div class="room-view"><div class="room-tip" role="status"></div>
      <div class="room-angle">${btn('view','俯视')}${btn('turn','转视角')}</div></div>
      <div class="room-foot"><div class="piece-tools"></div>
      <div class="piece-box"><div class="piece-filter">${btn('mine','布置箱')}${btn('base','原家具')}</div>
      <div class="piece-list"></div></div></div>`;
    document.body.append(pane);
    const $=s=>pane.querySelector(s),view=$('.room-view'),list=$('.piece-list'),tools=$('.piece-tools');
    const say=text=>$('.room-tip').textContent=text;
    const ray=new T.Raycaster(),up=new T.Vector3(0,1,0),plane=new T.Plane(up);
    const marker=new T.Group();
    const mat=new T.MeshBasicMaterial({color:0xffe272,depthTest:false,depthWrite:false,transparent:true,opacity:.96});
    const bar=new T.BoxGeometry(1,1,1);
    for(let i=0;i<4;i++){
      const line=new T.Mesh(bar,mat);
      line.renderOrder=100;marker.add(line);
    }
    marker.visible=false;scene.add(marker);
    const undo=[];
    let placeholder,session,draft,initial,room,selected,filter,drag,yaw,top,closeUp=false;
    const snapshot=()=>JSON.stringify(draft);
    function remember(before){
      if(before===snapshot())return;
      undo.push(before);
      if(undo.length>80)undo.shift();
    }
    const current=()=>items.get(selected);
    const frame=item=>item?.wall&&!item.top;
    const inView=item=>item.node.visible&&roomOf(item.pos)===room;
    const name=id=>originals[id]||goods.get(id)?.name;
    function mark(){
      const item=current();
      marker.visible=!!item&&inView(item);
      if(marker.visible){
        const {x,z,floor,y,yaw}=item.pos;
        const w=item.w+.14,d=(frame(item)?item.w*(item.product?.8:1):item.d)+.14;
        const hung=frame(item);
        marker.position.set(x,floorY[floor]+y+(hung?0:.07),z);
        marker.rotation.set(hung?Math.PI/2:0,yaw,0,'YXZ');
        marker.children.forEach((m,i)=>{
          const side=i<2?-1:1;
          m.position.set(i%2?side*w/2:0,0,i%2?0:side*d/2);
          m.scale.set(i%2?.045:w,.036,i%2?d:.045);
        });
      }
      redraw();
    }
    function preview(){
      furnishing.update({life:{estate:draft}});
      mark();
    }
    function paint(message){
      pane.dataset.room=String(room);pane.dataset.selected=selected||'';
      for(const b of pane.querySelectorAll('[data-arrange]')){
        const cmd=b.dataset.arrange;
        if(cmd.startsWith('room-')||['mine','base'].includes(cmd))
          b.setAttribute('aria-pressed',String(cmd==='room-'+room||cmd===filter));
        if(cmd==='undo')b.disabled=!undo.length;
      }
      const item=current(),visible=item&&inView(item);
      if(!visible||!frame(item)||room!==2)closeUp=false;
      pane.dataset.gallery=String(closeUp);
      const listIds=filter==='mine'?session.owned:Object.keys(originals).filter(id=>!draft.removed.includes(id)).sort((a,b)=>
        Number(inView(items.get(b)))-Number(inView(items.get(a))));
      const scroll=list.scrollLeft;
      list.innerHTML=listIds.map(id=>{
        const it=items.get(id),p=goods.get(id);
        const label=it?.node.visible?rooms[roomOf(it.pos)].name:'未摆放';
        return '<button data-piece="'+id+'" aria-pressed="'+(id===selected)+'">'+
          (p?root.shopPicture(p):'')+'<span>'+name(id)+'<small>'+label+'</small></span></button>';
      }).join('')||'<span>在商场挑件喜欢的东西，就会放进这里。</span>';
      list.scrollLeft=scroll;
      const actions=[];
      if(item){
        actions.push('<b>'+item.name+'</b>');
        if(visible){
          if(frame(item)&&room===2)actions.push(btn('center','挂到中间','done'),btn('wall',closeUp?'看整层':'正看墙面'));
          else actions.push(btn('left','↶ 左转'),btn('right','右转 ↷'));
          if(item.doll||item.seat||item.bed)actions.push(btn('play',item.doll?'抱起来':item.bed?'躺下休息':'坐上去','done'));
          if(item.wall||item.small)actions.push(btn('up','升高'),btn('down','降低'));
        }else actions.push(btn('bring','搬到这里','done'));
        actions.push(item.product?btn('box','收回'):btn('origin','归位'));
        actions.push(btn('clear','取消选择'));
      }else actions.push('<b>点选或拖动屋里的家具</b>');
      tools.innerHTML=actions.join('');tools.scrollLeft=0;
      say(message||(visible&&frame(item)&&room===2?'拖到墙上，或点「挂到中间」放在书柜上方。':visible?'拖动物品换位置，切换房间可以搬家。':item?'点「搬到这里」或点地板放下。':'拖动家具摆放，点下方物品取出。'));
      mark();
    }
    function show(n){
      closeUp=false;room=n;showRoom(room);
      resize();redraw();
    }
    function updateCamera(width,height){
      const {box:[l,b,r,f],floor}=rooms[room],aspect=width/height;
      if(closeUp&&room===2){
        const half=aspect>=1?Math.max(2.68,5.96/aspect):3.75/aspect;
        const center=new T.Vector3(gallery.x,floorY[2]+1.23,gallery.z+.14);
        camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect;
        camera.position.set(center.x,center.y+7,center.z+43);
        camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
        return;
      }
      const center=new T.Vector3((l+r)/2,floorY[floor]+.85,(b+f)/2);
      const a=top?1.46:.93,s=Math.sin(yaw),c=Math.cos(yaw);
      const along=Math.abs(c)*(r-l)+Math.abs(s)*(f-b),depth=Math.abs(c)*(f-b)+Math.abs(s)*(r-l);
      const half=Math.max((along+1.2)/aspect,depth*Math.sin(a)+2.4*Math.cos(a)+(room===2?2.55:1.4))*.5;
      camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect;
      camera.position.copy(center).addScaledVector(new T.Vector3(s*Math.cos(a),Math.sin(a),c*Math.cos(a)),45);
      camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    }
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    function fit(item,p){
      const [l,b,r,f]=rooms[room].box;
      if(frame(item)&&room===2){
        p.yaw=0;p.z=gallery.z;
        p.x=clamp(p.x,l+item.w/2,r-item.w/2);
        p.y=clamp(p.y,item.w/2+.05,2.55-item.w*(item.product?.4:.5));
        if(Math.abs(p.x-gallery.x)<.28)p.x=gallery.x;
        if(Math.abs(p.x-gallery.x)<1.04){
          p.y=clamp(p.y,1.81,2.04);
          if(Math.abs(p.y-gallery.y)<.09)p.y=gallery.y;
        }
        return p;
      }
      const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw));
      const dx=(item.w*c+item.d*s)*.49,dz=(item.d*c+item.w*s)*.49;
      p.x=clamp(p.x,l+dx,r-dx);p.z=clamp(p.z,b+dz,f-dz);
      const {x:door,edge}=root.HomeLayout.entry;
      const passage=[door-.98,edge[draft.homeKey||'start']-1.15,door+.98,3];
      const limits=p.floor===1&&!item.flat&&!item.wall?[...stairs[1],passage]:stairs[p.floor];
      for(const [a,n,c,s] of limits){
        if(p.x+dx<=a||p.x-dx>=c||p.z+dz<=n||p.z-dz>=s)continue;
        // Slide to the nearest free edge, allowing both sides of a landing.
        const options=[[a-dx-.01,p.z],[c+dx+.01,p.z],[p.x,n-dz-.01],[p.x,s+dz+.01]]
          .filter(([x,z])=>x-dx>=l&&x+dx<=r&&z-dz>=b&&z+dz<=f);
        const distance=([x,z])=>Math.hypot(x-p.x,z-p.z);
        if(options.length)[p.x,p.z]=options.sort((a,b)=>distance(a)-distance(b))[0];
      }
      return p;
    }
    function write(id,p){
      for(const key of Object.keys(draft.placed))if(draft.placed[key]===id)delete draft.placed[key];
      if(p)draft.layout[id]=p;
      else delete draft.layout[id];
    }
    function relative(p,base){
      const x=p.x-base.x,z=p.z-base.z,c=Math.cos(base.yaw),s=Math.sin(base.yaw);
      return [x*c-z*s,z*c+x*s];
    }
    const wraps=(item,[x,z])=>Math.abs(x)<=item.w*.5&&Math.abs(z)<=item.d*.5;
    const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
    function pictureView(on){
      closeUp=on;
      if(on){yaw=0;top=false;$('[data-arrange=view]').textContent='俯视';}
    }
    // Free the central hook without covering an existing photograph.
    // Both frames move in the same draft so undo restores the pair.
    function clearHook(id){
      const pictures=[...items.values()].filter(o=>o.id!==id&&frame(o)&&inView(o));
      const occupied=pictures.find(o=>Math.abs(o.pos.x-gallery.x)<1.06);
      if(!occupied)return;
      const [left,,right]=rooms[2].box;
      for(const offset of [-1.53,1.33,-2.84,2.7,-4.06,4.06]){
        const x=gallery.x+offset;
        if(x-occupied.w/2<left||x+occupied.w/2>right)continue;
        if(pictures.some(o=>o!==occupied&&Math.abs(o.pos.x-x)<(o.w+occupied.w)/2+.05))continue;
        write(occupied.id,{floor:2,...gallery,x,yaw:0});break;
      }
    }
    function move(item,p){
      fit(item,p);
      if(!within(p))return;
      if(room===2&&frame(item)&&p.x===gallery.x)clearHook(item.id);
      // A lamp already on a table travels with it, even to another floor.
      if(item.top){
        const base=item.pos;
        for(const other of items.values()){
          if(!other.small||other.pos.floor!==base.floor||Math.abs(other.pos.y-base.y-item.top)>.04)continue;
          const [dx,dz]=relative(other.pos,base);
          if(!wraps(item,[dx,dz]))continue;
          const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
          const next={...other.pos,x:p.x+dx*c+dz*s,z:p.z+dz*c-dx*s,
            floor:p.floor,y:p.y+item.top,yaw:turn(other.pos.yaw+p.yaw-base.yaw)};
          if(within(next))write(other.id,next);
        }
      }
      write(item.id,p);preview();
    }
    function bring(id){
      const {floor,box:[l,b,r,f]}=rooms[room],p=goods.get(id),item=items.get(id);
      const wall=item?.wall||p?.kind==='art',flat=item?.flat||p?.kind==='rug';
      const pos={floor,x:(l+r)/2,z:wall?b+.18:floor===2&&draft.homeKey==='start'?-7.7:(b+f)/2,
        y:wall?(item?.pos.y||1.78):flat?.01:.036,yaw:item?.pos.yaw||0};
      // Offer a clear starting spot, but leave the actual drop under player
      // control (especially useful when layering a rug and furniture).
      if(!wall&&!flat){
        const radius=Math.max(item?.w||.85,item?.d||.85)*.43;
        for(let i=0;i<320;i++){
          const a=i*2.4,r=Math.sqrt(i)*.32;
          const next={...pos,x:pos.x+r*Math.sin(a),z:pos.z+r*Math.cos(a)};
          if(!within(next)||roomOf(next)!==room)continue;
          if(item)fit(item,next);
          if([...items.values()].some(o=>{
            if(o.id===id||o.wall||o.flat||!inView(o))return false;
            const [x,z]=relative(next,o.pos);
            return Math.abs(x)<o.w/2+radius&&Math.abs(z)<o.d/2+radius;
          }))continue;
          Object.assign(pos,next);break;
        }
      }
      if(wall&&!item?.top&&room===2){
        Object.assign(pos,gallery,{yaw:0});
        if(!item)clearHook(id);
      }
      if(item)move(item,pos);
      else{
        fit({w:flat?2:wall?1.18:1,d:flat?2:wall?.14:1,wall,product:p},pos);
        if(within(pos)){write(id,pos);preview();}
      }
    }
    function select(id){
      selected=id;
      if(!items.get(id)?.node.visible)bring(id);
      pictureView(room===2&&frame(current())&&inView(current()));
    }
    function setRay(e){
      const b=canvas.getBoundingClientRect();
      ray.setFromCamera({x:(e.clientX-b.left)*2/b.width-1,y:1-(e.clientY-b.top)*2/b.height},camera);
    }
    function at(y){
      plane.constant=-(floorY[rooms[room].floor]+y);
      return ray.ray.intersectPlane(plane,new T.Vector3());
    }
    function wallPoint(){
      const dir=ray.ray.direction;
      if(top||Math.abs(dir.z)<.15)return null;
      return ray.ray.at((gallery.z-ray.ray.origin.z)/dir.z,new T.Vector3());
    }
    function put(item,dx,dz){
      const p={...item.pos,floor:rooms[room].floor};
      if(frame(item)&&room===2){
        const v=wallPoint();
        const x=v?v.x+(drag.wallDx||0):at(p.y).x+dx;
        const y=v?v.y-floorY[2]+(drag.wallDy||0):p.y;
        move(item,{...p,x,y});return;
      }
      let h=item.wall?p.y:item.flat?.01:.036;
      if(item.small){
        for(const support of items.values()){
          if(!inView(support)||!support.top)continue;
          const y=support.pos.y+support.top;
          const v=at(y);v.x+=dx;v.z+=dz;
          if(y>h&&wraps(support,relative(v,support.pos)))h=y;
        }
      }
      const point=at(h);
      move(item,{...p,x:point.x+dx,z:point.z+dz,y:h});
    }
    function down(e){
      if(e.button!==0||drag)return;
      setRay(e);
      const targets=[];
      for(const item of items.values())if(inView(item)){
        item.node.updateWorldMatrix(true,true);
        item.node.traverse(o=>{if(o.isMesh){o.userData.furniture=item.id;targets.push(o);}});
      }
      const hit=ray.intersectObjects(targets,false)[0];
      const id=hit?.object.userData.furniture;
      const aiming=room===2&&frame(current())&&wallPoint();
      const onWall=aiming&&aiming.y-floorY[2]>.85&&aiming.y-floorY[2]<2.9;
      if(id&&(!onWall||frame(items.get(id)))&&(!current()||inView(current())))selected=id;
      const item=current();
      if(!item)return;
      const v=at(item.pos.y),grab=id===item.id;
      drag={pid:e.pointerId,x:e.clientX,y:e.clientY,before:snapshot(),item,
        dx:grab?item.pos.x-v.x:0,dz:grab?item.pos.z-v.z:0,hit:grab};
      if(grab&&room===2&&frame(item)){
        const point=wallPoint();
        if(point){drag.wallDx=item.pos.x-point.x;drag.wallDy=item.pos.y+floorY[2]-point.y;}
      }
      canvas.setPointerCapture(e.pointerId);
      paint();
    }
    function motion(e){
      if(e.pointerId!==drag?.pid)return;
      if(!drag.moving&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;
      drag.moving=true;
      setRay(e);put(drag.item,drag.dx,drag.dz);
    }
    function release(e){
      if(e.pointerId!==drag?.pid)return;
      if(e.type!=='pointerup'){draft=JSON.parse(drag.before);preview();}
      else if(drag.moving||!drag.hit){setRay(e);put(drag.item,drag.dx,drag.dz);remember(drag.before);}
      drag=null;paint();
    }
    function close(save,play){
      if(!session)return;
      if(save&&snapshot()!==initial){
        const result=session.commit('arrangeHome',draft,JSON.parse(initial));
        if(!result.ok){say(result.message);return;}
      }
      const id=play?selected:null,done=session.done;
      session=null;drag=null;marker.visible=false;
      delete canvas.dataset.editing;placeholder.replaceWith(canvas);pane.close();
      leave(room,id);done(rooms[room].floor);
    }
    pane.addEventListener('cancel',e=>{e.preventDefault();close(false);});
    pane.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b||drag)return;
      const {arrange:cmd,piece}=b.dataset;
      const before=snapshot(),item=current();
      if(piece){select(piece);remember(before);paint();return;}
      if(['cancel','save','play'].includes(cmd)){close(cmd!=='cancel',cmd==='play');return;}
      if(cmd==='base'||cmd==='mine'){filter=cmd;list.scrollLeft=0;}
      else if(cmd==='view'||cmd==='turn'){
        closeUp=false;pane.dataset.gallery='false';
        if(cmd==='view'){top=!top;b.textContent=top?'斜看':'俯视';}
        else yaw=turn(yaw+Math.PI/2);
        redraw();
      }else if(cmd.startsWith('room-')){show(+cmd.slice(-1));list.scrollLeft=0;}
      else if(cmd==='undo'){
        if(undo.length){draft=JSON.parse(undo.pop());preview();if(!current())selected=null;}
        paint();return;
      }else if(cmd==='clear')selected=null;
      else if(item){
        if(cmd==='center'&&frame(item)&&room===2){
          pictureView(true);
          move(item,{...item.pos,...gallery});
        }
        if(cmd==='bring'){bring(selected);pictureView(room===2&&frame(item));}
        if(cmd==='wall')pictureView(!closeUp);
        if(cmd==='box'||cmd==='origin'){write(selected,null);preview();selected=null;}
        if(cmd==='left'||cmd==='right')move(item,{...item.pos,yaw:turn(item.pos.yaw+(cmd==='left'?1:-1)*Math.PI/4)});
        if(cmd==='up'||cmd==='down')move(item,{...item.pos,y:clamp(item.pos.y+(cmd==='up'?.15:-.15),.01,2.65)});
      }
      remember(before);paint();
    });
    const actions={pointerdown:down,pointermove:motion,pointerup:release,pointercancel:release,lostpointercapture:release};
    for(const [event,fn] of Object.entries(actions))view.addEventListener(event,e=>{if(e.target===canvas)fn(e);});
    function open(opts){
      const e=goods.read(opts.state),{placed,layout,owned,removed=[]}=e,homeKey=root.Household.key(e);
      ({rooms,roomOf,gallery,stairs}=root.HomeLayout.layout(homeKey));
      rooms.forEach((r,i)=>pane.querySelector('[data-arrange=room-'+i+']').textContent=r.name);
      draft=JSON.parse(JSON.stringify({placed,layout:layout||{},removed,homeKey}));
      initial=snapshot();undo.length=0;
      session={...opts,owned:owned.filter(id=>goods.types[goods.get(id).kind]).reverse()};
      selected=null;filter=session.owned.length?'mine':'base';
      closeUp=false;yaw=.12;top=false;$('[data-arrange=view]').textContent='俯视';
      canvas.dataset.editing='true';
      placeholder=document.createComment('town canvas');canvas.before(placeholder);view.prepend(canvas);
      room=opts.floor===1?0:opts.floor;
      if(opts.item&&items.has(opts.item))room=roomOf(items.get(opts.item).pos);
      pane.showModal();show(room);list.scrollLeft=0;
      if(opts.item&&session.owned.includes(opts.item)){select(opts.item);remember(initial);}
      paint();
    }
    return {open,marker,get room(){return room;},get closeUp(){return closeUp;},get front(){return closeUp||Math.cos(yaw)>-.2;},get active(){return !!session;},updateCamera,
      dispose(){close(false);pane.remove();marker.removeFromParent();mat.dispose();bar.dispose();}};
  };
})(globalThis);
