const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

test('Xiaoman ships as a skinned Blender character with the full set of distinct game actions',()=>{
  const filename=path.join(__dirname,'../assets/xiaoman.glb');
  assert.ok(fs.existsSync(filename),'the offline game needs the Blender GLB');
  const bytes=fs.readFileSync(filename);
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(4),2);
  const model=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert.match(model.asset.generator,/Blender/);
  assert.ok(model.skins.some(skin=>skin.joints.length>=16));
  for(const side of ['L','R'])assert.ok(model.nodes.some(node=>node.name==='hand.'+side));
  for(const name of ['Idle','Walk','CarryIdle','CarryWalk','SitDown','SitIdle','StandUp','LieDown','LieIdle','GetUp','Sow','Water','Harvest','Collect','Buy','Pet','Wash','Stir','Serve','SetTable']){
    const clip=model.animations.find(animation=>animation.name===name);
    assert.ok(clip,name+' must be exported as its own action');
    assert.ok(clip.channels.length>=6,name+' needs animated joints');
    assert.ok(clip.samplers.some(sampler=>model.accessors[sampler.input].count>=4),name+' needs intermediate frames');
  }
  assert.ok(model.images?.every(item=>!item.uri)||!model.images,'textures have to travel with the model');
  const binStart=28+bytes.readUInt32LE(12);
  for(const accessor of model.accessors.filter(item=>item.componentType===5126)){
    const view=model.bufferViews[accessor.bufferView];
    const width=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[accessor.type];
    assert.ok(width);
    const start=binStart+(view.byteOffset||0)+(accessor.byteOffset||0);
    for(let index=0; index<accessor.count; index++){
      const offset=start+index*(view.byteStride||width*4);
      for(let component=0;component<width;component++)assert.ok(Number.isFinite(bytes.readFloatLE(offset+component*4)));
    }
  }
});
