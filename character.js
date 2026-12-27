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
  const slots={hair:'sewHair',top:'sewTop',bottom:'sewBottom',shoes:'sewShoes',hat:'sewHat',
    clip:'sewClip',glasses:'sewGlasses',scarf:'sewScarf',socks:'sewSocks'};
  const names=Object.keys(slots),required=['hair','top','bottom','shoes'];
  const complete=design=>required.every(name=>typeof design?.[name]?.id==='string');
  // Only rebuild fitted neighbours. Recolouring a sock leaves the shoe alone,
  // but putting on a sock must first remove the shoe's built-in white lining.
  const dependencies={hair:['hat','clip'],clip:['hat','hair'],shoes:['bottom','socks'],
    socks:['shoes','bottom'],top:['scarf'],scarf:['top']};
  function fashionKey(slot,data,design){
    if(!data)return null;
    return JSON.stringify(data)+(dependencies[slot]||[]).map(k=>'/'+(design[k]?.id||'none')).join('');
  }
  const drawer={hair:'bob',top:'puff',bottom:'shorts',shoes:'mary'};
  function fashionKit(model,slot,data,design,display=false){
    const kit=root.makeKit(model,slot,data);
    try{
      kit.display=display;
      for(const key of names)kit[key]=design?.[key]?.id||(display&&drawer[key])||'none';
      kit[slot]=data.id;
      const sew=slot==='hair'&&root.sewUnderHat?root.sewUnderHat:root[slots[slot]];
      const onPose=sew(kit,data.id);
      // Glasses batch opaque details before adding their transparent lenses.
      if(!display&&slot!=='glasses')kit.batch?.();
      return {kit,onPose:typeof onPose==='function'?onPose:null};
    }catch(error){
      kit.dispose();
      throw error;
    }
  }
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
    if(!complete(design)||!fit.model||!root.makeKit||!required.every(n=>root[slots[n]])){
      clear(fit);
      return;
    }
    const {actor,parts}=fit;
    // Keep the original choices intact for the walk home. Only the rider
    // tucks in her hair and trades her hat and clip for the bicycle helmet.
    const riding=!!actor.userData.helmet;
    const worn=riding?{...design,hair:{...design.hair,id:'bob'},hat:null,clip:null}:design;
    for(const slot of names){
      const data=worn[slot],previous=parts.get(slot);
      if(!data){
        if(previous){previous.kit.dispose();parts.delete(slot);}
        continue;
      }
      const fitDesign=riding&&slot==='hair'?{...worn,hat:{id:'helmet'}}:worn;
      const key=fashionKey(slot,data,fitDesign);
      if(previous?.key===key)continue;
      const piece=fashionKit(fit.model,slot,data,fitDesign);
      previous?.kit.dispose();
      parts.set(slot,{key,...piece});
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
    for(const {kit,onPose} of fit.parts.values())if(onPose){
      onPose(frame);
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

  root.XiaomanCharacter={load,loadBase,player,dress,helmet,tick,undress,fashionKit,fashionKey,
    get look(){return defaultLook},
    set look(value){defaultLook=validLook(value)},
    get design(){return defaultDesign},
    set design(value){defaultDesign=complete(value)?value:null}
  };
})(window);
