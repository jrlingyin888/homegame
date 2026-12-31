(()=>{
  'use strict';
  const $=s=>document.querySelector(s), face=$('#face'), tiny=$('#tiny'), coach=$('#coach');
  const cn='零一二三四五六七八九十',num=n=>n<11?cn[n]:(n<20?'':cn[Math.floor(n/10)])+'十'+(n%10?cn[n%10]:'');
  const pad=n=>String(n).padStart(2,'0'), H=t=>Math.floor(t/60)%12||12, M=t=>t%60;
  const daypart=h=>h<5?'凌晨':h<9?'早上':h<12?'上午':h<13?'中午':h<18?'下午':'晚上';
  const spoken=t=>num(H(t))+'点'+(M(t)===0?'整':M(t)===30?'半':(M(t)<10?'零':'')+num(M(t))+'分');
  const modulo=t=>(t%720+720)%720,turn=(x,r)=>[Math.sin(x*Math.PI/6)*r,-Math.cos(x*Math.PI/6)*r];
  const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
  const teal='#166860',coral='#d85037';
  function dial(root,mini){
    let svg=circle(0,0,179,mini?teal:'#a46530')+circle(0,0,176,'#efad51')+circle(0,0,171,'#ffe7a3')+
      circle(0,0,168,teal)+circle(0,0,157,'#174943')+circle(0,0,154,'#eabe77')+circle(0,0,150,'#fff9e9');
    for(let i=0;i<60;i++){
      const five=i%5===0;
      if(mini&&!five)continue;
      svg+='<path transform="rotate('+i*6+')" d="M0 -143v'+(five?9:4)+'" stroke="'+(five?'#35665c':'#b5a993')+'" stroke-width="'+(mini?9:five?4:1.9)+'" stroke-linecap="round"/>';
    }
    if(!mini)for(let i=1;i<=12;i++){
      const [x,y]=turn(i,111),[a,b]=turn(i,76);
      svg+='<text x="'+x+'" y="'+(y+10)+'" font-size="29" fill="#214946">'+i+'</text>';
      svg+='<text class="minuteMark" x="'+a+'" y="'+(b+5)+'" font-size="14" fill="#bd503d">'+pad(i*5%60)+'</text>';
    }
    svg+='<g class="hint"></g>';
    const hand=(id,len,w,c)=>'<g class="'+id+'"><path d="M0 13V-'+len+'" stroke="#fff9e9" stroke-width="'+(w+4)+'" stroke-linecap="round"/><path d="M0 13V-'+len+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/></g>';
    svg+=hand('hour',mini?74:59,mini?26:16,teal)+hand('minute',mini?117:91,mini?17:7,coral);
    if(!mini)svg+='<g class="tip"><path d="M-5 -128L0 -138 5 -128Z" fill="#d85037"/></g>';
    const r=mini?19:10;
    root.innerHTML=svg+circle(0,0,r,'#63432e')+circle(0,0,r*.74,'#ffcf61')+circle(-1,-1,r*.33,'#fff2bb');
    for(const n of root.querySelectorAll('.minuteMark'))root.append(n);
    root.setAttribute('viewBox','-180 -180 360 360');
    return t=>{
      root.querySelector('.hour').setAttribute('transform','rotate('+t*.5+')');
      for(const part of root.querySelectorAll('.minute,.tip'))part.setAttribute('transform','rotate('+M(t)*6+')');
    };
  }
  const big=dial(face,false),small=dial(tiny,true);
  // All practice values live on the dial. Never use them for the town clock.
  const tasks=[
    ['早上 8 点，吃早餐',480,420,60],['中午 12 点，吃午饭',0,660,60],['下午 4 点，给猫添水',240,180,60],
    ['早上 7 点半，起床',450,420,30],['下午 4 点半，去浇花',270,240,30],
    ['下午 5 点 15 分，收衣服',315,300,5],['晚上 7 点 45 分，读绘本',465,450,5],
    ['晚上 8 点 05 分，刷牙',485,480,5],['早上 8 点 02 分，收好碗',482,480,1],
    ['早上 9 点，出门啦',540,539,1]
  ];
  let actual,exercise=-1,trial=0,hand=0,done=false,drag=null,explain='',dateKey='',scene,chosen=-1;
  const task=()=>tasks[exercise],value=()=>exercise<0?actual:trial;
  const shortHint=t=>M(t)?'短针在 '+H(t)+' 和 '+(H(t)%12+1)+' 之间，还是 '+H(t)+' 点多。':'短针指着 '+H(t)+'，是 '+H(t)+' 点。';
  const longHint=t=>!M(t)?'长针指向 12，正好是整点。':M(t)===30?'长针指向 6，转了半圈，是半小时。':
    M(t)%5===0?'长针指着 '+M(t)/5+'，每大格 5 分，是 '+M(t)+' 分。':'从 12 顺着数，一小格是 1 分。现在是 '+M(t)+' 分。';
  function mark(angle,r=111){
    const [x,y]=turn(angle,r);
    face.querySelector('.hint').innerHTML='<circle class="pulse" cx="'+x+'" cy="'+y+'" r="18" stroke="#da9d2c" stroke-width="3.4" fill="#ffcb522f"/>';
  }
  function draw(){
    const t=value(),playing=exercise!==-1,step=playing?task()[3]:0;
    document.body.classList.toggle('learning',playing);
    face.classList.toggle('showMins',playing&&step<=5||!playing&&hand===2);
    $('#mode').textContent=playing?task()[0]:'现在几点啦？';
    $('#hours').textContent=H(t);$('#minutes').textContent=pad(M(t));
    $('#daypart').textContent=playing?'练习钟':daypart(Math.floor(actual/60));
    face.setAttribute('aria-label',(playing?'练习钟':'现在')+spoken(t));
    face.querySelector('.hint').replaceChildren();
    big(t);
    $('#practice').hidden=playing;$('#back').hidden=!playing;$('#next').hidden=!playing||!done;
    $('#next').textContent=exercise===tasks.length-1?'学会啦':'再试一个';
    $('#help').hidden=!playing||done;$('.steps').hidden=!playing||done;
    $('#short').setAttribute('aria-pressed',hand===1);$('#long').setAttribute('aria-pressed',hand===2);
    $('#how').textContent=hand===1?'每次拨 1 小时':'每次拨 '+step+' 分';
    coach.textContent=explain;
  }
  function learn(i){
    exercise=i;done=false;drag=null;hand=0;explain='';
    if(i>=0){
      trial=task()[2];hand=task()[3]===60?1:2;
      explain=hand===1?'点一个数字，让短针走过去。':task()[3]===30?'长针走半圈，短针也会跟着走。':
        i===tasks.length-1?'还差一分钟。拨一小格看看。':'试着拖动红色的长针。';
    }
    draw();
    if(i===0)mark(8);
  }
  function check(){
    if(exercise<0)return;
    done=trial===task()[1];
    explain=done?'对啦，'+spoken(trial)+'！'+(task()[3]===30?'短针走到两个数字中间。':''):
       H(trial)!==H(task()[1])?'再看短针，要先指到 '+H(task()[1])+'。':longHint(trial);
    if(!done&&task()[3]!==60)hand=H(trial)===H(task()[1])?2:1;
    draw();
  }
  $('#practice').onclick=()=>learn(0);$('#back').onclick=()=>learn(-1);
  $('#now').onclick=()=>{learn(-1);season(-1)};
  $('#next').onclick=()=>learn(exercise+1===tasks.length?-1:exercise+1);
  $('#help').onclick=()=>{
    const target=task()[1];
    hand=exercise===tasks.length-1&&trial===539?2:H(trial)!==H(target)?1:2;
    explain=trial===539&&target===540?'把长针往前拨一小格，两个针一起动。':hand===1?'点 '+H(target)+'，把短针拨过去。':M(target)%5?'从 12 开始，往右数 '+M(target)+' 小格。':
      !M(target)?'把长针拨到 12。':'长针指到 '+(M(target)/5)+'，就是 '+M(target)+' 分。';
    draw();mark(hand===1?H(target):M(target)/5,M(target)%5&&hand===2?140:111);
  };
  function select(n){
    if(exercise>=0&&!done&&task()[3]===60&&n===2){
      explain='整点时长针指着 12，试着拨短针。';draw();return;
    }
    hand=n;explain=(n===1?shortHint:longHint)(value());draw();
    mark(n===1?H(value()):M(value())/5,n===2?138:111);
  }
  $('#short').onclick=()=>select(1);$('#long').onclick=()=>select(2);
  function increment(sign){
    if(done||exercise===-1)return;
    trial=modulo(trial+sign*(hand===1?60:task()[3]));check();
  }
  $('#nextTick').onclick=()=>increment(1);$('#prevTick').onclick=()=>increment(-1);
  function locationOnDial(e){
    const r=face.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    return {angle:(Math.atan2(x,-y)*30/Math.PI+60)%60,r:360*Math.hypot(x,y)/r.width};
  }
  face.onpointerdown=e=>{
    const p=locationOnDial(e);if(p.r<12||p.r>166||drag)return;
    if(exercise<0){select(p.r<89?1:2);return;}
    if(done)return;
    face.setPointerCapture(e.pointerId);
    const unit=hand===1?60:task()[3];
    drag={id:e.pointerId,angle:p.angle,delta:0,initial:trial,unit,x:e.clientX,y:e.clientY,moved:false};
  };
  face.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;
    const p=locationOnDial(e);if(p.r<12)return;
    drag.moved=true;
    drag.delta+=(p.angle-drag.angle+90)%60-30;drag.angle=p.angle;
    const unit=drag.unit;
    trial=modulo(drag.initial+unit*Math.round(drag.delta*(hand===1?12:1)/unit));
    draw();
  };
  face.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const p=locationOnDial(e);
    if(!drag.moved){
      const h=Math.floor(trial/60);
      const m=Math.round(p.angle/drag.unit)*drag.unit%60;
      const carry=m===0&&M(trial)>30?1:0;
      trial=modulo(hand===1?Math.round(p.angle/5)*60+M(trial):(h+carry)*60+m);
    }
    drag=null;check();
  };
  face.onlostpointercapture=()=>{if(drag){trial=drag.initial;drag=null;draw()}};
  function speak(line){
    const synth=window.speechSynthesis;
    if(!synth)return false;
    const voice=synth.getVoices().find(v=>v.localService&&/^zh[-_](CN|Hans)/i.test(v.lang));
    if(!voice)return false;
    const msg=new SpeechSynthesisUtterance(line);msg.lang=voice.lang;msg.voice=voice;msg.rate=.78;
    synth.cancel();synth.speak(msg);return true;
  }
  window.speechSynthesis?.getVoices();
  $('#listen').onclick=()=>{
    const line=(exercise<0?$('#daypart').textContent:'练习钟上是')+spoken(value())+'。';
    coach.textContent=line;
    speak(line);
  };
  $('#ribbon').onclick=()=>{
    if(exercise===-1){$('#listen').click();return;}
    if(!speak(task()[0]+'。'+explain)&&!done)$('#help').click();
  };
  const seasons=['春','夏','秋','冬'],weather=['花雨','晴天','秋风','小雪'];
  const examples=['摇一摇花树','让'+(window.TownPlayer?.name||'小满')+'打个招呼','吹起落叶','一起堆雪人'];
  let worldSeason,step=0,tipTimer,asleep=false;
  function syncTime(){
    const regional=window.TownTime,env=regional?.environment(Date.now(),regional.config);
    const quiet=chosen===-1&&(env?env.asleep:actual>=21*60||actual<6*60+30);
    if(quiet!==asleep){
      asleep=quiet;
      $('#sceneTip').textContent='';
    }
    $('#play').textContent=asleep?(window.TownPlayer?.name||'小满')+'睡着啦 · 看看手记':
      worldSeason===3?['一起堆雪人','再滚一个小雪球','戴上帽子','重新堆'][step]:examples[worldSeason];
    scene?.time(actual,asleep);
  }
  function season(i){
    chosen=i;const now=new Date();
    worldSeason=i===-1?(window.TownTime?TownTime.environment(Date.now(),TownTime.config).season:Math.floor((now.getMonth()+10)%12/3)):i;
    const j=worldSeason;step=0;
    $('#today').hidden=i===-1;
    $('#seasonName').textContent=(i===-1?(window.TownTime?'季节画册':'小镇天气'):'四季体验')+' · '+seasons[j]+'天 · '+weather[j];
    $('#sceneTip').textContent='';
    $('#seasons').querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',j===k));
    scene?.season(j);syncTime();
  }
  ['spring','summer','fall','winter'].forEach((key,i)=>{
    const b=document.createElement('button');
    b.innerHTML='<svg><use href="#'+key+'"/></svg>'+seasons[i];
    b.style.setProperty('--dye',['#ffe1e9','#ffebaa','#ffdfb4','#daedff'][i]);b.onclick=()=>season(i);
    $('#seasons').append(b);
  });
  $('#today').onclick=()=>season(-1);
  $('#play').onclick=()=>{
    const j=worldSeason;
    if(!asleep){
      if(j===3)step=(step+1)%4;
      syncTime();scene?.play(step);
    }
    $('#sceneTip').textContent=asleep?'小猫趴在床边。早上 '+(window.TownTime?TownTime.hourText(TownTime.environment(Date.now(),TownTime.config).wake):'6 点半')+'，我们一起起床。':['看，花瓣轻轻落下来了。','阳光好暖，出门记得带水。','落叶打着转儿飞下来啦。',['下雪啦，去滚个大雪球吧。','大雪球当身体。','小雪球当脑袋。','胡萝卜鼻子，红围巾，做好啦！'][step]][j];
    clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('#sceneTip').textContent='',3200);
  };
  function tick(){
    const d=new Date(),t=d.getHours()*60+d.getMinutes(),key=d.toDateString();
    if(t===actual&&key===dateKey)return;
    const changed=key!==dateKey;actual=t;dateKey=key;
    small(actual);
    $('#wall').textContent=daypart(d.getHours())+' '+H(t)+':'+pad(M(t));
    $('#date').textContent=(d.getMonth()+1)+'月'+d.getDate()+'日　星期'+'日一二三四五六'[d.getDay()];
    if(changed&&chosen===-1)season(-1);
    else syncTime();
    if(exercise<0){hand=0;explain='';draw();}
  }
  try{scene=window.gardenClock()}catch(err){console.error(err);$('#unavailable').hidden=false;$('#play').hidden=true}
  tick();setInterval(tick,1000);document.addEventListener('visibilitychange',tick);
})();
