// Civil time controls the clock and routines. Deadlines use elapsed milliseconds.
// The high-water mark and the last settled morning never go backwards.
(function(root){
  'use strict';
  const MIN=60000,DAY=1440*MIN;
  const seasons=['春','夏','秋','冬'],names={sun:'晴',cloud:'多云',rain:'雨',snow:'雪',fog:'雾'};
  const preview=typeof document!=='undefined'&&document.body?.dataset.preview==='seasons';
  const choices=[
    ['cloud','rain','sun','sun','rain','cloud','sun'],
    ['sun','cloud','sun','rain','sun','sun','rain'],
    ['sun','sun','cloud','sun','rain','cloud','sun'],
    ['snow','cloud','sun','snow','snow','cloud','sun']
  ];
  const validNumber=(n,max=8640000000000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const minute=d=>d.getHours()*60+d.getMinutes();
  const dateKey=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY;
  const seasonOf=(d,south=false)=>Math.floor((d.getMonth()+(south?4:10))%12/3);
  const calendar=(d,wake)=>dateKey(d)-(minute(d)<wake?1:0);
  const safeTime=(n,lo,hi,fallback)=>validNumber(n,hi)&&n>=lo?n:fallback;
  const hourText=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const hour12=m=>(m<300?'凌晨':m<540?'早上':m<720?'上午':m<780?'中午':m<1080?'下午':'晚上')+' '+(Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0');
  function duration(ms){
    if(ms<=0)return '好了';
    if(ms<MIN)return Math.ceil(ms/1000)+' 秒';
    const m=Math.ceil(ms/MIN),h=Math.floor(m/60);
    return h>23?Math.floor(h/24)+' 天'+(h%24?' '+h%24+' 小时':''):h?h+' 小时'+(m%60?' '+m%60+' 分':''):m+' 分钟';
  }
  function environment(now,config={}){
    const d=new Date(now),civil=dateKey(d),m=minute(d);
    const wake=safeTime(config.wake,300,600,390),bed=safeTime(config.bed,1140,1439,1260);
    if(preview&&validNumber(config.preview,3)){
      const season=config.preview;
      return {wake,bed,season,kind:['rain','sun','sun','snow'][season],synced:false,asleep:false,light:'day'};
    }
    const sample=config.city&&config.sample;
    const synced=!!(sample&&has(names,sample.kind)&&now>=sample.at&&now-sample.at<3*60*MIN);
    const season=seasonOf(d,config.city?.latitude<0);
    // Rotate the local pattern each week so rain doesn't always fall on
    // the same weekdays. Reloading and switching devices keep today's weather.
    const pattern=civil+2*Math.floor(civil/7);
    const kind=synced?sample.kind:choices[season][((pattern%7)+7)%7];
    const dusk=[1080,1140,1050,1010][season];
    return {wake,bed,season,kind,synced,asleep:!preview&&(m<wake||m>=bed),
      light:m<360||m>=dusk+80?'night':m<425||m>=dusk?'dusk':'day'};
  }
  function valid(s){
    if(!has(s,'time'))return true;
    const t=s.time;
    return !!t&&typeof t==='object'&&!Array.isArray(t)&&validNumber(t.now)&&Number.isSafeInteger(t.day)&&Math.abs(t.day)<1e8&&
      validNumber(t.season,3)&&has(names,t.kind)&&['night','day','dusk'].includes(t.light)&&
      safeTime(t.wake,300,600,null)!==null&&safeTime(t.bed,1140,1439,null)!==null&&
      typeof t.asleep==='boolean'&&typeof t.synced==='boolean'&&
      (!has(t,'snowman')||validNumber(t.snowman,3))&&(!has(t,'swept')||t.swept===1)&&
      ['egg','chick','duck','rest','kitchen','dough','dry','snow'].every(k=>!has(t,k)||validNumber(t[k]))&&
      [...s.plots,...Object.values(s.farm)].every(x=>!x||!has(x,'due')||validNumber(x.due))&&
      (!t.kitchen||s.cooking?.step===2)&&(!t.dough||s.life.homeCare?.dough===1)&&
      (!has(s.life,'indoor')||s.life.indoor===true&&s.life.line==='line')&&
      (s.life.line==='line'?!!t.dry:!t.dry);
  }
  function start(s,now,config){
    if(s.time)return s;
    const env=environment(now,config),l=s.life;
    const t=s.time={...env,now,day:calendar(new Date(now),env.wake)};
    if(l.line==='line')t.dry=now+Math.min(60,Math.max(0,l.dryAt-l.minute))*MIN;
    if(s.fed)t.egg=now+DAY;
    if(s.animals.chickAge!==null&&s.animals.chickAge<3)t.chick=now+DAY;
    for(const pet of Object.values(s.farm))if(pet.cared)pet.due=now+DAY;
    l.minute=minute(new Date(now));
    return s;
  }
  function weather(s,until,capacity){
    const t=s.time,wet=t.kind==='rain',snow=t.kind==='snow';
    if(snow)t.snow=until+120*MIN;
    if(preview&&!snow&&t.snow)t.snow=until;
    const melt=!snow&&t.snow&&until>=t.snow;
    if(melt){delete t.snow;delete t.snowman;delete t.swept;}
    for(const p of s.plots){
      if(!p||p.growth>=capacity[p.kind])continue;
      if(wet||melt)p.watered=true;
      if(p.watered&&!p.due)p.due=until+DAY;
    }
    if(wet||melt){
      const care=s.life.homeCare??={};
      care.herbs=15;
    }
    if(s.life.line==='line'){
      // The calendar can wrap at midnight. dryAt is only for older UI callers.
      s.life.dryAt=s.life.minute+Math.max(0,Math.ceil((t.dry-until)/MIN));
    }
  }
  function advance(s,now,config,{life,journeys,capacity,recipes,memory}){
    start(s,now,config);
    const t=s.time,from=t.now,until=Math.max(from,now),d=new Date(now),env=environment(now,config);
    const key=calendar(d,env.wake);
    const gap=until-from,away=gap>=120*MIN,changed=key>t.day&&now>=from;
    const oldKind=t.kind;
    // Settle each local morning at most once, including when changing the wake time.
    if(changed){
      const days=Math.min(365,key-t.day);
      const old=s.life;
      const atStart=s.day;
      // Daily chores have no back pay. Settle the last morning once.
      s.day+=days;
      old.minute=minute(d);
      life.morning(s,true,recipes,memory);
      if(s.age<10){
        const ages=Math.floor((s.day-1)/28)-Math.floor((atStart-1)/28)-(s.day%28===1?1:0);
        if(ages>0)s.age=Math.min(10,s.age+ages);
      }
      if(t.dough&&old.homeCare?.dough===1)s.life.homeCare={dough:1};
      else delete t.dough;
      if(old.line==='line'){s.life.line='line';if(old.indoor)s.life.indoor=true;}
      delete t.swept;
      journeys.morning(s);
      s.life.full=38;s.life.water=70;
      s.life.minute=minute(d);
      life.record(s,'新的一天。家人照看了小院，去看看有什么变化吧。');
      t.day=key;
    }
    const l=s.life;
    l.minute=minute(d);
    const dec=n=>Math.floor(until/(n*MIN))-Math.floor(from/(n*MIN));
    if(!changed&&!away&&!env.asleep&&!t.asleep){
      l.full=Math.max(0,l.full-dec(8));l.water=Math.max(0,l.water-dec(10));l.energy=Math.max(0,l.energy-dec(12));
    }else if(away&&!changed){
      l.full=Math.max(40,l.full-dec(8));l.water=Math.max(62,l.water-dec(10));l.energy=Math.max(68,l.energy);
    }
    if(away&&env.asleep)l.energy=Math.max(l.energy,85);
    // A missed visit can help an untended plot, but never backdate a new seed.
    for(const p of s.plots){
      if(!p||p.growth>=capacity[p.kind])continue;
      if(!p.due&&gap>=DAY)p.due=from+DAY;
      if(!p.due)continue;
      while(p.due<=until&&p.growth<capacity[p.kind]){
        p.growth++;
        if(p.growth>=capacity[p.kind]||(!away&&oldKind!=='rain')||p.due+DAY>until){
          delete p.due;p.watered=false;break;
        }
        p.due+=DAY;
      }
    }
    for(const pet of Object.values(s.farm)){
      if(!pet.due&&gap>=DAY)pet.due=from+DAY;
      if(pet.due&&pet.due<=until){
        pet.growth=Math.min(6,pet.growth+1+Math.floor((until-pet.due)/DAY));
        pet.cared=false;delete pet.due;
      }
    }
    // Each egg belongs to a complete feeding interval. A new duck or chick
    // cannot receive credit for days before it moved in.
    if(!t.egg&&gap>=DAY)t.egg=from+DAY;
    if(t.egg&&until>=t.egg){
      const mature=(t.chick||from)+Math.max(0,2-s.animals.chickAge)*DAY;
      for(let at=t.egg;at<=until&&s.eggs<12;at+=DAY){
        const chick=s.animals.chickAge!==null&&(s.animals.chickAge>=3||at>=mature);
        s.eggs=Math.min(12,s.eggs+1+Number(s.animals.duck&&at>=(t.duck||0))+Number(chick));
      }
      s.fed=false;delete t.egg;
    }
    if(t.chick&&t.chick<=until){
      const steps=1+Math.floor((until-t.chick)/DAY);
      s.animals.chickAge=Math.min(3,s.animals.chickAge+steps);
      if(s.animals.chickAge>=3)delete t.chick;
      else t.chick+=steps*DAY;
    }
    if(t.rest&&until>=t.rest){l.energy=Math.min(100,l.energy+18);delete t.rest;life.record(s,'歇好了，又有精神啦。');}
    if(t.dry>from&&l.line==='line'&&!l.indoor&&['rain','snow'].includes(oldKind))t.dry+=gap;
    Object.assign(t,env,{now:until});s.tick=until;
    weather(s,until,capacity);
    life.collectWaste(s);
    return s;
  }
  function after(s,type,value,before,capacity){
    const {time:t,life:l}=s;
    if(type==='feed')t.egg=t.now+DAY;
    if(type==='care')s.farm[value].due=t.now+DAY;
    if(type==='adopt')t[value]=t.now+DAY;
    if(type==='prep'){
      if(!s.cooking)delete t.kitchen;
      else if(s.cooking.step===2&&!['lemonade'].includes(s.cooking.kind)){
        const seconds={saltChicken:45,colaWing:30,plainRice:25,tomatoEgg:15}[s.cooking.kind]||20;
        t.kitchen=t.now+seconds*1000;
      }
    }
    if(type==='houseTask'&&value==='bread')t.dough=t.now+5*MIN;
    if(type==='houseTask'&&value==='oven')delete t.dough;
    if(type==='fold'){delete t.dry;delete l.indoor;}
    if(type==='hang')t.dry=t.now+60*MIN;
    if(type==='indoor'){
      const remaining=before.time.dry?before.time.dry-t.now:60*MIN;
      t.dry=t.now+Math.ceil(1.5*Math.max(0,Math.min(60*MIN,remaining)));
    }
    weather(s,t.now,capacity);
  }
  const timers=s=>!s.time?[]:[['kitchen','锅里的菜','kitchen'],['dough','发面','bread'],['dry','晾衣','laundry'],['rest','小歇','bedroom'],['egg','鸡窝','coop']].flatMap(([key,name,id])=>{
    const due=s.time[key];return due?[{key,id,name,due,left:Math.max(0,due-s.time.now)}]:[];
  });
  const api={MIN,DAY,preview,seasons,names,minute,dateKey,calendar,environment,valid,advance,after,timers,hourText,hour12,duration,
    config:{},climate:s=>s.time?.kind,wet:s=>['rain','snow'].includes(s.time?.kind)};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.TownTime=api;
})(globalThis);
