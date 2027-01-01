// The animated activity borrows the town canvas for the whole encounter.
// An action completes on its final frame, never on a detached timer.
window.makeSchoolAid=function(env){
  'use strict';
  const {figure,canvas}=env;
  const panel=document.createElement('dialog');
  panel.id='aid';panel.setAttribute('aria-labelledby','aid-title');
  panel.innerHTML='<div class="aid-view">'+
    '<header><b id="aid-title"></b><button data-aid="switch"></button><button data-aid="exit"></button></header>'+
    '<button class="aid-target" hidden></button><span class="aid-heart" hidden>♥</span></div>'+
    '<footer><div class="aid-speech"><button data-aid="listen" aria-label="听一听">♪</button>'+
    '<p role="status"></p></div><nav></nav></footer>';
  document.body.append(panel);
  const $=sel=>panel.querySelector(sel),view=$('.aid-view'),hot=$('.aid-target'),heart=$('.aid-heart');
  const other=$('[data-aid=switch]'),exit=$('[data-aid=exit]'),hint=$('p'),nav=$('nav');
  let s,stage,drag;
  const patch='<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-27 50 50)">'+
    '<rect x="5" y="28" width="90" height="44" rx="20" stroke="#884c32" stroke-width="4" fill="#ffdb83"/>'+
    '<path d="M50 63C22 45 44 31 50 44C60 30 79 45 50 63" fill="#db5844"/>'+
    '<path d="M20 46v1m7 7v1m51-9v1m-7 7v1" stroke="#ba723c" stroke-width="5" stroke-linecap="round"/></g></svg>';
  const drawings={patch,
    gauze:'<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#47756f" stroke-width="3">'+
      '<g transform="rotate(-8 50 50)"><rect x="13" y="12" width="74" height="76" rx="6" fill="#e5f9f6"/>'+
      '<rect x="23" y="22" width="54" height="56" rx="2" fill="white"/>'+
      '<path d="M32 30v40m9-40v40m9-40v40m9-40v40m9-40v40M30 33h40m-40 9h40m-40 9h40m-40 9h40m-40 9h40" stroke="#b2d3d1" stroke-width="2"/></g></svg>',
    roll:'<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#895635" stroke-width="3">'+
      '<path fill="#fff6e0" d="M12 36Q14 11 33 13L63 20Q80 25 77 52L73 70L89 80L55 92L21 77Q5 65 12 36Z"/>'+
      '<ellipse cx="58" cy="48" rx="21" ry="29" fill="#ffdfa4"/><ellipse cx="58" cy="48" rx="9" ry="14" fill="white"/>'+
      '<path stroke="#d4ac76" d="M19 34l13 4M18 43l13 4M17 52l13 4M19 62l13 4"/></svg>'};
  const icon=id=>drawings[id]||(id?Packing.picture(id):'');
  function materials(){
    button('roll','卷绷带','roll',true);
    button('patch','练习贴','patch',true);
    button('gauze','纱布包','gauze',true);
  }
  function tell(text){
    hint.textContent=text;s.action.say(text);
  }
  function button(id,text,img='',movable=false){
    const b=document.createElement('button');b.dataset.aid=id;
    if(movable)b.dataset.carry=id;
    b.innerHTML=icon(img);b.append(text);nav.append(b);
  }
  function point(target,id,title){
    s.target=target;hot.hidden=false;
    if(s.anchors)pin(hot,s.anchors[target]);
    hot.classList.toggle('drop',!id);
    hot.disabled=!id;hot.dataset.aid=id;
    hot.setAttribute('aria-label',title);hot.textContent=id?'↓':'◎';
  }
  function reset(id){
    if(drag)cancelDrag();
    s.step=panel.dataset.step=id;
    hot.hidden=heart.hidden=true;s.target=null;
    nav.replaceChildren();
  }
  function move(clip,seconds,next,text){
    reset(clip);
    s.anim={clip,seconds:s.reduced?.12:seconds,next,start:s.time};
    tell(text);
  }
  function show(step){
    reset(step);
    const name=TownPlayer.name;
    switch(step){
      case 'notice':
        tell('朵朵摔倒了。球滚远了，点朵朵走近看看。');
        point('friend','near','走到朵朵身边');button('near','走近看看');break;
      case 'call':
        tell('朵朵说：“我的膝盖好疼。” 快叫老师来！');
        point('teacher','call','招手叫老师');button('call','老师，请帮忙！');break;
      case 'place':
        tell('老师问：“你们在哪里？” 看看脚下的跑道。');
        button('room','在教室');button('field','在操场！');break;
      case 'bag':
        if(s.packed){
          tell('老师说：“我来照顾朵朵。能把医疗包递给我吗？”');
          point('me','bag','打开我的书包');button('bag','打开我的书包');
        }else{
          tell('没带医疗包也没关系。老师带了学校的备用包。');
          point('teacher','borrow','请老师拿备用包');button('borrow','用老师的医疗包','firstaid');
        }
        break;
      case 'items':{
        tell('把医疗包拖给老师，或点一下医疗包。');
        point('teacher','','把医疗包给老师');
        const choices=s.action.items.filter(i=>i!=='firstaid').slice(0,2);
        choices.splice(1,0,'firstaid');
        for(const id of choices)button(id,Packing.labels[id],id,true);
        break;
      }
      case 'comfort':
        tell('老师在照顾朵朵。蹲下来，和朵朵说句话吧。');
        point('friend','here','蹲下来陪朵朵');button('here','我陪着你');button('stay','慢慢来，别着急');break;
      case 'open':
        tell(s.packed?'老师说：“今天用你的医疗包，在玩具熊身上练习。”':'老师借给你一个医疗包。点桌上的小白包，帮玩具熊做练习。');
        point('kit','open','打开桌上的医疗包');button('open',s.packed?'打开我的医疗包':'借用老师的医疗包','firstaid');break;
      case 'tools':
        tell('先认一认。把方方的白色纱布包放到桌上。');
        point('desk','','把纱布包放在桌上');materials();break;
      case 'pick':
        tell('找找带爱心的练习贴，拖到小熊的爪子上。点一下也可以。');
        point('bear','','小熊的爪子');materials();break;
      case 'quiz':
        tell('小熊挥挥爪子！如果同学摔倒了，先请谁来帮忙？');
        button('teacher','请老师来');button('toy','找玩具熊');break;
      case 'end':{
        const lesson=s.mode==='class';
        const entry=lesson?'我在急救课上给玩具熊贴了练习贴，学会了先找老师。':
          (s.mode==='practice'?'操场演练：':'')+'我在操场看见朵朵摔倒了，叫来老师，'+
          (s.packed?'递上医疗包，':'请老师用备用包，')+'蹲下陪着她。';
        s.action.finish(entry);
        tell(lesson?'老师说：“说清在哪里、发生了什么。你学会啦！”':
          '朵朵说：“谢谢你，'+name+'！有你陪着，我安心多了。”');
        heart.hidden=false;
        other.hidden=true;exit.textContent='返回';
        button('exit',lesson?'下课啦':'交给老师');button('switch',lesson?'去操场演练':'上急救课');break;
      }
    }
  }
  function start(mode){
    s.mode=panel.dataset.mode=mode;
    s.anim=null;
    s.m={fall:0,walk:0,wave:0,arrive:0,pass:0,care:0,unzip:0,sort:0,stick:0,answer:0};
    const lesson=mode==='class',real=mode==='event';
    $('#aid-title').textContent=lesson?'保健室 · 急救课':real?'大操场 · 课间':'操场演练';
    other.hidden=real;other.textContent=lesson?'操场演练':'上急救课';
    exit.textContent=real?'交给老师':lesson?'下课':'返回';
    if(lesson)show('open');
    else move('fall',2.08,'notice',real?'下课啦！朵朵正在追球。':'来练习一下，看到小伙伴摔倒怎么办？');
  }
  function choose(id){
    if(!s||!id)return;
    if(id==='exit'){close();return;}
    if(id==='listen'){s.action.say(hint.textContent+'。'+Array.from(nav.children,b=>b.innerText).join('。'),true);return;}
    if(id==='switch'){start(s.mode==='class'?'practice':'class');return;}
    if(s.anim)return;
    if(s.step==='items'&&id!=='firstaid')return tell('这是'+Packing.labels[id]+'。找找有绿色圆圈的白色小包。');
    if(s.step==='tools'&&id!=='gauze')return tell((id==='roll'?'这是卷起来的绷带。':'这是爱心练习贴。')+'再找找正方形的纱布包。');
    if(s.step==='pick'&&id!=='patch')return tell((id==='roll'?'这是卷起来的绷带。':'这是纱布包。')+'找找有爱心的练习贴。');
    switch(id){
      case 'near':move('walk',1.34,'call',TownPlayer.name+'走到朵朵身边。');break;
      case 'call':move('wave',1.08,'place','老师，朵朵摔倒了！');break;
      case 'room':tell('这里有足球和跑道。再看看，是在哪里呢？');break;
      case 'field':move('arrive',1.53,'bag','老师，我们在操场的跑道上！');break;
      case 'bag':show('items');break;
      case 'firstaid':case 'borrow':
        move('pass',2.42,'comfort',s.packed?'老师，给你医疗包！':'老师打开了学校的备用包。');break;
      case 'here':case 'stay':
        move('care',2.15,'end',id==='here'?'朵朵，我在这里陪着你。':'慢慢来，别着急，我陪你。');break;
      case 'open':move('unzip',.94,'tools','打开小白包，看看练习用品。');break;
      case 'gauze':move('sort',1.44,'pick','找到了，纱布包放在桌上。');break;
      case 'patch':move('stick',1.64,'quiz','轻轻一贴，小熊戴上了一颗爱心。');break;
      case 'toy':tell('小熊是练习用的。找一位信得过的大人吧。');break;
      case 'teacher':move('answer',1.12,'end','老师，请来操场帮忙，有同学摔倒了！');break;
    }
  }
  function cancelDrag(){
    drag.ghost.remove();drag=null;hot.classList.remove('over');
  }
  function overTarget(e){
    const r=hot.getBoundingClientRect();
    return Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<Math.max(60,r.width);
  }
  nav.onpointerdown=e=>{
    const b=e.target.closest('[data-carry]');
    if(!b||drag||e.button!==0)return;
    b.setPointerCapture(e.pointerId);
    const ghost=document.createElement('div');ghost.className='aid-ghost';ghost.innerHTML=icon(b.dataset.carry);
    ghost.hidden=true;panel.append(ghost);
    drag={id:e.pointerId,item:b.dataset.carry,x:e.clientX,y:e.clientY,ghost};
  };
  nav.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {ghost,x,y}=drag;
    if(Math.hypot(e.clientX-x,e.clientY-y)<8&&ghost.hidden)return;
    ghost.hidden=false;ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
    hot.classList.toggle('over',overTarget(e));
  };
  nav.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {item,ghost}=drag,drop=!ghost.hidden;
    cancelDrag();
    if(drop){
      // Suppress only the synthetic click following this drag.
      const button=e.target.closest('button'),ignore=e=>e.stopPropagation();
      button.addEventListener('click',ignore,{once:true});
      setTimeout(()=>button.removeEventListener('click',ignore),80);
      if(overTarget(e))choose(item);else tell('对准发光的圆圈松手，也可以直接点一下物品。');
    }
  };
  nav.onpointercancel=()=>{if(drag)cancelDrag();};
  panel.onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.aid);};
  panel.oncancel=e=>{e.preventDefault();close();};
  panel.onkeydown=e=>e.stopPropagation();
  function pin(element,[x,y]){
    element.style.left=Math.round(x*view.clientWidth)+'px';
    element.style.top=Math.max(74,Math.round(y*view.clientHeight))+'px';
  }
  function frame(now){
    if(!s)return;
    s.dt=Math.min(.108,Math.max(0,(now-s.last)/1000));s.last=now;
    s.time+=s.dt;s.t=s.reduced?0:s.time;
    if(s.anim){
      const {clip,start,seconds,next}=s.anim;
      s.m[clip]=Math.min(1,(s.time-start)/seconds);
      if(s.m[clip]===1){s.anim=null;show(next);}
    }
    const anchors=s.anchors=stage.draw(s);
    if(s.target)pin(hot,anchors[s.target]);
    if(!heart.hidden){
      const [x,y]=anchors[s.mode==='class'?'bear':'friend'];pin(heart,s.mode==='class'?[x+.07,y-.11]:[x,Math.max(.16,y-.21)]);
    }
  }
  function play(action){
    stage??=window.makeAidStage(env);
    const slot=document.createComment('school-aid'),parent=figure.parent;
    s={action,slot,parent,position:figure.position.clone(),rotation:figure.quaternion.clone(),scale:figure.scale.clone(),
      packed:action.items.includes('firstaid'),time:0,last:performance.now(),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
    env.prepare();stage.scene.add(figure);figure.scale.setScalar(1);
    canvas.before(slot);view.prepend(canvas);panel.showModal();env.resize();
    start(action.mode);frame(s.last);
  }
  function close(){
    if(!s)return;
    if(drag)cancelDrag();
    const old=s;s=null;
    window.speechSynthesis?.cancel();
    stage.clearPose();old.parent.add(figure);figure.position.copy(old.position);figure.quaternion.copy(old.rotation);figure.scale.copy(old.scale);
    old.slot.replaceWith(canvas);panel.close();env.finish();env.resize();old.action.leave();
  }
  return {play,frame,get active(){return !!s;},dispose(){close();stage?.dispose();panel.remove();}};
};
