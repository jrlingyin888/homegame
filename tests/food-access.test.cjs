const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../rules.js');
function step(s,...args){
  const result=g.act(s,...args);
  assert.ok(result.ok,args.join(' ')+' '+result.message);
  return result.state;
}
function empty(){
  const s=g.fresh(0);s.coins=0;
  Object.assign(s.life,{full:0,water:0,fruit:0});
  return s;
}
test('hungry and thirsty players can sell, fulfil orders and spend the actual proceeds',()=>{
  let s=empty();
  s.bag.egg=1;s.bag.apple=2;
  s=step(s,'sell','egg');
  assert.equal(s.coins,2);
  assert.equal(g.act(s,'sell','egg').ok,false);
  s=step(s,'deliver','apple=2',1);
  assert.equal(s.life.earned,5);
  assert.equal(s.bag.apple,0);
  s=step(s,'buy','bread');
  s=step(s,'eat','bread','bag');
  assert.equal(s.coins,3);
  assert.deepEqual(g.life.needs(s.life),['water']);
  assert.equal(g.act(s,'activity','ball').ok,false);
});
test('raw snacks use one serving from the selected location, even with duplicates',()=>{
  for(const item of ['apple','lemon','tomato']){
    for(const source of ['fridge','pantry','bag']){
      let s=empty();
      s.stores.fridge[item]=s.stores.pantry[item]=s.bag[item]=1;
      s.life.clean=40;
      assert.equal(g.act(s,'eat',item,source).ok,false);
      s=step(s,'wash');
      s=step(s,'eat',item,source);
      assert.ok(s.life.full>0);
      if(item==='apple')assert.ok(s.life.full>=18);
      assert.equal(s.life.water,0);
      assert.equal(g.available(s,item),2);
      assert.equal(g.act(s,'eat',item,source).ok,false);
    }
  }
  const s=empty();
  for(const food of ['egg','fish','chicken','wing','eggplant']){
    s.stores.fridge[food]=1;
    assert.equal(g.act(s,'eat',food,'fridge').ok,false);
  }
});
test('one ingredient can be cooked, packed and taken to school with no coins or extra purchases',()=>{
  for(const item of ['egg','tomato','radish','carrot','eggplant','fish']){
    let s=empty();
    s.stores.fridge[item]=1;
    const kind=g.life.simpleMeals[item];
    s=step(s,'cook',kind);
    assert.equal(g.available(s,item),0);
    s=step(s,'prep');
    s=g.importSave(g.exportSave(s),0);
    s=step(step(s,'prep'),'prep');
    s=step(s,'packMeal',kind);
    s=step(s,'eat',kind,1);
    assert.deepEqual(s.life.lunchBox,[kind]);
    assert.equal(s.life.portions[kind],0);
    assert.equal(s.coins,0);
    assert.deepEqual(g.life.needs(s.life),['water']);
    assert.deepEqual(g.restore(JSON.stringify(s),0),s);
  }
});
test('existing saves keep progress, fridge contents and meals with only new dishes set to zero',()=>{
  const before=empty();
  before.stores.fridge.egg=2;
  before.life.portions.stew=1;
  before.cooking={kind:'tomatoEgg',step:2};
  const old=structuredClone(before);
  for(const kind of Object.values(g.life.simpleMeals)){
    delete old.life.portions[kind];delete old.meals[kind];
  }
  assert.deepEqual(g.restore(JSON.stringify(old),0),before);
  assert.deepEqual(g.importSave(g.exportSave(old),0),before);
});
