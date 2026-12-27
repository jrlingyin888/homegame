const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../rules.js');
const step=(s,...args)=>{
  const result=game.act(s,...args);
  assert.ok(result.ok,game.life.time(s.life.minute)+' '+args.join(' ')+' '+result.message);
  return result.state;
};

function busyDay(nap){
  let s=game.firstMorning(0);
  s.life.portions.plainRice=3;s.life.flask=4;
  function playUntil(end){
    while(s.life.minute<end){
      s=step(s,'activity',end-s.life.minute>=10?'ball':'hopscotch');
      assert.ok(s.life.energy>=25||s.life.minute>=1230,'early exhaustion at '+game.life.time(s.life.minute));
    }
  }
  for(const hour of [8,12,18]){
    playUntil(hour*60-5);
    s=step(s,'wash');
    s=step(step(step(s,'eat','plainRice'),'pour'),'drink');
    if(nap&&hour===12)s=step(s,'pause');
  }
  playUntil(1320);
  assert.deepEqual(game.life.needs(s.life),[]);
  return s;
}

test('an active day can reach bedtime with three meals and no nap, and a nap still helps',()=>{
  const a=busyDay(false),b=busyDay(true);
  assert.ok(b.life.energy>a.life.energy);
  for(const s of [a,b]){
    assert.equal(s.day,1);
    assert.equal(s.life.eaten,3);
    assert.equal(s.life.glasses,3);
    const after=step(s,'activity','ball');
    assert.equal(after.life.energy,s.life.energy,'the stopped clock cannot drain energy');
    const next=step(after,'rest');
    assert.deepEqual([next.day,next.life.minute,next.life.energy,next.life.napped],[2,450,96,false]);
  }
});

test('the noon suggestion clears after a half hour nap, survives saving and returns the next day',()=>{
  const s=game.fresh(0);
  s.life.minute=719;s.life.energy=52;
  const period=minute=>game.life.restPeriod({...s.life,minute});
  assert.equal(period(719),'day');
  assert.equal(period(720),'noon');
  assert.equal(period(839),'noon');
  assert.equal(period(840),'day');
  assert.equal(period(1229),'day');
  assert.equal(period(1230),'night');
  const morning=step(s,'pause');
  assert.equal(game.life.restPeriod(morning.life),'noon');
  s.life.minute=735;
  const nap=step(s,'pause');
  assert.equal(nap.life.minute,765);
  assert.equal(nap.day,s.day);
  assert.ok(nap.life.energy>52);
  assert.equal(nap.life.napped,true);
  assert.match(nap.life.log[0],/午休/);
  const saved=game.importSave(game.exportSave(nap),nap.tick);
  assert.equal(game.life.restPeriod(saved.life),'day');
  assert.equal(game.catchUp(nap,game.DAY).life.napped,false);
  assert.equal(step(saved,'rest').life.napped,false);
  saved.life.napped='yes';
  assert.equal(game.importSave(game.exportSave(saved)),null);
});

test('old exhausted saves can keep playing, cooking, drinking, and choosing when to rest',()=>{
  let s=game.firstMorning(0);
  delete s.life.napped;
  s.life.energy=0;
  s=game.importSave(game.exportSave(s),0);
  assert.deepEqual(game.life.needs(s.life),[]);
  assert.equal(s.life.napped,false);
  for(const action of [['clock'],['outing','math',1],['activity','piano'],['cook','plainRice'],['fillKettle']]){
    assert.ok(step(s,...action));
  }
  assert.ok(step(s,'pause').life.energy>0);
  assert.equal(step(s,'rest').day,2);
  s.life.minute=1320;s.life.water=s.life.full=0;
  assert.equal(step(s,'rest').day,2);
});
