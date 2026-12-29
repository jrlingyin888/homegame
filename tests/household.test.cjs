const test=require('node:test'),assert=require('node:assert/strict');
const game=require('../rules.js'),shop=require('../school/goods.js'),H=shop.household;
function advance(s,...a){
  const r=game.act(s,...a);assert.ok(r.ok,a.join()+' '+r.message);
  const backup=game.importSave(game.exportSave(r.state),r.state.tick);
  assert.deepEqual(backup,r.state);return backup;
}
function rich(){
  const s=game.firstMorning();s.coins=420;s.life.full=s.life.water=100;return s;
}
const at=(floor,x,z)=>({floor,x,z,y:.036,yaw:0});
test('starter allowance cannot pay, work and selling can, one charge per title',()=>{
  let s=game.firstMorning();
  assert.equal(game.act(s,'buyHouse','mint').ok,false);
  s.coins=1000;s.life.estate={...shop.read(s),funds:0};
  assert.equal(game.act(s,'buyHouse','mint').ok,false);
  for(const j of shop.jobs)s=advance(s,'work',j.id,{day:s.day,items:shop.order(j.id,s.day)});
  s.bag.tomato=4;
  for(let i=0;i<4;i++)s=advance(s,'sell','tomato');
  assert.equal(shop.available(s),48);
  const coins=s.coins;
  s=advance(s,'buyHouse','mint');
  assert.equal(s.coins,coins-48);assert.equal(shop.available(s),0);
  assert.equal(game.act(s,'houseStyle','sky').ok,false);
  assert.equal(game.act(s,'buyHouse','mint').ok,false);
  assert.equal(game.act(s,'buyHouse','constructor').ok,false);
  for(const key of ['start','mint']){
    s=advance(s,'houseStyle',key);assert.equal(s.coins,coins-48);
  }
});
test('preserve purchases, recipes, kitchen stores and unique layouts across all moves and nights',()=>{
  let s=rich();
  for(const id of ['sakura','bunny','house','oak','panda'])s=advance(s,'mallBuy',id);
  s.stores.fridge.egg=4;s.bag.apple=2;s.life.estate.house='sky'; // legacy shell
  s=advance(s,'placeDecor','bunny','doll1');
  const owned=s.life.estate.owned,clothes=s.life.closet;
  let coins=s.coins;
  const layouts={};
  for(const [key,cost] of Object.entries(H.prices)){
    s=advance(s,'buyHouse',key);coins-=cost;
    assert.equal(s.coins,coins);assert.deepEqual(s.life.estate.placed,{});
    assert.deepEqual(s.life.estate.layout,{});
    const plan=layouts[key]={oak:at(3,-6.25,-1.86),bunny:at(1,-5.29,-1.91)};
    s=advance(s,'arrangeHome',{placed:{},layout:plan,homeKey:key});
  }
  s=advance(s,'rest');
  for(const key of ['start','peach','mint','sky']){
    s=advance(s,'houseStyle',key);
    assert.equal(s.coins,coins);assert.deepEqual(s.life.estate.owned,owned);
    assert.equal(s.bag.apple,2);assert.equal(s.stores.fridge.egg,4);assert.deepEqual(s.life.closet,clothes);
    if(key==='start')assert.equal(s.life.estate.placed.doll1,'bunny');
    else assert.deepEqual(s.life.estate.layout,layouts[key]);
    assert.equal(game.act(s,'arrangeHome',{homeKey:'other',placed:{},layout:{}}).ok,false);
  }
});
test('full bins, rescue and final delivery remove only the chosen pieces in all floor plans',()=>{
  let s=advance(rich(),'mallBuy','bunny');
  s=advance(s,'placeDecor','bunny','doll1');
  s=advance(s,'buyHouse','peach');
  s=advance(s,'arrangeHome',{layout:{bunny:at(2,-4.34,-3.93)},placed:{}});
  s.bag.apple=4;
  for(const id of ['bunny','fern','apple','apple'])s=advance(s,'discard',id);
  assert.deepEqual(s.life.estate.layout,{});assert.deepEqual(s.life.estate.homes.start.placed,{});
  assert.equal(game.act(s,'discard','apple').ok,false);assert.equal(s.bag.apple,2);
  assert.equal(game.act(s,'mallBuy','bunny').ok,false);
  s=advance(s,'rescue','fern','bin');s=advance(s,'tieBag');
  s=advance(s,'rescue','bunny','bag');assert.deepEqual(s.life.estate.owned,['bunny']);
  s=advance(s,'discard','bunny');
  assert.equal(game.act(s,'discard','bedroom').ok,false);
  assert.equal(game.act(s,'tieBag').ok,false);
  assert.equal(game.act(s,'dropBag','greenDepot','stale').ok,false);
  s=advance(s,'dropBag','greenDepot',JSON.stringify(s.life.estate.waste.bag));
  s=advance(s,'tieBag');
  s=advance(s,'dropBag','groveDepot',JSON.stringify(s.life.estate.waste.bag));
  assert.deepEqual(s.life.estate.waste.loads,[2,1,0]);
  assert.equal(game.act(s,'rescue','bunny','bag').ok,false);
  s=advance(s,'mallBuy','bunny');assert.equal(s.life.estate.owned[0],'bunny');
});
test('two daily rounds, skips over shift, late arrival, sleep and time away',()=>{
  let s=rich();s.bag.apple=4;
  const put=id=>{
    s=advance(s,'discard','apple');s=advance(s,'tieBag');
    s=advance(s,'dropBag',id,'["apple"]');
  };
  put('marketDepot');s.life.minute=475;s=advance(s,'clock');
  const w=()=>s.life.estate.waste;
  assert.equal(w().cleared,1);assert.deepEqual(w().loads,[0,0,0]);
  put('greenDepot');s=advance(s,'clock');assert.equal(w().cleared,1);
  s.life.minute=1075;s=advance(s,'wash');assert.equal(w().cleared,2);
  put('groveDepot');s=advance(s,'rest');assert.equal(w().loads[1],1);
  s.life.minute=475;s=advance(s,'clock');assert.equal(w().cleared,3);
  put('greenDepot');s=game.catchUp(s,s.tick+game.DAY*2);
  assert.equal(w().cleared,4);assert.deepEqual(w().loads,[0,0,0]);
});
test('reject forged saved layouts, duplicate pending items and bad waste data',()=>{
  const s=advance(rich(),'buyHouse','mint');
  for(const change of [e=>e.homes.unknown={},e=>e.homes.start.layout.bunny=at(2,-5.16,-4.06),
    e=>e.waste={...H.empty(s),loads:[2,-1,1]},e=>e.waste={...H.empty(s),bin:['bunny','bunny']},
    e=>e.waste={...H.empty(s),bag:['fridge']},e=>e.removed=['bedroom']]){
    const other=structuredClone(s);change(other.life.estate);
    assert.equal(game.importSave(game.exportSave(other),s.tick),null);
  }
});
test('snacks leave scraps, meals stay possible when full, lemon fruit and the yellow skirt stay separate',()=>{
  let s=game.firstMorning();s.coins=60;s.bag.lemon=1;s.bag.apple=5;
  s=advance(s,'discard','lemon');s=advance(s,'mallBuy','lemon');
  s=advance(s,'rescue','lemon','bin');
  assert.equal(s.bag.lemon,1);assert.ok(s.life.estate.owned.includes('lemon'));
  for(let i=0;i<5;i++){
    s.life.full=30;s=advance(s,'eat','apple','bag');
  }
  assert.deepEqual(s.life.estate.waste.bin,['scrap','scrap','scrap','scrap']);
  assert.equal(s.bag.apple,0);
});
