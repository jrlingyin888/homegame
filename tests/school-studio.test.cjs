const test=require("node:test"),assert=require("node:assert/strict");
const Shelf=require('../school/shelf.js');
const bag={name:'  小满的甜甜圈 ',art:'panda',palette:3,shape:1,charm:0};
test("invalid patch data cannot be saved",()=>{
 const s=Shelf.read();assert.throws(()=>Shelf.keep(s,{...bag,drawing:"<script>"}));
});
test("the hand-drawn patch travels with its chosen bag",()=>{
 const s=Shelf.read(),drawing=[[8,2,100,60,20,70],[9,4,88,123]];
 Shelf.keep(s,{...bag,drawing});const saved=Shelf.read(Shelf.encode(s));
 assert.deepEqual(saved.bags[saved.selected].drawing,drawing);
 Shelf.keep(saved,bag);assert.equal(saved.bags.length,8);
 assert.throws(()=>Shelf.importFile(Shelf.encode({...s,bags:[...s.bags,{...bag,drawing:[[1,8,0,1]]}]})));
});
test("six starter bags, clone and reselect, original unchanged",()=>{
 const shelf=Shelf.read();
 assert.equal(shelf.bags.length,6);
 const first={...shelf.bags[0]};
 const i=Shelf.keep(shelf,bag);
 assert.equal(i,6);assert.equal(shelf.bags[i].name,'小满的甜甜圈');
 assert.equal(Shelf.keep(shelf,bag),6);assert.deepEqual(first,shelf.bags[0]);
 assert.equal(Shelf.keep(shelf,first),0);assert.equal(shelf.selected,0);
 assert.equal(Shelf.remove(shelf,0),false);
 assert.ok(Shelf.remove(shelf,6));assert.equal(shelf.bags.length,6);
});
test("independent progress, reload and recover malformed data",()=>{
 const shelf=Shelf.read();Shelf.keep(shelf,bag);shelf.day=5;shelf.packed=['water','book'];
 const saved=Shelf.encode(shelf);const fresh=Shelf.read(saved);
 assert.deepEqual(shelf,fresh);assert.equal(fresh.selected,6);
 assert.equal(Shelf.read('{').bags.length,6);
 assert.equal(Shelf.read('{"custom":[null,1,{"name":"test","palette":-1}],"day":-1}').day,1);
 assert.equal(Shelf.read('{"selected":9}').selected,0);
 assert.throws(()=>Shelf.importFile('{"day":4}'));assert.deepEqual(Shelf.importFile(saved),fresh);
 assert.equal(Shelf.read().bags.length,6);
});
test("pack name is bounded, invalid art rejected, deletion preserves selected design",()=>{
 const s=Shelf.read();Shelf.keep(s,bag);Shelf.keep(s,{...bag,name:'1234567891234'});
 assert.equal(s.bags.at(-1).name.length,10);
 Shelf.remove(s,6);assert.equal(s.selected,6);assert.equal(s.bags[s.selected].name,'1234567891');
 assert.throws(()=>Shelf.keep(s,{...bag,art:'oops'}));
 Shelf.remove(s,6);assert.equal(s.selected,0);
});
