const test=require('node:test'),assert=require('node:assert/strict');
const game=require('../rules.js'),notes=require('../school/notebook.js');
test('A sealed schoolbag, a drawing and the park passport survive an overnight stay and an export',()=>{
 const s=game.firstMorning();
 assert.equal(game.importSave(game.exportSave(s)).life.notebook,undefined);
 const n=notes.get(s.life,['chinese','pencil','eraser']);
 n.subjects.chinese={page:2,stars:3,strokes:[[2,4,500,310,405,380]]};
 notes.record(n,'wheel');notes.record(n,'wheel');notes.record(n,'ring',12);notes.record(n,'ring',3);
 assert.deepEqual(n.rides,['wheel','ring']);
 assert.equal(n.scores.ring,12);
 assert.deepEqual(game.importSave(game.exportSave(s)).life.notebook,n);
 assert.deepEqual(game.restore(JSON.stringify(s),s.tick+game.DAY).life.notebook,n);
});
test('Reject tampered pages, books and park stamps in imported saves',()=>{
 const s=game.firstMorning(),n=notes.get(s.life,[]);
 for(const x of [{items:['fake']},{subjects:{chinese:{page:2,stars:0,strokes:[[0,1,1001,800]]}}},
  {subjects:{art:{page:0,stars:0,strokes:Array(321).fill([0,1,2,3])}}},{subjects:{constructor:{}}},
  {rides:['wheel','wheel']},{rides:['bogus']},{scores:{fish:-1}},{scores:{wheel:1}}]){
   s.life.notebook={...n,...x};assert.equal(game.importSave(game.exportSave(s)),null);
 }
});
