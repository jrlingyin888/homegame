(function(root){
 'use strict';
 root.makeShops=function({read,commit,wear,wearBag,bag,picture,goHome,canStart}){
   const goods=root.TownGoods,{shops,items,get,jobs,types}=goods;
   const art=root.shopPicture,estate=()=>goods.read(read());
   const dlg=document.createElement('dialog');
   dlg.id='boutique';dlg.setAttribute('aria-labelledby','shop-title');document.body.append(dlg);
   const floors=['','一楼 · 起居室','二楼 · 书房','三楼 · 露台'];
   const group={top:'上衣',bottom:'下装',shoes:'鞋子',clip:'发饰',scarf:'项链',bag:'书包',...types};
   const button=(code,text,extra='',disabled=false)=>`<button data-shop="${code}" class="${extra}" ${disabled?'disabled':''}>${text}</button>`;
   const inMall=()=>!!document.querySelector('#mall[open]');
   const equippedBag=()=>read().life.outfit?.design?.bag===null?null:bag();
   let view='',store='',level=1,job=null,day,answer,progress,activeItem='',returnTo='',notice='';
   let displayId;
   function close(){dlg.close();notice='';}
   function canWork(){
     return !canStart||canStart('帮忙赚零钱',()=>{close();if(inMall())root.XiaomanMall.close();});
   }
   function home(floor,item,edit=false){
     close();if(inMall())root.XiaomanMall.close();
     goHome(floor,item,edit);
   }
   function open(name,floor=1){
     level=floor;activeItem='';notice='';returnTo='';store='';
     if(name==='furnish'&&!picture())return home(floor,null,true);
     if(name==='mall'){
       root.XiaomanMall.open({shops,bag:equippedBag(),getBag:equippedBag,style:read().life.outfit?.style,
         coins:()=>goods.available(read()),picture:picture(),
         onShop:(id,item)=>{store=id;displayId=item;returnTo='';show('store');},
         onWork:()=>{store='';returnTo='';show('work');},
         onHome:()=>{store='';returnTo='';show('furnish');},onClose:()=>{}});
     }else if(name==='stars'){
       root.XiaomanStars.open({day:read().day,found:estate().found.slice(),
         onFind:id=>commit('stargaze',id).ok,onClose:()=>{}});
     }else show(name);
   }
   const placeOf=id=>Object.keys(estate().placed).find(k=>estate().placed[k]===id);
   const floorOf=id=>estate().layout?.[id]?.floor||Number(placeOf(id)?.slice(-1));
   function description(p){
     if(p.food)return Object.entries(p.food).map(([k,n])=>root.YardRules.names[k]+' × '+n).join(' ＋ ');
     const floor=floorOf(p.id);
     if(floor)return '摆在'+floor+'楼';
     if(types[p.kind])return group[p.kind]+(p.kind==='doll'?' · 可以抱起来':p.kind==='seat'?' · 可以坐下':' · 自由摆放');
     return group[p.kind]+(p.bag?' · 放入书包屋':' · 可以搭配');
   }
   function product(p){
     const owned=estate().owned.includes(p.id),short=p.price-goods.available(read());
     const use=types[p.kind]?'布置家':p.bag?'背上它':'穿戴';
     const control=owned?button('use:'+p.id,use,'main'):short>0?
       button('work','还差 '+short+' 元 · 去赚','earn'):button('buy:'+p.id,'买下 · '+p.price+' 元','main');
     return `<article data-product="${p.id}"><div class="product-art">${art(p)}<strong>${owned?'✓ 已拥有':p.price+' 元'}</strong></div>
       <b>${p.name}</b><small>${description(p)}</small>${control}</article>`;
   }
   function room(){
     if(!picture())return '<div class="shop-tabs">'+[1,2,3].map(i=>button('floor:'+i,floors[i],i===level?'main':'')).join('')+
       '</div><p>回家拖动家具，点选后可以旋转或搬到其他楼层。新买的物品在布置箱里。</p><div class="shop-row">'+
       button('home:'+level,'回家自由布置','main')+button('mine','我的购物袋')+'</div>';
     // With WebGL unavailable the painted town cannot show free-standing
     // meshes. Keep the same coordinate saves via an overhead room plan.
     const {layout={},owned}=estate();
     const choices=owned.map(get).filter(p=>types[p.kind]);
     const [l,b,r,f]=root.HomeLayout.layout(Household.key(estate())).rooms[level===1?0:level].box;
     const controls=choices.map(p=>{
       return button('select:'+p.id,art(p)+'<div><b>'+p.name+'</b><small>'+description(p)+'</small></div>',activeItem===p.id?'marked':'');
     }).join('');
     const plan=choices.map(p=>{
       const v=layout[p.id];
       if(!v||v.floor!==level||v.z<b)return '';
       return '<i data-plan="'+p.id+'" style="left:'+100*(v.x-l)/(r-l)+'%;top:'+100*(v.z-b)/(f-b)+'%;--yaw:'+v.yaw+'rad">'+art(p)+'</i>';
     }).join('');
     const pos=layout[activeItem];
     return '<div class="shop-tabs">'+[1,2,3].map(i=>button('floor:'+i,floors[i],i===level?'main':'')).join('')+
       `</div><p>画册里选一件物品，点平面图摆放，拖动物品调整位置。原家具和${TownPlayer.name}的动作请在立体视角体验。</p>`+
       '<div class="room-plan" data-storey="'+level+'">'+plan+'</div><div class="shop-row">'+
       (activeItem?'<b>'+get(activeItem).name+'</b>':'')+(pos?button('rotate','转方向'):'')+
       (floorOf(activeItem)?button('store-away','收回'):'')+'</div><div class="room-box">'+controls+'</div>'+
       '<div class="shop-row">'+button('mall','逛云朵百货')+button('mine','我的购物袋')+'</div>';
   }
   function planChange(p){
     const {placed,layout}=estate(),draft={placed:{...placed},layout:{...layout}};
     const old=placeOf(activeItem);
     if(old)delete draft.placed[old];
     if(p)draft.layout[activeItem]=p;
     else delete draft.layout[activeItem];
     show('furnish',commit('arrangeHome',draft).message);
   }
   let moving;
   dlg.addEventListener('pointerdown',e=>{
     const map=e.target.closest('.room-plan');if(!map||moving)return;
     const token=e.target.closest('[data-plan]');
     if(token)activeItem=token.dataset.plan;
     if(!activeItem)return;
     moving={id:e.pointerId,map,token};map.setPointerCapture(e.pointerId);
   });
   dlg.addEventListener('pointermove',e=>{
     if(e.pointerId!==moving?.id||!moving.token)return;
     const box=moving.map.getBoundingClientRect();
     moving.token.style.left=(e.clientX-box.left)+'px';moving.token.style.top=(e.clientY-box.top)+'px';
   });
   function drop(e){
     if(e.pointerId!==moving?.id)return;
     const box=moving.map.getBoundingClientRect();moving=null;
     const [l,b,r,f]=root.HomeLayout.layout(Household.key(estate())).rooms[level===1?0:level].box;
     const x=l+(r-l)*(e.clientX-box.left)/box.width,z=b+(f-b)*(e.clientY-box.top)/box.height;
     const pos={floor:level,x,z,y:get(activeItem).kind==='art'?1.7:.036,yaw:estate().layout?.[activeItem]?.yaw||0};
     if(level===2&&get(activeItem).kind==='art'){
       const {gallery}=root.HomeLayout.layout(Household.key(estate()));
       pos.x=Math.min(r-.59,Math.max(l+.59,Math.abs(x-gallery.x)<.32?gallery.x:x));
       pos.z=gallery.z;pos.y=gallery.y;pos.yaw=0;
     }
     if(e.type==='pointerup'&&root.HomeLayout.within(pos,Household.key(estate())))planChange(pos);
     else show('furnish','请把物品放在房间地板上。');
   }
   for(const event of ['pointerup','pointercancel','lostpointercapture'])dlg.addEventListener(event,drop);
   function tasks(){
     const done=estate().done;
     return `<div class="job-list">${jobs.map(j=>button('job:'+j.id,
       `<i>${j.icon}</i><span><b>${j.name}</b><small>${j.minutes} 分钟</small></span><strong>${done.includes(j.id)?'✓ 完成':'＋'+j.pay+' 元'}</strong>`,'',done.includes(j.id))).join('')}</div>
       <p>每天每件事能帮一次忙。去集市卖菜或交货也能赚钱。商场只收劳动零钱，家里给的零花钱可以在集市用。</p>
       <div class="shop-row">${button('mall','去逛商场','main')+button('mine','我的购物袋')}</div>`;
   }
   function startJob(id){
     job=jobs.find(j=>j.id===id);day=read().day;
     answer=goods.order(id,day);progress=0;show('job');
   }
   function board(){
     const target=answer[progress];
     const pick=answer.map((i,n)=>`<span class="${n<progress?'right':n===progress?'current':''}"><i>${n<progress?'✓':job.list[i].split(' ')[0]}</i>${job.list[i].split(' ')[1]}</span>`).join('');
     const pool=job.list.map((label,i)=>button('pick:'+i,'<i>'+label.split(' ')[0]+'</i>'+label.split(' ')[1],'',answer.slice(0,progress).includes(i))).join('');
     return `<div class="job-ticket">${pick}</div><div class="job-box">把 <b>${job.list[target]}</b> 拖到这里，也可以直接点它</div>
       <div class="job-pool">${pool}</div><div class="shop-row">${button('work','所有任务')}<b>已经放好 ${progress} / ${answer.length} 件</b></div>`;
   }
   function parent(id){
     const mom=id==='mom',met=estate().family.includes(id);
     const tales=mom?['小时候，我把落花夹进书里，过了好久，翻开书还闻得到春天。',`你知道吗？你的小名是我和爸爸一起选的。${TownPlayer.name}，刚刚好。`,'今天有哪件小事想告诉我？无论开不开心，妈妈都想听。']:
       ['今晚我们去找猎户座吧。先找腰带上排成一行的三颗星。','试试把望远镜对准土星，看看它的光环像不像一顶有宽檐的帽子。','上露台看看北斗七星吧，咱们比比谁先找到勺柄。'];
     const jobId=mom?'laundry':'bench';
     return `<div class="family-letter"><i>${mom?'👩🏻':'👨🏻'}</i><p>${met?tales[(read().day-1)%3]:mom?`回来啦，${TownPlayer.name}！今天过得怎么样？让妈妈抱抱你。`:'我刚收拾好望远镜，想不想听听今晚的观星计划？'}</p></div>
       <div class="family-list">${met?'':button('chat:'+id,mom?'抱抱妈妈':'听爸爸讲星星','main')}
       ${button('job:'+jobId,mom?'一起收衣服 · 赚 6 元':'一起整理工具 · 赚 8 元','',estate().done.includes(jobId))}
       ${mom?button('furnish',`回${TownPlayer.name}家布置`):button('sky',`去${TownPlayer.name}家观星`)}</div>`;
   }
   function show(page,msg=''){
     const same=page===view&&dlg.open,scroll=same?dlg.querySelector('.shop-body').scrollTop:0;
     view=page;notice=msg;
     if(inMall())root.XiaomanMall.refreshMoney?.();
     const current=shops.find(s=>s.id===store);
     const title={work:'今天我来帮忙',furnish:'布置我的家',mine:'我的购物袋',mom:'妈妈的悄悄话',dad:'爸爸的星空故事',store:current?.name,job:job?.name}[view];
     const tag=view==='store'?current.floor+'F　'+current.tag:view==='job'?'完成赚 '+job.pay+' 元':'第 '+read().day+' 天';
     let body='';
     if(view==='store'||view==='mine'){
       const list=view==='mine'?estate().owned.map(get).reverse():items.filter(p=>p.shop===store&&(!displayId||p.id===displayId));
       body=`<div class="shop-grid">${list.map(product).join('')}</div>
        ${list.length?'':'<p>还没买过东西。食物会直接放进随身篮。</p>'}
        <div class="shop-row">${button('work','赚零钱')+button('furnish','布置家')+(view==='store'?button('mine','我的购物袋'):button('mall','去逛商场'))}</div>`;
     }else if(view==='furnish')body=room();
     else if(view==='work')body=tasks();
     else if(view==='job')body=board();
     else body=parent(view);
     const back=store&&view!=='store'?button('back','回店里'):'';
     dlg.style.setProperty('--dye',view==='store'?current.color:'#35796e');
     dlg.dataset.page=page;dlg.classList.toggle('at-counter',view==='store'&&!!displayId);
     dlg.innerHTML=`<header><div><small>${tag}</small><h2 id="shop-title">${title}</h2></div>${back}${button('close','✕','exit')}</header>
       <div class="shop-wallet"><b>劳动零钱　${goods.available(read())} 元</b><small>钱包共 ${read().coins} 元</small></div>
       <div class="shop-news" role="status"></div><div class="shop-body">${body}</div>`;
     dlg.querySelector('.shop-news').textContent=notice;
     dlg.querySelector('.exit').setAttribute('aria-label','关闭');
     if(!dlg.open)dlg.showModal();
     dlg.querySelector('.shop-body').scrollTop=scroll;
   }
   function pick(i){
     if(progress+1===answer.length&&!canWork())return;
     if(i!==answer[progress]){show('job','再看看清单上亮起来的那一格。');return;}
     if(++progress<answer.length){show('job');return;}
     const r=commit('work',job.id,{day,items:answer});
     show(returnTo||'work',r.message);returnTo='';
   }
   function use(id){
     const p=get(id);if(!estate().owned.includes(id))return;
     if(types[p.kind]){
       if(!picture())return home(floorOf(id)||level,id,true);
       level=floorOf(id)||level;activeItem=id;show('furnish');return;
     }
     const current=read().life.outfit;
     if(p.bag&&!current?.design){
       if(wearBag(p.bag))close();
       else show(view,'没能换上书包，请检查存储空间。');
       return;
     }
     const design=root.XiaomanCloset.design(current?.design||root.Catalog.sets[0]);
     design[p.kind]=p.bag||p.piece;
     if(!wear({design})){show(view,'没有保存成功，请检查存储空间。');return;}
     close();
   }
   dlg.addEventListener('click',event=>{
     const b=event.target.closest('button[data-shop]');if(!b||b.disabled)return;
     const [action,id]=b.dataset.shop.split(':');
     switch(action){
       case 'close':close();break;
       case 'back':show('store');break;
       case 'home':home(+id,null,true);break;
       case 'mall':close();if(!inMall())open('mall');break;
       case 'sky':home(3);open('stars',3);break;
       case 'buy':show(view,commit('mallBuy',id).message);break;
       case 'use':use(id);break;
       case 'chat':show(id,commit('family',id).message);break;
       case 'job':
         if(!canWork())break;
         returnTo=view==='mom'||view==='dad'?view:store?'store':'';
         startJob(id);break;
       case 'pick':pick(+id);break;
       case 'floor':level=+id;show('furnish');break;
       case 'select':activeItem=id;show('furnish');break;
       case 'store-away':planChange(null);break;
       case 'rotate':{
         const p=estate().layout[activeItem];
         planChange({...p,yaw:(p.yaw+Math.PI/4)%(2*Math.PI)});break;
       }
       default:activeItem='';show(action);
     }
   });
   let drag;
   dlg.addEventListener('pointerdown',e=>{
     const b=e.target.closest('.job-pool button:enabled');if(!b||drag)return;
     b.setPointerCapture(e.pointerId);drag={b,x:e.clientX,y:e.clientY,id:e.pointerId};
   });
   dlg.addEventListener('pointermove',e=>{
     if(e.pointerId!==drag?.id)return;
     drag.b.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY-drag.y}px)`;
     drag.b.style.zIndex=2;
   });
   function release(e){
     if(e.pointerId!==drag?.id)return;
     const {b,x,y}=drag;drag=null;b.removeAttribute('style');
     if(e.type!=='pointerup'||Math.hypot(e.clientX-x,e.clientY-y)<8)return;
     const r=dlg.querySelector('.job-box')?.getBoundingClientRect();
     const inside=r&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
     if(inside)pick(+b.dataset.shop.split(':')[1]);
     else show('job');
   }
   for(const type of ['pointerup','pointercancel','lostpointercapture'])dlg.addEventListener(type,release);
   return {open,commit};
 };
})(globalThis);
