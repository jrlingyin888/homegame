const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../rules.js'),shop=require('../school/goods.js');
const step=(s,...args)=>{const r=g.act(s,...args);assert.ok(r.ok,args[0]+' '+r.message);return r.state};
const earn=(s,id='laundry')=>step(s,'work',id,{day:s.day,items:shop.order(id,s.day)});
const save=s=>g.importSave(g.exportSave(s),s.tick);
test('allowance cannot buy mall goods, incomplete work and duplicate claims pay nothing',()=>{
 const initial=g.firstMorning(0);
 assert.equal(shop.available(initial),0);
 assert.equal(g.act(initial,'mallBuy','clock').ok,false);
 for(const ticket of [{day:2,items:shop.order('laundry',2)},{day:1,items:[]},null])
   assert.equal(g.act(initial,'work','laundry',ticket).ok,false);
 const s=earn(initial);
 assert.equal(shop.available(s),s.coins-8);
 assert.equal(g.act(save(s),'work','laundry',{day:1,items:shop.order('laundry',1)}).ok,false);
 const next=step(s,'mallBuy','clock');
 assert.equal(next.coins,s.coins-2);
 assert.equal(g.act(next,'mallBuy','clock').ok,false);
 next.life.minute=1300;
 const morning=step(save(next),'rest');
 assert.deepEqual(morning.life.estate.owned,['clock']);
 assert.ok(earn(morning).coins>morning.coins);
});
test('old saves, market income, original inventory and piggy bank transfers',()=>{
 const s=g.fresh(0);s.bag.apple=3;s.sold=2;s.coins=11;
 assert.equal(shop.available(save(s)),3);
 const next=step(s,'sell','apple');
 assert.equal(shop.available(next),4);
 const original=step(next,'mallBuy','breakfast');
 assert.equal(original.bag.apple,2);assert.equal(original.bag.bread,1);assert.equal(original.bag.milk,1);
 assert.equal(original.coins,8);assert.equal(shop.available(original),0);
 assert.deepEqual(save(original),original);
});
test('all twelve shops have usable products and can be saved with an existing collection',()=>{
 let s=g.fresh(0);
 s.coins=10008;s.sold=1;
 assert.equal(shop.shops.length,12);
 for(const store of shop.shops){
   const items=shop.items.filter(p=>p.shop===store.id);
   assert.ok(items.length>=4,store.id);
   for(const item of items)s=step(s,'mallBuy',item.id);
 }
 assert.deepEqual(save(s),s);
 const id='bunny';
 s=step(step(s,'placeDecor',id,'doll1'),'placeDecor',id,'doll3');
 assert.deepEqual(s.life.estate.placed,{doll3:id});
 assert.equal(g.act(s,'placeDecor',id,'seat3').ok,false);
 assert.deepEqual(step(s,'placeDecor',id,null).life.estate.placed,{});
 s.life.estate.placed.doll1=id;assert.equal(save(s),null);
});
test('rejects unowned items and malformed inventory without affecting existing saves',()=>{
 const s=earn(g.fresh(0));
 assert.equal(g.act(s,'placeDecor','clock','little2').ok,false);
 for(const patch of [{funds:-1},{funds:1000},{owned:['clock','clock']},{placed:{little2:'clock'}},{found:['<script>']},{owned:['breakfast']},{owned:['constructor']}]){
   const copy=structuredClone(s);Object.assign(copy.life.estate,patch);assert.equal(save(copy),null);
 }
});

test('deposit and withdrawal cannot turn an allowance into earnings, a real delivery can',()=>{
 let s=g.fresh(0);
 for(const choice of [1,2,1,2])s=step(s,'story','savings',choice);
 assert.equal(shop.available(s),0);
 s.bag.apple=2;
 s=step(s,'deliver','apple=2',1);
 assert.equal(shop.available(save(s)),3);
 for(const choice of [1,2])s=step(s,'story','savings',choice);
 assert.equal(shop.available(s),3);
 const next=step(s,'mallBuy','clock');
 assert.equal(shop.available(next),1);
});
test('full custom closet is preserved, purchases, discoveries and daily records survive time away',()=>{
 let s=earn(earn(g.fresh(0)),'bench');
 const existing=Array.from({length:60},(_,i)=>({name:'设计'+i,slot:'top',piece:{...shop.get('mint').piece}}));
 s.life.closet={sets:[],pieces:existing};
 s=step(s,'mallBuy','sakura');
 s=step(step(s,'family','mom'),'stargaze','moon');
 assert.equal(g.act(s,'stargaze','moon').ok,false);
 const next=g.catchUp(save(s),5*g.DAY);
 assert.deepEqual(next.life.closet.pieces,existing);
 assert.equal(next.day,6);
 assert.deepEqual(next.life.estate,{funds:5,owned:['sakura'],placed:{},done:[],found:['moon'],family:[]});
});
test('all 25 room objects have nonempty meshes that can be installed and removed',()=>{
 const T=require('../vendor/three.min.js');globalThis.TownGoods=shop;require('../school/decor.js');
 const parent=new T.Group(),spots=shop.slots.map(id=>({id,x:0,y:0,z:0,angle:0,width:1,parent}));
 const kit=globalThis.XiaomanDecor.mount({T,spots});
 for(const p of shop.items.filter(p=>shop.types[p.kind])){
   const id=spots.find(s=>s.id.startsWith(p.kind)).id;
   const s={life:{estate:{placed:{[id]:p.id}}}};
   kit.update(s);
   assert.equal(parent.children.length,1);
   const mesh=parent.children[0];kit.update(s);
   assert.equal(mesh,parent.children[0]);assert.equal(mesh.name,p.id);
   mesh.geometry.computeBoundingSphere();
   assert.ok(mesh.geometry.boundingSphere.radius>.1,p.id);
 }
 kit.dispose();assert.equal(parent.children.length,0);
});
