// An isolated fitting room shares Three.js and the GLB buffer with the town.
// Only validated garment instructions are allowed back into the save.
window.makeFashionPortal=function({read,bag,bags,store,wear}){
  const closet=window.XiaomanCloset,actor=window.XiaomanCharacter;
  const panel=document.createElement('dialog');
  panel.id='fashion-panel';
  panel.setAttribute('aria-label','我的换装屋');
  document.body.append(panel);
  const runtime={XiaomanCharacter:{load:actor.loadBase,player:actor.player,
    fashionKey:actor.fashionKey,fashionKit:actor.fashionKit},XiaomanCloset:{...closet}};
  for(const name of ['THREE','BagModel','Shelf','makeGait','schoolExpression','Catalog','AtelierPrint'])runtime[name]=window[name];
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
  function save(session,next,added=[]){
    if(session!==active||!closet.valid(next)||!store(next,session.original,added))return false;
    session.original=structuredClone(next);
    return true;
  }
  const shelf=window.Shelf;
  function rack(){
    const all=bags(),included=window.Catalog.favorites.map(s=>s.look.bag);
    const items=[...all.slice(shelf.fixed).reverse(),...included,...all.slice(0,shelf.fixed)];
    return structuredClone([...new Map(items.map(b=>[shelf.key(b),b])).values()]);
  }
  async function importPreview(session){
    const file=await pickFile();
    if(!file||active!==session)return null;
    if(file.size>13*1024*1024)throw Error('请选择换装屋试玩版导出的搭配文件。');
    const incoming=closet.preview(await file.text());
    if(!incoming||!incoming.bags.length&&!incoming.closet.sets.length&&!incoming.closet.pieces.length)
      throw Error('没有读到有效的试玩搭配，请检查文件。');
    const next=structuredClone(session.original);
    let count=0;
    for(const kind of ['sets','pieces']){
      const key=row=>JSON.stringify(kind==='sets'?closet.design(row.design):[row.slot,row.piece]);
      const seen=new Set(next[kind].map(key));
      for(const row of incoming.closet[kind]){
        const id=key(row);
        if(!seen.has(id)){seen.add(id);next[kind].push(row);count++}
      }
    }
    const known=new Set(bags().map(shelf.key));
    const added=incoming.bags.filter(b=>!known.has(shelf.key(b)));
    if(!count&&!added.length)throw Error('没有新搭配，衣橱保持原样。');
    if(!closet.valid(next))throw Error('衣橱放不下这些搭配了，请先整理一下。');
    if(!save(session,next,added))throw Error('保存失败，请检查浏览器空间，重新打开衣橱再试。');
    return {closet:next,added:added.length};
  }
  function open(choice,back){
    if(active)return;
    const frame=document.createElement('iframe');
    frame.id='fashion-frame';frame.title=`${TownPlayer.name}的换装屋`;
    const session=active={frame,back,original:structuredClone(read())};
    frame.schoolFashion={
      runtime,bag:()=>structuredClone(bag()),bags:rack,
      addBag(data){
        try{return save(session,session.original,[shelf.clean(structuredClone(data))])}catch{return false}
      },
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
