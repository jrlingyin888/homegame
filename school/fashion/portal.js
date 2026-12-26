// An isolated fitting room shares Three.js and the GLB buffer with the town.
// Only validated garment instructions are allowed back into the save.
window.makeFashionPortal=function({read,bag,store,wear}){
  const closet=window.XiaomanCloset,actor=window.XiaomanCharacter;
  const panel=document.createElement('dialog');
  panel.id='fashion-panel';
  panel.setAttribute('aria-label','小满的换装屋');
  document.body.append(panel);
  const runtime={XiaomanCharacter:{load:actor.loadBase,player:actor.player},XiaomanCloset:{...closet}};
  for(const name of ['THREE','BagModel','Shelf','makeGait','schoolExpression','makeKit','sewHair','sewTop',
      'sewBottom','sewShoes','Catalog','AtelierPrint'])runtime[name]=window[name];
  // Normalize data crossing the iframe boundary before checks on plain records.
  for(const fn of ['design','valid','validPiece','validDesign']){
    runtime.XiaomanCloset[fn]=(...args)=>closet[fn](...structuredClone(args));
  }
  let active;
  function leave(session,worn){
    if(active!==session)return;
    active=null;
    const frame=session.frame;
    try{frame.contentWindow?.releaseFashion?.();}
    finally{
      frame.remove();panel.close();
      if(!worn)session.back();
      else document.getElementById('town-outfit').focus({preventScroll:true});
    }
  }
  function pickFile(){
    const input=document.createElement('input');
    input.type='file';input.accept='.json,application/json';
    return new Promise(resolve=>{
      input.onchange=()=>resolve(input.files?.[0]||null);
      input.oncancel=()=>resolve(null);
      input.click();
    });
  }
  function save(session,next){
    if(session!==active||!closet.valid(next)||!store(next,session.original))return false;
    session.original=structuredClone(next);
    return true;
  }
  async function importPreview(session){
    const file=await pickFile();
    if(!file||active!==session)return null;
    if(file.size>6*1024*1024)throw Error('请选择换装屋试玩版导出的搭配文件。');
    const incoming=closet.fromPreview(await file.text());
    if(!incoming?.sets.length)throw Error('没有读到有效的试玩搭配，请检查文件。');
    const next=structuredClone(session.original);
    const seen=new Set(next.sets.map(s=>JSON.stringify(closet.design(s.design))));
    for(const item of incoming.sets){
      const key=JSON.stringify(item.design);
      if(seen.has(key))continue;
      seen.add(key);next.sets.push(item);
    }
    if(session.original.sets.length===next.sets.length)throw Error('没有新搭配，衣橱保持原样。');
    if(!closet.valid(next))throw Error('衣橱放不下这些搭配了，请先整理一下。');
    if(!save(session,next))throw Error('保存失败，请检查浏览器空间，重新打开衣橱再试。');
    return next;
  }
  function open(choice,back){
    if(active)return;
    const frame=document.createElement('iframe');
    frame.id='fashion-frame';frame.title='小满的换装屋';
    const session=active={frame,back,original:structuredClone(read())};
    frame.schoolFashion={
      runtime,bag,
      read:()=>structuredClone({design:choice.design||null,closet:session.original}),
      save:data=>save(session,structuredClone(data)),
      importPreview:()=>importPreview(session),
      wear(data){
        const design=closet.design(structuredClone(data));
        if(session!==active||!design||!wear({...choice,design}))return false;
        leave(session,true);return true;
      },
      close:()=>leave(session,false)
    };
    const source=document.getElementById('fashion-source');
    if(source)frame.srcdoc=JSON.parse(source.textContent);
    else frame.src='school/fashion/index.html';
    panel.showModal();panel.append(frame);frame.focus();
  }
  panel.oncancel=e=>{e.preventDefault();if(active)leave(active,false);};
  return {open};
};
