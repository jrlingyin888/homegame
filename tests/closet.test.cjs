const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const Catalog=require('../school/fashion/catalog.js');
const Closet=require('../school/fashion/closet.js');
const Collection=require('../school/collection.js');
const game=require('../rules.js');
const {limits}=Closet;
const classic={look:'b',style:'a',action:'walk'};

function drawing(){
  const design=Closet.design(Catalog.sets[0]);
  design.top.pattern='paint';
  design.top.paint=[
    {pen:'#f24e96',weight:6,points:[[0,0],[23,50],[255,256]]},
    {pen:'eraser',weight:15,points:[[80,11]]}
  ];
  return design;
}
function album(){
  const look=drawing();
  return {pieces:[{name:'我的小花 🌸',slot:'top',piece:look.top}],
    sets:[{name:'草莓小公主',design:drawing()}]};
}

test('the browser and Node read all workshop sets, mixes, and garment slots',()=>{
  const realm=vm.createContext({});
  for(const name of ['catalog','closet']){
    const file=require.resolve('../school/fashion/'+name+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),realm,{filename:file});
  }
  assert.equal(vm.runInContext('Catalog.sets.concat(Catalog.mixes).every(x=>XiaomanCloset.validDesign(XiaomanCloset.design(x)))',realm),true);
  assert.deepEqual(JSON.parse(JSON.stringify(realm.Catalog)),Catalog);
  for(const set of Catalog.sets.concat(Catalog.mixes)){
    const result=Closet.design(set);
    assert.equal(Closet.validDesign(set),false,'display labels must not enter a backup');
    assert.deepEqual(Object.keys(result),['hair','top','bottom','shoes']);
    assert.equal(Closet.validDesign(result),true);
    for(const [slot,piece] of Object.entries(result))assert.equal(Closet.validPiece(slot,piece),true);
  }
  assert.notEqual(Closet.empty().sets,Closet.empty().sets);
});

test('normalization keeps earlier ink when a pattern changes, without linking edits',()=>{
  const original=drawing();
  original.top.pattern='check';
  const copy=Closet.design({...original,title:'试穿',tint:'pink',pic:'temporary'});
  assert.deepEqual(original,copy);
  copy.top.paint[0].points[0][0]=92;
  copy.shoes.color='#00ff00';
  assert.equal(original.top.paint[0].points[0][0],0);
  assert.notEqual(original.shoes.color,copy.shoes.color);
});

test('preview albums drop every thumbnail and reject malformed entries as a whole',()=>{
  const old=[{title:'我的搭配 1',pic:'data:image/png;base64,iVBORw0KGgo=',look:drawing()},
    {title:Catalog.sets[1].title,pic:'data:image/png;base64,iVBORw0KGgo=',look:Catalog.sets[1]}];
  const migrated=Closet.fromPreview(JSON.stringify(old));
  assert.deepEqual(migrated,{pieces:[],sets:old.map(e=>({name:e.title,design:Closet.design(e.look)}))});
  assert.equal(Closet.valid(migrated),true);
  assert.deepEqual(Closet.fromPreview('[]'),Closet.empty());
  for(const invalid of [null,old,'[','{}','[null]',JSON.stringify([...old,{title:'残缺衣裙',look:{}}]),
    JSON.stringify([{...old[0],title:'<script>'}]),JSON.stringify(Array(limits.sets+1).fill(old[0])),
    ' '.repeat(6*1024*1024)+'[]']){
    assert.equal(Closet.fromPreview(invalid),null);
  }
});

test('custom looks, individual pieces and saved outfits survive school backups, nights and birthdays',()=>{
  const state=game.firstMorning(10);
  assert.deepEqual(game.importSave(game.exportSave(state),10),state);
  state.life.outfit={...classic};
  assert.deepEqual(game.importSave(game.exportSave(state),10),state);
  state.life.closet=album();
  state.life.outfit.design=drawing();
  state.life.outfit.action='plane';
  const cache=new Map();
  const storage={getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  const collection=Collection.create({game,storage,key:'town'});
  const raw=collection.exportSave(state),pending=collection.parse(raw);
  assert.ok(collection.apply(pending));
  const restored=game.restore(cache.get('town'),pending.state.tick);
  const next=game.act(restored,'rest',null,null,20);
  assert.ok(next.ok);
  const older=game.restore(JSON.stringify(state),state.tick+game.DAY*28);
  assert.equal(older.age,7);
  assert.equal(older.day,29);
  for(const s of [game.importSave(raw),restored,next.state,older]){
    assert.deepEqual(s.life.closet,state.life.closet);
    assert.deepEqual(s.life.outfit,state.life.outfit);
  }
  delete older.life.outfit.design;
  assert.deepEqual(game.importSave(game.exportSave(older)).life.closet,state.life.closet);
  const previous=cache.get('town');
  pending.state.life.closet.sets[0].pic='forbidden';
  assert.equal(collection.apply(pending),false);
  assert.equal(cache.get('town'),previous);
});

test('a design or closet with invalid choices, extra keys or embedded previews rejects the entire save',()=>{
  for(const change of [
    l=>l.outfit.pic='data:image/png;base64,AAAA',
    l=>l.outfit.design={},
    l=>l.outfit.design.hair.id='jeans',
    l=>l.outfit.design.bottom.id='__proto__',
    l=>l.outfit.design.shoes.id=['mary'],
    l=>l.outfit.design.top.paint[0].pen='url(flower)',
    l=>l.closet.sets[0].design.title='metadata',
    l=>l.closet.sets[0].design.top.paint[1].weight='15',
    l=>l.closet.pieces[0].slot='pants',
    l=>l.closet.pieces[0].slot='constructor',
    l=>l.closet.pieces[0].name='',
    l=>l.closet.pieces[0].name='花'.repeat(13),
    l=>l.closet.pieces[0].piece.pattern='toString',
    l=>l.closet.pieces[0].piece.color=['#ffffff'],
    l=>l.closet.pieces[0].piece.accent='#fff',
    l=>l.closet.pieces[0].piece.size='1',
    l=>l.closet.pieces[0].piece.size=2,
    l=>l.closet.pieces[0].piece.size=.624,
    l=>l.closet.pieces[0].piece.paint=null,
    l=>l.closet.pieces[0].piece.paint=[],
    l=>l.closet.pieces[0].piece.paint[0].points=[[1,2,3]],
    l=>l.closet.pieces[0].piece.paint[0].points=[[-1,255]],
    l=>l.closet.pieces[0].piece.paint[0].points=[[257,0]],
    l=>l.closet.pieces[0].piece.paint[0].points=[[1.5,0]],
    l=>l.closet.pieces[0].piece.paint[0].points=[],
    l=>l.closet.pieces[0].piece.paint[0].weight=999,
    l=>l.closet.pieces[0].piece.preview='not permitted',
    l=>l.closet.sets[0].pic='thumbnail',
    l=>l.closet.sets=[null],
    l=>l.closet.pieces={},
    l=>l.closet=null
  ]){
    const s=game.firstMorning();
    s.life.outfit={...classic,design:drawing()};s.life.closet=album();
    change(s.life);
    assert.equal(game.importSave(game.exportSave(s)),null,String(change));
  }
});

test('untrusted keys, inherited values, getters and sparse arrays cannot bypass validation',()=>{
  const look=drawing();
  const polluted=JSON.parse(JSON.stringify(look).replace('{"hair":','{"__proto__":{"own":1},"hair":'));
  assert.equal(Closet.design(polluted),null);
  assert.equal(Closet.validDesign(polluted),false);
  assert.equal(Closet.validPiece('shoes',Object.create(look.shoes)),false);
  assert.equal(Closet.validName('🦊'.repeat(12)),true);
  assert.equal(Closet.validName('🦊'.repeat(13)),false);
  assert.equal(Closet.validName('新\n外套'),false);
  assert.equal(Closet.validName('  '),false);
  assert.equal(Closet.valid({pieces:Array(1),sets:[]}),false);
  const piece={...look.top};
  Object.defineProperty(piece,'accent',{enumerable:true,get(){throw Error('getter executed')}});
  assert.equal(Closet.validPiece('top',piece),false);
  assert.equal(Closet.design({...look,top:piece}),null);
  look.top.paint[0].points[0].extra=true;
  assert.equal(Closet.validDesign(look),false);
  assert.equal({}.own,undefined);
});

test('clothing, drawing and whole album budgets accept the edge and reject overflow',()=>{
  const item={name:'花朵',slot:'top',piece:Catalog.sets[0].top};
  const row={name:'公主裙',design:Closet.design(Catalog.sets[2])};
  const full={pieces:Array(limits.pieces).fill(item),sets:Array(limits.sets).fill(row)};
  assert.equal(Closet.valid(full),true);
  assert.equal(Closet.valid({...full,sets:full.sets.concat(row)}),false);
  assert.equal(Closet.valid({...full,pieces:full.pieces.concat(item)}),false);
  const top=drawing().top,stroke=top.paint[1];
  top.paint=Array(limits.strokes).fill(stroke);
  assert.equal(Closet.validPiece('top',top),true);
  top.paint.push(stroke);
  assert.equal(Closet.validPiece('top',top),false);
  top.paint=[{...stroke,points:Array(limits.points).fill([255,256])}];
  assert.equal(Closet.validPiece('top',top),true);
  const packed={pieces:Array(limits.totalPoints/limits.points).fill({...item,piece:top}),sets:[]};
  assert.equal(Closet.valid(packed),true);
  packed.sets.push({name:'再加一笔',design:drawing()});
  assert.equal(Closet.valid(packed),false);
  top.paint.push(stroke);
  assert.equal(Closet.validPiece('top',top),false);
});
