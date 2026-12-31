(function(){
  'use strict';
  const journeys=window.YardRules.journeys;
  const labels={
    duoduoHome:'朵朵家',bridge:'小木桥',camphor:'香樟树',locker:'门厅',nurse:'保健室',musicRoom:'音乐室',
    artRoom:'美术室',natureRoom:'自然教室',library:'图书馆',canteen:'小食堂',greenhouse:'温室',track:'大操场',
    kitePark:'河岸公园',swapMeet:'交换集市',repair:'修理铺',postOffice:'社区邮局',cinema:'露天影院'
  };
  const symbols={duoduoHome:'🏡',bridge:'🌉',camphor:'🌳',locker:'🎒',nurse:'🛏️',musicRoom:'🎼',artRoom:'🎨',
    natureRoom:'🔬',library:'📚',canteen:'🍚',greenhouse:'🍅',track:'🏃',kitePark:'🪁',swapMeet:'🧩',repair:'🔨',postOffice:'📮',cinema:'🎬'};
  const campus=['school','locker','nurse','musicRoom','artRoom','natureRoom','library','canteen','greenhouse','track','camphor'];
  const outings=['kitePark','swapMeet','repair','cinema'];
  const gates=document.body.dataset.variant==='school'?
    [{id:'mallGate',tool:'mall',name:'云朵百货',icon:'🛍️'},{id:'parkGate',tool:'park',name:'开心乐园',icon:'🎡'}]:[];
  // The printed map starts at the cottages. Add the two northern stops as a
  // connected street so the schoolroom and delivery pins remain in place.
  function northStreet(picture){
    if(!gates.length)return '';
    const heading=picture?'<b>集市北街</b>':'<button data-tool="showNorth">北街全景</button>';
    const links=gates.map(g=>'<button data-tool="walk-'+g.id+'">'+window.townArt(g.tool)+g.name+'</button>');
    return '<div class="north-street">'+links[0]+heading+links[1]+'</div>';
  }
  const rooms=[['school',17,79],['locker',50,80],['nurse',83,79],['musicRoom',16,44],['artRoom',50,44],['natureRoom',84,44]];
  const pins=[['neighborHome',11,26],['duoduoHome',22,45],['bridge',32,64],['camphor',46,32],['school',73,16],
    ['library',64,53],['canteen',89,36],['greenhouse',87,58],['track',73,80]];
  function map(inside,names){
    return '<div class="illustrated-map '+(inside?'inside':'outside')+'" role="group" aria-label="'+(inside?'教学楼两层房间':'老街和校园')+'">'+
      (inside?rooms:pins).map(([id,x,y])=>'<button style="left:'+x+'%;top:'+y+'%" data-tool="walk-'+id+'">'+
        (id==='school'?(inside?'小兔班':'春芽小学'):names[id])+'</button>').join('')+'</div>';
  }
  const icons={find:'📖',shoes:'👟',pack:'🎒',savings:'🪙',bedtime:'🌙',visit:'🏠',potluck:'🍲',dog:'🐕',party:'🎂',
    kite:'🪁',swap:'🧩',post:'🚲',movie:'🎬',umbrella:'☂️',duty:'🖍️',locker:'🎒',music:'🎵',art:'🎨',
    beans:'🌱',garden:'🍅',canteen:'🍚',tree:'🌳',sports:'🏃',library:'📖',bridge:'🦆'};
  const start=(id,title)=>'<button data-tool="startStory-'+id+'">'+title+' ›</button>';
  function list(s,names){
    const gift=journeys.card(s,'umbrella');
    const row=id=>{
      const c=journeys.card(s,id);
      return '<button class="day-idea" data-tool="startStory-'+id+'"><span>'+icons[id]+'</span><span><b>'+c.title+'</b><small>'+
        (c.done?'✓ 已体验 · ':'')+names[c.place]+'</small></span><i>›</i></button>';
    };
    return '<button class="storybook" data-tool="startStory-umbrella"><i class="scene-art frame-'+Math.min(3,s.journal.umbrella)+'"></i>'+
      '<span><b>小黄伞书签</b><small>和朵朵的四幕故事 · '+gift.progress+'　›</small></span></button>'+
      '<div class="idea-lists">'+['从家门口到放学','邻居也有自己的生活','周末再往远处走'].map((name,i)=>
        '<section><h3>'+name+'</h3>'+journeys.ideas.slice(i*4,i*4+4).map(row).join('')+'</section>').join('')+'</div>';
  }
  const defaultStory={duoduoHome:'visit',bridge:'bridge',camphor:'tree',locker:'locker',musicRoom:'music',
    artRoom:'art',natureRoom:'beans',library:'library',canteen:'canteen',greenhouse:'garden',track:'sports',
    kitePark:'kite',swapMeet:'swap',repair:'swap',postOffice:'post',cinema:'movie',puppy:'dog',bedroom:'bedtime',school:'duty'};
  const related={home:['shoes','pack','savings'],table:['potluck'],duoduoHome:['umbrella','party'],library:['umbrella'],
    bridge:['umbrella'],neighborHome:['party','tree'],locker:['pack'],greenhouse:['beans'],piano:['music']};
  const descriptions={
    duoduoHome:'绿屋顶下有一只装满回忆的饼干盒。',bridge:'过桥往东走，钟楼下就是春芽小学。',camphor:'课间来长椅上坐一坐，树荫里很凉快。',
    locker:'书包放进小柜子，看看随身壶里还剩几杯水。',nurse:'小床已经铺好了。休息过后，没做完的事还能接着做。',
    musicRoom:'在木琴上试试不同的声音。',artRoom:'蜡笔、彩纸和画架都准备好了。',natureRoom:'窗边放着透明的小杯子。',
    library:'借书可以带回家。记得把书签夹好。',canteen:'把班级菜圃的收成送来，就能尝一份番茄炒蛋饭。',greenhouse:'小菜圃里，今天谁当小园丁？',
    track:'接棒、跳绳、传球，想先玩哪一个？',kitePark:'跟朵朵一起站到草坡上。',swapMeet:'小布摊上，旧物也有新朋友。',repair:'木工爷爷来帮忙。',
    postOffice:'从红色邮筒出发，戴好头盔，和家人一起送信。',cinema:'夏夜放映会，今天由你选结局。'
  };
  const routes={
    duoduoHome:['child','bridge'],bridge:['duoduoHome','school','kitePark'],camphor:['library','track'],
    locker:['school','nurse','artRoom'],nurse:['locker','track'],musicRoom:['artRoom','piano','locker'],artRoom:['musicRoom','natureRoom','locker'],
    natureRoom:['greenhouse','school'],library:['bedroom','school'],canteen:['greenhouse','locker'],greenhouse:['canteen','natureRoom','bed0'],
    track:['locker','nurse','chalk','bench'],kitePark:['bridge','swapMeet'],swapMeet:['repair','cinema'],repair:['swapMeet'],postOffice:['postman','neighborHome'],cinema:['kitePark','home']
  };
  function content(id,s,card,route){
    if(!Object.hasOwn(labels,id))return null;
    const cards=[],l=s.life;
    if(id==='canteen'){
      if(l.clean<=60)cards.push(card('wash','','先洗手','',false,true));
      else if(s.journal.lunch)cards.push(card('eat:lunch','','吃校园午餐','班级番茄炒蛋饭',l.full>=95,true));
    }
    if(id==='nurse'){
      const period=s.time?(l.minute>=s.time.bed-30?'night':l.minute>=720&&l.minute<840&&!l.napped?'noon':'day'):window.YardRules.life.restPeriod(l);
      cards.push(period==='night'?card('walk:bedroom','','回家睡觉','去卧室',false,true):
        card('pause','',period==='noon'?'午休一会儿':'小睡一会儿',s.time?'1 分钟后恢复精神':'半小时',false,true));
    }
    cards.push(...routes[id].map(route));
    const extra=id==='library'&&journeys.away(s)?'朵朵找到了一本新书，正等你来读。':'';
    return {title:labels[id],copy:extra+descriptions[id],cards};
  }
  function deliveryMap(d,choices){
    const stops=[['林奶奶家',16,21],['朵朵家',25,52],['图书馆',66,50]];
    return '<div class="illustrated-map outside delivery-map" role="group" aria-label="送信路线">'+
      stops.map(([name,x,y],i)=>{
        const selected=d.firstStop===i+1;
        const action=selected?'disabled':'data-v-action="story:post:'+choices.find(c=>c.label===name).n+'"';
        return '<button style="left:'+x+'%;top:'+y+'%" '+action+'>'+(selected?'① ':'')+name+'</button>';
      }).join('')+'</div>';
  }
  function illustration(s,id,names){
    const d=s.journal.daily,j=s.journal;
    if(id==='post')return d.post?'<div class="post-route">'+journeys.deliveryRoute(d).map((place,i)=>
      '<span class="'+(d.post===i+1?'current':'')+'">'+(d.post>i+1?'✓ ':i+1+' ')+names[place]+'</span>').join(' › ')+'</div>':'';
    if(id==='umbrella')return '<div class="scene-art frame-'+Math.min(3,j.umbrella)+`" role="img" aria-label="${TownPlayer.name}和朵朵的小黄伞故事"></div>`;
    if(id==='music')return '<div class="rain-song">'+(d.music?j.tune:j.notes.padEnd(3,'·')).split('').map(n=>'<i>'+n+'</i>').join('')+'</div>';
    const row={
      pack:['💧','🎨','📖','🖍️'].map((x,i)=>d.bag&(1<<i)?x:'○'),
      savings:['🐷',...Array.from({length:Math.min(3,j.bank)},()=> '🪙'),j.kite?'🪁':''],
      dog:[s.life.helped?'💧':'○',d.dog>=1?'🪮':'○',d.dog>=2?'🫧':'○',j.ball===2?'🔵':j.ball?'🔴':'○'],
      movie:['🌙',d.movie?'🎞️':'○',d.movie>=2?'🍉':'○',d.movie===3?'✨':'○'],
      sports:['👧',...Array.from({length:3},(_,i)=>d.sports>i?'🚩':'·'),'🏁'],
      art:[['🖌️','🍃','☂️','🌷'][j.artwork]],garden:[['🪴','🌱','🌿','🍅'][j.garden]],
      party:['🎂',d.party?'✉️':'○',d.party>=2?'🎏':'○',j.photo?'📸':'○'],
      kite:[d.kite===3?'☁️':'🌱','🪁',d.kite===1?(s.day%2?'←':'→'):'🌤️']
    }[id];
    return row?'<div class="story-items" aria-hidden="true">'+row.join('　')+'</div>':'';
  }
  function panel(s,target,active,names){
    const id=active||defaultStory[target];
    const c=id&&journeys.card(s,id);
    const extras=new Set(related[target]||[]);
    if(s.journal.note&&s.journal.note<s.day&&target==='home')extras.add('visit');
    if(target==='library'&&journeys.away(s))extras.add('find');
    for(const k of ['post','tree','pack','beans','umbrella']){
      if(journeys.card(s,k).place===target)extras.add(k);
    }
    let html='';
    if(c){
      let options='';
      if(c.place!==target)options=start(id,'去'+names[c.place]+'继续');
      else if(id==='post'&&!s.journal.daily.post)options=deliveryMap(s.journal.daily,c.choices);
      else options=c.choices.map(({n,label})=>'<button data-v-action="story:'+id+':'+n+'">'+label+'</button>').join('');
      if(c.link)options+=start(c.link,'去图书馆找她');
      if(c.done&&id==='savings'&&s.journal.kite)options+=start('kite','去试飞');
      if(id==='savings'&&!s.coins&&!s.journal.bank)options+='<button data-tool="walk-fair">去摆摊赚零钱 ›</button>';
      if(id==='library'&&s.journal.book)options+=start('bedtime','睡前接着读');
      if(id==='umbrella'&&s.journal.giftDay===s.day)options+='<button data-tool="walk-bedroom">去卧室休息 ›</button>';
      html='<section class="story-panel" data-story="'+id+'">'+illustration(s,id,names)+
        '<div class="story-words"><header><b>'+icons[id]+' '+c.title+'</b><small>'+(c.done?'✓ ': '')+c.progress+'</small></header>'+
        '<p>'+c.hint+'</p><div class="story-options">'+options+'</div></div></section>';
    }
    if(active)html+='<div class="more-stories"><button data-v-action="backStory">看看这里还能做什么</button></div>';
    else{
      extras.delete(id);
      if(extras.size)html+='<div class="more-stories">'+[...extras].map(k=>start(k,icons[k]+' '+journeys.titles[k])).join('')+'</div>';
    }
    return html;
  }
  window.TownAlbum={map,list,panel,labels,symbols,campus,outings,content,gates,northStreet};
})();
