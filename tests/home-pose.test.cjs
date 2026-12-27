const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),T=require('../vendor/three.min.js');
global.window=global;global.THREE=T;
require('../vendor/gltf-loader.js');
require('../character.js');
require('../school/gait.js');
require('../school/pupil.js');
require('../school/home-pose.js');
require('../school/decor.js');
const goods=require('../school/goods.js');
const bytes=Uint8Array.from(fs.readFileSync(require.resolve('../assets/xiaoman-wardrobe.glb'))).buffer;
const vec=(...xyz)=>new T.Vector3(...xyz);
async function rig(){
  const model=await new GLTFLoader().parseAsync(bytes,'');
  const bones={},root=new T.Group(),figure=new T.Group();
  root.add(figure);figure.add(model.scene);
  model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b;});
  return {bones,root,figure,player:XiaomanCharacter.player(model),gait:makeGait(T,model),
    pose:makeHomePose(T,model,schoolExpression(model.scene))};
}

test('seat and bed contact points follow rotated furniture across floors and growth',async()=>{
  const {bones,root,figure,player,pose}=await rig();
  try{
    for(const yaw of [0,Math.PI/2,-Math.PI/4,Math.PI])for(const scale of [1,1.15]){
      root.position.set(-4,3.24,-8);
      figure.scale.setScalar(scale);
      const seat={x:-5,y:3.88,z:-8.6,yaw};
      player.sample('SitIdle',.43,0);
      pose.align(figure,root.position,{seat},1);
      const hip=bones.pelvis.getWorldPosition(vec());
      assert.ok(hip.distanceTo(vec(seat.x,seat.y+.13*scale,seat.z))<.002);
      const foot=bones['foot.L'].getWorldPosition(vec());
      assert.ok(foot.sub(hip).dot(vec(Math.sin(yaw),0,Math.cos(yaw)))>.30*scale);
      const bed={x:-8,y:4.14,z:-9,yaw};
      player.sample('LieIdle',.38,0);
      pose.align(figure,root.position,{bed},1);
      const pillow=vec(bed.x-.92*Math.sin(yaw),bed.y+.2*scale,bed.z-.92*Math.cos(yaw));
      assert.ok(bones.head.getWorldPosition(vec()).distanceTo(pillow)<.025);
    }
  }finally{player.dispose();}
});

test('both palms follow every purchased toy while walking and sitting, then let go',async()=>{
  const {bones,figure,player,gait,pose}=await rig();
  const dolls=goods.items.filter(item=>item.kind==='doll');
  assert.ok(dolls.length>=5);
  try{
    for(const item of dolls){
      const toy=XiaomanDecor.model(T,item);
      try{
        for(let frame=0;frame<72;frame++){
          const time=frame/24,walking=frame<36;
          pose.release();
          figure.rotation.y=time;figure.scale.setScalar(1.15);
          player.sample(walking?'Walk':'SitIdle',time%1,0);
          if(walking)gait.sample({time,dt:1/24,moved:.1,held:true,run:true});
          else gait.reset();
          pose.hug(toy,time,false);
          assert.equal(toy.parent,bones.spine);
          for(const side of [-1,1]){
            const hand=bones[side>0?'hand.L':'hand.R'];
            const palm=hand.localToWorld(vec(0,.058,0));
            const contact=toy.localToWorld(vec(side*.31,.35,.253));
            assert.ok(palm.distanceTo(contact)<.01,'palm drift on '+item.id);
          }
        }
        pose.release();
        const hand=bones['hand.L'],base=hand.quaternion.clone();
        pose.hug(toy,1,true);
        const still=toy.matrix.clone();
        pose.release();pose.hug(toy,2,true);
        assert.ok(still.equals(toy.matrix));
        pose.release(true);
        assert.equal(toy.parent,null);
        assert.ok(hand.quaternion.equals(base));
      }finally{toy.geometry.dispose();toy.material.dispose();}
    }
  }finally{player.dispose();}
});
