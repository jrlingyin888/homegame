const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../rules.js');
function step(s,verb,arg,slot){
  const out=g.act(s,verb,arg,slot,s.tick);
  assert.ok(out.ok,verb+' '+out.message);
  return out.state;
}
function reject(s,...args){
  const before=structuredClone(s),out=g.act(s,...args);
  assert.equal(out.ok,false);
  assert.strictEqual(out.state,s);assert.deepEqual(s,before);
}
test('morning play leaves time for breakfast and rice and drinking water need no coins',()=>{
  let s=g.fresh(0);s.coins=0;
  for(let i=0;i<4;i++)s=step(s,'activity','ball');
  assert.deepEqual(g.life.needs(s.life),[]);
  assert.ok(s.life.water>60);
  while(s.life.minute<11*60&&!g.life.needs(s.life).length)s=step(s,'clock');
  assert.deepEqual(g.life.needs(s.life),['full']);
  reject(s,'activity','ball');
  const tired=s.life.energy;
  s.life.clean=50;
  reject(s,'eat','porridge');
  s=step(s,'cook','plainRice');
  for(let i=0;i<3;i++)s=step(s,'prep');
  s=step(step(s,'wash'),'eat','plainRice');
  assert.ok(s.life.full>20);
  for(const action of ['fillKettle','boil','fillFlask','pour','drink'])s=step(s,action);
  assert.ok(s.life.water>55);
  assert.ok(step(s,'pause').life.energy>tired);
  assert.equal(s.coins,0);
  const next=step(s,'rest');
  assert.equal(next.day,2);assert.equal(next.life.minute,450);
  assert.equal(next.life.energy,96);
  assert.ok(next.life.full<s.life.full);
  assert.ok(g.catchUp(s,g.DAY*7).life.full>=s.life.full);
});
test('the kettle, four-cup flask and cup each transfer water exactly once, even after reload',()=>{
  let s=g.fresh(0);
  const check=(kettle,flask,cup)=>{
    const l=s.life;
    assert.deepEqual([l.kettle,l.flask,l.cup],[kettle,flask,cup]);
    assert.deepEqual(g.restore(JSON.stringify(s),0),s);
    assert.deepEqual(g.importSave(g.exportSave(s),0),s);
  };
  check(0,0,false);
  for(const action of ['boil','fillFlask','pour','drink'])reject(s,action);
  s=step(s,'fillKettle');check(1,0,false);
  for(const action of ['fillKettle','fillFlask','pour','drink'])reject(s,action);
  s=step(s,'boil');check(2,0,false);
  for(const action of ['fillKettle','boil','pour','drink'])reject(s,action);
  s=step(s,'fillFlask');check(0,4,false);
  reject(s,'fillFlask');reject(s,'drink');
  for(let cups=3;cups>=0;cups--){
    s=step(s,'pour');check(0,cups,true);
    reject(s,'pour');
    s.life.water=100;reject(s,'drink');
    s.life.water=0;
    s=step(s,'drink');check(0,cups,false);
    assert.equal(s.life.glasses,4-cups);
    assert.ok(s.life.water>=26);
    reject(s,'drink');
  }
  reject(s,'pour');reject(s,'fillFlask');
  s=step(step(step(s,'fillKettle'),'boil'),'fillFlask');check(0,4,false);
});
test('a partial flask cannot be topped up, and prepared water survives sleep and time away',()=>{
  let s=g.fresh(0);
  Object.assign(s.life,{kettle:2,flask:1,cup:true});
  reject(s,'fillFlask');
  for(const next of [step(s,'rest'),g.catchUp(s,g.DAY*2)]){
    assert.deepEqual([next.life.kettle,next.life.flask,next.life.cup],[2,1,true]);
  }
  s=step(step(s,'drink'),'pour');
  s=step(s,'fillFlask');
  assert.deepEqual([s.life.kettle,s.life.flask,s.life.cup],[0,4,true]);
});
test('lemonade reserves one cup from the flask only when the recipe can begin',()=>{
  let s=g.fresh(0);
  s.life.flask=2;reject(s,'cook','lemonade');
  s.bag.lemon=1;
  s.life.flask=0;reject(s,'cook','lemonade');
  s.life.flask=2;reject(s,'cook',['lemonade']);
  s=step(s,'cook','lemonade');
  assert.equal(s.life.flask,1);
  assert.equal(s.bag.lemon,0);
  reject(s,'cook','lemonade');
  for(let i=0;i<3;i++)s=step(s,'prep');
  assert.equal(s.life.flask,1);
  assert.equal(s.life.portions.lemonade,2);
});
test('the kitchen makes two edible portions per recipe and supports saving after the first taste',()=>{
  for(const [kind,{needs}] of Object.entries(g.recipes)){
    let s=g.fresh(0);
    s.table=true;
    if(kind==='lemonade')s.life.flask=1;
    Object.assign(s.bag,needs);
    const before=s.life.full;
    s=step(s,'cook',kind);
    for(let i=0;i<3;i++)s=step(s,'prep');
    assert.equal(s.life.portions[kind],2);
    assert.ok(s.life.full<before);
    s=step(s,'eat',kind,1);
    assert.equal(s.life.portions[kind],1);
    s=g.restore(JSON.stringify(s),0);
    assert.equal(s.life.portions[kind],1);
    reject(s,'eat',kind,2);
    s=step(s,'eat',kind,1);
    reject(s,'eat',kind,1);reject(s,'eat','fish');reject(s,'eat','egg');
    assert.equal(s.age,6);
  }
});
test('harvested produce has a complete sow, tend, harvest, storage and meal path',()=>{
  for(const kind of Object.keys(g.capacity)){
    let s=step(g.fresh(0),'buy',kind+'Seed');
    s=step(s,'equip',kind+'Seed');
    s=step(s,'sow',kind,13);
    s=step(s,'compost',null,13);
    reject(s,'compost',null,13);
    s=step(s,'equip','can');
    s.life.portions.plainRice=g.capacity[kind];s.life.flask=4;
    for(let i=0;i<g.capacity[kind];i++){
      if(s.life.clean<=60)s=step(s,'wash');
      s=step(s,'eat','plainRice');
      if(s.life.water<60)s=step(step(s,'pour'),'drink');
      if(!g.rains(s))s=step(s,'water',null,13);
      s=step(s,'rest');
    }
    s=step(s,'harvest',null,13);
    assert.equal(s.bag[kind],4);
    s=step(s,'deposit',kind,'pantry');
    const [key,recipe]=Object.entries(g.recipes).find(([,r])=>r.needs[kind]);
    const other=Object.keys(recipe.needs).find(item=>item!==kind);
    s=step(s,'buy',other);
    s=step(s,'cook',key);
    assert.equal(s.stores.pantry[kind],0);
    assert.equal(s.bag[kind],3);
  }
});
test('change is credited just once, only for a complete fresh order. The purse balances.',()=>{
  let s=step(g.fresh(0),'pluck');
  reject(s,'deliver','apple=2',1);
  s=step(s,'pluck');reject(s,'pluck');
  reject(s,'deliver','apple=1',1);reject(s,'deliver','apple=2',2);
  s=step(s,'deliver','apple=2',1);assert.equal(s.coins,11);
  assert.equal(s.bag.apple,0);assert.equal(s.sold,2);
  reject(s,'deliver','apple=2',1);
  s=step(s,'checkout','rice=1,fish=1');
  assert.equal(s.coins,5);assert.equal(s.life.spent,6);assert.equal(s.life.earned,3);
  const next=step(s,'rest');
  assert.equal(next.life.order,false);reject(next,'deliver','apple=2',1);
  assert.equal(next.life.earned,0);assert.equal(next.life.spent,0);
});
test('mail, sunshine, promises and birthdays respond to what happened',()=>{
  let s=g.fresh(0);reject(s,'give');
  s.life.portions.plainRice=1;
  s=step(s,'letter');s=step(s,'rest');s=step(s,'give');reject(s,'give');
  s=step(s,'eat','plainRice');
  s=step(s,'hang');reject(s,'fold');
  s=step(step(s,'pause'),'pause');s=step(s,'fold');
  s=step(step(s,'invite'),'activity','hopscotch');assert.ok(s.life.played);
  s=step(s,'rest');assert.ok(g.rains(s));reject(s,'hang');
  assert.equal(g.catchUp(s,26*g.DAY).age,7);
  const evening=g.fresh(0);
  for(let i=0;i<200;i++)g.life.act(evening,'clock',null,null,{});
  assert.equal(evening.life.minute,1320);
});
test('v1 local and exported saves keep old portions and in-progress lemonade, defaulting only missing fields',()=>{
  const expected=g.fresh(0);
  expected.life.portions.tomatoEgg=1;
  expected.cooking={kind:'lemonade',step:1};
  const old=structuredClone(expected);
  delete old.meals.plainRice;delete old.life.portions.plainRice;
  for(const field of ['kettle','flask','cup'])delete old.life[field];
  for(const s of [g.restore(JSON.stringify(old),0),g.importSave(g.exportSave(old),0)]){
    assert.deepEqual(s,expected);
    assert.equal(step(step(s,'prep'),'prep').life.portions.lemonade,2);
  }
  for(const invalid of [{kettle:3},{kettle:'1'},{flask:null},{flask:-1},{flask:5},{flask:1.5},
    {cup:1},{cup:'true'},{portions:{...expected.life.portions,plainRice:-1}}]){
    const bad={...expected,life:{...expected.life,...invalid}};
    assert.equal(g.importSave(g.exportSave(bad),0),null);
  }
});
test('six-plot pre-town save migrates with time, possessions, pets and current recipe intact',()=>{
  const s=g.fresh(0);
  delete s.life;
  s.plots.length=6;s.plots[4]={kind:'tomato',watered:true,growth:1};
  s.coins=37;s.cats.ginger=true;s.bag.egg=2;s.stores.fridge.wing=2;s.cooking={kind:'tomatoEgg',step:1};
  delete s.bag.carrotSeed;delete s.bag.eggplantSeed;
  for(const k of Object.keys(g.life.names))for(const store of [s.bag,...Object.values(s.stores)])delete store[k];
  for(const k of Object.keys(g.life.recipes))delete s.meals[k];
  const n=g.restore(JSON.stringify(s),0);
  assert.equal(n.coins,37);assert.equal(n.bag.egg,2);assert.equal(n.stores.fridge.wing,2);
  assert.equal(n.plots.length,14);assert.deepEqual(n.plots[4],s.plots[4]);
  assert.equal(n.cats.ginger,true);assert.deepEqual(n.cooking,s.cooking);
  assert.deepEqual(n.life,g.fresh(0).life);
  n.life.full=-1;assert.deepEqual(g.restore(JSON.stringify(n),0),g.fresh(0));
});
