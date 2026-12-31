(function(){
'use strict';
const booths=[
  ['ring','幸运套圈','瞄准小动物脚下的圆台，松手抛圈。','我来标出圈落下时的小圆台。'],
  ['basket','欢乐投篮','对准移动的篮筐，松手投篮。记得向前瞄一点。','我来画出篮球飞过的路线。'],
  ['darts','飞镖打气球','看准晃动的气球，点一下投飞镖。','我帮你把气球的线拉紧些。'],
  ['mole','打地鼠','等地鼠探出头再敲它。第一次敲下去才开始计时。','我来帮你盯着地鼠，多留一点时间。'],
  ['fish','池塘捞鱼','拖动网兜，松手捞鱼。试试一次捞两条。','一起撑网，网兜会更大。'],
  ['memory','记忆翻牌','翻开两张一样的卡片，找齐六对小伙伴。','见过的搭档藏在哪儿，我会悄悄提醒你。']
];
const list=booths.map(([id,name])=>({id,name}));
const W=720,H=440,pi=Math.PI,tau=2*pi,{sin,cos}=Math;
const colors=['#ef6a57','#ffc748','#29b9a5','#f4799d','#609adf','#9a80d7'];
const gold='#ffc748',teal='#167875',red='#db554b',cream='#fff9e8',brown='#5a392f';
const limit=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<r;
const pick=n=>Math.floor(Math.random()*n);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function open({id,friend,score,close,canStart}={}){
  if(document.getElementById('fair-game')?.open)return;
  const dialog=document.createElement('dialog');
  dialog.id='fair-game';dialog.setAttribute('aria-labelledby','fair-title');
  dialog.innerHTML='<div class="fair-banner"></div><header><div class="fair-brand"><svg aria-hidden="true" viewBox="0 0 60 60"><path fill="#f5b54c" d="M28 2h3v18h-3zM31 2l17 6-17 5z"/><path fill="#fff8de" d="M10 29h40v25H10z"/><path fill="#ea6253" d="M5 30L30 12l25 18q-5 10-10 0-5 10-10 0-5 10-10 0-5 10-10 0-5 10-10 0M10 33h6v20h-6zM44 33h6v20h-6z"/><path fill="#ffdc78" d="M15 30l15-18-5 18q-5 10-10 0M35 30l-5-18 15 18q-5 10-10 0"/><path fill="#227368" d="M20 54V44a10 10 0 0120 0v10zM5 52h50v5H5z"/></svg><div><strong id="fair-title"></strong><small id="fair-sub"></small></div></div><button id="fair-close">离开摊位</button></header>'+
    '<main aria-label="选择摊位"></main><section hidden><div class="fair-board"><div class="fair-score"><output id="fair-points" aria-live="polite"></output><span id="fair-left"></span><button id="fair-pause">暂停</button></div>'+
    '<canvas id="fair-canvas" tabindex="0" width="1440" height="880" aria-describedby="fair-guide"></canvas>'+
    '<div class="fair-result" hidden><strong id="fair-award"></strong><span id="fair-total"></span><button id="fair-again">再玩一次</button></div></div>'+
    '<footer><button id="fair-pick">换个摊位</button><span id="fair-guide"></span><button id="fair-reset">重新开始</button></footer></section>';
  document.body.append(dialog);
  const $=selector=>dialog.querySelector(selector),title=$('#fair-title'),sub=$('#fair-sub'),menu=$('main'),stage=$('section'),
    board=$('#fair-canvas'),ctx=board.getContext('2d'),award=$('.fair-result'),again=$('#fair-again'),pause=$('#fair-pause');
  const partner=typeof friend==='string'?friend.trim():'',best=new Map(),quiet=reduced();
  const guide=$('#fair-guide'),output=$('#fair-points'),remaining=$('#fair-left');
  let game=null,raf=0,last=0,pointer=null,aim=null,keyboard=false,particles=[];
  ctx.scale(2,2);ctx.lineCap='round';ctx.lineJoin='round';

  function paint(fill,stroke,width){
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  }
  function oval(x,y,w,h,c,stroke=null,l=3){
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);paint(c,stroke,l);
  }
  function rect(x,y,w,h,r,c,stroke=null,l=3){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);paint(c,stroke,l);
  }
  function line(c,w,...v){
    ctx.beginPath();ctx.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1]);
    paint(null,c,w);
  }
  function poly(c,...v){
    ctx.beginPath();ctx.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1]);
    ctx.closePath();paint(c);
  }
  function local(x,y,s,a,draw){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,s);draw();ctx.restore();
  }
  function star(x,y,r,c,angle=0){
    const coords=[];
    for(let i=0;i<10;i++){const a=angle+i*pi/5,d=i%2?r*.54:r;coords.push(x+sin(a)*d,y-cos(a)*d)}
    poly(c,...coords);
  }
  function label(x,y,s,c,size=26){
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillStyle=c;ctx.fillText(s,x,y);
  }
  function gradient(a,b){
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  }
  function bunting(){
    ctx.beginPath();ctx.moveTo(0,-6);ctx.quadraticCurveTo(W/2,71,W,-6);paint(null,'#86533a',3);
    for(let i=0;i<15;i++){
      const x=24+i*48,y=-6+154*x/W*(1-x/W);
      poly(colors[i%6],x-17,y,x+17,y,x+4,y+25);
    }
  }
  function field(){
    gradient('#9be0ec','#fff1b4');
    for(const [x,y] of [[41,76],[605,92],[294,159]]){
      oval(x,y,75,17,cream);oval(x-22,y-9,24,28,cream);oval(x+16,y-8,21,19,cream);
    }
    for(let i=0;i<8;i++)oval(i*110,218,113,68+22*sin(i*4),'#75ba86');
    rect(0,193,W,252,0,'#c5e69a');
    for(let i=0;i<30;i++){
      const x=(i*223)%W,y=208+(i*157)%220;
      oval(x,y,9,3,'#97cc7e');if(i%3===0)star(x,y-5,7,cream);
    }
    bunting();
  }
  // Six plush characters double as the paper card illustrations.
  function toy(x,y,kind,s=1){
    local(x,y,s,0,()=>{
      const c=['#f4bb75','#fff6dd','#f6989a','#9dda85','#b99cdc','#ef8d57'][kind];
      for(const k of [-1,1]){
        if(kind===1){oval(k*15,-27,10,23,c);oval(k*15,-32,5,13,'#ffbfc3')}
        else if(kind===5){poly(c,k*8,-17,k*32,-33,k*30,0);poly('#fcbd9c',k*19,-17,k*29,-26,k*27,-7)}
        else{oval(k*22,-18,12,13,c);oval(k*22,-19,7,7,kind===3?cream:'#e6937a')}
      }
      oval(0,0,34,28,c);oval(0,12,21,12,'#fff1ce');
      for(const k of [-1,1]){
        oval(k*13,-2,3.7,5,brown);oval(k*14,-4,1.2,1.3,'#fff');
        oval(k*22,6,5.6,3,'#ef837b');
      }
      if(kind===2){oval(0,10,11,7,'#ec9184');for(const k of [-1,1])oval(k*4,10,2,3,brown)}
      else{oval(0,6,4,3,brown);line(brown,2,-5,12,0,15,5,12)}
    });
  }
  function ball(x,y,r){
    local(x,y,r/32,0,()=>{
      oval(0,0,32,32,'#f8934a','#9b492f',3);
      line('#98442a',3,-30,0,30,0);line('#98442a',3,0,-30,0,30);
      for(const k of [-1,1]){
        ctx.beginPath();ctx.moveTo(19*k,-24);ctx.quadraticCurveTo(4*k,0,19*k,24);paint(null,'#98442a',3);
      }
      oval(-8,-15,5,3,'#ffcd86');
    });
  }
  function balloon(x,y,c){
    line('#795542',2,x,y+31,x+4,y+47,x-5,y+57);
    poly(c,x,y+23,x-8,y+39,x+8,y+39);
    oval(x,y,34,38,c,'#fff7ef',2);oval(x-12,y-16,8,12,'#fff8eaab');
    line('#ffffff77',3,x+14,y+24,x+21,y+17);
  }
  function fish(x,y,i,a){
    local(x,y,i%3===0?.88:1,a,()=>{
      const c=['#f47342','#ffbf32','#fe8e85','#faf0d5','#51a984'][i%5];
      poly(c,-21,0,-44,-18,-40,4,-44,16);
      oval(0,0,31,17,c);oval(-8,-6,15,6,'#fff6deaa');
      oval(16,-3,6,6,cream);oval(18,-3,3.6,3.6,brown);
      oval(0,9,9,4,'#cc5a3e80');
    });
  }
  function ring(x,y,r,c,h=.42){oval(x,y,r,r*h,null,c,8);oval(x,y-1,r-1,r*h-1,null,'#ffffffaa',2)}
  function pointerMark(p,r=23){
    oval(p.x,p.y,r,r,null,teal,3);
    for(const k of [-1,1]){
      line(cream,4,p.x+k*(r-6),p.y,p.x+k*(r+6),p.y);
      line(cream,4,p.x,p.y+k*(r-6),p.x,p.y+k*(r+6));
    }
  }
  function net(x,y,r){
    line('#ab6049',15,x+r*.69,y+r*.69,x+98,y+122);line('#f4a66b',5,x+r*.69,y+r*.69,x+98,y+122);
    oval(x,y,r,r,'#ffffff62',red,6);
    for(let i=-2;i<=2;i++){
      const n=i*r*.31,d=Math.sqrt(r*r-n*n);
      line('#ffffff99',2,x+n,y-d,x+n,y+d);line('#ffffff99',2,x-d,y+n,x+d,y+n);
    }
  }
  function glints(x,y){
    for(const k of [-1,1])star(x+k*40,y-30,11,gold,k*.28);
  }
  function tokens(id,t,still=false){
    if(id==='mole')return Array.from({length:9},(_,i)=>({x:139+i%3*221,y:112+Math.floor(i/3)*124}));
    if(id==='memory')return Array.from({length:12},(_,i)=>({x:119+i%4*161,y:83+Math.floor(i/4)*137}));
    if(id==='ring')return Array.from({length:6},(_,i)=>({x:132+228*(i%3)+sin(t*1.56+i*1.45)*55,y:161+Math.floor(i/3)*154}));
    if(id==='darts')return Array.from({length:15},(_,i)=>{
      const d=partner?.55:1;
      return {x:87+i%5*137+sin(t*1.76+i)*33*d,y:82+Math.floor(i/5)*127+cos(t*2.22+i)*17*d};
    });
    if(id==='fish')return Array.from({length:10},(_,i)=>{
      const u=t*(53+i*2.82)+129*i+81;
      const phase=u%1236;
      return {x:51+(phase>618?1236-phase:phase),y:73+(i%4)*95+sin(i*1.16+t*1.787)*29,a:(phase>618?pi:0)+.173*cos(i+t*1.787)};
    });
    return [{x:360+sin(t*1.23)*(still?0:175),y:156}];
  }

  function make(id){
    const tries={ring:8,basket:6,darts:10,mole:10,fish:6,memory:12}[id];
    const deck=Array.from({length:12},(_,i)=>i%6);
    for(let i=deck.length-1;i>0;i--){const j=pick(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
    return {id,t:0,tries,left:tries,hits:0,taken:new Set(),seen:new Set(),deck,first:null,
      shot:null,hole:4,born:-.5,started:false,paused:false,ended:false,finishAt:null};
  }
  function draw(g,preview=false){
    const {id,t,taken,shot}=g,targets=tokens(id,t,preview);
    const a=preview?null:aim;
    const u=shot?limit((t-shot.start)/shot.duration,0,1):0;
    ctx.save();
    if(id==='ring'){
      gradient('#fde5b6','#f4a566');
      for(let i=0;i<20;i++)rect(i*39,0,4,H,0,'#ffedc866');
      for(const y of [166,320]){
        rect(0,y-14,W,49,0,'#ac6740');rect(0,y-24,W,40,0,'#ffc884');
        rect(0,y+16,W,6,0,cream);
      }
      bunting();
      targets.forEach(({x,y},i)=>{
        oval(x,y,52,13,'#90563944');oval(x,y-5,47,13,teal);
        oval(x,y-9,47,11,'#91dec1');toy(x,y-42,i,1.26);
        if(taken.has(i)){ring(x,y-9,51,red,.287);glints(x,y-54)}
        else if(partner&&!preview){
          const dest=tokens(id,t+.607)[i];
          oval(dest.x,dest.y,41,13,null,cream,3);
        }
      });
      if(a&&!shot)ring(a.x,a.y,48,cream,.35);
      if(shot)ring(360+(shot.x-360)*u,399+(shot.y-399)*u-104*sin(pi*u),68-u*20,red,.32+.211*sin(pi*u));
      else ring(360,403,68,red,.326);
    }else if(id==='basket'){
      field();
      const {x,y}=targets[0];
      rect(0,235,W,210,0,'#eaad79');
      for(let j=0;j<16;j++)rect(j*46,235,2,210,0,'#ce9164');
      oval(360,261,215,51,null,cream,5);
      rect(x-11,99,22,155,6,'#4b8780');rect(x-105,y-116,210,124,15,cream,teal,9);
      rect(x-48,y-68,96,59,1,null,red,5);
      for(let i=-2;i<=2;i++){
        line(cream,4,x+i*27,y,x+i*19,y+67);
        line(cream,4,x+i*27,y,x-i*19,y+67);
      }
      oval(x,y+65,38,8,null,cream,4);oval(x,y,64,13,null,red,8);
      if(partner&&a&&!shot){
        for(let j=1;j<=10;j++){
          const p=j/10;
          oval(360+(a.x-360)*p,379-223*p-162*sin(pi*p),5,5,cream);
        }
      }
      if(shot)ball(360+(shot.x-360)*u,379-223*u-162*sin(pi*u),39-17*u);
      else ball(360,379,39);
      if(a&&!shot)pointerMark({x:a.x,y:156},23);
    }else if(id==='darts'){
      gradient('#796697','#544f86');
      for(let i=0;i<60;i++)star((i*173)%W,(i*97)%H,4+i%6,'#fff8eb52');
      targets.forEach(({x,y},i)=>{if(!taken.has(i))balloon(x,y,colors[(i+i%3)%6])});
      if(shot){
        const x=360+(shot.x-360)*u,y=440+(shot.y-440)*u;
        line(cream,6,x,y,x-13,y+34);poly(gold,x-14,y+21,x-27,y+42,x-13,y+39,x-2,y+52,x-3,y+24);
      }
    }else if(id==='mole'){
      field();rect(0,46,W,H,38,'#9dcd76');
      targets.forEach(({x,y},i)=>{
        oval(x,y+23,85,34,'#b4df8d');oval(x,y+18,81,33,'#d6a563');
        oval(x,y+16,72,26,'#674031');
        if(i===g.hole||preview&&i%4===0){
          const rise=limit((t-g.born)*7,0,1);
          ctx.save();ctx.beginPath();ctx.rect(x-73,y-78,146,112);ctx.clip();
          const z=y+93-106*rise;
          oval(x,z+18,56,57,'#a56945');
          for(const k of [-1,1]){
            oval(x+k*19,z,5,6,brown);oval(x+k*32,z+6,9,5,'#eb957e');
            oval(x+k*45,z+36,17,14,'#e8bf8f');
          }
          oval(x,z+20,22,17,'#f3cfa5');oval(x,z+11,11,8,brown);
          rect(x-7,z+24,14,13,3,cream);line(brown,2,x,z+24,x,z+36);
          ctx.restore();
          if(g.started&&!shot){
            const w=limit(1-(t-g.born)/moleTime(),0,1);
            rect(x-58,y+55,w*116,7,3,cream);
          }
        }
      });
      if(shot&&shot.hit){
        local(shot.x,shot.y-26,1,-.66+sin(u*pi)*.82,()=>{
          rect(-8,-3,16,106,5,'#bc7b4d');rect(-48,-20,96,42,9,red);
          rect(-53,-27,16,56,5,gold);rect(37,-27,16,56,5,gold);
        });
      }
    }else if(id==='fish'){
      gradient('#52c8ca','#97dfdf');
      for(let i=0;i<25;i++){
        const x=(i*91)%W,y=(i*57)%H;
        oval(x,y,6+i%9,3+i%5,null,'#dffbff72',2);
      }
      for(const [x,y] of [[3,275],[644,16],[709,332],[91,17]]){
        oval(x,y,61,36,'#44a371');line('#91cc80',3,x-52,y+6,x+46,y-11);
        for(let i=0;i<6;i++)oval(x+16*cos(i*tau/6),y+12*sin(i*tau/6),11,10,'#ffeee4');
        oval(x,y,11,9,gold);
      }
      targets.forEach(({x,y,a},i)=>{if(!taken.has(i))fish(x,y,i,a)});
      const radius=netSize();
      if(shot)net(shot.x,shot.y-40*u,radius*(1-u*.24));
      else net(a?.x??355,a?.y??353,radius);
    }else{
      gradient('#a9dcd1','#67b4a2');
      targets.forEach(({x,y},i)=>{
        const flipped=i===g.first||shot?.second===i||taken.has(i)||preview&&(i===5||i===9);
        const known=partner&&g.first!==null&&g.seen.has(i)&&g.deck[g.first]===g.deck[i];
        const turn=shot?.second===i?Math.min(1,u*6):1;
        local(x,y,1,0,()=>{
          ctx.scale(.18+.82*turn,1);
          rect(-68,-58,136,121,16,'#15574c50');
          rect(-68,-63,136,120,16,flipped?cream:'#417999',known?gold:cream,5);
          if(flipped){
            toy(0,3,g.deck[i],1.14);
            if(taken.has(i))star(49,-43,11,gold);
          }else{
            rect(-57,-52,114,98,10,null,'#80b7cb',2);
            star(0,-3,32,'#f7d475',-.12);star(0,-3,16,cream,-.12);
            if(known)glints(0,0);
          }
        });
      });
    }
    if(!preview){
      if(a&&!shot&&(keyboard||id==='darts')&&!['ring','fish','basket'].includes(id))pointerMark(a);
      particles.forEach(f=>{
        const age=t-f.t;
        if(age<0||age>.725)return;
        ctx.globalAlpha=1-age/.725;
        if(!quiet&&f.good)for(let i=0;i<9;i++){
          const a=i*tau/9,r=19+114*age;
          star(f.x+r*sin(a),f.y+r*cos(a)+94*age*age-54*age,8,colors[i%6],age*5);
        }
        const x=limit(f.x,66,654),y=limit(f.y-28-51*age,31,403);
        rect(x-48,y-20,96,40,19,f.good?teal:'#834d42');
        label(x,y,f.good?'+'+f.points:'差一点',cream,24);
        ctx.globalAlpha=1;
      });
    }
    ctx.restore();
  }
  function moleTime(){return partner?2.54:1.87}
  function netSize(){return partner?83:65}
  function stats(){
    output.textContent=game.hits+' 分';
    remaining.textContent='还剩 '+game.left+(game.id==='memory'?' 组机会':' 次机会');
    dialog.dataset.points=String(game.hits);
    dialog.dataset.left=String(game.left);
  }
  function launch(p){
    const g=game;
    if(!g||g.paused||g.ended||g.shot||g.finishAt!==null)return;
    const {id,t}=g,targets=tokens(id,t);
    const shot={x:p.x,y:p.y,start:t,duration:.211};
    if(id==='memory'){
      const i=targets.findIndex(({x,y})=>Math.abs(p.x-x)<=72&&Math.abs(p.y-y)<=62);
      if(i<0||g.taken.has(i)||g.first===i)return;
      g.seen.add(i);
      if(g.first===null){g.first=i;draw(g);return}
      shot.second=i;shot.duration=.678;
    }else if(id==='ring'){
      // Track the moving pedestal while the hoop is in the air.
      const row=targets.find(q=>p.y>q.y-106&&p.y<q.y+44);
      shot.y=row?.y??p.y;shot.duration=.607;
    }else if(id==='basket'){
      shot.y=156;shot.duration=.653;
    }else if(id==='darts'){
      shot.duration=.103;
    }else if(id==='mole'){
      g.started=true;
      const mole=targets[g.hole];
      shot.hit=t-g.born>.085&&near(p,mole,74);shot.duration=.266;
    }else if(id==='fish'){
      shot.duration=.234;
    }
    g.shot=shot;
  }
  function resolve(g){
    const {id,shot}=g;
    const targets=tokens(id,shot.start+shot.duration);
    let points=0;
    if(id==='mole'){
      points=shot.hit?1:0;
      g.hole=(g.hole+1+pick(8))%9;g.born=g.t;
    }else if(id==='memory'){
      if(g.deck[g.first]===g.deck[shot.second]){
        g.taken.add(g.first);g.taken.add(shot.second);points=1;
      }
      g.first=null;
    }else if(id==='basket'){
      // At rim height on the descending arc, the ball must fit the opening.
      points=Math.abs(shot.x-targets[0].x)<=47?1:0;
    }else{
      const range=id==='ring'?51:id==='darts'?40:netSize();
      const where=id==='fish'?tokens(id,shot.start):targets;
      where.forEach((target,i)=>{
        if(!g.taken.has(i)&&near(target,shot,range)){
          g.taken.add(i);points++;
        }
      });
    }
    g.hits+=points;g.left--;g.shot=null;
    particles.push({x:shot.x,y:shot.y,t:g.t,good:points>0,points});
    stats();
    if(!g.left||g.taken.size===targets.length)g.finishAt=g.t+.655;
  }
  function finish(){
    const g=game;
    if(g.ended)return;
    g.ended=true;
    best.set(g.id,Math.max(g.hits,best.get(g.id)||0));
    const max={ring:6,basket:6,darts:10,mole:10,fish:10,memory:6}[g.id];
    $('#fair-award').textContent=g.hits===max?'满分小冠军！':g.hits>=max/2?'漂亮的一局！':'挑战结束';
    $('#fair-total').textContent=(partner?`${TownPlayer.name}和`+partner:TownPlayer.name)+'拿到 '+g.hits+' 分';
    again.textContent='再玩一次';award.hidden=false;pause.disabled=true;
    dialog.dataset.phase='result';
    again.focus({preventScroll:true});
    score?.(g.id,g.hits);
  }
  function frame(now){
    if(!game||game.paused||game.ended||!dialog.open)return;
    const g=game;
    if(last&&!document.hidden)g.t+=Math.min((now-last)/1000,.099);
    last=now;
    if(g.id==='mole'&&g.started&&!g.shot&&g.finishAt===null&&g.t-g.born>=moleTime()){
      const p=tokens('mole',g.t)[g.hole];
      g.shot={...p,start:g.t,duration:.16,hit:false};
    }
    if(g.shot&&g.t-g.shot.start>=g.shot.duration)resolve(g);
    particles=particles.filter(f=>g.t-f.t<.73);
    draw(g);
    if(g.finishAt!==null&&g.t>=g.finishAt){finish();return}
    raf=requestAnimationFrame(frame);
  }
  function clear(){
    cancelAnimationFrame(raf);last=0;game=null;pointer=null;aim=null;keyboard=false;particles=[];
    award.hidden=true;pause.disabled=false;
  }
  function select(){
    clear();dialog.dataset.phase='menu';delete dialog.dataset.booth;
    title.textContent=`${TownPlayer.name}的嘉年华`;sub.textContent=partner?'和'+partner+'一起挑战六个摊位':'挑一个喜欢的摊位开始吧';
    stage.hidden=true;menu.hidden=false;
    if(!menu.children.length)for(const {id,name} of list){
      const b=document.createElement('button');b.dataset.booth=id;b.type='button';
      const img=document.createElement('img');img.alt='';
      const sample=make(id);sample.t=.67;
      draw(sample,true);
      const thumb=document.createElement('canvas');thumb.width=540;thumb.height=330;
      thumb.getContext('2d').drawImage(board,0,0,540,330);img.src=thumb.toDataURL();
      const caption=document.createElement('b');caption.textContent=name;
      b.append(img,caption,document.createElement('small'));menu.append(b);
      b.onclick=()=>start(id);
    }
    for(const item of menu.children){
      const badge=item.querySelector('small'),n=best.get(item.dataset.booth);
      badge.hidden=n===undefined;badge.textContent=n===undefined?'':'最高 '+n+' 分';
    }
    dialog.scrollTop=0;
    menu.firstElementChild.focus({preventScroll:true});
  }
  function start(id){
    const spec=booths.find(row=>row[0]===id);
    if(!spec)return select();
    // The menu is always open to visitors, including the picture-view park.
    if(canStart&&!canStart(spec[1],()=>dialog.close())){
      if(!menu.children.length)select();
      return;
    }
    clear();game=make(id);menu.hidden=true;stage.hidden=false;
    dialog.dataset.booth=id;dialog.dataset.phase='playing';
    title.textContent=spec[1];sub.textContent=partner?partner+'说「'+spec[3]+'」':`${TownPlayer.name}的嘉年华`;
    guide.textContent=spec[2];board.setAttribute('aria-label',spec[1]+'。方向键瞄准，空格或回车操作。');
    stats();dialog.scrollTop=0;board.focus({preventScroll:true});draw(game);
    raf=requestAnimationFrame(frame);
  }
  function suspend(){
    if(!game||game.ended)return;
    game.paused=!game.paused;pointer=null;aim=null;
    if(game.paused){
      cancelAnimationFrame(raf);award.hidden=false;
      $('#fair-award').textContent='休息一下';$('#fair-total').textContent='当前 '+game.hits+' 分';
      again.textContent='继续玩';dialog.dataset.phase='paused';again.focus({preventScroll:true});
    }else{
      award.hidden=true;dialog.dataset.phase='playing';board.focus({preventScroll:true});last=0;
      raf=requestAnimationFrame(frame);
    }
  }
  function coords(e){
    const box=board.getBoundingClientRect();
    return {x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height};
  }
  board.onpointerdown=e=>{
    if(!game||game.shot||pointer!==null||e.button!==0)return;
    e.preventDefault();board.setPointerCapture(e.pointerId);
    pointer=e.pointerId;keyboard=false;aim=coords(e);board.focus({preventScroll:true});
  };
  board.onpointermove=e=>{
    if(pointer===e.pointerId||pointer===null&&e.pointerType==='mouse'){keyboard=false;aim=coords(e)}
  };
  board.onpointerleave=()=>{if(pointer===null)aim=null};
  board.onpointercancel=()=>{pointer=null;aim=null};
  board.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;const p=coords(e);aim=null;
    if(p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H)launch(p);
  };
  board.onkeydown=e=>{
    if(!game||game.paused||game.ended)return;
    const arrow=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
    if(arrow<0&&!['Enter',' '].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(!aim)aim={x:360,y:217};
    keyboard=true;
    const grids={memory:4,mole:3,ring:3,darts:5};
    if(arrow<0){if(!e.repeat)launch(aim);return}
    const n=grids[game.id];
    if(n){
      const targets=tokens(game.id,game.t);
      const distance=i=>Math.hypot(targets[i].x-aim.x,targets[i].y-aim.y);
      const current=targets.reduce((k,p,i)=>distance(i)<distance(k)?i:k,0);
      const i=(current+[-1,1,-n,n][arrow]+targets.length)%targets.length;
      aim=targets[i];
    }else{
      aim.x=limit(aim.x+[-26,26,0,0][arrow],0,W);
      aim.y=limit(aim.y+[0,0,-26,26][arrow],0,H);
    }
  };
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('cancel',e=>{e.preventDefault();dialog.close()});
  dialog.addEventListener('close',()=>{
    clear();dialog.remove();close?.();
  },{once:true});
  $('#fair-pick').onclick=select;$('#fair-close').onclick=()=>dialog.close();
  $('#fair-reset').onclick=()=>start(game.id);
  pause.onclick=suspend;again.onclick=()=>game.paused?suspend():start(game.id);
  dialog.showModal();
  start(id);
}
window.FunFair={list,open};
})();
