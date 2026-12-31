// Local metres in Xiaoman's frame. Input moves a grip on a plane, never an animation clock.
(function(root){
  'use strict';
  const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const deskTop=1.035,box=[-.137,deskTop,.449],bottle=[.432,deskTop,.428],cup=[.193,deskTop,.466];
  const mouth=[0,1.466,.263];
  function task(id,{food='',desk=false,slot=0}={}){
    const t={id,food,desk,slot,amount:0,held:false,flow:0,angle:0,effort:0};
    const setup=(kind,start,goal,hint,radius=.102)=>Object.assign(t,{kind,start,pos:start,goal,hint,radius});
    if(id==='fillKettle')return setup('tap',[-.435,1.155,.36],[.002,1.155,.36],'握住壶把，把壶口移到水龙头下');
    if(id==='boil')return setup('heat',[.184,1.016,.43],null,'和大人一起按住绿色开关，等水烧好');
    if(id==='fillFlask'){
      t.rim=[.092,1.114,.367];
      return setup('pour',[-.467,.98,.367],[-.173,1.492,.367],'提起壶把，向右倾斜，对准随身壶');
    }
    if(id==='pour'){
      const [x,y,z]=desk?cup:[.105,.88,.377];
      t.rim=[x,y+.159,z];
      return setup('pour',desk?[bottle[0]+.043,deskTop+.13,z]:[-.409,1.01,z],
        [x+(desk?.158:-.158),y+.34,z],desk?'提起右边的壶，向左倾斜，倒进杯子':'提起水壶，向右倾斜，倒进杯子');
    }
    if(id==='setLunch'||id==='setWater'){
      const meal=id==='setLunch',end=meal?box:bottle;
      return setup('place',[-.606,1.285,.358],[end[0],end[1]+(meal?.078:.143),end[2]],
        meal?'从书包里拖出饭盒，放在课桌上':'把水壶从书包里拿到杯子旁',.148);
    }
    if(id==='drink'){
      const [x,y,z]=desk?cup:[.152,.94,.37];
      return setup('sip',[x,y+.084,z],mouth,'捧起杯子，慢慢送到嘴边',.107);
    }
    if(id==='eatBox'||id==='eat'){
      const x=id==='eatBox'?(desk?box[0]:0)+(slot?.106:-.106):0;
      return setup('bite',[x,desk?deskTop+.157:1.133,desk?box[2]:.357],mouth,'把这一口送到'+(root.TownPlayer?.name||'小满')+'嘴边');
    }
    const lemon=food==='lemonade',dry=['colaWing','saltChicken','panFish','omelette'].includes(food);
    if(id==='stir'&&lemon)return setup('squeeze',[0,1.348,.38],null,'按住柠檬，挤出果汁');
    if(id==='washFood'||id==='stir'||id==='fry'||id==='serveFood'&&lemon){
      const wash=id==='washFood',fruit=wash&&['stew','gardenRice','lemonade','tomatoEgg','carrotSlices','warmTomato','braisedRadish','braisedEggplant'].includes(food);
      const pan=id==='fry'||id==='stir'&&food!=='tomatoEgg';
      const hint=fruit?'拿起食材，在水下转动搓洗':pan?'握住锅铲，在锅里兜圈或来回翻炒':
        wash&&!dry?'在碗里打圈淘洗大米':lemon?'握住小勺，搅匀柠檬水':'用勺子在碗里打圈搅拌';
      t.fruit=fruit;t.pan=pan;t.water=wash&&!dry;t.work=pan?1.05:.77;
      return setup('mix',fruit?[0,1.24,.38]:[-.139,1.35,.381],null,hint);
    }
    const pack=id==='packMeal';
    return setup('place',[-.19,pack?1.09:1.224,.397],
      [pack?(slot?.324:.113):.205,pack?1.137:1.074,.397],
      pack?'把这勺饭菜从盘子送进空格里':'舀起一勺，稳稳地盛到盘子里',.125);
  }
  function move(t,[x,y]){
    t.held=true;
    const [x0,y0,z0]=t.start;
    if(t.kind==='heat'||t.kind==='squeeze'){
      t.aligned=Math.hypot(x-x0,y-y0)<.105;return;
    }
    if(t.kind==='mix'){
      const length=Math.hypot(x-x0,y-y0);
      const scale=Math.max(1,length/.157);
      t.pos=[x0+(x-x0)/scale,y0+(y-y0)/scale,z0];
      // Credit only the portion of a stroke inside the pan. Jumping between
      // off-board points or holding the pointer still never cooks a dish.
      if(length>.246){t.prev=null;return}
      if(t.prev){
        const d=gap(t.prev,t.pos);
        if(d<.003)return;
        t.effort+=Math.min(d,.15);
        t.amount=clamp(t.effort/t.work);
        t.sweep=[t.pos[0]-t.prev[0],t.pos[1]-t.prev[1]];
      }
      t.prev=t.pos;return;
    }
    if(t.kind==='tap')y=y0;
    t.pos=[clamp(x,-.66,.56),clamp(y,Math.min(t.goal[1],y0)-.01,1.64),z0];
    const distance=gap(t.pos,t.goal);
    t.aligned=distance<t.radius;
    if(t.kind==='pour'){
      const kettle=t.id==='fillFlask';
      const rise=clamp((t.pos[1]-y0)/(t.goal[1]-y0));
      const turn=clamp((t.pos[0]-x0)/(t.goal[0]-x0),0,1.08);
      const dir=t.desk?-1:1;
      t.angle=-dir*(kettle?1.1:1.82)*turn*clamp(rise*1.26);
      // Rotate the physical spout around the grasp point, then check the
      // landing point against the receiving vessel's mouth.
      const dx=kettle?.3834:.043*dir,dy=kettle?.1026:.166;
      const a=t.angle,c=Math.cos(a),s=Math.sin(a);
      t.spout=[t.pos[0]+c*dx-s*dy,t.pos[1]+s*dx+c*dy,z0];
      const error=Math.abs(t.spout[0]-t.rim[0]),height=t.spout[1]-t.rim[1];
      t.aligned=height>.01&&error<.087;
      t.flow=t.aligned?clamp((Math.abs(a)/(kettle?1.1:1.82)-.7)/.26)*clamp((.092-error)/.045):0;
    }else{
      t.approach=clamp(1-distance/.163);
      t.travel=clamp(1-distance/gap(t.start,t.goal));
      t.pos[2]=z0+(t.goal[2]-z0)*t.travel;
    }
  }
  function tick(t,dt){
    if(!t.held||t.kind==='mix')return;
    const rate=t.kind==='pour'?t.flow/1.02:t.aligned?
      ({tap:1,heat:.62,sip:1.85,bite:2.35,place:3.5,squeeze:1.17})[t.kind]:0;
    t.amount=clamp(t.amount+dt*rate);
    if(!rate&&['place','bite','sip'].includes(t.kind))t.amount=0;
  }
  function release(t,cancel=false){
    if(!cancel&&['place','bite','sip'].includes(t.kind)&&t.aligned){
      t.amount=1;t.travel=t.approach=1;t.pos=t.goal;return;
    }
    if(['place','bite','sip'].includes(t.kind))t.amount=0;
    t.held=false;t.aligned=false;t.prev=null;t.flow=0;t.angle=0;
    t.travel=t.approach=0;t.pos=t.start;
  }
  // Keyboard users steer the same hand through the same hit and flow checks.
  function assist(t,seconds){
    const [x,y]=t.start;
    if(t.kind==='mix'){
      const a=seconds*6;
      move(t,[x+.122*Math.sin(a),y+.118*Math.cos(a)]);
    }else{
      const u=clamp(seconds/.59),end=t.goal||t.start;
      move(t,[x+(end[0]-x)*u,y+(end[1]-y)*u]);
    }
  }
  const api={task,move,tick,release,assist,box,bottle,cup,deskTop,clamp};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.KitchenHands=api;
})(globalThis);
