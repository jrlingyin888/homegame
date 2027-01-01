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
  // Only a real playground visit schedules another encounter. Drills are always available.
  function aidDue(life,day){
    return day>=(life.notebook?.nextRecess??1);
  }
  function metFriend(notes,day){
    notes.nextRecess=day+5+day%4;
  }
  function valid(data){
    const stationery=node?require('./stationery.js'):root.Stationery;
    return object(data)&&Object.keys(data).length===(Object.hasOwn(data,'nextRecess')?5:4)
      &&(!Object.hasOwn(data,'nextRecess')||Number.isSafeInteger(data.nextRecess)&&data.nextRecess>0)
      &&subset(data.items,supplies)&&subset(data.rides,facilities)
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
    if(room==='nurse')return '<div class="class-door"><button data-lesson="firstaid">上急救课 · 帮帮小熊</button></div>';
    if(!subjects[room])return '';
    const seats=subjects[room].map(id=>'<button data-lesson="'+id+'">'+
      (id==='library'?'坐下读绘本':'上'+root.Stationery.subjects[id].name+'课')+'</button>').join('');
    return '<div class="class-door"><button data-tool="classes">📚 去上课 · 全部课程和图书馆　›</button>'+seats+'<button data-tool="rooms">换教室</button></div>';
  }
  function schedule(labels){
    const icons={chinese:'📖',math:'🧮',nature:'🌱',art:'🎨',music:'🎵',library:'📚'};
    const cards=Object.entries(subjects).flatMap(([room,ids])=>ids.map(id=>{
      const title=id==='library'?'绘本阅读':root.Stationery.subjects[id].name+'课';
      return '<button data-course="'+id+'"><span aria-hidden="true">'+icons[id]+'</span><b>'+title+'</b><small>'+labels[room]+'</small></button>';
    }));
    cards.splice(2,0,'<button data-course="firstaid"><span aria-hidden="true">🧸</span><b>急救课</b><small>保健室 · 帮帮小熊</small></button>');
    return '<p>选一门喜欢的课，走到自己的座位吧。</p><div class="course-grid">'+cards.join('')+'</div>';
  }
  const api={get,valid,record,subjects,panel,schedule,facilities,booths,aidDue,metFriend};
  if(node)module.exports=api;else root.XiaomanNotes=api;
})(globalThis);
