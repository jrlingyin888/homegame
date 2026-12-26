const test=require('node:test'),assert=require('node:assert/strict');
const {task,move,tick,release}=require('../school/hands.js');
function wait(t,n){for(let i=0;i<n;i++)tick(t,1/60)}
test('liquid only flows from a lifted, tilted and aligned spout, and stops on release',()=>{
 for(const [id,desk] of [['pour',false],['pour',true],['fillFlask',false]]){
  const t=task(id,{desk});
  wait(t,150);assert.equal(t.amount,0);
  move(t,[t.start[0],t.goal[1]]);wait(t,100);assert.equal(t.amount,0);
  move(t,[t.goal[0],t.start[1]]);wait(t,100);assert.equal(t.amount,0);
  move(t,[t.goal[0]+(desk?-.22:.22),t.goal[1]]);wait(t,100);assert.equal(t.amount,0);
  move(t,t.goal);wait(t,14);assert.ok(t.amount>0&&t.amount<1);
  const poured=t.amount;release(t);wait(t,120);assert.equal(t.amount,poured);
  move(t,t.goal);wait(t,120);assert.equal(t.amount,1);
 }
});
test('stirring takes travel in the pan, no credit for time, tiny jitter, or leaving the pan',()=>{
 const t=task('stir',{food:'tomatoEgg'});
 move(t,t.start);wait(t,400);assert.equal(t.amount,0);
 for(let i=0;i<100;i++)move(t,[t.start[0]+i%2*.001,t.start[1]]);
 assert.equal(t.amount,0);
 for(let i=0;i<12;i++)move(t,[i%2?1:-1,1.9]);
 assert.equal(t.amount,0);
 for(let i=0;i<80;i++)move(t,[t.start[0]+Math.sin(i*.24)*.12,t.start[1]+Math.cos(i*.24)*.09]);
 assert.equal(t.amount,1);
});
test('moving a lunch box or bottle near but not onto the desk does not unpack it',()=>{
 for(const id of ['setLunch','setWater']){
  const t=task(id,{desk:true});
  move(t,[.8,1.62]);release(t);assert.equal(t.amount,0);
  move(t,t.goal);release(t);assert.equal(t.amount,1);
 }
});
test('the spoon and the cup have to reach the mouth, not just its height',()=>{
 for(const id of ['eatBox','drink']){
  const t=task(id,{desk:true});
  move(t,[.46,t.goal[1]]);wait(t,60);assert.equal(t.amount,0);
  move(t,t.goal);wait(t,60);assert.equal(t.amount,1);
 }
});

test('a cancelled placement never commits and a drop at the target stays put',()=>{
 const t=task('packMeal',{food:'tomatoEgg',slot:1});
 move(t,t.goal);release(t,true);
 assert.equal(t.amount,0);assert.deepEqual(t.pos,t.start);
 move(t,t.goal);release(t);
 assert.equal(t.amount,1);assert.deepEqual(t.pos,t.goal);
});

test('the keyboard grip can perform every recipe and both pouring directions',()=>{
 const {assist}=require('../school/hands.js'),recipes=require('../rules.js').recipes;
 const items=Object.keys(recipes).flatMap(food=>['washFood','stir','serveFood','packMeal'].map(id=>task(id,{food})));
 for(const id of ['fillKettle','boil','fillFlask','pour','drink','eat','fry'])items.push(task(id));
 for(const id of ['setLunch','setWater','pour','eatBox','drink'])items.push(task(id,{desk:true}));
 for(const t of items){
   wait(t,400);assert.equal(t.amount,0);
   for(let i=0;i<60;i++){assist(t,i/24);tick(t,1/24)}
   assert.equal(t.amount,1,t.id+' '+t.food);
 }
});
