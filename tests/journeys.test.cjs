const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../rules.js');
function ready(){
  const s=game.firstMorning(0);
  Object.assign(s.life,{full:99,water:95});
  return s;
}
function step(s,type,id,n){
  const before=JSON.stringify(s),out=game.act(s,type,id,n,0);
  assert.ok(out.ok,[type,id,n,out.message].join(' '));
  assert.equal(JSON.stringify(s),before);
  assert.deepEqual(game.importSave(game.exportSave(out.state),0),out.state);
  return out.state;
}
const play=(s,id,...choices)=>choices.reduce((p,n)=>step(p,'story',id,n),s);
function reject(s,id,n){
  const out=game.act(s,'story',id,n);
  assert.equal(out.ok,false);
  assert.equal(out.state,s);
}
test('v1 device and portable saves acquire a journal without changing any old fields',()=>{
  const s=ready(),legacy=structuredClone(s);
  assert.ok(s.journal);
  delete legacy.journal;
  for(const raw of [JSON.stringify(legacy),game.exportSave(legacy)])assert.deepEqual(game.importSave(raw,0),s);
  assert.deepEqual(game.restore(JSON.stringify(legacy),0),s);
  for(const journal of [null,[],{...s.journal,bank:-1},{...s.journal,daily:{...s.journal.daily,bag:999}},
    {...s.journal,tune:'<img>'},{...s.journal,unknown:true}])
    assert.equal(game.importSave(game.exportSave({...s,journal})),null);
});
test('all twelve activities have an entry point, reject bogus choices and respect care',()=>{
  const s=ready();assert.equal(game.journeys?.ideas.length,12);
  for(const id of game.journeys.ideas){
    const card=game.journeys.card(s,id);
    assert.ok(card.place&&card.title&&card.hint);
    reject(s,id,999);
    const tired=ready();tired.life.energy=0;
    const choice=card.choices[0]?.n??1;
    assert.equal(game.act(tired,'story',id,choice).ok,game.act(s,'story',id,choice).ok);
    for(const key of ['water','full']){
      const low=ready();low.life[key]=0;
      reject(low,id,card.choices[0]?.n??1);
    }
  }
  for(const id of ['constructor','__proto__','x'])reject(s,id,1);
});
test('boots can splash and dry on a wet day, pack the school bag and return borrowed crayons',()=>{
  let s=ready();s.day=3;
  s=play(s,'shoes',2,3);assert.equal(s.journal.daily.shoes,3);
  s=play(s,'shoes',4);assert.ok(game.journeys.card(s,'shoes').done);
  s=play(s,'pack',1,2,3,5,6);assert.ok(game.journeys.card(s,'pack').done);
  s=step(s,'rest');assert.equal(s.journal.daily.bag,0);
  reject(s,'shoes',3);
});
test('savings conserve real coins, let you buy stickers and a permanent kite once',()=>{
  let s=ready();reject(s,'savings',2);
  s=play(s,'savings',1,1,2,3,1,1,4);
  assert.equal(s.coins,4);assert.equal(s.journal.bank,0);assert.equal(s.journal.kite,1);
  assert.equal(s.life.spent-s.life.earned,4);
  reject(s,'savings',4);
  s.coins=0;reject(s,'savings',1);reject(s,'savings',3);
});
test('school book follows the bookmark home, read before choosing the night light',()=>{
  let s=play(ready(),'library',2);
  s=play(s,'bedtime',1,2,3,5);
  assert.equal(s.journal.lamp,2);assert.ok(game.journeys.card(s,'bedtime').done);
  s=step(s,'rest');assert.equal(s.journal.book,2);
  s=play(s,'library',3);assert.equal(s.journal.book,0);
});
test('visit Duoduo, leave a note when she goes out and open the door the next morning',()=>{
  let s=play(ready(),'visit',1,2);
  assert.ok(s.journal.box);
  s=step(s,'rest');s=play(s,'visit',4);
  assert.equal(s.journal.note,s.day);
  s=step(s,'rest');assert.equal(game.journeys.card(s,'visit').place,'home');
  s=play(s,'visit',5);assert.equal(s.journal.note,0);assert.equal(s.journal.daily.guest,1);
});
test('shared meal takes a carrot only once and delivers a portion to the dinner table',()=>{
  const start=ready();reject(start,'potluck',1);start.stores.fridge.carrot=1;
  const s=play(start,'potluck',1,2,3);
  assert.equal(s.stores.fridge.carrot,0);assert.equal(s.life.portions.soup,1);
  reject(s,'potluck',3);assert.equal(play(ready(),'potluck',4,2,3).life.portions.soup,1);
});
test('puppy water, brush, mat and favourite toy persist alongside the birthday photo',()=>{
  let s=step(ready(),'petcare');s=play(s,'dog',1,2,4);
  s=play(s,'party',1,2,4);
  assert.equal(s.journal.ball,2);assert.equal(s.journal.photo,2);
  s=step(s,'rest');assert.equal(s.journal.ball,2);assert.equal(s.journal.photo,2);
});
test('kite wind, swap and repair, bicycle route and two film endings are interactive',()=>{
  let s=ready();reject(s,'kite',1);
  s=play(s,'kite',3,2,4);assert.ok(game.journeys.card(s,'kite').done);
  s=play(s,'swap',1,3,4);assert.ok(game.journeys.card(s,'swap').done);
  reject(s,'post',7);s=play(s,'post',1,5,7,8,9);assert.ok(game.journeys.card(s,'post').done);
  s=play(s,'movie',1,2);
  assert.notEqual(play(s,'movie',3).memories.at(-1),play(s,'movie',4).memories.at(-1));
});
test('plan all six delivery routes on the map and keep each letter with its address',()=>{
  const stops=['neighborHome','duoduoHome','library'];
  for(const first of [1,2,3])for(const second of [1,2,3]){
    if(first===second)continue;
    const start=play(ready(),'post',first);
    assert.equal(game.journeys.card(start,'post').place,'postOffice');
    reject(start,'post',first+3);
    const broken=structuredClone(start);
    broken.journal.daily.secondStop=first;
    assert.equal(game.importSave(game.exportSave(broken)),null);
    let s=play(start,'post',second+3);
    const order=[first,second,6-first-second];
    for(let i=0;i<3;i++){
      assert.equal(game.journeys.card(s,'post').place,stops[order[i]-1]);
      reject(s,'post',i===0?8:7);
      s=play(s,'post',7+i);
    }
    assert.ok(game.journeys.card(s,'post').done);
  }
});
test('both umbrella endings are readable next morning, never before the gift',()=>{
  for(const n of [4,5]){
    let s=play(ready(),'umbrella',1,2,3,n);assert.equal(s.journal.ending,n-3);
    assert.match(game.journeys.card(s,'umbrella').hint,/明天/);
    s=step(s,'rest');assert.match(game.journeys.card(s,'umbrella').hint,n===4?/鞋子/:/蜗牛/);
  }
});
test('school science, greenhouse and art survive a night, tomato can go home or into lunch',()=>{
  let s=play(ready(),'beans',1);reject(s,'beans',2);
  s=play(s,'garden',1,2);reject(s,'garden',3);
  s=step(s,'rest');s=play(s,'beans',2,3);s=play(s,'garden',2);
  s=step(s,'rest');
  const lunch=play(s,'garden',3);
  assert.equal(lunch.journal.lunch,1);
  lunch.life.full=0;
  const fed=step(lunch,'eat','lunch');
  assert.ok(fed.life.full>=18);
  assert.equal(fed.journal.lunch,0);
  assert.equal(game.act(fed,'eat','lunch').ok,false);
  assert.equal(play(s,'garden',4).bag.tomatoSeed,1);
  s=play(s,'art',1,4);assert.equal(s.journal.artwork,2);
});
test('school rhythm, duty, lunch helper, old photograph and the relay all have consequences',()=>{
  let s=play(ready(),'music',1,3,2);assert.equal(s.journal.tune,'132');
  s=play(s,'duty',2);s=play(s,'canteen',1,2);s=play(s,'tree',1,2);
  s=play(s,'sports',1,2,3);
  for(const id of ['music','duty','canteen','tree','sports'])assert.ok(game.journeys.card(s,id).done);
  s.life.full=0;assert.equal(game.act(s,'eat','lunch').ok,false);
});

test('follow the clue to find Duoduo and pick the ending projected at the outdoor cinema',()=>{
  let s=ready();s.day=2;
  assert.equal(game.journeys.card(s,'find').place,'library');
  s=play(s,'find',1);assert.equal(game.journeys.away(s),false);
  assert.ok(game.journeys.card(s,'visit').done);
  assert.equal(play(s,'movie',1,2,4).journal.film,2);
  assert.equal(play(s,'movie',1,2,3).journal.film,1);
});
test('work in the garden has its own result even when the seed goes home',()=>{
  let s=ready();s.journal.garden=3;
  s=play(s,'garden',4);
  assert.ok(game.journeys.card(s,'garden').done);
  assert.equal(game.journeys.card(step(s,'rest'),'garden').done,false);
});
