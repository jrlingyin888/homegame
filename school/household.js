// One inventory travels with the player. Inactive houses store positions only.
(function(root){
  'use strict';
  const node=typeof module==='object'&&module.exports;
  const home=node?require('./home-layout.js'):root.HomeLayout;
  const prices={mint:48,peach:88,sky:128};
  const names={start:'最初的家',...home.styles};
  const key=e=>e?.homes&&e.house||'start';
  const has=(e,id)=>id==='start'||!!e.homes&&Object.hasOwn(e.homes,id);
  const stations=[
    {id:'greenDepot',name:'花园西路',x:-13.65,z:3.13},
    {id:'groveDepot',name:'果林小径',x:-19.84,z:10.86},
    {id:'marketDepot',name:'菜市北口',x:8.56,z:-12.12}
  ];
  const capacity=4;
  const shifts=[480,1080];
  const round=s=>(s.day-1)*2+shifts.filter(t=>(s.time&&s.life.minute<s.time.wake?1440:s.life?.minute??450)>=t).length;
  const empty=s=>({bin:[],bag:[],loads:[0,0,0],round:round(s),cleared:0});
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const plain=x=>x&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
  const loose=['fern','succulent','livingRug','bathRug','toyRug','poufA','poufB','musicRug','readingRug','starRug','skyRug','seat1','table1','rug1','art1','art2','seat3','table3','playMat','craftA','craftB'];
  const supply=['apple','egg','bread','milk','rice','fish','lemon','tomato','radish','carrot','eggplant','chicken','wing','wool','tomatoSeed','radishSeed','carrotSeed','eggplantSeed'];
  const isGoods=(g,id)=>!!g.types[g.get(id)?.kind];
  function valid(e,g,placement){
    if(Object.hasOwn(e,'removed')&&(!Array.isArray(e.removed)||e.removed.some(id=>!loose.includes(id))||new Set(e.removed).size!==e.removed.length))return false;
    if(Object.hasOwn(e,'homes')){
      if(!plain(e.homes)||!has(e,key(e))||!Object.hasOwn(e.homes,'start')||e.homes[key(e)]!==null)return false;
      for(const [id,plan] of Object.entries(e.homes)){
        if(!Object.hasOwn(names,id))return false;
        if(id!==key(e)&&(!plain(plan)||Object.keys(plan).length!==2||!plain(plan.layout)||!placement(plan,id)))return false;
      }
    }
    if(!Object.hasOwn(e,'waste'))return true;
    const w=e.waste,seen=new Set();
    return plain(w)&&Object.keys(w).length===5&&count(w.round)&&count(w.cleared)&&
      Array.isArray(w.loads)&&w.loads.length===stations.length&&w.loads.every(count)&&
      [w.bin,w.bag].every(list=>Array.isArray(list)&&list.length<=capacity&&list.every(id=>{
        if(id==='scrap'||supply.includes(id))return true;
        if(seen.has(id))return false;
        seen.add(id);
        return isGoods(g,id)?!e.owned.includes(id):loose.includes(id)&&!!e.removed?.includes(id);
      }));
  }
  function move(s,e,id,buy,g,record){
    const fail=message=>({ok:false,message});
    if(typeof id!=='string'||!Object.hasOwn(names,id))return fail('没有找到这栋房子。');
    const current=key(e),owns=has(e,id);
    if(current===id)return fail('已经在这里住啦。');
    if(buy===owns)return fail(owns?'已经买过了，不用重复付钱。':'先攒够劳动零钱买下新家。');
    if(!owns){
      const cost=prices[id],balance=g.available(s);
      if(balance<cost)return fail('劳动零钱还差 '+(cost-balance)+' 元。');
      s.coins-=cost;
    }
    e.homes??={};
    const target=e.homes[id]||{placed:{},layout:{}};
    e.homes[current]={placed:e.placed,layout:e.layout||{}};
    e.homes[id]=null;
    if(id==='start')delete e.house;else e.house=id;
    e.placed=target.placed;e.layout=target.layout;
    record(s,(owns?'搬回了':'买下了')+names[id]);
    return {ok:true,message:'搬进了'+names[id]+'。'+(owns?'上次的布置也回来了。':'带来的东西都在布置箱里。')};
  }
  function unplace(e,id){
    for(const plan of [e,...Object.values(e.homes||{})]){
      if(!plan)continue;
      for(const [slot,item] of Object.entries(plan.placed))if(item===id)delete plan.placed[slot];
      if(plan.layout)delete plan.layout[id];
    }
  }
  function collect(s,record){
    const w=s.life.estate?.waste;
    if(!w||w.round>=round(s))return;
    const loads=w.loads.reduce((a,b)=>a+b,0);
    w.cleared+=loads;w.loads.fill(0);w.round=round(s);
    if(loads)record(s,'环卫员清运了回收点的 '+loads+' 件物品');
  }
  function scrap(s,g){
    const e=s.life.estate=g.read(s);
    const w=e.waste??=empty(s);
    if(w.bin.length<capacity)w.bin.push('scrap');
  }
  function waste(s,e,type,id,slot,g,{pass,record}){
    const no=message=>({ok:false,message}),yes=message=>({ok:true,message});
    const w=e.waste??=empty(s);
    if(type==='discard'){
      if(w.bin.length>=capacity)return no('家里的桶装满了，先把垃圾带出门吧。');
      if(isGoods(g,id)&&e.owned.includes(id)){
        e.owned.splice(e.owned.indexOf(id),1);unplace(e,id);
      }else if(loose.includes(id)&&!e.removed?.includes(id)){
        (e.removed??=[]).push(id);unplace(e,id);
      }else if(supply.includes(id)&&s.bag[id]>0){
        s.bag[id]--;if(s.held===id&&!s.bag[id])s.held=null;
      }else return no('不能丢这件东西，看看别的吧。');
      w.bin.push(id);return yes('放进家里的桶了。出门前还可以取回。');
    }
    if(type==='rescue'){
      const list=slot==='bag'?w.bag:w.bin;
      if(!list.includes(id)||id==='scrap')return no('这里没有这件东西。');
      if(isGoods(g,id))e.owned.push(id);
      else if(loose.includes(id))e.removed.splice(e.removed.indexOf(id),1);
      else if(Number.isSafeInteger(s.bag[id]+1))s.bag[id]++;
      else return no('随身篮装满了。');
      list.splice(list.indexOf(id),1);return yes('已经取回来了。');
    }
    if(type==='tieBag'){
      if(w.bag.length||!w.bin.length)return no('一次只能提一袋，看看桶里还有什么。');
      w.bag=w.bin;w.bin=[];s.held=null;
      return yes('袋口扎好了，走到回收点再投放。');
    }
    const i=stations.findIndex(st=>st.id===id);
    if(i<0||!w.bag.length||slot!==JSON.stringify(w.bag))return no('袋里的东西变了，请重新确认。');
    w.loads[i]+=w.bag.length;w.bag=[];pass(s,5,1,6);
    record(s,'把垃圾送到'+stations[i].name+'，回家要洗手');
    return yes('送到啦！记得回家洗手。');
  }
  const api={prices,names,key,has,capacity,stations,shifts,round,empty,valid,move,collect,scrap,waste,loose,supply};
  if(node)module.exports=api;else root.Household=api;
})(globalThis);
