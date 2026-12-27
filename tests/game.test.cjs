const { test } = require('node:test');
const assert = require('node:assert/strict');
const game = require('../rules.js');
const step = (state, type, value, slot) => {
  const result = game.act(state, type, value, slot);
  assert.equal(result.ok, true, type + ': ' + result.message);
  return result.state;
};
const reject = (state, type, value, slot) => {
  const before = structuredClone(state);
  const result = game.act(state, type, value, slot);
  assert.equal(result.ok, false, [type, value, slot].join(' '));
  assert.strictEqual(result.state, state);
  assert.deepEqual(state, before);
};

test('equipping selects one owned packet and only successful sowing consumes it', () => {
  let state = game.fresh(0);
  assert.equal(state.held, null);
  state = step(state, 'equip', 'can');
  reject(state, 'equip', 'radishSeed');
  reject(state, 'equip', 'egg');
  state = step(step(state, 'buy', 'tomatoSeed'), 'buy', 'tomatoSeed');
  state = step(state, 'buy', 'radishSeed');
  reject(state, 'sow', 'tomato', 0);
  state = step(state, 'equip', 'tomatoSeed');
  assert.equal(state.held, 'tomatoSeed');
  assert.equal(state.bag.tomatoSeed, 2);
  reject(state, 'sow', 'radish', 1);
  reject(state, 'sow', 'tomato', game.plotCount);
  state = step(state, 'sow', 'tomato', 0);
  assert.equal(state.held, null);
  assert.equal(state.bag.tomatoSeed, 1);
  reject(state, 'sow', 'tomato', 1);
  state = step(state, 'equip', 'radishSeed');
  reject(state, 'sow', 'radish', 0);
  reject(state, 'water', null, 0);
  state = step(state, 'equip', 'none');
  assert.equal(state.held, null);
  assert.equal(state.bag.radishSeed, 1);
  reject(state, 'water', null, 0);
  state = step(step(state, 'equip', 'can'), 'water', null, 0);
  assert.equal(state.held, 'can');
  reject(state, 'water', null, 0);
});

test('dry soil waits, watered beds progress once, rain counts, harvest gives produce', () => {
  let state = step(game.fresh(0), 'buy', 'tomatoSeed');
  state.life.portions.plainRice=2;
  state = step(step(state, 'equip', 'tomatoSeed'), 'sow', 'tomato', 0);
  state = step(state, 'rest');
  assert.equal(state.plots[0].growth, 0);
  state = step(step(state,'wash'),'eat','plainRice');
  state = step(state, 'equip', 'can');
  state = step(step(state, 'water', null, 0), 'rest');
  assert.equal(game.rains(state), true);
  assert.equal(state.plots[0].growth, 1);
  assert.equal(game.act(state, 'harvest', null, 0).ok, false);
  state = step(state,'eat','plainRice');
  state = step(state, 'rest');
  assert.equal(state.plots[0].growth, 2);
  state = game.catchUp(state, state.tick + 2 * game.DAY);
  assert.equal(step(state, 'harvest', null, 0).bag.tomato, 3);
});

test('older two-bed gardens keep their crops, inventory and dates when the new beds open', () => {
  const legacy=game.fresh(0);
  legacy.plots=[null,{kind:'radish',growth:1,watered:true}];
  legacy.bag.tomatoSeed=2;
  legacy.coins=23;
  const emptyNewFoods={carrot:0,eggplant:0,lemon:0};
  for(const store of [legacy.bag,...Object.values(legacy.stores)]){
    for(const key of Object.keys(emptyNewFoods))delete store[key];
  }
  const expanded=game.restore(JSON.stringify(legacy),0);
  assert.deepEqual(expanded,{...legacy,bag:{...legacy.bag,...emptyNewFoods},stores:game.fresh(0).stores,plots:[...legacy.plots,...Array(game.plotCount-2).fill(null)]});
  const planted=step(step(expanded,'equip','tomatoSeed'),'sow','tomato',5);
  assert.equal(planted.plots[5].kind,'tomato');
  assert.equal(planted.bag.tomatoSeed,1);
});

test('a basket checks out once, with no partial charge from invalid or unaffordable orders', () => {
  const start=game.fresh(0);
  for (const cart of ['', 'egg=0','egg=-1','egg=2,egg=2','tomato=1,wing=2','tomato=2,nope=1','egg=9999999999999999999']) reject(start,'checkout',cart);
  const paid=step(start,'checkout','tomato=2,egg=1');
  assert.equal(paid.coins,0);
  assert.equal(paid.bag.tomato,2);
  assert.equal(paid.bag.egg,1);
  reject(paid,'checkout','egg=1');
  assert.equal(step(paid,'cook','tomatoEgg').bag.tomato,1);
});

test('feeding before a night produces eggs; selling eggs permits recovery from zero coins', () => {
  let state = game.fresh(0);
  while (state.coins) state = step(state, 'buy', 'radishSeed');
  assert.equal(game.act(state, 'buy', 'tomatoSeed').ok, false);
  state = step(step(state, 'feed'), 'rest');
  state = step(state,'cook','plainRice');
  for(let i=0;i<3;i++)state=step(state,'prep');
  state = step(step(state,'eat','plainRice'), 'collect');
  assert.equal(game.act(state, 'collect').ok, false);
  state = step(state, 'sell', 'egg');
  assert.equal(step(state, 'buy', 'tomatoSeed').bag.tomatoSeed, 1);
});

const emptyStores = {
  fridge: {tomato:0, radish:0, carrot:0, eggplant:0, lemon:0, egg:0, wing:0, chicken:0, apple:0, milk:0, fish:0},
  pantry: {tomato:0, radish:0, carrot:0, eggplant:0, lemon:0, apple:0, bread:0, rice:0}
};

test('food moves one unit between the bag and each permitted store', () => {
  for (const [slot, foods] of Object.entries(emptyStores)) {
    for (const item of Object.keys(foods)) {
      const start = game.fresh(0);
      assert.deepEqual(start.stores, emptyStores);
      start.bag[item] = 2;
      reject(start, 'withdraw', item, slot);
      let state = step(start, 'deposit', item, slot);
      assert.equal(state.bag[item], 1);
      assert.equal(state.stores[slot][item], 1);
      assert.equal(game.available(state, item), 2);
      state = step(state, 'deposit', item, slot);
      reject(state, 'deposit', item, slot);
      state = step(state, 'withdraw', item, slot);
      assert.equal(state.bag[item], 1);
      assert.equal(state.stores[slot][item], 1);
      assert.deepEqual(step(state, 'withdraw', item, slot), start);
      assert.deepEqual(start.stores, emptyStores);
    }
  }
});

test('pantry rejects eggs and poultry, and both stores reject nonfood', () => {
  const state = game.fresh(0);
  for (const item of Object.keys(state.bag)) state.bag[item] = 1;
  for (const item of ['egg','wing','chicken']) reject(state, 'deposit', item, 'pantry');
  for (const slot of ['fridge','pantry']) {
    for (const item of ['wool','radishSeed','tomatoSeed','can','unknown','constructor']) {
      reject(state, 'deposit', item, slot);
      reject(state, 'withdraw', item, slot);
    }
  }
  for (const slot of [undefined, 'freezer', '__proto__']) reject(state, 'deposit', 'egg', slot);
});

test('stored produce can be sold only after withdrawal', () => {
  let state = game.fresh(0);
  state.bag.radish = 1;
  state = step(state, 'deposit', 'radish', 'pantry');
  reject(state, 'sell', 'radish');
  state = step(step(state, 'withdraw', 'radish', 'pantry'), 'sell', 'radish');
  assert.equal(state.coins, 10);
  assert.equal(game.available(state, 'radish'), 0);
});

test('a transfer preserves inventory when the destination count is already full', () => {
  const state = game.fresh(0);
  state.bag.egg = 1;
  state.stores = structuredClone(emptyStores);
  state.stores.fridge.egg = Number.MAX_SAFE_INTEGER;
  reject(state, 'deposit', 'egg', 'fridge');
  state.bag.egg = Number.MAX_SAFE_INTEGER;
  state.stores.fridge.egg = 1;
  reject(state, 'withdraw', 'egg', 'fridge');
});

test('cooking consumes each ingredient from pantry, then fridge, then bag', () => {
  let state = game.fresh(0);
  state.bag.tomato = 3;
  state.bag.egg = 3;
  state = step(state, 'deposit', 'tomato', 'pantry');
  state = step(state, 'deposit', 'tomato', 'fridge');
  state = step(state, 'deposit', 'egg', 'fridge');
  assert.equal(game.available(state, 'tomato'), 3);
  for (const [pantry, fridge, bag, eggs] of [[0,1,1,2], [0,0,1,1], [0,0,0,0]]) {
    state = step(state, 'cook', 'tomatoEgg');
    assert.equal(state.stores.pantry.tomato, pantry);
    assert.equal(state.stores.fridge.tomato, fridge);
    assert.equal(state.bag.tomato, bag);
    assert.equal(state.stores.fridge.egg, 0);
    assert.equal(state.bag.egg, eggs);
    reject(state, 'cook', 'tomatoEgg');
    state = step(step(step(state, 'prep'), 'prep'), 'prep');
    assert.equal(state.life.portions.tomatoEgg,(3-eggs)*2);
  }
  // Batch cooking leaves portions for later even when the first two are eaten together.
  state = step(state,'eat','tomatoEgg',2);
  reject(state,'eat','tomatoEgg');
  assert.equal(state.life.portions.tomatoEgg,4);
  while(state.life.minute<12*60)state = step(state,'clock');
  state = step(state,'eat','tomatoEgg');
  assert.equal(state.life.portions.tomatoEgg,3);
  state.bag.tomato = 1;
  state = step(state, 'deposit', 'tomato', 'pantry');
  reject(state, 'cook', 'tomatoEgg');
});

test('three suppers tell the entire story; recipe resumes mid-step; free play retains possessions', () => {
  let state = game.fresh(0);
  state = step(state, 'buy', 'tomatoSeed');
  state = step(step(state, 'equip', 'tomatoSeed'), 'sow', 'tomato', 0);
  state = step(state, 'feed');
  state = game.catchUp(state, 4 * game.DAY);
  state = step(step(state, 'harvest', null, 0), 'collect');
  state = step(state, 'cook', 'tomatoEgg');
  state = step(state, 'prep');
  state = game.restore(JSON.stringify(state),state.tick);
  assert.equal(state.cooking.step, 1);
  state = step(step(state, 'prep'), 'prep');
  assert.equal(state.age, 6);
  assert.equal(game.phase(state),'colaWing');
  state = step(step(state,'wash'),'eat','tomatoEgg');
  state = step(step(state, 'sell', 'tomato'), 'buy', 'wing');
  state = step(state, 'deposit', 'wing', 'fridge');
  for (const type of ['cook','prep','prep','prep']) state = step(state, type, 'colaWing');
  assert.equal(state.age, 6);
  assert.equal(game.phase(state),'saltChicken');
  state = step(state, 'sell', 'tomato');
  while (state.coins < 6) state = step(state,'sell','egg');
  state = step(step(state, 'buy', 'chicken'), 'table');
  state = step(state, 'deposit', 'chicken', 'fridge');
  for (const type of ['cook','prep','prep','prep']) state = step(state, type, 'saltChicken');
  assert.equal(state.finished, true);
  assert.equal(step(state, 'rest').finished, true);
  assert.equal(state.meals.saltChicken, 1);
});

test('chicks grow across nights, cats remember both greetings, duck joins once', () => {
  let state = step(step(game.fresh(0), 'greet', 'ginger'), 'greet', 'tux');
  state = step(state, 'adopt', 'chick');
  state = game.catchUp(state, 9 * game.DAY);
  assert.ok(state.animals.chickAge >= 3);
  assert.deepEqual(state.cats, {ginger:true, tux:true});
  state = step(state, 'adopt', 'duck');
  assert.equal(game.act(state,'adopt','duck').ok, false);
});

test('malformed or incompatible saves start fresh; valid saves do not advance before a full day', () => {
  for (const bad of ['invalid', 'null','{"version":1}',JSON.stringify({...game.fresh(0), plots:[{},null]})]) {
    assert.deepEqual(game.restore(bad, 10), game.fresh(10));
  }
  const state = game.fresh(100);
  assert.deepEqual(game.restore(JSON.stringify(state), 100 + game.DAY - 1), state);
});

test('version 1 saves gain empty hands and stores without losing progress or offline growth', () => {
  const legacy = game.fresh(0);
  delete legacy.held;
  delete legacy.stores;
  legacy.age = 8;
  legacy.coins = 12;
  legacy.sold = 2;
  legacy.plots[1] = {kind:'radish', growth:1, watered:false};
  legacy.bag.wing = 2;
  legacy.cooking = {kind:'colaWing', step:1};
  legacy.meals.tomatoEgg = 1;
  legacy.memories.push('赶集日');
  const expected = {...legacy, held:null, stores:emptyStores};
  assert.deepEqual(game.restore(JSON.stringify(legacy), 0), expected);
  assert.deepEqual(game.restore(JSON.stringify(legacy), game.DAY), game.catchUp(expected, game.DAY));
});

test('restore retains valid equipment and food counts and defaults each missing field independently', () => {
  const state = game.fresh(100);
  state.stores.fridge.wing = 2;
  state.stores.pantry.tomato = 3;
  state.bag.radishSeed = 1;
  state.bag.tomatoSeed = 2;
  for (const held of [null, 'can', 'radishSeed', 'tomatoSeed']) {
    state.held = held;
    assert.deepEqual(game.restore(JSON.stringify(state), 100), state);
  }
  const {held, ...withoutHeld} = state;
  assert.deepEqual(game.restore(JSON.stringify(withoutHeld), 100), {...state, held:null});
  const {stores, ...withoutStores} = state;
  assert.deepEqual(game.restore(JSON.stringify(withoutStores), 100), {...state, stores:emptyStores});
});

test('restore rejects invalid equipment, unsafe food locations, and malformed counts', () => {
  const state = game.fresh(0);
  state.coins = 15;
  for (const held of ['none', 'tomato', 'radishSeed', ['can']]) {
    assert.deepEqual(game.restore(JSON.stringify({...state, held}), 5), game.fresh(5));
  }
  const {fridge, pantry} = emptyStores;
  const invalidStores = [
    null, [], {fridge}, {fridge, pantry:null}, {fridge, pantry:{tomato:0}},
    {fridge:[], pantry}, {fridge, pantry, freezer:{}},
    {fridge, pantry:{...pantry, egg:1}}, {fridge:{...fridge, wool:0}, pantry}
  ];
  for (const count of [-1, 0.5, '1', null, Number.MAX_SAFE_INTEGER + 1]) {
    invalidStores.push({pantry, fridge:{...fridge, egg:count}});
  }
  for (const stores of invalidStores) {
    assert.deepEqual(game.restore(JSON.stringify({...state, stores}), 5), game.fresh(5));
  }
});

test('radish matures sooner; tending a sheep produces a renewable item without taking the pet away', () => {
  let state=step(game.fresh(0),'buy','radishSeed');
  state.life.portions.plainRice=2;
  state=step(step(state,'equip','radishSeed'),'sow','radish',1);
  state=step(state,'equip','can');
  state=step(step(state,'foster','sheep'),'care','sheep');
  state=step(step(state,'water',null,1),'rest');
  assert.equal(state.farm.sheep.growth,1);
  state=step(step(state,'wash'),'eat','plainRice');
  state=step(step(state,'water',null,1),'rest');
  state=step(state,'eat','plainRice');
  state=step(state,'harvest',null,1);
  assert.equal(state.bag.radish,3);
  state=game.catchUp(state,state.tick+5*game.DAY);
  state=step(state,'shear');
  assert.equal(state.bag.wool,1);
  assert.equal(state.farm.sheep.growth,0);
  assert.equal(game.act(state,'shear').ok,false);
  assert.equal(step(state,'sell','wool').coins,11);
});
