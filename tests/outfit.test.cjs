const test=require('node:test'),assert=require('node:assert/strict');
const game=require('../rules.js');

test('Older town files load and every combination of outfit, gait and action survives export and a new day',()=>{
  const s=game.firstMorning();
  assert.equal(game.importSave(game.exportSave(s)).life.outfit,undefined);
  for(const look of ['a','b','c'])for(const style of ['a','b','c']){
    for(const action of ['slow','walk','fast','run','skip','plane','wave','start']){
      s.life.outfit={look,style,action};
      const saved=game.importSave(game.exportSave(s));
      assert.deepEqual(saved.life.outfit,s.life.outfit);
      assert.deepEqual(game.restore(JSON.stringify(saved),saved.tick+game.DAY).life.outfit,s.life.outfit);
    }
  }
});

test('Outfit selections in imported files must use known values',()=>{
  const s=game.firstMorning(),defaults={look:'b',style:'a',action:'walk'};
  for(const invalid of [null,[],{},'a',{...defaults,look:'z'},{...defaults,style:'A'},
    {...defaults,action:'constructor'},{...defaults,action:['skip']},{...defaults,look:0}]){
    s.life.outfit=invalid;
    assert.equal(game.importSave(game.exportSave(s)),null);
  }
});
