// Exercise the game API against the actual shared GLB and the studio patterns.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const T=require('../vendor/three.min.js');
const bytes=fs.readFileSync(path.join(__dirname,'../assets/xiaoman-wardrobe.glb')).toString('base64');
const {sets,mixes}=require('../school/fashion/catalog.js');
global.window=global;global.THREE=T;
let reads=0;
global.document={getElementById:id=>{
  assert.equal(id,'xiaoman-asset');reads++;
  return {textContent:bytes};
}};
require('../vendor/gltf-loader.js');
require('../character.js');
require('../school/gait.js');
require('../school/pupil.js');
for(const file of ['kit','top','bottom','extras'])require('../school/fashion/'+file+'.js');
// No DOM in Node. Keep the entire texture lifecycle and record what would
// have been painted on the browser's canvas.
window.AtelierPrint={fabric:(base,accent,kind,strokes)=>({base,accent,kind,strokes})};
const actor=XiaomanCharacter;
const layer=(m,name)=>m.scene.getObjectByName('atelier-'+name);
const original=m=>m.scene.getObjectByName('Xiaoman').children.filter(p=>p.userData.layer);
const parts=m=>['hair','top','bottom','shoes'].map(k=>layer(m,k));
const meshes=m=>parts(m).flatMap(p=>p.children);
function base(m,look,helmet=false){
  assert.ok(parts(m).every(o=>!o));
  const active=original(m).filter(o=>o.visible);
  assert.equal(active.length,2);
  for(const o of active)assert.equal(o.userData.look,helmet&&o.userData.layer==='hair'?'a':look);
}

test('studio, rider, and town share bytes but not wardrobe state or rig instances',async()=>{
  const design=mixes[0];
  actor.look='c';actor.design=design;
  const [town,studio,rider]=await Promise.all([actor.load(),actor.loadBase(),actor.load()]);
  const cycle=new T.Group();cycle.add(rider.scene);
  try{
    assert.equal(reads,1);
    assert.equal(town.animations.length,26);
    assert.notEqual(meshes(town)[0].skeleton,meshes(rider)[0].skeleton);
    assert.equal(original(studio).length,6);
    assert.ok(original(studio).every(o=>o.visible));
    assert.ok(original(town).every(o=>!o.visible));
    const hair=layer(town,'hair'),blouse=layer(rider,'top');
    const braid=hair.children.find(o=>o.morphTargetInfluences);
    const before=braid.morphTargetInfluences.slice();
    actor.tick(town.scene,.92,1/60,'run');
    assert.notDeepEqual(braid.morphTargetInfluences,before);
    actor.helmet(rider,true);
    assert.ok(!layer(rider,'hair').children.some(o=>o.morphTargetInfluences));
    actor.dress(cycle,'b',design);
    actor.tick(cycle,.74,1/60,'cycle');
    assert.equal(blouse,layer(rider,'top'));
    assert.equal(layer(town,'hair'),hair);
    actor.helmet(cycle,false);
    assert.ok(layer(rider,'hair').children.some(o=>o.morphTargetInfluences));
    actor.helmet(cycle,true);
    actor.dress(cycle,'c');
    base(rider,'c',true);
    actor.dress(town.scene,'a');base(town,'a');
    assert.deepEqual(actor.design,design);
    assert.equal(actor.look,'c');
    // Historical pages can load without any fashion scripts.
    const kit=window.makeKit;
    try{
      delete window.makeKit;
      actor.dress(town,'b',design);base(town,'b');
    }finally{window.makeKit=kit}
  }finally{
    for(const m of [town,studio,rider])actor.player(m).dispose();
    actor.look='b';actor.design=null;
  }
});

test('all six cuts follow the original skin at walk, run, school desk and pedals',async()=>{
  const model=await actor.load(),player=actor.player(model);
  const gait=makeGait(T,model),face=schoolExpression(model.scene);
  const spine=model.scene.getObjectByName('spine');
  const backpack=new T.Group();spine.add(backpack);
  const body=original(model)[0].children[0].skeleton;
  try{
    for(const set of sets){
      player.sample('Walk',.36,.1);
      gait.sample({time:.68,dt:1/60,moved:2.95/60,action:'run',run:true,weight:1});
      face(2.66,.8);face.grip(.3,.9);
      const pose=spine.quaternion.clone();
      actor.dress(model,'a',set);
      assert.ok(spine.quaternion.equals(pose));assert.equal(backpack.parent,spine);
      assert.ok(original(model).every(o=>!o.visible));
      const all=meshes(model);
      assert.ok(all.length<=14,'batch small seams and buttons');
      for(const o of all){
        assert.equal(o.skeleton,body);
        const {skinWeight:w,position:p}=o.geometry.attributes;
        assert.equal(p.count,w.count);
        for(let i=0;i<w.count;i++){
          const total=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i);
          assert.ok(Math.abs(total-1)<.0001);
        }
      }
      actor.dress(model.scene,'a',structuredClone(set));
      assert.ok(meshes(model).every((o,i)=>o===all[i]));
      actor.tick(model,1,0,'run');
      const skirt=layer(model,'bottom').children.find(o=>o.geometry.attributes.position.usage===T.DynamicDrawUsage);
      const hem=skirt?.geometry.attributes.position;
      const prior=hem?.array.slice();
      for(const mode of ['walk','skip','plane','cycle','seat']){
        if(mode==='seat'){
          for(const side of ['L','R']){
            const leg=body.bones.find(o=>o.userData.name==='thigh.'+side);
            const down=body.bones.find(o=>o.userData.name==='shin.'+side).position.clone().normalize();
            leg.quaternion.setFromUnitVectors(down,new T.Vector3(0,-.11,1).normalize());
          }
        }
        actor.tick(model.scene,1.17,.02,mode);
        for(const o of all)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
      }
      if(['pleats','ruffle','bow'].includes(set.bottom.id)){
        assert.ok(hem.version>1);
        assert.ok(hem.array.some((v,i)=>v>prior[i]+.12),'hem must rise over the seated knees');
      }
    }
  }finally{player.dispose()}
});

test('reusing a print, changing one garment and disposing a player release each resource once',async()=>{
  const model=await actor.load(),player=actor.player(model),design=structuredClone(sets[0]);
  const paint=[{pen:'#214876',weight:6,points:[[30,42],[67,80]]}];
  design.top={...design.top,pattern:'paint',paint};
  actor.dress(model,'b',design);
  const top=layer(model,'top'),bottom=layer(model,'bottom');
  const texture=top.children.find(o=>o.material.map).material.map;
  assert.deepEqual(texture.image.strokes,paint);
  const released=new Map();
  for(const o of meshes(model))for(const resource of [o.geometry,o.material,o.material.map]){
    if(!resource||released.has(resource))continue;
    released.set(resource,0);
    resource.addEventListener('dispose',()=>released.set(resource,released.get(resource)+1));
  }
  const newTop={...design,top:sets[4].top};
  actor.dress(model,'b',newTop);
  assert.notEqual(top,layer(model,'top'));
  assert.equal(top.parent,null);assert.equal(bottom,layer(model,'bottom'));
  assert.equal(released.get(texture),1);
  actor.undress(model.scene);actor.undress(model);
  base(model,'b');
  for(const n of released.values())assert.equal(n,1);
  actor.dress(model,'a',newTop);
  const last=layer(model,'shoes');player.dispose();
  assert.equal(last.parent,null);
  assert.equal(last.children.length,0);
});
