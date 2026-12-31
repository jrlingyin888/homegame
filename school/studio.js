window.makeStudio=function(env,optionsForStudio){
 'use strict';
 const {leave,song,collection}=optionsForStudio;
 const host=window.frameElement.school;
 const $=id=>document.getElementById(id),root=$('atelier'),canvas=$('a-view'),T=env.T;
 let store=collection.store(),packDraft=null;
 if(env.flat){
  for(const el of [document.querySelector('.a-switch'),$('a-rotate'),$('a-ride')])el.style.display='none';
  $('a-go').textContent='背上去校园';
  canvas.setAttribute('aria-label','我的书包');
  canvas.tabIndex=-1;
 }
 const bag=()=>store.bags[store.selected];
 function packed(){
  const items=Packing.carried(store.packed,host.provisions());
  return !packDraft&&Packing.info(store.day).required.every(key=>items.includes(key));
 }
 function provisionsNote(){
  const p=host.provisions(),items=Packing.carried(store.packed,p);
  const meal=p.meals.length?'饭盒里有 '+p.meals.length+' 份饭菜（'+p.meals.join('、')+'）':'带了空饭盒';
  const water=p.cups?'水壶里有 '+p.cups+' 杯水':p.packedWater?'最后一杯水已倒好':'带了空水壶';
  return (items.includes('lunch')?meal:'没带饭盒')+'，'+(items.includes('water')?water:'没带水壶')+'。';
 }
 let draft=bag(),yaw=-.46,drag=null,model,fitting,fitPromise,tryOn=false,timer,spin=0,epoch=0;
 let scene,camera,renderer,pivot,cache=new Map(),raf=0;
 const svg=body=>'<svg viewBox="0 0 40 40" fill="#fff4da" stroke="#714931" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
 const shapeIcon=k=>svg('<path d="M15 8Q20 -1 25 8M7 18Q7 7 20 7T33 18V32Q33 36 29 36H11Q7 36 7 32Z" fill="'+['#f99e8d','#93c7e6','#9ed1ae'][k]+'"/>'+
 ['<rect x="11" y="20" width="18" height="12" rx="4"/><path d="M15 24h10"/>','<path d="M8 11Q20 6 32 11V19Q20 26 8 19Z"/><rect x="18" y="19" width="4" height="8" rx="2"/>','<rect x="10" y="20" width="8" height="12" rx="2"/><rect x="22" y="20" width="8" height="12" rx="2"/>'][k]);
 const charms=[
  '<path d="M10 26Q22 16 20 7Q23 18 30 26" fill="none"/><circle cx="11" cy="28" r="8" fill="#f77376"/><circle cx="29" cy="28" r="8" fill="#f77376"/><path d="M20 8Q28 1 34 10Q29 14 20 8" fill="#9ad280"/>',
  '<circle cx="20" cy="7" r="4"/><circle cx="20" cy="23" r="14" fill="#ffbf41"/><path d="M7 22H33M20 37V30"/><circle cx="20" cy="29" r="2" fill="#704c31"/>',
  '<path fill="#ffdc64" d="M20 3L26 14 38 16 29 25 31 37 20 31 9 37 11 25 2 16 14 14Z"/>',
  '<path fill="#ffb2ac" d="M20 9C30-6 38 10 31 16C47 21 35 35 26 29C23 44 7 36 12 26C-4 27 0 9 13 14C7 3 17 0 20 9Z"/><circle cx="20" cy="20" r="7" fill="#ffe183"/>',
  '<circle cx="20" cy="20" r="15" stroke="#987f61" fill="none"/><path d="M9 31L31 9" stroke="#987f61"/>'
 ];
 function toast(text){
  $('a-toast').textContent=text;$('a-toast').classList.add('visible');
  clearTimeout(timer);timer=setTimeout(()=>$('a-toast').classList.remove('visible'),2600);
 }
 let volatile=false;
 function persist(){
  if(!collection.write(store)){volatile=true;toast('浏览器未能保存，请导出书包留作备份')}
 }
 function setup(){
  if(renderer||env.flat)return;
  scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
  pivot=new T.Group();scene.add(pivot);
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.outputColorSpace=T.SRGBColorSpace;
  camera.position.set(0,.63,4);camera.lookAt(0,.028,0);
  scene.add(new T.HemisphereLight(0xfff7ef,0xffe5de,1.12));
  function light(x,y,z,c,w){const key=new T.DirectionalLight(c,w);key.position.set(x,y,z);scene.add(key)}
  light(-2,4,3,0xfff6ec,1.36);light(3,2,-2,0xfff9ed,1.38);light(-3,.5,-1,0xfff8f5,.75);
 }
 function frame(w,h,span,dpr){
  const height=span*Math.max(1,h/w);
  camera.top=height/2;camera.bottom=-camera.top;camera.right=height*w/h/2;camera.left=-camera.right;
  camera.updateProjectionMatrix();
  const rw=Math.round(w*dpr),rh=Math.round(h*dpr);
  if(canvas.width!==rw||canvas.height!==rh)renderer.setSize(rw,rh,false);
  renderer.render(scene,camera);
 }
 function thumb(b){
  if(env.flat){
   const body=Packing.bagArt(b).replace(/<\/?svg[^>]*>|<span[^>]*><\/span>/g,'');
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 290" fill="#fff7df" stroke="#684729" stroke-linejoin="round" stroke-width="4" style="--fabric:'+b.color+';--trim:'+b.accent+';--lining:'+b.trim+'">'+body+'</svg>';
   return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  const key=[b.shape,b.palette,b.art,b.charm,JSON.stringify(b.drawing)].join(',');
  if(cache.has(key))return cache.get(key);
  setup();
  const mini=BagModel.create(T,b);scene.add(mini);mini.rotation.y=-.26;pivot.visible=false;
  frame(164,164,1.36,1);
  const item=canvas.toDataURL();cache.set(key,item);BagModel.dispose(mini);pivot.visible=true;
  if(cache.size>80)cache.delete(cache.keys().next().value);
  return item;
 }
 function render(){
  if(!renderer||root.hidden||!canvas.clientWidth||!canvas.clientHeight)return;
  const useFit=tryOn&&!!fitting;
  if(model)model.visible=!useFit;
  if(fitting)fitting.group.visible=useFit;
  pivot.rotation.y=yaw;
  frame(canvas.clientWidth,canvas.clientHeight,useFit?1.83:1.57,Math.min(2,devicePixelRatio||1));
 }
 function animate(t){
  raf=0;
  if(root.hidden)return;
  if(tryOn&&fitting)fitting.pose(t/1000);
  if(spin&&drag===null){
   const u=Math.min(1,Math.max(0,(t-epoch)/1500));
   yaw=spin.start+Math.PI*2*(.5-.5*Math.cos(Math.PI*u));
   if(u===1)spin=0;
  }
  render();
  if(tryOn||spin)startFrame();
 }
 function startFrame(){if(!raf)raf=requestAnimationFrame(animate)}
 function switchMode(fit){
  tryOn=fit;yaw=fit?0:-.46;spin=0;
  $('a-object').setAttribute('aria-pressed',String(!fit));$('a-fit').setAttribute('aria-pressed',String(fit));
  if(fit&&!fitPromise){
   fitPromise=makeFitting(T,env).then(view=>{
    fitting=view;pivot.add(view.group);BagModel.wear(T,view.spine,draft);render();
   }).catch(()=>{fitPromise=null;switchMode(false);toast('试背暂时没能打开，可以直接骑车看看')});
  }
  render();if(fit)startFrame();
 }
 $('a-object').onclick=()=>switchMode(false);$('a-fit').onclick=()=>switchMode(true);
 canvas.onpointerdown=e=>{spin=0;drag={start:yaw,x:e.clientX,id:e.pointerId};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(e.pointerId===drag?.id){yaw=drag.start+(e.clientX-drag.x)*.014;render()}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.32:.32;render()}};
 $('a-rotate').onclick=()=>{epoch=performance.now();spin={start:yaw};startFrame()};
 new ResizeObserver(render).observe(canvas);
 function autoName(){return draft.name===bag().name&&store.selected<Shelf.fixed||draft.name===Shelf.palettes[draft.palette][0]+Shelf.art[draft.art]||draft.name==='我的小画包'}
 function choose(field,value){
  const b={...draft,[field]:value};
  if(field==='art'){
   if(draft.drawing&&keep()){populate();toast('画好的书包已经收在架子上啦')}
   delete b.drawing;
  }
  if(!b.drawing&&autoName())b.name=Shelf.palettes[b.palette][0]+Shelf.art[b.art];
  changes(Shelf.clean(b));
 }
 function options(field,data){
  for(const [value,name,art,fill] of data){
   const button=document.createElement('button');button.innerHTML=art;button.dataset.value=value;
   button.setAttribute('aria-label',name);button.title=name;button.onclick=()=>choose(field,value);
   if(fill)button.style.background=fill;
   $('a-'+field).append(button);
  }
 }
 options('shape',Shelf.shapes.map((name,k)=>[k,name,shapeIcon(k)+name]));
 options('palette',Shelf.palettes.map(([name,base,edge,trim],k)=>[k,name,'','linear-gradient(135deg,'+base+' 55%,'+edge+' 56% 80%,'+trim+' 81%)']));
 options('art',Object.entries(Shelf.art).map(([k,name])=>[k,name,Packing.patch(k)+name]));
 options('charm',Shelf.charms.map((name,k)=>[k,name,svg(charms[k])+name]));
 function nameWidth(){$('a-name').style.width=Math.max(4.5,Array.from($('a-name').value).length*1.04+.28)+'em'}
 $('a-name').oninput=()=>{draft={...draft,name:$('a-name').value};nameWidth();highlight()};
 $('a-name').onchange=()=>{$('a-name').value=draft.name=Shelf.clean(draft).name;nameWidth()};
 $('a-name').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()};
 function highlight(){
  const same=Shelf.key(draft)===Shelf.key(bag());
  Array.from($('a-list').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(same&&i===store.selected)));
  $('a-delete').hidden=!same||store.selected<Shelf.fixed;
 }
 function changes(b){
  draft={...b};$('a-name').value=b.name;nameWidth();
  root.style.setProperty('--halo',b.color+'b3');
  $('a-palette-name').textContent=Shelf.palettes[b.palette][0];
  $('a-draw').setAttribute('aria-pressed',String(!!b.drawing));$('a-draw').querySelector('span').textContent=b.drawing?'修改我的画':'自己画';
  for(const field of ['palette','art','shape','charm']){
   for(const btn of $('a-'+field).children)btn.setAttribute('aria-pressed',String(!(field==='art'&&b.drawing)&&btn.dataset.value===String(b[field])));
  }
  highlight();
  if(env.flat){canvas.style.background='url("'+thumb(b)+'") center / contain no-repeat';return}
  if(model)BagModel.dispose(model);
  model=BagModel.create(T,b);pivot.add(model);
  if(fitting)BagModel.wear(T,fitting.spine,b);
  spin=0;yaw=tryOn?0:-.46;render();
 }
 function select(index){
  store.selected=index;changes(bag());persist();
  const list=$('a-list'),item=list.children[index];
  if(item)list.scrollLeft=item.offsetLeft-list.firstElementChild.offsetLeft-(list.clientWidth-item.offsetWidth)/2;
 }
 function packLabel(){
  $('a-pack').textContent=packed()?'✓ 已整理好':packDraft?'继续整理':'整理书包';
  const p=host.provisions();
  root.querySelector('.pk-provisions')?.remove();
  root.querySelector('.a-buttons').before(Packing.provisionsRow(p,Packing.carried(store.packed,p)));
 }
 function populate(){
  $('a-list').replaceChildren();$('a-total').textContent=store.bags.length+' 只';
  store.bags.forEach((b,index)=>{
   const el=document.createElement('button'),pic=new Image(),caption=document.createElement('span');
   pic.src=thumb(b);pic.alt='';caption.textContent=b.name;el.title=b.name;el.append(pic,caption);
   el.onclick=()=>switchBag(index);$('a-list').append(el);
  });
  const info=Packing.info(store.day);
  $('a-day').textContent='第 '+store.day+' 个上学日  ·  '+info.weather+'  ·  '+info.lessons.join('、')+'课';
  packLabel();
  select(store.selected);
 }
 function keep(){
  const n=store.bags.length;
  Shelf.keep(store,draft);persist();
  return n<store.bags.length;
 }
 $('a-save').onclick=()=>{
  const fresh=keep();populate();
  if(!volatile)toast(fresh?'新书包放到架子上啦！':'这只已经在书包架上啦');
 };
 function switchBag(index){
  if(draft.drawing&&Shelf.key(draft)!==Shelf.key(bag())&&keep()){
   populate();toast('画好的书包已经收在架子上啦');
  }
  select(index);
 }
 $('a-next').onclick=()=>switchBag((store.selected+1)%store.bags.length);
 $('a-delete').onclick=()=>{
  if(confirm('要从书包架上移除「'+bag().name+'」吗？')&&Shelf.remove(store,store.selected))populate();
 };
 $('a-draw').onclick=()=>Doodle.open({drawing:draft.drawing||null,onDone(drawing){
  const name=autoName()?'我的小画包':draft.name;
  changes(Shelf.clean({...draft,name,drawing}));switchMode(false);toast('你的画缝好啦！');
 },onClose(){render()}});
 $('a-random').onclick=()=>{
  if(draft.drawing&&keep()){populate();toast('画好的书包已经收在架子上啦')}
  const pick=xs=>Math.floor(Math.random()*xs.length);
  const art=Object.keys(Shelf.art);
  changes(Shelf.clean({name:'',shape:pick(Shelf.shapes),art:art[pick(art)],palette:pick(Shelf.palettes),charm:pick(Shelf.charms)}));
 };
 $('a-files').onclick=()=>$('a-data').showModal();
 $('a-export').onclick=()=>{
  keep();populate();
  const el=document.createElement('a');el.download='小满的书包屋.json';
  el.href=URL.createObjectURL(new Blob([Shelf.encode(store)],{type:'application/json'}));el.click();
  setTimeout(()=>URL.revokeObjectURL(el.href),5000);$('a-data').close();
 };
 $('a-import').onclick=()=>$('a-upload').click();
 $('a-upload').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  $('a-data').close();e.target.value='';
  try{
   if(f.size>12e6)throw Error();
   const text=await f.text();
   const n=store.bags.length;
   if(!collection.merge(text))throw Error();
   store=collection.store();
   packDraft=null;
   populate();if(!volatile)toast('已添加 '+(store.bags.length-n)+' 只书包');
  }catch{toast('请选用书包屋导出的 JSON 文件')}
 };
 function close(to){
  keep();
  if(to!=='town'&&!host.canDepart(to))return;
  root.hidden=true;document.body.classList.remove('studio-active');leave(to)
 }
 $('a-use').onclick=()=>{
  keep();
  host.openKit({draft:!!packDraft,pack:()=>$('a-pack').click(),leave:()=>close('town')});
 };
 $('a-go').onclick=()=>close('school');$('a-ride').onclick=()=>close('ride');
 $('a-town').onclick=()=>close('town');
 $('a-pack').onclick=()=>{
  keep();populate();
  const provisions=host.provisions();
  Packing.open({bag:bag(),day:store.day,packed:store.packed,draft:packDraft,provisions,onSeal(items){
   const lunch=items.includes('lunch')&&provisions.meals.length>0;
   const water=items.includes('water')&&provisions.cups>0;
   if(!host.packProvisions(lunch,water,items))return false;
   packDraft=null;store.packed=items;persist();
  },onDone(){
   populate();
   if(!volatile)toast('收好啦！'+provisionsNote());
  },onClose(items){
   // Back/Escape keeps work in this page only. Only zipping changes the saved contents.
   const saved=Packing.carried(store.packed,host.provisions());
   const unchanged=items.length===saved.length&&items.every(id=>saved.includes(id));
   packDraft=unchanged?null:items;
   packLabel();render();
  }});
 };
 $('a-song').onclick=song;
 function show(){
  setup();root.hidden=false;document.body.classList.add('studio-active');root.scrollTop=0;
  spin=0;switchMode(false);populate();
  if(host.mode==='pack'){host.mode='studio';$('a-pack').click();}
 }
 function nextDay(){packDraft=null;store.day++;store.packed=[];persist()}
 const api={show,bag,thumb,packed,nextDay,provisionsNote,day:()=>store.day,
   packedNames:()=>packDraft?[]:store.packed.filter(id=>id!=='water'&&id!=='lunch'&&Object.hasOwn(Packing.labels,id)).map(id=>Packing.labels[id])};
 const stage=env.flat?null:window.makeRecess(env,api);
 $('a-stage-show').onclick=()=>{switchMode(false);stage(Shelf.clean(draft))};
 return api;
};
