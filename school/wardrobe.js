// The fitting room owns a separate rig. Only the confirmation button
// sends the chosen outfit, gait and motion back to the town.
(function(){
  'use strict';
  const looks={a:'绿背带',b:'双丸子',c:'蓝贝雷'};
  const gaits={a:['自然轻快','轻轻蹬地，手臂放松'],b:['活力小步','小步向前，轻快摆臂'],c:['悠闲大步','迈开大步，看看四周']};
  const moves={slow:'慢慢走',walk:'散步',fast:'快走',run:'跑步',
    skip:'蹦蹦跳跳',wave:'招手走',plane:'小飞机',start:'起步停步'};
  const svg=(body,size=32)=>'<svg viewBox="0 0 '+size+' '+size+'" aria-hidden="true" focusable="false">'+body+'</svg>';
  function portrait(look,design){
    const buns=design?design.hair.id==='buns':look==='b';
    const beret=design?design.hair.id==='beret':look==='c';
    const hair=design?.hair.color||'#50302a',skin='#ffce9d',cream='#fff6d7';
    const shirt=design?.top.color||(buns?'#ef795e':beret?cream:'#ffbf42');
    return svg(`<g fill="${hair}">
      ${buns?'<circle cx="16" cy="20" r="12"/><circle cx="64" cy="20" r="12"/><path stroke="#ffbb4e" stroke-width="5" d="m8 28 12-6m52 6-12-6"/>':
        '<rect x="12" y="14" width="56" height="51" rx="17"/>'}
      <ellipse cx="40" cy="33" rx="28" ry="26"/></g>
      <path fill="${shirt}" d="M12 80q3-22 28-22t28 22Z"/>
      ${design?'<path d="M24 64l16 8 16-8m-16 8v8" fill="none" stroke="'+design.top.accent+'" stroke-width="4"/>':
        buns?'<path d="M22 63l18 11 18-11m-18 0v17" fill="none" stroke="#fff8d9" stroke-width="3"/>':
        beret?'<path d="M26 61l14 11 14-11" fill="none" stroke="#30557b" stroke-width="6"/><path fill="#e65854" d="M31 67l9 4 9-4-3 9-6-2-6 2Z"/>':
        '<path fill="#488867" d="M23 61h6l3 8h16l3-8h6l-3 19H26Z"/><circle fill="#ffbd39" cx="31" cy="71" r="2"/><circle fill="#ffbd39" cx="49" cy="71" r="2"/>'}
      <rect x="34" y="49" width="12" height="15" rx="5" fill="${skin}"/>
      <path fill="${skin}" d="M16 40Q17 30 24 25q8 5 15 0 6 4 13 0 4 2 6 1l6 14C64 68 16 68 16 40Z"/>
      <g fill="#3a2728"><ellipse cx="30" cy="40" rx="3.7" ry="5"/><ellipse cx="50" cy="40" rx="3.7" ry="5"/></g>
      <g fill="#fff"><circle cx="29" cy="38" r="1.5"/><circle cx="49" cy="38" r="1.5"/></g>
      <g fill="#f3907a"><ellipse cx="23" cy="46" rx="4.5" ry="2.6"/><ellipse cx="57" cy="46" rx="4.5" ry="2.6"/></g>
      <path d="M35 48q5 5 10 0" stroke="#ad4d43" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${beret?'<ellipse cx="43" cy="14" rx="31" ry="12" fill="#416794" transform="rotate(-9 43 14)"/><path d="M15 26l49-7" stroke="#284f7b" stroke-width="5" stroke-linecap="round"/>':''}
      <path d="M21 23v11m-5-5h10" stroke="#fff9dc" stroke-width="5" stroke-linecap="round"/>
      <circle cx="21" cy="29" r="2.6" fill="#edad32"/>`,80);
  }
  function icon(name){
    const lines={
      hanger:'M13 8a4 4 0 1 1 7 3l-4 3v1L3 23q-2 3 2 3h22q4 0 2-3l-13-8',
      close:'M9 9l14 14M23 9 9 23',play:'M10 6v20l15-10Z',pause:'M11 8v16m10-16v16',
      drag:'M3 16h26m-6-6 6 6-6 6M9 10l-6 6 6 6',check:'m7 16 6 6 13-13',
      arrow:'M4 16h23M17 6l10 10-10 10',
      slow:'M7 14v6l-3 2q-2 3 2 3h20q4 0 2-4l-3-2V9m-2 0V6m5 3V6M9 20c-7-12 13-15 12 0',
      walk:'M9 8q3 4 7 0l3 8 8 4q3 3-1 5H7q-3 0-2-5Zm8 5-4 2m6 2-4 1M7 21h19',
      fast:'M3 8h10M3 14h6M1 20h5m8-9q4 3 6 0l2 7 6 3q3 3-1 4H10q-2 0-1-3Z',
      run:'m7 14 5-4 7 3 4 5 5-2m-10-3-4 6 7 2 3 7m-11-8-4 4H4',
      skip:'m4 12 9 5 7-5 7-6m-13 9 4 6 6 4m-7-5-7 2 2 5M5 5v5M2 7h6',
      wave:'m9 19-5-6q-2-4 3-3l5 5-2-9q0-4 3-2l3 9V4q1-3 3 0v9l2-7q2-3 3 0l-1 12q-1 11-10 9-4-1-6-5L5 19q-1-3 2-2Zm17-10 3-3m-2 7 3-1',
      plane:'M3 13 28 5l-8 23-5-9-5 3 1-6Zm8 3L27 6M15 19 27 6',
      start:'M5 7v18l12-9Zm17 1v16m6-16v16'
    };
    const base=name==='run'||name==='skip'?'<circle cx="'+(name==='run'?20:13)+'" cy="'+(name==='run'?6:9)+'" r="3" fill="#ffbf4a"/>':
      name==='slow'?'<circle cx="14.5" cy="16" r="4" fill="#efb65a"/>':'';
    return svg('<g stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">'+base+'<path d="'+lines[name]+'"/></g>');
  }

  function createStage(T,canvas,context,model,player,bag){
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.04,50);
    scene.background=new T.Color('#d6eff1');
    const lane=window.schoolLane(T),face=window.schoolExpression(model.scene);
    const gait=window.makeGait(T,model),bones={};
    model.scene.traverse(o=>{if(o.isBone)bones[o.userData.name||o.name]=o;});
    const backpack=bag&&window.BagModel?.wear(T,bones.spine,bag).parent;
    window.BagModel?.syncSkin(scene,model.scene);
    scene.add(lane.root,model.scene,new T.HemisphereLight(0xfff9ef,0xffe0c6,1.77));
    for(const [colour,intensity,x,y,z] of [[0xfff1df,1.95,-3,6,4],[0xffefd4,1.45,4,3,-4],[0xe3f4ff,.38,-5,1,0]]){
      const light=new T.DirectionalLight(colour,intensity);light.position.set(x,y,z);scene.add(light);
    }
    const art=document.createElement('canvas');art.width=art.height=96;
    const ink=art.getContext('2d'),fade=ink.createRadialGradient(48,48,0,48,48,48);
    fade.addColorStop(0,'#49321cdc');fade.addColorStop(.5,'#49321c72');fade.addColorStop(1,'#49321c00');
    ink.fillStyle=fade;ink.fillRect(0,0,96,96);
    const shade=new T.CanvasTexture(art);shade.colorSpace=T.SRGBColorSpace;
    const plane=new T.PlaneGeometry(1,1);
    function shadow(width,depth,opacity){
      const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map:shade,depthWrite:false,transparent:true,opacity}));
      mesh.rotation.x=-Math.PI/2;mesh.scale.set(width,depth,1);scene.add(mesh);return mesh;
    }
    const feet=['foot.L','foot.R'].map(id=>({bone:bones[id],mark:shadow(.25,.42,.66)}));
    shadow(.94,1.31,.29).position.set(.085,.006,-.06);
    const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'low-power'});
    renderer.outputColorSpace=T.SRGBColorSpace;
    let width,height,look,design,elapsed=0,distance=0,previous;
    function draw(s,dt){
      const {look:outfit,style,action}=s.choice;
      if(look!==outfit||design!==s.choice.design){
        design=s.choice.design;
        if(backpack)backpack.visible=design?.bag!==null;
        window.XiaomanCharacter.dress(model,outfit,design);
        look=outfit;
      }
      if(action!==previous){elapsed=0;previous=action;}
      elapsed+=dt;
      const speed=window.TownLife.paces[action];
      const x=elapsed%6-.55;
      const weight=action==='start'?T.MathUtils.smoothstep(x,0,.56)*T.MathUtils.smoothstep(4.8-x,0,.56):1;
      const moved=dt*weight*speed;
      distance+=moved;
      player.sample('Idle',0,elapsed*.35%1);
      gait.sample({style,action,dt,moved,time:elapsed,run:action==='run',weight});
      window.XiaomanCharacter.tick(model,elapsed,dt,action);
      face(elapsed+.32,['skip','wave','plane'].includes(action)?.84:.42);
      model.scene.updateMatrixWorld(true);
      for(const {bone,mark} of feet){
        bone.getWorldPosition(mark.position);
        mark.material.opacity=.67*Math.exp(-Math.max(0,mark.position.y-.091)*14);
        mark.position.y=.011;mark.position.z+=.067;
      }
      lane.step(distance,elapsed);
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      if(width!==w||height!==h){
        width=w;height=h;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
        renderer.setSize(w,h,false);
      }
      const tall=design?.hat?.id==='bunny';
      const aspect=w/h,half=Math.max(tall?1.31:1.22,(action==='plane'?1.03:.82)/aspect),angle=s.angle*Math.PI/180;
      camera.left=-half*aspect;camera.right=half*aspect;
      camera.top=half;camera.bottom=-half;
      camera.position.set(-5*Math.sin(angle),1.45,5*Math.cos(angle));
      camera.lookAt(0,tall?1.08:1,0);camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    }
    function dispose(){
      model.scene.removeFromParent();
      const resources=new Set();
      scene.traverse(o=>{
        if(o.geometry)resources.add(o.geometry);
        if(o.material)resources.add(o.material);
        if(o.material?.map)resources.add(o.material.map);
      });
      for(const item of resources)item.dispose();
      renderer.dispose();
    }
    return {draw,dispose};
  }

  window.makeWardrobe=function makeWardrobe({read,bag,save,fashion}){
    const dialog=document.createElement('dialog');
    dialog.id='wardrobe';dialog.setAttribute('aria-labelledby','wd-title');
    dialog.innerHTML=`
      <header><span>${icon('hanger')}</span><h2 id="wd-title">我的衣帽间</h2>
        <button data-fashion>去换装屋 ${icon('arrow')}</button>
        <button data-wardrobe-close aria-label="关闭衣帽间">${icon('close')}</button></header>
      <div class="wd-main">
        <section class="wd-preview" aria-label="试穿效果">
          <div class="wd-scene">
            <div class="wd-still" role="status"><div></div><span></span></div>
            <button data-play aria-label="暂停"></button>
          </div>
          <div class="wd-controls" role="group" aria-label="看不同角度">
            <span>${icon('drag')}左右拖动转身</span>
            <div>${[['0','正面'],['48','斜侧'],['90','侧面'],['180','背面']].map(([a,name])=>
              '<button data-angle="'+a+'">'+name+'</button>').join('')}</div>
          </div>
        </section>
        <div class="wd-list">
          <section role="group" aria-labelledby="wd-looks">
            <h3 id="wd-looks">经典造型<button data-current hidden>穿回我的搭配</button></h3>
            <div class="wd-three">${Object.entries(looks).map(([k,v])=>'<button data-look="'+k+'">'+
              portrait(k)+'<span>'+k.toUpperCase()+' '+v+'</span><i>'+icon('check')+'</i></button>').join('')}</div>
          </section>
          <section role="group" aria-labelledby="wd-steps">
            <h3 id="wd-steps">怎么走？<small></small></h3>
            <div class="wd-three">${Object.entries(gaits).map(([k,[v]])=>'<button data-gait="'+k+'">'+k.toUpperCase()+' '+v+'</button>').join('')}</div>
          </section>
          <section role="group" aria-labelledby="wd-moves">
            <h3 id="wd-moves">试一个动作</h3>
            <div class="wd-four">${Object.entries(moves).map(([k,v])=>'<button data-motion="'+k+'">'+icon(k)+'<span>'+v+'</span></button>').join('')}</div>
          </section>
        </div>
      </div>
      <footer><div role="status" class="wd-message"></div><button data-wear>穿好去小镇 ${icon('arrow')}</button></footer>`;
    document.body.append(dialog);
    const $=selector=>dialog.querySelector(selector);
    const still=$('.wd-still'),preview=$('.wd-scene'),message=$('.wd-message');
    const pause=$('[data-play]'),list=$('.wd-list');
    const pressed=(key,value)=>dialog.querySelectorAll('[data-'+key+']').forEach(b=>
      b.setAttribute('aria-pressed',String(b.dataset[key]===String(value))));
    let current;
    function sync(){
      const {choice:{look,style,action},angle,playing}=current;
      $('[data-current]').hidden=!current.original||!!current.choice.design;
      pressed('look',current.choice.design?null:look);pressed('gait',style);pressed('motion',action);pressed('angle',angle);
      pause.innerHTML=icon(playing?'pause':'play');
      pause.setAttribute('aria-label',playing?'暂停':'播放');
      $('#wd-steps small').textContent=gaits[style][1];
      still.firstElementChild.innerHTML=portrait(look,current.choice.design);
      message.textContent=(current.choice.design?'我的搭配':looks[look])+' · '+gaits[style][0]+' · '+moves[action];
    }
    function release(s){
      cancelAnimationFrame(s.frame);
      s.observer?.disconnect();
      s.player?.dispose();s.stage?.dispose();
      s.player=s.stage=null;
      s.canvas.removeEventListener('webglcontextlost',s.lost);
      s.context?.getExtension('WEBGL_lose_context')?.loseContext();
      s.context=null;s.canvas.remove();
    }
    function close(){
      if(current)release(current);
      current=null;
      if(dialog.open)dialog.close();
    }
    function fallback(s){
      if(s!==current)return;
      release(s);
      dialog.dataset.preview='picture';
      still.hidden=false;
      still.lastElementChild.textContent='这里不能播放立体动作，照样可以选造型和走法。';
    }
    function update(s,dt){
      if(s!==current||!s.stage)return;
      try{s.stage.draw(s,dt);}catch{fallback(s);}
    }
    function animate(s,now){
      if(s!==current||!s.playing||!s.stage)return;
      const dt=s.last?Math.min(.075,(now-s.last)/1000):1/60;
      s.last=now;
      update(s,dt);
      if(s.stage)s.frame=requestAnimationFrame(t=>animate(s,t));
    }
    function play(s,on){
      cancelAnimationFrame(s.frame);s.last=0;
      s.playing=on;
      sync();
      if(on)animate(s,performance.now());else update(s,0);
    }
    async function start(s){
      const T=window.THREE,canvas=s.canvas;
      const options={antialias:true,alpha:false,powerPreference:'low-power'};
      try{
        if(!T)return fallback(s);
        s.context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
        if(!s.context)return fallback(s);
        const model=await window.XiaomanCharacter.load();
        const player=window.XiaomanCharacter.player(model);
        if(current!==s){player.dispose();return;}
        s.player=player;
        s.stage=createStage(T,canvas,s.context,model,player,bag());
        dialog.dataset.preview='ready';
        still.hidden=true;
        s.observer=new ResizeObserver(()=>update(s,0));
        s.observer.observe(canvas);
        update(s,1/60);
        if(s.playing)animate(s,performance.now());
      }catch{fallback(s);}
    }
    function open(values=read()||{}){
      if(dialog.open)return;
      if(current)close();
      const choice={
        look:Object.hasOwn(looks,values.look)?values.look:'b',
        style:Object.hasOwn(gaits,values.style)?values.style:'a',
        action:Object.hasOwn(moves,values.action)?values.action:'walk'
      };
      if(values.design)choice.design=values.design;
      const canvas=document.createElement('canvas');
      canvas.setAttribute('aria-label',`${TownPlayer.name}在校园步道上试穿，左右拖动转身`);
      const s=current={choice,original:read()?.design,canvas,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches,angle:48};
      s.lost=()=>fallback(s);
      canvas.addEventListener('webglcontextlost',s.lost);
      canvas.onpointerdown=e=>{
        if(e.button!==0||!e.isPrimary)return;
        canvas.setPointerCapture(e.pointerId);
        s.drag={id:e.pointerId,x:e.clientX,angle:s.angle};
      };
      canvas.onpointermove=e=>{
        if(s.drag?.id!==e.pointerId)return;
        s.angle=(s.drag.angle+(e.clientX-s.drag.x)*.55+720)%360;
        pressed('angle',s.angle);update(s,0);
      };
      canvas.onlostpointercapture=()=>{s.drag=null;};
      dialog.dataset.preview='loading';
      still.hidden=false;still.lastElementChild.textContent=`${TownPlayer.name}正在换鞋…`;
      preview.prepend(canvas);sync();
      dialog.querySelector('#wd-title').textContent=TownPlayer.name+'的衣帽间';
      dialog.showModal();list.scrollTop=0;
      start(s);
    }
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    dialog.addEventListener('close',()=>{if(!dialog.open)close();});
    dialog.onclick=event=>{
      const btn=event.target.closest('button'),s=current;
      if(!btn||!s)return;
      const d=btn.dataset;
      if('wardrobeClose'in d){close();return;}
      if('fashion'in d){
        const choice={...s.choice};
        close();
        fashion.open(choice,()=>open(choice));
        return;
      }
      if('wear'in d){
        if(save({...s.choice}))close();
        else message.textContent='没能保存这次换装，请检查浏览器空间后重试。';
        return;
      }
      if('play'in d){play(s,!s.playing);return;}
      if(d.angle!==undefined){s.angle=+d.angle;pressed('angle',s.angle);update(s,0);return;}
      if(d.look){s.choice.look=d.look;delete s.choice.design;}
      if('current'in d&&s.original)s.choice.design=s.original;
      if(d.gait)s.choice.style=d.gait;
      if(d.motion)s.choice.action=d.motion;
      play(s,d.motion?true:s.playing);
      if(!s.playing&&d.gait)update(s,.24);
    };
    return {open};
  };
})();
