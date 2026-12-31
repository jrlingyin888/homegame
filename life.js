// A small clock for a day in town. All values here are story values.
(function(root){
  'use strict';
  const names={bread:'面包',milk:'牛奶',rice:'大米',apple:'苹果',fish:'鲜鱼'};
  const prices={bread:2,milk:2,rice:2,apple:2,fish:4};
  const sale={apple:1};
  const stores={pantry:{bread:0,rice:0,apple:0},fridge:{apple:0,milk:0,fish:0}};
  const stalls={bakery:['bread'],dairy:['milk','egg'],grain:['rice'],fruit:['apple','lemon'],fish:['fish']};
  const origins={
    bakery:'麦粒磨成面粉，揉成面团，发酵、烘烤，就有了松松软软的面包。',
    dairy:'牧场挤出的牛奶经过处理，装进瓶子，送到奶铺。鲜奶带回家放冰箱。',
    grain:'稻谷晒干、脱壳、碾米，才装进这袋米里。回家可以煮菜粥。',
    fruit:'苹果在树上长大。自家果树上也有苹果，去看看熟了没有。',
    fish:'这是养鱼塘送来的鱼。鱼要由大人处理、做熟、挑好刺，才能端上桌。'
  };
  const snacks={apple:22,lemon:8,tomato:14,bread:25,milk:14};
  const simpleMeals={egg:'omelette',tomato:'warmTomato',radish:'braisedRadish',carrot:'carrotSlices',eggplant:'braisedEggplant',fish:'panFish'};
  const recipes={
    plainRice:{name:'香米饭',age:6,needs:{},steps:['从家里的米缸舀一碗米，淘洗干净','加好水，请大人帮忙煮饭','把热腾腾的米饭盛到碗里']},
    soup:{name:'田园菜粥',age:6,needs:{rice:1,carrot:1},steps:['把米放进碗里淘洗','把洗好的胡萝卜交给大人切丁煮粥','盛一碗热乎乎的菜粥']},
    stew:{name:'萝卜鲜鱼汤',age:6,needs:{radish:1,fish:1},steps:['洗净萝卜，请大人切块','请大人处理鲜鱼、煮汤、挑刺','把鱼汤盛进小碗']},
    gardenRice:{name:'茄子盖饭',age:6,needs:{eggplant:1,rice:1},steps:['把茄子洗干净，交给大人切块','和大人一起煮饭、烧茄子','把香喷喷的茄子盖在米饭上']},
    lemonade:{name:'柠檬水',age:6,needs:{lemon:1},steps:['洗一洗柠檬','请大人切开，把果汁挤进杯里','加上凉白开，搅一搅']},
    omelette:{name:'金黄炒蛋',age:6,needs:{egg:1},steps:['把鸡蛋打进碗里，搅匀蛋液','和大人一起把蛋液炒熟','把金黄的鸡蛋盛上桌']},
    warmTomato:{name:'清炒番茄',age:6,needs:{tomato:1},steps:['洗净番茄，请大人切块','和大人一起翻炒，等番茄出汁','连着汤汁盛进盘里']},
    braisedRadish:{name:'酱烧萝卜',age:6,needs:{radish:1},steps:['洗净萝卜，请大人切块','和大人一起加酱汁翻炒，焖到软糯','盛起软软的萝卜块']},
    carrotSlices:{name:'清炒胡萝卜',age:6,needs:{carrot:1},steps:['冲洗胡萝卜，请大人切成薄片','和大人一起炒熟胡萝卜片','把橙色的小圆片盛进盘里']},
    braisedEggplant:{name:'家常烧茄子',age:6,needs:{eggplant:1},steps:['洗净茄子，请大人切块','和大人一起把茄子炒软焖熟','把香软的茄子盛上桌']},
    panFish:{name:'香煎鱼片',age:6,needs:{fish:1},steps:['大人处理鲜鱼、去刺，我拌好调料','和大人一起把鱼片两面煎熟','请大人再检查鱼刺，一起摆盘']}
  };
  const orders=[
    ['早餐店的阿姨','明早烤苹果派，想要两个苹果。',{apple:2},3],
    ['小饭馆的叔叔','想做一锅萝卜汤。',{radish:2},5],
    ['隔壁的奶奶','想炒一盘番茄鸡蛋。',{tomato:1,egg:1},6],
    ['小兔班的老师','一起观察两种长在地下的菜。',{radish:1,carrot:1},4],
    ['街角的小食堂','今天的午饭是烧茄子。',{eggplant:2},5],
    ['面包铺的姐姐','想做一盘蛋糕。',{egg:2},5]
  ];
  const order=s=>orders[(s.day-1)%orders.length];
  // Each card is either a question with a hint, or a choice of two story endings.
  const outings={
    math:{name:'数学课',minutes:30,rounds:[
      {icon:'apple',prompt:'树下有 2 颗苹果，又落下 3 颗。一共有几颗？',choices:['4 颗','5 颗','6 颗'],answer:1,hint:'从 2 往后数三下，3、4……',story:'我用苹果摆出了 2 + 3 = 5。'},
      {icon:'bread',prompt:'面包铺有 8 个面包，卖了 2 个，还剩几个？',choices:['6 个','7 个','10 个'],answer:0,hint:'从 8 倒着数两下试试。',story:'面包少了两个，8 减 2 还剩 6。'},
      {icon:'coop',prompt:'3 只小鸡排成一队，一共有几只脚？',choices:['3 只','5 只','6 只'],answer:2,hint:'每只小鸡都有两只脚，两只两只地数。',story:'我和同桌一起数，2、4、6，三只小鸡有六只脚！'}
    ]},
    nature:{name:'自然课',minutes:25,rounds:[
      {icon:'fields',prompt:'哪一种菜要从泥土里拔出来？',choices:['番茄','胡萝卜','茄子'],answer:1,hint:'找一找，我们吃的是哪种菜的根？',story:'胡萝卜的叶子在地面上，橙色的根藏在土里。'},
      {icon:'rain',prompt:'下雨了，菜地的泥土湿透了，今天该怎么做？',choices:['多浇水','挖出种子','收起水壶'],answer:2,hint:'雨水已经帮我们浇过地啦。',story:'下过雨，我把水壶放回了架子。'},
      {icon:'yard',prompt:'花丛里谁会帮苹果花传粉？',choices:['蜜蜂','小鱼','小羊'],answer:0,hint:'它嗡嗡地从这朵花飞到那朵花。',story:'蜜蜂身上沾了金黄的花粉，飞向下一朵苹果花。'}
    ]},
    drawing:{name:'彩粉笔画',minutes:15,rounds:[
      {icon:'yard',prompt:'想画嫩绿的叶子。黄色和蓝色叠起来像哪种颜色？',colors:['#f9cd47','#5ba7dc'],choices:['橙色','紫色','绿色'],answer:2,hint:'看看花园里小树新长的叶子。',story:'我把蓝色和黄色叠在一起，画出了一片春天的绿叶。'},
      {icon:'fields',prompt:'给胡萝卜涂色。红色和黄色叠起来像哪种颜色？',colors:['#e76b5c','#f9cd47'],choices:['橙色','绿色','紫色'],answer:0,hint:'想一想橘子的颜色。',story:'红色和黄色变成了橙色，胡萝卜从画里冒出头来。'},
      {icon:'rain',prompt:'给茄子涂色。蓝色和红色叠起来像哪种颜色？',colors:['#5ba7dc','#e76b5c'],choices:['绿色','紫色','橙色'],answer:1,hint:'和紫葡萄穿的外衣很像。',story:'蓝色和红色叠成了紫色，茄子穿上了新外衣。'}
    ]},
    visit:{name:'拜访林奶奶',minutes:20,icon:'street',
      prompt:'咚咚咚！奶奶捧出一本旧相册。你想听哪张照片里的故事？',
      choices:['花田里的草帽','溪边的纸船'],
      stories:['奶奶小时候也爱跑。一阵风吹走了她的草帽，小狗从花田里叼了回来。','奶奶把愿望写在纸船上。船漂到桥下，爷爷在另一头接住了它。']},
    host:{name:'请邻居做客',minutes:20,icon:'home',
      prompt:'铺好小桌布，摆上两只小杯子。今天想请谁来家里玩？',
      choices:['请林奶奶喝茶','和朵朵折纸'],
      stories:['我给林奶奶倒了一杯温茶，她教我用手指在桌上敲出下雨的声音。','朵朵来做客，我们把两张彩纸折成小鸟，一起挂在窗边。']},
    reading:{name:'树下读绘本',minutes:15,icon:'diary',
      prompt:'故事里，小兔捡到了一颗会发光的种子。下一页，你想让它去哪儿？',
      choices:['种在窗台上','送给迷路的小鹿'],
      stories:['小兔的窗台开出一朵月亮花。夜里，飞蛾围着它跳起了舞。','小鹿把种子挂在角上，一路照亮了回家的小路。']}
  };
  function outing(s,id){
    if(!Object.hasOwn(outings,id))return null;
    const {rounds,...card}=outings[id];
    return rounds?{...card,...rounds[(s.day-1)%rounds.length]}:card;
  }
  const limits={full:18,water:26};
  // Sleep is chosen by the player. Energy never locks the clock or an activity.
  function restPeriod(l){
    if(l.minute>=20*60+30)return 'night';
    if(!l.napped&&l.minute>=12*60&&l.minute<14*60)return 'noon';
    return 'day';
  }
  // A mealtime is a suggestion. Only genuinely low meters restrict activities.
  // Use the current appetite, so late or early meals work with older saves too.
  function mealHint(l){
    if(l.full>=60||l.full<limits.full)return '';
    const m=l.minute;
    if(m<10*60+30)return '早餐';
    if(m>=11*60+30&&m<14*60+30)return '午餐';
    if(m>=17*60+30&&m<20*60+30)return '晚餐';
    return '';
  }
  const careNames={full:'吃饭',water:'喝水'};
  const needs=l=>Object.keys(limits).filter(k=>l[k]<limits[k]);
  const mealActions=new Set(['buyHouse','discard','rescue','tieBag','dropBag','mallBuy','family','placeDecor','houseStyle','arrangeHome','stargaze','wash','harvest','collect','pluck','deposit','withdraw','sell','deliver','table','cook','prep','eat',
    'fillKettle','boil','fillFlask','pour','drink','packMeal','unpackMeal','schoolBag','eatBox']);
  function blocked(l,type,value){
    const low=needs(l);
    if(!low.length)return '';
    if(type==='houseTask'&&['sink','oven','bread','fruit'].includes(value))return '';
    if(mealActions.has(type))return '';
    if(type==='rest'&&restPeriod(l)==='night')return '';
    if((type==='buy'||type==='checkout')&&typeof value==='string'&&!value.includes('Seed'))return '';
    return (root.TownPlayer?.name||'小满')+'需要先'+low.map(k=>careNames[k]).join('、')+'，照顾好自己再继续吧。';
  }
  const zero=keys=>Object.fromEntries(Object.keys(keys).map(k=>[k,0]));
  const fresh=all=>({
    minute:450,full:38,water:70,energy:96,napped:false,clean:100,portions:zero(all),
    kettle:0,flask:0,cup:false,
    lunchBox:[],packedLunch:false,packedWater:false,
    eaten:0,glasses:0,spent:0,earned:0,fruit:2,line:'basket',dryAt:0,
    letter:'post',friend:false,order:false,played:false,helped:false,music:false,
    log:[],outings:{}
  });
  const has=(o,k)=>Object.hasOwn(o,k);
  const boxDish=(all,kind)=>typeof kind==='string'&&kind!=='lemonade'&&has(all,kind);
  const paces=Object.freeze({slow:.86,walk:1.3,fast:1.76,run:2.95,skip:1.86,wave:1.25,plane:2.62,start:1.3});
  const chores=()=>typeof module==='object'&&module.exports?require('./school/home-actions.js'):root.HomeActions;
  const goods=()=>typeof module==='object'&&module.exports?require('./school/goods.js'):root.TownGoods;
  const closet=()=>typeof module==='object'&&module.exports?require('./school/fashion/closet.js'):root.XiaomanCloset;
  function valid(data,all,day=1,real=false){
    if(!data||typeof data!=='object')return false;
    if(has(data,'outfit')){
      const o=data.outfit,choices=['a','b','c'];
      if(!o||typeof o!=='object'||Object.getPrototypeOf(o)!==Object.prototype
        ||!['look','style','action'].every(k=>has(o,k))
        ||!Object.keys(o).every(k=>['look','style','action','design'].includes(k))
        ||!choices.includes(o.look)||!choices.includes(o.style)||typeof o.action!=='string'||!has(paces,o.action)
        ||(has(o,'design')&&!closet().validDesign(o.design)))return false;
    }
    if(has(data,'homeCare')&&!chores().valid(data.homeCare))return false;
    if(has(data,'estate')&&!goods()?.valid(data.estate))return false;
    if(has(data,'closet')&&!closet().valid(data.closet))return false;
    if(Object.hasOwn(data,'notebook')){
      const notes=typeof module==='object'&&module.exports?require('./school/notebook.js'):root.XiaomanNotes;
      if(!notes.valid(data.notebook))return false;
    }
    const count=x=>Number.isSafeInteger(x)&&x>=0;
    return ['minute','eaten','glasses','spent','earned','fruit','dryAt'].every(k=>count(data[k]))
      &&(real?data.minute<1440:data.minute>=450&&data.minute<=1320)&&data.fruit<=2
      &&['full','water','energy','clean'].every(k=>count(data[k])&&data[k]<=100)
      &&[0,1,2].includes(data.kettle)&&count(data.flask)&&data.flask<=4&&typeof data.cup==='boolean'
      &&Array.isArray(data.lunchBox)&&data.lunchBox.length<=2&&data.lunchBox.every(kind=>boxDish(all,kind))
      &&['napped','packedLunch','packedWater','order','friend','played','helped','music'].every(k=>typeof data[k]==='boolean')
      &&(!data.packedLunch||data.lunchBox.length>0)&&(!data.packedWater||data.flask>0||data.cup)
      &&['post','bag','sent'].includes(data.letter)&&['basket','line','folded'].includes(data.line)
      &&data.outings&&typeof data.outings==='object'&&!Array.isArray(data.outings)
      &&Object.entries(data.outings).every(([id,n])=>{
        const card=outing({day},id);
        return card&&count(n)&&n<card.choices.length&&(card.answer===undefined||n===card.answer);
      })
      &&data.portions&&Object.keys(all).every(k=>count(data.portions[k]))
      &&Object.keys(data.portions).every(k=>has(all,k))
      &&Array.isArray(data.log)&&data.log.length<=16&&data.log.every(row=>typeof row==='string');
  }
  function record(s,line){
    const rows=s.life.log;
    rows.unshift(time(s.life.minute)+'  '+line);
    if(rows.length>16)rows.length=16;
  }
  const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const cap=n=>Math.max(0,Math.min(100,n));
  function pass(s,minutes,effort=0,dirt=0){
    const l=s.life,from=l.minute;
    if(s.time){
      // A chore consumes effort, never wall time.
      l.clean=cap(l.clean-dirt);
      if(effort){
        l.energy=cap(l.energy-Math.ceil(effort/2));
        if(effort>=2){l.water=cap(l.water-(s.time.season===1?2:1));l.full=cap(l.full-1);}
      }
      return;
    }
    l.minute=Math.min(1320,l.minute+minutes);
    const units=n=>Math.floor(l.minute/n)-Math.floor(from/n);
    // Chores and games already advance the clock. Extra effort only tires her.
    l.full=cap(l.full-units(8));
    l.water=cap(l.water-units(10));
    // Bound the extra cost of strenuous play to one point per half hour.
    l.energy=cap(l.energy-units(12)-Math.min(effort,units(30)));
    l.clean=cap(l.clean-dirt);
  }
  const costs={sow:[20,3,40],water:[10,2,10],harvest:[20,3,30],feed:[10,1,20],collect:[5,0,10],care:[15,2,20],checkout:[10],buy:[5],sell:[10],prep:[10,1],greet:[5],compost:[10,2,35],weed:[10,2,30]};
  function after(s,type,value,before,all){
    const l=s.life;
    if(has(costs,type))pass(s,...costs[type]);
    if(type==='prep'&&!s.cooking) {
      const kind=before.cooking.kind;
      l.portions[kind]+=2;
      record(s,'端上了'+all[kind].name+'，分成两小份');
    }
    const g=goods();
    g?.account(s,before,type);
    g?.household?.collect(s,record);
    if(type==='prep'&&!s.cooking||type==='eat'&&['apple','milk','bread'].includes(value))g?.household?.scrap(s,g);
    const diff=s.coins-before.coins;
    if(diff){
      const label=({buyHouse:'购买新家',work:'帮忙赚零钱',mallBuy:'逛百货',checkout:'买东西',buy:'买东西',sell:'卖收成',deliver:'小摊交货',adopt:'准备垫草'})[type]||'零钱';
      record(s,label+'  '+(diff>0?'+':'')+diff+' 元');
      if(diff>0)l.earned+=diff;else l.spent-=diff;
    }
  }
  function morning(s,help,all,memory){
    const old=s.life;
    s.life=fresh(all);
    const l=s.life;
    if(s.time)l.minute=old.minute;
    l.kettle=old.kettle;l.flask=old.flask;l.cup=old.cup;
    if(old.outfit)l.outfit=old.outfit;
    if(old.estate)l.estate={...old.estate,done:[],family:[]};
    goods()?.household?.collect(s,record);
    if(old.closet)l.closet=old.closet;
    if(old.notebook)l.notebook=old.notebook;
    l.portions=old.portions;l.lunchBox=old.lunchBox;
    l.packedLunch=old.packedLunch;l.packedWater=old.packedWater;
    if(l.lunchBox.length||Object.values(l.portions).some(Boolean))record(s,'昨晚的饭菜已由家人冷藏，吃前一起热好');
    if(!help){
      l.full=cap(old.full-18);
      l.water=cap(old.water-12);
      l.clean=old.clean;
      if(old.line==='line')l.line='line';
      if(old.letter==='bag')l.letter='bag';
    }else{
      // No needs decay while away. Family takes care of the household.
      l.full=Math.max(l.full,old.full);l.water=Math.max(l.water,old.water);
      l.letter=old.letter==='bag'?'bag':'post';
    }
    if(s.day%28===1&&s.age<10){
      s.age++;
      memory(s,'生日 · 门框上又多了一条身高线。今年我 '+s.age+' 岁啦。');
    }
  }
  function act(s,type,value,slot,{names,recipes,rains,memory,ingredientSources}){
    const l=s.life,ok=message=>({ok:true,state:s,message}),no=message=>({ok:false,message});
    const note=line=>{record(s,line);return ok(line+'。');};
    switch(type){
      case 'buyHouse':case 'discard':case 'rescue':case 'tieBag':case 'dropBag':
      case 'work':case 'mallBuy':case 'placeDecor':case 'houseStyle':case 'arrangeHome':case 'family':case 'stargaze':
        return goods().act(s,type,value,slot,{pass,record});
      case 'houseTask':return chores().act(s,value,{pass,record,time,ok,no,side:slot});
      case 'clock':pass(s,5);return ok('');
      case 'fillKettle':
        if(l.kettle!==0)return no('烧水壶里已经有水了。');
        l.kettle=1;
        return note('接好了水，请大人帮忙烧开');
      case 'boil':
        if(l.kettle!==1)return no(l.kettle===2?'水已经烧好晾温了。':'先往烧水壶里接水吧。');
        pass(s,15);l.kettle=2;
        return note('大人帮忙烧开了水，晾温后可以装进随身壶了');
      case 'fillFlask':
        if(l.packedWater)return no('先从书包里取出随身壶吧。');
        if(l.flask)return no('随身壶里还有水，喝完再装吧。');
        if(l.kettle!==2)return no('先把水烧开，再晾到温温的。');
        l.kettle=0;l.flask=4;
        return note('随身壶装满了，够倒四杯水');
      case 'pour':
        if(l.cup)return no('杯子里还有水，喝完再倒吧。');
        if(!l.flask)return no(l.kettle===2?'水晾温了，先装满随身壶吧。':'随身壶空了，去厨房烧水吧。');
        l.flask--;l.cup=true;
        return note('从随身壶倒了一杯水，壶里还剩 '+l.flask+' 杯');
      case 'drink':
        if(!l.cup)return no(l.flask?'先从随身壶倒一杯水吧。':'随身壶空了，去厨房装水吧。');
        if(l.water>=100)return no('水已经喝够了。');
        pass(s,5);l.cup=false;l.water=cap(Math.max(80,l.water+48));l.glasses++;
        if(!l.flask)l.packedWater=false;
        return note('喝了一杯凉白开，喉咙舒服了');
      case 'packMeal':
      case 'unpackMeal':{
        if(l.packedLunch)return no('先从书包里取出饭盒吧。');
        if(!boxDish(recipes,value))return no('饭盒里只能放做好的饭菜。');
        if(type==='packMeal'){
          if(l.lunchBox.length>=2)return no('饭盒装满了，最多放两份。');
          if(!l.portions[value])return no('桌上还没有这道菜，先去灶台做一份吧。');
          l.portions[value]--;l.lunchBox.push(value);
          return note('把一份'+recipes[value].name+'装进了饭盒');
        }
        const index=l.lunchBox.indexOf(value);
        if(index===-1)return no('饭盒里没有这道菜。');
        if(l.portions[value]===Number.MAX_SAFE_INTEGER)return no('餐桌上放不下了。');
        l.lunchBox.splice(index,1);l.portions[value]++;
        return note('把一份'+recipes[value].name+'放回了餐桌');
      }
      case 'schoolBag':{
        if(!['both','lunch','water','none'].includes(value))return no('选好要带去学校的东西吧。');
        const lunch=value==='both'||value==='lunch',water=value==='both'||value==='water';
        if(lunch&&!l.lunchBox.length)return no('先把做好的饭菜装进饭盒吧。');
        // The last poured cup belongs to an already packed flask until it is drunk.
        if(water&&!l.flask&&!(l.packedWater&&l.cup))return no('随身壶空了，先去厨房装水吧。');
        if(lunch===l.packedLunch&&water===l.packedWater)return ok('书包已经整理好啦。');
        l.packedLunch=lunch;l.packedWater=water;
        return note(({both:'饭盒和随身壶都装进了书包',lunch:'书包里带上了饭盒',water:'书包里带上了随身壶',none:'饭盒和随身壶都放回了家里'})[value]);
      }
      case 'eatBox':
      case 'eat':{
        if(typeof value!=='string')return no('先选一道菜吧。');
        const dish=has(recipes,value),boxed=type==='eatBox';
        // A fruit picked from a particular shelf must not use up another shelf's stock.
        const direct=!boxed&&has(snacks,value)&&['fridge','pantry','bag'].includes(slot);
        const n=direct?1:slot??1;
        if(!dish&&!has(snacks,value)&&value!=='lunch'||![1,2].includes(n)||(!dish&&n!==1))return no('这份要先请大人做熟。');
        const source=direct?(slot==='bag'?s.bag:s.stores[slot]):ingredientSources(s,value).find(src=>src[value]>0);
        const drink=value==='lemonade'||value==='milk';
        if(boxed){
          if(n!==1||!l.lunchBox.includes(value))return no('从饭盒里选一份饭菜吧。');
        }else{
          if(value==='lunch'&&!s.journal.lunch)return no('先把班级菜圃的番茄送到食堂吧。');
          if(dish?l.portions[value]<n:value!=='lunch'&&!source?.[value])return no('这一份还没准备好。');
        }
        if(!drink&&l.full>=95)return no('肚子已经舒服了，留着等饿了再吃。');
        if(drink&&l.water>=98&&l.full>=95)return no('可以把这杯留到等会儿。');
        if(l.clean<=60)return no('手上有泥，先搓泡泡洗手吧。');
        if(boxed){
          l.lunchBox.splice(l.lunchBox.indexOf(value),1);
          if(!l.lunchBox.length)l.packedLunch=false;
        }else if(dish)l.portions[value]-=n;
        else if(value!=='lunch')source[value]--;
        const title=dish?recipes[value].name:value==='lunch'?'班级番茄炒蛋饭':names[value];
        // Soup can top up water, but cannot replace a needed drink.
        const low=needs(l);
        pass(s,10*n);
        // A single serving covers the long lunch-to-dinner gap even from empty.
        // Leave room to taste a second dish or finish both slots in the lunchbox.
        const meal=!drink&&(dish||value==='lunch'||value==='bread');
        const gain=dish?(drink?3:29):value==='lunch'?36:snacks[value];
        l.full=meal?cap(Math.max(85,l.full+gain)+(n-1)*gain):cap(l.full+gain*n);
        if(!low.includes('water'))l.water=cap(l.water+(drink?36:['soup','stew','apple'].includes(value)?10:0)*n);
        l.energy=cap(l.energy+(drink?3:8)*n);
        if(value==='lunch')s.journal.lunch=0;
        l.eaten+=n;
        memory(s,'餐桌手记 · 我会听肚子的声音，想先尝一小份也可以。');
        return note((boxed?'吃了饭盒里的':drink?'喝了':'吃了')+(n===2?'两小份':'一小份')+title);
      }
      case 'wash':pass(s,5);l.clean=100;return note('抹上肥皂，搓搓手心、手背和指缝，冲干净啦');
      case 'winter':{
        if(!s.time?.snow)return no('积雪融化啦，等下一场雪吧。');
        if(value==='sweep'){
          if(s.time.swept)return no('小路已经干净啦。');
          s.time.swept=1;pass(s,3,2);
          return note('扫出一条小路，家人走起来更方便了。');
        }
        if(value!=='snow'||s.time.snowman===3)return no('小雪人陪你看雪。');
        const n=s.time.snowman=(s.time.snowman||0)+1;
        pass(s,2,1);
        return note(['','滚了个大雪球！再点它加个小脑袋。','小脑袋放好啦，再点它戴帽子。','戴上帽子，小雪人完成啦！'][n]);
      }
      case 'pause':{
        if(s.time){
          if(s.time.rest)return no('慢慢休息，等一会儿精神就恢复了。');
          if(restPeriod(l)==='noon')l.napped=true;
          s.time.rest=s.time.now+60000;
          return note('歇一小会儿，一分钟后恢复精神。随时可以起身');
        }
        const period=restPeriod(l);
        if(period==='night')return no('天晚啦，回卧室睡到明早吧。');
        pass(s,30);l.energy=cap(l.energy+35);
        if(period==='noon'){
          l.napped=true;
          return note('午休了半小时，下午又有精神啦');
        }
        return note('闭眼休息了半小时，精神好多了');
      }
      case 'outing':{
        const card=outing(s,value);
        if(!card||!Number.isInteger(slot)||!card.choices[slot])return no('挑一个喜欢的选项吧。');
        if(has(l.outings,value))return no('今天已经做过啦，明天再来吧。');
        if(card.answer!==undefined&&slot!==card.answer)return no(card.hint);
        const story=card.story||card.stories[slot];
        l.outings[value]=slot;
        pass(s,card.minutes,1,value==='drawing'?10:0);
        memory(s,card.name+' · '+story);
        record(s,card.name+' · '+card.choices[slot]);
        return ok(story);
      }
      case 'activity':{
        if(value==='rope'){
          if(!l.notebook?.items.includes('rope'))return no('先把跳绳装进书包吧。');
          pass(s,5,2,3);return note('在操场跳了五下绳');
        }
        if(value==='bath'){pass(s,15);l.clean=100;return note('洗了澡，手和脸都干干净净');}
        if(value==='ball'||value==='hopscotch'){
          pass(s,value==='ball'?10:5,value==='ball'?4:2,3);
          if(l.friend&&!l.played){l.played=true;memory(s,'朋友手记 · 和朵朵约好去院子，我记得来赴约。');return note('和朵朵一起完成了运动约定');}
          return ok(value==='ball'?'球踢出去啦，跑一跑也会口渴。':'点下一格，再跳一下。');
        }
        if(value==='study'||value==='toys'||value==='piano'){
          pass(s,20);if(value==='piano')l.music=true;
          return note(({study:'读了一会儿绘本',toys:'小火车开过了小镇',piano:'练了一首短短的曲子'})[value]);
        }
        return no('试试别的活动吧。');
      }
      case 'pluck':
        if(!l.fruit)return no('今天成熟的都摘完了，明天再来看看。');
        l.fruit--;s.bag.apple++;pass(s,5,1,10);return note('摘下一颗苹果，放进篮子');
      case 'indoor':
        if(!s.time||l.line==='folded'||l.indoor)return no('衣服已经收进来啦。');
        l.indoor=true;l.line='line';return note('放上室内晾衣架，衣服慢慢就干啦');
      case 'hang':
        if(s.time){
          if(l.line!=='basket'||['rain','snow'].includes(s.time.kind))return no('外面湿，试试室内晾衣架。');
          l.line='line';return note('衣服晾好了。天晴时一小时能干，遇到雨雪要收进屋');
        }
        if(l.minute>1245)return no('天快黑了，明天再晾吧。');
        if(l.line!=='basket'||rains(s))return no('下雨天把衣服留在屋里吧。');
        pass(s,15,2);l.line='line';l.dryAt=Math.min(l.minute+60,1320);
        return note('把衣服晾在太阳下，'+time(l.dryAt)+' 再摸摸看');
      case 'fold':
        if(l.line!=='line'||(s.time?s.time.dry>s.time.now:l.minute<l.dryAt))return no('衣服摸上去还潮潮的。');
        l.line='folded';pass(s,10);memory(s,'家务手记 · 晾干的衣服叠整齐，再放回柜子。');return note('把晒干的衣服叠好收进衣柜');
      case 'letter':
        if(l.letter!=='post')return no('今天的信已经取过了。');
        l.letter='bag';pass(s,5);return note('邮递员交给我一封给林奶奶的信');
      case 'give':
        if(l.letter!=='bag')return no('先去邮递员那里取信吧。');
        l.letter='sent';pass(s,5);memory(s,'邻里手记 · 我看了信封上的名字，亲手把信交给林奶奶。');
        return note('林奶奶收到了信，给我讲了她小时候的故事');
      case 'invite':
        if(l.friend)return no('已经和朵朵约好了。');
        pass(s,5);l.friend=true;return note('和朵朵约好今天回院子跳格子或踢球');
      case 'petcare':
        if(l.helped)return no('小狗的水碗已经满了。');
        l.helped=true;pass(s,5,0,15);return note('添好一碗清水，小狗摇了摇尾巴');
      case 'deliver':{
        const [who,,needs,pay]=order(s);
        if(l.order||slot!==s.day||value!==Object.entries(needs).map(([k,n])=>k+'='+n).join(','))return no('再对一对今天的清单吧。');
        if(Object.entries(needs).some(([k,n])=>s.bag[k]<n))return no('随身篮里还缺一点，先去准备吧。');
        for(const [k,n] of Object.entries(needs)){s.bag[k]-=n;s.sold+=n;}
        l.order=true;s.coins+=pay;pass(s,15);memory(s,'摆摊手记 · 我按清单装好货，和客人一起点清了零钱。');
        return ok(who+'接过篮子，付了 '+pay+' 元。');
      }
      default:return no('我还没学会这件事。');
    }
  }
  function collectWaste(s){goods()?.household?.collect(s,record)}
  const api={collectWaste,paces,pass,record,names,prices,sale,stalls,origins,recipes,snacks,simpleMeals,stores,order,time,fresh,valid,act,after,morning,needs,mealHint,restPeriod,careNames,blocked,outing};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TownLife=api;
})(globalThis);
