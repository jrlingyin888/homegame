const test=require('node:test');
const assert=require('node:assert/strict');
const player=require('../school/player.js');
test('a nickname accepts up to six letters or digits, counted as Unicode characters',()=>{
  assert.equal(player.clean('  小禾  '),'小禾');
  assert.equal(player.clean('𠮷ABC12'),'𠮷ABC12');
  assert.equal(player.clean('小禾１２'),'小禾１２');
  assert.equal(player.clean('e\u0301'),'é');
});
test('invalid stored names and markup cannot reach game text or SVG',()=>{
  for(const raw of ['',null,{},123,'   ','小 禾','小\n禾','<b>','"','小禾12345','a&b','a\u202eb']){
    assert.equal(player.clean(raw),'');
  }
});
