(() => {
  'use strict';
  const game=window.YardRules, byId=id=>document.getElementById(id);
  const variant=document.body.dataset.variant;
  const isSchool=variant==='school';
  const key=variant==='2d'||isSchool?'xiaoman.courtyard.2d.v1':variant==='c'?'xiaoman.courtyard.c.v1':'xiaoman.courtyard.v1';
  const collection=isSchool?window.SchoolCollection.create({game,key}):null;
  const prefsKey=key+'.prefs';
  const esc=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const read=name=>{try{return localStorage.getItem(name);}catch{return null;}};
  const save=(name,value)=>{try{localStorage.setItem(name,value);return true;}catch{return false;}};
  let prefs={voice:false,sound:false,music:true,picture:false,started:false,assisted:false};
  try {const stored=JSON.parse(read(prefsKey));for(const name of Object.keys(prefs)) if(typeof stored?.[name]==='boolean')prefs[name]=stored[name];} catch {}
  const liveTown=isSchool&&!!window.TimeRoom, timeKey=key+'.calendar';
  if(liveTown)TownTime.config=TimeRoom.readConfig(read(timeKey));
  if(liveTown&&TownTime.preview)TownTime.config={preview:3};
  const joinTime=s=>liveTown?game.live(s):s;
  let clockRoom;
  let lastRaw=read(key);
  let state=lastRaw===null?game.firstMorning():game.restore(lastRaw), place='home', tab='buy', animalTab='yard', notice='', scene=null, graphicsFailed=false;
  state=joinTime(state);
  let selectedMeal='tomatoEgg';
  const places={table:['🥢','餐桌'],home:['🏠','小屋'],cats:['🐾','两只猫'],market:['🧺','菜市'],garden:['🌱','菜地'],coop:['🐔','禽舍'],kitchen:['🍳','厨房'],can:['💧','水壶架'],fridge:['❄️','冰箱'],pantry:['🥬','厨房菜篮'],bedroom:['🛏️','卧室']};
  const additions={bath:['🫧','卫生间'],study:['📚','书房'],toys:['🧸','玩具房'],hopscotch:['🟨','跳房子'],ball:['⚽','踢球草坪'],produce:['🍅','蔬菜摊'],poultry:['🥚','蛋肉摊']};
  Object.assign(places,additions);
  const album=window.TownAlbum;
  const locationGroups=[
    ...(isSchool?[['爸妈家',['mom','dad']]]:[]),
    ['我家的家具',['home','chair','sofa','table','kitchen','pantry','fridge','bedroom','bath','study','toys']],
    ['楼梯、钢琴和望远镜',['stairs','piano','attic','telescope','downstairs']],
    ['花园',['orchard','well','laundry','hopscotch','ball','ginger','tux']],
    ['沿街店铺和集市',['fair','market','produce','poultry','bakery','dairy','grain','fruit','fish']],
    ['春芽小学',album.campus],
    ['街坊邻居',['duoduoHome','neighborHome','postman','neighbor','child','puppy','chalk','bench','bridge','postOffice']],
    ['在河边过周末',album.outings],
    ['田地和农场',['coop','pasture','can',...Array.from({length:game.plotCount},(_,i)=>'bed'+i)]]
  ];
  const assistPlace=id=>/^bed\d+$/.test(id)?'garden':({ginger:'cats',tux:'cats',chair:'home',sofa:'home',table:'home'})[id]||id;
  const icons={apple:'🍎',bread:'🍞',milk:'🥛',rice:'🍚',fish:'🐟',carrotSeed:'🥕',eggplantSeed:'🍆',tomatoSeed:'🌱',radishSeed:'🌱',tomato:'🍅',radish:'🌿',carrot:'🥕',eggplant:'🍆',lemon:'🍋',egg:'🥚',wing:'🍗',chicken:'🍗',wool:'🧶'};
  const chapters={tomatoEgg:['第一章','一颗番茄的旅行','从一包种子到一盘菜。'],colaWing:['第二章','我也会赶集了','用收成换来做菜的食材。'],saltChicken:['第三章','来我家吃顿饭','这一次，换我招呼家人吃饭。']};
  const pantry={plainRice:'从家里的米缸舀一碗米，淘洗后请大人帮忙煮。',soup:'家里备有水。',stew:'请大人处理鱼。',gardenRice:'家里备有油和盐。',lemonade:'需要从随身壶里倒一杯凉白开。',tomatoEgg:'家里备有食用油和盐。',colaWing:'家里备有可乐、姜片和调味料。',saltChicken:'家里备有盐焗香料。'};
  const farmers={goose:['🪿','添一盆清水'],pig:['🐷','换干净的垫草'],dog:['🐕','陪它走走、添水'],sheep:['🐑','添些干草']};
  const action=(code,title,sub='',primary=false,disabled=false)=>'<button class="action'+(primary?' primary':'')+'" data-act="'+code+'"'+(disabled?' disabled':'')+'><span class="action-title">'+title+'</span>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
  const actions=(...items)=>'<div class="actions">'+items.join('')+'</div>';
  const head=(eyebrow,title,copy)=>'<div class="narrator"><span class="eyebrow">'+eyebrow+'</span><button data-tool="read" aria-label="朗读这一页">听一听 ♪</button></div><h2 tabindex="-1">'+title+'</h2><p class="narration">'+copy+'</p>';
  const button=(tool,label,primary=false)=>'<button data-tool="'+tool+'"'+(primary?' class="primary"':'')+'>'+label+'</button>';
  const phase=()=>game.phase(state);
  const storePrefs=()=>save(prefsKey,JSON.stringify(prefs));
  const nicknameKey=key+'.nickname';
  const player=isSchool?TownPlayer.mount({
    stored:read(nicknameKey),started:prefs.started,save:name=>save(nicknameKey,name),
    afterRename(saved){
      render();
      byId('world-guide').textContent=saved?'你好，'+TownPlayer.name+'！今天想去哪儿？':'这次可以用新名字。浏览器没有保存，刷新后需要重新填写。';
    }
  }):null;
  const playMusic=window.makeTownMusic();
  const musicButton=byId('music-toggle');
  let interacted=false;
  function updateMusic(){
    musicButton.setAttribute('aria-pressed',String(prefs.music));
    musicButton.title=prefs.music?'关闭背景音乐':'开启背景音乐';
    playMusic(interacted&&prefs.music&&prefs.started&&!document.hidden&&!state.time?.asleep);
  }
  document.addEventListener('visibilitychange',updateMusic);
  window.addEventListener('pagehide',()=>playMusic(false));
  window.addEventListener('pageshow',updateMusic);
  updateMusic();
  const school=isSchool?window.makeSchoolPortal({
    collection,getScene:()=>scene,
    onBagChange(bag,changed){
      // The bag shelf also lets a player change what Xiaoman wears. Update
      // only the live outfit; saved combinations retain their own artwork.
      const design=state.life.outfit?.design;
      if(!design||!Object.hasOwn(design,'bag')||(!design.bag&&!changed))return;
      if(design.bag&&window.Shelf.key(bag)===window.Shelf.key(design.bag))return;
      design.bag=structuredClone(bag);
      persist();syncOutfit();scene?.update(state);
    },
    track:()=>track(null),goSchool:()=>jumpArea('school'),
    provisions:ridingOnCampus=>{
      const kit=window.SchoolLunch.supplies(state.life);
      if(currentArea==='school'||ridingOnCampus){
        if(!kit.packedLunch)kit.meals=[];
        if(!kit.packedWater)kit.cups=0;
      }
      return kit;
    },
    packProvisions:(lunch,water,ridingOnCampus,items)=>{
      syncSave();
      const l=state.life;
      if((currentArea==='school'||ridingOnCampus)&&((lunch&&!l.packedLunch)||(water&&!l.packedWater)))return false;
      const keepCup=l.packedWater&&!l.flask&&l.cup;
      const code=window.SchoolLunch.code(lunch,water||keepCup);
      if(!perform('schoolBag:'+code).ok)return false;
      notebook().items=[...items];
      if(scene?.gear&&!items.includes(scene.gear))scene.setGear(null);
      persist();
      return true;
    },
    music:()=>prefs.music,setMusic:on=>{prefs.music=on;interacted=true;storePrefs();updateMusic();},
    openKit,weather:()=>state.time?.kind,
    canPlay:(mode,leave)=>{
      if(!prefs.started||!leave&&document.querySelector('dialog[open]'))return false;
      if(syncSave())render();
      if(state.time?.asleep){clockRoom?.open('clock');return false;}
      if(mode==='studio'||mode==='pack')return true;
      return canStartActivity(({gallery:`看${TownPlayer.name}的动作`,school:'去上学',ride:'骑车送信'})[mode],leave,mode==='gallery'?'动作册':'书包屋');
    }
  }):null;
  // Keep the previous four-speed preference when opening a pre-wardrobe save.
  const paceKey='xiaoman.town.pace';
  const moves={skip:'蹦蹦跳跳',wave:'招手走',plane:'小飞机',start:'起步停步'};
  function outfit(){
    if(!state.life.outfit){
      const old=read(paceKey);
      state.life.outfit={look:'b',style:'a',action:['slow','walk','fast','run'].includes(old)?old:'walk'};
    }
    return state.life.outfit;
  }
  function syncOutfit(){
    if(!school)return;
    const {look,action,design}=outfit();
    window.XiaomanCharacter.look=look;
    window.XiaomanCharacter.design=design||null;
    const control=byId('town-outfit');
    control.toggleAttribute('data-special',!!moves[action]);
    control.title='换装和走路动作'+(moves[action]?' · '+moves[action]:'');
    for(const b of byId('town-pace').children)b.setAttribute('aria-pressed',String(action===b.dataset.pace));
  }
  function wear(selection){
    syncSave();
    const previous=outfit(),next={...previous,...selection};
    // A speed change keeps the outfit. Choosing a classic avatar clears it.
    if(selection.look&&!selection.design)delete next.design;
    state.life.outfit=next;
    // Let the player move and change clothes even in a storage-blocked tab.
    // In this case a manual download still includes the active outfit.
    const target=selection.design?.bag;
    const switchBag=target&&window.Shelf.key(target)!==window.Shelf.key(school.bag());
    if(switchBag){
      if(!collection.fit(state,[],target)){
        state.life.outfit=previous;
        return false;
      }
      lastRaw=JSON.stringify(state);
      school.refresh();
    }
    const saved=switchBag||persist();
    syncOutfit();
    scene?.update(state);
    if(!moves[selection.action])save(paceKey,selection.action);
    if(!saved)byId('world-guide').textContent='已穿好，但浏览器没能保存。离开前可以去设置里导出存档。';
    else if(moves[selection.action])byId('world-guide').textContent='选好「'+moves[selection.action]+'」啦！点地面试试，点顶部的步速就能换回走路。';
    return true;
  }
  if(school){
    syncOutfit();
    const readCloset=()=>state.life.closet||window.XiaomanCloset.empty();
    const fashion=window.makeFashionPortal({bag:school.bag,wear,read:readCloset,
      bags:()=>{collection.sync();return collection.store().bags},
      store(next,original,additions=[]){
        if(syncSave())render();
        if(JSON.stringify(original)!==JSON.stringify(readCloset()))return false;
        const previous=state.life.closet;
        state.life.closet=next;
        if(additions.length){
          if(collection.fit(state,additions)){lastRaw=JSON.stringify(state);return true}
        }else if(persist())return true;
        if(previous)state.life.closet=previous;
        else delete state.life.closet;
        return false;
      }
    });
    const wardrobe=window.makeWardrobe({read:()=>({...outfit()}),bag:school.bag,save:wear,fashion});
    byId('town-outfit').onclick=()=>{
      if(syncSave())render();
      wardrobe.open();
    };
    byId('town-pace').onclick=event=>{
      const button=event.target.closest('[data-pace]');
      if(!button)return;
      wear({action:button.dataset.pace});
      byId('yard').focus({preventScroll:true});
    };
  }
  let audio=null, momentTimer=null;
  function feedback(type,value){
    const phrases={greet:value==='ginger'?'🐾 蹭蹭你的手':'🐾 慢慢眨眼睛',water:'💧 泥土湿润了',sow:'🌱 种子睡下了',harvest:'🧺 收成进篮啦',feed:'🌾 添好了水和谷子',collect:'🥚 放进篮子',buy:'🧺 放进篮子',sell:'👛 收到零钱',rest:game.rains(state)?'☂ 新的一天 · 春雨':'☀ 新的一天 · 晴',table:'🥢 三副碗筷',adopt:'🏡 欢迎回家',prep:state.cooking?'🍳 一起做饭':'🍽 上桌啦'};
    if(phrases[type]){
      const badge=byId('moment');clearTimeout(momentTimer);
      badge.hidden=true;badge.textContent=phrases[type];void badge.offsetWidth;badge.hidden=false;
      momentTimer=setTimeout(()=>{badge.hidden=true;},1650);
    }
    if(!prefs.sound)return;
    try {
      audio=audio||new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const notes=type==='harvest'||type==='prep'?[392,494,587]:type==='water'?[587,440]:[330,392];
      notes.forEach((tone,index)=>{
        const wave=audio.createOscillator(),envelope=audio.createGain(),start=audio.currentTime+index*.095;
        wave.type='sine';wave.frequency.value=tone;
        envelope.gain.setValueAtTime(.001,start);envelope.gain.exponentialRampToValueAtTime(.045,start+.018);envelope.gain.exponentialRampToValueAtTime(.001,start+.22);
        wave.connect(envelope);envelope.connect(audio.destination);wave.start(start);wave.stop(start+.23);
        wave.onended=()=>{wave.disconnect();envelope.disconnect();};
      });
    } catch {}
  }
  function persist(){
    const raw=JSON.stringify(state),ok=save(key,raw);
    if(ok)lastRaw=raw;
    byId('save-label').textContent=ok?'已自动保存 · 仅在本浏览器':'浏览器禁止保存，本次仍能玩到结尾';
    return ok;
  }
  function syncSave(){
    const raw=read(key);
    if(raw===null||raw===lastRaw)return false;
    state=joinTime(game.restore(raw));lastRaw=raw;
    if(game.recipes[selectedMeal].age>state.age)selectedMeal=phase();
    return true;
  }
  function say(text,manual=false){
    if (!manual && !prefs.voice) return;
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance==='undefined') {
      if(manual){
        notice='这台设备暂时无法朗读。';
        byId('world-guide').textContent=notice;
        if(prefs.assisted)render();
      }
      return;
    }
    try{
      speechSynthesis.cancel();
      const phrase=new SpeechSynthesisUtterance(text);
      phrase.lang='zh-CN';phrase.rate=.9;
      const voice=speechSynthesis.getVoices().find(item=>item.localService&&/^zh/i.test(item.lang));
      if(voice)phrase.voice=voice;
      speechSynthesis.speak(phrase);
    }catch{}
  }
  function mealReady(){
    return game.mealReady(state);
  }
  function guide(){
    const need=game.life.needs(state.life)[0];
    if(currentArea==='school'){
      if(need==='full'&&state.life.packedLunch)return ['canteen','在教室或食堂打开饭盒，洗好手吃午餐。'];
      if(need==='water'&&!state.life.packedWater)return ['table','书包里没带水，点「饮水」回家准备吧。'];
    }
    if(need==='water')return [state.life.cup||state.life.flask?'table':'kitchen',
      state.life.cup||state.life.flask?'点上方的饮水，拿出小花杯喝水。':'去灶台点小鸭壶，烧开水，晾温装进随身壶。'];
    if(need==='full')return mealReady()?['table','去餐桌看看，洗好手就能吃东西。']:['kitchen','去灶台看看现在能做的菜。米缸里有米，煮饭不花零钱。'];
    if(state.time?.kitchen>state.time?.now)return ['home','厨房小锅还要 '+TownTime.duration(state.time.kitchen-state.time.now)+'，先去做点别的吧。'];
    if(state.cooking) return ['kitchen','系好围裙，接着做'+game.recipes[state.cooking.kind].name+'。'];
    const meal=game.life.mealHint(state.life);
    if(meal&&currentArea==='school'&&state.life.packedLunch)return ['canteen','到'+meal+'时间啦，可以打开饭盒吃饭了。'];
    if(meal&&Object.entries(state.life.portions).some(([kind,n])=>kind!=='lemonade'&&n)){
      return ['table',meal+'准备好啦，'+(state.life.clean<=60?'洗好手再吃吧。':'到餐桌吃一份吧。')];
    }
    if(state.finished) return ['garden','故事讲完了，院子还在。今天种点自己喜欢的吧。'];
    if(phase()==='tomatoEgg'){
      if(!game.available(state,'tomato')){
        const plot=state.plots.find(item=>item?.kind==='tomato');
        if(plot){
          if(plot.growth===4)return ['bed'+state.plots.indexOf(plot),'番茄变红啦！去菜地摘下它。'];
          if(!plot.watered&&!game.rains(state))return state.held==='can'?['garden','提着水壶，去番茄地给它浇水。']:['can','番茄地的土是干的。先去田边拿起水壶。'];
          if(!state.fed&&!state.eggs&&!state.bag.egg)return ['coop','番茄在慢慢长，去给母鸡添水和谷子吧。'];
          return ['home','土已经湿润了，点菜苗看看还要多久。'];
        }
        if(state.plots.every(Boolean))return ['garden','菜地都种满了。照料萝卜，收获后就有地方种番茄。'];
        if(state.bag.tomatoSeed)return ['garden',state.held==='tomatoSeed'?'带着种子走到空地边，亲手把它们撒进土里。':'打开随身篮，拿出番茄种子，再去选一块空地。'];
        if(state.coins>=2)return ['market','带上篮子，去菜市买一包番茄种子。'];
      } else if(game.available(state,'egg'))return ['kitchen','番茄和蛋都齐啦，到厨房做第一道菜！'];
      else if(state.eggs)return ['coop','垫草里有蛋，去禽舍把它捡进篮子。'];
      else if(!state.fed)return ['coop','去给母鸡添水和谷子，过一天再看看鸡窝。'];
      else return ['home','母鸡安顿好了，等它慢慢下蛋吧。'];
    }
    if(phase()!=='tomatoEgg'){
      if(phase()==='saltChicken'&&!state.table)return ['table','回小屋摆好三副碗筷，邀请家人吃饭。'];
      const food=phase()==='colaWing'?'wing':'chicken';
      if((phase()==='saltChicken'||state.sold)&&game.available(state,food))return ['kitchen','食材齐了，一起做'+game.recipes[phase()].name+'。'];
      if((phase()==='saltChicken'||state.sold)&&state.coins>=game.prices[food])return ['poultry','去蛋肉摊挑'+game.names[food]+'，家里已经备好了调味料。'];
    }
    if(Object.keys(game.sale).some(item=>state.bag[item]))return ['market','去菜市的「摆摊」卖一样收成，换些零钱。'];
    for(const store of ['pantry','fridge']){
      if(Object.keys(game.sale).some(item=>state.stores[store][item]>0))return [store,'家里还有收成。去'+places[store][1]+'取一份放进随身篮，再去摆摊。'];
    }
    if(state.eggs)return ['coop','捡起窝里的蛋，拿到菜市摆摊。'];
    return state.fed?['home','等鸡蛋攒起来，就能去赶集啦。']:['coop','给母鸡添免费的水和谷子，明天可以捡蛋来卖。'];
  }
  const jump=(where,caption)=>action('go:'+where,caption);
  function bedroom(){
    const period=game.life.restPeriod(state.life);
    const nap=period==='noon';
    if(state.time)return head(`${TownPlayer.name}的卧室`,'我的小床','可以歇一会儿，时钟照常走。晚上 '+TownTime.hourText(state.time.bed)+' 入睡。')+actions(sleep());
    return head(`HOME · ${TownPlayer.name}的卧室`,'我的小床',nap?'午休半小时，醒来还是今天。':'准备好就睡一晚，明早七点半起床。')
      +actions(period==='night'?'':action('pause',nap?'午休半小时':'小睡一会儿','休息 30 分钟',nap),sleep());
  }
  const sleep=()=>state.time?action('pause','歇一小会儿','1 分钟后恢复精神',false,!!state.time.rest):action('rest','🌙 睡一晚','快进一个生长日，不需要真的等到明天。');
  function home(){
    const [where,clue]=guide();
    return head('HOME · 木窗边','回到小屋',state.finished?'“篮子放在门边，明天还要用呢。”':state.age===6?`门边的小凳子刚刚好。${TownPlayer.name}踮起脚，能看见窗外的菜地。`:state.age===8?`门框上多了一道身高线。这次出门，是${TownPlayer.name}记得带上篮子。`:`屋里有三把椅子。今天，要换${TownPlayer.name}来招呼大家了。`)
      +'<div class="memory">'+clue+'</div>'+actions(!state.table?action('table','🥢 摆好三副碗筷','给家人留好位置。',true):'',where!=='home'?action('go:'+where,'去'+(places[where]?.[1]||world.labels[where])+' →','',true):'',sleep(),jump('cats','🐾 找两只猫打招呼'));
  }
  function garden(){
    const growthNames=game.growthNames;
    return head('GARDEN · 我的小田',game.plotCount+' 块小菜地','仔细看看泥土和叶子。浇过水的日子才会生长，下雨天不用浇。')
      +state.plots.map((plot,slot)=>{
        let inside='';
        if(!plot){
          inside='<p class="micro">松软的空地，可以种下一包种子。</p>';
          const options=Object.keys(game.capacity).filter(kind=>state.bag[kind+'Seed']);
          const kind=options.find(kind=>state.held===kind+'Seed');
          inside+=kind?actions(action('sow:'+kind+':'+slot,'撒下手中的'+game.names[kind]+'种子','',true)):options.length?button('bag','打开随身篮拿种子'):jump('market','去买种子');
        }else{
          const total=game.capacity[plot.kind],ready=plot.growth>=total,wet=plot.watered||game.rains(state);
          inside='<div class="stats"><span>'+icons[plot.kind]+' '+game.names[plot.kind]+'</span><span>'+growthNames[plot.kind][plot.growth]+'</span></div><div class="progress" aria-label="生长 '+plot.growth+' / '+total+'">'+Array.from({length:total},(_,index)=>'<span class="'+(index<plot.growth?'done':'')+'"></span>').join('')+'</div>';
          inside+=ready?actions(action('harvest::'+slot,'收获'+game.names[plot.kind],game.harvestCount(plot)+' 份收成，可以吃也可以卖。',true)):wet?'<p class="micro">💧 土壤湿润，种子正在慢慢长。</p>':state.held==='can'?actions(action('water::'+slot,'给'+game.names[plot.kind]+'浇水','',true)):jump('can','去拿水壶');
        }
        return '<section class="slot"><b>'+world.labels['bed'+slot]+'</b>'+inside+'</section>';
      }).join('')+actions(sleep());
  }
  function market(){
    const selling=tab==='sell';
    const entries=Object.entries(selling?game.sale:game.prices);
    return head('MARKET · 巷口的种子摊','今天赶个集',`“${TownPlayer.name}来啦！是想买点什么，还是在我的摊上摆一会儿？”`)
    +'<div class="stats"><span>👛 零钱 '+state.coins+' 元</span></div><div class="subnav"><button data-act="shop:buy" aria-pressed="'+!selling+'">买东西</button><button data-act="shop:sell" aria-pressed="'+selling+'">摆摊</button></div>'
    +actions(...entries.map(([item,price])=>action((selling?'sell:':'buy:')+item,icons[item]+' '+(selling?'卖一份':'买一份')+game.names[item]+' · '+price+' 元',selling?'篮子里有 '+state.bag[item]+' 份':item.endsWith('Seed')?'一包种一格地 · '+game.capacity[item.replace('Seed','')]+' 个生长日':item==='wing'?'鸡翅来自鸡的翅膀。':item==='chicken'?'来自农场养的鸡。':item==='egg'?'母鸡下的蛋。':game.life.origins[Object.keys(game.life.stalls).find(k=>game.life.stalls[k].includes(item))]||'菜农收好的新鲜蔬菜。',!selling&&item==='tomatoSeed'&&state.age===6,selling?!state.bag[item]:state.coins<price)))
    +actions(action('source','📚 听摊主说说，肉是从哪里来的'))
    +actions(jump('garden','提着篮子回菜地'),jump('kitchen','带着食材去厨房'));
  }
  function coop(){
    const farm=animalTab==='farm';
    let content='';
    if(farm){
      content=Object.entries(farmers).map(([kind,[icon,task]])=>{
        const pet=state.farm[kind];
        return '<section class="slot"><b>'+icon+' '+game.farmNames[kind]+'</b>'+actions(!pet?action('foster:'+kind,'和农场主人一起照看它','不用把所有动物都接回家。'):action('care:'+kind,pet.cared?'今天照看过了':task,kind==='sheep'?'羊毛生长 '+pet.growth+' / 6':pet.growth>=3?'它已经熟悉你的脚步声了。':'隔天再来，它会慢慢熟悉你。',false,pet.cared),kind==='sheep'&&pet?.growth>=6?action('shear','请师傅剪羊毛'):'')+'</section>';
      }).join('');
    }else{
      content='<div class="stats"><span>🐔 母鸡</span>'+(state.animals.duck?'<span>🦆 鸭妈妈</span>':'')+(state.animals.chickAge!==null?'<span>🐤 '+(state.animals.chickAge<3?'雏鸡 '+state.animals.chickAge+'/3':'长大的母鸡')+'</span>':'')+'</div>'
      +actions(action('feed',state.fed?'今天添过水和谷子啦':'🌾 添水和谷子','家里备好了，不花零钱。',!state.fed,state.fed),action('collect','🥚 捡起窝里的蛋','垫草里有 '+state.eggs+' 枚蛋。',state.eggs>0,!state.eggs),sleep(),state.animals.chickAge===null?action('adopt:chick','接一只小母鸡 · 3 元','照料三个夜晚，看着它长大。',false,state.coins<3):'',!state.animals.duck?action('adopt:duck','接鸭妈妈回家 · 3 元','和鸡一起添水、喂食、捡蛋。',false,state.coins<3):'');
    }
    return head('BARN · 羽毛与脚印',farm?'邻家的农场':'院里的禽舍',farm?'猪、羊、鹅和狗住在邻家农场。你可以帮忙，但它们不是每天必须完成的任务。':'轻轻掀开垫草。蛋是母禽下的，捡走蛋，它还在院子里散步。')
      +'<div class="subnav"><button data-act="barn:yard" aria-pressed="'+!farm+'">我的禽舍</button><button data-act="barn:farm" aria-pressed="'+farm+'">邻家农场</button></div>'+content;
  }
  function cats(){
    return head('FRIENDS · 两个老朋友','早呀，猫咪','橘子喜欢围着脚边打转。墨点不着急，它喜欢等你先说早安。')
    +actions(action('greet:ginger','🐈 和橘子打招呼',state.cats.ginger?'它还想在你身边坐一会儿。':'蹲下来，伸出手。',true),action('greet:tux','🐈‍⬛ 向墨点眨眨眼',state.cats.tux?'它安静地陪着你。':'不抱也没关系。'),jump('home','一起回屋'));
  }
  function kitchen(){
    const meal=state.cooking?.kind||selectedMeal, recipe=game.recipes[meal];
    let page=head('KITCHEN · 家常菜谱',recipe.name,state.cooking?`东西准备好了。${TownPlayer.name}做自己够得着的，热锅和刀具交给大人。`:'一顿饭不用急着做完。先看看篮子，再想想还缺什么。')
      +window.TownWater.link(state.life,true)
      +(window.TownPlay.art(meal)||'<div class="meal-art" role="img" aria-label="'+recipe.name+'" data-meal="'+meal+'"></div>');
    if(state.cooking){
      const pos=state.cooking.step;
      if(state.time?.kitchen>state.time?.now)return page+TimeRoom.kitchen(state);
      return page+'<div class="progress">'+['备料','合作','上桌'].map((name,index)=>'<span class="'+(index<=pos?'done':'')+'">'+name+'</span>').join('')+'</div>'+actions(action('prep',recipe.steps[pos],'第 '+(pos+1)+' 步，共三步。',true));
    }
    const needed=Object.entries(recipe.needs), enough=game.canCook(state,meal);
    const missingTable=meal==='saltChicken'&&!state.table;
    const menu=Object.entries(game.recipes).sort(([a],[b])=>Number(game.canCook(state,b))-Number(game.canCook(state,a)));
    page+='<div class="subnav">'+menu.map(([item,entry])=>'<button data-act="recipe:'+item+'" aria-pressed="'+(item===meal)+'" '+(state.age<entry.age?'disabled':'')+'>'+(game.canCook(state,item)?'✓ ':'')+entry.name+(item==='plainRice'?' · 米缸有米':'')+'</button>').join('')+'</div><div class="stats">'+needed.map(([item,count])=>'<span>'+icons[item]+' '+game.names[item]+' '+game.available(state,item)+' / '+count+'</span>').join('')+'</div><p class="micro">'+(pantry[meal]||'家里有油和调味料。')+' 食材可用量含冰箱、厨房菜篮和随身篮。</p>';
    if(missingTable)page+='<p class="hint">先去餐桌摆好三副碗筷。</p>';
    return page+actions(action('cook:'+meal,'系好围裙，开始做菜',enough?'食材齐了。':'食材不齐，篮子里的东西不会被扣掉。',true,!enough||missingTable),...(!enough||missingTable?[jump(guide()[0],'顺着线索去'+(places[guide()[0]]?.[1]||world.labels[guide()[0]]))]:[]));
  }
  function storePanel(id){
    return head('KITCHEN · 家里存粮',places[id][1],'先看看家里有什么。米缸里还有米，随时可以去煮饭。')+
      actions(jump('kitchen','去灶台看看'),...(state.life.clean<=60?[action('wash','先洗手')]:[]))+
      Object.entries(state.stores[id]).filter(([k,n])=>n||state.bag[k]).sort((a,b)=>b[1]-a[1]).map(([item,count])=>{
        const dish=game.life.simpleMeals[item],tools=[];
        if(count&&game.life.snacks[item])tools.push(action('eat:'+item+':'+id,(item==='milk'?'喝':'吃')+game.names[item],'',true,state.life.clean<=60));
        if(count&&dish&&!state.cooking)tools.push(action('prepare:'+dish,'做'+game.recipes[dish].name,'',true));
        return '<div class="slot"><b>'+icons[item]+' '+game.names[item]+' × '+count+'</b>'+actions(...tools,action('deposit:'+item+':'+id,'放入一份','随身：'+state.bag[item],false,!state.bag[item]),action('withdraw:'+item+':'+id,'拿出一份','',false,!count))+'</div>';
      }).join('');
  }
  const draw={table:()=>head('家里的餐桌','一起吃饭','先洗手，再尝一小份。')+button('walk-table','在餐桌吃饭',true),home,cats,market,garden,coop,kitchen,fridge:()=>storePanel('fridge'),pantry:()=>storePanel('pantry'),can:()=>head('GARDEN · 浇水工具','水壶架','提起水壶，再回菜地浇水。')+actions(state.held==='can'?action('equip:none','放回水壶'):action('equip:can','拿起水壶'),jump('garden','走回菜地')),bedroom};
  const world=window.makeWorldControls({stateOf:()=>state,sceneOf:()=>scene,isPicture:()=>prefs.picture||graphicsFailed,isAssisted:()=>prefs.assisted,commit:perform,canStart:school?canStartActivity:null,onRecess:school?recess:null,onLocation:id=>{if(album.labels[id]||['school','home','bedroom','neighborHome','puppy','chalk','bench','table','dad','mom','piano','telescope'].includes(id))track(id);},visitLandmark:tool,openBag:()=>tool('bag'),goBook:()=>perform('source')});
  for (const [id,[,name]] of Object.entries(additions)) {
    draw[id]=()=>head('院子里的生活',name,'到了，试试这里的东西吧。')+button('walk-'+id,'打开'+name,true);
  }
  const bazaar=school?window.makeShops({
    canStart:canStartActivity,
    read:()=>state,bag:school.bag,wear,picture:()=>prefs.picture||graphicsFailed,
    wearBag(target){
      syncSave();
      if(!collection.fit(state,[],target))return false;
      lastRaw=JSON.stringify(state);
      school.refresh();
      return true;
    },
    goHome(level,item,edit){
      if(edit&&!prefs.picture&&!graphicsFailed){
        useWorld();world.dismiss();
        scene.editHome({floor:level,item,state,read:()=>state,commit:bazaar.commit,
          done:floor=>{
            areaKey='';areaDisplay('home',floor);
            byId('world-guide').textContent='点娃娃抱起来玩，点椅子或沙发坐下。';
          }});
        return;
      }
      jumpArea('home');
      if(level>1)chooseLevel(level);
      if(!prefs.picture&&!graphicsFailed)scene?.showFurnishing?.(level);
    },
    commit(type,value,slot){
      if(syncSave())render();
      const reply=game.act(state,type,value,slot);
      if(!reply.ok)return reply;
      const bag=type==='mallBuy'&&window.TownGoods.get(value)?.bag;
      if(!collection.fit(reply.state,bag?[bag]:[])){
        return {ok:false,message:'没有保存成功。请检查浏览器存储空间，零钱和物品都没有变。'};
      }
      state=reply.state;lastRaw=JSON.stringify(state);
      if(bag)school.refresh();
      render();
      return reply;
    }
  }):null;
  const neighborhood=bazaar?window.makeNeighborhood({
    read:()=>state,commit:bazaar.commit,go:visit,tour:tourHouse,work:()=>tool('work'),
    move(floor,message){
      areaKey='';jumpArea('home');
      if(floor>1)chooseLevel(floor);
      scene?.showFurnishing(floor);
      if(message)byId('world-guide').textContent=message;
    }
  }):null;
  const art=window.townArt;
  const areas={
    home:['我家','table',['table','kitchen','fridge','pantry','bedroom','home','bath','study','toys']],
    yard:['花园','orchard',['orchard','well','laundry','ginger','tux','hopscotch','ball']],
    fields:['农田','bed8',['market','can','bed0','bed6','bed8','coop']],
    coop:['农场','pasture',['pasture','coop','market','produce','poultry','can']],
    market:['集市','fair',['fair',...album.gates.map(g=>g.id),'bakery','dairy','grain','fruit','fish','produce','poultry','market']],
    street:['街坊',school?'postOffice':'neighbor',['duoduoHome','neighborHome','bridge','postOffice','neighbor','postman','child','puppy','chalk','bench']],
    school:['学校','school',[...album.campus,'bridge',...album.outings,'chalk','bench']]
  };
  const groups=Object.entries(areas);
  if(bazaar)areas.parents=['爸妈家','parentsDoor',['mom','dad']];
  const needs=[['full','hunger','饱腹','table'],['water','water','饮水','flask'],['energy','energy','精神','bedroom'],['clean','clean','清洁','bath']];
  const districtNav=byId('districts');
  districtNav.innerHTML=groups.map(([id,[label]])=>'<button data-area="'+id+'">'+art(id)+'<span>'+label+'</span></button>').join('')+
    (bazaar?'<button data-tool="mall" aria-label="云朵百货商场">'+art('mall')+'<span>商场</span></button>':'')+
    (school?'<button data-tool="park" aria-label="开心乐园">'+art('park')+'<span>乐园</span></button>':'')+
    '<button data-tool="journeys">'+art('star')+'<span>生活</span></button><button data-tool="locations">'+art('map')+'<span>地图</span></button>';
  if(bazaar)districtNav.children[0].after(districtNav.querySelector('[data-tool=mall]'));
  byId('needs').innerHTML=needs.map(([k,icon,label,dest])=>'<button data-need="'+k+'" data-need-action="'+dest+'">'+art(icon)+'<span><b>'+label+'</b><i><em></em></i></span></button>').join('');
  for(const node of document.querySelectorAll('[data-art]'))node.innerHTML=art(node.dataset.art);
  let currentArea='',currentLevel=1,areaKey='',lastSky='';
  function areaDisplay(area,level=1){
    const spatial=!prefs.picture&&!graphicsFailed;
    const layout=neighborhood?Household.key(state.life.estate):'start';
    const showPlan=area==='home'&&layout!=='start'&&spatial&&scene;
    const ids=showPlan?[...areas.home[2],'piano','telescope'].filter(id=>scene.floorOf(id)===level):
      level===2?['piano','attic','downstairs']:level===3?['telescope','downstairs']:areas[area][2];
    const displayKey=area+level+layout+(spatial?'3d':'picture')+ids.join(',');
    if(areaKey===displayKey)return;
    currentLevel=level;currentArea=area;areaKey=displayKey;
    document.body.dataset.area=area;
    for(const btn of document.querySelectorAll('[data-area]:is(button)'))btn.setAttribute('aria-pressed',String(btn.dataset.area===area));
    for(const btn of document.querySelectorAll('[data-level]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.level)===level));
    const east=area==='school'||area==='street';
    const classes=school&&area==='school'?button('classes','📚 去上课',true)+'<button data-visit="track">⚽ 去操场</button>'+button('schoolKit','打开书包'):'';
    const tour=east?classes+button('showCampus','校园全景',!classes)+button(area==='school'?'rooms':'atlas',area==='school'?'教学楼导览':'老街地图'):'';
    byId('east-picture').innerHTML=east?(area==='street'?album.northStreet(true):'')+album.map(area==='school',world.labels):'';
    const styles=spatial&&bazaar?'<span class="house-options">'+
      Object.entries(HomeLayout.styles).map(([id,label])=>'<button data-house="'+id+'">'+label+'</button>').join('')+
      '<button data-visit="frontDoor">进屋</button></span>':'';
    const flights=showPlan?'<span class="stair-links">'+
      (level>1?'<button data-visit="downstairs">↓ 下到'+(level===3?'二':'一')+'楼</button>':'')+
      (level<3?'<button data-visit="'+(level===1?'stairs':'attic')+'">↑ 上到'+(level===1?'二':'三')+'楼</button>':'')+'</span>':'';
    const family=!bazaar?'':area==='parents'?
      (spatial?'<button class="enter-parents" data-visit="parentsDoor">进屋</button>':'')+
      button('backHome',`回${TownPlayer.name}家`)+button('work','帮爸妈做事'):
      area==='home'?styles+flights+
      (level===3&&Household.key(state.life.estate)!=='start'?button('walk-secretRoom',({mint:'进花房',peach:'登钟楼',sky:'进天文台'})[state.life.estate.house],true):'')+
      (level===3?button('stars','观星'):'')+button('houses','买房搬家')+button('walk-homeBin','垃圾桶')+button('points','回收点')+
      button('furnish','布置家')+(spatial?button('villa','看全屋')+button('tour','逐层看'):'')+
      button('parents','爸妈家')+button('work','赚零钱'):area==='yard'?button('parents','爸妈家')+button('points','回收点'):button('points','回收点');
    const north=area==='market'&&school&&!prefs.picture&&!graphicsFailed?button('showNorth','北街全景',true):'';
    byId('routes').innerHTML=tour+north+family+ids.filter(id=>!classes||id!=='track').map(id=>'<button data-visit="'+id+'">'+(id==='home'?'请邻居做客':world.labels[id])+'</button>').join('');
    byId('routes').scrollLeft=0;
    markHouse();
    updateLife();
  }
  function markHouse(){
    if(neighborhood){
      const w=state.life.estate?.waste;
      const bin=byId('routes').querySelector('[data-tool="walk-homeBin"]');
      if(bin)bin.textContent='垃圾桶 '+(w?.bin.length||0)+'/'+Household.capacity;
      const pts=byId('routes').querySelector('[data-tool="points"]');
      if(pts)pts.textContent=w?.bag.length?'提袋去投放':'回收点';
    }
    const style=window.Household?.key(state.life?.estate);
    for(const b of byId('routes').querySelectorAll('[data-house]'))b.setAttribute('aria-pressed',String(b.dataset.house===style));
  }
  function track(id){
    const floor=prefs.picture||graphicsFailed?1:Number(byId('yard').dataset.floor)||1;
    if(floor>1||id==='downstairs')return areaDisplay('home',floor);
    if(!id){
      const [x,z]=(byId('yard').dataset.position||'').split(',').map(Number);
      if(Number.isFinite(z))areaDisplay(bazaar&&x<-18.2?'parents':z < -12.4?'market':x>29?'school':x>10?(z>1?'street':'market'):z>11?'fields':x<-12||x<0&&z>3?'yard':x>0?(z>0?'fields':'coop'):'home');
      return;
    }
    if(bazaar&&['mom','dad','parentsDoor','parentsBed','parentsSeat','parentsTable','parentsSink'].includes(id))return areaDisplay('parents');
    if(/^bed\d+$/.test(id)||id==='can')return areaDisplay('fields');
    if(['market','poultry','produce','coop','pasture'].includes(id))return areaDisplay('coop');
    if(id?.endsWith('Depot'))return areaDisplay(id==='marketDepot'?'market':'yard');
    if(neighborhood&&Household.key(state.life.estate)!=='start'&&['piano','telescope'].includes(id))return areaDisplay('home',floor);
    const entry=groups.find(([,a])=>a[2].includes(id));
    if(entry)areaDisplay(entry[0]);else areaDisplay('home',id==='piano'?2:id==='telescope'?3:1);
  }
  function useWorld(){
    if(prefs.assisted){prefs.assisted=false;storePrefs();assistView();applyView();render();}
  }
  function jumpArea(area){
    useWorld();world.dismiss();
    const [name,id]=areas[area];
    if(area==='school'){
      areaDisplay(area);
      if(!prefs.picture&&!graphicsFailed){scene?.setFloor(1);scene?.goDistrict(id);}
      world.travel(id);return;
    }
    if(prefs.picture||graphicsFailed){areaDisplay(area);byId('world-guide').textContent='画册里的'+name+'，点上方地点就能去。';return;}
    if(Number(byId('yard').dataset.floor)>1)scene?.setFloor(1);
    if(!scene?.goDistrict(area==='home'?'homeEntry':id)){world.travel(id);return;}
    areaDisplay(area);byId('world-guide').textContent=({home:'到餐桌吃饭，或请邻居来家里做客。',fields:state.day===1&&state.plots[8]?.growth===4?'溪边 9 号的番茄红啦。摘一颗，和鸡蛋一起炒吧。':'点土垄选一块地。种子和水壶都要自己拿。',coop:'点小牧场照料动物，点上面的鸡舍去捡蛋。',market:school?'沿大街向北走，云朵百货在左，开心乐园在右。':'点摊位买东西，点中间的小推车摆摊。',yard:'点苹果树摘果子，还能晾衣服、踢球。',street:'红顶是林奶奶家，绿顶是朵朵家。往东走过小木桥就是春芽小学。'})[area];
  }
  function visit(id){
    useWorld();

    world.travel(id);
  }
  function chooseLevel(level){
    useWorld();world.dismiss();
    if(prefs.picture||graphicsFailed){areaDisplay('home',level);world.travel(['','home','piano','telescope'][level]);return;}
    if(level===1&&Number(byId('yard').dataset.floor||1)===1)scene.goDistrict('homeEntry');
    else scene.setFloor(level);
    areaDisplay('home',level);
    if(neighborhood&&Household.key(state.life.estate)!=='start'){
      byId('world-guide').textContent=HomeLayout.styles[state.life.estate.house]+' · '+['','一楼，去厨房准备饭菜吧。','二楼，看看卧室和浴室。','三楼，点拱门进去看看。'][level];
      return;
    }
    byId('world-guide').textContent=['','一楼有厨房、卧室和书房。','二楼有钢琴和画画桌，书柜上方可以挂全家福。','把望远镜转向夜空，找找星星。'][level];
  }
  function updateLife(){
    const l=state.life,night=l.minute>=1170,rain=game.rains(state);
    const low=game.life.needs(l);
    const sky=rain?'rain':night?'moon':'time';
    if(state.time)clockRoom?.display(state);
    else {
      if(lastSky!==sky){byId('sky').innerHTML=art(sky);lastSky=sky;}
      byId('town-time').textContent=game.life.time(l.minute);
      byId('town-day').textContent='第 '+state.day+' 天 · '+(rain?'雨':night?'夜':'晴');
    }
    byId('money').textContent=state.coins+' 元';
    const meal=game.life.mealHint(l),period=game.life.restPeriod(l);
    const bedtime=state.time?l.minute>=state.time.bed-30:period==='night',noon=period==='noon';
    const restAt=currentArea==='school'&&!bedtime?'nurse':'bedroom';
    const status={
      full:meal||(low.includes('full')?'饿啦':l.full<32?'快饿啦':l.full>=85?'饱啦':'饱腹'),
      water:low.includes('water')?'渴啦':'饮水',
      energy:bedtime?'睡觉':noon?'午休':'精神',
      clean:l.clean<=60?'洗洗手':'清洁'
    };
    for(const [k,,label] of needs){
      const el=document.querySelector('[data-need="'+k+'"]');
      el.querySelector('em').style.width=l[k]+'%';el.querySelector('b').textContent=status[k];
      el.classList.toggle('need-low',k==='clean'?l.clean<=60:low.includes(k));
      if(k==='energy')el.dataset.needAction=restAt;
      const inSchool=currentArea==='school';
      el.setAttribute('aria-label',(k==='full'&&meal?meal+'时间，':'')+label+' '+l[k]+'，'+({
        full:inClass()&&l.packedLunch?'坐到我的课桌吃午餐':inSchool&&l.packedLunch?'到食堂吃饭盒里的午餐':mealReady()?'到餐桌吃东西':'到灶台做饭',
        water:inClass()?'坐到我的课桌喝水':inSchool&&!l.packedWater?'书包里没有带水':'打开随身壶，壶里还有 '+l.flask+' 杯',
        energy:bedtime?'准备睡觉':(restAt==='nurse'?'去保健室':'去卧室')+(noon?'午休':'休息'),clean:'去洗澡'
      })[k]);
    }
    const text=bedtime?'天晚啦，准备好就回卧室睡觉吧。':l.clean<=60?'小手沾了泥，吃饭前要洗干净。':'';
    const thought=byId('life-thought');
    thought.hidden=!text;thought.firstElementChild.textContent=text;
    thought.firstElementChild.dataset.needAction=bedtime?'bedroom':'bath';
    document.querySelector('[data-need="full"]').dataset.needAction=mealReady()?'table':'kitchen';
    byId('today-label').textContent=(player?TownPlayer.name:'今天')+' · '+state.age+' 岁';
  }
  function todaysPage(){
    const l=state.life,[who,line,needs,pay]=game.life.order(state);
    const list=Object.entries(needs).map(([k,n])=>game.names[k]+' × '+n).join('、');
    const next=Object.keys(needs).find(k=>state.bag[k]<needs[k]);
    const todo=[
      [l.eaten,mealReady()?'table':'kitchen','做一顿自己的饭','到灶台选一道菜，或者用米缸里的米煮饭。再去餐桌尝一小份。'],
      [l.order,next?next==='apple'?'orchard':next==='egg'?'coop':'market':'fair',who+'想买什么？',line+' 准备'+list+'，可以收到 '+pay+' 元。'],
      [l.letter==='sent',l.letter==='post'?'postman':'neighbor','给林奶奶送一封信',l.letter==='post'?'去街上找邮递员。':'看一看信封上的名字。'],
      [l.played,l.friend?'hopscotch':'child','跟朵朵约好去运动','去街坊找朵朵，再回院子跳格子或踢球。'],
      [l.line==='folded',game.rains(state)&&l.line!=='line'?'piano':'laundry',game.rains(state)&&l.line!=='line'?'雨天听琴':'帮忙收衣服',game.rains(state)?'雨天留在屋里弹一支曲子。':'晾好衣服，过一个小时来收。']
    ];
    if(game.rains(state)&&l.line!=='line')todo[4][0]=l.music;
    const done=id=>Object.hasOwn(l.outings,id);
    todo.splice(1,0,
      [state.journal.daily.visit===2||state.journal.daily.guest,'duoduoHome','去朵朵家敲敲门','绿屋顶就在老街上，过桥还可以一起去学校。'],
      [done('math')&&done('nature'),'school','去学校上课','小兔班有数学课和自然课，已上 '+(Number(done('math'))+Number(done('nature')))+' / 2 节。'],
      [done('visit'),'neighborHome','去林奶奶家串门','翻开旧相册，听奶奶讲小时候的故事。'],
      [done('host'),'home','请邻居来做客','招待林奶奶，或和朵朵一起折纸。'],
      [done('drawing'),'chalk','在操场画彩粉笔画','两种颜色叠在一起，会有什么变化？'],
      [done('reading'),'bench','树下读绘本','在长椅上给小兔的故事选一个结尾。']);
    if(state.day===1){
      const veggie=game.available(state,'tomato')>0,egg=game.available(state,'egg')>0;
      const here=state.cooking?'kitchen':!veggie&&state.plots[8]?.kind==='tomato'?'bed8':!egg&&state.eggs?'coop':'kitchen';
      todo.splice(1,0,[state.meals.tomatoEgg>0,here,'做第一盘番茄炒鸡蛋','家人种的番茄在溪边 9 号，母鸡下的蛋在鸡窝。']);
    }
    const items=todo.map(([done,to,name,copy])=>'<button class="daily-task" data-tool="walk-'+to+'"><b>'+(done?'✓ ':'')+name+'</b><small>'+(done?'今天做过啦':copy)+'</small><span>›</span></button>').join('');
    book('第 '+state.day+' 天　·　'+game.life.time(l.minute),'今天想做点什么？','<p>挑一件感兴趣的就好。明天会有新的小订单。</p>'+items);
  }
  areaDisplay('home');
  let activeAt=Date.now(),activeSeconds=0;
  if(liveTown){
    clockRoom=TimeRoom.mount({wear,state:()=>state,started:()=>prefs.started,
      visit:id=>{world.dismiss();visit(id)},today:todaysPage,
      saveConfig:config=>{save(timeKey,JSON.stringify(config));TownTime.config=config;syncClock(true);}
    });
  }
  let lastClockMinute=Math.floor(Date.now()/60000);
  function syncClock(force=false){
    if(!liveTown||document.hidden&&!force)return;
    const now=Date.now(),old=state.time;
    const ready=old.kitchen>old.now&&now>=old.kitchen||old.rest&&now>=old.rest||old.dough>old.now&&now>=old.dough;
    if(!force&&!ready&&state.life.minute===TownTime.minute(new Date(now))&&Math.floor(now/60000)===lastClockMinute){
      clockRoom.tick(state,now);return;
    }
    lastClockMinute=Math.floor(now/60000);
    const loaded=syncSave();
    state=game.live(state,now);
    const t=state.time;
    persist();
    if(loaded||old.day!==t.day||force)render();
    else{
      updateLife();scene?.update(state);
      if(['kitchen','laundry','bedroom','nurse','coop','pasture','double','parentsBed'].includes(world.current)||/^bed\d+$/.test(world.current||''))world.draw();
      else world.badges();
      if(prefs.assisted&&['kitchen','coop','garden','bedroom'].includes(place))render();
    }
    clockRoom.tick(state,now);if(old.asleep!==t.asleep)updateMusic();
  }

  const touchClock=()=>{activeAt=Date.now();};
  for(const event of ['pointerdown','keydown'])document.addEventListener(event,touchClock,{passive:true});
  // Count active foreground play only. The clock must never replace a half-filled order or seed tray.
  setInterval(()=>{
    if(liveTown)return syncClock();
    if(document.hidden||!prefs.started||document.querySelector('dialog[open]')||Date.now()-activeAt>60000||state.life.minute>=1320)return;
    if(++activeSeconds<5)return;
    activeSeconds=0;
    if(syncSave())render();
    const previous=state.life.minute,period=game.life.restPeriod(state.life);
    state=game.act(state,'clock').state;
    persist();updateLife();
    if([470,480,500,1070,1080,1100,1170].some(m=>previous<m&&state.life.minute>=m)||previous%30===0)scene?.update(state);
    const changed=period!==game.life.restPeriod(state.life);
    if(changed&&prefs.assisted&&place==='bedroom')render();
    else if(['laundry','telescope'].includes(world.current)||changed&&(!world.current||['bedroom','nurse'].includes(world.current)))world.draw();
  },1000);

  function assistView(){
    document.body.classList.toggle('assisted',prefs.assisted);
    byId('paper').hidden=byId('assist-nav').hidden=!prefs.assisted;
    document.querySelector('[data-tool="assist"]').setAttribute('aria-expanded',String(prefs.assisted));
    byId('moment').style.visibility=prefs.assisted?'visible':'hidden';
  }
  function render(){
    syncOutfit();
    const prior=document.activeElement, panelFocus=byId('panel').contains(prior);
    const focusKey=panelFocus?prior.dataset.act:null;
    updateLife();
    const [part,title,line]=chapters[phase()];
    byId('chapter').textContent=state.finished?'尾声　/　自由生活':part+`　/　${TownPlayer.name} `+state.age+' 岁';
    byId('chapter-title').textContent=state.finished?'院子里的下一天':title;byId('chapter-line').textContent=state.finished?'故事收进了手记。窗外的菜还在长，两只猫也还在等你。':line;
    byId('folio').textContent='生活第 '+state.day+' 天';
    const view=prefs.picture||graphicsFailed?'画册':variant==='2d'?`绘本${TownPlayer.name}`:'立体院子';
    byId('weather').textContent=state.time?TownTime.seasons[state.time.season]+'天 · '+TownTime.names[state.time.kind]+' · '+view:(game.rains(state)?'☂ 春雨':'☀ 晴日')+'　·　'+view;
    byId('pocket').textContent='👛 '+state.coins+' 元　 ·　🧺 篮子里 '+Object.values(state.bag).reduce((sum,count)=>sum+count,0)+' 份';
    byId('held-tool').textContent=state.held?(state.held==='can'?'水壶':game.names[state.held]):'';
    byId('places').innerHTML=Object.entries(places).map(([id,[icon,name]])=>'<button class="place" aria-pressed="'+(id===place)+'" data-go="'+id+'"><i>'+icon+'</i><span>'+name+'</span></button>').join('');
    byId('notice').hidden=!notice;byId('notice').textContent=notice;
    if(prefs.assisted)byId('panel').innerHTML=draw[place]();
    scene?.update(state);
    if(neighborhood&&currentArea==='home')areaDisplay('home',currentLevel);
    markHouse();
    world.draw();
    if(panelFocus){
      const next=[...byId('panel').querySelectorAll('button:not(:disabled)')].find(control=>focusKey?control.dataset.act===focusKey:prior.dataset.tool&&control.dataset.tool===prior.dataset.tool);
      (next||byId('panel').querySelector('h2')).focus({preventScroll:true});
    }
  }
  function move(where,fromScene=false){
    if(!Object.hasOwn(places,where)){if(world.labels[where])visit(where);return;}
    if(!prefs.assisted){visit(where);return;}
    place=where;notice='';if(where==='kitchen')selectedMeal=phase();
    if(where==='market')tab=guide()[1].includes('摆摊')?'sell':'buy';
    if(where==='coop')animalTab='yard';
    if(!fromScene)scene?.focus(where);render();say(byId('panel').querySelector('.narration').textContent);
    byId('panel').querySelector('h2').focus({preventScroll:true});
    if(matchMedia('(max-width:900px)').matches)byId('paper').scrollIntoView({block:'start'});
  }
  function book(kicker,title,body,buttons=button('close','合上',true)){
    world.dismiss();
    byId('book-kicker').textContent=kicker;byId('book-title').textContent=title;byId('book-body').innerHTML=body;byId('book-actions').innerHTML=buttons;
    if(!byId('book').open)byId('book').showModal();
    byId('book').scrollTop=0;
  }
  const fileInput=byId('save-file');
  let pendingSave=null;
  const summary=s=>'第 '+s.day+' 天 · '+game.life.time(s.life.minute)+' · '+s.age+' 岁 · '+s.coins+' 元'
    +(school?' · 衣橱 '+(s.life.closet?.pieces.length||0)+' 件 / '+(s.life.closet?.sets.length||0)+' 套':'');
  function settings(){
    pendingSave=null;
    const toggles=[['music','背景轻音乐'],['sound','动作音效'],['voice','故事朗读']].map(([key,name])=>
      '<button data-act="'+key+'" aria-pressed="'+prefs[key]+'">'+name+'<span>'+(prefs[key]?'开':'关')+'</span></button>').join('');
    book(`${TownPlayer.name}的生活小镇`,'设置与存档',
      (player?'<section class="player-card"><strong>我叫'+esc(TownPlayer.name)+'</strong>'+button('rename','改名字')+'</section>':'')+
      '<div class="sound-options">'+toggles+'</div>'+
      '<section class="save-card"><strong>游戏进度</strong><p>'+summary(state)+'</p>'+
      '<div class="save-options"><button data-act="exportSave" class="primary">导出存档</button><button data-act="importSave">导入存档</button></div>'+
      '<small id="file-status" role="status">'+(school?'导出包含小镇进度、衣服、配饰、搭配中的书包和手绘布贴，以及走姿、书包屋和整理进度，也可单独导入试玩版的书包文件。':'换设备时，把导出的 JSON 文件带到新设备上导入。')+'</small></section>'+
      (liveTown?button('timeSettings','时钟、作息与城市天气'):'')+
      '<details class="play-help"><summary>怎么玩</summary><p>点地面走路，点物品互动。拖动环顾四周，双指或加减键缩放。下方的图画能带你到不同街区。</p>'+(school?'<p>点顶部「换装」挑选经典造型和动作，或进「换装屋」分别试戴帽子、发夹、眼镜、围巾和袜子，给衣服画印花。在「书包」里选自己的款式，点书包小图看背面。点「收藏」保存单件或连同书包保存整套，在「我的衣橱」里就能随时换穿。在立体视角点地面出发，点顶部步速切回普通走跑，按住 Shift 也能跑。点单车骑行，方向键或摇杆控制。到书包屋画图、整理书包、骑车送信或去上学。上学日按到校次数计，和小镇日历分开。</p><p>按住金色圆圈里的东西，提壶倾斜倒水，或拿锅铲在锅里画圈翻炒。也可以选中物品后按住回车键。到餐桌装好饭盒和随身壶，在小兔班点「坐到我的课桌」。从书包里拖出饭盒和水壶，再把饭菜或杯子送到嘴边。</p>':'')+'<p>点左上角的钟，听时间、拨指针、看四季。小镇跟着设备的时间走。小睡、吃饭或做家务不会让时钟快进。晚上自动入睡，早上自动醒来。家长可以在时钟里调整作息。</p><p>湿润的菜地每过 24 小时长一阶段。萝卜、胡萝卜、番茄和茄子分别需要 2、3、4、5 个阶段。离开很久家人会帮忙，点物品看计时。晴天在外面晾衣，雨雪天可以拿进屋。</p></details>',
      '<button data-act="restartAsk" class="restart-link">重新开始</button>'+button('close','完成',true));
  }
  function downloadSave(){
    const status=byId('file-status');
    try{
      const file=new Blob([collection?collection.exportSave(state):game.exportSave(state)],{type:'application/json'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(file);
      link.download='小满的生活小镇-第'+state.day+'天-'+game.life.time(state.life.minute).replace(':','')+'.json';
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      status.textContent='已请求下载。请保存好这份 JSON 文件。';
    }catch{status.textContent='无法导出，请检查浏览器的下载设置。';}
  }
  fileInput.addEventListener('change',async()=>{
    const file=fileInput.files[0],status=byId('file-status');
    fileInput.value='';
    if(!file||!status)return;
    if(file.size>(collection?13:1)*1024*1024){status.textContent=`无法导入，存档文件太大了。请选择${TownPlayer.name}导出的 JSON 文件。`;return;}
    let next=null;
    try{
      const text=await file.text();
      if(collection)next=collection.parse(text);
      else {const town=game.importSave(text);if(town)next={state:town};}
    }catch{}
    if(!status.isConnected||!byId('book').open)return;
    if(!next){status.textContent='无法导入，文件损坏或版本不兼容。原来的进度没有改变。';return;}
    pendingSave=next;
    const confirmButtons=button('settings','取消')+'<button class="primary" data-act="confirmImport">确认导入</button>';
    if(!next.state){
      book('导入书包','把这份书包收藏加到书包屋吗？','<p>将合并书包款式，保留较新的整理进度。小镇的进度不会改变。</p>',confirmButtons);
      return;
    }
    book('导入存档','要换成这份进度吗？',
      '<div class="save-card"><small>当前进度</small><strong>'+summary(state)+'</strong><small>即将导入</small><strong>'+summary(next.state)+'</strong></div>'+
      '<p>确认后会覆盖本机的游戏进度和衣橱'+(next.school?'，包括书包收藏':'')+'，声音和视角设置会保留。想保留当前进度，可以先取消并导出。</p>',confirmButtons);
  });
  byId('book').addEventListener('close',()=>{
    if(!byId('book').open)pendingSave=null;
  });
  function confirmImport(){
    if(!pendingSave)return;
    const next=pendingSave.state;
    if(next){
      next.tick=Date.now();
      if(liveTown)Object.assign(next,joinTime(next));
    }
    const raw=JSON.stringify(next);
    if(collection?!collection.apply(pendingSave):!save(key,raw)){
      settings();byId('file-status').textContent='无法导入，请允许浏览器保存数据或腾出空间。原来的进度没有改变。';return;
    }
    pendingSave=null;
    if(!next){
      school.refresh();settings();
      byId('file-status').textContent='已导入书包收藏，去书包屋试背吧！';return;
    }
    state=next;lastRaw=raw;
    school?.reset();
    selectedMeal=phase();place='home';tab='buy';animalTab='yard';activeSeconds=0;
    byId('book').close();
    world.dismiss();
    if(scene?.floor>1)scene.setFloor(1);
    scene?.goDistrict('homeEntry');areaDisplay('home');
    notice='已导入第 '+state.day+' 天的存档，欢迎回家！';
    byId('world-guide').textContent=notice;
    render();
  }
  function interactive(){
    return !!school&&!prefs.picture&&!graphicsFailed&&!prefs.assisted;
  }
  function inClass(){
    if(!interactive())return false;
    // Dismissing a room's info panel doesn't move Xiaoman out of it.
    const {target,motion}=byId('yard').dataset;
    return world.current==='school'||target==='school'&&motion==='idle';
  }
  function refused(message){return {ok:false,message,state};}
  function finishAction(result,type,value,onResult){
    notice=result.message;
    if(result.ok){state=result.state;persist();feedback(type,value);}
    onResult?.(result);
    render();
    if(school&&result.needsCare){
      const action={equip:'拿工具',sow:'播种',water:'浇水',feed:'喂小动物',care:'照料小动物',checkout:'买东西',buy:'买东西',
        greet:'陪猫咪玩',work:'帮忙赚零钱',hang:'晾衣服',fold:'收衣服',outing:'参加活动',winter:'玩雪'};
      const gameName={bath:'洗澡',ball:'踢球',hopscotch:'跳格子',study:'读书',toys:'玩玩具',rope:'跳绳'};
      canStartActivity((type==='activity'&&gameName[value])||action[type]||'继续',()=>byId('book').close());
    }else say(notice);
    if(type==='prep'&&result.ok&&!state.cooking){
      selectedMeal=phase();
      if(prefs.assisted)move('table');
    }
    return result;
  }
  function tryAction(type,value,slot){
    if(currentArea==='school'||inClass()){
      if(type==='eatBox'&&!state.life.packedLunch)return refused('书包里没有午餐，回家把饭盒装好吧。');
      if((type==='pour'||type==='drink')&&!state.life.packedWater)return refused('书包里没有水，回家装好随身壶吧。');
    }
    return game.act(state,type,value,slot);
  }
  // Closing a routine invalidates its callbacks, including those of a cancelled gesture.
  let session=0;
  document.addEventListener('close',event=>{
    if(!['routine','lesson','park'].includes(event.target.id)||event.target.open)return;
    if(event.target.id!=='park')session++;
    if(byId('book').open)byId('book').querySelector('.water-row button:enabled')?.focus({preventScroll:true});
  },true);
  function notebook(){
    return state.life.notebook||window.XiaomanNotes.get(state.life,collection.store().packed);
  }
  function recess(){
    if(!interactive()||!readyToExplore())return;
    if(!XiaomanNotes.aidDue(state.life,state.day)||state.time?.asleep)return;
    if(playAid('event')){
      // Mark the actual visit, not completion. Leaving the teacher in charge
      // must not replay the fall every time the child returns to the field.
      XiaomanNotes.metFriend(notebook(),state.day);persist();
    }
  }
  function playAid(mode){
    if(!scene?.performRoutine||prefs.picture||graphicsFailed)return false;
    const items=Packing.carried(notebook().items,SchoolLunch.supplies(state.life));
    return scene.performRoutine({id:'aid',mode,items,say,leave(){
      if(mode==='event')byId('world-guide').textContent='老师在照顾朵朵。以后可以在操场练习，也能去保健室上急救课。';
    },finish(entry){
      syncSave();
      if(!state.memories.includes(entry)){state.memories.push(entry);persist();}
    }});
  }
  // The timetable advances on arrival. The zipped bag still belongs to Xiaoman.
  function openKit({draft=false,pack,leave}={},first){
    if(!school||byId('school-kit')?.open)return;
    if(syncSave())render();
    const supplies=window.SchoolLunch.supplies(state.life);
    const items=window.Packing.carried(notebook().items,supplies);
    const depart=()=>{leave?.();useWorld();};
    window.SchoolKit.open({
      items,draft,say,first,supplies,practice:()=>playAid('practice'),weather:state.time?.kind||'sun',
      gear:scene?.gear,bring:interactive()&&scene?.setGear?id=>{
        depart();scene.setGear(id);
        byId('world-guide').textContent=id?'在户外就能用啦，进屋会自动收好。':'已经放回书包啦。';
      }:null,
      pack:pack||(()=>school.open('pack')),
      canStart:name=>canStartActivity(name,()=>{byId('school-kit')?.close();leave?.();},'我的书包'),
      remember(text){
        syncSave();
        if(!state.memories.includes(text)){state.memories.push(text);persist();}
      },
      jump:()=>perform('activity:rope'),
      use(id,subject){
        depart();
        if(subject){
          if(prefs.picture&&!graphicsFailed)tool('view');
          if(!interactive())return classMenu();
          chooseClass(subject,id);return;
        }
        if(id==='water')return tool(state.life.packedWater?'flask':'goBoil');
        if(id==='lunch'){
          if(!state.life.packedLunch)return tool('goPack');
          if(inClass())return openDesk();
          if(currentArea==='school')return visit('canteen');
          return tool('goPack');
        }
      }
    });
  }
  function readyToExplore(){
    if(syncSave())render();
    return !!school&&prefs.started&&!document.querySelector('dialog[open]');
  }
  // This prompt is triggered by an activity, never by walking or the clock.
  function canStartActivity(name,leave,label){
    if(syncSave())render();
    const l=state.life,low=game.life.needs(l);
    if(!low.length)return true;
    const prompt=byId('activity-needs'),choices=byId('activity-choices');
    if(prompt.open)return false;
    const hungry=low.includes('full'),thirsty=low.includes('water');
    const title=TownPlayer.name+(hungry&&thirsty?'又饿又渴啦':hungry?'饿啦':'渴啦');
    const copy='先'+(hungry&&thirsty?'吃饭、喝水':hungry?'吃点东西':'喝点水')+'，再'+name+'吧。';
    byId('activity-title').textContent=title;
    byId('activity-label').textContent=label||(document.querySelector('#park[open],#fair-game[open]')?'开心乐园':
      byId('boutique')?.open?'今天我来帮忙':currentArea==='school'?'春芽小学':areas[currentArea]?.[0]||`${TownPlayer.name}的生活小镇`);
    byId('activity-copy').textContent=copy;
    choices.replaceChildren();
    const home=id=>{jumpArea('home');visit(id);};
    function offer(need,label,go){
      const btn=document.createElement('button');
      btn.dataset.help=need;
      btn.innerHTML=art(need==='full'?'hunger':'water')+'<span>'+label+'</span><b aria-hidden="true">›</b>';
      btn.onclick=()=>{prompt.close();leave?.();go();};
      choices.append(btn);
    }
    if(hungry){
      if(inClass()&&l.packedLunch)offer('full','在课桌吃午餐',()=>openDesk());
      else if(currentArea==='school'&&l.packedLunch)offer('full','去食堂吃饭盒里的午餐',()=>visit('canteen'));
      else if(Object.keys(game.life.snacks).some(item=>state.bag[item]))offer('full','打开随身篮吃点东西',()=>tool('bag'));
      else if(mealReady())offer('full','回餐桌吃东西',()=>home('table'));
      else offer('full','去灶台做饭',()=>home('kitchen'));
    }
    if(thirsty){
      if(!l.flask&&!l.cup)offer('water',l.kettle===2?'回家装水':'回家烧水',()=>home('kitchen'));
      else if(currentArea==='school'&&!l.packedWater)offer('water','回家喝水',()=>{jumpArea('home');tool('flask');});
      else offer('water',inClass()?'在课桌喝水':'拿出随身壶喝水',()=>tool('flask'));
    }
    prompt.querySelector('[data-continue]').onclick=()=>prompt.close();
    prompt.querySelector('[data-read-needs]').onclick=()=>say(title+'。'+copy+Array.from(choices.children,b=>b.querySelector('span').textContent).join('。'),true);
    prompt.showModal();say(title+'。'+copy);
    return false;
  }
  function classMenu(){
    if(!interactive()){
      book('春芽小学','课堂需要立体视角',graphicsFailed?'当前浏览器无法显示立体课堂。仍可在小兔班参加课堂问答。':'切换到立体视角，就能坐到课桌前上课。',
        (graphicsFailed?'':button('enterClasses','切换到立体视角',true))+button('close','继续逛逛'));
      return;
    }
    book('春芽小学 · 课堂','今天想上什么课？',window.XiaomanNotes.schedule(world.labels),button('close','继续逛逛'));
  }
  function chooseClass(subject,item){
    if(subject==='firstaid'&&interactive()){
      byId('book').close();
      world.travel('nurse',undefined,undefined,()=>openLesson(subject));return;
    }
    const room=Object.keys(window.XiaomanNotes.subjects).find(id=>window.XiaomanNotes.subjects[id].includes(subject));
    if(!room||!interactive())return;
    byId('book').close();
    if(!canStartActivity(subject==='library'?'读绘本':'上'+window.Stationery.subjects[subject].name+'课',null,'春芽小学'))return;
    world.travel(room,undefined,undefined,()=>openLesson(subject,item));
  }
  function openLesson(subject,item){
    if(subject==='firstaid'&&world.current==='nurse'&&readyToExplore()){
      if(!playAid('class'))openKit({},'firstaid');
      return;
    }
    if(!interactive()||!window.XiaomanNotes.subjects[world.current]?.includes(subject)||!readyToExplore())return;
    if(!canStartActivity(subject==='library'?'读绘本':'上'+window.Stationery.subjects[subject].name+'课'))return;
    const ticket=++session;
    const started=scene?.performRoutine({id:'lesson',subject,item,items:[...notebook().items],
      load:(sketch=false)=>notebook().subjects[sketch?'sketch':subject]||null,
      save(page,sketch=false){
        if(session!==ticket||!window.Stationery.valid(page))return false;
        syncSave();
        notebook().subjects[sketch?'sketch':subject]=JSON.parse(JSON.stringify(page));
        return persist();
      },
      finish(){
        if(session!==ticket)return;
        const text=subject==='library'?'和同学在图书馆读了《一封寄给春天的信》。':
          '和同学上了'+window.Stationery.subjects[subject].name+'课，作品留在了课堂本里。';
        if(!state.memories.includes(text)){state.memories.push(text);persist();}
      }
    });
    if(!started)byId('world-guide').textContent=`${TownPlayer.name}还在准备，请稍后再选一次。`;
  }
  function openPark(){
    if(!readyToExplore())return;
    const action={id:'park',canStart:(name,leave)=>canStartActivity('玩'+name,leave),read:()=>notebook(),score(id,points){
      syncSave();window.XiaomanNotes.record(notebook(),id,points);return persist();
    }};
    if(prefs.picture||graphicsFailed)window.FunFair.open({friend:window.SchoolFriends.names[0],score:action.score,canStart:action.canStart});
    else if(!scene?.performRoutine(action))byId('world-guide').textContent=`${TownPlayer.name}还在准备，请稍后再进乐园。`;
  }
  function openDesk(food){
    if(!inClass()||byId('routine')?.open)return;
    if(syncSave())render();
    const ticket=++session;
    const started=scene?.performRoutine({
      id:'desk',title:'我的课桌',food,read:()=>state.life,
      commit(encoded){
        if(ticket!==session||!inClass())return refused('先坐到小兔班的课桌前吧。');
        if(syncSave())render();
        const dish=typeof encoded==='string'&&encoded.startsWith('eatBox:')?encoded.slice(7):'';
        if(!['wash','pour','drink'].includes(encoded)&&!state.life.lunchBox.includes(dish))return refused('请从饭盒里选一份饭菜。');
        const type=dish?'eatBox':encoded;
        return finishAction(tryAction(type,dish),type,dish);
      }
    });
    if(!started){
      session++;
      byId('world-guide').textContent=`${TownPlayer.name}还在准备，请稍后再坐到课桌前。`;
    }
  }
  function perform(encoded,onResult){
    const cooking=state.cooking;
    syncSave();
    const [type,value,index]=encoded.split(':');
    if(school&&type==='outing'&&['math','nature'].includes(value)&&!canStartActivity('上课'))return refused(`先照顾好${TownPlayer.name}再上课吧。`);
    if(type==='music'){tool('music');settings();return;}
    if(type==='exportSave'){downloadSave();return;}
    if(type==='importSave'){fileInput.click();return;}
    if(type==='confirmImport'){confirmImport();return;}
    if(type==='go'){move(value);return;}
    if(type==='prepare'){move('kitchen');selectedMeal=value;render();return;}
    if(type==='shop'||type==='barn'||type==='recipe'){
      if(type==='shop')tab=value;else if(type==='barn')animalTab=value;else selectedMeal=value;
      notice='';render();return;
    }
    if(type==='voice'){prefs.voice=!prefs.voice;storePrefs();settings();if(prefs.voice)say(`你好，我是${TownPlayer.name}。`);else window.speechSynthesis?.cancel();return;}
    if(type==='sound'){prefs.sound=!prefs.sound;storePrefs();settings();feedback('sound');return;}
    if(type==='restartAsk'){book('重新翻开手记','真的回到第一天吗？',`<p>会清除本浏览器中${TownPlayer.name}的篮子、作物和故事进度，不能撤销。</p>`,button('close','保留院子',true)+button('restart','确认重新开始'));return;}
    if(type==='source'){book('集市小问答','鸡蛋和鸡肉，一样吗？',`<p>母鸡下蛋以后，还能在院子里散步。鸡翅是鸡身上的一部分；我们吃的鸡肉，来自已经死去的鸡。</p><p>${TownPlayer.name}可以继续问，也可以先牵着家人的手走一会儿。家里的伙伴不会消失。</p>`);return;}

    const slot=['deposit','withdraw'].includes(type)||type==='eat'&&['bag','fridge','pantry'].includes(index)?index:index===undefined?undefined:Number(index);
    const finish=result=>finishAction(result,type,value,onResult);
    const check=()=>{
      if(type==='prep'&&(state.cooking?.kind!==cooking?.kind||state.cooking?.step!==cooking?.step)){
        return refused('灶台上的步骤变了，看看现在该做什么吧。');
      }
      return tryAction(type,value,slot);
    };
    const preview=check();
    // Opening the water panel dismisses the room card. Keep its original location.
    const room=type==='drink'||type==='pour'?waterRoom:world.current;
    const simpleLunch=['locker','canteen'].includes(room)&&['eat','eatBox','pour','drink'].includes(type);
    if(!preview.ok||!interactive()||simpleLunch)return finish(preview);
    const routine=window.KitchenMoves.action(type,value,state);
    if(!routine)return finish(preview);
    if(byId('routine')?.open)return refused('先完成手上的动作吧。');
    const ticket=++session;
    let settled=false;
    const started=scene?.performRoutine({...routine,commit(){
      if(ticket!==session||settled||!interactive())return false;
      settled=true;
      syncSave();
      return finish(check()).ok;
    }});
    if(!started){
      settled=true;
      return finish(refused(`${TownPlayer.name}还在准备，稍后再试一次吧。`));
    }
    return {pending:true,ok:false,message:'',state};
  }
  function applyView(){
    const pic=prefs.picture||graphicsFailed;
    areaDisplay(currentArea,currentLevel);
    byId('stage').classList.toggle('picture-mode',pic);
    if(school){
      document.body.classList.toggle('picture-school',pic);
      if(pic)scene?.stopTrip?.();
    }
    for(const btn of byId('pins').children){
      const alias=assistPlace(btn.dataset.object);
      if(prefs.assisted)btn.dataset.go=alias;else delete btn.dataset.go;
    }
    byId('yard').hidden=pic;byId('picture').hidden=!pic;
    for(const name of ['left','right','zoomIn','zoomOut','resetView'])document.querySelector('[data-tool="'+name+'"]').hidden=pic;
    byId('camera-guide').hidden=pic;
    const toggle=document.querySelector('[data-tool="view"]');toggle.textContent=graphicsFailed?'画册模式':pic?'立体视角':'画册视角';toggle.disabled=graphicsFailed;
  }
  function initScene(){
    if(scene||graphicsFailed)return;
    try{scene=window.makeYard(byId('yard'),id=>{
      if(prefs.picture||graphicsFailed)return;
      if(!prefs.assisted||scene?.homeItem?.(id)||id==='homeBin'||id==='secretRoom'||id?.endsWith('Depot')){world.arrive(id);track(id);return;}
      const dest=assistPlace(id);
      if(dest!==place)move(dest,true);
    },{school,canApproach:world.canApproach,onStart:world.start,onFrame:world.layout,onNear:id=>{world.nearby(id);if(byId('yard').dataset.motion==='idle'&&byId('yard').dataset.target==='ground')track(null);}});scene.update(state);if(school)scene.goDistrict('homeEntry');}
    catch(error){console.warn('场景载入失败',error);graphicsFailed=true;byId('save-label').textContent='设备使用画册场景，所有玩法都可继续。';}
  }
  let atStove=false,waterRoom=null;
  function showWater(kitchen,note='',step=''){
    atStove=kitchen;
    book(`${TownPlayer.name}的日常 · 饮水`,kitchen?'厨房里的小鸭壶':'我的随身壶',
      window.TownWater.panel(state.life,kitchen,esc(note),step),
      (kitchen&&state.life.flask&&!state.life.packedWater?button('goPack','去餐桌装书包'):'')+button('close','收好'));
  }
  function waterStep(step){
    if(!byId('book').open||!byId('book-body').querySelector('.water-tray'))return;
    if(!['pour','drink'].includes(step)&&!(atStove&&['fillKettle','boil','fillFlask'].includes(step)))return;
    if(currentArea==='school'&&!state.life.packedWater){tool('flask');return;}
    perform(step,result=>{
      showWater(atStove,result.message,result.ok?step:'');
      if(!byId('routine')?.open)byId('book').querySelector('.water-row button:enabled')?.focus({preventScroll:true});
    });
  }
  function tourHouse(style,level,inside=false){
    if(!bazaar||graphicsFailed)return;
    if(!scene)initScene();
    const chosen=Household.key(state.life.estate);
    world.dismiss();
    scene?.tourHome({
      doTask:(task,side)=>perform('houseTask:'+task+(side?':'+side:'')),
      care:()=>state.life.homeCare||{},
      style:style||(chosen==='start'?'mint':chosen),chosen,level,inside,
      owned:id=>Household.has(TownGoods.read(state),id),
      enter(id,floor){
        if(syncSave())render();
        if(id!==Household.key(state.life.estate)){
          if(!prefs.started)tool('start');
          neighborhood.ask(id);return;
        }
        markHouse();
        useWorld();
        if(prefs.picture)tool('view');
        if(!prefs.started)tool('start');
        if(!floor)tool('villa');
        else{
          jumpArea('home');
          if(floor>1)chooseLevel(floor);
        }
      }
    });
  }
  function tool(name){
    const dialog=byId('book');
    if(neighborhood){
      if(['houses','points','homeBin','secretRoom'].includes(name)||name.endsWith('Depot')){
        dialog.close();world.dismiss();
        if(name==='houses')return neighborhood.shop();
        if(name==='points')return neighborhood.points();
        if(name==='homeBin')return neighborhood.bin();
        if(name==='secretRoom')return tourHouse(state.life.estate?.house,3,true);
        return neighborhood.depot(name);
      }
    }
    if(name==='tour'){
      dialog.close();tourHouse(null,byId('yard').dataset.view==='villa'?0:currentLevel);return;
    }
    if(bazaar&&name==='parents'){
      dialog.close();useWorld();world.dismiss();
      if(prefs.picture||graphicsFailed||scene?.showVilla(true)){
        areaDisplay('parents');
        byId('world-guide').textContent='水井西边就是爸妈家。进屋找他们聊聊天吧。';
      }
      return;
    }
    if(name==='backHome'){jumpArea('home');return;}
    if(bazaar&&['mall','work','mom','dad','furnish','stars','villa'].includes(name)){
      dialog.close();syncSave();
      if(name==='villa'){world.dismiss();if(scene?.showVilla?.()){
        areaDisplay('home',1);markHouse();byId('routes').scrollLeft=0;
        byId('world-guide').textContent='选一栋喜欢的房子，拖动画面看看花园。点大门进屋。';
      }return;}
      bazaar.open(name,currentLevel);return;
    }
    if(name==='park'){dialog.close();openPark();return;}
    if(name==='classes'){classMenu();return;}
    if(name==='enterClasses'){useWorld();if(prefs.picture)tool('view');classMenu();return;}
    if(name==='studio'){dialog.close();school?.open('studio');return;}
    if(name==='schoolKit'){dialog.close();openKit();return;}
    if(name==='desk'){openDesk();return;}
    if(name==='flask'||name==='boilWater'){
      if(inClass()){openDesk();return;}
      if(window.SchoolLunch&&currentArea==='school'&&!state.life.packedWater){
        const stocked=state.life.flask>0;
        book('我的书包','没有带饮用水',stocked?'随身壶还在家里，回餐桌把它放进书包吧。':'随身壶没水了，回家把水烧好晾温，再装进书包吧。',
          button(stocked?'goPack':'goBoil',stocked?'回家装书包':'回家烧水',true)+button('close','收好'));
        return;
      }
      waterRoom=world.current;
      showWater(waterRoom==='kitchen'||prefs.assisted&&place==='kitchen');return;
    }
    if(name==='goPack'){dialog.close();if(currentArea!=='home')jumpArea('home');visit('table');return;}
    if(name==='goBoil'){dialog.close();jumpArea('home');visit('kitchen');return;}
    if(name==='rename'&&player){
      book('我的小镇','想换个什么名字？','<p>只改这个浏览器里的小名，房子、书包和进度都会留着。</p>',
        button('settings','取消')+'<button id="save-name" class="primary" data-tool="saveName">保存名字</button>');
      player.edit(byId('book-body'));return;
    }
    if(name==='saveName'&&player){
      if(player.confirm())settings();
      return;
    }
    if(name==='start'){
      if(player&&!player.begin())return;
      prefs.started=true;storePrefs();byId('welcome').close();persist();
      say('你好，'+TownPlayer.name+'，去看看今天的天气吧。');
      if(liveTown)syncClock(true);else updateLife();
    }
    else if(name==='music'){prefs.music=!prefs.music;storePrefs();}
    else if(name==='close')dialog.close();
    else if(name==='timeRoom')clockRoom.open('clock');
    else if(name==='timeSettings'){dialog.close();clockRoom.open('settings');}
    else if(name==='today')todaysPage();
    else if(name==='ledger'){
      const l=state.life;
      const earnings=bazaar?'<p>其中有 '+window.TownGoods.available(state)+' 元劳动零钱，可以在云朵百货花。卖菜、交货或帮忙都能赚到。</p>':'';
      book('第 '+state.day+' 天 · 小账本','还有 '+state.coins+' 元','<div class="stats"><span>早上 '+(state.coins-l.earned+l.spent)+' 元</span><span>收到 '+l.earned+' 元</span><span>花了 '+l.spent+' 元</span></div>'+earnings+'<h3>今天的足迹</h3>'+l.log.map(line=>'<div class="memory">'+esc(line)+'</div>').join(''),button('walk-fair','去摆摊')+(bazaar?button('work','赚零钱')+button('mall','逛商场'):'')+button('close','合上',true));
    }
    else if(name==='read')say(byId('panel').innerText.replace('听一听 ♪',''),true);
    else if(name==='hear'){
      const prompts=Array.from(document.querySelectorAll('.outing-card,.story-panel'),card=>card.innerText).join('。');
      say(byId('world-title').textContent+'。'+byId('world-copy').textContent+prompts,true);
    }
    else if(name==='hearHint')say(guide()[1],true);
    else if(name==='bag'){
      syncSave();
      const items=Object.entries(state.bag).filter(([,count])=>count);
      const letter=state.life.letter==='bag'?button('walk-neighbor','✉ 给林奶奶的信'):'';
      const dirty=state.life.clean<=60;
      const shelf=items.map(([item,count])=>{
        const dish=game.life.simpleMeals[item],label=icons[item]+' '+game.names[item]+' × '+count;
        if(item.endsWith('Seed'))return button('hold-'+item,'🌱 拿出'+game.names[item]+' × '+count);
        const full=state.life.full>=95&&(item!=='milk'||state.life.water>=98);
        const snack=game.life.snacks[item]&&!dirty?(full?'<small>吃饱啦，留到下次</small>':
          button('snack-'+item,item==='milk'?'喝牛奶':item==='bread'?'吃面包':'洗净吃'+game.names[item],true)):'';
        const cook=dish&&!state.cooking?button('prepare-'+dish,'做'+game.recipes[dish].name):'';
        return '<div class="bag-item"><b>'+label+'</b>'+snack+cook+'</div>';
      }).join('');
      const wash=dirty&&items.some(([key])=>game.life.snacks[key])?button('washHands','🫧 吃东西前先洗手',true):'';
      book('BASKET · 随身物品',`${TownPlayer.name}的随身篮`,'<p>零钱 '+state.coins+' 元　·　手里：'+(state.held==='can'?'水壶':game.names[state.held]||'空着')+'</p>'+wash+'<div class="shelf">'+letter+shelf+'</div>'+(!items.length&&!letter?'<p class="empty">篮子里还没有东西。</p>':'')+'<div class="micro">食材可以放进冰箱和厨房菜篮，做饭时会自动取用。</div>',(school?button('schoolKit','打开书包'):'')+(state.held?button('hold-none',state.held==='can'?'放回水壶':'收起种子'):'')+button('close','合上',true));
    }else if(name==='washHands'){
      perform('wash');tool('bag');
    }else if(name.startsWith('snack-')){
      dialog.close();
      perform('eat:'+name.slice(6)+':bag',result=>{byId('world-guide').textContent=result.message;});
    }else if(name.startsWith('prepare-')){
      dialog.close();jumpArea('home');world.prepare(name.slice(8));
    }else if(name.startsWith('hold-')){
      const item=name.slice(5);dialog.close();const result=perform('equip:'+item);
      byId('world-guide').textContent=result?.ok&&item.endsWith('Seed')?'种子包拿好了。去一块空地，把种子撒进土里。':result?.message||'';
    }
    else if(name==='diary')book('我的成长',`${TownPlayer.name}的手记`,button('journeys','翻开生活清单')+'<p>'+state.age+' 岁 · 做过 '+Object.values(state.meals).filter(Boolean).length+' 道家常菜</p>'+state.memories.map(text=>'<div class="memory">'+esc(text)+'</div>').join(''));
    else if(name==='settings')settings();
    else if(name==='assist'){
      world.dismiss();prefs.assisted=!prefs.assisted;storePrefs();assistView();applyView();render();
    }
    else if(name==='showNorth'){
      dialog.close();useWorld();world.dismiss();
      if(prefs.picture||graphicsFailed||!scene?.showNorth())tool('locations');
      else{areaDisplay('market');byId('world-guide').textContent='左边是云朵百货，右边是开心乐园。点建筑走过去，或直接走到门口。';}
    }
    else if(name==='showCampus'){
      useWorld();world.dismiss();
      if(prefs.picture||graphicsFailed||!scene?.showCampus())tool('locations');
      else{areaDisplay('school');byId('world-guide').textContent='春芽小学到了！点「去上课」选课，或点教学楼导览逛逛校园。';}
    }
    else if(name==='journeys'){
      book(`${TownPlayer.name}的生活手记 · 第 `+state.day+' 天','今天想试试哪件事？',album.list(state,world.labels),button('atlas','小镇地图')+button('close','合上',true));
    }
    else if(name.startsWith('startStory-')){
      const id=name.slice('startStory-'.length),c=game.journeys.card(state,id);
      if(!c)return;
      dialog.close();useWorld();world.travel(c.place,undefined,id);
    }
    else if(name==='locations'||name==='atlas'||name==='rooms'){
      const groups=locationGroups.map(([name,ids])=>'<section class="location-list"><h3>'+name+'</h3><div class="shelf">'+ids.filter(id=>world.labels[id]).map(id=>button('walk-'+id,world.symbols[id]+' '+world.labels[id])).join('')+'</div></section>');
      const inside=name==='rooms';
      const tabs='<div class="atlas-tabs">'+button('atlas',school?'小镇地图':'老街和校园',!inside)+button('rooms','教学楼里面',inside)+button('journeys','生活清单')+button('close','合上')+'</div>';
      const quick='<div class="outings-row">'+(school?button('classes','📚 去上课',true):'')+(inside?button('walk-library','📚 图书馆'):'')+(school&&inside?button('mall','🛍️ 云朵百货')+button('park','🎡 开心乐园'):'')+album.outings.map(id=>button('walk-'+id,world.symbols[id]+world.labels[id])).join('')+'</div>';
      if(neighborhood&&!inside)groups.unshift('<section class="location-list"><h3>垃圾回收 · 早上 8 点、傍晚 6 点清运</h3><div class="shelf">'+button('walk-homeBin','家里的垃圾桶')+Household.stations.map(st=>button('walk-'+st.id,'♻ '+st.name)).join('')+'</div></section>');
      book('地点导航 · 点图中的名字就能出发',inside?'春芽小学 · 教学楼':`${TownPlayer.name}想去哪儿？`,tabs+(inside?'':album.northStreet(prefs.picture||graphicsFailed))+album.map(inside,world.labels)+quick+'<div class="all-places">'+groups.join('')+'</div>');
    }
    else if(name.startsWith('walk-')){
      dialog.close();if(prefs.assisted){prefs.assisted=false;storePrefs();assistView();applyView();}visit(name.slice(5));
    }
    else if(name==='hint'){
      const [where,clue]=guide();
      const kind=({market:'tomatoSeed',coop:'egg',poultry:phase()==='colaWing'?'wing':'chicken',garden:'tomato',kitchen:'egg'})[where]||'basket';
      book(`${TownPlayer.name}的小线索`,'下一步，试试看','<div class="hint-note"><i class="food-art" data-food="'+kind+'" aria-hidden="true"></i><p>'+clue+'</p></div>',button('hearHint','听一听')+button('close','自己逛逛')+button('guide','去'+(places[where]?.[1]||world.labels[where]),true));
    }
    else if(name==='guide'){dialog.close();move(guide()[0]);}
    else if(name==='restart'){school?.reset();dialog.close();world.dismiss();if(scene?.floor>1)scene.setFloor(1);scene?.goDistrict('homeEntry');areaDisplay('home');state=joinTime(game.firstMorning());prefs.started=false;storePrefs();persist();if(prefs.assisted)move('home');else render();byId('welcome').showModal();}
    else if(name==='view'){world.dismiss();prefs.picture=!prefs.picture;storePrefs();applyView();if(!prefs.picture)initScene();applyView();render();}
    else if(name==='left'||name==='right')scene?.turn(name==='left'?-1:1);
    else if(name==='zoomIn'||name==='zoomOut')scene?.magnify(name==='zoomIn'?1.45:1/1.45);
    else if(name==='resetView'){world.dismiss();scene?.resetView();}
  }
  document.addEventListener('click',event=>{
    const control=event.target.closest('button');if(!control||control.disabled)return;
    if(control.dataset.house&&bazaar){
      tourHouse(control.dataset.house,0);
    }
    else if(control.dataset.kitAt)openKit({},control.dataset.kitAt);
    else if(control.dataset.course)chooseClass(control.dataset.course);
    else if(control.dataset.lesson)openLesson(control.dataset.lesson);
    else if(control.dataset.area)jumpArea(control.dataset.area);
    else if(control.dataset.visit)visit(control.dataset.visit);
    else if(control.dataset.level)chooseLevel(Number(control.dataset.level));
    else if(control.dataset.needAction){
      const dest=control.dataset.needAction;
      if(dest==='flask')tool('flask');
      else if(control.dataset.need==='full'&&inClass()&&state.life.packedLunch)openDesk();
      else if(control.dataset.need==='full'&&currentArea==='school'&&state.life.packedLunch)visit('canteen');
      else {
        if(dest==='kitchen'||dest==='table'||dest==='bedroom'&&(currentArea!=='home'||currentLevel!==1))jumpArea('home');
        visit(dest);
      }
    }
    else if(control.dataset.lunchAction){
      const code=control.dataset.lunchAction;
      if(inClass()){openDesk(code.split(':')[1]);return;}
      perform(code,result=>{byId('world-guide').textContent=result.message;});
    }
    else if(control.dataset.waterStep)waterStep(control.dataset.waterStep);
    else if(control.dataset.go)move(control.dataset.go);
    else if(control.dataset.act)perform(control.dataset.act);
    else if(control.dataset.tool)tool(control.dataset.tool);
  });
  // Start only after a user gesture and after any preference change from that click.
  for(const event of ['click','keydown'])document.addEventListener(event,()=>{interacted=true;updateMusic();});
  // On the printed map some objects lie closer together than a finger width.
  // Resolve a tap to the nearest illustrated object, even between two pins.
  const pictureMap=byId('picture').querySelector('.pinboard');
  pictureMap.addEventListener('click',event=>{
    if (event.detail===0 || event.target.closest('.photo-extension')) return;
    const rect=pictureMap.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
    if(!prefs.assisted){
      let tile=null,limit=Math.max(8,rect.width*.011);
      world.pictureTiles.forEach(([u,v],i)=>{
        const gap=Math.hypot(x-u*rect.width,y-v*rect.height);
        if(gap<limit){limit=gap;tile=i;}
      });
      if(tile!==null){event.stopPropagation();world.travel('hopscotch',tile);return;}
    }
    let nearest=null,closest=28;
    for (const [id,[u,v]] of Object.entries(window.YardPicturePoints)) {
      const distance=Math.hypot(x-u*rect.width,y-v*rect.height);
      if(distance<closest){closest=distance;nearest=id;}
    }
    if(!nearest || nearest===event.target.closest('button')?.dataset.object)return;
    event.stopPropagation();
    byId('pins').querySelector('[data-object="'+nearest+'"]')?.click();
  },true);
  byId('welcome').addEventListener('cancel',event=>{
    event.preventDefault();
    if(!byId('welcome').querySelector('.choosing-name'))tool('start');
  });
  byId('yard').addEventListener('webglcontextlost',event=>{event.preventDefault();world.dismiss();graphicsFailed=true;scene?.dispose();scene=null;applyView();render();});
  function resume(){if(liveTown)return syncClock(true);const changed=syncSave(),next=game.catchUp(state);if(next!==state){state=next;notice='家人照料了院子，看看今天的变化吧。';persist();render();}else if(changed){render();}}
  window.addEventListener('storage',event=>{
    if(liveTown&&event.key===timeKey){
      TownTime.config=TimeRoom.readConfig(read(timeKey));syncClock(true);return;
    }
    if(collection&&event.key===window.Shelf.version&&collection.sync())school.refresh();if(event.key===key&&syncSave()){notice='已接上这台设备的最新进度。';render();}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
  if(!liveTown)setInterval(resume,60000);
  if(!prefs.picture)initScene();
  assistView();applyView();render();persist();
  if(!prefs.started||player?.first)byId('welcome').showModal();
  else if(state.day>1||state.life.eaten)byId('world-guide').textContent='欢迎回家。点左上角的时钟，看看今天有哪些新鲜事。';
  if(liveTown)clockRoom.tick(state,Date.now());
  // Gallery links open a read-only preview, even before the first game.
  if(bazaar){
    const match=location.hash.match(/^#tour-([a-z]+)-([0-3])$/);
    if(match&&Object.hasOwn(HomeLayout.styles,match[1])){
      tourHouse(match[1],Number(match[2]));
      // The link is a one-time entrance. Reloading after a visit resumes play.
      try{history.replaceState(history.state,'',location.href.split('#')[0]);}catch{}
    }
  }
})();
