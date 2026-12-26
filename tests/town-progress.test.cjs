const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../rules.js');

function step(s,...args){
  const result=game.act(s,...args);
  assert.ok(result.ok,args.join(' ')+' '+result.message);
  return result.state;
}
function blocked(s,...args){
  const before=structuredClone(s);
  const result=game.act(s,...args);
  assert.equal(result.ok,false,args.join(' '));
  assert.strictEqual(result.state,s);
  assert.deepEqual(s,before);
  return result.message;
}

test('portable saves preserve an exact snapshot, even if opened weeks later',()=>{
  const s=game.firstMorning(100);
  s.coins=123;s.life.full=2;s.life.portions.soup=2;
  s.cooking={kind:'tomatoEgg',step:1};s.memories.push('孩子的手记');
  const raw=game.exportSave(s),now=game.DAY*20;
  assert.equal(JSON.parse(raw).format,'xiaoman-town');
  assert.deepEqual(game.importSave(raw,now),{...s,tick:now});
  assert.equal(s.tick,100);
  assert.deepEqual(game.restore(JSON.stringify(s),now),game.catchUp(s,now));
});

test('import rejects incompatible or malformed files without substituting a new game',()=>{
  const s=game.firstMorning(0);
  const data=JSON.parse(game.exportSave(s));
  for(const bad of [null,[],{}, { ...data,version:9 },{...data,format:'other'}, {...data,state:null},
    {...s,coins:-1},{...s,life:{...s.life,water:150}}, {...s,bag:{...s.bag,other:1}},
    {...s,cooking:{kind:['tomatoEgg'],step:0}}, {...s,plots:[null]}, {...s,memories:[3]}]){
    assert.equal(game.importSave(JSON.stringify(bad)),null);
  }
  assert.equal(game.importSave('{broken'),null);
  const old={...s,plots:[null,null],coins:25};
  delete old.life;
  const migrated=game.importSave(JSON.stringify(old),200);
  assert.equal(migrated.coins,25);
  assert.equal(migrated.plots.length,14);
  assert.deepEqual(migrated.life,s.life);
});

test('each urgent need prevents unrelated activities until the right care is given',()=>{
  for(const [key,limit,phrase,solution] of [
    ['full',18,/吃饭/,['eat','plainRice']],['water',26,/喝水/,['drink']],['energy',25,/休息/,['pause']]
  ]){
    const s=game.firstMorning(0);
    s.life.cup=true;
    s.life.portions.plainRice=1;
    s.life[key]=limit;
    assert.equal(game.act(s,'activity','ball').ok,true);
    s.life[key]--;
    for(const args of [['activity','ball'],['activity','bath'],['buy','carrotSeed'],['checkout','apple=1,carrotSeed=1'],
      ['equip','can'],['greet','ginger'],['letter'],['outing','math',1]]){
      assert.match(blocked(s,...args),phrase);
    }
    if(key!=='energy'){
      blocked(s,'rest');blocked(s,'pause');
    }else{
      assert.equal(step(s,'rest').day,2);
      blocked(s,'eat','plainRice');blocked(s,'drink');
    }
    const cared=step(s,...solution);
    assert.ok(cared.life[key]>=limit);
    assert.equal(step(cared,'letter').life.letter,'bag');
  }
});

test('an empty kitchen and purse cannot strand a tired, muddy child at closing time',()=>{
  let s=game.fresh(0);s.coins=0;
  Object.assign(s.life,{minute:1320,full:0,water:0,energy:0,clean:0,fruit:0});
  s=step(s,'pause');
  blocked(s,'eat','porridge');blocked(s,'eat','lunch');blocked(s,'drink');
  s=step(s,'cook','plainRice');
  for(let i=0;i<3;i++){
    blocked(s,'eat','plainRice');
    s=step(s,'prep');
  }
  assert.equal(s.life.portions.plainRice,2);
  assert.match(blocked(s,'eat','plainRice'),/洗手/);
  s=step(s,'wash');
  s=step(s,'eat','plainRice');
  assert.equal(s.life.portions.plainRice,1);
  assert.match(blocked(s,'invite'),/喝水/);
  for(const action of ['fillKettle','boil','fillFlask','pour','drink'])s=step(s,action);
  assert.ok(step(s,'invite').life.friend);
  assert.equal(s.coins,0);
});

test('low food and water still allow food shopping, harvest, storage and cooking',()=>{
  for(const key of ['full','water']){
    let s=game.firstMorning(0);s.life[key]=0;
    s=step(s,'harvest',null,8);
    s=step(s,'collect');
    s=step(s,'pluck');
    s=step(s,'deposit','tomato','pantry');
    s=step(s,'withdraw','tomato','pantry');
    s=step(s,'buy','rice');
    s=step(s,'checkout','carrot=1,apple=1');
    s=step(s,'table');
    s=step(s,'cook','tomatoEgg');
    assert.equal(s.cooking.step,0);
    assert.equal(s.bag.egg,0);
    blocked(s,'activity','piano');
  }
});

test('a clock tick during cooking cannot block the next step or charge ingredients twice',()=>{
  let s=game.fresh(0);
  s.bag.tomato=s.bag.egg=1;
  s=step(s,'cook','tomatoEgg');
  s.life.minute=455;s.life.full=18;
  s=step(s,'clock');
  assert.deepEqual(game.life.needs(s.life),['full']);
  for(let i=0;i<3;i++)s=step(s,'prep');
  assert.equal(s.bag.tomato+s.bag.egg,0);
  assert.equal(s.life.portions.tomatoEgg,2);
  assert.ok(step(s,'eat','tomatoEgg').life.full>=18);
});

test('school and the chalk court give hints, rotate questions, and mark each success once a day',()=>{
  for(const kind of ['math','nature','drawing']){
    let s=game.fresh(0);
    s.life.portions.plainRice=4;
    s.life.flask=4;
    for(let day=1;day<=4;day++){
      const card=game.life.outing(s,kind);
      const wrong=(card.answer+1)%card.choices.length;
      assert.equal(blocked(s,'outing',kind,wrong),card.hint);
      const previous=s.life.minute;
      s=step(s,'outing',kind,card.answer);
      assert.equal(s.life.outings[kind],card.answer);
      assert.equal(s.life.minute,previous+card.minutes);
      assert.ok(s.life.log[0].includes(card.name));
      assert.ok(s.memories.at(-1).includes(card.name));
      blocked(s,'outing',kind,card.answer);
      if(s.life.clean<=60)s=step(s,'wash');
      if(s.life.water<60)s=step(step(s,'pour'),'drink');
      s=step(step(s,'eat','plainRice'),'rest');
      assert.deepEqual(s.life.outings,{});
      assert.notEqual(game.life.outing(s,kind).prompt,card.prompt);
    }
  }
});

test('visiting, hosting and reading use real choices and leave different stories in the diary',()=>{
  const s=game.firstMorning(0);
  for(const id of ['visit','host','reading']){
    const a=step(s,'outing',id,0),b=step(s,'outing',id,1);
    assert.notEqual(a.memories.at(-1),b.memories.at(-1));
    assert.ok(a.life.full<s.life.full);
    blocked(a,'outing',id,1);
    blocked(s,'outing',id,2);
    assert.deepEqual(game.importSave(game.exportSave(a),0),a);
  }
  blocked(s,'outing','constructor',0);
  blocked(s,'outing','math','1');
  const old=structuredClone(s);
  delete old.life.outings;
  assert.deepEqual(game.restore(JSON.stringify(old),0),s);
  for(const invalid of [null,[],{foo:1},{math:'1'},{host:2},{reading:-1}]){
    const bad=structuredClone(s);bad.life.outings=invalid;
    assert.equal(game.importSave(JSON.stringify(bad)),null);
  }
});
