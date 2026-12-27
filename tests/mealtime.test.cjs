const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../rules.js');

function step(s,...args){
  const out=game.act(s,...args);
  assert.ok(out.ok,game.life.time(s.life.minute)+' '+args.join(' ')+' '+out.message);
  return out.state;
}
function until(s,minute){
  while(s.life.minute<minute){
    s=step(s,'clock');
    assert.deepEqual(game.life.needs(s.life),[],game.life.time(s.life.minute));
  }
  assert.equal(s.life.minute,minute);
  return s;
}
function cook(s,kind){
  s=step(s,'cook',kind);
  for(const _ of game.recipes[kind].steps)s=step(s,'prep');
  return s;
}
const glass=s=>step(step(s,'pour'),'drink');

test('one portion per meal and one flask cover a full school day, including a saved lunch',()=>{
  let s=cook(game.firstMorning(0),'plainRice');
  assert.equal(s.life.minute,8*60);
  s=step(s,'eat','plainRice');
  s=step(s,'packMeal','plainRice');
  for(const action of ['fillKettle','boil','fillFlask'])s=step(s,action);
  s=step(glass(s),'schoolBag','both');
  s=step(s,'outing','math',game.life.outing(s,'math').answer);
  s=until(s,12*60);
  s=game.importSave(game.exportSave(s),s.tick);
  s=glass(step(s,'eatBox','plainRice'));
  s=step(s,'outing','nature',game.life.outing(s,'nature').answer);
  s=step(s,'activity','ball');
  s=step(s,'harvest',null,8);
  s=step(s,'collect');
  s=until(s,17*60+25);
  s=step(cook(s,'tomatoEgg'),'wash');
  assert.equal(s.life.minute,18*60);
  s=glass(step(s,'eat','tomatoEgg'));
  s=until(s,22*60);
  assert.equal(s.life.eaten,3);
  assert.equal(s.life.glasses,3);
  assert.equal(s.life.flask,1);
  assert.equal(s.life.portions.tomatoEgg,1);
  assert.deepEqual(game.life.needs(step(s,'rest').life),[]);
});

test('early lunch and a single glass from empty last even through a late dinner time',()=>{
  for(const [action,food] of [['eat','gardenRice'],['eatBox','soup'],['eat','lunch'],['eat','bread']]){
    let s=game.fresh(0);
    Object.assign(s.life,{minute:11*60+30,full:0,water:0,flask:1});
    s.life.portions.gardenRice=1;s.life.lunchBox=['soup'];s.journal.lunch=1;s.bag.bread=1;
    s=step(s,action,food);
    assert.deepEqual(game.life.needs(s.life),['water']);
    s=glass(s);
    until(s,18*60+30);
  }
});

test('the same elapsed time costs the same food and water in games, chores and quiet play',()=>{
  const a=game.firstMorning(0);
  let busy=structuredClone(a);
  for(let i=0;i<4;i++)busy=step(busy,'activity','ball');
  busy=step(busy,'harvest',null,8);
  const quiet=until(a,busy.life.minute);
  assert.equal(busy.life.full,quiet.life.full);
  assert.equal(busy.life.water,quiet.life.water);
  assert.ok(busy.life.energy<quiet.life.energy);
  const late=game.fresh(0);
  late.life.minute=1320;
  const after=step(late,'activity','ball');
  assert.equal(after.life.full,late.life.full);
  assert.equal(after.life.water,late.life.water);
});

test('breakfast, lunch and dinner labels are optional, disappear after eating and do not reopen at night',()=>{
  let s=game.fresh(0);
  s.life.portions.plainRice=6;s.life.flask=4;
  for(const [hour,name] of [[8,'早餐'],[12,'午餐'],[18,'晚餐']]){
    s=until(s,hour*60);
    assert.equal(game.life.mealHint(s.life),name);
    assert.ok(game.act(s,'activity','piano').ok);
    s=glass(step(s,'eat','plainRice'));
    assert.equal(game.life.mealHint(s.life),'');
    s=until(s,hour*60+120);
    assert.equal(game.life.mealHint(s.life),'');
  }
  assert.equal(game.life.mealHint(until(s,1320).life),'');
});
