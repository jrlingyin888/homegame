const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../vendor/three.min.js');
global.window={};
require('../school/friends.js');
const {child,classroom}=window.SchoolFriends;

function meshCount(root){
  let count=0;
  root.traverseVisible(n=>{if(n.isMesh)count++});
  return count;
}

test('six distinct children keep foot and seat origins and the caller’s placement',()=>{
  const names=new Set();
  for(let i=0;i<6;i++){
    const pupil=child(T,i),root=pupil.root;
    names.add(root.name);
    const bounds=()=>new T.Box3().setFromObject(root,true);
    assert.ok(Math.abs(bounds().min.y)<.005);
    assert.ok(bounds().max.y>1.15&&bounds().max.y<1.27);
    pupil.step(.53,'sit');
    assert.ok(bounds().min.y<-.13&&bounds().max.y<.95);
    const sitting=meshCount(root);
    assert.ok(sitting<17);
    pupil.step(.53,'ride');
    assert.equal(meshCount(root),sitting-1,'pencil stays in class');
    assert.ok(bounds().min.y<-.13&&bounds().max.y<.95);
    root.position.set(-3,.18,18);root.rotation.y=.41;root.scale.setScalar(.88);
    pupil.step(1.2,'walk');
    const first=bounds();
    pupil.step(1.35,'walk');
    assert.ok(!bounds().equals(first));
    assert.deepEqual(root.position.toArray(),[-3,.18,18]);
    assert.equal(root.rotation.y,.41);
    assert.equal(root.scale.y,.88);
    pupil.dispose();
  }
  assert.equal(names.size,6);
});

test('course changes reuse one room and leave the center desk and town intact',()=>{
  const figure=new T.Group(),desk=new T.Group();
  figure.add(desk);
  const room=classroom({T,figure});
  assert.equal(meshCount(figure),0);
  for(const subject of ['chinese','math','art','nature','music','library']){
    room.enter(subject);room.step(.32);figure.updateMatrixWorld(true);
    assert.equal(figure.children.length,2);
    assert.ok(meshCount(figure)>70&&meshCount(figure)<115);
    for(const name of ['小禾','乐乐','小川','果果','阿树','桃桃','班主任']){
      const actor=figure.getObjectByName(name);
      const bounds=new T.Box3().setFromObject(actor,true);
      assert.ok(bounds.max.z<0||bounds.min.x>.63||bounds.max.x<-.86,name);
    }
    room.leave();assert.equal(meshCount(figure),0);
  }
  room.dispose();
  assert.deepEqual(figure.children,[desk]);
});
