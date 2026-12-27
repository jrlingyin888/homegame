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
const accessory={
  hat:['帽子',{beret:['画家贝雷','#c73948','#ffc44e'],straw:['晴天草帽','#f7c869','#699749'],cap:['棒球帽','#335797','#f05d46'],bucket:['小熊渔夫帽','#d89763','#753f34'],beanie:['绒球毛线帽','#8961b5','#ffcaf0'],bunny:['兔耳帽','#fff6ea','#f68aa6']}],
  clip:['发夹',{cherry:['小樱桃','#d93345','#47944c'],daisy:['雏菊','#fff8e3','#ffb22f'],rainbow:['彩虹','#ff8275','#ffce55'],butterfly:['蝴蝶','#6ca5d4','#ffd478'],star:['星星月亮','#ffcc49','#ff9255'],bow:['丝绒蝴蝶结','#ed7398','#fff2c2']}],
  glasses:['眼镜',{round:['学院圆框','#723f38','#ffba50'],sun:['夏日墨镜','#284567','#ffcd51'],square:['小方框','#23647c','#a3e5d1'],flower:['花朵镜框','#ff9050','#fff3bd'],cat:['小猫耳朵','#7d47a2','#ffbddc'],heart:['爱心镜框','#ea4b70','#fff3cf']}],
  scarf:['围巾',{bow:['蝴蝶丝巾','#b92945','#fff2d4'],leaf:['花园领巾','#538a52','#ffd852'],sailor:['水手领巾','#2d62a6','#fff2d5'],check:['秋日格纹','#c35031','#ffe3a6'],knit:['流苏围巾','#8958bb','#ffb9de'],puff:['绒球围脖','#ff93ad','#fff4e8']}],
  socks:['袜子',{frill:['花边短袜','#fff8e5','#dd3647'],bow:['蝴蝶结袜','#fffbdf','#ec8331'],stripe:['运动条纹','#fff8de','#315998'],diamond:['菱格长袜','#fff4d2','#c5552e'],star:['星星长袜','#d7bcf2','#6550b4'],heart:['爱心中筒','#fff5ec','#ef729b']}]
};
const extraKeys=Object.keys(accessory),clothes=['hair','top','bottom','shoes'];
function make(k,id){
  if(!extraKeys.includes(k)||typeof id!=='string'||!Object.hasOwn(accessory[k][1],id))return null;
  const [,color,accent]=accessory[k][1][id];
  return piece(id,color,accent);
}
// Complete snapshots keep the catalog independent of the school UI.
const presetBags=[
  {"name":"樱桃小兔","art":"bunny","palette":7,"shape":0,"charm":0,"color":"#ef6a60","accent":"#bc4048","trim":"#84d1a2"},
  {"name":"雏菊花园","art":"flower","palette":3,"shape":2,"charm":3,"color":"#7cd4ad","accent":"#238f7d","trim":"#fff0c3"},
  {"name":"星星队长","art":"star","palette":6,"shape":1,"charm":2,"color":"#526ba4","accent":"#263d74","trim":"#f6b752"},
  {"name":"焦糖小熊","art":"bear","palette":2,"shape":1,"charm":1,"color":"#ffca55","accent":"#df7738","trim":"#fff1ca"},
  {"name":"月光猫咪","art":"cat","palette":4,"shape":2,"charm":2,"color":"#bfacf3","accent":"#8468bf","trim":"#ffe2ef"},
  {"name":"棉花糖兔","art":"bunny","palette":0,"shape":0,"charm":3,"color":"#ff9d9f","accent":"#e25968","trim":"#ffe7cf"}
];
function ensemble(i,title,tint,ink,clothing,extras){
  const look={};
  clothes.forEach((key,j)=>{
    const [id,color,accent,pattern]=clothing[j];
    look[key]=piece(id,'#'+color,'#'+accent,pattern);
  });
  extraKeys.forEach((k,j)=>look[k]=extras[j]?make(k,extras[j]):null);
  look.bag=presetBags[i];
  return {title,tint,ink,look};
}
const favorites=[
  ensemble(0,'樱桃画家','#ffe2da','#b74249',[
    ['braids','543126','dc3448'],['puff','fff2dc','d84649','cherry'],['pleats','ce3c4b','ffdfad','check'],['mary','bd3042','ffdbb3']
  ],['beret','cherry','round','bow','frill']),
  ensemble(1,'柠檬野餐','#e7f2c7','#53753c',[
    ['bob','77472e','ff9843'],['cardigan','ffcb52','bc7233'],['ruffle','74ad77','fff6d9','daisy'],['canvas','eb873a','ffe7b1']
  ],['straw','daisy','flower','leaf','bow']),
  ensemble(2,'海盐校队','#d7ecfc','#336395',[
    ['pony','342328','ffb526'],['sport','548bd1','1a4879'],['shorts','253f76','f75c4d'],['sport','fff9e7','dd463d']
  ],['cap','rainbow','sun',null,'stripe']),
  ensemble(3,'小熊远足','#ffe6bc','#9e562c',[
    ['braids','773f2e','f8ce54'],['hoodie','e7994b','8c4832'],['shorts','785238','b67841','check'],['canvas','aa4d25','ffd569']
  ],['bucket','butterfly','square','check','diamond']),
  ensemble(4,'葡萄星愿','#e7dff9','#734998',[
    ['bob','4f303c','ad78d1'],['frog','c6a7e3','81489d','star'],['bow','7855a6','ffd797'],['mary','673f94','fff3d6']
  ],['beanie','star','cat','knit','star']),
  ensemble(5,'雪兔来信','#ffe2ee','#b74673',[
    ['braids','593331','ff8fa4'],['sailor','ffe9dc','da547e'],['ruffle','f297a9','fff0da','heart'],['boots','ea6382','fff7db']
  ],['bunny','bow','heart','puff','heart'])
];
  const api={groups,sets,mixes,palette,hairPalette,accessory,extraKeys,favorites};
  Object.defineProperty(api,'make',{value:make});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Catalog=api;
})(globalThis);
