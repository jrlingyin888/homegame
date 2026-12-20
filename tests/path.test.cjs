const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const THREE=require('../vendor/three.min.js');
const sceneSource=fs.readFileSync(require.resolve('../scene.js'),'utf8');

// Use the shipped Three camera, geometry batches and raycaster. Only the GPU
// renderer and the browser clock are replaced so whole walks can run in Node.
function yard({width=1080,height=650,reduced=true,town=false}={}) {
  let tick,now=0,camera,scene,frames=0,api;
  const starts=[], arrivals=[], near=[], events={};
  const canvas={dataset:{},style:{cursor:''},getBoundingClientRect:()=>({left:17,top:31,width,height}),
    addEventListener:(name,fn)=>events[name]=fn,removeEventListener:name=>delete events[name]};
  class Renderer {
    constructor() { this.shadowMap={}; }
    setPixelRatio() {} setSize() {} dispose() {}
    render(s,c) { scene=s; camera=c; }
  }
  const window={THREE:{...THREE,WebGLRenderer:Renderer},matchMedia:()=>({matches:reduced}),
    addEventListener(){},removeEventListener(){}};
  const document={hidden:false,addEventListener:(name,fn)=>events[name]=fn,
    removeEventListener:name=>delete events[name]};
  if(town){
    for(const script of ['campus.js','town.js','pasture.js']){
      const file=__dirname+'/../'+script;
      vm.runInNewContext(fs.readFileSync(file,'utf8'),{window,document});
    }
  }
  vm.runInNewContext(sceneSource,{window,document,requestAnimationFrame:fn=>(tick=fn,1),
    cancelAnimationFrame:()=>{tick=null;}});
  api=window.makeYard(canvas,id=>arrivals.push(id),{onStart:id=>starts.push(id),onNear:id=>near.push(id),
    onFrame:()=>{assert.ok(api,'frame hook must wait for the returned instance');frames++;}});
  function frame(ms=40) { now+=ms; tick(now); }
  function untilIdle(check) {
    for (let i=0;i<600 && canvas.dataset.motion==='walking';i++) {
      frame();
      if (check) check(canvas.dataset.position.split(',').map(Number));
    }
    assert.notEqual(canvas.dataset.motion,'walking','route must finish');
  }
  function pointer(name,{x,y}) { events[name]({clientX:17+x*width,clientY:31+y*height,button:0,pointerType:'mouse'}); }
  function projectWorld(x,y,z) {
    const v=new THREE.Vector3(x,y,z).project(camera);
    return {x:(v.x+1)/2,y:(1-v.y)/2};
  }
  frame();
  return {api,canvas,document,starts,arrivals,near,events,frame,untilIdle,pointer,projectWorld,
    get frames(){return frames;}, get scene(){return scene;}};
}

const ids=['chair','sofa','bedroom','ginger','tux','market','kitchen','fridge','pantry','table','coop','home','can','bed0','bed1'];

test('one square tap makes one hop and stays landed; repeated taps do not restart the approach',()=>{
  for (const reduced of [false,true]) {
    const y=yard({reduced}), {canvas,api}=y;
    try {
      for (const [x,z] of [[-8.65,6.04],[-8.99,6.72],[-8.31,6.72],[-8.65,8.76]]) {
        const tile=y.projectWorld(x,.16,z);
        const requests=y.starts.length;
        y.pointer('click',tile);y.pointer('click',tile);
        assert.equal(y.starts.length,requests+1);
        y.untilIdle();
        assert.equal(canvas.dataset.pose,'hopscotch');
        y.pointer('click',tile);assert.equal(y.starts.length,requests+1);
        for(let i=0;i<18;i++)y.frame();
        assert.deepEqual(canvas.dataset.position.split(',').map(Number),[x,z]);
        assert.equal(canvas.dataset.pose,undefined);
        for(let i=0;i<45;i++)y.frame();
        assert.deepEqual(canvas.dataset.position.split(',').map(Number),[x,z]);
      }
      const ball=api.project('ball');
      y.pointer('click',ball);y.untilIdle();
      assert.equal(canvas.dataset.pose,'ball');
      for(let i=0;i<8;i++)y.frame();
      assert.notDeepEqual(api.project('ball'),ball);
      y.pointer('click',y.projectWorld(-3.2,.088,7.4));
      assert.equal(canvas.dataset.target,'ground');
      y.untilIdle();
      for(let i=0;i<50;i++)y.frame();
      assert.ok(Math.abs(api.project('ball').x-ball.x)<.001);
    }finally{api.dispose();}
  }
});

test('dragging or pinching changes the view without walking, and the overview can be restored',()=>{
  const y=yard();
  const original=y.api.project('table');
  const pointer=(name,id,x,yPos,type='mouse')=>y.events[name]({pointerId:id,pointerType:type,button:0,clientX:x,clientY:yPos});
  pointer('pointerdown',1,350,190);
  pointer('pointermove',1,395,190);
  const firstAngle=y.api.project('table');
  pointer('pointermove',1,410,214);
  assert.notDeepEqual(y.api.project('table'),firstAngle);
  assert.notDeepEqual(firstAngle,original);
  pointer('pointerup',1,410,214);
  y.pointer('click',y.api.project('table'));
  assert.deepEqual(y.starts,[]);
  y.api.resetView();assert.deepEqual(y.api.project('table'),original);
  pointer('pointerdown',3,350,190,'touch');
  pointer('pointerdown',4,500,190,'touch');
  pointer('pointermove',4,620,190,'touch');
  assert.notDeepEqual(y.api.project('table'),original);
  pointer('pointerup',4,620,190,'touch');pointer('pointerup',3,350,190,'touch');
  y.api.resetView();
  const p=y.api.project('table');
  y.pointer('pointerdown',p);y.pointer('pointerup',p);y.pointer('click',p);
  assert.deepEqual(y.starts,['table']);
  y.api.dispose();
});

test('distinct reachable objects, physical poses, gestures, redirects and camera hooks',()=>{
  const y=yard(),{api,canvas,starts,arrivals,near}=y;
  assert.equal(y.frames,1);
  assert.equal(api.project('unknown'),null);
  assert.ok(api.project('girl'));
  for (const id of ids) {
    assert.equal(api.approach(id),true,id);
    assert.equal(starts.at(-1),id);
    assert.equal(canvas.dataset.motion,'walking');
    y.untilIdle();
    assert.equal(arrivals.at(-1),id);
    assert.equal(canvas.dataset.motion,({chair:'sitting',sofa:'lying',bedroom:'lying',ginger:'petting',tux:'petting'})[id] || 'idle');
    const [x,z]=canvas.dataset.position.split(',').map(Number);
    if(id==='chair') assert.ok(Math.hypot(x+6.50,z-.895)<.01,'body rests on chair');
    if(id==='sofa') assert.ok(Math.hypot(x+4.69,z+2.13)<.01,'body rests on sofa');
    if(id==='bedroom') assert.ok(Math.hypot(x+10.36,z+.42)<.01,'body rests on bed');
  }
  assert.equal(y.frames,1,'static camera does not repeatedly notify DOM');
  assert.deepEqual(near,[]);
  for(const action of ['sow','water','harvest','buy','collect','prep']) {
    assert.equal(api.pose(action),true);
    y.frame();
    assert.equal(canvas.dataset.pose,action);
  }
  const count=arrivals.length;
  api.approach('garden');y.frame();api.approach('cats');
  assert.equal(canvas.dataset.pose,undefined);
  y.untilIdle();
  assert.deepEqual(arrivals.slice(count),['ginger']);
  api.approach('ginger');y.untilIdle();
  assert.equal(canvas.dataset.motion,'idle');
  assert.equal(starts.at(-1),null);
  assert.equal(near.at(-1),'ginger');
  api.turn(1);y.frame();assert.equal(y.frames,2);
  api.dispose();assert.deepEqual(Object.keys(y.events),[]);
  assert.equal(api.project('girl'),null);
});

test('ground clicks route around planters and can redirect a walk',()=>{
  const y=yard(),{api,canvas,starts,arrivals,near}=y;
  const ground=(x,z,h=.088)=>y.pointer('click',y.projectWorld(x,h,z));
  ground(6.18,3.87);
  assert.deepEqual(starts,[null]);
  y.untilIdle(([x,z])=>{
    if(x>1.00 && x<3.76 || x>4.24 && x<7.0) assert.ok(z<1.03 || z>3.27,'avoid raised boxes');
  });
  assert.deepEqual(canvas.dataset.position.split(',').map(Number),[6.18,3.87]);
  assert.deepEqual(arrivals,[]);assert.deepEqual(near,['bed1']);
  const pos=canvas.dataset.position;
  y.pointer('click',{x:.99,y:.01});y.frame();
  assert.equal(canvas.dataset.position,pos);assert.equal(starts.length,1);
  ground(5.55,.16);y.untilIdle();assert.equal(near.at(-1),'bed1');
  api.approach('market');y.frame();
  ground(.44,3.48);y.untilIdle();
  assert.deepEqual(arrivals,[]);
  assert.deepEqual(canvas.dataset.position.split(',').map(Number),[.44,3.48]);
  ground(-3.5,4.10);y.untilIdle();assert.equal(near.at(-1),null);
  api.approach('pantry');y.untilIdle();
  ground(-4.83,4.10);
  y.untilIdle(([x,z])=>{
    assert.ok(Math.abs(x+4.83)>.765 || Math.abs(z-1.93)>.52,'go around the pantry hamper at the front');
  });
  assert.equal(canvas.dataset.position,'-4.830,4.100');
  api.dispose();
});

test('ground clicks cross each open house edge directly and step between floor heights both ways',()=>{
  const y=yard(), {api,canvas}=y;
  // With reduced motion the hand stays at a fixed height above the feet.
  const hand=y.scene.getObjectByName('can'), worldPosition=new THREE.Vector3();
  const height=()=>hand.getWorldPosition(worldPosition).y;
  const indoorHeight=height();
  function walkTo([x,z],surface,check) {
    y.pointer('click',y.projectWorld(x,surface,z));
    assert.equal(canvas.dataset.target,'ground');
    y.untilIdle(check);
    assert.deepEqual(canvas.dataset.position.split(',').map(Number),[x,z]);
  }
  for (const [inside,outside] of [
    [[-9.35,1.48],[-9.35,4.10]],   // bedroom front
    [[-3.22,1.60],[-2.85,4.10]],   // kitchen front, diagonal
    [[-1.40,-.39],[.15,-.39]],     // east edge north of the stone
    [[-1.55,2.30],[.20,2.30]],     // east edge south of the stone
    [[-1.85,2.32],[.70,3.00]]      // diagonal through the front-east corner
  ]) {
    walkTo(inside,.34);
    for (const descending of [true,false]) {
      const from=descending?inside:outside, to=descending?outside:inside;
      let previous=from, lastHeight=height(), length=0;
      walkTo(to,descending ? .088 : .34,point=>{
        const travel=Math.hypot(point[0]-previous[0],point[1]-previous[1]);
        assert.ok(travel<.16,'continuous travel at 40 ms per frame');
        const h=height(), change=(h-lastHeight)*(descending ? -1 : 1);
        assert.ok(change>=-1e-6 && change<.11,'step progressively between surfaces');
        length+=travel; previous=point; lastHeight=h;
      });
      assert.ok(Math.abs(length-Math.hypot(to[0]-from[0],to[1]-from[1]))<.01,
        'clear ground takes the direct route from '+from+' to '+to);
      const expectedHeight=descending ? indoorHeight-.22 : indoorHeight;
      assert.ok(Math.abs(lastHeight-expectedHeight)<.001,'feet reach the surface');
    }
  }
  api.dispose();
});

test('slow visible frames advance in real time and hidden time never advances a walk',()=>{
  const y=yard();
  y.api.approach('market');
  const start=y.canvas.dataset.position;
  y.document.hidden=true;y.events.visibilitychange();y.frame(6000);
  y.document.hidden=false;y.events.visibilitychange();y.frame(6000);
  assert.equal(y.canvas.dataset.position,start);
  for(let ms=0;ms<3000 && y.canvas.dataset.motion==='walking';ms+=350) y.frame(350);
  assert.deepEqual(y.arrivals,['market'],'350 ms frames should finish this walk in under 3 seconds');
  y.api.dispose();
});

test('object anchors hit the corresponding meshes, including after crop rebakes',()=>{
  const y=yard(),{api,canvas}=y;
  api.update({day:3,age:10,animals:{hen:true,duck:true,chickAge:2},
    plots:[{kind:'tomato',growth:4},{kind:'radish',growth:2}]});
  for(let turn=0;turn<4;turn++) {
    for(const id of ids) {
      const at=api.project(id);
      y.pointer('pointermove',at);y.frame();
      assert.equal(canvas.dataset.hover,id,id+' hover at turn '+turn);
      y.pointer('click',at);assert.equal(y.starts.at(-1),id,id+' click');
    }
    api.turn(1);y.frame();
  }
  api.dispose();
});

test('the raised bedroom connects to the living room through the partition doorway',()=>{
  const y=yard(), {api,canvas}=y;
  api.approach('fridge'); y.untilIdle();
  y.pointer('click',y.projectWorld(-9.35,.34,1.48));
  assert.equal(y.starts.at(-1),null);
  let crossedDoor=false;
  y.untilIdle(([x,z])=>{
    if (Math.abs(x+7.68)<.15) {
      assert.ok(z>.97 && z<2.60,'enter the bedroom through the gap'); crossedDoor=true;
    }
  });
  assert.ok(crossedDoor);
  assert.equal(canvas.dataset.position,'-9.350,1.480','stand on the new floor');
  api.approach('bedroom'); y.untilIdle();
  assert.equal(canvas.dataset.motion,'lying');
  api.approach('bedroom'); y.untilIdle();
  assert.equal(canvas.dataset.motion,'idle');
  assert.equal(y.near.at(-1),'bedroom');
  api.approach('fridge'); y.untilIdle();
  assert.equal(y.arrivals.at(-1),'fridge');
  api.dispose();
});

const stocked={day:3,age:10,animals:{hen:true,duck:true,chickAge:2},
  plots:[{kind:'tomato',growth:4},{kind:'radish',growth:2}]};

test('equipment follows the hand, yields to gestures and reflects changes during a pose',()=>{
  const y=yard({reduced:false}), {api,scene}=y;
  const items=['tomatoSeed','radishSeed','can'];
  const prop=id=>scene.getObjectByName(id);
  const visible=()=>items.filter(id=>prop(id).visible);
  const standingCan=prop('standingCan');
  const update=held=>api.update({...stocked,held});
  assert.deepEqual(visible(),[]);
  for (const [id,action] of [['tomatoSeed','sow'],['radishSeed','buy'],['can','water']]) {
    update(id);
    assert.deepEqual(visible(),[id]);
    assert.equal(standingCan.visible,id!=='can');
    assert.equal(api.approach(id==='radishSeed'?'market':'bed1'),true);
    const handPosition=()=>prop(id).getWorldPosition(new THREE.Vector3());
    const start=handPosition();
    y.frame(250);
    assert.ok(start.distanceTo(handPosition())>.20,'carried mesh travels with the girl');
    assert.deepEqual(visible(),[id]);
    y.untilIdle();
    assert.equal(api.pose(action),true);
    assert.deepEqual(visible(),[]);
    assert.ok(prop(action).visible);
    update(id); assert.deepEqual(visible(),[]);
    for (let i=0;i<7;i++) y.frame(200);
    assert.deepEqual(visible(),[id]); assert.equal(prop(action).visible,false);
  }
  api.pose('water'); update('tomatoSeed');
  assert.deepEqual(visible(),[]); assert.equal(standingCan.visible,false);
  api.approach('pantry');
  assert.deepEqual(visible(),['tomatoSeed']); assert.ok(standingCan.visible);
  update(null); assert.deepEqual(visible(),[]);
  api.dispose();
});

test('the empty can stand stays selectable and the expanded footprint fits a portrait viewport',()=>{
  const y=yard({width:390,height:690});
  y.api.update({...stocked,held:'can'});
  for(let turn=0;turn<4;turn++) {
    for (const [x,h,z] of [[-12,.08,-4],[-12,.08,4],[7.8,.08,-4],[7.8,.08,4],[-11.9,2.3,-3.68]]) {
      const at=y.projectWorld(x,h,z);
      assert.ok(at.x>0 && at.x<1 && at.y>0 && at.y<1,'expanded base stays in frame');
    }
    for (const id of ids) {
      const at=y.api.project(id);
      y.pointer('pointermove',at); y.frame();
      assert.equal(y.canvas.dataset.hover,id,id+' portrait hover at turn '+turn);
    }
    y.pointer('click',y.api.project('can'));
    assert.equal(y.starts.at(-1),'can'); y.untilIdle();
    y.api.turn(1); y.frame();
  }
  y.api.dispose();
});


test('the whole town connects the staircase, gardens, 14 plots, pasture and all shop fronts',()=>{
  const y=yard({town:true,reduced:false});
  try{
    y.api.update(require('../rules.js').firstMorning(0));
    const visit=id=>{
      const was=y.arrivals.length;
      assert.equal(y.api.approach(id),true,'no walkable route to '+id);
      y.untilIdle();
      assert.equal(y.arrivals.length,was+1,'arrival count for '+id);
      assert.equal(y.arrivals.at(-1),id);
    };
    visit('stairs');assert.equal(y.api.floor,2);
    visit('piano');visit('attic');assert.equal(y.api.floor,3);
    visit('telescope');visit('downstairs');assert.equal(y.api.floor,1);
    for(const id of ['orchard','well','laundry','pasture',...Array.from({length:14},(_,i)=>'bed'+i),
      'market','poultry','produce','bakery','dairy','grain','fruit','fish','fair','neighbor','child','puppy','postman',
      'school','neighborHome','chalk','bench','home'])visit(id);
  }finally{y.api.dispose();}
});

test('neighbours appear in the room for a visit and return to the street afterwards',()=>{
  const y=yard({town:true,reduced:true});
  const state=require('../rules.js').firstMorning(0);
  function enter(place,guest){
    assert.ok(y.api.goDistrict(place));
    assert.ok(y.api.approach(place));
    y.untilIdle();y.frame();
    const person=y.api.project(guest),girl=y.api.project('girl');
    assert.ok(person&&Math.hypot(person.x-girl.x,person.y-girl.y)<.16,guest+' is in the room');
    y.api.goDistrict('neighbor');y.frame();
    assert.ok(y.api.project(guest),guest+' returned to the street');
  }
  try{
    y.api.update(state);
    enter('neighborHome','neighbor');
    enter('duoduoHome','child');
    state.life.outings.host=0;y.api.update(state);
    enter('home','neighbor');
    state.life.outings.host=1;y.api.update(state);
    enter('home','child');
  }finally{y.api.dispose();}
});

test('the restored green cottage, red cottage, book and chalk flower can be tapped from the street',()=>{
  const y=yard({town:true});
  try{
    for(const id of ['duoduoHome','neighborHome','bench','chalk']){
      y.api.goDistrict('neighbor');y.frame();
      const point=y.api.project(id);
      assert.ok(point,id+' should be visible from the street');
      y.pointer('click',point);
      assert.equal(y.starts.at(-1),id);
    }
  }finally{y.api.dispose();}
});

test('walk east from the original green cottage, cross only on the bridge and visit both school floors',()=>{
  const y=yard({town:true,reduced:false});
  const {api,canvas}=y;
  const position=()=>canvas.dataset.position.split(',').map(Number);
  const visit=id=>{
    assert.ok(api.approach(id),id+' is reachable');
    y.untilIdle(()=>{
      const [x,z]=position();
      if(x>25.6&&x<29.4)assert.ok(Math.abs(z-9.35)<1.25,'stay on the bridge');
    });
    assert.equal(y.arrivals.at(-1),id);
  };
  try{
    assert.ok(api.goDistrict('duoduoHome'));
    assert.deepEqual(position(),[22.04,6.4]);
    visit('bridge');
    const front=y.scene.getObjectByName('schoolFront');
    assert.equal(front?.visible,true,'school has a street-facing facade');
    visit('school');y.frame();
    assert.equal(front.visible,false,'entering opens the school');
    assert.ok(position()[0]>32);
    for(const id of ['locker','nurse','musicRoom','artRoom','natureRoom','school','camphor','library','canteen',
      'greenhouse','track','cinema','kitePark','postOffice','repair','swapMeet','duoduoHome']){
      visit(id);
      assert.equal(api.floorHeight>3,['musicRoom','artRoom','natureRoom'].includes(id),id);
    }
    const state=require('../rules.js').firstMorning(0);
    api.update(state);y.frame();
    const prop=name=>y.scene.getObjectByName(name);
    for(const name of ['blueBall','riverFilm','forestFilm','yellowUmbrella']){
      assert.equal(prop(name)?.visible,false,name+' starts hidden');
    }
    Object.assign(state.journal,{ball:2,film:2,umbrella:2});
    state.journal.daily.movie=3;
    api.update(state);visit('bridge');y.frame();
    assert.ok(prop('blueBall').visible&&prop('forestFilm').visible&&prop('yellowUmbrella').visible);
    assert.equal(prop('riverFilm').visible,false);
    assert.equal(typeof api.showCampus,'function');
    api.showCampus();y.frame();
    assert.equal(canvas.dataset.motion,'idle');
    for(const id of ['bridge','school','track','camphor','library','greenhouse','canteen','cinema']){
      const point=api.project(id);assert.ok(point,id+' in the school panorama');
      y.pointer('click',point);
      assert.equal(y.starts.at(-1),id,'can click '+id);
      api.showCampus();y.frame();
    }
    api.resetView();y.frame();
    for(const id of ['school','bridge','duoduoHome','track','library','home'])assert.ok(api.project(id),id);
  }finally{api.dispose();}
});

test('district shortcuts cancel walking without starting an interaction or moving the camera with footsteps',()=>{
  const y=yard({town:true,reduced:false});
  try{
    y.api.approach('bakery');y.frame();
    const state=require('../rules.js').firstMorning(0);
    for(const id of ['table','orchard','bed8','pasture','fair','neighbor']){
      assert.ok(y.api.goDistrict(id));
      y.frame();const initial=y.canvas.dataset.position;
      for(let i=0;i<15;i++)y.frame();
      assert.equal(y.canvas.dataset.position,initial);
      assert.equal(y.canvas.dataset.motion,'idle');
      assert.deepEqual(y.arrivals,[]);
      assert.ok(y.api.project('girl'));
    }
    state.life.friend=true;y.api.update(state);y.api.goDistrict('ball');y.frame();
    const girl=y.api.project('girl'),friend=y.api.project('child');
    assert.ok(friend&&Math.abs(friend.x-girl.x)<.16,'friend came to play');
  }finally{y.api.dispose();}
});
