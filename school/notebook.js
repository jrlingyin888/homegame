// An optional extension of version-one town saves. A bike ride advances the
// workshop's timetable, but the things in the zipped bag still arrive at school.
(function(root){
  'use strict';
  const node=typeof module==='object'&&module.exports;
  const subjects={school:['chinese','math'],natureRoom:['nature'],artRoom:['art'],musicRoom:['music'],library:['library']};
  const supplies='chinese math science exercise book pencil eraser ruler pens sketch paper scissors glue lens rope water lunch firstaid hat umbrella'.split(' ');
  const booths='ring basket darts mole fish memory'.split(' ');
  const facilities=('wheel carousel castle teacups pumpkin musicbox splash pirate dolphin swan octopus boats '+
    'swings rocket balloon plane ufo glider coaster drop hammer mine cable surf monorail pedal firetruck bumper kart jeep '+
    'caterpillar frog bee elephant panda ladybird').split(' ').concat(booths);
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  const subset=(a,allowed)=>Array.isArray(a)&&a.length<=allowed.length&&new Set(a).size===a.length&&a.every(x=>allowed.includes(x));
  function valid(data){
    const stationery=node?require('./stationery.js'):root.Stationery;
    return object(data)&&Object.keys(data).length===4&&subset(data.items,supplies)&&subset(data.rides,facilities)
      &&object(data.subjects)&&Object.entries(data.subjects).every(([id,page])=>(id==='sketch'||Object.hasOwn(stationery.subjects,id))&&stationery.valid(page))
      &&object(data.scores)&&Object.entries(data.scores).every(([id,n])=>booths.includes(id)&&Number.isSafeInteger(n)&&n>=0);
  }
  function get(life,items=[]){
    return life.notebook??={items:supplies.filter(x=>items.includes(x)),subjects:{},rides:[],scores:{}};
  }
  function record(data,id,score){
    if(!facilities.includes(id))return;
    if(!data.rides.includes(id))data.rides.push(id);
    if(booths.includes(id)&&Number.isSafeInteger(score)&&score>=0)data.scores[id]=Math.max(data.scores[id]||0,score);
  }
  function panel(room){
    if(!subjects[room])return '';
    const seats=subjects[room].map(id=>'<button data-lesson="'+id+'">'+
      (id==='library'?'坐下读绘本':'上'+root.Stationery.subjects[id].name+'课')+'</button>').join('');
    return '<div class="class-door">'+seats+'<button data-tool="rooms">换教室</button></div>';
  }
  const api={get,valid,record,subjects,panel,facilities,booths};
  if(node)module.exports=api;else root.XiaomanNotes=api;
})(globalThis);
