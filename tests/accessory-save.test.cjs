const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const Shelf=require('../school/shelf.js');
const Closet=require('../school/fashion/closet.js');
const Catalog=require('../school/fashion/catalog.js');
const Collection=require('../school/collection.js');
const game=require('../rules.js');

const stamp=()=>Shelf.clean({
  name:'花园 <3',palette:4,shape:2,art:'flower',charm:1,
  drawing:[[3,3,125,155],[9,0,64,111,52,167],[5,4,210,138]]
});
const worn=()=>({...Closet.design(Catalog.favorites[0].look),bag:stamp()});
const single=()=>({name:'小樱桃',slot:'clip',piece:Catalog.make('clip','cherry')});
const previewFile=()=>({
  format:'xiaoman.preview.accessories.v1',data:{
    bags:[stamp()],pieces:[single()],sets:[{name:'一起去写生',look:worn()}]
  }
});
const state=()=>{
  const town=game.firstMorning(123456);
  town.life.outfit={style:'a',action:'walk',look:'b',design:worn()};
  town.life.closet={pieces:[single()],sets:[{name:'上学日',design:worn()}]};
  return town;
};

test('all 30 accessories and six new coordinated outfits work in both browser and Node catalogs',()=>{
  const realm=vm.createContext({});
  for(const path of ['doodle','shelf','fashion/catalog','fashion/closet']){
    vm.runInContext(fs.readFileSync(require.resolve('../school/'+path+'.js'),'utf8'),realm);
  }
  assert.equal(vm.runInContext('Catalog.favorites.every(item=>XiaomanCloset.validDesign(item.look))',realm),true);
  assert.equal(vm.runInContext("XiaomanCloset.validPiece('hat',Catalog.make('hat','bunny'))",realm),true);
  assert.deepEqual(Catalog.extraKeys,['hat','clip','glasses','scarf','socks']);
  assert.equal(Catalog.sets.length,6);
  assert.equal(Catalog.mixes.length,3);
  assert.equal(Catalog.favorites.length,6);
  for(const {look} of Catalog.favorites){
    assert.ok(Closet.validDesign(look));
    assert.deepEqual(look.bag,Shelf.clean(look.bag));
    assert.ok(Closet.validDesign(Closet.design(look)));
  }
  const pieces=[];
  for(const slot of Catalog.extraKeys){
    const options=Catalog.accessory[slot][1];
    assert.equal(Object.keys(options).length,6);
    for(const [id,[name,color,accent]] of Object.entries(options)){
      const piece=Catalog.make(slot,id);
      assert.deepEqual(piece,{id,color,accent,pattern:'plain',size:1});
      pieces.push({name,slot,piece});
    }
  }
  assert.ok(Closet.valid({pieces,sets:[]}));
  assert.equal(Closet.validPiece('bag',stamp()),false);
  assert.equal(Catalog.make('clip','__proto__'),null);
  assert.equal(Catalog.make('constructor','cherry'),null);
});

test('an inherited bag, no bag and a saved drawing remain distinct without sharing edits',()=>{
  const old=Closet.design(Catalog.sets[0]);
  assert.deepEqual(Closet.design({...old,hat:null,scarf:null}),old);
  assert.ok(!Object.hasOwn(old,'bag'));
  assert.deepEqual(Closet.design({...old,hat:null,bag:null}),{...old,bag:null});
  const before=worn(),after=Closet.design(before);
  assert.deepEqual(after,before);
  after.bag.drawing[0][3]=22;
  after.scarf.accent='#152301';
  assert.equal(before.bag.drawing[0][3],155);
  assert.notEqual(after.scarf.accent,before.scarf.accent);
  for(const design of [old,{...old,bag:null},before]){
    const town=state();
    town.life.outfit.design=design;
    const save=game.exportSave(town);
    assert.deepEqual(game.importSave(save,town.tick).life.outfit.design,design);
    const later=game.restore(JSON.stringify(town),town.tick+29*game.DAY);
    assert.deepEqual(later.life.outfit.design,design);
    assert.deepEqual(later.life.closet,town.life.closet);
  }
});

test('a full town backup restores the original bag even after changing the schoolbag rack',()=>{
  const cache=new Map(),storage={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  const collection=Collection.create({game,storage,key:'town'});
  const town=state(),rack=Shelf.read();
  const i=Shelf.keep(rack,stamp());
  rack.packed=['pencil','sketch'];
  assert.ok(collection.write(rack));
  assert.ok(Shelf.remove(rack,i));
  assert.ok(collection.write(rack));
  const pending=collection.parse(collection.exportSave(town));
  assert.ok(collection.apply(pending));
  assert.deepEqual(collection.store().packed,rack.packed);
  assert.deepEqual(JSON.parse(cache.get('town')).life.outfit.design.bag,stamp());
  assert.deepEqual(JSON.parse(cache.get('town')).life.closet,town.life.closet);
  const old=new Map(cache);
  pending.state.life.closet.sets[0].design.bag.drawing[1][2]=999;
  assert.equal(collection.apply(pending),false);
  assert.deepEqual(cache,old);
});

test('both preview formats yield wardrobe pieces, sets and independent bag snapshots',()=>{
  const old=JSON.stringify([{title:'小画家',look:Catalog.sets[0],pic:'omitted'}]);
  assert.deepEqual(Closet.preview(old),{closet:Closet.fromPreview(old),bags:[]});
  const data=previewFile();
  const album=Closet.preview(JSON.stringify(data));
  assert.deepEqual(album,{bags:[stamp()],closet:{pieces:[single()],sets:[{name:'一起去写生',design:worn()}]}});
  album.bags[0].drawing[0][2]=3;
  assert.deepEqual(album.closet.sets[0].design.bag,stamp());
  data.data.sets=[{name:'空手出门',look:{...worn(),hat:null,bag:null}}];
  const copy=Closet.preview(JSON.stringify(data)).closet.sets[0].design;
  assert.ok(!Object.hasOwn(copy,'hat'));
  assert.equal(copy.bag,null);
  for(const field of ['bags','sets','pieces']){
    const entry=previewFile();
    for(const k in entry.data)if(k!==field)entry.data[k]=[];
    assert.ok(Closet.preview(JSON.stringify(entry)));
  }
});

test('malformed accessories or altered bag snapshots invalidate the entire save before writing',()=>{
  for(const change of [
    d=>d.hat.id='frill',d=>d.clip.color='red',d=>d.socks.pattern='cherry',
    d=>d.glasses.paint=[],d=>d.scarf.size=.7,d=>d.scarf.id=['puff'],
    d=>d.bag=0,d=>d.bag.art='constructor',d=>d.bag.palette=7,d=>d.bag.color='#112233',
    d=>delete d.bag.trim,d=>d.bag.name='过长'.repeat(6),d=>d.bag.charm=8,
    d=>d.bag.shape='2',d=>d.bag.pic='thumbnail',d=>d.bag.drawing=null,
    d=>d.bag.drawing=[[1,3,0,0,1,1]],d=>d.bag.drawing=[[1,5,0,0]],
    d=>d.bag.drawing=[[1,1,0,256]],d=>d.bag.drawing=[[99,2,80,20]],
    d=>d.bag.drawing=Array(161).fill([0,0,52,123]),
    d=>d.bag.drawing=[[0,1,...Array(7002).fill(253)]]
  ]){
    const town=state(),design=town.life.closet.sets[0].design;
    change(design);
    assert.equal(Closet.design(design),null,String(change));
    assert.equal(Closet.validDesign(design),false,String(change));
    assert.equal(game.importSave(game.exportSave(town)),null,String(change));
    const file=previewFile();
    file.data.sets.push({name:'坏数据',look:design});
    assert.equal(Closet.preview(JSON.stringify(file)),null,String(change));
  }
  for(const change of [
    d=>d.hat=undefined,d=>d.bag=undefined,d=>d.bag=Object.create(d.bag),
    d=>d.bag.drawing[1]=Array(6),d=>d.bag.drawing[1].extra=true,
    d=>Object.defineProperty(d,'clip',{get(){throw Error('unexpected access')}}),
    d=>Object.defineProperty(d.bag,'shape',{get(){throw Error('unexpected access')}}),
    d=>Object.defineProperty(d.bag.drawing[0],2,{get(){throw Error('unexpected access')}})
  ]){
    const d=worn();change(d);
    assert.equal(Closet.design(d),null);
    assert.equal(Closet.validDesign(d),false);
  }
});

test('preview import enforces version, exact structure, count, ink and byte limits',()=>{
  for(const mutate of [
    f=>f.format='unknown',f=>delete f.data.bags,f=>f.data.sets[0].name='',
    f=>f.data.pieces[0].slot='bag',f=>f.data.bags[0].drawing=[[0,0,-1,42]],
    f=>f.data.sets[0].look.preview='missing',f=>f.data.bags[0].shape=-1,
    f=>f.data.bags=Array(501).fill(stamp()),f=>f.data.sets=Array(73).fill(f.data.sets[0]),
    f=>f.data.pieces=Array(61).fill(single())
  ]){
    const f=previewFile();mutate(f);
    assert.equal(Closet.preview(JSON.stringify(f)),null,String(mutate));
  }
  const f=previewFile();
  f.data.sets=Array(72).fill(f.data.sets[0]);
  f.data.bags=Array(500).fill(stamp());
  f.data.pieces=Array(60).fill(single());
  assert.ok(Closet.valid(Closet.preview(JSON.stringify(f)).closet));
  const maxDrawing=worn();
  maxDrawing.bag.drawing=[[0,1,...Array(7000).fill(255)]];
  assert.ok(Closet.validDesign(maxDrawing));
  const plain=JSON.stringify(previewFile()),left=13*1024*1024-Buffer.byteLength(plain);
  const exact=' '.repeat(left)+plain;
  assert.ok(Closet.preview(exact));
  assert.equal(Closet.preview(' '+exact),null);
});
