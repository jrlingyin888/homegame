// The nickname belongs to this browser, independent of the portable game save.
(function(root){
  'use strict';
  const fallback='小满';
  let name=fallback;
  // Names also appear in SVG and HTML templates. Only plain name characters
  // are accepted, including when reading an older browser's stored value.
  function clean(raw){
    const value=typeof raw==='string'?raw.trim().normalize('NFC'):'';
    return /^[\p{L}\p{N}]{1,6}$/u.test(value)?value:'';
  }
  const text=template=>template.replaceAll(fallback,name);
  // Capture only initially authored page copy, before any saved work is
  // displayed. Changing the name must never rename an outfit or a schoolbag.
  function page(doc){
    const slots=[];
    const nodes=doc.createTreeWalker(doc.documentElement,NodeFilter.SHOW_TEXT);
    while(nodes.nextNode()){
      const node=nodes.currentNode;
      if(node.parentElement?.matches('script,style,noscript,textarea'))continue;
      const template=node.data;
      if(template.includes(fallback)){
        slots.push(()=>{node.data=text(template);});
      }
    }
    for(const el of doc.querySelectorAll('[aria-label],[alt],[title]')){
      for(const attr of ['aria-label','alt','title']){
        const template=el.getAttribute(attr);
        if(template?.includes(fallback))slots.push(()=>el.setAttribute(attr,text(template)));
      }
    }
    const apply=()=>slots.forEach(fn=>fn());
    apply();
    return apply;
  }
  function mount({stored,save,started,afterRename}){
    const welcome=document.getElementById('welcome'),start=welcome.querySelector('[data-tool=start]');
    const copy=welcome.querySelector('.welcome-copy'),heading=welcome.querySelector('h2');
    name=clean(stored)||fallback;
    const apply=page(document);
    const first=!clean(stored);
    const intro=copy.querySelector('p');
    const editor=document.createElement('div');
    editor.className='player-editor';
    editor.innerHTML='<label for="player-name">我的小名</label>'+
      '<div class="player-field"><input id="player-name" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-describedby="player-hint" required>'+
      '<button type="button" aria-label="清空名字">✕</button></div><small id="player-hint" role="status"></small>';
    const input=editor.querySelector('input'),hint=editor.querySelector('small');
    const tip='可以用 1～6 个汉字、字母或数字';
    let editing=false;
    function showHint(message=tip){
      hint.textContent=message;
      input.setAttribute('aria-invalid',String(message!==tip));
    }
    function preview(){
      const next=clean(input.value);
      showHint(input.value.length&&!next?tip+'，不加空格或符号':tip);
      if(!editing){
        start.textContent=next?'开始'+next+'的一天 →':'取好名字再出发';
        if(!document.body.dataset.preview)copy.querySelector('.kicker').textContent=(next||'我')+'的生活手记 · 四季篇';
      }
    }
    function setup(rename){
      editing=rename;
      input.value=name;
      preview();
    }
    function putBack(){
      start.before(editor);
      editor.hidden=true;
      editing=false;
    }
    function confirm(){
      const value=clean(input.value);
      if(!value){
        showHint(input.value.trim()?'名字用 1～6 个汉字、字母或数字哦。':'先填一个喜欢的小名吧。');
        input.focus();return false;
      }
      const saved=save(value);
      name=value;apply();
      if(editing)putBack();
      editor.hidden=true;
      start.textContent='开始'+name+'的一天 →';
      afterRename(saved);
      return true;
    }
    input.addEventListener('focus',()=>input.select());
    input.addEventListener('input',e=>{if(!e.isComposing)preview();});
    input.addEventListener('compositionend',preview);
    input.addEventListener('keydown',event=>{
      event.stopPropagation();
      if(event.key==='Enter'&&!event.isComposing&&event.keyCode!==229){
        event.preventDefault();
        if(editing)document.getElementById('save-name').click();
        else start.click();
      }
    });
    editor.querySelector('button').onclick=()=>{input.value='';preview();input.focus();};
    if(first){
      copy.classList.add('choosing-name');
      heading.textContent=started?'欢迎回来，怎么称呼你？':'给小主角取个名字吧';
      if(started)intro.textContent='小镇还在，之前的进度也都在。';
      else if(!document.body.dataset.preview)intro.textContent='起一个喜欢的小名吧。以后想换名字，可以点右上角的设置。';
      start.before(editor);setup(false);
      start.removeAttribute('autofocus');
      if(matchMedia('(pointer: coarse)').matches){
        heading.tabIndex=-1;heading.autofocus=true;
      }else input.autofocus=true;
    }
    return {
      first,
      begin(){
        if(editor.isConnected&&!editor.hidden&&!editing&&!confirm())return false;
        copy.classList.remove('choosing-name');
        heading.textContent='今天想做点什么？';
        return true;
      },
      edit(container){
        container.append(editor);editor.hidden=false;setup(true);input.focus();input.select();
      },
      confirm
    };
  }
  const api={get name(){return name;},text,clean,page,mount};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TownPlayer=api;
})(globalThis);
