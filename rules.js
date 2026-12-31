(function (root) {
  'use strict';
  const DAY = 24 * 60 * 60 * 1000;
  const rt=typeof module==='object'&&module.exports?require('./school/realtime.js'):root.TownTime;
  const growthNames = {
    tomato:['种子睡在土里','冒出两片嫩叶','开出小黄花','结出青番茄','番茄红了'],
    radish:['种子睡在土里','叶子舒展开','萝卜露出红肩膀'],
    carrot:['种子睡在土里','钻出小绿芽','长出羽毛一样的叶子','橙色的根长粗了'],
    eggplant:['种子睡在土里','小芽探出头','长出宽宽的叶子','开出紫色小花','挂上小茄子','紫茄子长大了']
  };
  const capacity = Object.fromEntries(Object.entries(growthNames).map(([kind,stages])=>[kind,stages.length-1]));
  const plotCount = 14;
  const seedItems = Object.keys(capacity).map(kind=>kind+'Seed');
  const canHold = (bag,item)=>item==='can'||(seedItems.includes(item)&&bag[item]>0);
  const harvestCount = plot=>plot.composted?4:3;
  const prices = {tomatoSeed:2, radishSeed:1, carrotSeed:1, eggplantSeed:2, tomato:3, radish:2, carrot:2, eggplant:3, lemon:2, egg:2, wing:4, chicken:6};
  const sale = {tomato:3, radish:2, carrot:1, eggplant:2, lemon:1, egg:2, wool:4};
  const names = {tomatoSeed:'番茄种子',radishSeed:'萝卜种子',carrotSeed:'胡萝卜种子',eggplantSeed:'茄子种子',tomato:'番茄',radish:'萝卜',carrot:'胡萝卜',eggplant:'茄子',lemon:'柠檬',egg:'鲜蛋',wing:'鸡翅',chicken:'鸡肉',wool:'羊毛'};
  const recipes = {
    tomatoEgg:{name:'番茄炒鸡蛋', age:6, needs:{tomato:1,egg:1}, steps:['洗净番茄，请大人切块','把蛋打进碗里，搅一搅','请大人炒好，一起端上桌']},
    colaWing:{name:'可乐鸡翅', age:6, needs:{wing:1}, steps:['把调味料递给大人','请大人加可乐焖鸡翅','摆好盘，招呼家人来尝']},
    saltChicken:{name:'盐焗鸡', age:6, needs:{chicken:1}, steps:['和家人备好盐焗香料','请大人包好鸡肉，焗熟','把菜端上桌：来吃饭啦！']}
  };
  const life=typeof module!=='undefined' && module.exports?require('./life.js'):root.TownLife;
  const journeys=typeof module!=='undefined' && module.exports?require('./journeys.js'):root.TownJourneys;
  Object.assign(names,life.names);
  Object.assign(prices,life.prices);
  Object.assign(sale,life.sale);
  Object.assign(recipes,life.recipes);
  const phase=s=>!s.meals.tomatoEgg?'tomatoEgg':!s.meals.colaWing?'colaWing':'saltChicken';
  const farmNames = {goose:'小鹅',pig:'小猪',dog:'小狗',sheep:'小羊'};
  const extraProduce={carrot:0,eggplant:0,lemon:0};
  const emptyStores = ()=>({
    fridge:{tomato:0,radish:0,...extraProduce,...life.stores.fridge,egg:0,wing:0,chicken:0},
    pantry:{tomato:0,radish:0,...extraProduce,...life.stores.pantry}
  });
  const fresh = (now = Date.now()) => ({
    version:1,tick:now,day:1,age:6,coins:8,plots:Array(plotCount).fill(null),
    bag:Object.fromEntries(Object.keys(names).map(key=>[key,0])),held:null,
    stores:emptyStores(),
    cats:{ginger:false,tux:false},animals:{hen:true,duck:false,chickAge:null},
    farm:{},fed:false,eggs:0,sold:0,table:false,finished:false,
    journal:journeys.fresh(),life:life.fresh(recipes),meals:Object.fromEntries(Object.keys(recipes).map(k=>[k,0])),cooking:null,
    memories:['六岁 · 家里给了我一只空篮子。今年，我想种出第一颗番茄。']
  });
  // Only first visits get a family demonstration plot. Existing gardens are never replanted.
  function firstMorning(now=Date.now()){
    const s=fresh(now);
    for(const [i,kind,growth,watered] of [[6,'radish',1,false],[8,'tomato',4,false],[10,'eggplant',4,true],[12,'carrot',2,true]]){
      s.plots[i]={kind,growth,watered};
    }
    s.eggs=1;
    s.memories.push('第一天 · 家人留了四块示范田。溪边 9 号的番茄红了，鸡窝里还有一枚蛋。');
    return s;
  }
  const clone = value=>JSON.parse(JSON.stringify(value));
  const has = (object,key)=>Object.hasOwn(object,key);
  const rains = state=>state.time?state.time.kind==='rain':state.day%4===3;
  function ingredientSources(state,item) {
    return [state.stores.pantry,state.stores.fridge,state.bag].filter(source=>has(source,item));
  }
  function available(state,item) {
    return ingredientSources(state,item).reduce((total,source)=>total+source[item],0);
  }
  const mealReady=s=>s.life.lunchBox.length>0||Object.keys(life.snacks).some(item=>available(s,item)>0)
    ||Object.entries(s.life.portions).some(([kind,n])=>kind!=='lemonade'&&n>0);
  function canCook(s,kind){
    const recipe=recipes[kind];
    return !s.cooking&&s.age>=recipe.age&&(kind!=='saltChicken'||s.table)
      &&(kind!=='lemonade'||s.life.flask>0&&!s.life.packedWater)
      &&Object.entries(recipe.needs).every(([item,n])=>available(s,item)>=n);
  }
  function memory(state,text) {
    if (!state.memories.includes(text)) state.memories.push(text);
  }
  function night(state,help) {
    for (const plot of state.plots) {
      if (!plot) continue;
      if (help || plot.watered || rains(state)) plot.growth=Math.min(capacity[plot.kind], plot.growth+1);
      plot.watered=false;
    }
    if (help || state.fed) {
      state.eggs=Math.min(12,state.eggs+1+Number(state.animals.duck)+Number(state.animals.chickAge!==null && state.animals.chickAge>=3));
      if (state.animals.chickAge!==null) state.animals.chickAge=Math.min(3,state.animals.chickAge+1);
    }
    state.fed=false;
    for (const pet of Object.values(state.farm)) {
      if (help || pet.cared) pet.growth=Math.min(6,pet.growth+1);
      pet.cared=false;
    }
    state.day++;
    life.morning(state,help,recipes,memory);
    journeys.morning(state);
  }
  function live(input,now=Date.now(),config=rt.config){
    return rt.advance(clone(input),now,config,{life,journeys,capacity,recipes,memory});
  }
  function catchUp(input,now=Date.now()) {
    if(input.time)return live(input,now);
    const elapsed=Math.floor((now-input.tick)/DAY);
    if (elapsed<1) return input;
    const state=clone(input);
    const nights=Math.min(30,elapsed);
    for (let day=0;day<nights;day++) night(state,true);
    state.tick=now-((now-input.tick)%DAY);
    memory(state,'家人手记 · 不在家的日子，我们替你浇了水、照看了禽舍。');
    return state;
  }
  function act(input,type,value,slot,now=Date.now()) {
    const no=message=>({state:input,ok:false,message});
    if(input.time){
      input=live(input,now);
      if(type==='rest')return no('小镇和家里的钟一起走，时间到了自然会天亮。');
      if(input.time.asleep)return no((root.TownPlayer?.name||'小满')+'睡着了。明早再来吧。');
      if(type==='prep'&&input.time.kitchen>input.time.now)return no('大人在看火，还要 '+rt.duration(input.time.kitchen-input.time.now)+'。');
    }
    const reason=input.time&&type==='pause'?'':life.blocked(input.life,type,value);
    if(reason)return {...no(reason),needsCare:true};
    const state=clone(input);
    let message='';
    const plot=Number.isInteger(slot)?state.plots[slot]:null;
    switch(type) {
      case 'checkout': {
        if (typeof value!=='string' || !value) return no('先挑一件喜欢的东西放进篮子吧。');
        const items=new Map();
        let total=0;
        for (const line of value.split(',')) {
          const match=/^([a-zA-Z]+)=([1-9][0-9]*)$/.exec(line);
          if (!match || !has(prices,match[1]) || items.has(match[1])) return no('请重新看看篮子里的东西。');
          const item=match[1], count=Number(match[2]);
          if (!Number.isSafeInteger(state.bag[item]+count)) return no('篮子里已经装满了。');
          items.set(item,count);
          total+=prices[item]*count;
        }
        if (!Number.isSafeInteger(total) || total>state.coins) return no('钱还差一点，把一件放回摊位就好。');
        for (const [item,count] of items) state.bag[item]+=count;
        state.coins-=total;
        message='付了 '+total+' 元，挑好的东西都进了随身篮。'; break;
      }
      case 'buy':
        if (!has(prices,value)) return no('这里没有这种东西。');
        if (state.coins<prices[value]) return no('零钱暂时不够。可以卖菜，也能免费喂鸡，隔天捡蛋来卖。');
        state.bag[value]++; state.coins-=prices[value];
        message='把'+names[value]+'放进了篮子。'; break;
      case 'sell':
        if (!has(sale,value)||!state.bag[value]) return no('篮子里还没有可以卖的这件东西。');
        state.bag[value]--; state.coins+=sale[value]; state.sold++;
        if (state.sold===1) memory(state,'集市手记 · 我第一次把篮子里的东西卖给了邻居。');
        message='邻居接过'+names[value]+'，递给你 '+sale[value]+' 元。'; break;
      case 'deposit':
      case 'withdraw': {
        if (!has(state.stores,slot) || !has(state.stores[slot],value)) return no('这里不能存放这种东西。');
        const store=state.stores[slot];
        const depositing=type==='deposit';
        const source=depositing?state.bag:store;
        const destination=depositing?store:state.bag;
        if (!source[value]) return no('这里没有'+names[value]+'。');
        if (destination[value]===Number.MAX_SAFE_INTEGER) return no('已经装满了。');
        source[value]--;
        destination[value]++;
        message=(depositing?'存好了':'取回了')+names[value]+'。'; break;
      }
      case 'equip':
        if (value==='none') {
          state.held=null; message='双手空出来啦。';
        } else {
          if (!canHold(state.bag,value)) return no('可以拿起水壶，或篮子里的一包种子。');
          state.held=value; message='拿起了'+(value==='can'?'水壶':names[value])+'。';
        }
        break;
      case 'sow':
        if (!Number.isInteger(slot)||slot<0||slot>=state.plots.length||plot||typeof value!=='string'||!has(capacity,value)||!state.bag[value+'Seed']) return no('要有一格空地和一包种子才能播种。');
        if (state.held!==value+'Seed') return no('先拿起对应的种子吧。');
        state.plots[slot]={kind:value,growth:0,watered:false}; state.bag[value+'Seed']--;
        state.held=null;
        message='种好了'+names[value]+'！'+(rains(state)?'雨水会帮忙浇地。':'去拿水壶，给种子浇水吧。'); break;
      case 'compost':
        if (!plot || plot.growth>=capacity[plot.kind]) return no('播种以后、成熟以前可以撒堆肥。');
        if (plot.composted) return no('这块地已经撒过堆肥啦。');
        plot.composted=true;
        message='撒上落叶做的堆肥，这一茬能多收 1 份'+names[plot.kind]+'！'; break;
      case 'water':
        if (state.held!=='can') return no('先拿起水壶吧。');
        if (!plot || plot.watered || rains(state) || plot.growth>=capacity[plot.kind]) return no('这里现在不用浇水。');
        plot.watered=true; message='泥土变深了。让种子好好睡一晚吧。'; break;
      case 'harvest': {
        if (!plot||plot.growth<capacity[plot.kind]) return no('它还需要一点时间。');
        const count=harvestCount(plot);
        if (!Number.isSafeInteger(state.bag[plot.kind]+count)) return no('篮子满了，先放一些菜到厨房吧。');
        state.bag[plot.kind]+=count; state.plots[slot]=null;
        memory(state,'菜园手记 · 我收下了亲手种的'+names[plot.kind]+'。');
        message='收好 '+count+' 份'+names[plot.kind]+'！'+(plot.composted?'堆肥帮你多收了 1 份。':'可以留着，也可以拿去卖。'); break;
      }
      case 'feed':
        if (state.fed) return no('水和谷子都添好了。');
        state.fed=true; message='添了清水和谷子。明早再来看看窝里吧。'; break;
      case 'collect':
        if (!state.eggs) return no('窝里还没有蛋，添些谷子，明天再来。');
        message='垫草里有 '+state.eggs+' 枚蛋，都放进篮子啦。';
        state.bag.egg+=state.eggs; state.eggs=0; break;
      case 'adopt':
        if (!['duck','chick'].includes(value)) return no('没有这只动物。');
        if (value==='duck'?state.animals.duck:state.animals.chickAge!==null) return no('它已经住进来了。');
        if (state.coins<3) return no('接回家需要 3 元准备垫草。');
        state.coins-=3;
        if (value==='duck') state.animals.duck=true; else state.animals.chickAge=0;
        message=value==='duck'?'鸭妈妈摇摇摆摆地住了进来。':'小母鸡还是毛茸茸的雏鸡，需要三晚照料。'; break;
      case 'foster':
        if (!has(farmNames,value)||state.farm[value]) return no('它已经有照料伙伴啦。');
        state.farm[value]={growth:0,cared:false}; message='邻家农场邀请你一起照看'+farmNames[value]+'。'; break;
      case 'care':
        if (!has(farmNames,value)||!state.farm[value]||state.farm[value].cared) return no('它今天已经被照料过啦。');
        state.farm[value].cared=true; message=farmNames[value]+'安顿好了。明天还能再来。'; break;
      case 'shear':
        if (!state.farm.sheep || state.farm.sheep.growth<6) return no('羊毛还没有长好。');
        state.bag.wool++; state.farm.sheep.growth=0;
        message='剪毛师傅帮小羊理了毛，你收下了一小束羊毛。'; break;
      case 'greet':
        if (!has(state.cats,value)) return no('它没有在这儿。');
        state.cats[value]=true; message=value==='ginger'?'橘子用额头蹭了蹭你的手。':'墨点眯起眼睛，慢慢向你眨了眨眼。'; break;
      case 'rest':
        night(state,false); state.tick=now;
        message=rains(state)?'下雨了，菜地今天不用浇水。':'天亮了，推开窗看看院子吧。'; break;
      case 'table':
        if (state.table) return no('餐桌已经有人照看啦。');
        state.table=true; message='三副碗筷摆好了。今天由我邀请家人吃饭。'; break;
      case 'cook': {
        const recipe=typeof value==='string'&&has(recipes,value)?recipes[value]:null;
        if (!recipe||state.age<recipe.age||state.cooking) return no('先完成手头这道菜吧。');
        if (value==='saltChicken' && !state.table) return no('先在家里摆好碗筷吧。');
        const ingredients=Object.entries(recipe.needs);
        if (ingredients.some(([item,count])=>available(state,item)<count)) return no('食材还没备齐。');
        if (value==='lemonade') {
          if (state.life.packedWater) return no('先从书包里取出随身壶，再来做柠檬水吧。');
          if (!state.life.flask) return no('做柠檬水需要一杯凉白开，先去厨房装满随身壶吧。');
          state.life.flask--;
        }
        for (const [item,count] of ingredients) {
          let remaining=count;
          for (const source of ingredientSources(state,item)) {
            const take=Math.min(remaining,source[item]);
            source[item]-=take;
            remaining-=take;
            if (!remaining) break;
          }
        }
        state.cooking={kind:value,step:0}; message='围好围裙，一起来做'+recipe.name+'。'; break;
      }
      case 'prep': {
        if (!state.cooking) return no('先选一道菜吧。');
        const cooking=state.cooking, recipe=recipes[cooking.kind];
        cooking.step++;
        message='这一步做好了。';
        if (cooking.step>=recipe.steps.length) {
          state.meals[cooking.kind]++; state.cooking=null;
          message=recipe.name+'上桌了，吃多少由自己决定。';
          memory(state,'厨房手记 · 我和家人一起做了'+recipe.name+'。');
          if (!state.finished && state.meals.tomatoEgg && state.meals.colaWing && state.meals.saltChicken) {
            state.finished=true; memory(state,'团圆饭 · 我把小凳子推给妹妹，站在门口喊，来吃饭啦！');
          }
        }
        break;
      }
      case 'story':{
        const result=journeys.act(state,value,slot,{pass:life.pass,record:life.record,memory});
        if(!result.ok)return no(result.message);
        message=result.message;break;
      }
      default:{
        const reply=life.act(state,type,value,slot,{names,recipes,rains,memory,ingredientSources});
        if(!reply.ok)return no(reply.message);
        message=reply.message;
      }
    }
    life.after(state,type,value,input,recipes);
    if(state.time){
      rt.after(state,type,value,input,capacity);
      if(type==='adopt'&&value==='chick')message='雏鸡住进来啦，每过一天长大一点。';
      if(type==='water')message='泥土湿润了。过一天就能看到新的变化。';
      if(type==='feed')message='水和谷子添好了。过一天再来捡新蛋。';
      if(type==='prep'&&state.time.kitchen)message='家人帮忙看火。还要 '+rt.duration(state.time.kitchen-state.time.now)+'，可以先去做别的事。';
    }
    return {state,ok:true,message};
  }
  const number = value=>Number.isSafeInteger(value)&&value>=0;
  const bool = value=>typeof value==='boolean';
  function sameKeys(value,expected) {
    return value!==null && typeof value==='object' && !Array.isArray(value)
      && Object.keys(value).length===Object.keys(expected).length
      && Object.keys(expected).every(key=>has(value,key));
  }
  function parseState(raw,portable=false) {
    try {
      let state=JSON.parse(raw);
      if(portable&&has(state,'format')){
        if(state.format!=='xiaoman-town'||state.version!==1)return null;
        state=state.state;
        if(!has(state,'journal'))state.journal=journeys.fresh();
        if(!sameKeys(state,has(state,'time')?{...fresh(),time:null}:fresh()))return null;
      }
      if(!has(state,'journal'))state.journal=journeys.fresh();
      if(!journeys.valid(state.journal,state.day))return null;
      for (const item of ['carrotSeed','eggplantSeed']) if (!has(state.bag,item)) state.bag[item]=0;
      // Add zero counts for produce introduced after the original version-one saves.
      for(const inventory of [state.bag,state.stores?.pantry,state.stores?.fridge]) {
        if(inventory && typeof inventory==='object' && !Array.isArray(inventory)) {
          for(const food of Object.keys(extraProduce)) if(!has(inventory,food)) inventory[food]=0;
        }
      }
      if(!has(state,'life'))state.life=life.fresh(recipes);
      if(!has(state.life,'outings'))state.life.outings={};
      if(!has(state.life,'napped'))state.life.napped=false;
      // Older v1 kitchens had no kettle or pot of rice. Keep any dish already in progress.
      for(const key of ['kettle','flask','cup'])if(!has(state.life,key))state.life[key]=key==='cup'?false:0;
      if(!has(state.life,'lunchBox'))state.life.lunchBox=[];
      for(const key of ['packedLunch','packedWater'])if(!has(state.life,key))state.life[key]=false;
      for(const key of ['plainRice',...Object.values(life.simpleMeals)]){
        if(!has(state.life.portions,key))state.life.portions[key]=0;
      }
      for(const [inv,items] of [[state.bag,life.names],[state.stores?.fridge,life.stores.fridge],[state.stores?.pantry,life.stores.pantry],[state.meals,life.recipes]]){
        if(inv)for(const k of Object.keys(items))if(!has(inv,k))inv[k]=0;
      }
      if (state.version!==1 || ![6,7,8,9,10].includes(state.age) || !number(state.day) || state.day<1 || !number(state.tick) || !life.valid(state.life,recipes,state.day,!!state.time)||!rt.valid(state)
        || ![state.coins,state.sold,state.eggs].every(number) || ![state.fed,state.finished,state.table].every(bool)
        || state.life.estate?.funds>state.coins+state.journal.bank
        || !sameKeys(state.bag,names)||!Object.values(state.bag).every(number)
        || !sameKeys(state.meals,recipes)||!Object.values(state.meals).every(number)
        || !Array.isArray(state.plots) || ![2,6,plotCount].includes(state.plots.length)
        || !state.plots.every(plot=>plot===null||(typeof plot.kind==='string'&&has(capacity,plot.kind)
          &&number(plot.growth)&&plot.growth<=capacity[plot.kind]&&bool(plot.watered)
          &&(!has(plot,'composted')||bool(plot.composted))))
        || state.animals.hen!==true || !bool(state.animals.duck) || !(state.animals.chickAge===null||number(state.animals.chickAge))
        || !bool(state.cats.ginger)||!bool(state.cats.tux) || !state.farm || typeof state.farm!=='object' || Array.isArray(state.farm)
        || !Object.entries(state.farm).every(([kind,pet])=>has(farmNames,kind)&&number(pet.growth)&&bool(pet.cared))
        || !(state.cooking===null||(typeof state.cooking.kind==='string'&&has(recipes,state.cooking.kind)&&[0,1,2].includes(state.cooking.step)))
        || !Array.isArray(state.memories)||!state.memories.every(text=>typeof text==='string')) return null;
      if (!has(state,'held')) state.held=null;
      if (state.held!==null && !canHold(state.bag,state.held)) return null;
      const defaults=emptyStores();
      if (!has(state,'stores')) state.stores=defaults;
      else {
        if (!sameKeys(state.stores,defaults)) return null;
        for (const [slot,foods] of Object.entries(defaults)) {
          const store=state.stores[slot];
          if (!sameKeys(store,foods) || !Object.values(store).every(number)) return null;
        }
      }
      while (state.plots.length<plotCount) state.plots.push(null);
      return state;
    } catch {return null;}
  }
  function restore(raw,now=Date.now()){
    const state=parseState(raw);
    return state?catchUp(state,now):fresh(now);
  }
  const exportSave=state=>JSON.stringify({format:'xiaoman-town',version:1,state},null,2);
  function importSave(raw,now=Date.now()){
    // A file is a deliberate snapshot. Only automatic saves accrue days while away.
    const state=parseState(raw,true);
    if(state)state.tick=now;
    return state;
  }
  const api = {life,live,journeys,phase,firstMorning,DAY,capacity,growthNames,seedItems,harvestCount,plotCount,prices,sale,names,recipes,farmNames,fresh,act,restore,exportSave,importSave,catchUp,rains,available,mealReady,canCook};
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  else root.YardRules=api;
})(globalThis);
