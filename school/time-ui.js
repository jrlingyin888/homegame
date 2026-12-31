(function(root){
  'use strict';
  const rt=root.TownTime,$=id=>document.getElementById(id);
  const cities=[['北京',39.9,116.4],['上海',31.23,121.47],['广州',23.13,113.26],['深圳',22.54,114.06],['杭州',30.27,120.15],['成都',30.57,104.07]];
  const cityOf=([name,latitude,longitude])=>({name,latitude,longitude});
  const cityOK=c=>typeof c?.name==='string'&&c.name.length<=100&&Number.isFinite(c.latitude)&&Number.isFinite(c.longitude)&&
    Math.abs(c.latitude)<=90&&Math.abs(c.longitude)<=180;
  function readConfig(raw){
    try{
      const v=JSON.parse(raw)||{},e=rt.environment(Date.now(),v);
      const result={wake:e.wake,bed:e.bed};
      if(cityOK(v.city)){
        result.city=v.city;
        if(Number.isFinite(v.sample?.degrees)&&Number.isSafeInteger(v.sample?.at)&&Object.hasOwn(rt.names,v.sample?.kind))result.sample=v.sample;
      }
      return result;
    }catch{return {}}
  }
  const weatherKind=code=>code===0?'sun':code<=3?'cloud':code<=48?'fog':
    code>=71&&code<=77||code===85||code===86?'snow':'rain';
  async function request(url){
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),9000);
    try{
      const result=await fetch(url,{signal:ctrl.signal,referrerPolicy:'no-referrer',credentials:'omit'});
      if(!result.ok)throw Error('天气服务忙');
      return await result.json();
    }finally{clearTimeout(timeout)}
  }
  const summary=(t,city=rt.config.city)=>{
    const weather=rt.seasons[t.season]+'天 · '+rt.names[t.kind];
    return rt.preview&&rt.config.preview!=null?'全天试玩 · '+weather:!city?'小镇模拟 · '+weather:!t.synced?city.name+'天气暂不可用 · '+weather+'（模拟）':
      city.name+' · '+weather+' · '+rt.config.sample.degrees+' °C · '+rt.hourText(rt.minute(new Date(rt.config.sample.at)))+' 更新';
  };
  function kitchen(s){
    return '<div class="warm-pan"><b>家人帮忙看着锅</b><strong data-hot-count>'+rt.duration(s.time.kitchen-s.time.now)+'</strong><small>先去逛逛，等小锅亮起来再回来装盘。</small></div>';
  }
  // Keep the current hairstyle, custom drawing on the schoolbag, and
  // everything in the closet. The child explicitly chooses a new outfit.
  function dressForWeather(s,wear){
    const previous=s.life.outfit?.design,wet=s.time.kind==='rain';
    const design=XiaomanCloset.design(Catalog.sets[wet?2:4]);
    if(previous?.hair)design.hair=previous.hair;
    else design.hair={...Catalog.sets[3].hair,color:'#382731'};
    if(previous&&Object.hasOwn(previous,'bag'))design.bag=previous.bag;
    if(!wet){
      design.bottom={...Catalog.sets[2].bottom};
      design.top.color='#e65d46';
      design.hat={...Catalog.make('hat','beanie'),color:'#bc3442',accent:'#fff1c7'};
      design.scarf={...Catalog.make('scarf','knit'),color:'#ffd683'};
    }
    if(XiaomanCloset.validDesign(design))wear({design,action:s.life.outfit.action});
  }
  function mount({state,started,visit,today,saveConfig,wear}){
    const dialog=document.createElement('dialog');
    dialog.id='time-room';dialog.setAttribute('aria-label','我的时钟和四季');
    const tabs=[['clock','认时钟'],['day','生活手记'],['past','早市回忆'],['settings','作息天气']];
    dialog.innerHTML='<div class="time-bar"><div>'+tabs.map(([key,label])=>'<button data-time-tab="'+key+'">'+label+'</button>').join('')+'</div><button id="leave-time">回小镇</button></div><div id="time-page"></div>';
    document.body.append(dialog);
    const page=$('time-page'),tip=document.createElement('button');
    tip.id='pot-timer';tip.hidden=true;
    $('today-label').after(tip);$('clock').dataset.tool='timeRoom';
    $('sky').innerHTML='<svg viewBox="-30 -30 60 60" aria-hidden="true"><circle r="27.5" fill="#fffcdf" stroke="#25625d" stroke-width="4"/>'+
      Array.from({length:12},(_,i)=>i%3===0?
        '<text x="'+21*Math.sin(i*Math.PI/6)+'" y="'+(3.6-21*Math.cos(i*Math.PI/6))+'" text-anchor="middle" font-size="10" font-weight="800" fill="#215c53">'+(i||12)+'</text>':'<path transform="rotate('+i*30+')" d="M0 -21v3" stroke="#967344" stroke-width="2.2"/>').join('')+
      '<path id="small-hour" d="M0 1V-11" stroke="#0e665f" stroke-width="5" stroke-linecap="round"/><path id="small-minute" d="M0 2V-17" stroke="#d14e35" stroke-width="3" stroke-linecap="round"/><circle r="3" fill="#efad45"/></svg>';
    let tab='',lastRequest=-Infinity,busy=false,weatherId=0,previousSleep=false,frame=null;
    const button=(label,cb,parent=page)=>{
      const b=document.createElement('button');b.textContent=label;b.onclick=cb;parent.append(b);return b;
    };
    function display(s){
      const t=s.time,m=s.life.minute;
      $('small-hour').setAttribute('transform','rotate('+m*.5+')');
      $('small-minute').setAttribute('transform','rotate('+m*6+')');
      $('town-time').textContent=rt.hour12(m);
      $('town-day').textContent=rt.seasons[t.season]+'天 · '+rt.names[t.kind]+(t.synced?' '+Math.round(rt.config.sample.degrees)+'°':'');
      $('clock').title=summary(t)+'。点这里学时钟、看天气。';
      $('clock').setAttribute('aria-label',$('town-time').textContent+'，'+$('clock').title);
      $('clock').dataset.season=t.season;
      $('clock').dataset.weather=t.kind;
      $('clock').dataset.sleep=String(t.asleep);
      const active=rt.timers(s).find(x=>x.key!=='egg');
      tip.hidden=!active;
      if(active)timerLabel(active,s,t.now);
    }
    function timerLabel(task,s,now){
      const paused=task.key==='dry'&&rt.wet(s)&&!s.life.indoor&&task.due>s.time.now;
      const left=task.due-Math.max(now,s.time.now);
      tip.dataset.ready=String(!paused&&left<=0);
      tip.textContent=task.name+' · '+(paused?'先收衣':rt.duration(left));
    }
    tip.onclick=()=>{
      const task=rt.timers(state()).find(x=>x.key!=='egg');
      if(task?.id==='kitchen'&&!task.left)visit('kitchen');else open('day');
    };
    function paintSleep(){
      const t=state().time;
      $('leave-time').textContent=t.asleep?'已入睡 · '+rt.hourText(t.wake)+' 起':'回小镇';
      $('leave-time').disabled=t.asleep;
    }
    function close(){
      if(state().time.asleep)return;
      dialog.close();
      if(frame){frame.remove();frame=null;}
      tab='';page.replaceChildren();
    }
    $('leave-time').onclick=close;
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.addEventListener('click',e=>{
      const key=e.target.closest('[data-time-tab]')?.dataset.timeTab;
      if(key)open(key);
    });
    function showClock(){
      frame=document.createElement('iframe');frame.title=`${TownPlayer.name}的四季时钟`;
      if($('clock-source'))frame.srcdoc=JSON.parse($('clock-source').textContent);
      else frame.src='school/clock-study.html';
      frame.onload=()=>{
        const inside=frame.contentDocument;
        inside?.getElementById('play')?.addEventListener('click',()=>{
          if(state().time.asleep&&!inside.getElementById('today').hidden)return;
          if(state().time.asleep)open('day');
        });
      };
      page.append(frame);
    }
    function showDay(){
      const s=state(),t=s.time;
      page.innerHTML='<article class="time-paper"><h2></h2><p></p><div class="wait-list"></div><h3>我的一天</h3><div class="routine-list"></div><div class="journal-list"></div></article>';
      const paper=page.firstChild;
      paper.querySelector('h2').textContent=t.asleep?'床头的灯熄了，晚安。':rt.hour12(s.life.minute)+'　·　生活第 '+s.day+' 天';
      paper.querySelector('p').textContent=summary(t);
      const waits=paper.querySelector('.wait-list');
      const illustrate=(el,key)=>{
        el.insertAdjacentHTML('afterbegin',townArt(key));
        return el;
      };
      if(t.snow&&!t.asleep){
        illustrate(button(['去门前滚雪球','给雪人装脑袋','给雪人戴帽子','去看小雪人'][t.snowman||0],()=>{close();visit('snowFriend')},waits),'snowFriend');
        if(!t.swept)illustrate(button('扫门前的雪',()=>{close();visit('snowPath')},waits),'snowPath');
      }
      if(!t.asleep&&(rt.wet(s)||t.snow)){
        const title=t.kind==='rain'?'换上雨靴和长裤':'穿上冬装，戴好帽子和围巾';
        illustrate(button(title,()=>{close();dressForWeather(state(),wear)},waits),t.kind==='rain'?'rain':'woolHat').id='season-dress';
      }
      const timers=rt.timers(s);
      s.plots.forEach((p,i)=>{
        if(p?.due)timers.push({name:(i+1)+' 号地 · '+YardRules.names[p.kind]+'长一阶段',id:'bed'+i,due:p.due,key:'plot'});
      });
      for(const [kind,pet] of Object.entries(s.farm)){
        if(pet.due)timers.push({name:YardRules.farmNames[kind]+'长大',id:'pasture',due:pet.due,key:'farm'});
      }
      for(const task of timers){
        const b=button(task.name,()=>{
          if(t.asleep)return;
          if(task.id==='bread')return;
          close();visit(task.id);
        },waits);
        b.disabled=t.asleep||task.id==='bread';
        if(task.id==='bread')b.textContent='面团 · 好了请到面包炉';
        illustrate(b,({plot:'fields',farm:'coop',egg:'egg',dough:'bread',kitchen:'rice',rest:'energy',dry:'clean'})[task.key]);
        const info=document.createElement('span');info.dataset.until=task.due;
        if(task.key==='dry'&&rt.wet(s)&&!s.life.indoor&&task.left>0)info.dataset.paused='1';
        b.append(info);
      }
      if(!t.asleep){
        if(t.kind==='rain')button('雨水浇过菜地了，去看看',()=>{close();visit('bed6')},paper);
        else if(t.season===1)button('天气热，给小狗添水',()=>{close();visit('puppy')},paper);
        else if(t.season===2)button('果园里摘苹果',()=>{close();visit('orchard')},paper);
        else if(t.season===0)button('去集市挑种子',()=>{close();visit('market')},paper);
      }
      const routine=paper.querySelector('.routine-list');
      for(const [m,title] of [[t.wake,'起床'],[480,'早市、收垃圾'],[720,'吃午饭'],[990,'回家看猫咪'],[1080,'傍晚清运'],[t.bed-30,'洗漱、读故事'],[t.bed,'睡觉']].sort((a,b)=>a[0]-b[0])){
        const row=document.createElement('div');row.textContent=rt.hourText(m)+'　'+title;
        if(m<=s.life.minute)row.className='past';
        routine.append(row);
      }
      for(const line of s.life.log.slice(0,5)){
        const p=document.createElement('p');p.textContent=line;paper.querySelector('.journal-list').append(p);
      }
      if(!t.asleep)button('看看今天能帮什么忙',()=>{close();today()},paper);
      page.dataset.minute=String(s.life.minute);
      updateWaits(Math.max(t.now,Date.now()));
    }
    function updateWaits(now){
      for(const span of page.querySelectorAll('[data-until]')){
        const left=Number(span.dataset.until)-now;
        span.textContent=span.dataset.paused?'雨雪中 · 移入室内':left<=0?'好了':rt.duration(left);
      }
    }
    // Short, replayable morning story. No inventory or economy writes.
    function memory(i=0){
      const scenes=[
        ['早上 8 点，早餐吃什么？','家里有鸡蛋，还缺一样东西才能做番茄炒鸡蛋。',['番茄','胡萝卜','苹果'],0,['','胡萝卜可以炖汤。再找找圆圆红红的番茄。','苹果留作点心吧。']],
        ['菜摊上','一个番茄 3 元，给阿姨 5 元，应该找回多少？',['1 元','2 元','3 元'],1,['3 加 1 才 4，再想想。','','3 加 3 是 6，多啦。']],
        ['回到厨房','手刚刚摸过零钱，第一件事做什么？',['直接打蛋','先洗手'],1,['用肥皂搓搓小手再做菜。','']],
        ['早餐上桌啦','先盛一小份，吃完还想吃再添。这个早晨只留在回忆里，篮子和零钱都不变。',[],0,[]]
      ];
      const [title,story,answers,ok,hints]=scenes[i];
      page.innerHTML='<article class="time-paper story-morning"><small>生活片段　·　不改变今天的进度</small><div class="morning-art"></div><h2></h2><p></p><div class="time-answers"></div><p role="status"></p></article>';
      page.querySelector('.morning-art').innerHTML=['tomato','coin','clean','egg'].map((name,k)=>k<=i?townArt(name):'').join('');
      page.querySelector('h2').textContent=title;page.querySelector('p').textContent=story;
      answers.forEach((label,n)=>button(label,()=>n===ok?memory(i+1):page.querySelector('[role=status]').textContent=hints[n],page.querySelector('.time-answers')));
      if(!answers.length)button('再逛一次',()=>memory(),page.firstChild);
    }
    function report(msg){
      if(!dialog.open||tab!=='settings')return;
      $('forecast-info').textContent=summary(state().time);
      $('city-note').textContent=msg;
    }
    async function syncCity(){
      const city=rt.config.city;
      if(!city||busy)return;
      lastRequest=Date.now();busy=true;
      const id=++weatherId;
      report('正在更新城市天气…');
      try{
        const url='https://api.open-meteo.com/v1/forecast?latitude='+city.latitude+'&longitude='+city.longitude+'&current=temperature_2m,weather_code&timeformat=unixtime';
        const {current:c}=await request(url);
        if(id!==weatherId)return;
        if(!Number.isInteger(c?.weather_code)||!Number.isFinite(c.time)||!Number.isFinite(c.temperature_2m)||Math.abs(Date.now()-c.time*1000)>3*3600000)throw Error();
        saveConfig({...rt.config,sample:{at:Date.now(),kind:weatherKind(c.weather_code),degrees:c.temperature_2m}});
        report('已更新。设备时间和作息保持不变。');
      }catch{if(id===weatherId)report(state().time.synced?'更新失败，暂用最近的天气。':'暂时无法联网，已使用小镇模拟天气。')}
      finally{if(id===weatherId)busy=false;}
    }
    function choose(city){
      ++weatherId;busy=false;
      const {wake,bed}=state().time;
      saveConfig(city?{city,wake,bed}:{wake,bed});settings();
      if(city)syncCity();
    }
    function settings(){
      const t=state().time;
      page.innerHTML='<article class="time-paper"><h2>家里的作息</h2><p>小镇跟着设备时钟走。改作息不会跳过今天。</p>'+
        '<div class="time-row"><label>起床 <input type="time" id="get-up" min="05:00" max="10:00"></label><label>睡觉 <input type="time" id="bedtime" min="19:00" max="23:59"></label><button id="set-hours">保存作息</button></div><small id="hours-status" role="status"></small>'+
        '<h2>窗外的天气</h2><p id="forecast-info"></p><div id="weather-actions"></div>'+
        '<p>默认使用小镇模拟天气。家长可按城市同步，不需要定位。搜索会将城市名发送给 Open-Meteo，选择后按城市中心查询天气。网络异常时最多沿用 3 小时的记录。</p>'+
        '<form class="time-row" id="find-city"><input id="city-name" maxlength="45" required placeholder="输入城市名" aria-label="城市名"><button>搜索城市</button></form>'+
        '<div id="city-list"></div><p id="city-note" role="status"></p><small>天气由 <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> 提供　·　地名来自 GeoNames</small></article>';
      $('get-up').value=rt.hourText(t.wake);$('bedtime').value=rt.hourText(t.bed);
      $('set-hours').onclick=()=>{
        const a=$('get-up'),b=$('bedtime');
        if(!a.value||!b.value||!a.checkValidity()||!b.checkValidity()){
          $('hours-status').textContent='起床可选早上 5 点到 10 点，睡觉可选晚上 7 点到 11 点 59 分。';return;
        }
        const convert=el=>el.valueAsNumber/60000;
        saveConfig({...rt.config,wake:convert(a),bed:convert(b)});
        if($('hours-status'))$('hours-status').textContent='保存好了。每天按这个时间起床、睡觉。';
      };
      report('');
      const actions=$('weather-actions');
      if(rt.preview){
        const demo=document.createElement('div');demo.className='demo-climate';
        page.firstChild.prepend(demo);
        demo.textContent='全天试玩 · 换个季节逛小镇';
        const row=document.createElement('div');demo.append(row);
        ['春雨','夏晴','秋叶','冬雪'].forEach((title,n)=>{
          button(title,()=>{
            ++weatherId;busy=false;
            saveConfig({preview:n});close();
          },row).dataset.demoWeather=n;
        });
      }
      button('用小镇天气',()=>choose(null),actions);
      if(rt.config.city)button('更新城市天气',syncCity,actions);
      const list=$('city-list');
      const fill=items=>{
        list.replaceChildren();
        for(const c of items)button(c.name,()=>choose(c),list);
      };
      fill(cities.map(cityOf));
      $('find-city').onsubmit=async e=>{
        e.preventDefault();
        const name=$('city-name').value.trim();
        if(!name)return;
        report('正在查找…');
        try{
          const data=await request('https://geocoding-api.open-meteo.com/v1/search?language=zh&count=6&name='+encodeURIComponent(name));
          if(!list.isConnected||$('city-name').value.trim()!==name)return;
          const items=(data.results||[]).map(c=>({name:[...new Set([c.name,c.admin1,c.country].filter(Boolean))].join(' · '),latitude:c.latitude,longitude:c.longitude})).filter(cityOK);
          fill(items);report(items.length?'选一个城市。':'没找到，试试城市的拼音。');
        }catch{report('城市搜索暂时不可用，可以先用小镇天气。')}
      };
    }
    function open(which='clock'){
      if(!dialog.open)dialog.showModal();
      paintSleep();
      if(tab===which&&which==='clock'&&frame)return;
      tab=which;dialog.dataset.page=which;
      for(const b of dialog.querySelectorAll('[data-time-tab]'))b.setAttribute('aria-pressed',String(b.dataset.timeTab===which));
      page.replaceChildren();frame=null;page.scrollTop=0;
      ({clock:showClock,day:showDay,past:memory,settings})[which]();
    }
    function tick(s,now){
      if(!started())return;
      if(rt.config.city&&!busy&&now-lastRequest>=30*rt.MIN&&(!rt.config.sample||now-rt.config.sample.at>=30*rt.MIN))syncCity();
      const t=s.time;
      if(t.asleep&&!dialog.open&&!document.querySelector('dialog[open]'))open('clock');
      if(t.asleep!==previousSleep){
        if(dialog.open){
          paintSleep();
          if(tab==='day')showDay();
          if(!t.asleep&&tab==='clock')close();
        }
        previousSleep=t.asleep;
      }
      if(tab==='day'){
        if(page.dataset.minute!==String(s.life.minute))showDay();
        else updateWaits(Math.max(t.now,now));
      }
      const active=rt.timers(s).find(x=>x.key!=='egg');
      if(active)timerLabel(active,s,now);
      for(const item of document.querySelectorAll('[data-hot-count]'))item.textContent=rt.duration(t.kitchen-Math.max(t.now,now));
    }
    return {display,tick,open};
  }
  root.TimeRoom={mount,kitchen,readConfig};
})(window);
