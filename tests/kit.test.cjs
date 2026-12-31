const test=require('node:test');
const assert=require('node:assert/strict');
const game=require('../rules.js');
const notes=require('../school/notebook.js');
test('packing and unpacking food is always available, even when both meters are zero',()=>{
  const start=game.firstMorning();
  Object.assign(start.life,{water:0,full:0,lunchBox:['tomatoEgg'],flask:3});
  const packed=game.act(start,'schoolBag','both');
  assert.ok(packed.ok);
  assert.deepEqual(game.life.needs(packed.state.life),['full','water']);
  const unpacked=game.act(packed.state,'schoolBag','none');
  assert.ok(unpacked.ok);
  assert.equal(unpacked.state.life.flask,3);
  assert.deepEqual(unpacked.state.life.lunchBox,['tomatoEgg']);
});
test('a needs prompt is only requested for a care restriction, not a missing tool',()=>{
  const s=game.firstMorning();
  assert.equal(game.act(s,'activity','rope').needsCare,undefined);
  assert.match(game.act(s,'activity','rope').message,/书包/);
  notes.get(s.life,['rope']);
  for(const [full,water] of [[0,70],[70,0],[17,25]]){
    Object.assign(s.life,{full,water});
    for(const [verb,id] of [['activity','rope'],['equip','can'],['activity','ball'],['buy','tomatoSeed']]){
      const r=game.act(s,verb,id);
      assert.equal(r.needsCare,true);
      assert.equal(r.state,s);
    }
    assert.ok(game.act(s,'buy','bread').ok);
  }
  Object.assign(s.life,{full:18,water:26});
  const r=game.act(s,'activity','rope');
  assert.ok(r.ok);
  assert.deepEqual(r.state.life.notebook.items,['rope']);
  assert.match(r.state.life.log[0],/五下/);
});
