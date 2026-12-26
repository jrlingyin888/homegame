const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../school/stationery.js');
const notebook=require('../school/notebook.js');

test('Every classroom has three illustrated pages and uses a schoolbag item',()=>{
  assert.deepEqual(Object.keys(S.subjects).sort(),Object.values(notebook.subjects).flat().sort());
  for(const {book,pages} of Object.values(S.subjects)){
    assert.deepEqual(notebook.get({},[book]).items,[book]);
    assert.equal(pages.length,3);
    assert.equal(new Set(pages.map(page=>page[0])).size,3);
    for(const [title,text,hint,,question,a,b,key] of pages){
      assert.ok(title&&text&&hint&&question&&a&&b);
      assert.ok([-1,0,1].includes(key));
    }
  }
});

test('Written lines and eraser strokes stay within one bounded subject even at full size',()=>{
  const s=S.fresh();
  s.page=2;s.stars=7;
  s.strokes=[[0,0,0,1000],[2,6,...Array(23994).fill(1000)]];
  assert.ok(S.valid(s));
  assert.ok(JSON.stringify(s).length<125000);
  s.strokes[1].push(1,2);
  assert.equal(S.valid(s),false);
  assert.deepEqual(S.fresh().strokes,[]);
});

test('Reject malformed page flags, point pairs, palette entries and out-of-range strokes',()=>{
  for(const bad of [{page:3},{stars:8},{stars:-1},{page:1.1},{strokes:'abc'},{extra:true}]){
    assert.equal(S.valid({...S.fresh(),...bad}),false);
  }
  for(const stroke of [null,[],[1,2],[0,0,3,4,5],[3,1,0,0],[2,7,0,0],[2,0,-1,1],
    [0,'5',5,5],[0,1,1001,9],[1,2,9,null],[0,0,1,.5]]){
    assert.equal(S.valid({...S.fresh(),strokes:[stroke]}),false);
  }
});
