(function(root){
 'use strict';
 const node=typeof module==='object'&&module.exports;
 const shelf=node?require('./shelf.js'):root.Shelf;
 const closet=node?require('./fashion/closet.js'):root.XiaomanCloset;
 const stars=()=>node?require('./stars.js'):root.XiaomanStars;
 const home=node?require('./home-layout.js'):root.HomeLayout;
 const H=node?require('./household.js'):root.Household;
 const shops=[
   ['mart','好邻居便利店','食材','#4e9982'],['value','两元好物铺','平价小物','#dc7844'],
   ['bakery','麦香烘焙','早餐','#c9804e'],['bloom','青芽花房','绿植','#619750'],
   ['clothes','桃桃衣橱','服装','#df7083'],['jewels','星月首饰','项链发饰','#916cbc'],
   ['bags','彩虹书包','书包','#4d91b2'],['shoes','风车鞋铺','鞋子','#4478a5'],
   ['toys','抱抱娃娃','毛绒玩具','#d87593'],['furniture','森木家具','桌椅','#b76c45'],
   ['lights','萤火灯铺','台灯','#c58734'],['decor','糖果家居','地毯挂画','#598e8b']
 ].map(([id,name,tag,color],i)=>({id,name,tag,color,floor:1+Math.floor(i/4)}));
 const items=[];
 function item(shop,id,name,price,kind,color,accent,form,props={}){
   items.push({shop,id,name,price,kind,color,accent,form,...props});
 }
 for(const [shop,id,name,price,form,food] of [
   ['mart','granny','红苹果',2,'apple',{apple:1}],['mart','grain','一袋香米',2,'rice',{rice:1}],
   ['mart','fresh','鲜牛奶',2,'milk',{milk:1}],['mart','supper','米饭鲜鱼包',6,'fish',{rice:1,fish:1}],
   ['bakery','loaf','松软吐司',2,'bread',{bread:1}],['bakery','breakfast','吐司配牛奶',4,'milk',{bread:1,milk:1}],
   ['bakery','picnic','苹果野餐篮',4,'apple',{apple:1,bread:1}],['bakery','bakers','双人早餐',8,'bread',{bread:2,milk:2}]
 ])item(shop,id,name,price,'food','#ffa858','#a55936',form,{food});
 for(const [shop,id,name,price,slot,shape,color,accent,pattern='plain'] of [
   ['clothes','sakura','樱花泡泡袖',9,'top','puff','#fb8fa3','#fff5d9','heart'],
   ['clothes','marine','水蓝小开衫',11,'top','cardigan','#60afc9','#ffeda7','star'],
   ['clothes','mint','青提连帽衫',12,'top','hoodie','#84ca9b','#2d7f75','check'],
   ['clothes','berry','蓝莓百褶裙',8,'bottom','pleats','#7564a5','#ebd2ff','stripe'],
   ['clothes','lemon','柠檬伞裙',9,'bottom','bow','#ffb942','#fffeea','daisy'],
   ['clothes','denim','晴天牛仔裤',10,'bottom','jeans','#3c86b4','#ffdb81','dot'],
   ['jewels','pearl','海湾珍珠链',10,'scarf','pearl','#fff8da','#42b7b0'],
   ['jewels','coral','蜜桃宝石链',12,'scarf','pendant','#ffcd74','#f56288'],
   ['jewels','iris','鸢尾蝴蝶夹',6,'clip','butterfly','#b58af1','#f8e5ff'],
   ['jewels','blossom','山茶花发夹',5,'clip','daisy','#ee5d83','#fbd778'],
   ['shoes','puddle','小鸭雨靴',7,'shoes','boots','#f7b33e','#fcfbce'],
   ['shoes','cloud','云朵运动鞋',8,'shoes','sport','#90dfd3','#277f81'],
   ['shoes','mary','红丝绒皮鞋',10,'shoes','mary','#b7415c','#ffcb72'],
   ['shoes','grape','葡萄帆布鞋',8,'shoes','canvas','#9475b8','#fcd3dd']
 ])item(shop,id,name,price,slot,color,accent,shape,{piece:{id:shape,color,accent,pattern,size:1}});
 for(const [id,name,art,palette,shape,charm] of [
   ['bamboo','竹叶熊猫','panda',3,1,2],['salt','浪花小兔','bunny',1,2,1],
   ['teddy','晚安熊熊','bear',6,0,2],['kitten','奶油小猫','cat',5,1,0]
 ]){
   const bag=shelf.clean({name,art,palette,shape,charm});
   item('bags',id,name,12,'bag',bag.color,bag.accent,art,{bag});
 }
 const types={seat:'座椅',table:'茶几',rug:'地毯',lamp:'台灯',plant:'绿植',doll:'娃娃',art:'挂画',little:'摆件'};
 const slots=['seat1','table1','rug1','plant1','art1','doll1','little1',
   'lamp2','plant2','art2','doll2','little2','seat3','table3','rug3','lamp3','plant3','doll3','little3'];
 for(const [shop,id,name,price,kind,color,accent,form=id] of [
   ['value','clock','小熊闹钟',2,'little','#ffad50','#a75b36'],
   ['value','heart','爱心相框',2,'little','#f98493','#fff1bc'],
   ['value','vase','海盐花瓶',2,'little','#5fb8c5','#c8f7ed'],
   ['value','house','积木小屋',2,'little','#f7c875','#d96055'],
   ['bloom','rose','玫瑰陶盆',5,'plant','#ed6781','#f1ad86'],
   ['bloom','sun','小向日葵',5,'plant','#ffbf32','#5aafaa'],
   ['bloom','leaf','小橡皮树',6,'plant','#4ba281','#fcb079'],
   ['bloom','violet','紫罗兰',7,'plant','#b177d4','#e6bfec'],
   ['toys','bunny','奶糖兔',7,'doll','#fff3e6','#fa8699'],
   ['toys','bear','曲奇熊',8,'doll','#c98850','#78b9a8'],
   ['toys','cat','橘子喵',8,'doll','#f9b85f','#e36548'],
   ['toys','panda','糯米团子',10,'doll','#fffaf0','#42404e'],
   ['toys','lilac','薰衣草兔',10,'doll','#c3a2e5','#ffdc87','bunny'],
   ['furniture','peach','蜜桃扶手椅',14,'seat','#ff9288','#ffe3bc','arm'],
   ['furniture','sea','海风靠背椅',13,'seat','#6bb9bb','#865135','chair'],
   ['furniture','oak','橡木圆桌',11,'table','#e7ab67','#985731','round'],
   ['furniture','cream','奶油方桌',12,'table','#fff0bd','#82bfa5','square'],
   ['lights','dawn','日出小夜灯',6,'lamp','#ffb442','#e48565','globe'],
   ['lights','berryLamp','草莓蘑菇灯',8,'lamp','#e86272','#fff0ce','cap'],
   ['lights','pond','青瓷阅读灯',8,'lamp','#4fa896','#ecc78e','shade'],
   ['lights','moon','月光水晶灯',9,'lamp','#aaa2f7','#67568d','crystal'],
   ['decor','carpet','草莓波点毯',8,'rug','#ee8c94','#fff4c7','round'],
   ['decor','weave','海浪条纹毯',9,'rug','#75a8c5','#ffe9b7','stripe'],
   ['decor','morn','山间日出',6,'art','#f7ba68','#698d76','hill'],
   ['decor','eve','星夜海湾',7,'art','#514c90','#85bfe0','night']
 ])item(shop,id,name,price,kind,color,accent,form);
 const get=id=>items.find(p=>p.id===id);
 const jobs=[
   {id:'laundry',name:'帮妈妈收衣服',pay:6,minutes:10,icon:'🧺',list:['👚 上衣','👖 裤子','🧦 袜子','👗 裙子']},
   {id:'bench',name:'和爸爸整理工具',pay:8,minutes:15,icon:'🧰',list:['📐 三角尺','🧲 磁铁','📏 直尺','🔦 手电','🧵 线轴']},
   {id:'flowers',name:'帮花店配花束',pay:10,minutes:20,icon:'💐',list:['🌻 向日葵','🌹 玫瑰','🌷 郁金香','🌿 绿叶','🌼 雏菊','🌸 樱花']},
   {id:'bakery',name:'给面包店装盒',pay:12,minutes:20,icon:'🥐',list:['🥨 椒盐卷','🥖 法棍','🥯 贝果','🍞 吐司','🥐 牛角包','🧁 杯糕']}
 ];
 function order(id,day){
   const job=jobs.find(j=>j.id===id);
   if(!job)return [];
   const a=job.list.map((_,i)=>i);
   for(let i=a.length-1;i>0;i--){
     const k=((day%997)*17+i*7+id.length)%i;
     [a[k],a[i]]=[a[i],a[k]];
   }
   return a;
 }
 const total=s=>s.coins+s.journal.bank;
 // Older saves predate the ledger. Preserve net gains over the original allowance.
 const read=s=>s.life.estate||{funds:Math.max(0,total(s)-8),owned:[],placed:{},done:[],found:[],family:[]};
 const available=s=>Math.min(s.coins,read(s).funds);
 function valid(e){
   const unique=(a,test)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(test);
   function placement(plan,style){
     return plan.placed&&Object.getPrototypeOf(plan.placed)===Object.prototype
       &&unique(Object.values(plan.placed),id=>e.owned.includes(id))
       &&Object.entries(plan.placed).every(([slot,id])=>slots.includes(slot)&&slot.slice(0,-1)===get(id).kind)
       &&(!Object.hasOwn(plan,'layout')||plan.layout&&Object.getPrototypeOf(plan.layout)===Object.prototype
          &&Object.entries(plan.layout).every(([id,p])=>home.within(p,style)&&(
            Object.hasOwn(home.originals,id)&&!e.removed?.includes(id)||e.owned.includes(id)&&types[get(id).kind]&&!Object.values(plan.placed).includes(id))));
   }
   return e&&typeof e==='object'&&Object.keys(e).length===6+['layout','house','homes','waste','removed'].filter(k=>Object.hasOwn(e,k)).length
     &&(!Object.hasOwn(e,'house')||typeof e.house==='string'&&Object.hasOwn(home.styles,e.house))&&Number.isSafeInteger(e.funds)&&e.funds>=0
     &&unique(e.owned,id=>get(id)&&!get(id).food)
     &&unique(e.done,id=>jobs.some(job=>job.id===id))
     &&unique(e.found,id=>typeof id==='string'&&stars().ids.includes(id))
     &&unique(e.family,id=>['mom','dad'].includes(id))
     &&H.valid(e,api,placement)&&placement(e,H.key(e));
 }
 function account(s,before,type){
   const delta=total(s)-total(before);
   if(!delta)return;
   const e=s.life.estate||read(before);
   if(type==='work'||type==='sell'||type==='deliver'||type==='mallBuy'||type==='buyHouse')e.funds+=delta;
   e.funds=Math.max(0,Math.min(e.funds,total(s)));
   s.life.estate=e;
 }
 function act(s,type,id,slot,{record,pass}){
   const no=message=>({ok:false,message}),yes=message=>({ok:true,message});
   const e=s.life.estate=read(s),p=get(id);
   switch(type){
     case 'work':{
       const job=jobs.find(j=>j.id===id),answer=order(id,s.day);
       if(!job||e.done.includes(id)||slot?.day!==s.day||!Array.isArray(slot.items)
         ||slot.items.length!==answer.length||answer.some((k,i)=>slot.items[i]!==k))
         return no('核对一下今天的清单，明天还有新任务。');
       if(!Number.isSafeInteger(s.coins+job.pay))return no('零钱袋装满啦。');
       e.done.push(id);s.coins+=job.pay;pass(s,job.minutes,1);
       record(s,job.name);
       return yes('完成啦！赚到了 '+job.pay+' 元，已经放进零钱袋。');
     }
     case 'mallBuy':{
       if(types[p.kind]&&(e.waste?.bin.includes(id)||e.waste?.bag.includes(id)))return no('还在垃圾桶或袋里，先去取回来吧。');
       if(!p||e.owned.includes(id))return no('已经买过啦，可以直接使用。');
       if(p.price>available(s))return no('劳动零钱还差 '+(p.price-available(s))+' 元，先去帮个忙吧。');
       if(p.food){
         for(const [key,n] of Object.entries(p.food)){
           if(!Number.isSafeInteger(s.bag[key]+n))return no('随身篮装满啦。');
           s.bag[key]+=n;
         }
       }else{
         e.owned.push(id);
         if(p.piece){
           const c=s.life.closet??=closet.empty();
           if(c.pieces.length<closet.limits.pieces)c.pieces.push({name:p.name,slot:p.kind,piece:{...p.piece}});
         }
       }
       s.coins-=p.price;
       record(s,'从云朵百货带回了'+p.name);
       return yes(p.name+(p.food?'放进随身篮啦！':p.piece?'可以穿戴啦！':p.bag?'放进书包屋啦！':'放进布置箱啦！'));
     }
     case 'buyHouse':case 'houseStyle':return H.move(s,e,id,type==='buyHouse',api,record);
     case 'discard':case 'rescue':case 'tieBag':case 'dropBag':
       return H.waste(s,e,type,id,slot,api,{pass,record});
     case 'arrangeHome':{
       if(id?.homeKey&&id.homeKey!==H.key(e))return no('已经搬家了，重新打开布置箱吧。');
       if(!id||!id.layout||!valid({...e,placed:id.placed,layout:id.layout}))return no('这次布置没有保存，请检查物品和位置。');
       // A long editing session may outlive a save in a second tab.
       // Only apply our changes, and never silently replace a competing move.
       const next={placed:{...id.placed},layout:{...id.layout}};
       if(slot){
         for(const field of ['placed','layout']){
           const base=slot[field]||{},now=e[field]||{},changes=next[field];
           const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
           for(const key of new Set([...Object.keys(base),...Object.keys(now),...Object.keys(changes)])){
             if(same(base[key],now[key])||same(now[key],changes[key]))continue;
             if(!same(base[key],changes[key]))return no('另一页也移动了这件家具，请取消后重新布置。');
             if(Object.hasOwn(now,key))changes[key]=now[key];
             else delete changes[key];
           }
         }
         if(!valid({...e,...next}))return no('物品有变化，请取消后重新布置。');
       }
       e.placed=next.placed;
       e.layout=Object.fromEntries(Object.entries(next.layout).map(([key,p])=>[key,{...p}]));
       return yes('新的布置已经保存。');
     }
     case 'placeDecor':{
       if(!p||!types[p.kind]||!e.owned.includes(id)||(slot!==null&&(!slots.includes(slot)||slot.slice(0,-1)!==p.kind)))return no('先选一件买过的装饰和合适的位置。');
       for(const key of Object.keys(e.placed))if(e.placed[key]===id)delete e.placed[key];
       if(e.layout)delete e.layout[id];
       if(slot)e.placed[slot]=id;
       return yes(slot?'已把'+p.name+'放在'+slot.slice(-1)+'楼。':p.name+'已收回布置箱。');
     }
     case 'family':{
       if(!['mom','dad'].includes(id)||e.family.includes(id))return no('今天已经聊过啦。');
       e.family.push(id);pass(s,5);
       record(s,id==='mom'?'妈妈给了我一个暖暖的拥抱':'爸爸和我分享了观星故事');
       return yes('记在今天的小日记里啦。');
     }
     case 'stargaze':
       if(!stars().ids.includes(id)||e.found.includes(id))return no('已经记录过啦。');
       e.found.push(id);record(s,'在露台观星，发现了第 '+e.found.length+' 个天体');
       return yes('收进观星手册啦。');
   }
 }
 const api={household:H,shops,items,get,types,slots,jobs,order,read,valid,account,available,act};
 if(node)module.exports=api;else root.TownGoods=api;
})(globalThis);
