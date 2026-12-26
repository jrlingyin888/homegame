// Exercise the exact bundled bytes through the game's loader and mixer.
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),T=require('../vendor/three.min.js');
const asset=name=>fs.readFileSync(path.join(__dirname,'../assets',name+'.glb'));
const single=asset('xiaoman-school'),packed=asset('xiaoman-wardrobe');
global.window=global;global.THREE=T;
global.document={getElementById:id=>id==='xiaoman-asset'?{textContent:packed.toString('base64')}:null};
require('../vendor/gltf-loader.js');
require('../character.js');
require('../school/gait.js');
require('../school/pupil.js');
require('../school/bag-model.js');
const actor=window.XiaomanCharacter;
const parse=bytes=>new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
function layers(model){
  const visible={};
  model.scene.traverse(o=>{
    const layer=o.userData.layer;
    if(!layer||!o.visible)return;
    assert.ok(!visible[layer],'multiple visible layers for '+layer);
    visible[layer]=o.userData.look;
  });
  return visible;
}
test('the wardrobe uses one school rig with the original clips, morphs and contact geometry',async()=>{
  const [before,model]=await Promise.all([parse(single),actor.load()]);
  assert.equal(model.animations.length,26);
  assert.equal(model.animations.length,before.animations.length);
  for(const [i,clip] of before.animations.entries()){
    const after=model.animations[i];
    assert.equal(after.name,clip.name);
    assert.equal(after.tracks.length,clip.tracks.length);
    for(const [n,track] of clip.tracks.entries()){
      assert.equal(after.tracks[n].name,track.name);
      assert.deepEqual(after.tracks[n].times,track.times);
      assert.deepEqual(after.tracks[n].values,track.values);
    }
  }
  const bones=[],skins=new Set(),channels=new Set();
  model.scene.traverse(o=>{
    if(o.isBone)bones.push(o);
    if(o.skeleton)skins.add(o.skeleton);
    for(const name of Object.keys(o.morphTargetDictionary||{}))channels.add(name);
    if(o.isSkinnedMesh){
      const a=o.geometry.attributes;
      assert.ok(a.position.array.every(Number.isFinite));
      assert.ok(a.skinIndex.array.every(i=>i>=0&&i<16));
      for(let i=0;i<a.skinWeight.count;i++){
        const w=new T.Vector4().fromBufferAttribute(a.skinWeight,i);
        assert.ok(Math.abs(w.x+w.y+w.z+w.w-1)<.0001);
      }
    }
  });
  assert.deepEqual(channels,new Set(['Blink','Smile','GripLeft','GripRight']));
  assert.equal(bones.length,16);assert.equal(skins.size,1);
  assert.ok(packed.length<single.length*1.35,'the three outfits must share animation and mesh buffers');
  assert.equal(actor.look,'b');
  assert.deepEqual(layers(model),{body:'b',hair:'b'});
  // Legacy previews have no wardrobe groups and must keep all their meshes.
  actor.dress(before,'c');actor.helmet(before,true);
  before.scene.traverse(o=>assert.ok(o.visible));
  actor.player(model).dispose();actor.player(before).dispose();
});

test('changing outfits mid-stride preserves bag, pose, face and the riding helmet',async()=>{
  const town=await actor.load(),load=actor.load,player=actor.player(town);
  const expression=schoolExpression(town.scene),gait=makeGait(T,town);
  const spine=town.scene.getObjectByName('spine');
  const bag=BagModel.wear(T,spine,{name:'小兔',color:'#ff9d9f',accent:'#e25968',trim:'#ffe7cf',shape:0,art:'bunny',charm:0});
  const rider=await load(),bank=new T.Group();bank.add(rider.scene);
  actor.helmet(rider,true);
  try{
    for(const look of ['b','c','a']){
      const name=look==='a'?'walk':look==='b'?'run':'skip';
      for(let i=0;i<58;i++){
        player.sample('Walk',i/58,i/120);
        gait.sample({moved:(name==='run'?2.95:1.33)/60,dt:1/60,time:i/60,style:look,action:name,run:name==='run'});
      }
      expression(2.66,.76);expression.grip(.38,.92);
      const before=spine.quaternion.clone();
      actor.dress(town.scene,look);actor.dress(bank,look);
      assert.deepEqual(layers(town),{body:look,hair:look});
      assert.deepEqual(layers(rider),{body:look,hair:'a'});
      assert.equal(spine.getObjectByName('小满的书包'),bag);
      assert.ok(spine.quaternion.equals(before));
      town.scene.updateMatrixWorld(true);
      town.scene.traverseVisible(o=>{
        if(o.isBone)assert.ok(o.matrixWorld.elements.every(Number.isFinite));
        for(const [k,index] of Object.entries(o.morphTargetDictionary||{})){
          const v=o.morphTargetInfluences[index];
          if(k==='Blink')assert.equal(v,1);
          if(k==='Smile')assert.ok(v>.62);
          if(k==='GripLeft')assert.equal(v,.38);
          if(k==='GripRight')assert.equal(v,.92);
        }
      });
    }
    actor.dress(bank,'c');actor.helmet(rider,false);
    assert.deepEqual(layers(rider),{body:'c',hair:'c'});
    assert.equal(actor.look,'b','a fitting room preview is local to the model');
    actor.look='a';
    const next=await load();
    assert.deepEqual(layers(next),{hair:'a',body:'a'});
    actor.player(next).dispose();
    actor.look='invalid';assert.equal(actor.look,'b');
  }finally{actor.look='b';player.dispose();actor.player(rider).dispose()}
});
