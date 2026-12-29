// Build an offline walkthrough from the exact school bundle. The demo uses
// its own in-memory slots, even when the browser shares file:// storage.
const path=require('node:path'),fs=require('node:fs');
const folder=path.resolve(__dirname,'../release');
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'bundle.cjs'),'--school']);
let html=fs.readFileSync(path.join(folder,'小满的生活小镇.html'),'utf8');
function change(from,to){
  if(!html.includes(from))throw Error('Demo injection point not found: '+from);
  html=html.replace(from,()=>to);
}
change("const key=variant==='2d'",`const demoData=new Map();
  const localStorage={getItem(k){return demoData.get(k)??null;},setItem(k,v){demoData.set(k,v);},removeItem(k){demoData.delete(k);}};
  const key=variant==='2d'`);
change('SchoolCollection.create({game,key})','SchoolCollection.create({game,key,storage:localStorage})');
change("  let selectedMeal='tomatoEgg';",`  state.coins=308;
  state.life.minute=460;state.life.full=state.life.water=98;
  state.life.estate={funds:300,owned:['bunny','rose','house','sea','dawn','morn','oak'],
    placed:{doll1:'bunny',seat1:'sea'},layout:{},done:[],found:[],family:[],
    waste:{bin:['scrap','scrap','scrap','scrap'],bag:[],loads:[0,1,2],round:0,cleared:0}};
  state.bag.apple=3;state.bag.bread=2;
  let selectedMeal='tomatoEgg';`);
change('小满的生活手记 · 春日篇','搬家试玩　·　刷新重置，不影响原存档');
change('早呀，今天想做点什么？','小满攒了 300 元！');
change('先到灶台淘米煮饭，和大人一起用小鸭壶烧水。装好随身壶，去果园摘两颗红苹果，再到集市摆个小摊吧。',
  '点「买房搬家」选新家，再从布置箱取出小兔。家里的垃圾桶也满了，试试提袋走去花园西路，早上八点有环卫员来清运。');
change('已自动保存 · 仅在本浏览器','独立试玩 · 刷新重置');
change('小满的生活小镇　·　春日篇','小满的搬家试玩');
const dir=path.join(folder,'本地试玩');
fs.mkdirSync(dir,{recursive:true});
const out=path.join(dir,'小满搬新家.html');
fs.writeFileSync(out,html);
console.log(out);
