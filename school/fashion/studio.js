(async function(){
'use strict';
const $=id=>document.getElementById(id),{groups,sets,palette,hairPalette}=Catalog,{patterns,fabric,ink}=AtelierPrint;
const svg=id=>'<svg aria-hidden="true"><use href="#ic-'+id+'"/></svg>';
const tick='<i class="tick">'+svg('check')+'</i>';
const is=(b,on)=>b.setAttribute('aria-pressed',String(!!on));
const clone=obj=>JSON.parse(JSON.stringify(obj));
const host=window.frameElement.schoolFashion;
const {design,valid,validName,limits,empty}=XiaomanCloset;
const original=host.read();
let closet=valid(original.closet)?clone(original.closet):empty();
let stage,closed=false,timer,thumbnailFrame;
const pictures=new Map();
window.releaseFashion=()=>{
  closed=true;clearTimeout(timer);cancelAnimationFrame(thumbnailFrame);
  pictures.clear();stage?.dispose();
};
$('exit').onclick=$('cancelLoad').onclick=()=>host.close();
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!document.querySelector('dialog[open]')){
    event.preventDefault();host.close();
  }
});
const icons={
  hair:'<path fill="#794332" d="M8 12a6 6 0 1 1 5-6 17 17 0 0 1 12 0 6 6 0 1 1 5 7c8 19-6 19-11 19S0 31 8 12Z"/><ellipse fill="#ffcb9e" cx="19" cy="21" rx="11" ry="10"/><path fill="#794332" d="M7 19q10 1 13-8 4 8 12 8l-2-7-12-4-9 4"/><path d="M14 21v1m10-1v1m-7 4q2 2 4 0" stroke="#6f3c2c" stroke-width="2" fill="none"/><path d="m8 9 3 6m-5-1 7-3" stroke="#ffce49" stroke-width="3"/>',
  top:'<path fill="#ff8e89" stroke="#c65e51" stroke-width="1.5" d="M13 6 5 9l-4 9 7 4 2-3-1 13h20l-1-13 2 3 7-4-4-9-8-3q-6 8-12 0Z"/><path d="M14 6q5 8 10 0" stroke="#fff3d7" stroke-width="3" fill="none"/><path d="M19 18c-6-7-10 2 0 7 10-5 6-14 0-7Z" fill="#fff4e5"/>',
  pants:'<path d="M10 5h18l4 28H21l-2-16-2 16H6Z" fill="#75abcf" stroke="#487693" stroke-width="1.5"/><path d="M10 10h18M7 29h9m6 0h9" stroke="#e1f3fa" stroke-width="3"/><circle cx="19" cy="7" r="1.6" fill="#ffd567"/>',
  skirt:'<path fill="#bd9adc" stroke="#8763ae" stroke-width="1.5" d="M11 6h16l1 6 7 16Q20 36 3 28l7-16Z"/><path fill="none" stroke="#fceeff" stroke-width="2" d="M10 12h18M15 13l-4 17m11-17 5 17"/><path d="M18 8q-10-9-5 4l5-2q11 6 5-5Z" fill="#ffc76e"/>',
  shoes:'<path d="m6 9 12 2q3 8 13 10 5 0 5 8L3 29 4 13Z" stroke="#bf783a" stroke-width="1.4" fill="#ffc95b"/><path d="M4 26h31v4H4Zm11-8 4-3m0 6 4-3" stroke="#fff6db" stroke-width="3"/><path d="m5 19 6 2" stroke="#dc7452" stroke-width="3"/>'
};
let tab='top',channel='color',look=design(original.design)||design(sets[0]),past=[],future=[],memory={},typeCache={};
const slot=()=>tab==='pants'||tab==='skirt'?'bottom':tab;
const item=()=>look[slot()];
const lower=id=>Object.hasOwn(groups.pants[1],id)?'pants':'skirt';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const looks=sets.concat(Catalog.mixes);
const preset=()=>looks.findIndex(set=>['top','hair','bottom','shoes'].every(k=>same(set[k],look[k])));
const pieceName=(k,p)=>groups[k==='bottom'?lower(p.id):k][1][p.id];
const pretty=()=>closet.sets.find(row=>same(row.design,look))?.name||looks[preset()]?.title||'我的搭配';

// If WebGL is unavailable, the same catalog and fabric editor remain usable.
function swatchStage(){
  const canvas=$('stage');
  document.body.classList.add('flat');
  const cards=[],previews={};
  const forms={
    shorts:'M9 5H29L33 24L21 25L19 16L17 25L5 24Z',
    bloomers:'M10 5H28Q38 25 29 29H21L19 18L17 29H9Q0 25 10 5Z',
    boots:'M9 4H24L25 21Q34 21 34 27V31H7Z',
    mary:'M3 18L8 16Q12 23 20 20L27 19Q35 20 35 29H3Z'
  };
  const trims={
    puff:'M5 16L11 18M33 16L27 18M15 9L19 14L23 9M11 26H27',
    sport:'M19 11V31M11 14L19 18L27 14',
    hoodie:'M13 11L15 15M25 11L23 15M13 26L15 22H23L25 26',
    sailor:'M11 9L19 19L27 9M16 22L19 18L22 22M11 28H27',
    cardigan:'M12 7L19 16L26 7M19 16V31M11 22H15M23 22H27',
    frog:'M15 9L24 17V31M21 17H27M21 23H27',
    jeans:'M9 10H29M8 29H16M22 29H30',shorts:'M9 9H29M7 21H15M23 21H31',
    bloomers:'M10 11H28M7 23H14M24 23H31',
    ruffle:'M9 16Q19 20 29 16M6 23Q19 28 32 23',
    pleats:'M10 12H28M14 13L10 29M19 13V30M24 13L28 29',
    bow:'M10 12H28M12 14L19 10L26 14V7L19 10L12 7Z',
    boots:'M10 9H23M8 27H33',mary:'M12 15L17 22M5 26H33',
    canvas:'M6 15L13 16M16 18L19 16M20 21L23 19M4 26H34',
    sport:'M7 14L20 22L27 21M4 26H34'
  };
  function sample(data,w,h,theta,k){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d');
    ctx.scale(w/280,h/220);
    const fields=k?[k]:['hair','top','bottom','shoes'];
    fields.forEach((key,i)=>{
      const piece=data[key],type=key==='bottom'?lower(piece.id):key;
      const print=key==='hair'?piece.accent:piece.color;
      const pattern=ctx.createPattern(fabric(print,piece.accent,piece.pattern,piece.paint),'repeat');
      pattern.setTransform(new DOMMatrix().scale(.078*piece.size));
      ctx.save();
      ctx.translate(k?140:70+i%2*140,k?110:45+110*Math.floor(i/2));
      ctx.scale(k?5.8:2.1,k?5.8:2.1);ctx.translate(-19,-19);
      ctx.lineCap='round';ctx.lineJoin='round';
      function draw(path,fill){
        const shape=new Path2D(path);
        ctx.fillStyle=fill;ctx.fill(shape);ctx.strokeStyle='#77452f66';ctx.lineWidth=.65;ctx.stroke(shape);
      }
      if(key==='hair'){
        const id=piece.id;
        draw('M5 31V19C5 1 33 1 33 19V31Q19 35 5 31',piece.color);
        draw('M8 20Q17 19 20 12Q23 18 30 20C30 35 8 35 8 20','#ffdab8');
        ctx.strokeStyle='#674033';ctx.lineWidth=1.65;
        ctx.stroke(new Path2D('M14 22V23M24 22V23M18 26Q19 27 20 26'));
        if(id==='beret')draw('M4 15Q2 7 25 3Q35 1 34 10L5 17Z',pattern);
        if(id==='pony')draw('M21 8C24 -1 36 1 34 14Q34 19 38 19Q33 23 30 15L27 8',piece.color);
        if(id==='bow')draw('M19 8Q5 -2 10 13L19 9Q31 17 28 3Z',pattern);
        for(const side of [-1,1]){
          ctx.save();ctx.translate(19,0);ctx.scale(side,1);
          if(id==='braids')draw('M11 20Q18 19 15 25Q18 28 14 32L10 32Q7 28 11 25Q8 23 11 20',piece.color);
          if(id==='buns')draw('M7 10C4 -1 20 0 17 11Q15 17 7 10',piece.color);
          if(id==='buns'||id==='braids'||(id==='bob'&&side>0)||(id==='pony'&&side>0)){
            ctx.translate(11,id==='braids'?30:id==='pony'?7:12);
            draw('M0 0Q-7 -7 -5 3L0 1Q6 5 5 -3Z',pattern);
          }
          ctx.restore();
        }
      }else{
        draw(forms[piece.id]||icons[type].match(/d="([^"]+)"/)[1],pattern);
        ctx.lineWidth=2.2;ctx.strokeStyle=piece.accent;ctx.stroke(new Path2D(trims[piece.id]));
      }
      ctx.restore();
      if(!k){
        ctx.fillStyle='#5d3d32';ctx.font='bold 15px sans-serif';ctx.textAlign='center';
        ctx.fillText(pieceName(key,piece),70+i%2*140,97+110*Math.floor(i/2));
      }
    });
    return c.toDataURL();
  }
  for(const set of looks)cards.push(sample(set,280,220));
  for(const [name,[,choices]] of Object.entries(groups)){
    const k=name==='pants'||name==='skirt'?'bottom':name;
    for(const id of Object.keys(choices)){
      const set=sets.find(v=>v[k].id===id)||sets[0];
      previews[k+id]=sample(set,165,132,0,k);
    }
  }
  const mirror=document.createElement('img');mirror.className='swatch-sheet';mirror.alt='小满的搭配小样';
  canvas.replaceWith(mirror);
  return {cards,previews,sample,apply(data){mirror.src=sample(data,560,440);},run(){},dispose(){},front(){}};
}
try{
  const canvas=$('stage');
  if(!canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})){
    stage=swatchStage();
  }else{
    stage=await createFittingStage(canvas,host.bag());
    if(closed){stage.dispose();return;}
    await stage.prepare(i=>$('load').querySelector('progress').value=i);
  }
}catch(e){
  if(closed)return;
  stage?.dispose();
  console.warn('换用平面衣料小样',e);
  stage=swatchStage();
}
if(closed)return;
stage.apply(look);

const notify=(text)=>{clearTimeout(timer);$('toast').textContent=text;timer=setTimeout(()=>$('toast').textContent='',2200);};
const active=()=>{if(slot()==='bottom')tab=lower(look.bottom.id);};
function remember(){
  for(const k of ['hair','top','bottom','shoes']){
    const piece=look[k];
    (memory[k]??={})[piece.id]=clone(piece);
    if(k==='bottom')typeCache[lower(piece.id)]=piece.id;
  }
}
function shape(id,k=slot()){
  const p=memory[k]?.[id]||sets.find(s=>s[k].id===id)?.[k]||{...look[k],id};
  return clone(p);
}
function snapshot(){past.push(clone(look));if(past.length>48)past.shift();future=[];}
function change(fn,refresh=true){
  const before=clone(look);fn();
  if(!same(look,before)){
    past.push(before);if(past.length>48)past.shift();future=[];
    remember();stage.apply(look);
  }
  if(refresh)paint();
}
function restore(src,dest){
  if(!src.length)return;
  dest.push(clone(look));look=src.pop();active();remember();stage.apply(look);paint();
}
function choose(set){
  change(()=>{look=design(set);active();channel='color';});
  stage.front();
}
function colorButton(c,selected){
  return '<button class="swatch" style="background:'+c+'" data-color="'+c+'" aria-label="颜色 '+c+'" aria-pressed="'+selected+'">'+svg('check')+'</button>';
}
$('tabs').innerHTML=Object.entries(groups).map(([k,[name]])=>'<button data-tab="'+k+'"><svg aria-hidden="true" viewBox="0 0 38 38">'+icons[k]+'</svg>'+name+'</button>').join('');
$('setlist').innerHTML=sets.map((s,i)=>'<button data-set="'+i+'" style="--tint:'+s.tint+'"><img src="'+stage.cards[i]+'" alt=""><span class="desc">'+s.title+'<span class="chips">'+[s.top.color,s.bottom.color,s.shoes.color].map(c=>'<i style="background:'+c+'"></i>').join('')+'</span></span>'+tick+'</button>').join('');
function paint(){
  const name=pretty(),p=item(),index=preset();
  $('label').textContent=name;
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  for(const b of $('tabs').children)is(b,b.dataset.tab===tab);
  for(const b of $('setlist').children)is(b,+b.dataset.set===index);
  if($('pieces').dataset.group!==tab){
    $('pieces').dataset.group=tab;
    $('pieces').innerHTML=Object.entries(groups[tab][1]).map(([id,label])=>
      '<button data-piece="'+id+'"><img alt="" src="'+stage.previews[slot()+id]+'"><span>'+label+'</span>'+tick+'</button>').join('');
  }
  for(const b of $('pieces').children)is(b,b.dataset.piece===p.id);
  const h=tab==='hair',dyes=h&&channel==='color'?hairPalette:palette;
  $('coltitle').textContent='选颜色';
  $('printtitle').textContent=h?'发饰图案':'选图案';
  for(const b of $('channel').children){
    const main=b.dataset.channel==='color';b.textContent=h?(main?'发色':'发饰'):(main?'主色':'细节');
    is(b,b.dataset.channel===channel);
  }
  const value=p[channel],special=!dyes.includes(value);
  $('colors').innerHTML=dyes.map(c=>colorButton(c,c===value)).join('')+'<label title="自选颜色" id="custom" '+(special?'class="active" style="background:'+value+'"':'')+'><input type="color" value="'+value+'" aria-label="自选颜色"></label>';
  refreshFabric();
}
function refreshFabric(){
  const p=item();
  $('size').value=Math.round(p.size*100);
  $('size').disabled=p.pattern==='plain';
  const bar=$('pattern');bar.replaceChildren();
  for(const [k,label] of Object.entries(patterns)){
    const b=document.createElement('button');b.dataset.pattern=k;is(b,k===p.pattern);
    if(k==='paint'&&!p.paint)b.innerHTML='<span class="drawtile">'+svg('pencil')+'</span>';
    else {
      const tone=tab==='hair'?p.accent:p.color;
      const alt=p.accent;
      const tile=fabric(tone,alt,k,p.paint);
      if(k==='plain'){const ctx=tile.getContext('2d');ctx.fillStyle='#ffffff30';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(256,0);ctx.lineTo(0,256);ctx.fill();}
      b.append(tile);
    }
    b.append(label);bar.append(b);
  }
}
$('tabs').onclick=e=>{
  const next=e.target.closest('[data-tab]')?.dataset.tab;if(!next)return;
  tab=next;channel='color';
  if(slot()==='bottom'&&tab!==lower(look.bottom.id)){
    const id=typeCache[tab]||Object.keys(groups[tab][1])[0];
    change(()=>look.bottom=shape(id));
  }else paint();
};
$('pieces').onclick=e=>{
  const id=e.target.closest('[data-piece]')?.dataset.piece;if(!id||item().id===id)return;
  change(()=>look[slot()]=shape(id));
};
$('seeAll').onclick=$('pickSet').onclick=()=>{
  $('trysets').innerHTML=looks.map((s,i)=>'<button data-set="'+i+'" style="background:'+s.tint+'" aria-pressed="'+(preset()===i)+'"><img alt="" src="'+stage.cards[i]+'">'+s.title+tick+'</button>').join('');
  $('choose').showModal();
};
$('trysets').onclick=$('setlist').onclick=e=>{
  const i=e.target.closest('[data-set]')?.dataset.set;
  if(i===undefined)return;
  choose(looks[+i]);$('choose').close();if(innerWidth<=760)window.scrollTo({top:0,behavior:'smooth'});
};
$('channel').onclick=e=>{if(e.target.dataset.channel){channel=e.target.dataset.channel;paint();}};
$('colors').onclick=e=>{
  const value=e.target.closest('[data-color]')?.dataset.color;
  if(value)change(()=>item()[channel]=value);
};
let pendingInput=null;
function liveInput(e,prop,value){
  if(e.target.tagName!=='INPUT')return;
  if(pendingInput!==e.target){snapshot();pendingInput=e.target;}
  item()[prop]=value;remember();stage.apply(look);
  $('label').textContent=pretty();$('undo').disabled=false;$('redo').disabled=true;
  for(const b of $('setlist').children)is(b,+b.dataset.set===preset());
  if(prop!=='size'){
    for(const b of $('colors').querySelectorAll('button'))is(b,false);
    $('custom').style.background=value;$('custom').classList.add('active');refreshFabric();
  }
}
$('colors').oninput=e=>liveInput(e,channel,e.target.value);
$('size').oninput=e=>liveInput(e,'size',Number(e.target.value)/100);
$('colors').onchange=$('size').onchange=()=>{pendingInput=null;paint();};
$('pattern').onclick=e=>{
  const k=e.target.closest('button')?.dataset.pattern;if(!k)return;
  if(k==='paint')draw();else change(()=>item().pattern=k);
};
$('undo').onclick=()=>restore(past,future);$('redo').onclick=()=>restore(future,past);
const pick=list=>list[Math.floor(Math.random()*list.length)];
$('random').onclick=()=>{
  const get=k=>clone(pick(sets)[k]);
  choose({hair:get('hair'),top:get('top'),bottom:get('bottom'),shoes:get('shoes')});
  if(innerWidth<=760)window.scrollTo({top:0,behavior:'smooth'});
};
function pauseButton(stop){
  $('pause').innerHTML=svg(stop?'play':'pause');$('pause').setAttribute('aria-label',stop?'继续':'暂停');
}
document.querySelector('.actions').onclick=e=>{
  const act=e.target.closest('button')?.dataset.act;if(!act)return;
  stage.motion(act);pauseButton(false);
  for(const b of document.querySelectorAll('[data-act]'))is(b,b.dataset.act===act);
};
$('pause').onclick=()=>pauseButton(stage.pause());
$('bag').onclick=()=>is($('bag'),stage.toggleBag());
$('spin').onclick=()=>stage.turn();
$('zoom').onclick=()=>is($('zoom'),stage.zoom());
$('photo').onclick=()=>{
  const a=document.createElement('a');a.href=stage.capture(1120,1370);
  a.download='小满的穿搭·'+pretty()+'.png';a.click();
  notify('已拍下这一刻，可用作透明贴纸');
};
// The current outfit is a draft. Only an explicit wear action changes the town.
let shelf='sets',page=0,category='sets',renaming=null;
const pageSize=6;
function counter(){
  const count=closet.pieces.length+closet.sets.length;
  $('count').hidden=!count;$('count').textContent=count;
}
function wear(data){
  const outfit=design(data);
  if(outfit&&host.wear(outfit))return;
  const message='没有穿好，请检查存档空间，再试一次。';
  if($('saved').open)$('note').textContent=message;else notify(message);
}
$('wear').onclick=()=>wear(look);
function persist(next,message){
  if(!valid(next)){message.textContent='衣橱装满了，先移除一些旧收藏吧。';return false;}
  if(!host.save(next)){message.textContent='没能保存，请检查存档空间。';return false;}
  closet=next;counter();$('label').textContent=pretty();return true;
}
function matched(kind){
  return closet[kind].findIndex(row=>kind==='sets'?same(row.design,look):row.slot===slot()&&same(row.piece,item()));
}
function changeCategory(kind){
  category=kind;
  for(const b of $('what').children)is(b,b.dataset.collect===kind);
  const found=matched(kind);
  $('collectName').value=closet[kind][found]?.name||(kind==='pieces'?pieceName(slot(),item()):
    pretty()==='我的搭配'?'我的搭配 '+(closet.sets.length+1):pretty());
  $('confirmSave').textContent=found===-1?'确认收藏':'保存名字';
  $('result').textContent=found===-1?'最多 12 个字':'已收藏，可以改名';
}
function miniature(data,k){
  const key=k?k+JSON.stringify(data[k])+(k==='shoes'?data.bottom.id:''):JSON.stringify(data);
  if(!pictures.has(key)){
    const presetIndex=k?-1:looks.findIndex(set=>['hair','top','bottom','shoes'].every(id=>same(set[id],data[id])));
    if(pictures.size>=18)pictures.delete(pictures.keys().next().value);
    pictures.set(key,presetIndex>=0?stage.cards[presetIndex]:
      stage.sample(data,k?280:236,k?210:270,-.17,k));
  }
  return pictures.get(key);
}
$('save').onclick=()=>{
  renaming=null;$('what').hidden=false;$('collectTitle').textContent='收藏到我的衣橱';
  const [whole,single]=$('what').children;
  single.querySelector('span').textContent=pieceName(slot(),item());
  whole.querySelector('img').src=miniature(look,null);
  single.querySelector('img').src=miniature(look,slot());
  changeCategory('sets');$('collect').showModal();
};
$('what').onclick=e=>{
  const kind=e.target.closest('[data-collect]')?.dataset.collect;
  if(kind&&kind!==category)changeCategory(kind);
};
$('collectName').onfocus=e=>e.target.select();
$('saveForm').onsubmit=e=>{
  e.preventDefault();
  const name=$('collectName').value.trim();
  if(!validName(name)){$('result').textContent='取 1 到 12 个字的名字，请避开尖括号。';return;}
  const next=clone(closet),items=next[category];
  const found=renaming??matched(category);
  if(found!==-1)items[found].name=name;
  else{
    if(items.length>=limits[category]){$('result').textContent='收藏已满，请先移除旧收藏。';return;}
    items.unshift(category==='pieces'?{name,slot:slot(),piece:clone(item())}:{name,design:design(look)});
  }
  if(!persist(next,$('result')))return;
  $('collect').close();shelf=category;
  if(renaming!==null)savedList();
  else notify(found===-1?'已收藏到「我的衣橱」':'名字已保存');
};
function outfit(row){
  return row.design||{...look,[row.slot]:row.piece};
}
function savedList(){
  const rows=closet[shelf],list=$('savedlist');
  const total=Math.max(1,Math.ceil(rows.length/pageSize));
  page=Math.max(0,Math.min(total-1,page));
  for(const b of document.querySelectorAll('[data-shelf]')){
    const k=b.dataset.shelf;
    is(b,k===shelf);b.textContent=(k==='sets'?'整套 ':'单件 ')+closet[k].length;
  }
  $('pages').hidden=total<=1;
  $('pageNum').textContent=(page+1)+' / '+total;
  $('prevPage').disabled=page===0;$('nextPage').disabled=page===total-1;
  $('note').textContent='先在试玩版的「我的衣橱」里导出搭配文件，再来这里导入。';
  list.replaceChildren();cancelAnimationFrame(thumbnailFrame);
  if(!rows.length){
    const tip=document.createElement('p');
    tip.textContent=shelf==='sets'?'挑一套喜欢的搭配，点「收藏」放进来吧。':'选好发型、上衣、裤裙或鞋子，点「收藏」再选单件。';
    list.append(tip);
  }
  const queue=[];
  for(let i=page*pageSize;i<Math.min((page+1)*pageSize,rows.length);i++){
    const row=rows[i],article=document.createElement('article');
    article.innerHTML='<button data-get="'+i+'"><img alt=""><span></span><b>试穿编辑</b></button>'+
      '<button data-wear="'+i+'">穿回小镇</button><div><button data-rename="'+i+'">改名</button>'+
      '<button data-delete="'+i+'">移除</button></div>';
    article.querySelector('span').textContent=row.name;
    list.append(article);queue.push([article.querySelector('img'),row]);
  }
  function thumbnail(){
    if(closed||!queue.length||!$('saved').open)return;
    const [img,row]=queue.shift();
    img.src=miniature(outfit(row),row.slot||null);
    if(queue.length)thumbnailFrame=requestAnimationFrame(thumbnail);
  }
  thumbnailFrame=requestAnimationFrame(thumbnail);
}
$('album').onclick=()=>{
  if(!closet[shelf].length)shelf=closet.sets.length||!closet.pieces.length?'sets':'pieces';
  page=0;savedList();$('saved').showModal();
};
$('saved').onclose=()=>cancelAnimationFrame(thumbnailFrame);
for(const b of document.querySelectorAll('[data-shelf]'))b.onclick=()=>{shelf=b.dataset.shelf;page=0;savedList();};
$('prevPage').onclick=()=>{page--;savedList();};
$('nextPage').onclick=()=>{page++;savedList();};
$('savedlist').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const [action,index]=Object.entries(b.dataset)[0],row=closet[shelf][+index];
  if(!row)return;
  if(action==='get'){
    if(row.slot)tab=row.slot==='bottom'?lower(row.piece.id):row.slot;
    choose(outfit(row));$('saved').close();window.scrollTo({top:0});
  }
  if(action==='wear')wear(outfit(row));
  if(action==='rename'){
    renaming=+index;category=shelf;$('what').hidden=true;
    $('collectTitle').textContent='给收藏改名字';$('collectName').value=row.name;
    $('confirmSave').textContent='保存名字';$('result').textContent='最多 12 个字';
    $('collect').showModal();$('collectName').focus();
  }
  if(action==='delete'){
    if(b.textContent!=='确认移除'){b.textContent='确认移除';return;}
    const next=clone(closet);next[shelf].splice(+index,1);
    if(persist(next,$('note')))savedList();
  }
};
$('importPreview').onclick=async()=>{
  $('importPreview').disabled=true;
  try{
    const next=await host.importPreview();
    if(closed||!next)return;
    if(!valid(next))throw Error('没有读到搭配，请选择试玩版导出的文件。');
    closet=clone(next);counter();shelf='sets';page=0;savedList();
    $('label').textContent=pretty();$('note').textContent='导入完成！点一套试穿吧。';
  }catch(error){$('note').textContent=error.message||'导入失败，请重试。';}
  finally{$('importPreview').disabled=false;}
};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
// A small stamp editor. Composite the transparent motif over the current cloth.
const board=$('board'),ctx=board.getContext('2d');
let remaining=limits.points,strokes=[],pen='#e24351',weight=15,pointer;
function redraw(){
  remaining=limits.points-strokes.reduce((n,s)=>n+s.points.length,0);
  $('inkhint').textContent=remaining===0||strokes.length>=limits.strokes?'已画满，可以撤销或印上去':'左边画一笔，右边看花布';
  ctx.clearRect(0,0,256,256);ink(ctx,strokes);
  const p=item(),tone=tab==='hair'?p.accent:p.color;
  board.style.backgroundColor=tone;
  $('tile').style.backgroundImage='url('+fabric(tone,p.accent,'paint',strokes).toDataURL()+')';
  $('apply').disabled=!strokes.length;$('back').disabled=!strokes.length;
}
const pens=['#fffae5','#f8bb2e','#e24351','#f499bc','#b574dd','#529ce2','#429670','#563230'];
function brushes(){
  $('inks').innerHTML=pens.map(c=>colorButton(c,c===pen)).join('');
  is($('eraser'),pen==='eraser');
  for(const b of $('pen').querySelectorAll('[data-weight]'))is(b,Number(b.dataset.weight)===weight);
}
function draw(){
  strokes=clone(item().paint||[]);pen='#e24351';pointer=null;
  brushes();redraw();$('draw').showModal();
}
function point(e){
  const rect=board.getBoundingClientRect();
  return [e.clientX-rect.left,e.clientY-rect.top].map((c,i)=>Math.max(0,Math.min(256,Math.round(c*256/(i?rect.height:rect.width)))));
}
board.onpointerdown=e=>{
  if(!e.isPrimary||e.button||remaining<=0||strokes.length>=limits.strokes)return;
  board.setPointerCapture(e.pointerId);pointer=e.pointerId;
  strokes.push({pen,weight,points:[point(e)]});redraw();
};
board.onpointermove=e=>{
  if(e.pointerId!==pointer||remaining<=0||!strokes.length)return;
  const points=strokes.at(-1).points;
  for(const event of [...(e.getCoalescedEvents?.()||[]),e]){
    const pos=point(event);
    if(!same(points.at(-1),pos)){points.push(pos);if(!--remaining)break;}
  }
  redraw();
};
board.onlostpointercapture=()=>pointer=null;
$('inks').onclick=e=>{const color=e.target.closest('[data-color]')?.dataset.color;if(color){pen=color;brushes();}};
$('pen').onclick=e=>{if(e.target.dataset.weight){weight=Number(e.target.dataset.weight);brushes();}};
$('eraser').onclick=()=>{pen=pen==='eraser'?pens[2]:'eraser';brushes();};
$('back').onclick=()=>{strokes.pop();redraw();};$('clear').onclick=()=>{strokes=[];redraw();};
$('apply').onclick=()=>{
  if(!strokes.length)return;
  change(()=>{item().pattern='paint';item().paint=clone(strokes);});$('draw').close();
};
remember();counter();paint();stage.run();$('load').hidden=true;document.body.dataset.ready='yes';
window.fitting={stage,get look(){return clone(look);}};
})();
