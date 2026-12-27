const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../rules.js');
const SchoolCollection=require('../school/collection.js');
const Shelf=require('../school/shelf.js');
const key='xiaoman.courtyard.2d.v1';
const design={name:'画里的小猫',art:'cat',palette:3,charm:1,shape:2,drawing:[[0,1,22,31,74,121],[1,4,88,37]]};

function school(day=6){
  const store=Shelf.read();
  Shelf.keep(store,design);
  store.day=day;
  store.packed=['science','ruler','water','firstaid','lunch'];
  return store;
}
function setup(){
  const values=new Map();
  const storage={
    getItem(name){return values.get(name)??null},
    setItem(name,value){
      if(name===this.fail)throw Error('quota');
      values.set(name,value);
    },
    removeItem(name){values.delete(name)}
  };
  return {values,storage,collection:SchoolCollection.create({game,key,storage})};
}

test('a complete save remains readable in the original town and preserves outfits, artwork and supplies',()=>{
  const {collection}=setup(),town=game.firstMorning(200),store=school();
  town.coins=99;
  assert.ok(collection.write(store));
  const file=collection.exportSave(town);
  assert.deepEqual(game.importSave(file,200),town);
  const {collection:next,values}=setup(),pending=next.parse(file);
  assert.deepEqual(pending.school,store);
  assert.equal(values.size,0,'choosing a file never writes it');
  pending.state.tick=310;
  assert.ok(next.apply(pending));
  assert.deepEqual(JSON.parse(values.get(key)),{...town,tick:310});
  assert.equal(values.get(Shelf.version),Shelf.encode(store));
  assert.deepEqual(next.bag(),store.bags[store.selected]);
  assert.deepEqual(next.store(),store);
  assert.equal(next.raw(),Shelf.encode(store));
});

test('town-only backups import without clearing the bag collection',()=>{
  for(const encode of [game.exportSave,JSON.stringify]){
    const {collection,values}=setup(),store=school();
    assert.ok(collection.write(Shelf.encode(store)));
    const old=collection.parse(encode(game.firstMorning(150)));
    assert.equal(old.school,null);
    assert.ok(collection.apply(old));
    assert.equal(values.get(Shelf.version),Shelf.encode(store));
  }
});

test('standalone bags merge without duplicates or resetting a later school day or town',()=>{
  const {collection,values}=setup();
  const town=JSON.stringify(game.firstMorning(200));
  values.set(key,town);
  const current=school(),first=school(2);
  current.packed=['water'];
  Shelf.keep(first,{...design,name:'送给朵朵'});
  const raw=Shelf.encode(first);
  assert.ok(collection.write(current));
  const pending=collection.parse(raw);
  assert.equal(pending.state,null);
  assert.ok(collection.apply(pending));
  assert.ok(collection.merge(raw));
  assert.equal(collection.bag().name,'送给朵朵');
  assert.equal(collection.store().bags.length,Shelf.fixed+2);
  assert.equal(collection.store().day,6);
  assert.deepEqual(collection.store().packed,['water']);
  assert.ok(collection.merge(Shelf.encode(school(7))));
  assert.deepEqual(collection.store().packed,first.packed);
  assert.equal(collection.store().day,7);
  assert.equal(values.get(key),town);
});

test('invalid files cannot silently become a fresh collection or overwrite town progress',()=>{
  const {collection,values}=setup(),town=game.firstMorning(100);
  assert.ok(collection.write(school()));
  const bad=JSON.parse(collection.exportSave(town));
  const before=Array.from(values);
  for(const changes of [{day:-1},{selected:123},{packed:'test'},{packed:['<svg>']},{packed:[3]},
    {custom:[null]},{custom:[{...design,drawing:[[0,0,400,3]]}]},{version:'unknown'}]){
    const invalid={...bad.school,...changes};
    assert.equal(collection.parse(JSON.stringify({...bad,school:invalid})),null);
    assert.equal(collection.merge(JSON.stringify(invalid)),false);
  }
  assert.equal(collection.parse('{broken'),null);
  assert.equal(collection.parse(JSON.stringify({...bad,state:{...town,coins:-1}})),null);
  assert.equal(collection.parse(JSON.stringify({...bad,school:null})),null);
  assert.equal(collection.apply(null),false);
  assert.deepEqual(Array.from(values),before);
});

test('a failed confirmed import restores both original slots, including an absent bag slot',()=>{
  for(const fail of [key,Shelf.version])for(const existing of [true,false]){
    const {collection,storage,values}=setup();
    values.set(key,JSON.stringify(game.firstMorning(2)));
    if(existing)assert.ok(collection.write(school(3)));
    const before=new Map(values),prior=collection.raw();
    const data=JSON.parse(collection.exportSave(game.firstMorning(5)));
    data.school=JSON.parse(Shelf.encode(school(10)));
    storage.fail=fail;
    assert.equal(collection.apply(collection.parse(JSON.stringify(data))),false);
    assert.deepEqual(values,before);
    assert.equal(collection.raw(),prior);
  }
});

test('sync picks up other windows, while failed studio saves remain exportable in this session',()=>{
  const {collection,storage}=setup();
  storage.setItem(Shelf.version,Shelf.encode(school(9)));
  assert.ok(collection.sync());
  assert.equal(collection.store().day,9);
  assert.equal(collection.sync(),false);
  storage.fail=Shelf.version;
  assert.equal(collection.write(Shelf.encode(school(10))),false);
  assert.equal(collection.sync(),false);
  assert.equal(JSON.parse(collection.exportSave(game.firstMorning())).school.day,10);
  assert.equal(Shelf.read(storage.getItem(Shelf.version)).day,9);
});

test('early bag-only files may omit progress fields; malformed values still fail',()=>{
  const {collection}=setup();
  const legacy={version:Shelf.version,custom:[design],selected:Shelf.fixed};
  assert.ok(collection.merge(JSON.stringify(legacy)));
  assert.equal(collection.bag().name,design.name);
  assert.equal(collection.store().day,1);
  assert.deepEqual(collection.store().packed,[]);
  assert.equal(collection.merge(JSON.stringify({...legacy,packed:null})),false);
});

test('the browser module supports a game session even if localStorage itself is blocked',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const browser=vm.createContext({YardRules:game});
  vm.runInContext("Object.defineProperty(globalThis,'localStorage',{get(){throw Error('blocked')}})",browser);
  for(const name of ['doodle','shelf','collection']){
    vm.runInContext(fs.readFileSync(require.resolve('../school/'+name+'.js'),'utf8'),browser);
  }
  const collection=browser.SchoolCollection.create();
  assert.equal(collection.write(Shelf.encode(school())),false);
  const file=collection.exportSave(game.firstMorning(1));
  assert.equal(JSON.parse(file).school.custom[0].name,design.name);
  assert.equal(collection.apply(collection.parse(file)),false);
  assert.equal(collection.bag().name,design.name);
});

test('wearing a saved set restores its deleted bag with drawing, leaving school progress intact',()=>{
  const {collection,values}=setup(),town=game.firstMorning(200),store=school();
  const original=Shelf.clean(design);
  Shelf.remove(store,Shelf.fixed);
  assert.ok(collection.write(store));
  assert.ok(collection.fit(town,[original,original]));
  assert.equal(collection.store().selected,0);
  assert.equal(collection.store().bags.length,Shelf.fixed+1);
  assert.ok(collection.fit(town,[],original));
  assert.deepEqual(collection.bag(),original);
  assert.equal(collection.store().bags.length,Shelf.fixed+1);
  assert.equal(collection.store().day,6);
  assert.deepEqual(collection.store().packed,store.packed);
  assert.deepEqual(JSON.parse(values.get(key)),town);
  assert.deepEqual(JSON.parse(collection.exportSave(town)).school,JSON.parse(values.get(Shelf.version)));
});
test('a failed outfit save leaves the old bag, school day and town together',()=>{
  const {collection,values,storage}=setup(),town=game.firstMorning(200),store=school();
  assert.ok(collection.write(store));
  values.set(key,JSON.stringify(town));
  town.coins++;
  const all=new Map(values),bag=Shelf.clean({...design,name:'小满新包'});
  for(const fail of [key,Shelf.version]){
    storage.fail=fail;
    assert.equal(collection.fit(town,[bag],bag),false);
    assert.deepEqual(collection.store(),store);assert.deepEqual(values,all);
  }
});
