(function(root){
'use strict';
const groups={
 hair:['发型',{buns:'双丸子',bob:'花朵短发',beret:'小贝雷',braids:'丝带双辫',pony:'高马尾',bow:'蝴蝶结发箍'}],
 top:['上衣',{puff:'花苞泡泡袖',sailor:'海风水手衫',cardigan:'书院开衫',sport:'活力运动服',hoodie:'小熊连帽衫',frog:'如意盘扣衫'}],
 pants:['裤子',{jeans:'星星牛仔裤',shorts:'运动短裤',bloomers:'南瓜七分裤'}],
 skirt:['裙子',{ruffle:'奶油双层裙',pleats:'百褶裙',bow:'蝴蝶结伞裙'}],
 shoes:['鞋子',{mary:'搭扣皮鞋',canvas:'帆布鞋',sport:'运动鞋',boots:'雨靴'}]
};
const piece=(id,color,accent,pattern='plain')=>({id,color,accent,pattern,size:1});
const sets=[
 ['草莓奶油','#ffe5e3',piece('buns','#442729','#e54962'),piece('puff','#ffb7c7','#c63352','cherry'),piece('ruffle','#ef6680','#fff2dd','dot'),piece('mary','#cc354d','#fff1db')],
 ['海风来信','#dceefb',piece('beret','#382731','#406ca8'),piece('sailor','#fff9df','#31558b'),piece('pleats','#395994','#f8d788','check'),piece('canvas','#27507d','#f36b55')],
 ['森林画家','#dceee4',piece('braids','#713f29','#f8c54c'),piece('cardigan','#74af83','#326358','daisy'),piece('jeans','#537aa4','#ffd363'),piece('boots','#ffb82f','#ed7943')],
 ['橘子校队','#ffeacf',piece('pony','#4c2b21','#ffa729'),piece('sport','#ff7957','#bd3344'),piece('shorts','#843961','#ffb749'),piece('sport','#fffcec','#ff7553')],
 ['小熊秋游','#f4e2ca',piece('bob','#6c392f','#de7855'),piece('hoodie','#ffbc4c','#9f5438'),piece('bloomers','#b36845','#7d412d','check'),piece('boots','#8d4932','#ffd569')],
 ['茉莉花笺','#e8e2f7',piece('bow','#362535','#af76af'),piece('frog','#97dfcf','#21716b','daisy'),piece('bow','#ad91d3','#fff0d2'),piece('mary','#754d81','#f2b9d7')]
].map(([title,tint,hair,top,bottom,shoes])=>({title,tint,hair,top,bottom,shoes}));
const palette=['#fffcdf','#ffcd47','#ff935b','#ee4d5e','#ffacc3','#bc93db','#678dda','#8acbde','#8bd6b9','#358572','#28375d','#733d32'];
const hairPalette=['#281c26','#442729','#6c392f','#955036','#ce804c','#dfae6f','#ffb2b7','#cf75a0','#9564a7','#6266a0','#325579','#386863'];
  const copy=i=>JSON.parse(JSON.stringify(sets[i]));
  const a=copy(0),b=copy(4),c=copy(1);
  Object.assign(a,{title:'柠檬星星',hair:copy(2).hair,bottom:copy(1).bottom,shoes:copy(3).shoes});
  Object.assign(a.top,{pattern:'star',color:'#ffba49',accent:'#a33237'});Object.assign(a.bottom,{pattern:'plain',color:'#379686',accent:'#feffda'});
  Object.assign(b,{title:'紫芋牛奶',hair:copy(0).hair,shoes:copy(5).shoes,bottom:copy(0).bottom});
  Object.assign(b.top,{color:'#baa3eb',accent:'#65489e'});Object.assign(b.bottom,{pattern:'heart',color:'#936cbb',accent:'#ffbbdf'});
  Object.assign(c,{title:'樱桃邮差',bottom:copy(2).bottom,shoes:copy(2).shoes,top:copy(2).top});
  Object.assign(c.hair,{accent:'#c24354'});Object.assign(c.top,{color:'#fff1cb',pattern:'cherry',accent:'#d4413d'});Object.assign(c.shoes,{color:'#d64243'});
  const mixes=[a,b,c];
  const api={groups,sets,mixes,palette,hairPalette};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Catalog=api;
})(globalThis);
