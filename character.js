(function (root) {
  'use strict';
  let asset,defaultLook='b',defaultDesign=null;
  const validLook=value=>['a','b','c'].includes(value)?value:'b';
  function bytes(){
    if(!asset){
      const packed=document.getElementById('xiaoman-asset');
      asset=packed?.textContent.trim()
        ? Promise.resolve(Uint8Array.from(atob(packed.textContent.trim()),letter=>letter.charCodeAt(0)).buffer)
        : fetch(new URL(document.body.dataset.variant==='school'?'assets/xiaoman-wardrobe.glb':'assets/xiaoman.glb',document.baseURI)).then(response=>{
            if(!response.ok)throw new Error('无法读取小满的模型 ('+response.status+')');
            return response.arrayBuffer();
          });
      asset.catch(()=>{asset=null;});
    }
    return asset;
  }

  // The same avatar is addressed by its GLTF, scene and the cycle's bank.
  // Keep live resources out of userData so Object3D serialization stays safe.
  const fittings=new WeakMap();
  const slots={hair:'sewHair',top:'sewTop',bottom:'sewBottom',shoes:'sewShoes'};
  const names=Object.keys(slots);
  const complete=design=>names.every(name=>typeof design?.[name]?.id==='string');
  function fitting(model){
    const scene=model?.scene||model;
    if(!scene?.traverse)return;
    if(fittings.has(scene))return fittings.get(scene);
    let actor;
    scene.traverse(node=>{if(node.userData?.schoolWardrobe)actor=node});
    if(!actor)return;
    const fit=fittings.get(actor)||{actor,parts:new Map(),design:null};
    if(model.parser)fit.model=model;
    fittings.set(actor,fit);
    fittings.set(scene,fit);
    return fit;
  }
  function original({actor,design}){
    const {look,helmet}=actor.userData;
    for(const piece of actor.children){
      const {look:style,layer}=piece.userData;
      if(layer!=='hair'&&layer!=='body')continue;
      piece.visible=!design&&style===(layer==='hair'&&helmet?'a':look);
    }
  }
  function clear(fit){
    for(const {kit} of fit.parts.values())kit.dispose();
    fit.parts.clear();
    fit.design=null;
    original(fit);
  }
  function undress(model){
    const fit=fitting(model);
    if(fit)clear(fit);
  }
  function sew(fit,design){
    if(!complete(design)||!fit.model||!root.makeKit||!names.every(n=>root[slots[n]])){
      clear(fit);
      return;
    }
    const {actor,parts}=fit;
    for(const name of names){
      const data=design[name];
      // Under the helmet tuck in buns, braids and ribbons, keeping the dye.
      const id=name==='hair'&&actor.userData.helmet?'bob':data.id;
      const key=JSON.stringify(data)+'/'+id+(name==='shoes'?'/'+design.bottom.id:'');
      if(parts.get(name)?.key===key)continue;
      const kit=root.makeKit(fit.model,name,data);
      kit.bottom=design.bottom.id;
      const previous=parts.get(name);
      parts.set(name,{kit,key});
      previous?.kit.dispose();
      const update=root[slots[name]](kit,id);
      kit.batch?.();
      if(typeof update==='function')parts.get(name).update=update;
    }
    fit.design=design;
    original(fit);
  }
  function dress(model,look=defaultLook,design=null){
    const fit=fitting(model);
    if(!fit)return;
    fit.actor.userData.look=validLook(look);
    try{
      sew(fit,design);
    }catch(error){
      // An incompatible saved garment must not prevent the town from opening.
      clear(fit);
      console.warn('无法穿上这套搭配，已换回原来的衣服。',error);
    }
  }
  function helmet(model,on=true){
    const fit=fitting(model);
    if(!fit)return;
    const state=fit.actor.userData;
    state.helmet=!!on;
    dress(model,state.look,fit.design);
  }
  function tick(model,time=0,dt=0,action='idle'){
    const fit=fitting(model);
    if(!fit?.design)return;
    const frame={time,dt,action};
    for(const {kit,update} of fit.parts.values())if(update){
      update(frame);
      kit.flush?.();
    }
  }
  async function loadBase(){
    const model=await new root.GLTFLoader().parseAsync(await bytes(),'');
    fitting(model);
    return model;
  }
  async function load(){
    const model=await loadBase();
    dress(model,defaultLook,defaultDesign);
    return model;
  }

  function player(character){
    const mixer=new root.THREE.AnimationMixer(character.scene);
    const clips=Object.fromEntries(character.animations.map(clip=>[clip.name,clip]));
    const idle=mixer.clipAction(clips.Idle).play();
    idle.paused=true;
    let current=null;
    function sample(name,phase,idlePhase,weight=1){
      const clip=clips[name]||clips.Idle;
      const next=mixer.clipAction(clip);
      if(current!==next){
        if(current&&current!==idle)current.stop();
        current=next;
        next.play();next.paused=true;
      }
      idle.time=idlePhase*clips.Idle.duration;
      idle.setEffectiveWeight(next===idle?1:1-weight);
      if(next!==idle){
        next.time=Math.min(clip.duration,Math.max(0,phase)*clip.duration);
        next.setEffectiveWeight(weight);
      }
      mixer.update(0);
    }
    function dispose(){
      undress(character);
      mixer.stopAllAction();
      mixer.uncacheRoot(character.scene);
      const geometries=new Set(),materials=new Set(),skeletons=new Set(),textures=new Set();
      character.scene.traverse(object=>{
        if(object.geometry)geometries.add(object.geometry);
        if(object.material)for(const material of [].concat(object.material)){
          materials.add(material);
          for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
        }
        if(object.skeleton)skeletons.add(object.skeleton);
      });
      for(const skeleton of skeletons)skeleton.dispose();
      for(const geometry of geometries)geometry.dispose();
      for(const material of materials)material.dispose();
      for(const texture of textures)texture.dispose();
    }
    return {sample,dispose,duration:name=>clips[name]?.duration};
  }

  root.XiaomanCharacter={load,loadBase,player,dress,helmet,tick,undress,
    get look(){return defaultLook},
    set look(value){defaultLook=validLook(value)},
    get design(){return defaultDesign},
    set design(value){defaultDesign=complete(value)?value:null}
  };
})(window);
