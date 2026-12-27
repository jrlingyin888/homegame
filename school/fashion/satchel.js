// The schoolbag shelf belongs to the town. Keep drafts inside this dialog
// and pass a complete copy, including the drawing, to the outfit editor.
(function(){
  'use strict';
  window.makeSatchel=function makeSatchel({host,stage,change,read,notify}){
    const $=id=>document.getElementById(id);
    const icon=name=>'<svg aria-hidden="true"><use href="#ic-'+name+'"/></svg>';
    const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
    const panel=$('backpacks');
    panel.innerHTML=`
      <div class="satchel-row">
        <h2>我的书包 <span id="bagCount"></span></h2>
        <button id="unpack">${icon('x')}取下书包</button>
      </div>
      <div id="bags" role="group" aria-label="试背书包"></div>
      <div class="satchel-row">
        <button id="newBag">${icon('pencil')}设计书包</button>
        <div id="bagPages">
          <button id="prevBag" aria-label="上一页书包">${arrow}</button>
          <span role="status"></span>
          <button id="nextBag" aria-label="下一页书包">${arrow}</button>
        </div>
      </div>`;
    const dialog=document.createElement('dialog');
    dialog.id='designer';dialog.setAttribute('aria-labelledby','bagTitle');
    dialog.innerHTML=`
      <div class="satchel-row">
        <h2 id="bagTitle">设计我的书包</h2>
        <button data-close aria-label="关闭书包设计">${icon('x')}</button>
      </div>
      <div class="satchel-work">
        <div class="satchel-view">
          <img id="bagPic" alt="书包预览">
          <button id="paintbag">${icon('pencil')}<span>画一枚布贴</span></button>
        </div>
        <div id="bagOptions"></div>
      </div>
      <form id="bagForm">
        <input id="bagName" aria-label="书包名字" aria-describedby="bagNote" placeholder="给书包取个名字" autocomplete="off" required>
        <button type="submit" class="primary">保存并背上</button>
      </form>
      <p id="bagNote" role="status"></p>`;
    document.body.append(dialog);
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();

    const pictures=new Map(),pageSize=6;
    let bags=[],page=0,currentKey;
    function thumbnail(bag,key){
      if(!pictures.has(key)){
        if(pictures.size>=pageSize*4)pictures.delete(pictures.keys().next().value);
        pictures.set(key,stage.bagPicture(bag));
      }
      return pictures.get(key);
    }
    function showPage(){
      const count=Math.max(1,Math.ceil(bags.length/pageSize));
      page=Math.max(0,Math.min(page,count-1));
      $('bagCount').textContent=bags.length;
      $('unpack').disabled=!currentKey;
      $('prevBag').disabled=!page;
      $('nextBag').disabled=page===count-1;
      $('bagPages').hidden=count===1;
      $('bagPages').querySelector('span').textContent=(page+1)+' / '+count;
      const first=page*pageSize,fragment=document.createDocumentFragment();
      stage.restore(()=>{
        bags.slice(first,first+pageSize).forEach((bag,i)=>{
          const key=Shelf.key(bag),tile=document.createElement('button');
          tile.dataset.id=tile.dataset.bag=first+i;
          tile.setAttribute('aria-pressed',String(key===currentKey));
          tile.title=bag.name;
          tile.innerHTML='<img alt=""><span></span><i class="tick">'+icon('check')+'</i>';
          tile.querySelector('img').src=thumbnail(bag,key);
          tile.querySelector('span').textContent=bag.name;
          fragment.append(tile);
        });
      });
      $('bags').replaceChildren(fragment);
    }
    function render(){
      const worn=read(),key=worn?Shelf.key(worn):null;
      bags=host.bags().slice();
      // A saved outfit can outlive the original bag in the schoolbag shelf.
      let selected=worn?bags.findIndex(b=>b.name===worn.name&&Shelf.key(b)===key):-1;
      if(worn&&selected<0){bags.unshift(worn);selected=0;}
      if(key!==currentKey)page=selected<0?0:Math.floor(selected/pageSize);
      currentKey=key;
      showPage();
    }
    $('prevBag').onclick=()=>{page--;showPage()};
    $('nextBag').onclick=()=>{page++;showPage()};
    $('unpack').onclick=()=>change(null);
    $('bags').onclick=e=>{
      const tile=e.target.closest('[data-bag]');
      if(tile)change(structuredClone(bags[+tile.dataset.bag]));
    };

    // Switching to a standard patch keeps the last drawing editable until
    // this draft is closed. Only the chosen patch is stored in the bag.
    let draft,drawing;
    const fields={
      palette:['颜色',Shelf.palettes.map(row=>row[0])],
      shape:['包型',Shelf.shapes],art:['布贴',Object.values(Shelf.art)],charm:['挂件',Shelf.charms]
    };
    const options=$('bagOptions');
    for(const [key,[title,labels]] of Object.entries(fields)){
      const heading=document.createElement('strong'),row=document.createElement('div');
      heading.textContent=title;heading.id='satchel-'+key;
      row.setAttribute('role','group');row.setAttribute('aria-labelledby',heading.id);
      options.append(heading,row);
      const choices=key==='art'?[...labels,'我画的']:labels;
      choices.forEach((label,i)=>{
        const button=document.createElement('button');
        button.dataset.option=key;
        button.dataset.val=key==='art'?(Object.keys(Shelf.art)[i]||'drawing'):i;
        if(key==='palette'){
          button.style.setProperty('--tone',Shelf.palettes[i][1]);
          button.innerHTML=icon('check');
          button.title=label;
          button.setAttribute('aria-label',label);
        }else button.textContent=label;
        row.append(button);
      });
    }
    function preview(){
      const bag=Shelf.clean(draft);
      const picture=$('bagPic');
      picture.src=stage.restore(()=>stage.bagPicture(bag,480,490,-.31));
      picture.alt=Shelf.palettes[bag.palette][0]+Shelf.shapes[bag.shape]+'，'+(bag.drawing?'手绘':Shelf.art[bag.art])+'布贴';
      $('paintbag').querySelector('span').textContent=drawing?'修改布贴':'画一枚布贴';
      for(const b of options.querySelectorAll('button')){
        const {option,val}=b.dataset;
        const active=option==='art'&&draft.drawing?'drawing':String(draft[option]);
        if(val==='drawing')b.hidden=!drawing;
        b.setAttribute('aria-pressed',String(active===val));
      }
    }
    options.onclick=e=>{
      const b=e.target.closest('[data-option]');if(!b)return;
      const {option,val}=b.dataset;
      if(option==='art'){
        if(val==='drawing')draft.drawing=drawing;
        else{draft.art=val;delete draft.drawing;}
      }else draft[option]=Number(val);
      preview();
    };
    const name=$('bagName'),note=$('bagNote');
    const hint='名字最多 10 个字，保存后也能在书包屋找到。';
    name.onfocus=()=>name.select();
    name.oninput=()=>{note.textContent=hint};
    $('newBag').onclick=()=>{
      draft=structuredClone(read()||bags[0]||Shelf.read().bags[0]);
      drawing=draft.drawing;
      const used=new Set(bags.map(b=>b.name));
      let n=1;while(used.has('我的书包 '+n))n++;
      name.value='我的书包 '+n;
      note.textContent=hint;
      preview();dialog.showModal();dialog.scrollTop=0;
    };
    $('paintbag').onclick=()=>Doodle.open({
      drawing:structuredClone(drawing),
      onDone(lines){draft.drawing=drawing=lines;preview()}
    });
    $('bagForm').onsubmit=e=>{
      e.preventDefault();
      const title=name.value.trim();
      if(!XiaomanCloset.validName(title)||Array.from(title).length>10){
        note.textContent='请取一个 1 到 10 个字的名字，避开尖括号。';
        name.focus();return;
      }
      const bag=Shelf.clean({...draft,name:title});
      if(!host.addBag(structuredClone(bag))){
        note.textContent='还没保存成功，请检查浏览器空间后重试。';return;
      }
      dialog.close();
      currentKey=undefined;
      change(structuredClone(bag));
      notify('书包已保存，转身看看吧！');
    };
    return {render};
  };
})();
