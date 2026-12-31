(function(){
  'use strict';
  const rules=window.YardRules,life=rules.life;
  const labels={...window.TownAlbum.labels,school:'小兔班',neighborHome:'林奶奶家',chalk:'彩粉笔画',bench:'读书长椅',
    ...(window.HomeLayout?{frontDoor:'我家',parentsDoor:'爸妈家'}:{}),mom:'妈妈',dad:'爸爸',stairs:'二楼楼梯',attic:'三楼露台',downstairs:'下楼',piano:'小钢琴',telescope:'望远镜',orchard:'苹果树',laundry:'晾衣架',well:'水井',
    bakery:'麦香面包铺',dairy:'鲜奶铺',grain:'米铺',fruit:'水果摊',fish:'鲜鱼摊',fair:'我的小摊',neighbor:'林奶奶',child:'朵朵',postman:'邮递员',puppy:'小花狗'};
  const symbols={...window.TownAlbum.symbols,school:'🏫',neighborHome:'🏡',chalk:'🎨',bench:'📖',
    frontDoor:'🏡',parentsDoor:'🏠',mom:'👩',dad:'👨',stairs:'🏠',attic:'🪜',downstairs:'👣',piano:'🎹',telescope:'🔭',orchard:'🍎',laundry:'👕',well:'🪣',
    bakery:'🍞',dairy:'🥛',grain:'🌾',fruit:'🍎',fish:'🐟',fair:'🧺',neighbor:'👵',child:'👧',postman:'✉️',puppy:'🐕'};
  const dishArt=kind=>({plainRice:'hunger',soup:'soup',stew:'soup',gardenRice:'hunger',lemonade:'water'})[kind];
  const art=(item)=>window.townArt(dishArt(item)||item);
  const activities={school:['math','nature'],neighborHome:['visit'],home:['host'],chalk:['drawing'],bench:['reading']};
  function activityCard(s,id){
    const card=life.outing(s,id),choice=s.life.outings[id],done=choice!==undefined;
    const heading='<header>'+art(done?'star':card.icon)+'<strong>'+card.name+'</strong><small>'+
      (done?'✓ 今天完成啦':card.minutes+' 分钟')+'</small></header>';
    const swatches=card.colors?'<div class="chalk-colors">'+card.colors.map(c=>'<i style="background:'+c+'"></i>').join(' + ')+' = ？</div>':'';
    const options=card.choices.map((label,i)=>'<button data-v-action="outing:'+id+':'+i+'">'+label+'</button>').join('');
    const body=done?'<p>'+(card.story||card.stories[choice])+'</p>':
      '<p>'+card.prompt+'</p>'+swatches+'<div class="outing-choices">'+options+'</div>';
    return '<section class="outing-card'+(done?' completed':'')+'">'+heading+body+'</section>';
  }
  function content(id,s,card,route,mode){
    const l=s.life, cards=[];
    let title=labels[id],copy='';
    const add=(code,text,desc='',disabled=false,featured=false)=>cards.push(card(code,'',text,desc,disabled,featured));
    const go=(...ids)=>cards.push(...ids.map(route));
    switch(id){
      case 'home':
        title=`${TownPlayer.name}的家`;copy='客人来了，请进屋坐一坐！';
        go('table','kitchen','bedroom','bath','stairs','attic');break;
      case 'school':
        title='小兔班的课堂';
        copy=activities.school.every(key=>Object.hasOwn(l.outings,key))?'放学啦！一起去操场画画吧。':'上课啦！选一节喜欢的课，点一点你的答案。';
        go('locker','musicRoom','artRoom','natureRoom','track','chalk','bench');break;
      case 'neighborHome':
        title='到林奶奶家串门';copy=`“${TownPlayer.name}来啦！快进来，坐到奶奶身边。”`;
        go('neighbor','home');break;
      case 'bench':
        title='长椅上的故事书';copy='翻开书，给这个故事选一个结尾吧。';
        go('school','neighborHome');break;
      case 'chalk':
        title='操场上的调色课';copy='拿两支粉笔，在地上画出春天的颜色。';
        go('school','bench');break;
      case 'table':{
        title='一起吃饭';copy=l.full>=85?'吃饱啦，剩下的可以留到下一顿。':l.clean<=60?'手上沾了泥，先洗洗手吧。':'一份饭菜就够啦，另一份可以装进饭盒。';

        if(l.clean>60&&l.full<85&&!l.lunchBox.length&&!Object.entries(l.portions).some(([kind,n])=>kind!=='lemonade'&&n)){
          copy=rules.mealReady(s)?'点下面的食物就能吃。水果和番茄洗干净就可以直接吃。':'到灶台选香米饭，米缸里有米，不用花零钱。';
        }
        if(!s.table)add('table','摆好碗筷','请家人一起吃饭');
        go('kitchen');
        if(l.clean>60)add('wash','洗洗手');
        break;
      }
      case 'bedroom':{
        const period=life.restPeriod(l),noon=period==='noon';
        title='我的小床';
        if(s.time){
          copy='躺一会儿，点地面就能起身。晚上 '+TownTime.hourText(s.time.bed)+' 自动入睡，早上 '+TownTime.hourText(s.time.wake)+' 醒来。';
          add('pause',s.time.rest?'休息中':noon?'午休一会儿':'歇一小会儿','1 分钟后恢复精神',!!s.time.rest,true);
          break;
        }
        copy=noon?'午休半小时，醒来还有一下午可以玩。':period==='night'?'准备好就睡觉吧，明早七点半起床。':'小睡一会儿能恢复精神。睡一晚就到明天啦。';
        if(period!=='night')add('pause',noon?'午休半小时':'小睡一会儿',noon?'醒来还是今天':'半小时',false,noon);
        add('rest','睡一晚','明早七点半起床',false,!noon);break;
      }
      case 'orchard':
        title='树上的苹果';copy=l.fruit?'红苹果成熟了，点一颗摘下来。十字路口的小摊可以接单。':'今天的红苹果都摘好啦，剩下的明天再来。';
        go('table','fair','pantry');break;
      case 'well':
        copy='用井水浇花浇菜。喝水就喝家里装好的凉白开。';
        add('equip:can',s.held==='can'?'水壶已装满':'打水装进水壶','带去浇菜',s.held==='can',true);
        go('bed0','bed6');break;
      case 'laundry':
        if(s.time&&l.line!=='folded'){
          const damp=TownTime.wet(s),left=s.time.dry-s.time.now;
          if(l.line==='line'&&left<=0){copy='衣服干了，收回来叠好。';add('fold','收衣服','',false,true);}
          else if(l.line==='line'){
            copy=damp&&!l.indoor?'外面湿，衣服暂时晒不干，拿进屋吧。':(l.indoor?'室内晾着':'晾在太阳下')+'，还要 '+TownTime.duration(left)+'。';
            if(!l.indoor)add('indoor','移到室内','一个半小时',false,true);
          }else{
            copy=damp?'外面下雨或下雪，今天晾在屋里吧。':'衣服洗好了，来晾一晾。';
            if(!damp)add('hang','晾在外面','1 小时',false,true);
            add('indoor','晾在室内','一个半小时',false,damp);
          }
          break;
        }
        if(l.line==='folded'){copy='衣服叠好了，衣柜里有阳光的味道。';go('orchard');}
        else if(l.line==='line'){
          const damp=l.dryAt>l.minute;
          copy=damp?'还要晒 '+(l.dryAt-l.minute)+' 分钟，去别处玩一会儿吧。':'衣服干了，摸一摸，叠好收起来。';
          add('fold','收衣服','',damp,true);go('orchard');
        }else{
          copy=rules.rains(s)?'下雨啦，今天把衣服留在屋里。':'家人洗好了衣服。趁天晴，晾到绳子上吧。';
          if(!rules.rains(s))add('hang','把衣服晾起来','晒一个小时',false,true);
          else go('study','piano');
        }break;
      case 'mom':
        copy=`${TownPlayer.name}，给妈妈讲讲今天的事吧。你想一起整理衣服，还是换换你家的装饰？`;go('dad','table');break;
      case 'dad':
        copy='今晚想找哪颗星？把我的工具理好，一起去你家的露台吧。';go('mom','telescope');break;
      case 'telescope':
        if(window.XiaomanStars){copy='把镜筒转向星空，拉近看看月亮和土星。白天和雨天也可以打开模拟星空。';go('piano','downstairs');break;}
        copy=rules.rains(s)?'雨云遮住了远方。听，雨点敲在屋顶上。':l.minute>=1170?'月亮升起来了。抬头看，北边是勺子形的北斗七星。':'透过镜筒，小镇的屋顶和树梢都变近了。天黑后再来看看星星。';
        go('piano','downstairs');break;
      case 'piano':
        copy=l.music?'再试着弹一遍，或者自己编一首。':'点琴键，跟着小星星弹一段。';
        go('attic','downstairs');break;
      case 'neighbor':
        copy=l.letter==='sent'?`谢谢你，${TownPlayer.name}！信里说我的老朋友要来小镇玩。`:l.letter==='bag'?'是给我的信吗？咱们对一对信封上的名字。':'我是林奶奶，住在街角。今天有我的信吗？';
        if(l.letter==='bag')add('give','把信交给林奶奶','收信人 · 林奶奶',false,true);
        if(l.letter==='post')go('postman');
        go('neighborHome','home','child','fair');break;
      case 'postman':
        copy=l.letter==='sent'?'今天的信送到了，辛苦啦。':l.letter==='bag'?'信放在小篮子里了，找林奶奶签收吧。':'给林奶奶的信到了。愿意跟我一起送过去吗？';
        if(l.letter==='post')add('letter','接过信封','收信人 · 林奶奶',false,true);
        else go('neighbor');break;
      case 'child':
        copy=l.played?'说好一起运动，你来啦！下次我们换一种玩法吧。':l.friend?'说好了，去你家院子里运动！':'我是朵朵，今天要一起运动吗？';
        if(!l.friend)add('invite','约好一起运动','回院子跳格子或踢球',false,true);
        else go('ball','hopscotch');break;
      case 'puppy':
        copy=l.helped?'水碗满了，小狗在树荫底下休息。':'小狗跑累了，水碗也空了。它的主人请我们帮忙。';
        if(!l.helped)add('petcare','添一碗清水','',false,true);
        else go('child','neighbor');break;
      case 'fair':{
        const [who,line,needs]=life.order(s);
        title=l.order?'今天的订单送到了':who+'的小订单';
        copy=l.order?'还想摆摊吗？把多出来的收成按份卖给邻居吧。':line;
        if(!l.order){
          const missing=Object.keys(needs).filter(k=>s.bag[k]<needs[k]);
          if(missing.length)go(...new Set(missing.map(k=>k==='apple'?'orchard':k==='egg'?'coop':'market')));
          if(missing.some(k=>rules.available(s,k)>s.bag[k]))go('fridge','pantry');
        }
        add('mode:'+(mode==='sell'?'main':'sell'),mode==='sell'?'看小订单':'零卖我的收成');
        break;
      }
      default:return window.TownAlbum.content(id,s,card,route);
    }
    return {title,copy,cards};
  }
  function create({stateOf,commit,draw,food,setMessage}){
    let packed={},orderDay=0,change=false,note=0,audio=null;
    const melody=[0,0,4,4,5,5,4];
    const reset=()=>{packed={};change=false;orderDay=0;note=0;};
    function view(id){
      const s=stateOf(),l=s.life;
      if(activities[id])return activities[id].map(kind=>activityCard(s,kind)).join('');
      if(id==='piano'){
        const tune=s.journal.tune;
        const song=tune?'<button class="replay-tune" data-v-action="replay">♫ 播放我的雨滴小曲　'+tune.split('').join(' ')+'</button>':'';
        return song+'<div class="song">小星星　'+melody.map((n,i)=>'<b class="'+(i===note?'next-note':i<note?'done-note':'')+'">'+(n+1)+'</b>').join('')+'</div><div class="keyboard">'+Array.from({length:7},(_,i)=>'<button data-v-action="note:'+i+'">'+(i+1)+'</button>').join('')+'</div>';
      }
      if(id==='table'){
        const dishes=Object.entries(l.portions).filter(([,n])=>n);
        const dirty=l.clean<=60,full=l.full>=95;
        const plate=(name,contents,code,disabled)=>'<button type="button" data-v-action="'+code+'" '+(disabled?'disabled':'')+'>'+contents+'<strong>'+name+'</strong></button>';
        const mains=dishes.map(([kind,n])=>{
          const picture=art(kind)||'<span class="meal-art" data-meal="'+kind+'"></span>';
          const disabled=dirty||full&&kind!=='lemonade';
          return '<section class="tasting">'+picture+'<b>'+rules.recipes[kind].name+' · '+n+' 份</b><div>'+[1,2].filter(i=>i<=n).map(i=>plate(i===1?'尝一份':'来两份','','taste:'+kind+':'+i,disabled)).join('')+'</div></section>';
        }).join('');
        const snacks=Object.keys(life.snacks).map(k=>{
          const count=rules.available(s,k);
          if(!count)return '';
          return plate(rules.names[k]+' × '+count,art(k),'taste:'+k+':1',dirty||full&&k!=='milk');
        }).join('');
        return '<div class="table-tray"><div class="feeling">肚子<span><i style="width:'+l.full+'%"></i></span><b>'+(life.mealHint(l)||(l.full>=85?'吃饱啦':l.full<32?'快饿啦':'慢慢吃'))+'</b></div>'+(dirty?plate('先洗手',art('clean'),'clean',false):'')+mains+'<div class="breakfast">'+snacks+'</div></div>';
      }
      if(id==='orchard')return '<div class="apple-tree">'+Array.from({length:l.fruit},(_,i)=>'<button data-v-action="pluck" aria-label="摘苹果 '+(i+1)+'">'+art('apple')+'</button>').join('')+'</div>';
      if(id==='mom'||id==='dad')return '<button class="family-cta" data-tool="'+id+'">和'+labels[id]+'一起玩</button>';
      if(id==='telescope'&&window.XiaomanStars)return '<button class="family-cta star-cta" data-tool="stars">✧ 打开望远镜　'+(l.estate?.found.length||0)+' / '+window.XiaomanStars.ids.length+'</button>';
      if(id==='telescope')return '<div class="lens">'+art(rules.rains(s)?'rain':l.minute>=1170?'moon':'home')+'</div>';
      if(id==='fair'){
        if(orderDay!==s.day){reset();orderDay=s.day;}
        const [,,needs,pay]=life.order(s);
        const entries=Object.entries(needs);
        if(l.order)return '<div class="paid">'+art('coin')+' 收到 '+pay+' 元</div>';
        const ready=entries.every(([k,n])=>packed[k]===n&&s.bag[k]>=n);
        if(ready&&change){
          return '<div class="change-game"><b>客人给了 10 元，货款 '+pay+' 元</b><p>该找回几元？</p>'+[10-pay-1,10-pay,10-pay+1].sort((a,b)=>(a*7+s.day)%5-(b*7+s.day)%5).map(n=>'<button data-v-action="change:'+n+'">'+art('coin')+n+' 元</button>').join('')+'</div>';
        }
        return '<div class="order-slip"><strong>装好交给客人 · 收 '+pay+' 元</strong>'+entries.map(([k,n])=>{
          const have=packed[k]||0;
          return '<button type="button" data-v-action="pack:'+k+'" '+(s.bag[k]<=have||have>=n?'disabled':'')+'>'+food(k)+'<b>'+rules.names[k]+' × '+n+'<small>篮中有 '+s.bag[k]+' 份</small></b><span>'+have+' / '+n+'</span></button>';
        }).join('')+'<button data-v-action="trade" '+(ready?'':'disabled')+'>'+(ready?'交货，数零钱':'点上面的食物装袋')+'</button></div>';
      }
      return '';
    }
    function tone(n,delay=0){
      try{
        audio=audio||new (window.AudioContext||window.webkitAudioContext)();
        const osc=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+delay;
        osc.frequency.value=[262,294,330,349,392,440,494][n];osc.type='triangle';
        gain.gain.setValueAtTime(.12,start);gain.gain.exponentialRampToValueAtTime(.001,start+.52);
        osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+.53);
      }catch{}
    }
    function handle(id,action,arg,count){
      const s=stateOf();
      function save(code){const result=commit(code);setMessage(result.message);return result.ok;}
      if(action==='outing'&&activities[id]?.includes(arg)){
        if(save('outing:'+arg+':'+count))setMessage('已经写进手记啦！');
      }else if(id==='table'){
        if(action==='clean')save('wash');
        else if(action==='taste')save('eat:'+arg+':'+count);
        else return false;
      }else if(id==='orchard'&&action==='pluck')save('pluck');
      else if(id==='piano'&&action==='replay'){
        [...s.journal.tune].forEach((n,i)=>tone(Number(n)-1,i*.38));
      }else if(id==='piano'&&action==='note'){
        tone(Number(arg));
        if(Number(arg)===melody[note])note++;
        if(note===melody.length){save('activity:piano');note=0;}
      }else if(id==='fair'&&['trade','pack','change'].includes(action)){
        const [,,needs,pay]=life.order(s);
        if(action==='pack'&&s.bag[arg]>(packed[arg]||0))packed[arg]=(packed[arg]||0)+1;
        if(action==='trade'){change=true;setMessage('数一数，找回的零钱和货款加起来刚好是 10 元。');}
        if(action==='change'){
          if(Number(arg)===10-pay)save('deliver:'+Object.keys(needs).map(k=>k+'='+packed[k]).join(',')+':'+orderDay);
          else setMessage(pay+' 加 '+arg+' 是 '+(pay+Number(arg))+'。再试一下，凑成 10 就好。');
        }
      }else return false;
      draw();return true;
    }
    return {reset,handle,view,tone};
  }
  window.TownPlay={labels,symbols,content,create,art};
})();
