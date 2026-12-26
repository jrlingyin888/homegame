const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../rules.js');

function step(s,...args){
  const before=structuredClone(s);
  const result=game.act(s,...args);
  assert.ok(result.ok,args.join(' ')+' '+result.message);
  assert.deepEqual(s,before);
  assert.deepEqual(game.importSave(game.exportSave(result.state),result.state.tick),result.state);
  return result.state;
}
function reject(s,...args){
  const before=structuredClone(s);
  const result=game.act(s,...args);
  assert.equal(result.ok,false,args.join(' '));
  assert.strictEqual(result.state,s);
  assert.deepEqual(s,before);
}
function cook(s,kind){
  s=step(s,'cook',kind);
  for(const _ of game.recipes[kind].steps)s=step(s,'prep');
  return s;
}
function packed(){
  let s=game.fresh(0);
  s.life.flask=2;
  s.life.portions.plainRice=2;
  s=step(s,'packMeal','plainRice');
  return step(s,'schoolBag','both');
}

test('from the stove to school, two different dishes and a flask use real portions and water',()=>{
  let s=game.fresh(0);
  s.bag.tomato=s.bag.egg=1;
  s=cook(cook(s,'plainRice'),'tomatoEgg');
  for(const action of ['fillKettle','boil','fillFlask'])s=step(s,action);
  for(const kind of ['plainRice','tomatoEgg'])s=step(s,'packMeal',kind);
  assert.deepEqual(s.life.lunchBox,['plainRice','tomatoEgg']);
  reject(s,'packMeal','plainRice');
  s=step(s,'schoolBag','both');
  assert.ok(s.life.packedLunch&&s.life.packedWater);
  s=step(s,'eatBox','tomatoEgg');
  assert.deepEqual(s.life.lunchBox,['plainRice']);
  assert.ok(s.life.packedLunch);
  reject(s,'eatBox','tomatoEgg');
  s=step(s,'eatBox','plainRice');
  assert.deepEqual(s.life.lunchBox,[]);
  assert.equal(s.life.packedLunch,false);
  assert.equal(s.life.eaten,2);
  assert.equal(s.life.portions.plainRice,1);
  assert.equal(s.life.portions.tomatoEgg,1);
  s=step(step(s,'pour'),'drink');
  assert.equal(s.life.flask,3);
  assert.ok(s.life.packedWater);
});

test('two portions of one dish can be packed and returned one at a time, never duplicated',()=>{
  let s=cook(game.fresh(0),'plainRice');
  for(let i=0;i<2;i++)s=step(s,'packMeal','plainRice');
  assert.deepEqual(s.life.lunchBox,['plainRice','plainRice']);
  reject(s,'eat','plainRice');
  reject(s,'unpackMeal','soup');
  reject(s,'eatBox','plainRice',2);
  s=step(s,'unpackMeal','plainRice');
  assert.deepEqual(s.life.lunchBox,['plainRice']);
  assert.equal(s.life.portions.plainRice,1);
  s=step(s,'eatBox','plainRice');
  reject(s,'unpackMeal','plainRice');
  assert.equal(s.life.portions.plainRice,1);
});

test('only cooked food fits the lunch box and the bag cannot acquire missing supplies',()=>{
  let s=game.fresh(0);
  s.life.portions.lemonade=2;s.bag.apple=1;s.journal.lunch=1;
  for(const kind of ['plainRice','lemonade','apple','lunch','constructor',['soup'],null]){
    for(const action of ['packMeal','unpackMeal','eatBox'])reject(s,action,kind);
  }
  for(const mode of ['both','water','lunch','other',['both'],null])reject(s,'schoolBag',mode);
  s.life.cup=true;
  reject(s,'schoolBag','water');
  s.life.portions.soup=1;
  s=step(s,'packMeal','soup');
  reject(s,'packMeal','soup');
  reject(s,'schoolBag','both');
  s=step(s,'schoolBag','lunch');
  assert.ok(s.life.packedLunch&&!s.life.packedWater);
  reject(s,'schoolBag','water');
});

test('packed items must be explicitly removed before changing the recipe or using the water for lemonade',()=>{
  let s=packed();s.bag.lemon=1;
  reject(s,'packMeal','plainRice');
  reject(s,'unpackMeal','plainRice');
  reject(s,'cook','lemonade');
  s=step(s,'schoolBag','water');
  assert.ok(!s.life.packedLunch&&s.life.packedWater);
  s=step(s,'unpackMeal','plainRice');
  assert.equal(s.life.portions.plainRice,2);
  s=step(s,'schoolBag','none');
  assert.ok(!s.life.packedLunch&&!s.life.packedWater);
  assert.equal(s.life.flask,2);
  s=step(s,'cook','lemonade');
  assert.equal(s.life.flask,1);
});

test('the last poured cup travels with the packed flask until it is drunk, then the flask can be filled again',()=>{
  let s=packed();
  s.life.kettle=2;
  s=step(step(s,'pour'),'drink');
  s=step(s,'pour');
  assert.equal(s.life.flask,0);
  assert.ok(s.life.cup&&s.life.packedWater);
  reject(s,'pour');reject(s,'fillFlask');
  s=step(s,'schoolBag','water');
  s.life.water=100;reject(s,'drink');
  s.life.water=0;
  s=step(s,'drink');
  assert.ok(!s.life.packedWater&&!s.life.cup);
  reject(s,'schoolBag','water');
  s=step(s,'fillFlask');
  assert.equal(s.life.flask,4);
  assert.equal(s.life.packedWater,false);
});

test('hungry and thirsty children can pack, unpack and eat under the normal handwashing and fullness rules',()=>{
  let s=game.fresh(0);
  Object.assign(s.life,{full:0,water:0,clean:60,flask:1});
  s.life.portions.soup=1;
  s=step(s,'packMeal','soup');
  s=step(s,'unpackMeal','soup');
  s=step(s,'packMeal','soup');
  s=step(s,'schoolBag','both');
  reject(s,'eatBox','soup');
  s=step(s,'wash');
  s.life.full=95;reject(s,'eatBox','soup');
  s.life.full=0;
  s=step(s,'eatBox','soup');
  assert.ok(s.life.full>=18&&s.life.water<26);
  reject(s,'activity','ball');
  s=step(step(s,'pour'),'drink');
  assert.ok(step(s,'activity','ball'));
});

test('sleep, time away and restore preserve table portions, boxed portions and poured water',()=>{
  const s=step(packed(),'pour');
  for(const next of [step(s,'rest'),game.restore(JSON.stringify(s),game.DAY*3)]){
    for(const key of ['portions','lunchBox','packedLunch','packedWater','flask','cup']){
      assert.deepEqual(next.life[key],s.life[key],key);
    }
  }
});

test('old saves gain empty lunch storage and malformed or impossible packed states are rejected',()=>{
  const s=game.fresh(0);
  s.life.portions.tomatoEgg=2;
  const legacy=structuredClone(s);
  for(const key of ['lunchBox','packedLunch','packedWater'])delete legacy.life[key];
  assert.deepEqual(game.restore(JSON.stringify(legacy),0),s);
  assert.deepEqual(game.importSave(game.exportSave(legacy),0),s);
  for(const change of [{lunchBox:null},{lunchBox:{}},{lunchBox:['plainRice','soup','stew']},
    {lunchBox:['lemonade']},{lunchBox:['constructor']},{lunchBox:[['soup']]},{lunchBox:['egg']},
    {packedLunch:1},{packedWater:'true'},{packedLunch:true},{packedWater:true}]){
    const bad={...s,life:{...s.life,...change}};
    assert.equal(game.importSave(game.exportSave(bad),0),null);
  }
});
