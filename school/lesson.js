window.makeLesson=function makeLesson(env){
  'use strict';
  const {T,figure,canvas,model,player,renderer,box,cyl,piece}=env;
  // A wide classroom view must never reveal the parked town bike or the weather.
  const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe6bd,2.05);
  scene.background=new T.Color('#fff0ca');
  sun.position.set(-16,32,18);
  scene.add(new T.HemisphereLight(0xfff9ed,0xdbcfbb,1.86),sun);
  const S=window.Stationery,desk=window.makeLunchDesk(env);
  const room=(env.classmates||window.SchoolFriends)?.classroom(env);
  const dialog=document.createElement('dialog');
  dialog.id='lesson';dialog.setAttribute('aria-labelledby','lesson-heading');
  dialog.innerHTML=`<section class="ls-view">
    <header><strong id="lesson-heading"></strong><button data-class-view>看全班</button><button data-lesson-exit>下课</button></header>
    <div class="ls-target" aria-label="我的书包">收进书包</div><div class="ls-seat">放在桌上</div>
    <div class="ls-kit"><small>把用品拖到桌上 · 点一下也可以</small><nav></nav></div>
    </section><section class="ls-reader">
    <div class="ls-pages"><button data-lesson-prev aria-label="上一页">‹</button><b></b><button data-surface hidden>画纸</button><button data-lesson-next aria-label="下一页">›</button></div>
    <div class="ls-cover"><span>翻开今天的故事</span><strong></strong><button data-open></button></div>
    <div class="ls-spread">
      <p class="ls-story"></p>
      <div class="ls-pad"><canvas width="900" height="640" id="lesson-paper" tabindex="0" aria-label="用笔在这里写画。方向键移动，空格落笔或抬笔"></canvas><i hidden></i></div>
      <div class="ls-inks" aria-label="画笔颜色"></div>
      <p class="ls-tip"></p><div class="ls-game"></div>
    </div>
    <div class="ls-cleanup" hidden><strong>下课啦，整理课桌</strong><p>把物品拖回书包，或点一下要收好的东西。借来的用品会自动归还。</p><nav></nav><button data-resume>再看一会儿</button></div>
    <div class="ls-status" role="status"></div>
    </section>`;
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s),view=$('.ls-view'),paper=$('#lesson-paper'),ctx=paper.getContext('2d');
  const sheet=()=>{const c=document.createElement('canvas');c.width=900;c.height=640;return c;};
  const base=sheet(),ink=sheet().getContext('2d');
  const v=(...xyz)=>new T.Vector3(...xyz),q=()=>new T.Quaternion(),up=v(0,1,0);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.05,22),lamp=new T.DirectionalLight(0xfff2dd,.78);
  const root=piece(figure,0,0,0);root.visible=false;
  const texture=new T.CanvasTexture(paper);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const surface=new T.Mesh(new T.PlaneGeometry(.454,.32),new T.MeshBasicMaterial({map:texture}));
  surface.rotation.x=-Math.PI/2;surface.rotation.z=Math.PI;
  surface.position.set(0,.028,0);
  // Keep the old page on a flexible half-sheet until it has crossed the spine.
  const leafCopy=sheet(),leafTexture=new T.CanvasTexture(leafCopy);
  leafTexture.colorSpace=T.SRGBColorSpace;
  const leaf=new T.Mesh(new T.PlaneGeometry(.227,.32,20,3),
    new T.MeshBasicMaterial({map:leafTexture,side:T.DoubleSide}));
  leaf.visible=false;leaf.frustumCulled=false;surface.add(leaf);
  function fold(progress,side){
    leaf.visible=progress<1;
    const {position,uv}=leaf.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const u=i%21/20,radius=.227*u,d=Math.sin(progress*Math.PI);
      const angle=progress*Math.PI-.25*d*(1-u);
      position.setXYZ(i,side*radius*Math.cos(angle),position.getY(i),.002+radius*Math.sin(angle));
      uv.setX(i,.5+side*u*.5);
    }
    position.needsUpdate=uv.needsUpdate=true;
  }
  const tools={},points={},labels={chinese:'语文书',math:'数学书',science:'科学书',book:'绘本',exercise:'练习本',sketch:'画纸',pencil:'铅笔',pens:'彩笔',eraser:'橡皮'};
  const bag=v(-.61,1.236,.355),table=v(.021,1.035,.51);
  for(const id of Object.keys(labels)){
    const obj=tools[id]=piece(root,0,0,0);
    if(id==='pencil'||id==='pens'){
      const pens=id==='pens';
      for(let i=0;i<(pens?4:1);i++){
        const x=i*.023;
        cyl(obj,x,.11,0,.010,.010,.192,pens?S.palette[i+1]:'#ffbf48',8);
        cyl(obj,x,.015,0,.010,.002,.028,pens?S.palette[i+1]:'#dcab73',8);
        cyl(obj,x,.001,0,.003,.002,.008,'#354151',8);
        cyl(obj,x,.21,0,.011,.011,.026,pens?'#fff3df':'#f79598');
      }
    }else if(id==='eraser'){
      box(obj,0,0,0,.093,.039,.061,'#ffbcb3',.009);box(obj,.005,0,0,.044,.042,.064,'#76bdba',.003);
    }else{
      box(obj,0,.009,0,.486,.016,.343,id==='sketch'?'#ffbb72':'#498b86',.006);
      box(obj,0,.019,0,.465,.015,.331,'#fff7dc',.005);
    }
    env.bake(obj);
  }
  const nib=piece(root,0,0,0);
  cyl(nib,0,.015,0,.011,.002,.03,'#d5a170',8);
  const shafts=S.palette.map(color=>{
    const shaft=piece(nib,0,0,0);
    cyl(shaft,0,.118,0,.012,.012,.183,color,8);
    return shaft;
  });
  cyl(nib,0,.213,0,.013,.013,.02,'#ffcb99');
  env.bake(nib);
  nib.rotation.z=.58;nib.rotation.x=-.23;
  const bones={},bind={};
  model.scene.traverse(b=>{
    if(!b.isBone)return;
    const id=b.userData.name||b.name;
    bones[id]=b;bind[id]=b.getWorldQuaternion(q());
  });
  const joints=['spine','neck','head'];
  const arms=[-1,1].map(side=>{
    const ids=['upper_arm','forearm','hand'].map(id=>id+(side<0?'.R':'.L'));
    joints.push(...ids);
    return ids;
  });
  // Solve the elbow triangle with the shoulder as origin. The palm extends the wrist.
  function reach([a,b,h],goal,side){
    const shoulder=bones[a].position.clone().applyQuaternion(bones.spine.quaternion).add(v(0,.91,0));
    const axis=goal.clone().sub(shoulder),la=bones[b].position.length(),lb=bones[h].position.length()+.058;
    const d=T.MathUtils.clamp(axis.length(),Math.abs(la-lb)+.001,la+lb-.002);
    axis.normalize();
    const along=(d*d+la*la-lb*lb)/(2*d);
    const elbow=v(side*.8,-1,-.46).projectOnPlane(axis).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,la*la-along*along))).addScaledVector(axis,along);
    const orient=(id,dir)=>q().setFromUnitVectors(up.clone().applyQuaternion(bind[id]),dir.clone().normalize()).multiply(bind[id]);
    const forearm=axis.multiplyScalar(d).sub(elbow);
    const upper=orient(a,elbow),lower=orient(b,forearm);
    bones[a].quaternion.copy(bones.spine.quaternion).invert().multiply(upper);
    bones[b].quaternion.copy(upper).invert().multiply(lower);
    bones[h].quaternion.copy(lower).invert().multiply(orient(h,forearm));
  }
  let state=null,audio;
  const hint=text=>{$('.ls-status').textContent=text;};
  function persist(){
    if(!state.action.save(state.data,state.drawing))hint('本次笔迹还在，浏览器空间不足，请先不要关掉页面。');
  }
  function success(text){
    const s=state;
    s.data.stars|=1<<s.data.page;
    hint('★ '+text);
    persist();heading();
    if(!s.finished){s.finished=true;s.action.finish();}
  }
  function composite(){
    ctx.drawImage(base,0,0);ctx.drawImage(ink.canvas,0,0);texture.needsUpdate=true;
  }
  function repaint(){
    const {subject,data}=state;
    if(state.drawing){
      const c=base.getContext('2d');
      c.fillStyle='#fffef9';c.fillRect(0,0,900,640);
    }else S.page(base,subject,data.page);
    ink.clearRect(0,0,900,640);
    for(const stroke of data.strokes)if(stroke[0]===data.page)S.draw(ink,stroke);
    composite();
  }
  const page=()=>state.info.pages[state.data.page].map(part=>typeof part==='string'?TownPlayer.text(part):part);
  function heading(){
    const {data,opened}=state;
    $('.ls-pages b').textContent=opened?((data.stars&(1<<data.page))?'★ ':'')+(state.drawing?'画纸':page()[0])+'  ·  '+(data.page+1)+' / 3':'我的课本';
    $('[data-lesson-prev]').disabled=!opened||!data.page;
    $('[data-lesson-next]').disabled=!opened||data.page===2;
  }
  function showPage(){
    const s=state,p=page();
    room?.page?.(s.subject,s.course.page);
    heading();repaint();s.notes=[];
    $('.ls-game').hidden=!!s.drawing;
    if(s.drawing){
      $('.ls-story').textContent='我的随身画纸 · 这三张纸可以带到其他教室。';
      $('.ls-tip').textContent='用彩笔画一画今天看到的东西吧。';
      return;
    }
    $('.ls-story').textContent=p[1];$('.ls-tip').textContent=p[2];
    $('.ls-game').innerHTML='<b>'+p[4]+'</b><div>'+(s.subject==='music'?
      ['哆','来','咪','嗦','啦'].map((key,i)=>'<button data-note="'+i+'" style="--key:'+S.palette[i+1]+'">'+key+'</button>').join(''):
      [0,1].map(i=>'<button data-answer="'+i+'">'+p[i+5]+'</button>').join(''))+'</div>';
    $('.ls-pad i').hidden=true;
    if(s.opened&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      paper.animate([{transform:'perspective(860px) rotateY(-31deg)',opacity:.5},{transform:'none',opacity:1}],{duration:290});
  }
  function chooseInk(id){
    state.color=id;
    for(const btn of dialog.querySelectorAll('[data-lesson-color]'))btn.setAttribute('aria-pressed',String(+btn.dataset.lessonColor===id));
    paper.style.cursor=id===6?'cell':'crosshair';
  }
  const names=['铅灰','朱红','金黄','草绿','湖蓝','葡萄紫','橡皮'];
  $('.ls-inks').innerHTML=names.map((name,i)=>'<button data-lesson-color="'+i+'" data-lesson-tool="'+(i===6?'eraser':i?'pens':'pencil')+'" style="--ink:'+(S.palette[i]||'#ffd6bb')+'" aria-label="'+name+'">'+(i===6?'擦':'')+'</button>').join('')+
    '<button data-undo aria-label="撤销上一笔">↶</button>';
  function changeSheet(drawing){
    const s=state;
    if(s.drawing===drawing)return;
    endStroke();
    s.drawing=drawing;s.data=drawing?s.sketch:s.course;
    s.size=s.data.strokes.reduce((n,line)=>n+line.length,0);
    s.turn=-1;s.fold=null;showPage();
  }
  function arrange(){
    const s=state;
    s.opened=s.out.has(s.info.book)||s.out.has('sketch');
    const both=s.info.book!=='sketch'&&s.out.has(s.info.book)&&s.out.has('sketch');
    $('[data-surface]').hidden=!both;
    $('[data-surface]').textContent=s.drawing?'看课本':'用画纸';
    if(s.opened)tools[s.drawing?'sketch':s.info.book].add(surface);
    $('.ls-cover').hidden=s.opened;$('.ls-spread').hidden=!s.opened;
    const status=s.packing?'放回书包 · 还剩 '+s.out.size+' 件':'点一下或拖动 · 桌上 '+s.out.size+' 件';
    $('.ls-kit small').textContent=status;
    $('.ls-cleanup').hidden=!s.packing;
    $('[data-lesson-exit]').textContent=s.packing?'帮我收好':'下课';
    dialog.classList.toggle('packing',!!s.packing);
    if(s.packing){
      $('.ls-cleanup nav').innerHTML=[...s.out].map(id=>'<button data-tidy="'+id+'">'+badge(id)+(s.action.items.includes(id)?'收好':'归还')+labels[id]+'</button>').join('');
      $('#lesson-heading').textContent=s.out.size?'桌上还剩 '+s.out.size+' 件':'收拾好啦！';
    }else $('#lesson-heading').textContent=s.info.name+' · '+s.info.title;
    for(const btn of dialog.querySelectorAll('[data-lesson-item]')){
      const id=btn.dataset.lessonItem,has=s.out.has(id);
      btn.disabled=!!(s.packing&&!has);
      btn.setAttribute('aria-pressed',String(has));
      btn.querySelector('small').textContent=has?'桌上':s.action.items.includes(id)?'包里':'可借';
      btn.setAttribute('aria-label',(has?'收好':s.action.items.includes(id)?'取出':'借用')+labels[id]);
    }
    heading();
  }
  function moveItem(id,out,from){
    const s=state;
    if(!s||!s.ids.includes(id)||s.packing&&out&&!s.out.has(id))return;
    if(s.out.has(id)===out&&!from)return;
    const start=from||tools[id].position.clone();
    if(out)s.out.add(id);else s.out.delete(id);
    if(s.info.book!=='sketch'&&(id==='sketch'||id===s.info.book)){
      changeSheet(s.out.has('sketch')&&(id==='sketch'||!s.out.has(s.info.book)));
    }
    s.transfer={id,from:start,to:out?points[id]:bag,time:s.time};
    if(out&&['pencil','pens','eraser'].includes(id))chooseInk(id==='eraser'?6:id==='pencil'?0:s.color>0&&s.color<6?s.color:1);
    arrange();
    hint(out?(s.action.items.includes(id)?'拿出了':'借到了')+labels[id]+'。':labels[id]+'收好啦。');
  }
  function sound(i){
    const s=state;
    try{
      audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
      const node=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
      node.frequency.value=[262,294,330,392,440][i];node.connect(gain);gain.connect(audio.destination);
      gain.gain.setValueAtTime(.11,t);gain.gain.exponentialRampToValueAtTime(.001,t+.52);
      node.start();node.stop(t+.56);
    }catch{}
    const now=performance.now();
    s.notes.push({i,now});s.notes=s.notes.slice(-5);
    const len=s.notes.length,gap=j=>s.notes.at(-j).now-s.notes.at(-j-1).now;
    const done=s.data.page===0?len>=2&&i>s.notes.at(-2).i:s.data.page===1?len>=4&&gap(1)>gap(2)*1.26&&gap(1)>gap(3)*1.26:len>=4;
    if(done)success('听见你的节奏啦！');
    else hint('刚才的声音  '+s.notes.map(n=>['哆','来','咪','嗦','啦'][n.i]).join(' · '));
  }
  function turn(delta){
    const s=state;
    if(!s.opened||s.data.page+delta<0||s.data.page+delta>2)return;
    endStroke();
    leafCopy.getContext('2d').drawImage(paper,0,0);leafTexture.needsUpdate=true;
    s.data.page+=delta;s.turn=s.time;s.side=delta;
    showPage();hint('第 '+(s.data.page+1)+' 页');persist();
  }
  for(const [selector,side] of [['[data-lesson-prev]',-1],['[data-lesson-next]',1]]){
    const arrow=$(selector);
    arrow.style.touchAction='none';
    arrow.title='轻点或向书中间拖动翻页';
    arrow.onpointerdown=e=>{
      if(!state||arrow.disabled||!e.isPrimary||e.button!==0)return;
      arrow.setPointerCapture(e.pointerId);
      state.fold={x:e.clientX,id:e.pointerId,side,progress:0};
      leafCopy.getContext('2d').drawImage(paper,0,0);leafTexture.needsUpdate=true;
    };
    arrow.onpointermove=e=>{
      const f=state?.fold;if(!f||f.id!==e.pointerId)return;
      f.progress=T.MathUtils.clamp(side*(f.x-e.clientX)/(paper.clientWidth*.63),0,.99);
    };
    arrow.onpointerup=arrow.onpointercancel=e=>{
      const f=state?.fold;if(!f||f.id!==e.pointerId)return;
      state.fold=null;
      if(e.type==='pointerup'&&(f.progress>.29||Math.abs(e.clientX-f.x)<8)){
        turn(side);state.turn-=f.progress/2.35;
      }
    };
  }
  function trace(x,y,start=false){
    const s=state;
    const point=[x,y].map(t=>Math.round(T.MathUtils.clamp(t,0,1)*1000));
    if(start){
      const id=s.color===6?'eraser':s.color?'pens':'pencil';
      if(!s.out.has(id))moveItem(id,true);
      if(s.data.strokes.length>=320||s.size+4>24000){hint('这本写满啦，可以撤销几笔再画。');return;}
      s.stroke=[s.data.page,s.color,...point];s.data.strokes.push(s.stroke);s.size+=4;
      S.draw(ink,s.stroke);
    }else{
      const a=s.stroke;if(!a||s.size+2>24000)return;
      if(Math.hypot(point[0]-a.at(-2),point[1]-a.at(-1))<4)return;
      S.draw(ink,[a[0],a[1],a.at(-2),a.at(-1),...point]);a.push(...point);s.size+=2;
    }
    s.tip=v(.021+(.5-point[0]/1000)*.45,1.066,.51+(.5-point[1]/1000)*.32);
    composite();
  }
  function endStroke(){
    if(!state?.stroke)return;
    const drawn=state.stroke.length>14&&state.color!==6;
    state.stroke=null;state.tip=null;state.pointer=null;
    if(drawn&&state.subject==='art')success('新画作已经放进手记。');
    else{hint('笔迹已记下。');persist();}
  }
  function onPaper(e,start){
    const r=paper.getBoundingClientRect();
    trace((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,start);
  }
  paper.onpointerdown=e=>{
    if(!state||!e.isPrimary||e.button!==0)return;
    endStroke();paper.setPointerCapture(e.pointerId);state.pointer=e.pointerId;
    $('.ls-pad i').hidden=true;onPaper(e,true);
  };
  paper.onpointermove=e=>{if(state?.pointer===e.pointerId)onPaper(e,false);};
  paper.onpointerup=paper.onlostpointercapture=paper.onpointercancel=e=>{if(state?.pointer===e.pointerId)endStroke();};
  paper.onblur=endStroke;
  paper.onkeydown=e=>{
    if(!state||state.pointer!=null)return;
    const s=state,step=e.shiftKey?.05:.014;
    if(e.key===' '||e.key==='Enter'){
      e.preventDefault();if(!e.repeat){if(s.stroke)endStroke();else trace(...s.cursor,true);}
    }else{
      const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!direction)return;
      e.preventDefault();s.cursor=s.cursor.map((n,i)=>T.MathUtils.clamp(n+step*direction[i],0,1));
      if(s.stroke)trace(...s.cursor);
    }
    const dot=$('.ls-pad i');dot.hidden=false;
    dot.style.left=s.cursor[0]*100+'%';dot.style.top=s.cursor[1]*100+'%';
  };
  function badge(id){
    const body=id==='eraser'?'<rect x="5" y="12" width="32" height="18" rx="5" fill="#f2a69c"/><path d="M16 12h14v18H16z" fill="#74c8c2"/>':
      id==='pencil'||id==='pens'?(id==='pencil'?['#ffcc51']:S.palette.slice(1,4)).map((c,i)=>
        '<path d="M-4 11L0 3l4 8v25h-8z" transform="translate('+(id==='pencil'?21:10+i*11)+' 0)" fill="'+c+'"/>').join(''):
      '<rect x="6" y="4" width="29" height="35" rx="4" fill="'+(id==='sketch'?'#fff':'#87c9b1')+'"/><path d="M12 4v34M17 13h13m-13 6h9"/>';
    return '<svg width="36" height="36" viewBox="0 0 42 42" stroke="#4a504a" stroke-linejoin="round" stroke-width="2">'+body+'</svg>';
  }
  function project(point){
    const p=figure.localToWorld(point.clone()).project(camera);
    return [(1+p.x)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2];
  }
  function drag(e){
    const d=state?.drag;
    if(!d||d.pointer!==e.pointerId)return;
    const r=view.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,w=(e.clientY-r.top)/r.height;
    const [bx,by]=project(bag);
    d.moved||=Math.hypot(e.clientX-d.x,e.clientY-d.y)>6;
    if(!d.moved)return;
    view.classList.add('ls-dragging');
    d.out=w<.79&&Math.hypot(e.clientX-r.left-bx,e.clientY-r.top-by-r.height*.035)>Math.max(30,r.height*.09);
    view.classList.toggle('ls-return',!d.out);
    d.pos=v(T.MathUtils.clamp((u-.5)*camera.right*2/figure.scale.x-.08,-.63,.52),
      T.MathUtils.clamp(1.23+(.53-w)*1.35,1.089,1.62),.47);
  }
  view.onpointerdown=e=>{
    const item=e.target.closest('[data-lesson-item]');
    if(!state||!e.isPrimary||e.button!==0||!item&&e.target!==view)return;
    let id=item?.dataset.lessonItem;
    if(!id){
      const r=view.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const [bx,by]=project(bag);
      const scale=r.height*figure.scale.x/(2*camera.top);
      if(Math.hypot(x-bx,y-by-scale*.12)<Math.max(28,scale*.22)){
        id=state.ids.find(key=>!state.out.has(key));
      }else{
        let distance=Infinity;
        for(const key of state.out){
          const [u,w]=project(tools[key].position);
          const dx=x-u,dy=y-w;
          const book=key===state.info.book||key==='sketch';
          const d=Math.hypot(dx/(book?scale*.23:Math.max(16,scale*.08)),dy/Math.max(17,scale*.113));
          if(d<1.3&&d<distance){distance=d;id=key;}
        }
      }
    }
    if(!id||state.packing&&!state.out.has(id))return;
    state.drag={id,x:e.clientX,y:e.clientY,pointer:e.pointerId,pos:tools[id].position.clone()};
    (item||view).setPointerCapture(e.pointerId);
  };
  view.onpointermove=drag;
  view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
    const d=state?.drag;
    if(!d||e.pointerId!==d.pointer)return;
    state.drag=null;view.classList.remove('ls-dragging','ls-return');
    if(e.type==='pointerup')moveItem(d.id,d.moved?d.out:!state.out.has(d.id),d.pos);
  };
  dialog.onclick=e=>{
    const btn=e.target.closest('button'),s=state;if(!btn||!s)return;
    const d=btn.dataset;
    if('classView'in d){
      s.wide=!s.wide;btn.textContent=s.wide?'看课桌':'看全班';
    }
    else if('surface'in d){changeSheet(!s.drawing);arrange();hint(s.drawing?'可以自由画画了。':'回到课本了。');}
    else if('lessonExit'in d){
      endStroke();
      if(!s.out.size){close();return;}
      if(s.packing)s.auto=true;
      s.packing=true;arrange();hint('还剩 '+s.out.size+' 件，收好就能离开。');
    }
    else if('resume'in d){s.packing=s.auto=false;arrange();hint('再翻一页吧。');}
    else if(d.tidy)moveItem(d.tidy,false);
    else if(s.packing&&d.lessonItem&&e.detail===0)moveItem(d.lessonItem,false);
    else if('open'in d)moveItem(s.info.book,true);
    else if(d.lessonItem&&e.detail===0)moveItem(d.lessonItem,!s.out.has(d.lessonItem));
    else if('lessonNext'in d&&e.detail===0)turn(1);
    else if('lessonPrev'in d&&e.detail===0)turn(-1);
    else if(d.lessonColor!=null){
      moveItem(d.lessonTool,true);chooseInk(+d.lessonColor);hint('现在用'+names[s.color]+'。');
    }else if('undo'in d){
      const strokes=s.data.strokes,i=strokes.findLastIndex(a=>a[0]===s.data.page);
      if(i<0)return;
      s.size-=strokes.splice(i,1)[0].length;repaint();hint('已撤销上一笔。');persist();
    }else if(d.note!=null)sound(+d.note);
    else if(d.answer!=null){
      const a=page()[7];
      if(a<0||a===+d.answer){
        success(a<0?'这是你的选择，真好！':'答对啦！');
        if(s.subject==='art'&&s.data.page===2){
          const frame=[2,+d.answer?4:2,24,30,976,30,976,970,24,970,24,30];
          if(s.data.strokes.length<320&&s.size+frame.length<=24000){
            s.data.strokes.push(frame);s.size+=frame.length;S.draw(ink,frame);composite();persist();
          }
        }
      }else hint('再看看书上的图，换个答案试试。');
    }
  };
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();turn(e.key==='PageDown'?1:-1);}
  };
  function setupCamera(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const scale=figure.scale.x,half=(state.wide?Math.max(1.79,3.53*h/w):Math.max(1.34,1.1*h/w))*scale;
    camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half;
    const centre=figure.localToWorld(state.wide?v(0,.96,-.4):v(-.08,1.04,.2));
    camera.position.copy(centre).addScaledVector(v(state.wide?-.046:-.19,.48,1).normalize(),5*scale);
    camera.lookAt(centre);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    lamp.target.position.copy(centre);lamp.position.copy(camera.position);lamp.position.y+=1;
    const pos=figure.localToWorld(bag.clone()).project(camera);
    const node=$('.ls-target');node.style.left=(1+pos.x)*50+'%';node.style.top=(1-pos.y)*50+'%';
  }
  function frame(now){
    const s=state;if(!s)return;
    const previous=s.time;
    const t=s.time=Math.max(0,(now-s.start)/1000),f=s.transfer,drag=s.drag?.moved?s.drag:null;
    if(s.packing&&!f&&!s.drag){
      if(!s.out.size){close();return;}
      if(s.auto)moveItem(s.out.values().next().value,false);
    }
    const writing=!!s.tip;
    let hand=writing?s.tip.clone().add(v(-.045,.07,-.021)):v(-.242,1.122,.333);
    const flip=s.fold?1-s.fold.progress:Math.max(0,1-(t-s.turn)*2.35);
    if(flip&&!s.packing){
      const side=s.fold?.side||s.side;
      fold(1-flip,side);
      hand.set(.021+side*.214*Math.cos(Math.PI*flip),1.1+.22*Math.sin(Math.PI*flip),.416);
    }else leaf.visible=false;
    const active=s.color===6?'eraser':s.color===0?'pencil':'pens';
    for(const id of s.ids){
      const obj=tools[id],pos=points[id],moving=f?.id===id||drag?.id===id;
      obj.visible=s.out.has(id)||moving;
      obj.rotation.set(id==='pencil'||id==='pens'?Math.PI/2:0,0,0);
      obj.scale.setScalar(1);
      obj.position.copy(obj.visible?pos:bag);
      if(moving){
        if(drag?.id===id)obj.position.copy(drag.pos);
        else{
          const a=Math.min(1,(t-f.time)/.54);
          obj.position.lerpVectors(f.from,f.to,a);obj.position.y+=.166*Math.sin(Math.PI*a);
          if(a>=1)s.transfer=null;
        }
        if(!writing)hand.copy(obj.position).add(v(-.013,.049,.018));
      }
      if(writing&&id===active){
        if(id==='eraser')obj.position.copy(s.tip).add(v(0,.014,0));else obj.visible=false;
      }
    }
    if(s.info.book!=='sketch'&&s.out.has(s.info.book)&&s.out.has('sketch')&&f?.id!=='sketch'&&drag?.id!=='sketch'){
      const other=tools[s.drawing?s.info.book:'sketch'];
      other.position.set(.347,1.05,.6);other.scale.setScalar(.38);
    }
    nib.visible=writing&&s.color!==6;
    if(nib.visible){nib.position.copy(s.tip);shafts.forEach((n,i)=>n.visible=i===s.color);}
    const yaw=hand.x*.33;
    bones.spine.rotation.set(writing?.192:.117+.009*Math.sin(t*2.35),yaw,-yaw*.17);
    bones.neck.quaternion.identity();bones.head.rotation.set(.25+.009*Math.cos(t*3),yaw*.37,-.034);
    reach(arms[0],hand,-1);reach(arms[1],v(.258,1.101,.356),1);
    env.expression?.grip(.1,(writing||drag||f) ? .9 : .12);
    env.expression?.(t,.5,0);
    desk.pose();
    window.XiaomanCharacter.tick(model,t,Math.min(.1,Math.max(0,t-previous)),'seat');
    room?.step(t);setupCamera();
    renderer.render(scene,camera);
  }
  function play(action){
    if(state||!Object.hasOwn(S.subjects,action.subject))return false;
    const subject=action.subject,info=S.subjects[subject];
    const stored=action.load(),data=S.valid(stored)?structuredClone(stored):S.fresh();
    const ids=[...new Set([info.book,'pencil','pens','sketch','eraser'])];
    const slot=document.createComment('lesson');
    const drawing=action.load(true);
    $('[data-class-view]').textContent='看全班';
    state={subject,action,info,ids,data,course:data,drawing:false,sketch:S.valid(drawing)?structuredClone(drawing):S.fresh(),out:new Set(),time:0,turn:-1,cursor:[.5,.5],
      size:data.strokes.reduce((n,line)=>n+line.length,0),start:performance.now(),slot,
      parent:figure.parent,position:figure.position.clone(),rotation:figure.quaternion.clone(),
      saved:joints.map(k=>bones[k].quaternion.clone())};
    for(const id of Object.keys(tools)){
      tools[id].visible=false;tools[id].position.copy(bag);
      points[id]=({pencil:v(-.302,1.05,.39),pens:v(.326,1.05,.33),eraser:v(-.32,1.06,.694)})[id]||table;
    }
    view.querySelector('nav').innerHTML=ids.map(id=>'<button data-lesson-item="'+id+'">'+badge(id)+'<b>'+labels[id]+'</b><small></small></button>').join('');
    $('#lesson-heading').textContent=info.name+' · '+info.title;
    $('.ls-cover strong').textContent=info.title;
    $('[data-open]').textContent=(action.items.includes(info.book)?'取出':'借用')+labels[info.book];
    hint('把'+labels[info.book]+'放在桌上，就能翻页写画。');
    arrange();chooseInk(0);
    env.prepare();scene.add(figure,lamp,lamp.target);
    figure.position.set(0,0,0);figure.rotation.set(0,0,0);
    player.sample('Idle',0,0);root.visible=true;desk.enter();room?.enter(subject,data.page);showPage();
    canvas.before(slot);view.prepend(canvas);dialog.showModal();env.resize();
    if(ids.includes(action.item)&&action.items.includes(action.item)){
      moveItem(info.book,true);
      if(action.item!==info.book)moveItem(action.item,true);
    }
    frame(performance.now());return true;
  }
  function close(){
    if(!state)return;
    endStroke();
    const s=state;state=null;dialog.classList.remove('packing');leaf.visible=false;
    view.classList.remove('ls-dragging','ls-return');
    desk.leave();room?.leave();root.visible=false;lamp.removeFromParent();lamp.target.removeFromParent();
    s.parent.add(figure);figure.position.copy(s.position);figure.quaternion.copy(s.rotation);
    joints.forEach((k,i)=>bones[k].quaternion.copy(s.saved[i]));
    env.expression?.grip(0,0);
    s.slot.replaceWith(canvas);dialog.close();env.finish();env.resize();
  }
  return {play,frame,get active(){return !!state},dispose(){
    close();leafTexture.dispose();leaf.geometry.dispose();leaf.material.dispose();room?.dispose();dialog.remove();texture.dispose();surface.material.dispose();surface.geometry.dispose();audio?.close();
  }};
};
