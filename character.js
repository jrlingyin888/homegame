(function (root) {
  'use strict';
  let asset,defaultLook='b';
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

  // Only toggle the outfit and hair groups on the shared school skeleton.
  // Never touch blinking, hand morphs, tools, or the player's backpack.
  // Accept the GLTF, its scene, or a containing group such as cycle.body.
  function applyLook(model,look,helmet){
    const scene=model?.scene||model;
    if(!scene?.traverse)return;
    scene.traverse(node=>{
      const state=node.userData;
      if(!state?.schoolWardrobe)return;
      if(look!==undefined)state.look=validLook(look);
      if(helmet!==undefined)state.helmet=!!helmet;
      for(const piece of node.children){
        const {look:style,layer}=piece.userData;
        if(layer!=='hair'&&layer!=='body')continue;
        const selected=layer==='hair'&&state.helmet?'a':state.look;
        piece.visible=style===selected;
      }
    });
  }
  function dress(model,look=defaultLook){
    applyLook(model,look);
  }
  function helmet(model,on=true){
    applyLook(model,undefined,on);
  }
  async function load(){
    const model=await new root.GLTFLoader().parseAsync(await bytes(),'');
    dress(model);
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

  root.XiaomanCharacter={load,player,dress,helmet,
    get look(){return defaultLook},
    set look(value){defaultLook=validLook(value)}
  };
})(window);
