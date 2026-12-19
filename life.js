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
  const recipes={
    soup:{name:'田园菜粥',age:6,needs:{rice:1,carrot:1},steps:['把米放进碗里淘洗','把洗好的胡萝卜交给大人切丁煮粥','盛一碗热乎乎的菜粥']},
    stew:{name:'萝卜鲜鱼汤',age:6,needs:{radish:1,fish:1},steps:['洗净萝卜，请大人切块','请大人处理鲜鱼、煮汤、挑刺','把鱼汤盛进小碗']},
    gardenRice:{name:'茄子盖饭',age:6,needs:{eggplant:1,rice:1},steps:['把茄子洗干净，交给大人切块','和大人一起煮饭、烧茄子','把香喷喷的茄子盖在米饭上']},
    lemonade:{name:'柠檬水',age:6,needs:{lemon:1},steps:['洗一洗柠檬','请大人切开，把果汁挤进杯里','加上凉白开，搅一搅']}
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
  const zero=keys=>Object.fromEntries(Object.keys(keys).map(k=>[k,0]));
  const fresh=all=>({
    minute:450,full:38,water:70,energy:96,clean:100,portions:zero(all),
    eaten:0,glasses:0,spent:0,earned:0,fruit:2,line:'basket',dryAt:0,
    letter:'post',friend:false,order:false,played:false,helped:false,music:false,
    log:[]
  });
  const has=(o,k)=>Object.hasOwn(o,k);
  function valid(data,all){
    if(!data||typeof data!=='object')return false;
    const count=x=>Number.isSafeInteger(x)&&x>=0;
    return ['minute','eaten','glasses','spent','earned','fruit','dryAt'].every(k=>count(data[k]))
      &&data.minute>=450&&data.minute<=1320&&data.fruit<=2
      &&['full','water','energy','clean'].every(k=>count(data[k])&&data[k]<=100)
      &&['order','friend','played','helped','music'].every(k=>typeof data[k]==='boolean')
      &&['post','bag','sent'].includes(data.letter)&&['basket','line','folded'].includes(data.line)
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
    l.minute=Math.min(1320,l.minute+minutes);
    const units=n=>Math.floor(l.minute/n)-Math.floor(from/n);
    l.full=cap(l.full-units(6)-effort);
    l.water=cap(l.water-units(8)-effort);
    l.energy=cap(l.energy-units(12)-effort);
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
    const diff=s.coins-before.coins;
    if(diff){
      const label=({checkout:'买东西',buy:'买东西',sell:'卖收成',deliver:'小摊交货',adopt:'准备垫草'})[type]||'零钱';
      record(s,label+'  '+(diff>0?'+':'')+diff+' 元');
      if(diff>0)l.earned+=diff;else l.spent-=diff;
    }
  }
  function morning(s,help,all,memory){
    const old=s.life;
    s.life=fresh(all);
    const l=s.life;
    if(!help){
      l.full=cap(old.full-18);
      l.water=cap(old.water-12);
      l.clean=old.clean;
      if(old.line==='line')l.line='line';
      if(old.letter==='bag')l.letter='bag';
      l.portions=old.portions;
      if(Object.values(l.portions).some(Boolean))record(s,'昨晚的饭菜已由家人冷藏，吃前一起热好');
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
  function act(s,type,value,slot,{names,recipes,rains,memory,available,ingredientSources}){
    const l=s.life,ok=message=>({ok:true,state:s,message}),no=message=>({ok:false,message});
    const note=line=>{record(s,line);return ok(line+'。');};
    switch(type){
      case 'clock':pass(s,5);return ok('');
      case 'drink':
        if(l.water>=100)return no('水已经喝够了。');
        pass(s,5);l.water=cap(l.water+48);l.glasses++;
        return note('喝了一杯凉白开，喉咙舒服了');
      case 'eat':{
        const dish=has(recipes,value),n=slot??1;
        const snack={apple:15,bread:25,milk:14,porridge:24};
        if(!dish&&!has(snack,value)||![1,2].includes(n)||(!dish&&n!==1))return no('这份要先请大人做熟。');
        const drink=value==='lemonade'||value==='milk';
        if(dish?l.portions[value]<n:value!=='porridge'&&!available(s,value))return no('这一份还没准备好。');
        if(!drink&&l.full>=95)return no('肚子已经舒服了，留着等饿了再吃。');
        if(drink&&l.water>=98&&l.full>=95)return no('可以把这杯留到等会儿。');
        if(l.clean<=60)return no('手上有泥，先搓泡泡洗手吧。');
        if(dish)l.portions[value]-=n;
        else if(value!=='porridge')ingredientSources(s,value).find(src=>src[value]>0)[value]--;
        const title=dish?recipes[value].name:value==='porridge'?'家里的白粥':names[value];
        pass(s,10*n);
        l.full=cap(l.full+(dish?(drink?3:29):snack[value])*n);
        l.water=cap(l.water+(drink?36:['soup','stew','porridge','apple'].includes(value)?10:0)*n);
        l.energy=cap(l.energy+(drink?3:8)*n);l.eaten+=n;
        memory(s,'餐桌手记 · 我会听肚子的声音，想先尝一小份也可以。');
        return note((drink?'喝了':'吃了')+(n===2?'两小份':'一小份')+title);
      }
      case 'wash':pass(s,5);l.clean=100;return note('抹上肥皂，搓搓手心、手背和指缝，冲干净啦');
      case 'pause':pass(s,30);l.energy=cap(l.energy+35);return note('闭眼休息了半小时，精神好多了');
      case 'activity':{
        if(value==='bath'){pass(s,15);l.clean=100;return note('洗了澡，手和脸都干干净净');}
        if(value==='ball'||value==='hopscotch'){
          pass(s,value==='ball'?10:5,value==='ball'?4:2,3);
          if(l.friend&&!l.played){l.played=true;memory(s,'朋友手记 · 和朵朵约好去院子，我记得来赴约。');return note('和朵朵一起完成了运动约定');}
          return ok(value==='ball'?'球踢出去啦，跑一跑也会口渴。':'点下一格，再跳一下。');
        }
        if(value==='study'||value==='toys'||value==='piano'){
          pass(s,20);if(value==='piano')l.music=true;
          return note(({study:'读了二十分钟绘本',toys:'小火车开过了小镇',piano:'练了一首短短的曲子'})[value]);
        }
        return no('试试别的活动吧。');
      }
      case 'pluck':
        if(!l.fruit)return no('今天成熟的都摘完了，明天再来看看。');
        l.fruit--;s.bag.apple++;pass(s,5,1,10);return note('摘下一颗苹果，放进篮子');
      case 'hang':
        if(l.minute>1245)return no('天快黑了，明天再晾吧。');
        if(l.line!=='basket'||rains(s))return no('下雨天把衣服留在屋里吧。');
        pass(s,15,2);l.line='line';l.dryAt=Math.min(l.minute+60,1320);
        return note('把衣服晾在太阳下，'+time(l.dryAt)+' 再摸摸看');
      case 'fold':
        if(l.line!=='line'||l.minute<l.dryAt)return no('衣服摸上去还潮潮的。');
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
      default:return no('小满还没学会这件事。');
    }
  }
  const api={names,prices,sale,stalls,origins,recipes,stores,order,time,fresh,valid,act,after,morning};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TownLife=api;
})(globalThis);
