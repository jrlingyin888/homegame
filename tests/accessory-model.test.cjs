// Exercise the production GLB, garment meshes, animated cloth and bag harness.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const Catalog=require('../school/fashion/catalog.js');
const {accessory,extraKeys,favorites,sets}=Catalog;
const bytes=fs.readFileSync(path.join(__dirname,'../assets/xiaoman-wardrobe.glb')).toString('base64');
global.window=global;global.THREE=T;
global.document={getElementById:id=>id==='xiaoman-asset'?{textContent:bytes}:null};
require('../vendor/gltf-loader.js');require('../character.js');
require('../school/gait.js');require('../school/bag-model.js');
for(const file of ['kit','extras','bottom','top','head','glasses','knits'])require('../school/fashion/'+file+'.js');
window.AtelierPrint={fabric:(base,accent,kind)=>({base,accent,kind})};
const actor=XiaomanCharacter;
const part=(m,slot)=>m.scene.getObjectByName('atelier-'+slot);
function finite(mesh){
  const {position,normal,skinWeight,skinIndex}=mesh.geometry.attributes;
  assert.ok(mesh.isSkinnedMesh&&position.count);
  assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
  assert.equal(position.count,skinWeight.count);
  for(let i=0;i<position.count;i++){
    const w=new T.Vector4().fromBufferAttribute(skinWeight,i);
    assert.ok(Math.abs(w.x+w.y+w.z+w.w-1)<.0001);
    assert.ok(skinIndex.getX(i)<mesh.skeleton.bones.length);
  }
}
test('every drawer item can be inspected on its own, including unmerged lens and embroidered details',async()=>{
  const m=await actor.loadBase();
  try{
    for(const slot of extraKeys)for(const id of Object.keys(accessory[slot][1])){
      const data=Catalog.make(slot,id);
      const {kit}=actor.fashionKit(m,slot,data,null,true);
      assert.equal(kit.display,true);
      assert.ok(kit.root.children.length>1,id);
      for(const mesh of kit.root.children)finite(mesh);
      kit.dispose();assert.equal(part(m,slot),undefined);
    }
    const shirt=actor.fashionKit(m,'top',sets[0].top,null,true);
    assert.ok(shirt.kit.root.children.some(mesh=>mesh.userData.skinPatch));
    shirt.kit.dispose();
  }finally{actor.player(m).dispose()}
});

test('all complete looks follow the same skeleton and the running scarf settles on sitting',async()=>{
  const m=await actor.load(),player=actor.player(m);
  try{
    for(const {look} of favorites){
      actor.dress(m,'a',look);
      for(const key of extraKeys){
        const node=part(m,key);
        assert.equal(!!node,!!look[key]);
        if(!node)continue;
        assert.ok(node.children.length>0&&node.children.length<=2);
        for(const mesh of node.children){
          finite(mesh);
          assert.equal(mesh.skeleton,part(m,'hair').children[0].skeleton);
        }
      }
      const cloth=part(m,'scarf')?.children.find(n=>n.geometry.attributes.position.usage===T.DynamicDrawUsage);
      if(!cloth)continue;
      const p=cloth.geometry.attributes.position,rest=p.array.slice(),version=p.version;
      player.sample('Walk',.24,.2);
      actor.tick(m,.25,0,'run');
      assert.notDeepEqual(p.array,rest);assert.ok(p.version>version);
      player.sample('SitIdle',.22,.2);actor.tick(m,.66,0,'seat');
      assert.deepEqual(p.array,rest);
    }
  }finally{player.dispose()}
});

test('under the bicycle helmet only the hat and clip are removed, and the original look comes back intact',async()=>{
  const m=await actor.load(),bank=new T.Group();bank.add(m.scene);
  const design=structuredClone(favorites[0].look);
  design.glasses={...Catalog.make('glasses','sun'),color:'#303764'};
  const original=structuredClone(design);
  try{
    actor.dress(m,'c',design);
    const glasses=part(m,'glasses'),scarf=part(m,'scarf'),socks=part(m,'socks');
    const frames=glasses.children.filter(c=>!c.material.transparent);
    assert.equal(frames.length,1);
    assert.equal(glasses.children.filter(c=>c.material.transparent&&!c.material.depthWrite).length,1);
    const braid=()=>part(m,'hair').children.find(o=>o.morphTargetInfluences);
    assert.ok(braid());
    actor.helmet(bank,true);
    actor.dress(m.scene,'a',structuredClone(design));
    assert.ok(!part(m,'hat')&&!part(m,'clip')&&!braid());
    assert.equal(part(m,'glasses'),glasses);
    assert.equal(part(m,'scarf'),scarf);assert.equal(part(m,'socks'),socks);
    actor.tick(bank,.43,1/60,'cycle');
    actor.helmet(bank,false);
    assert.ok(part(m,'hat')&&part(m,'clip')&&braid());
    assert.deepEqual(design,original);
    actor.dress(m,'b',sets[0]);
    assert.ok(extraKeys.every(k=>!part(m,k)));
    actor.dress(m,'c');
    assert.ok(m.scene.getObjectByName('Xiaoman').children.every(c=>!c.name.startsWith('atelier-')));
  }finally{actor.player(m).dispose()}
});

test('only connected layers are refitted when hats, scarves or socks are removed',async()=>{
  const m=await actor.load();
  const look=structuredClone(favorites[0].look);
  try{
    actor.dress(m,'a',look);
    const before=Object.fromEntries(['top','hair','bottom','shoes',...extraKeys].map(k=>[k,part(m,k)]));
    actor.dress(m.scene,'a',structuredClone(look));
    for(const k in before)assert.equal(part(m,k),before[k]);
    look.hat=null;delete look.scarf;look.socks=null;
    actor.dress(m,'a',look);
    for(const k of ['top','hair','shoes','clip'])assert.notEqual(part(m,k),before[k]);
    for(const k of ['bottom','glasses'])assert.equal(part(m,k),before[k]);
    for(const k of ['hat','scarf','socks']){
      assert.equal(part(m,k),undefined);
      assert.equal(before[k].children.length,0);
      assert.equal(actor.fashionKey(k,look[k],look),null);
    }
  }finally{actor.player(m).dispose()}
});

test('replacing a backpack mid-stride moves the new bag and frees the old shoulder harness',async()=>{
  const m=await actor.load(),player=actor.player(m),gait=makeGait(T,m);
  const spine=m.scene.getObjectByName('spine');
  const run=time=>gait.sample({time,dt:1/60,moved:2.95/60,run:true,style:'a',action:'run',weight:1});
  try{
    const first=BagModel.wear(T,spine,favorites[0].look.bag);
    const harness=first.parent;
    assert.ok(first.scale.x>=.4);
    assert.ok(first.position.z+first.scale.x*.175<-.13);
    const strap=harness.children.find(o=>o.isMesh);
    assert.ok(strap.geometry.attributes.position.array.every(Number.isFinite));
    let disposed=0;strap.geometry.addEventListener('dispose',()=>disposed++);
    run(.2);
    const next=BagModel.wear(T,spine,favorites[1].look.bag);
    assert.equal(disposed,1);assert.equal(harness.parent,null);
    assert.equal(spine.getObjectByName('小满的书包'),next);
    const rest=next.position.y,previous=first.position.y;
    let bounce=0,swing=0;
    for(let i=0;i<28;i++){
      run(.22+i/60);
      bounce=Math.max(bounce,Math.abs(next.position.y-rest));
      swing=Math.max(swing,Math.abs(next.userData.charm.rotation.z));
    }
    assert.ok(bounce>.005&&swing>.01);
    assert.equal(first.position.y,previous);
    gait.reset();assert.equal(next.position.y,rest);
    assert.equal(next.userData.charm.rotation.z,0);
  }finally{player.dispose()}
});
