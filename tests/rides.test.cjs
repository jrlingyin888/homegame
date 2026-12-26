const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../vendor/three.min.js');
global.window=global;
require('../school/rides.js');
const {list,build}=ParkRides;
test('六个分区各有六项独立设施',()=>{
  assert.equal(list.length,36);
  for(const field of ['id','name','hint'])assert.equal(new Set(list.map(r=>r[field])).size,36);
  for(let zone=0;zone<6;zone++)assert.equal(list.filter(r=>r.zone===zone).length,6);
  for(const entry of list){
    assert.match(entry.id,/^[a-z]+$/);
    assert.ok(['spin','swing','jump','fly','drive','cruise'].includes(entry.control));
  }
});
test('实际网格范围、两人同乘、时间动画和方向输入',()=>{
  let calls=0;
  for(const entry of list){
    const {root,seats,update}=build(T,entry);
    assert.ok(seats.length>=2,entry.name);
    root.traverse(o=>{if(o.isMesh)calls++});
    const pose=(t,s,b)=>{
      update(t,s,b);root.updateMatrixWorld(true);
      return seats.slice(0,2).map(o=>o.getWorldPosition(new T.Vector3()));
    };
    const start=pose(0,0,0),bounds=new T.Box3();
    const moved=[false,false];
    for(let j=0;j<36;j++){
      const [a,b]=pose(j*.393,-1+2*(j%2),j%3===0?1:0);
      assert.ok(a.distanceTo(b)>.42,entry.name);
      for(const [i,pos] of [a,b].entries())if(pos.distanceTo(start[i])>.1)moved[i]=true;
      bounds.expandByObject(root,true);
    }
    assert.deepEqual(moved,[true,true],entry.name);
    for(const k of ['x','z'])assert.ok(bounds.min[k]>=-4.6&&bounds.max[k]<=4.6,entry.name);
    assert.ok(bounds.min.y>=-.001&&bounds.max.y<9,entry.name);
    const left=pose(1.34,-1,.5)[0],right=pose(1.34,1,.5)[0];
    assert.ok(left.distanceTo(right)>.001,entry.name);
    assert.ok(pose(0,0,0)[0].distanceTo(start[0])<.0001,entry.name);
  }
  assert.ok(calls<230);
});
