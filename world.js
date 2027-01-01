(function () {
  'use strict';
  window.makeWorldControls = function ({stateOf,sceneOf,isPicture,isAssisted,commit,goBook,openBag,onLocation,visitLandmark,canStart,onRecess}) {
    const rules=window.YardRules, el=id=>document.getElementById(id);
    const labels={snowFriend:'小雪人',snowPath:'门前小路',market:'种子摊',produce:'蔬菜摊',poultry:'蛋肉摊',coop:'鸡舍',ginger:'橘子',tux:'墨点',chair:'扶手椅',sofa:'沙发',table:'餐桌',kitchen:'灶台',home:'小屋',can:'水壶',bedroom:'卧室',fridge:'冰箱',pantry:'厨房菜篮'};
    const symbols={market:'🧺',produce:'🍅',poultry:'🥚',bath:'🫧',study:'📚',toys:'🧸',hopscotch:'👣',ball:'⚽',coop:'🐔',ginger:'🐈',tux:'🐈‍⬛',chair:'🪑',sofa:'🛋',table:'🥢',kitchen:'🍳',home:'🏠',can:'💧',bedroom:'🛏️',fridge:'🧊',pantry:'🥕'};
    const plotNames=['窗边菜地','篱边菜地','石径菜地','花边菜地','树下菜地','向阳菜地',
      '南园 7 号','溪边 8 号','溪边 9 号','南园 10 号','南园 11 号','溪边 12 号','溪边 13 号','南园 14 号'];
    const beds=Array.from({length:rules.plotCount||plotNames.length},(_,index)=>{
      const id='bed'+index;labels[id]=plotNames[index]||('菜地 '+(index+1));symbols[id]='🌱';return id;
    });
    const stalls={market:rules.seedItems,produce:['tomato','radish','carrot','eggplant','lemon'],poultry:['egg','wing','chicken']};
    Object.assign(labels,{bath:'卫生间',study:'书房',toys:'玩具房',hopscotch:'跳房子',ball:'踢球草坪'});
    const town=window.TownPlay;
    Object.assign(labels,town.labels,{pasture:'小牧场'});symbols.pasture='🐑';Object.assign(symbols,town.symbols);Object.assign(stalls,rules.life.stalls);
    if(window.Household){
      labels.homeBin='家里的垃圾桶';labels.secretRoom='秘密房间';
      for(const site of Household.stations){labels[site.id]=site.name+'回收点';symbols[site.id]='♻';}
    }
    Object.assign(labels,{double:'双人床',parentsBed:'爸妈的床',frontDoor:'家门',parentsDoor:'爸妈家门'});
    const direct={
      bath:'小满在水里搓出了泡泡。',study:'绘本翻了一页。',toys:'小火车出发啦。',
      hopscotch:'点下一格，再跳一下。',ball:'等球滚回来，还能再踢一脚。',
      chair:'小满坐下了。点地面就能起来。',sofa:'小满坐在沙发上。点地面就能起来。',
      ginger:'橘子用脸蹭了蹭小满的手。',tux:'墨点把脑袋靠在小满的手心。'
    };
    const icons={tomatoSeed:'🍅',radishSeed:'🌱',carrotSeed:'🥕',eggplantSeed:'🍆',tomato:'🍅',radish:'🌿',carrot:'🥕',eggplant:'🍆',lemon:'🍋',wing:'🍗',chicken:'🍗',egg:'🥚',wool:'🧶',goose:'🪿',pig:'🐷',dog:'🐕',sheep:'🐑'};
    const illustration=window.YardPicturePoints || {market:[.91,.26],bed0:[.67,.71],bed1:[.77,.63],coop:[.65,.38],ginger:[.49,.83],tux:[.435,.65],chair:[.109,.75],sofa:[.176,.56],table:[.34,.71],kitchen:[.34,.39],home:[.25,.90]};
    // Centers of the seven numbered squares on the shipped courtyard print.
    const pictureTiles=[[.2096,.5772],[.1907,.5894],[.2100,.5972],[.1910,.6094],
      [.1721,.6216],[.1913,.6294],[.1724,.6416]];
    const print=el('picture').querySelector('.pinboard');
    const playMark=document.createElement('span');
    playMark.className='picture-action';playMark.setAttribute('aria-hidden','true');print.append(playMark);
    let printAnimation=null;
    function pictureFeedback(id,tile){
      const from=pictureTiles[pictureTile]||pictureTiles[0];
      if(id==='hopscotch') pictureTile=Number.isInteger(tile)?tile:(pictureTile+1)%pictureTiles.length;
      const to=id==='hopscotch'?pictureTiles[pictureTile]:illustration[id];
      if(!to)return;
      printAnimation?.cancel();
      playMark.textContent=({hopscotch:'👣',ball:'⚽',bath:'🫧',study:'📖',toys:'🚂',ginger:'🐾',tux:'🐾'})[id]||'';
      playMark.style.left=to[0]*100+'%';playMark.style.top=to[1]*100+'%';
      const dx=(from[0]-to[0])*print.clientWidth,dy=(from[1]-to[1])*print.clientHeight;
      let frames;
      if(id==='hopscotch')frames=[{translate:dx+'px '+dy+'px'},{translate:(dx/2)+'px '+(dy/2-9)+'px'},{translate:'0 0'}];
      else if(id==='ball')frames=[{translate:'0 0'},{translate:(-.045*print.clientWidth)+'px '+(.076*print.clientHeight)+'px'},{translate:'0 0'}];
      else frames=[{opacity:.15},{opacity:1},{opacity:0}];
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:id==='ball'?1100:450;
      printAnimation=playMark.animate(frames,{duration,fill:'forwards',easing:'ease-in-out'});
    }
    const durations={sell:[400,'把收成递给邻居'],collect:[1250,'把蛋轻轻捧起来'],table:[1250,'把碗筷放好']};
    const isPlot=id=>beds.includes(id);
    const isRipe=plot=>plot&&plot.growth>=rules.capacity[plot.kind];
    const needsWater=(state,plot)=>plot&&!isRipe(plot)&&!plot.watered&&!rules.rains(state);
    const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
    const stage=el('stage'), bubble=el('interact'),choices=el('world-choices'),timer=el('work-meter'),near=el('nearby');
    let target=null,nearId=null,mode='main',message='',job=null,version=0,meal=null;
    const specs=Object.entries(labels);
    const vignette=document.createElement('div');vignette.id='world-vignette';choices.before(vignette);
    const cart=new Map(),picked=new Set();
    let receipt=null,harvested=null,cookPhase='',vignetteKey='';
    let requestedMode=null, restingOn=null, pictureTile=-1;
    let story=null,request=null;
    const album=window.TownAlbum;
    const landmarks=album.gates.map(gate=>{
      labels[gate.id]=gate.name;symbols[gate.id]=gate.icon;
      const btn=document.createElement('button');
      btn.type='button';btn.dataset.landmark=gate.id;btn.hidden=true;
      btn.innerHTML=window.townArt(gate.tool)+'<span>'+gate.name+'</span>';
      btn.addEventListener('click',()=>travel(gate.id));
      el('world-layer').prepend(btn);
      return {...gate,btn};
    });
    function layoutLandmarks(width,height){
      const scene=!isPicture()&&el('yard').dataset.editing!=='true'&&sceneOf();
      let previous=null;
      for(const {id,btn} of landmarks){
        const point=scene&&(scene.project(id,true)||scene.project(id));
        btn.hidden=!point;
        if(!point)continue;
        const half=btn.offsetWidth/2+3;
        let x=clamp(width*point.x,half,width-half);
        const y=clamp(height*point.y-6,btn.offsetHeight+60,height-8);
        if(previous&&Math.abs(previous.x-x)<half*2&&Math.abs(previous.y-y)<btn.offsetHeight+4){
          const center=clamp((x+previous.x)/2,2*half,width-2*half),side=x>=previous.x?1:-1;
          previous.btn.style.left=(center-side*half)+'px';
          x=center+side*half;
        }
        btn.style.left=x+'px';btn.style.top=y+'px';
        previous={x,y,btn};
      }
    }
    const restButton=document.createElement('button');
    restButton.type='button';restButton.hidden=true;
    function restLabel(){
      const period=rules.life.restPeriod(stateOf().life);
      restButton.textContent=stateOf().time?'歇一会儿':period==='night'?'回卧室睡觉':period==='noon'?'午休半小时':'歇半小时';
    }
    el('world-guide').after(restButton);
    restButton.addEventListener('click',()=>{
      if(!restingOn||document.querySelector('dialog[open]'))return;
      if(!stateOf().time&&rules.life.restPeriod(stateOf().life)==='night')return travel('bedroom');
      el('world-guide').textContent=commit('pause')?.message||'歇好啦。';
    });
    function route(id){return card('walk:'+id,'','去'+labels[id]);}
    function kitchenKind(state){return state.cooking?.kind||meal||rules.phase(state);}
    function readyChoices(state,kind){
      return Object.keys(rules.recipes).filter(key=>key!==kind&&rules.canCook(state,key));
    }
    function prepare(kind){
      travel('kitchen',undefined,undefined,()=>run('meal:'+kind));
    }
    const closeup=document.createElement('div');
    closeup.id='plot-closeup';closeup.hidden=true;choices.before(closeup);
    let plotView='',ripeKind=null,hold=null,drag=null;
    const badgeElements=beds.map((id,index)=>{
      const btn=document.createElement('button');btn.type='button';btn.className='plot-badge';btn.dataset.plot=index;btn.hidden=true;
      btn.setAttribute('aria-label',labels[id]+'生长进度');btn.innerHTML='<strong></strong><progress value="0" max="1"></progress><small class="eta"></small>';
      btn.addEventListener('click',()=>travel('bed'+index));el('plot-badges').append(btn);return btn;
    });
    const pinLayer=el('pins');
    pinLayer.replaceChildren(...specs.map(([id,label])=>{
      const btn=document.createElement('button');btn.type='button';btn.dataset.object=id;btn.title=label;btn.setAttribute('aria-label',label);
      if(illustration[id]){
        btn.className='photo-hotspot';
        btn.style.left=illustration[id][0]*100+'%';btn.style.top=illustration[id][1]*100+'%';
        btn.textContent=symbols[id];
        const hit=document.createElement('i');hit.className='pin-target';hit.setAttribute('aria-hidden','true');btn.append(hit);
      }else{
        btn.className='photo-extension';btn.textContent=symbols[id]+' '+label;
      }
      btn.addEventListener('click',()=>{if(!isAssisted())travel(id);});return btn;
    }));
    let markerSize='';
    function fitPicturePins(){
      const board=pinLayer.parentElement,width=board.clientWidth,height=board.clientHeight;
      if(!width||!height||markerSize===width+'/'+height)return;
      markerSize=width+'/'+height;
      const pins=Array.from(pinLayer.querySelectorAll('.photo-hotspot'));
      for(const pin of pins){
        const [x,y]=illustration[pin.dataset.object];
        const hit=pin.querySelector('.pin-target'),cut=[0,0,0,0],half=hit.offsetWidth/2;
        for(const other of pins){
          if(other===pin)continue;
          const [ox,oy]=illustration[other.dataset.object],dx=(ox-x)*width,dy=(oy-y)*height;
          if(Math.abs(dx)>=2*half||Math.abs(dy)>=2*half)continue;
          // Give each close pair its own side of the midpoint; keep the painted centers fixed.
          const horizontal=Math.abs(dx)>Math.abs(dy);
          const edge=horizontal?(dx>0?1:3):(dy>0?2:0);
          cut[edge]=Math.max(cut[edge],half-Math.abs(horizontal?dx:dy)/2);
        }
        hit.style.clipPath='inset('+cut.map(px=>px+'px').join(' ')+')';
      }
    }
    function project(id){
      if(!isPicture())return sceneOf()?.project?.(id)||null;
      const pin=pinLayer.querySelector('[data-object="'+id+'"]');if(!pin)return null;
      const area=stage.getBoundingClientRect(),rect=pin.getBoundingClientRect();
      const x=(rect.left-area.left+rect.width/2)/area.width,y=(rect.top-area.top+rect.height/2)/area.height;
      return x>=0&&x<=1&&y>=0&&y<=1?{x,y}:null;
    }
    function layout(){
      if(!stage.clientWidth)return;
      const width=stage.clientWidth,height=stage.clientHeight;
      layoutLandmarks(width,height);
      if(!homeNote.hidden){
        const anchor=project('girl')||{x:.5,y:.5};
        const w=homeNote.offsetWidth;
        homeNote.style.left=clamp(anchor.x*width-w/2,6,width-w-6)+'px';
        homeNote.style.top=clamp(anchor.y*height-homeNote.offsetHeight-19,53,height-homeNote.offsetHeight-15)+'px';
      }
      if(isPicture())fitPicturePins();
      const spot=(node,id,lift=0)=>{
        if(node.hidden)return;
        const point=project(id);node.classList.toggle('out-of-view',!point);if(!point)return;
        node.style.left=clamp(point.x*width,node.offsetWidth/2+3,width-node.offsetWidth/2-3)+'px';
        node.style.top=clamp(point.y*height-lift,node.offsetHeight+4,height-4)+'px';
      };
      // Project first, then write positions together. Avoid measuring every badge during camera moves.
      const points=badgeElements.map((badge,i)=>badge.hidden?null:project(beds[i]));
      badgeElements.forEach((badge,i)=>{
        if(badge.hidden)return;
        const point=points[i];
        badge.classList.toggle('out-of-view',!point);
        if(!point)return;
        const x=point.x*width,y=point.y*height;
        const tight=points.some((p,j)=>p&&j!==i&&Math.abs(x-p.x*width)<56&&Math.abs(y-p.y*height)<36);
        badge.classList.toggle('compact',tight||width<650);
        badge.style.left=x+'px';badge.style.top=y+'px';
      });
      if(nearId){
        spot(near,nearId,6);
        const at=project(nearId),player=project('girl');
        if(at&&player&&Math.abs(player.x-at.x)*width<near.offsetWidth/2+30&&Math.abs(player.y-at.y)*height<120)
          near.classList.add('out-of-view');
      }
      if(!target||bubble.hidden)return;
      // On a small screen the work surface sits below the yard, leaving the avatar visible.
      const docked=width<820;
      if(docked!==bubble.classList.contains('docked')){
        bubble.classList.toggle('docked',docked);
        if(docked)stage.after(bubble);else el('world-layer').append(bubble);
      }
      if(docked)return;
      const point=project(target)||{x:.5,y:.55},player=!isPicture()&&project('girl');
      const anchor=(player||point).x*width,bw=bubble.offsetWidth,bh=bubble.offsetHeight;
      const clearance=player?Math.min(110,width*.10):18;
      const left=anchor<width/2?Math.max(point.x*width+18,anchor+clearance):Math.min(point.x*width-18,anchor-clearance)-bw;
      bubble.style.left=clamp(left,6,width-bw-6)+'px';
      bubble.style.top=clamp(point.y*height-bh*.55,6,height-bh-6)+'px';
    }
    function badges(){
      const state=stateOf();
      badgeElements.forEach((badge,index)=>{
        const plot=state.plots[index];badge.hidden=!plot||(isPicture()&&!illustration[beds[index]]);
        if(badge.hidden)return;
        badge.classList.toggle('current-plot',beds[index]===target);
        const total=rules.capacity[plot.kind],left=total-plot.growth,wet=plot.watered||rules.rains(state);
        const due=state.time&&plot.due?Math.max(0,plot.due-state.time.now):null;
        const eta=due!==null?TownTime.duration(due+(left-1)*TownTime.DAY):left+' 天';
        const status=left?(wet?'预计还需 '+eta:'待浇水'):'可收 '+rules.harvestCount(plot)+' 份';
        badge.dataset.status=!left?'ripe':wet?'wet':'dry';
        badge.querySelector('strong').textContent=left?(wet?(due!==null&&left===1&&due<23*3600000?TownTime.duration(due).split(' ').slice(0,2).join(''):left+'天'):'浇水'):'采收';
        badge.querySelector('.eta').textContent=left?(wet?icons[plot.kind]:'💧'):'🧺';
        const bar=badge.querySelector('progress');bar.max=total;bar.value=plot.growth+(state.time&&plot.due?Math.max(0,1-(plot.due-state.time.now)/TownTime.DAY):0);
        bar.setAttribute('aria-label','生长进度 '+plot.growth+' / '+total);
        badge.title=labels[beds[index]]+' · '+rules.names[plot.kind]+' · '+status;
        badge.setAttribute('aria-label',badge.title);
      });
    }
    const homeNote=document.createElement('output');
    homeNote.className='home-note';homeNote.hidden=true;
    el('world-layer').append(homeNote);
    let hideNote;
    function useThing(id,item){
      request=null;dismiss();
      const {kind,node}=item;
      let result;
      if(kind==='clock'&&stateOf().time){visitLandmark('timeRoom');return;}
      if(kind==='tea'){visitLandmark('flask');return;}
      if(kind==='lamp'){
        const on=!node.userData.lit;
        node.userData.lit=on;
        node.material.emissive.setHex(on?0xffbb57:0);
        result={ok:true,message:on?'灯亮了，再点一次可以关灯。':'关好台灯，省一点电。'};
      }else if(kind==='clothes'){
        const l=stateOf().life;
        if(stateOf().time&&TownTime.wet(stateOf())&&!l.indoor&&l.line!=='folded'&&!(l.line==='line'&&l.dryAt<=l.minute))result=commit('indoor');
        else if(l.line==='folded')result={message:'衣服已经叠好，放进衣柜啦。'};
        else if(l.line==='line'&&l.minute<l.dryAt)result={message:'还要晒 '+(l.dryAt-l.minute)+' 分钟。'};
        else result=commit(l.line==='line'?'fold':'hang');
      }else result=commit('houseTask:'+kind+(kind==='herbs'?':'+node.userData.plot:''));
      if(!result)return;
      if(result.ok)sceneOf()?.useThing?.(id);
      el('world-guide').textContent=result.message;
      if(isAssisted()){
        el('notice').textContent=result.message;el('notice').hidden=false;
        return;
      }
      homeNote.dataset.kind=kind;
      homeNote.textContent=result.message;homeNote.hidden=false;layout();
      hideNote=setTimeout(()=>{homeNote.hidden=true;},4300);
    }
    function dismiss(){
      clearTimeout(hideNote);homeNote.hidden=true;
      if(isPlot(target))badgeElements[Number(target.slice(3))].classList.remove('current-plot');
      restButton.hidden=true;restingOn=null;
      printAnimation?.cancel();playMark.textContent='';
      story=null;local.reset();version++;cart.clear();receipt=null;picked.clear();harvested=null;cookPhase='';
      vignette.replaceChildren();vignette.hidden=true;vignetteKey='';
      if(job){cancelAnimationFrame(job.frame);if(job.pose)sceneOf()?.cancelPose?.(job.pose);job=null;}
      resetCloseup();
      timer.hidden=true;bubble.hidden=true;target=null;nearId=null;near.hidden=true;message='';
    }
    function start(id){
      if(request?.place!==id)request=null;
      if(requestedMode&&requestedMode.id!==id)requestedMode=null;
      dismiss();
      const item=sceneOf()?.homeItem?.(id);
      const name=item?.name||window.HomeActions?.names[item?.kind]||labels[id];
      if(!isAssisted())el('world-guide').textContent=name?`${TownPlayer.name}正走向`+name+'。点别处可以改道。':'点到哪里，就走到哪里。';
    }
    function nearby(id){
      nearId=isAssisted()||target||el('yard').dataset.target!=='ground'||!labels[id]||Object.hasOwn(direct,id)?null:id;
      near.hidden=!nearId;
      if(nearId){near.textContent=({chair:'坐一下',sofa:'坐一会儿',ginger:'摸摸橘子',tux:'摸摸墨点'})[id]||'看看'+labels[id];layout();}
    }
    near.addEventListener('click',()=>{if(nearId)travel(nearId);});
    function objectId(id){
      if(id==='cats')return 'ginger';
      if(id==='garden'){
        const state=stateOf(),plots=state.plots;
        let index=state.held?.endsWith('Seed')?plots.findIndex(plot=>!plot):-1;
        if(index<0&&state.held==='can')index=plots.findIndex(plot=>needsWater(state,plot));
        if(index<0)index=plots.findIndex(isRipe);
        if(index<0)index=plots.findIndex(plot=>plot?.kind==='tomato');
        if(index<0)index=plots.findIndex(plot=>needsWater(state,plot));
        if(index<0)index=plots.findIndex(plot=>!plot);
        return 'bed'+Math.max(0,index);
      }

      return id;
    }
    // Ask once when the player taps a direct activity, before walking or animating it.
    // Passing nearby, walking to an ordinary destination and sitting down stay free.
    const activities={bath:'洗澡',study:'读书',toys:'玩玩具',ball:'踢球',hopscotch:'跳格子',ginger:'陪橘子玩',tux:'陪墨点玩'};
    function canApproach(id){
      if(!canStart||isAssisted()||!Object.hasOwn(activities,id))return true;
      return !rules.life.blocked(stateOf().life,id==='ginger'||id==='tux'?'greet':'activity',id)||canStart(activities[id]);
    }
    function travel(id,tile,episode,afterArrival){
      id=objectId(id);
      if(!Object.hasOwn(labels,id))return;
      request=episode||afterArrival?{place:id,id:episode,afterArrival}:null;
      if(!isPicture()&&sceneOf()){
        const scene=sceneOf();
        const onFoot=scene.floor===1&&(id==='frontDoor'||id==='snowFriend'||id==='snowPath'||scene.isFurnishing?.(id)&&scene.floorOf(id)===1);
        if(!onFoot&&!id.endsWith('Depot')&&id!=='homeBin'&&id!=='secretRoom'&&(!scene.project(id)||episode&&id!==el('yard').dataset.target)&&!['stairs','attic','downstairs','piano','telescope'].includes(id)){
          if(scene.floor>1)scene.setFloor(1);
          scene.goDistrict(id);
        }
        if(!scene.approach(id,tile)){
          request=null;
          el('world-guide').textContent='这里有点挤。换一边走过去试试。';
        }
        return;
      }
      if(canApproach(id)){start(id);arrive(id,tile);}
    }
    function arrive(id,tile){
      if(id==='snowFriend'||id==='snowPath'){
        request=null;dismiss();
        if(document.querySelector('dialog[open]'))return;
        const result=commit('winter:'+(id==='snowFriend'?'snow':'sweep'));
        if(!result)return;
        if(result.ok)sceneOf()?.pose?.('sow',1.4);
        el('world-guide').textContent=homeNote.textContent=result.message;
        homeNote.dataset.kind='winter';homeNote.hidden=false;layout();
        hideNote=setTimeout(()=>{homeNote.hidden=true;},4200);
        return;
      }
      if(window.Household&&id&&(id.endsWith('Depot')||id==='homeBin'||id==='secretRoom')){
        request=null;dismiss();
        el('world-guide').textContent=id==='homeBin'?'收拾好垃圾，扎紧袋口再出门。':id==='secretRoom'?'到啦！试试看里面的小机关。':'到了'+labels[id]+'。每天早上 8 点、傍晚 6 点清运。';
        visitLandmark(id);return;
      }
      if(document.querySelector('dialog[open]'))return;
      const thing=!isPicture()&&sceneOf()?.homeItem?.(id);
      if(thing)return useThing(id,thing);
      if(isAssisted())return;
      if(!isPicture()&&el('yard').dataset.carrying===id){
        dismiss();
        if(stateOf().held)commit('equip:none');
        el('world-guide').textContent=`${TownPlayer.name}抱起了`+window.TownGoods.get(id).name+'。可以抱着散步，也可以一起坐下。';
        return;
      }
      if(!isPicture()&&el('yard').dataset.motion==='sitting'){
        dismiss();restingOn=id;restLabel();restButton.hidden=false;
        el('world-guide').textContent=`${TownPlayer.name}坐下了。点地面就能起来。`;
        return;
      }
      if(!Object.hasOwn(labels,id))return;
      dismiss();
      if(id==='frontDoor'||id==='parentsDoor'){
        request=null;
        el('world-guide').textContent=id==='frontDoor'?'到家啦，点「布置家」打理自己的小屋。':'到爸妈家啦，点爸爸或妈妈和他们打个招呼。';
        return;
      }
      const gate=landmarks.find(g=>g.id===id);
      if(gate){
        request=null;
        el('world-guide').textContent='这里是'+gate.name+'门口。沿北街还可以去集市。';
        visitLandmark(gate.tool);
        return;
      }
      if(['stairs','attic','downstairs'].includes(id)){
        const level=isPicture()?({stairs:2,attic:3,downstairs:1})[id]:sceneOf().floor;
        if(isPicture()){travel(({1:'home',2:'piano',3:'telescope'})[level]);return;}
        el('world-guide').textContent=['','回到一楼了。','到二楼啦，去看看房间吧。','到三楼啦，看看星空吧。'][level];
        return;
      }
      if(Object.hasOwn(direct,id)){
        if(id==='ginger'||id==='tux')commit('greet:'+id);
        if(id==='chair'||id==='sofa'){restingOn=id;restLabel();restButton.hidden=false;}
        if(isPicture())pictureFeedback(id,tile);
        const event=['ball','hopscotch','bath','study','toys'].includes(id)?commit('activity:'+id):null;
        el('world-guide').textContent=event?.message||TownPlayer.text(direct[id]);
        return;
      }
      target=id;mode='main';meal=null;bubble.scrollTop=0;
      if(isPicture())onLocation?.(id);
      const destination=request?.place===id?request:null;
      if(destination?.id)story=destination.id;
      request=null;
      const state=stateOf();
      el('world-guide').textContent=`${TownPlayer.name}来到了`+labels[id]+'。还想去哪儿？直接点就好。';
      if(id==='market'&&requestedMode?.id===id)mode='sell';
      requestedMode=null;
      draw();
      bubble.tabIndex=-1;bubble.focus({preventScroll:true});
      if(bubble.classList.contains('docked'))bubble.scrollIntoView({block:'nearest'});
      // Finish the town frame before the classroom borrows its canvas.
      if(destination?.afterArrival)requestAnimationFrame(()=>{
        if(target===id)destination.afterArrival();
      });
      else if(id==='track'&&!destination&&onRecess)requestAnimationFrame(()=>{
        if(target==='track'&&!story&&mode==='main')onRecess();
      });
    }
    const card=(code,icon,title,desc='',disabled=false,featured=false)=>({code,icon,title,desc,disabled,featured});
    function emptyStall(state){
      const cards=[];
      if(rules.mealReady(state)){
        cards.push(card('walk:table','🥢','回家吃点东西','餐桌有吃的',false,true));
      }
      if(state.life.fruit)cards.push(card('walk:orchard','🍎','去摘苹果','树上还有 '+state.life.fruit+' 颗',false,true));
      if(state.eggs)cards.push(card('walk:coop','🥚','去捡蛋','可以炒蛋或拿来卖',false,true));
      for(const id of ['fridge','pantry']){
        if(Object.keys(rules.sale).some(key=>state.stores[id][key]))cards.push(route(id));
      }
      cards.push(state.cooking?route('kitchen'):card('prepare:plainRice','🍚','回家煮饭','米缸有米，不花钱',false,true));
      return cards;
    }
    function content(){
      const state=stateOf(),id=target;
      const emptySale=mode==='sell'&&!Object.keys(rules.sale).some(item=>state.bag[item]);
      let title=labels[id],copy='',cards=[];
      const guestBed=id==='double'||id==='parentsBed';
      const special=town.content(guestBed?'bedroom':id,state,card,route,mode);
      if(guestBed&&special)special.title=labels[id];
      if(special){
        if(id==='fair'&&mode==='sell'){
          special.title='多出来的收成';
          special.copy=emptySale?'随身篮里没有可卖的收成，先找点吃的吧。':'点一份卖掉，想留着吃的放在篮里。';
          special.cards=[...(emptySale?emptyStall(state):[route('fridge')]),card('mode:main','','看今日订单')];
        }
        return special;
      }
      if(stalls[id]){
        const selling=id==='market'&&mode==='sell';
        if(selling){
          title='把收成卖给邻居';copy=emptySale?'随身篮里没有可卖的收成，先找点吃的吧。':'点一份收成，递给邻居。';
          cards=emptySale?emptyStall(state):[route('poultry'),route('coop'),route('fridge')];
          cards.push(card('mode:main','','去挑种子'));
        }else if(receipt){
          title='买好啦';copy='付了 '+receipt.total+' 元，还剩 '+state.coins+' 元。';
          if(id==='market'){
            const empty=state.plots.findIndex(plot=>!plot);
            if(empty>=0){
              for(const seed of receipt.items.keys())cards.push(card('plant-route:'+seed,'','拿'+rules.names[seed]+'去播种',labels[beds[empty]],!state.bag[seed],true));
            }else{
              copy+=' 菜地都种满啦，先收好种子。';cards.push(card('walk:garden','','去看看菜地'));
            }
          }else cards.push(route('kitchen'),route('table'),route('fridge'));
          cards.push(card('mode:main','','再逛逛'));
        }else{
          title=labels[id];copy=rules.life.origins[id]||'点货架挑东西。点篮子里的东西就能放回去。';
          if(id==='market')cards.push(card('mode:sell','','卖我的收成'));
          else cards.push(cartTotal()>state.coins?card('sell-route','','去卖收成换零钱'):route('market'));
          cards.push(route('fair'));
          for(const other of (rules.life.stalls[id]?['table','kitchen']:['produce','poultry']))if(other!==id)cards.push(route(other));

        }
        if(id==='poultry')cards.push(card('source','','肉从哪里来？'));
      }else if(isPlot(id)&&harvested){
        title='收满一篮啦';copy=harvested.count+' 份'+rules.names[harvested.kind]+'都收好了。'+(harvested.count===4?'堆肥帮你多收了 1 份！':'想带去哪里？');
        cards=[route('kitchen'),route('fridge'),route('fair'),card('mode:main','','再种一茬')];
        const next=state.plots.findIndex(isRipe);
        if(next>=0)cards.unshift(card('walk:'+beds[next],'🧺','接着收'+rules.names[state.plots[next].kind],labels[beds[next]],false,true));
      }else if(isPlot(id)){
        const slot=Number(id.slice(3)),plot=state.plots[slot];
        const bagCard=card('openbag','🧺','打开随身篮','挑一包种子');
        if(!plot){
          const seeds=rules.seedItems.filter(item=>state.bag[item]>0);
          if(state.held?.endsWith('Seed')){
            title='播下'+rules.names[state.held];
            copy='每个小坑放一粒。点小坑，或把种子拖进去。';
          }else{
            copy=seeds.length?'土松好了。选一包种子拿在手里吧。':'土松好了。去种子摊挑一包种子吧。';
            if(!seeds.length)cards.push(card('walk:market','🧺','去挑种子'));
            for(const seed of seeds){
              const kind=seed.slice(0,-4);
              cards.push(card('equip:'+seed,icons[seed],'拿'+rules.names[seed],state.bag[seed]+' 包 · '+rules.capacity[kind]+' 天成熟'));
            }
          }
          cards.push(bagCard);
        }else{
          const wet=plot.watered||rules.rains(state);
          title=rules.names[plot.kind]+' · '+labels[id];
          if(isRipe(plot)){
            copy=rules.growthNames[plot.kind][plot.growth]+'！点一点，把 '+rules.harvestCount(plot)+' 份'+rules.names[plot.kind]+'收进篮子。';
          }else{
            if(!wet){
              copy=state.held==='can'?'按住水壶，让水慢慢渗进土里。':'泥土有些干。提来水壶，浇一浇吧。';
              if(state.held!=='can')cards.push(card('walk:can','💧','去拿水壶','',false,true));
            }else{
              copy=(rules.rains(state)?'雨水浇过地啦。':'土是湿的。')+(state.time&&plot.due?'下一次变化还要 '+TownTime.duration(plot.due-state.time.now)+'。':'耐心等它长大吧。');
              const next=state.plots.findIndex(other=>needsWater(state,other));
              if(next>=0&&state.held==='can')cards.push(card('walk:'+beds[next],'💧','接着浇水',labels[beds[next]],false,true));
              if(!state.time)cards.push(card('walk:bedroom','🌙','回卧室休息'));
            }
            if(!plot.composted)cards.push(card('compost::'+slot,'🍂','撒点堆肥','免费 · 多收 1 份'));
            if(rules.seedItems.some(item=>state.bag[item])){
              const empty=state.plots.findIndex(other=>!other);
              if(empty>=0)cards.push(card('walk:'+beds[empty],'🌱','再种一块',labels[beds[empty]]));
            }
          }
        }
        if(!plot&&!state.held)cards.push(card('walk:can','💧','去拿水壶'));
      }else if(id==='can'){
        const equipped=state.held==='can';
        copy=equipped?`${TownPlayer.name}提着水壶。去看看哪块地需要水。`:'水壶装好了水，提着它就能去菜地浇水。';
        cards=[equipped?card('equip:none','👐','放下水壶'):card('equip:can','💧','提起水壶','',false,true)];
        if(equipped){
          const thirsty=beds.filter((_,i)=>needsWater(state,state.plots[i]));
          if(!thirsty.length){
            copy=rules.rains(state)?'下雨啦，今天不用浇。':'菜地都不用浇水啦。';
            cards.push(card('walk:garden','🌱','去看看菜地'));
          }
          for(const bed of thirsty){
            const kind=state.plots[Number(bed.slice(3))].kind;
            cards.push(card('walk:'+bed,icons[kind],labels[bed],rules.names[kind]+'想喝水'));
          }
        }
      }else if(id==='fridge'||id==='pantry'){
        const stock=Object.keys(state.stores[id]).filter(k=>state.stores[id][k]);
        copy=stock.length?'这里有 '+stock.length+' 种食材。水果洗净就能吃，做菜时会自动取用食材。':'这里还没有存货。可以存入随身篮里的食物，家里的米缸也有米。';
        cards=stock.length||state.cooking?[route('kitchen')]:[card('prepare:plainRice','🍚','用米缸里的米煮饭','不用花钱，自己淘米下锅',false,true),route('orchard')];
        if(state.life.clean<=60&&stock.some(k=>rules.life.snacks[k]))cards.unshift(card('wash','🫧','吃东西前先洗手','',false,true));
      }else if(id==='coop'||id==='pasture'){
        const farm=mode==='farm'||id==='pasture';title=farm?'邻家的农场':'垫草里的小窝';
        copy=farm?'挑一位动物朋友，帮它安顿下来。':'窝里有 '+state.eggs+' 枚蛋。';
        if(state.time){
          if(farm){
            const pet=Object.keys(state.farm).find(k=>state.farm[k].due);
            if(pet)copy=rules.farmNames[pet]+'下一次成长还要 '+TownTime.duration(state.farm[pet].due-state.time.now)+'。';
          }else{
            if(state.time.egg)copy+=' 新蛋还要 '+TownTime.duration(state.time.egg-state.time.now)+'。';
            if(state.time.chick)copy+=' 小鸡已长大 '+state.animals.chickAge+' / 3 阶段。';
          }
        }
        if(farm){
          cards=Object.entries(rules.farmNames).map(([kind,name])=>card((state.farm[kind]?'care:':'foster:')+kind,icons[kind],name,state.farm[kind]?.cared?'今天照顾好啦':!state.farm[kind]?'认识它':({goose:'添一盆清水',pig:'换干净的垫草',dog:'添水和陪伴',sheep:'添干草 · 羊毛 '+state.farm[kind].growth+'/6'})[kind],!!state.farm[kind]?.cared));
          if(state.farm.sheep?.growth>=6)cards.push(card('shear','🧶','请师傅剪羊毛'));
        }else{
          cards=[card('feed','🌾','添水和谷子',state.fed?'已经添好':'免费',state.fed),card('collect','🥚','捡蛋',state.eggs+' 枚',!state.eggs)];
          if(state.animals.chickAge===null)cards.push(card('adopt:chick','🐤','接小母鸡','3 元',state.coins<3));
          if(!state.animals.duck)cards.push(card('adopt:duck','🦆','接鸭妈妈','3 元',state.coins<3));
        }
        cards.push(farm?route('coop'):route('pasture'));
      }else if(id==='kitchen'){
        const kind=kitchenKind(state),recipe=rules.recipes[kind];title=recipe.name;
        if(state.cooking){
          copy=state.time?.kitchen>state.time?.now?'家人帮忙看火，先去做点别的吧。':recipe.steps[state.cooking.step]+'。';
        }else{
          const missing=Object.entries(recipe.needs).filter(([item,count])=>rules.available(state,item)<count);
          const destinations=new Set(missing.map(([item])=>Object.keys(stalls).find(k=>stalls[k].includes(item))));
          copy=missing.length?'还差'+missing.map(([item,count])=>(count-rules.available(state,item))+'份'+rules.names[item]).join('、')+'。':'食材齐了，点砧板开始做菜。';
          if(rules.mealReady(state)||state.life.portions.lemonade)cards.push(card('walk:table','','去餐桌吃东西或装饭盒','',false,true));
          const ready=readyChoices(state,kind);
          if(rules.canCook(state,kind))for(const key of ready){
            cards.push(card('meal:'+key,'',rules.recipes[key].name,key==='plainRice'?'米缸有米':'食材已备齐',false,true));
          }
          if(kind==='plainRice')copy='米缸里有米，点砧板开始淘米吧。';
          if(kind==='lemonade'&&state.life.packedWater)copy='随身壶装在书包里，去餐桌取出来吧。';
          else if(kind==='lemonade'&&!state.life.flask)copy='还需要一杯凉白开，先把水烧好，装进随身壶。';
          if(kind==='saltChicken'&&!state.table){copy='先去餐桌摆好三副碗筷吧。';cards.push(route('table'));}
          for(const destination of destinations)cards.push(route(destination));
          if(missing.some(([item])=>item==='egg')&&state.eggs)cards.unshift(route('coop'));
          for(const [item] of missing){
            const ready=state.plots.findIndex(plot=>plot?.kind===item&&isRipe(plot));
            if(ready>=0)cards.unshift(card('walk:bed'+ready,'','去摘'+rules.names[item],labels['bed'+ready],false,true));
          }
          for(const [other,entry] of Object.entries(rules.recipes)){
            if(other!==kind&&state.age>=entry.age&&!ready.includes(other))cards.push(card('meal:'+other,'',entry.name));
          }
        }
      }
      return {title,copy,cards};
    }
    function stopPour(){
      if(!hold)return;
      const {frame,button,pointer}=hold;hold=null;
      cancelAnimationFrame(frame);
      if(pointer!=null&&button.hasPointerCapture(pointer))button.releasePointerCapture(pointer);
      closeup.querySelector('[data-water-hold] + progress').value=0;
      closeup.classList.remove('pouring');
      sceneOf()?.cancelPose?.('water');
    }
    function stopDrag(){
      if(!drag)return;
      const {source,pointer}=drag;drag=null;
      source.classList.remove('dragging');
      if(source.hasPointerCapture(pointer))source.releasePointerCapture(pointer);
    }
    function resetCloseup(){
      stopPour();stopDrag();plotView='';
      closeup.replaceChildren();closeup.hidden=true;
    }
    function plotMode(state,plot){
      if(!plot)return state.held?.endsWith('Seed')&&state.bag[state.held]>0?'sow':'empty';
      if(plot.growth>=rules.capacity[plot.kind])return 'ripe';
      if(plot.watered||rules.rains(state))return 'wet';
      return state.held==='can'?'water':'dry';
    }
    function showCloseup(){
      const state=stateOf(),plot=isPlot(target)&&state.plots[Number(target.slice(3))];
      const action=plotMode(state,plot);
      if(!isPlot(target)||job||harvested||action==='ripe'){if(plotView)resetCloseup();return;}
      const key=[target,state.held,action,plot?.kind,plot?.growth,plot?.composted,plot?.due&&state.life.minute].join('/');
      if(plotView===key)return;
      resetCloseup();plotView=key;closeup.hidden=false;closeup.dataset.mode=action;
      if(plot){
        const growth=plot.growth,total=rules.capacity[plot.kind];
        const status=document.createElement('div');status.className='crop-notes';
        status.innerHTML='<strong>'+rules.growthNames[plot.kind][growth]+'</strong><span>'+
          (plot.composted?'🍂 已施肥 · ':'')+'能收 '+rules.harvestCount(plot)+' 份</span>'+
          '<progress value="'+(growth+(state.time&&plot.due?Math.max(0,1-(plot.due-state.time.now)/TownTime.DAY):0))+'" max="'+total+'" aria-label="已生长 '+growth+' 天"></progress>'+
          (state.time&&plot.due?'<span>约 '+TownTime.duration(plot.due-state.time.now+(total-growth-1)*TownTime.DAY)+'</span>':'<span>还要 '+(total-growth)+' 天</span>');
        closeup.append(status);
      }
      const field=document.createElement('div');field.className='furrow';closeup.append(field);
      field.classList.toggle('with-compost',!!plot?.composted);
      for(let i=0;i<3;i++){
        const mark=document.createElement(action==='sow'?'button':'span');mark.className='soil-mark';
        if(action==='sow'){
          mark.type='button';mark.dataset.sowMark=i;mark.dataset.filled='false';
          mark.setAttribute('aria-label','把种子放进第 '+(i+1)+' 个小坑');
        }else{
          mark.setAttribute('aria-hidden','true');
          if(plot?.growth>0){
            const flowers=plot.kind==='tomato'&&plot.growth===2||plot.kind==='eggplant'&&plot.growth===3;
            mark.textContent=flowers?(plot.kind==='tomato'?'🌼':'🪻'):plot.growth>1?'🌿':'🌱';
          }
          else if(plot)mark.dataset.filled='true';
        }
        field.append(mark);
      }
      if(action==='sow'){
        const tray=document.createElement('div');tray.className='seed-tray';
        tray.innerHTML='<span data-seed-source aria-hidden="true"><i></i></span>'+food(state.held)+'<span>'+rules.names[state.held]+'</span><output aria-label="已放种子">0 / 3</output>';
        closeup.prepend(tray);
      }else if(action==='water'){
        closeup.insertAdjacentHTML('beforeend','<button type="button" data-water-hold aria-describedby="pour-help">💧 按住浇水</button><progress value="0" max="1" aria-label="浇水进度"></progress><small id="pour-help">用手指、鼠标或空格键按住，松开即可停下。</small>');
      }
    }
    function canWork(action){
      if(!isPlot(target)||job||document.querySelector('dialog[open]'))return false;
      const state=stateOf();
      if(canStart&&rules.life.blocked(state.life,action)&&!canStart(action==='sow'?'播种':'浇水'))return false;
      return plotMode(state,state.plots[Number(target.slice(3))])===action&&closeup.dataset.mode===action;
    }
    function placeSeed(mark){
      if(!mark||mark.dataset.filled==='true'||!canWork('sow'))return;
      mark.dataset.filled='true';mark.setAttribute('aria-disabled','true');
      mark.setAttribute('aria-label','第 '+(Number(mark.dataset.sowMark)+1)+' 个小坑已放好种子');
      const count=closeup.querySelectorAll('[data-filled="true"]').length;
      closeup.querySelector('output').textContent=count+' / 3';
      sceneOf()?.pose?.('sow');
      if(count===3)run('sow:'+stateOf().held.replace(/Seed$/,'')+':'+target.slice(3));
    }
    function beginPour(button,pointer,key){
      if(hold||!canWork('water'))return;
      if(pointer!=null)button.setPointerCapture(pointer);
      const bar=button.nextElementSibling,begin=performance.now();
      const duration=!isPicture()&&sceneOf()?.isSprite?1400:1050;
      const session={button,pointer,key,frame:0};hold=session;
      closeup.classList.add('pouring');sceneOf()?.pose?.('water',duration/1000);
      function advance(now){
        if(hold!==session)return;
        if(!canWork('water')){stopPour();return;}
        bar.value=clamp((now-begin)/duration,0,1);
        if(bar.value===1){
          stopPour();run('water::'+target.slice(3));
        }else session.frame=requestAnimationFrame(advance);
      }
      session.frame=requestAnimationFrame(advance);
    }
    closeup.addEventListener('click',event=>placeSeed(event.target.closest('[data-sow-mark]')));
    closeup.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      const button=event.target.closest('[data-water-hold]'),source=event.target.closest('[data-seed-source]');
      if(button){
        event.preventDefault();button.focus({preventScroll:true});beginPour(button,event.pointerId,null);
      }else if(source&&canWork('sow')){
        event.preventDefault();source.setPointerCapture(event.pointerId);
        drag={source,pointer:event.pointerId,x:event.clientX,y:event.clientY};
        source.style.setProperty('--dx','0px');source.style.setProperty('--dy','0px');source.classList.add('dragging');
      }
    });
    closeup.addEventListener('pointermove',event=>{
      if(drag?.pointer!==event.pointerId)return;
      drag.source.style.setProperty('--dx',(event.clientX-drag.x)+'px');
      drag.source.style.setProperty('--dy',(event.clientY-drag.y)+'px');
    });
    closeup.addEventListener('pointerup',event=>{
      if(hold?.pointer===event.pointerId)stopPour();
      if(drag?.pointer!==event.pointerId)return;
      const mark=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-sow-mark]');
      stopDrag();placeSeed(mark);
    });
    for(const name of ['pointercancel','lostpointercapture'])closeup.addEventListener(name,event=>{
      if(hold?.pointer===event.pointerId)stopPour();
      if(drag?.pointer===event.pointerId)stopDrag();
    });
    closeup.addEventListener('keydown',event=>{
      if(!event.target.matches('[data-water-hold]')||![' ','Enter'].includes(event.key))return;
      event.preventDefault();if(!event.repeat)beginPour(event.target,null,event.key);
    });
    closeup.addEventListener('keyup',event=>{if(hold?.key===event.key){event.preventDefault();stopPour();}});
    closeup.addEventListener('focusout',event=>{if(hold?.button===event.target)stopPour();});
    window.addEventListener('blur',()=>{stopPour();stopDrag();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPour();stopDrag();}});


    const food=(item)=>Object.hasOwn(rules.life.names,item)?'<span class="food-art drawn-food">'+town.art(item)+'</span>':`<span class="food-art" data-food="${item}" aria-hidden="true"></span>`;
    const local=town.create({stateOf,draw,food,setMessage:m=>{message=m;},
      commit:code=>commit(code,result=>{message=result.message;})});
    const prop=(kind)=>`<span class="counter-prop prop-${kind}" aria-hidden="true"><i></i><b></b></span>`;
    function itemArt(item){return item==='wool'?prop('wool'):food(item);}
    function filledBasket(items){
      // Tuck the selected food behind a second, clipped copy of the wicker rim.
      const handful=[];
      for(const [item,count] of items){
        const visible=Math.min(count,3-handful.length);
        for(let i=0;i<visible;i++)handful.push(itemArt(item));
        if(handful.length===3)break;
      }
      return '<span class="basket-picture" aria-hidden="true">'+food('basket')+'<span class="basket-handful">'+handful.join('')+'</span>'+food('basket')+'</span>';
    }
    function basket(items,removable=false){
      const contents=Array.from(items,([item,count])=>{
        const inside=`${itemArt(item)}<b>${rules.names[item]} × ${count}</b>`;
        return removable
          ?`<button type="button" class="basket-item" data-v-action="remove:${item}" aria-label="放回一份${rules.names[item]}，篮中有 ${count} 份">${inside}<i aria-hidden="true">−</i></button>`
          :`<span class="basket-item">${inside}</span>`;
      }).join('');
      return `<div class="counter-basket">${filledBasket(items)}<div class="basket-contents">${contents||'<small>篮子空空，等你来装。</small>'}</div></div>`;
    }
    function cartTotal(){return Array.from(cart).reduce((sum,[item,qty])=>sum+rules.prices[item]*qty,0);}
    function marketView(state){
      if(receipt)return `<div class="packed-basket">${basket(receipt.items)}</div>`;
      const selling=(target==='market'||target==='fair')&&mode==='sell';
      const stock=selling?Object.keys(rules.sale).filter(item=>state.bag[item]>0):stalls[target].filter(item=>Number.isFinite(rules.prices[item]));
      const crates=stock.map(item=>{
        const name=rules.names[item],price=(selling?rules.sale:rules.prices)[item];
        if(rules.seedItems.includes(item)){
          const days=rules.capacity[item.slice(0,-4)];
          return `<button type="button" class="stock-crate seed-crate" data-v-action="add:${item}" aria-label="挑一包${name}，${price} 元，浇水 ${days} 天成熟">
            ${itemArt(item)}<strong>${name}</strong><small>${price} 元 · ${days} 天成熟</small></button>`;
        }
        return `<button type="button" class="stock-crate" data-v-action="${selling?'sell':'add'}:${item}" aria-label="${selling?'卖出一份':'挑一份'}${name}，${price} 元">
          ${itemArt(item)}<strong>${name}</strong><small>${selling?'有 '+state.bag[item]+' 份 · 卖 ':''}${price} 元</small></button>`;
      }).join('');
      const shelf=`<div class="stall-shelf" data-stall="${target}"><div class="stall-stock">${crates||basket([])}</div></div>`;
      const total=cartTotal(),short=total-state.coins;
      if(selling)return shelf;
      return `${shelf}${basket(cart,true)}
        <div class="till"><span>荷包 ${state.coins} 元</span><strong>合计 <output data-cart-total>${total}</output> 元</strong></div>
        ${short>0?`<p class="till-short">还差 ${short} 元。点篮子里的一份，放回货架吧。</p>`:''}
        <div class="till-actions"><button type="button" data-v-action="cancel" ${cart.size?'':'disabled'}>取消选购</button>
        <button type="button" data-v-action="checkout" ${cart.size&&short<=0?'':'disabled'}>付 ${total} 元结账</button></div>`;
    }
    function harvestView(kind,total){
      const count=harvested?total:picked.size;
      const positions=Array.from({length:total},(_,i)=>i);
      const plants=positions.map(index=>{
        const empty=harvested||picked.has(index);
        return `<button type="button" class="ripe-plant" data-v-action="pick:${index}" data-picked="${!!empty}" ${empty?'disabled':''}
          aria-label="${empty?'已收好':'收下'}第 ${index+1} 份${rules.names[kind]}"><span class="crop-stalk" aria-hidden="true"><i></i></span>${food(kind)}</button>`;
      }).join('');
      const slots=positions.map(i=>`<i class="harvest-slot" data-full="${i<count}">${i<count?food(kind):''}</i>`).join('');
      return `<div class="harvest-row" data-crop="${kind}">${plants}</div><div class="harvest-basket">${filledBasket([[kind,count]])}<div class="harvest-slots">${slots}</div><output aria-label="已收好">${count} / ${total}</output></div>`;
    }

    // Each saved recipe step has one object to pick up and one place to use it.
    // The little hand-off is local. Only completing the pair advances the recipe.
    const cookingStations={
      tomatoEgg:[
        ['tomato','拿起番茄','sink','放进水里洗一洗','番茄拿好了。','wash'],
        ['egg','敲开鸡蛋','whisk','在碗里搅一搅','蛋液滑进了碗里。','prep'],
        ['cooked','请大人炒香','plate','把菜盛到盘里','锅里的番茄和蛋炒香了。','serve']
      ],
      colaWing:[
        ['jar','拿起调味罐','bowl','把调料倒进碗','调味罐拿好了。','table'],
        ['cola','拿起可乐','pot','请大人倒入锅里','可乐瓶打开了。','prep'],
        ['cooked','夹起熟鸡翅','plate','放进小盘子','鸡翅夹稳了。','serve']
      ],
      saltChicken:[
        ['jar','舀一勺香料','bowl','放进碗里拌匀','香料舀好了。','prep'],
        ['chicken','请大人放好鸡肉','wrap','合上烘焙纸','鸡肉放在纸中央啦。','table'],
        ['cooked','托起熟鸡肉','plate','端上餐桌',`${TownPlayer.name}稳稳地托住了菜。`,'serve']
      ]
    };
    cookingStations.plainRice=[
      ['rice','从米缸舀米','sink','淘洗干净','舀了一碗米。','wash'],
      ['bowl','加好清水','pot','请大人帮忙煮饭','米和水准备好了。','prep'],
      ['cooked','盛一碗米饭','plate','端上餐桌','米饭煮好啦。','serve']
    ];
    for(const [item,kind] of Object.entries(rules.life.simpleMeals)){
      const mix=item==='egg'||item==='fish';
      cookingStations[kind]=[
        [item,item==='egg'?'打一个鸡蛋':item==='fish'?'请大人处理鱼':'拿起'+rules.names[item],mix?'bowl':'sink',
          mix?(item==='egg'?'搅匀蛋液':'拌好调料'):'洗干净','准备好啦。','wash'],
        [mix?'bowl':item,mix?'端起小碗':'准备下锅','pot',item==='fish'?'一起煎鱼片':'一起炒熟','小心热锅。','prep'],
        ['cooked','盛好'+rules.recipes[kind].name,'plate','端上桌','端稳了。','serve']
      ];
    }
    for(const [key,[first,second]] of Object.entries({soup:['rice','carrot'],stew:['radish','fish'],gardenRice:['eggplant','rice'],lemonade:['lemon','lemon']})){
      const cold=key==='lemonade';
      cookingStations[key]=[
        [first,'拿起'+rules.names[first],'sink','洗一洗','拿好啦。','wash'],
        [second,cold?'请大人切开':'准备'+rules.names[second],cold?'bowl':'pot',cold?'轻轻挤出果汁':'请大人煮熟','食材备好了。','prep'],
        ['cooked',cold?'调好柠檬水':'盛好饭菜','plate','端上桌','稳稳端好啦。','serve']
      ];
    }
    function utensil(kind){
      if(kind==='cooked'&&town.art(kitchenKind(stateOf())))return town.art(kitchenKind(stateOf()));
      if(kind==='cooked')return '<span class="meal-art cooked-dish" data-meal="'+kitchenKind(stateOf())+'" aria-hidden="true"></span>';
      return Object.hasOwn(rules.names,kind)?food(kind):prop(kind);
    }
    function kitchenView(state){
      const kind=kitchenKind(state),recipe=rules.recipes[kind],needs=Object.entries(recipe.needs);
      if(!state.cooking){
        const ready=rules.canCook(state,kind);
        const mise=kind==='plainRice'?'<span class="board-item" data-ready="true">'+food('rice')+'<b>家里的米缸</b></span>':needs.map(([item,n])=>{
          const have=rules.available(state,item);
          return `<span class="board-item" data-ready="${have>=n}">${food(item)}<b>${rules.names[item]} ${have} / ${n}</b></span>`;
        }).join('');
        const hint=!ready?'<div class="kitchen-help"><b>现在就能做</b>'+
          readyChoices(state,kind).map(key=>
            '<button data-world-action="meal:'+key+'">'+(key==='plainRice'?'🍚 用米缸里的米煮饭 · 不花钱':rules.recipes[key].name)+'</button>').join('')+'</div>':'';
        return hint+`<div class="prep-mat"><button type="button" class="prep-board" data-v-action="cook:${kind}" ${ready?'':'disabled'}>
          <span class="board-food">${mise}</span><strong>${ready?'围好围裙，开始做菜':'我的备菜板'}</strong></button></div>`;
      }
      if(state.time?.kitchen>state.time?.now)return TimeRoom.kitchen(state);
      const step=state.cooking.step,key=kind+':'+step,armed=cookPhase===key;
      const [from,pick,to,use]=cookingStations[kind][step];
      const station=(active,action,object,label,extra='')=>`<button type="button" class="cook-object" data-v-action="${action}" data-utensil="${object}" ${active?'':'disabled'}>
        <span class="cook-still">${utensil(object)}${extra}</span><strong>${label}</strong></button>`;
      const indicator=recipe.steps.map((_,i)=>`<i class="${i<=step?'inked':''}"></i>`).join('');
      const inBowl=armed&&from!=='egg'?`<span class="in-utensil">${utensil(from)}</span>`:'';
      return `<div class="recipe-strip"><b>第 ${step+1} 步 / ${recipe.steps.length}</b><span aria-hidden="true">${indicator}</span></div>
        <div class="cook-counter" data-armed="${armed}">
        ${station(!armed,'take',from,armed?'拿好了':pick)}
        <span class="hand-off" aria-hidden="true">→</span>
        ${station(armed,'use',to,use,inBowl)}</div>`;
    }
    function showVignette(){
      const state=stateOf(),plot=isPlot(target)&&state.plots[Number(target.slice(3))];
      const ripe=plot&&plot.growth>=rules.capacity[plot.kind]?plot.kind:null;
      if(ripe!==ripeKind){picked.clear();ripeKind=ripe;}
      if(cookPhase!==state.cooking?.kind+':'+state.cooking?.step)cookPhase='';
      let html='';
      if(stalls[target]||target==='fair'&&mode==='sell')html=marketView(state);
      else if(harvested||ripe)html=harvestView(harvested?.kind||ripe,harvested?.count||rules.harvestCount(plot));
      else if(target==='kitchen')html=window.TownWater.link(state.life,true)+kitchenView(state);
      else html=local.view(target);
      if(target==='table'||target==='nurse'||['locker','canteen'].includes(target)&&!state.life.packedWater){
        html+=window.TownWater.link(state.life,false,target!=='table'&&!state.life.packedWater);
      }
      const extra=album.panel(state,target,story,labels);
      html=story?extra:html+extra;
      if(!story&&window.SchoolKit)html=window.SchoolKit.at(target)+html;
      const desk=target==='school'&&!isPicture()&&!isAssisted()&&!!sceneOf()?.performRoutine;
      if(window.SchoolLunch&&(desk||!story&&['table','school','canteen','locker'].includes(target))){
        const box=window.SchoolLunch.tray(state.life,target==='table',desk);
        html=target==='table'?html+box:box+html;
      }
      if(!story&&!isPicture()&&!isAssisted()&&sceneOf()?.performRoutine)html=window.XiaomanNotes.panel(target)+html;
      vignette.hidden=!html;
      vignette.inert=!!job;
      if(html===vignetteKey)return;
      const focused=vignette.contains(document.activeElement)?document.activeElement.dataset.vAction:null;
      vignetteKey=html;vignette.innerHTML=html;
      if(focused&&!job){
        const buttons=Array.from(vignette.querySelectorAll('button:enabled'));
        const next=buttons.find(btn=>btn.dataset.vAction===focused)||buttons[0];
        (next||bubble).focus({preventScroll:true});
      }
    }
    vignette.addEventListener('click',event=>{
      const button=event.target.closest('button[data-v-action]');
      if(!target||job||!button||button.disabled||document.querySelector('dialog[open]'))return;
      const [action,arg,count]=button.dataset.vAction.split(':');
      if(action==='backStory'){story=null;message='';draw();bubble.scrollTop=0;return;}
      if(action==='story'){
        const current=rules.journeys.card(stateOf(),arg);
        if(current?.place!==target)return;
        story=arg;
        const result=commit(button.dataset.vAction);
        if(result?.ok&&arg==='music')local.tone(Number(count)-1);
        message=result?.message||'';
        draw();bubble.scrollTop=0;
        return;
      }
      if(local.handle(target,action,arg,count))return;
      const state=stateOf();
      if(action==='sell'){run('sell:'+arg);return;}
      if(action==='add'||action==='remove'){
        const qty=(cart.get(arg)||0)+(action==='add'?1:-1);
        if(qty>0)cart.set(arg,qty);else cart.delete(arg);
        message=rules.names[arg]+(action==='add'?'进篮子啦。':'放回货架啦。');
      }else if(action==='cancel'){
        cart.clear();message='东西都放回去了。可以重新挑。';
      }else if(action==='checkout'){
        if(!cart.size)return;
        const items=new Map(cart),total=cartTotal();
        const result=commit('checkout:'+Array.from(items,([item,qty])=>item+'='+qty).join(','));
        if(result?.ok){receipt={items,total};cart.clear();message='';sceneOf()?.pose?.('buy');}
        else message=result?.message||'再看一眼篮子里的东西吧。';
      }else if(action==='pick'){
        const slot=Number(target.slice(3)),plot=state.plots[slot];
        if(!isPlot(target)||!isRipe(plot))return;
        const total=rules.harvestCount(plot),index=Number(arg);
        if(!Number.isInteger(index)||index<0||index>=total||picked.has(index))return;
        picked.add(index);sceneOf()?.pose?.('harvest');
        if(picked.size===total){
          const result=commit('harvest::'+slot);
          if(result?.ok){harvested={kind:plot.kind,count:total};message='';}
          else{picked.clear();message=result?.message||'再看看地里的菜吧。';}
        }else message='篮里有 '+picked.size+' 份'+rules.names[plot.kind]+'，再收 '+(total-picked.size)+' 份。';
      }else if(action==='cook'){bubble.scrollTop=0;run('cook:'+arg);return;}
      else if(action==='take'||action==='use'){
        const cooking=state.cooking;if(!cooking)return;
        const key=cooking.kind+':'+cooking.step,station=cookingStations[cooking.kind][cooking.step];
        if(action==='take'){cookPhase=key;message=station[4]+' 接下来，'+station[3]+'。';}
        else if(cookPhase===key){
          if(!sceneOf()?.performRoutine)sceneOf()?.pose?.(station[5]);
          // Keep the utensil in hand on cancellation so the same step can be retried.
          commit('prep',result=>{
            if(target!=='kitchen')return;
            if(!result.ok){message=result.message;return;}
            cookPhase='';message='';
            if(!stateOf().cooking){
              bubble.scrollTop=0;
              message=rules.recipes[cooking.kind].name+'上桌啦。'+(cooking.kind==='lemonade'?'去餐桌尝一杯吧。':'去餐桌尝一份，也可以装进饭盒带去学校。');
              meal=cooking.kind;
            }
          });
          return;
        }
      }
      draw();
    });

    function storageRow(item,count){
      const row=document.createElement('div');row.className='store-row';row.dataset.storeItem=item;
      const bag=stateOf().bag[item],name=rules.names[item];
      row.innerHTML='<strong>'+food(item)+' '+name+'</strong><small>随身篮 '+bag+' · '+labels[target]+' '+count+'</small>';
      for(const [verb,label,stock] of [['deposit','存入',bag],['withdraw','取出',count]]){
        const btn=document.createElement('button');btn.type='button';btn.disabled=stock===0;
        btn.dataset.worldAction=[verb,item,target].join(':');btn.textContent=label;
        btn.setAttribute('aria-label',label+'一份'+name);row.append(btn);
      }
      const state=stateOf(),dish=rules.life.simpleMeals[item];
      if(count&&(rules.life.snacks[item]||dish&&!state.cooking)){
        const tools=document.createElement('div');tools.className='store-tools';
        const add=(code,label,disabled=false)=>{
          const button=document.createElement('button');button.dataset.worldAction=code;
          button.textContent=label;button.disabled=disabled;tools.append(button);
        };
        if(rules.life.snacks[item]){
          const drink=item==='milk';
          const reason=state.life.clean<=60?'先洗手':state.life.full>=95&&(!drink||state.life.water>=98)?'吃饱啦':'';
          add('eat:'+item+':'+target,reason||(drink?'喝':item==='bread'?'吃':'洗净吃')+name,!!reason);
        }
        if(dish&&!state.cooking)add('prepare:'+dish,'做'+rules.recipes[dish].name);
        row.append(tools);
      }
      return row;
    }
    function draw(){
      if(restingOn)restLabel();
      badges();if(!target){bubble.hidden=true;layout();return;}
      const {title,copy,cards}=content();
      bubble.hidden=false;bubble.dataset.object=target;
      el('world-kicker').hidden=title===labels[target];el('world-kicker').textContent=labels[target];el('world-title').textContent=title;
      el('world-copy').textContent=message||copy;
      showCloseup();showVignette();
      const focused=choices.contains(document.activeElement)?document.activeElement.dataset.worldAction:null;
      choices.replaceChildren(...cards.map(item=>{
        const btn=document.createElement('button');btn.type='button';btn.className='world-choice'+(item.featured?' featured':'');btn.dataset.worldAction=item.code;btn.disabled=item.disabled;
        const icon=document.createElement('span'),name=document.createElement('strong');icon.className='choice-icon';icon.textContent=item.icon;name.textContent=item.title;if(item.icon)btn.append(icon);btn.append(name);
        if(item.desc){const desc=document.createElement('small');desc.textContent=item.desc;btn.append(desc);}
        return btn;
      }));
      if(target==='fridge'||target==='pantry'){
        const state=stateOf(),shelf=Object.entries(state.stores[target]);
        for(const [label,items] of [
          [labels[target]+'里有',shelf.filter(([,count])=>count)],
          ['随身篮里还可以存入',shelf.filter(([key,count])=>!count&&state.bag[key])]
        ]){
          if(!items.length)continue;
          const heading=document.createElement('strong');heading.className='store-caption';
          heading.textContent=label;choices.append(heading);
          for(const [item,count] of items)choices.append(storageRow(item,count));
        }
      }
      choices.hidden=!!job||!choices.childElementCount;timer.hidden=!job;
      if(focused&&!job)choices.querySelector('[data-world-action="'+focused+'"]:enabled')?.focus({preventScroll:true});
      layout();
    }
    function run(code){
      if(!target||job||document.querySelector('dialog[open]'))return;
      const [verb,arg]=code.split(':');
      if(verb==='walk'){travel(arg);return;}
      if(verb==='prepare'){prepare(arg);return;}
      if(verb==='eat'){commit(code,result=>{message=result.message;});return;}
      if(verb==='sell-route'){requestedMode={id:'market'};travel('market');return;}
      if(verb==='plant-route'&&receipt){
        const empty=stateOf().plots.findIndex(plot=>!plot);
        if(empty>=0&&receipt.items.has(arg)&&commit('equip:'+arg)?.ok){travel(beds[empty]);return;}
        message='再看看篮里的种子和空着的菜地吧。';draw();return;
      }
      if(verb==='openbag'){dismiss();openBag();return;}
      if(verb==='mode'||verb==='meal'){if(verb==='mode'){mode=arg;cart.clear();receipt=null;harvested=null;}else meal=arg;message='';draw();bubble.scrollTop=0;return;}
      if(verb==='source'){goBook();return;}
      const finish=()=>{
        job=null;timer.hidden=true;
        const result=commit(code);
        if(result){
          message=verb==='cook'&&result.ok?'':result.message;
          if(result.ok&&verb==='equip'&&arg.endsWith('Seed')&&isPlot(target))message='拿好啦。点三个小坑，每个放一粒种子。';
          if(result.ok&&verb==='compost')sceneOf()?.pose?.('sow');
          if(code==='rest'&&result.ok){
            const ripe=stateOf().plots.findIndex(isRipe);
            message+=ripe>=0?' '+labels[beds[ripe]]+'有收成啦。':' 去看看菜地吧。';
          }
          if(verb==='sell')message+=' 荷包还剩 '+stateOf().coins+' 元。';
        }
        draw();
      };
      const pickup=code==='equip:can'&&target==='can'&&!isPicture()&&sceneOf()?.isSprite;
      if(pickup&&canStart&&!canStart('拿浇水壶'))return;
      const timing=pickup?[1250,'弯腰提起水壶']:durations[verb];
      if(!timing){finish();return;}
      const [duration,caption]=timing,token=version;
      const propAction=pickup?'pickup':verb;
      job={frame:null,pose:propAction};sceneOf()?.pose?.(propAction,duration/1000);message=caption+'…';draw();
      const bar=timer.querySelector('progress'),label=timer.querySelector('span');bar.value=0;
      const begin=performance.now();
      const frame=now=>{
        if(token!==version||!job)return;
        const fraction=clamp((now-begin)/duration,0,1);
        bar.value=fraction;label.textContent=caption+'　'+Math.ceil((1-fraction)*duration/100)/10+' 秒';
        if(fraction>=1){finish();return;}job.frame=requestAnimationFrame(frame);
      };
      frame(begin);
    }
    bubble.addEventListener('click',event=>{const btn=event.target.closest('[data-world-action]');if(btn&&!btn.disabled)run(btn.dataset.worldAction);});
    function closePanel(){
      const opener=isPicture()?pinLayer.querySelector('[data-object="'+target+'"]'):el('yard');
      dismiss();opener?.focus({preventScroll:true});
      if(bubble.classList.contains('docked'))stage.scrollIntoView({block:'nearest'});
    }
    bubble.querySelector('[data-world-close]').addEventListener('click',closePanel);
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&target&&!document.querySelector('dialog[open]'))closePanel();});
    window.addEventListener('resize',layout);
    if(typeof ResizeObserver==='function'){
      const observer=new ResizeObserver(layout);observer.observe(stage);observer.observe(pinLayer.parentElement);
    }
    pinLayer.addEventListener('scroll',layout,{passive:true});
    return {start,arrive,travel,canApproach,prepare,nearby,draw,badges,layout,dismiss,labels,symbols,pictureTiles,get current(){return target;}};
  };
})();
