const test=require('node:test'),assert=require('node:assert/strict');
const game=require('../rules.js');
const layout=require('../school/home-layout.js');
function run(s,action,value,side){
  const result=game.act(s,action,value,side);
  assert.ok(result.ok,result.message);
  const saved=game.importSave(game.exportSave(result.state),result.state.tick);
  assert.deepEqual(saved,result.state);
  return saved;
}
const task=(s,name,side)=>run(s,'houseTask',name,side);
test('the two flower beds retain their water separately until tomorrow',()=>{
  let s=game.firstMorning();
  s=task(s,'flowers',2);
  assert.equal(s.life.homeCare.flowers,2);
  assert.equal(game.act(s,'houseTask','flowers',2).ok,false);
  s=task(s,'flowers',1);
  assert.equal(s.life.homeCare.flowers,3);
  const morning=run(s,'rest');
  assert.equal(morning.life.homeCare?.flowers,undefined);
  assert.equal(task(morning,'flowers',1).life.homeCare.flowers,1);
  s.life.homeCare.flowers=99;
  assert.equal(game.importSave(game.exportSave(s),s.tick),null);
});
test('wash hands before making dough and collect only one cooled loaf',()=>{
  let s=task(game.firstMorning(),'toilet');
  assert.ok(s.life.clean<60);
  assert.equal(game.act(s,'houseTask','bread').ok,false);
  s=task(s,'sink');
  assert.equal(s.life.clean,100);
  assert.equal(game.act(s,'houseTask','oven').ok,false);
  const before=s.bag.bread;
  s=task(task(s,'bread'),'oven');
  assert.equal(s.bag.bread,before+1);
  assert.equal(game.act(s,'houseTask','oven').ok,false);
  assert.equal(game.act(s,'houseTask','bread').ok,false);
});
test('water comes from the rain barrel, and chores take time and appear in the diary',()=>{
  let s=game.firstMorning();
  const {minute}=s.life;
  assert.equal(game.act(s,'houseTask','herbs').ok,false);
  s=task(task(task(s,'seed'),'barrel'),'herbs');
  assert.equal(s.life.homeCare.water,2);
  assert.equal(game.act(s,'houseTask','herbs').ok,false);
  s=task(s,'fish');
  assert.equal(game.act(s,'houseTask','fish').ok,false);
  s=task(s,'washer');
  assert.equal(game.act(s,'houseTask','washer').ok,false);
  assert.ok(s.life.minute>minute);
  assert.ok(s.life.log.some(row=>row.includes('小鱼')));
});
test('four roof beds use individual portions, including a refill for the last one',()=>{
  let s=task(game.firstMorning(),'barrel');
  for(const n of [4,2,1])s=task(s,'herbs',n);
  assert.equal(s.life.homeCare.water,0);
  assert.equal(game.act(s,'houseTask','herbs',3).ok,false);
  s=task(s,'jug');
  assert.equal(game.act(s,'houseTask','herbs',4).ok,false);
  s=task(s,'herbs',3);
  assert.equal(s.life.homeCare.herbs,15);
  assert.equal(s.life.homeCare.water,2);
});
test('each shell has a full-width entrance with solid walls on all other sides',()=>{
  for(const key of ['start','mint','peach','sky']){
    const bounds=layout.perimeter(key);
    const blocked=(x,z)=>bounds.some(([l,b,r,f])=>x>=l&&x<=r&&z>=b&&z<=f);
    for(let z=-10.8;z<2.83;z+=.1){
      assert.ok(blocked(-.674,z),key);assert.ok(blocked(-12.01,z),key);
    }
    for(let x=-12;x<-.67;x+=.1){
      assert.ok(blocked(x,-10.82),key);
      assert.equal(blocked(x,2.714),Math.abs(x-layout.entry.x)>=1,key);
    }
    for(let z=layout.entry.edge[key];z<=3.8;z+=.1){
      for(const dx of [-.7,0,.7])assert.ok(!blocked(layout.entry.x+dx,z),key);
    }
  }
});
