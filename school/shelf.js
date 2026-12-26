(function(root){
 'use strict';
 const art={bunny:'小兔',bear:'小熊',cat:'小猫',flower:'花朵',star:'星星',panda:'熊猫'};
 const shapes=['圆圆包','翻盖包','双兜包'],charms=['樱桃','铃铛','星星','小花','不挂'];
 const palettes=[
  ['蜜桃','#ff9d9f','#e25968','#ffe7cf'],['海盐','#78bce6','#3579bc','#fff2cf'],
  ['蜂蜜','#ffca55','#df7738','#fff1ca'],['青提','#7cd4ad','#238f7d','#fff0c3'],
  ['葡萄','#bfacf3','#8468bf','#ffe2ef'],['牛奶','#fff0cf','#ad6346','#f1a971'],
  ['蓝莓','#526ba4','#263d74','#f6b752'],['西瓜','#ef6a60','#bc4048','#84d1a2']
 ];
 const basics=[['蜜桃小兔','bunny',0,0,0],['云朵小熊','bear',1,1,1],['春日花田','flower',3,2,0],
 ['月亮小猫','cat',4,0,2],['星星邮局','star',2,1,3],['竹林团子','panda',5,2,1]];
 const version='xiaoman.school.bags.v1';
 function clean(b){
  if(!b||typeof b.name!=='string'||!Object.hasOwn(art,b.art)||typeof b.art!=='string'||
   [b.palette,b.shape,b.charm].some((n,i)=>!Number.isInteger(n)||n<0||n>=[palettes,shapes,charms][i].length))throw Error('款式不完整');
  const {palette,shape,charm}=b;
  const name=Array.from(b.name.trim()).slice(0,10).join('')||palettes[palette][0]+art[b.art];
  const [,color,accent,trim]=palettes[palette];
  const bag={name,art:b.art,palette,shape,charm,color,accent,trim};
  if(b.drawing!=null){
   const tool=typeof module==='object'?require('./doodle.js'):root.Doodle;
   if(!tool.valid(b.drawing))throw Error('贴布图案损坏');
   bag.drawing=b.drawing;
  }
  return bag;
 }
 function key(b){return JSON.stringify(clean(b))}
 function keep(s,b){
  const copy=clean(b),i=s.bags.findIndex(other=>key(other)===key(copy));
  if(i===-1)s.bags.push(copy);
  return s.selected=i===-1?s.bags.length-1:i;
 }
 function remove(s,i){
  if(!Number.isInteger(i)||i<basics.length||i>=s.bags.length)return false;
  s.bags.splice(i,1);if(i===s.selected)s.selected=0;else if(i<s.selected)s.selected--;
  return true;
 }
 function encode(s){return JSON.stringify({version,custom:s.bags.slice(basics.length),selected:s.selected,day:s.day,packed:s.packed})}
 function initial(){return {bags:basics.map(([name,art,palette,shape,charm])=>clean({name,art,palette,shape,charm})),selected:0,day:1,packed:[]}}
 function importFile(raw){
  const d=JSON.parse(raw);
  if(!d||d.version!==version||!Array.isArray(d.custom)||d.custom.length>5000)throw Error('请选择书包屋导出的文件');
  const s=initial();s.bags.push(...d.custom.map(clean));
  if(Number.isInteger(d.selected)&&s.bags[d.selected])s.selected=d.selected;
  if(Number.isSafeInteger(d.day)&&d.day>0)s.day=d.day;
  if(Array.isArray(d.packed))s.packed=d.packed.filter(i=>typeof i==='string').slice(0,32);
  return s;
 }
 function read(raw){try{return importFile(raw)}catch{return initial()}}
 const api={read,importFile,encode,art,shapes,charms,palettes,keep,key,remove,clean,version,fixed:basics.length};
 if(typeof module==='object')module.exports=api;else root.Shelf=api;
})(globalThis);
