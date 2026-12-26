const test=require('node:test'),assert=require('node:assert/strict');
const r=require('fs').existsSync(__dirname+'/../school/ride.js')?require('../school/ride.js'):{};
function start(){
  assert.equal(typeof r.start,'function','the preview needs an isolated ride simulation');
  return r.start();
}
const run=(s,t,x=0,z=0,brake=false,ok=()=>true)=>{
  for(let n=0;n<Math.round(t*60);n++)r.step(s,{x,z,brake},1/60,ok);
};
test('no autopilot, actual travel spins the wheels, freewheel and brake to stop',()=>{
 const s=start(),a=s.x;run(s,2);assert.equal(s.x,a);
 run(s,.9,1);assert.ok(s.v>2&&s.x>a+1);
 assert.ok(Math.abs(s.distance-s.spin*.34)<1e-5);
 const x=s.x;run(s,.1);assert.ok(s.x>x&&s.v>0);
 run(s,.6,0,0,true);assert.equal(s.v,0);assert.ok(s.x<x+1.1);
 const b=s.x;run(s,1);assert.equal(s.x,b);
});
test('turn, bank and point towards any direction even after a stop',()=>{
 const s=start();run(s,.4,1);run(s,.18,0,-1);
 assert.ok(s.lean!==0&&s.steer!==0);
 run(s,.75,0,-1);assert.ok(s.z<8);
 run(s,.5,0,0,true);
 const a=s.x;run(s,1,-1);assert.ok(s.x<a-1);
});
test('swept tires do not pass fences or water and can turn back away',()=>{
 const s=start(),ok=(x,z)=>x<18;
 run(s,3,1,0,false,ok);
 assert.ok(s.x<17.6&&s.x>17&&s.v===0);
 run(s,1,-1,0,false,ok);assert.ok(s.x<16.2);
});
test('passing by never delivers, only parking nearby posts a letter, no repeats',()=>{
 const s=start();run(s,2.33,1);
 assert.equal(s.done,0);
 const {x,z,bit}=r.stops[0];Object.assign(s,{x,z,v:0});run(s,.12);
 assert.equal(s.done,0);run(s,2.5);assert.equal(s.done,bit);
 run(s,5);assert.equal(s.done,bit);assert.equal(s.gift,null);
});
test('any delivery order, each envelope lands once, can keep exploring or replay',()=>{
 const s=start();
 for(const place of [...r.stops].reverse()){
  s.x=place.x;s.z=place.z;run(s,2.9);assert.ok(s.done&place.bit);
 }
 assert.equal(s.done,7);
 const x=s.x;run(s,1,1);assert.ok(s.x>x+1);assert.equal(start().done,0);
});
test('bridge is a waypoint for navigation only, no forced route',()=>{
 const s=start();s.done=3;
 assert.equal(r.guide(s).id,'bridge');s.x=32;assert.equal(r.guide(s).id,'library');
 s.done=7;assert.equal(r.guide(s),null);
});
test('the rear and front axles stay legal even during tight steering at a wall',()=>{
 const s=start(),ok=(x,z)=>z<10;
 s.x=31.5;s.z=8.9;
 run(s,1.5,1,.32,false,ok);
 for(let i=0;i<100;i++){
  r.step(s,{x:0,z:1},1/90,ok);
  for(const d of [-.51,0,.55])assert.ok(ok(s.x+d*Math.cos(s.theta),s.z+d*Math.sin(s.theta)));
 }
 run(s,1,0,-1,false,ok);
 assert.ok(s.z<8.4);
});
test('releasing the pedals at the centre of a mailbox ring does not overshoot it',()=>{
 const s=start();s.done=1;
 Object.assign(s,{x:r.stops[1].x,z:r.stops[1].z,v:4.45});
 run(s,2.7);
 assert.equal(s.done,3);
 assert.ok(Math.hypot(s.x-r.stops[1].x,s.z-r.stops[1].z)<1.1);
});
test('starting a U-turn with one foot down pivots gently, then accelerates away',()=>{
 const s=start();
 run(s,.1,-1);
 assert.ok(Math.abs(s.theta)<.49);
 assert.equal(s.v,0);
 run(s,1,-1);
 assert.ok(s.x<11&&s.v>3.5);
});
test('from either bank the bridge funnel fits both axles and allows a U-turn',()=>{
 const ok=(x,z)=>x<25.01||x>29.99||z>8.56&&z<10.13;
 for(const direction of [1,-1]){
  const s=start();s.x=27.5-direction*5;s.z=direction===1?9.98:8.69;s.theta=direction===1?0:Math.PI;
  const check=()=>{
   for(const d of [-.51,0,.55])assert.ok(ok(s.x+d*Math.cos(s.theta),s.z+d*Math.sin(s.theta)));
  };
  for(let i=0;i<180;i++){r.step(s,{x:direction,z:0},1/120,ok);check()}
  assert.ok(s.x>25.01&&s.x<29.99);
  for(let i=0;i<300;i++){r.step(s,{x:-direction,z:0},1/120,ok);check()}
  assert.ok(direction===1?s.x<24:s.x>31);
 }
});
test('a blocked corner stops the wheels, and turning out works from rest',()=>{
 const s=start(),ok=(x,z)=>x<18&&z<14;
 run(s,4,1,1,false,ok);
 const spin=s.spin;
 assert.ok(s.x>17&&s.z>13);
 run(s,1,1,1,false,ok);
 assert.equal(s.v,0);
 assert.equal(s.spin,spin);
 run(s,1.6,-1,-1,false,ok);
 assert.ok(s.x<16&&s.z<12&&s.v>4);
});
test('the full three-stop ride works at low and high frame rates',()=>{
 const ok=(x,z)=>(x<25.01||x>29.99||z>8.56&&z<10.13)&&
  !(x>=13.865&&x<=14.915&&z<=8.934);
 for(const fps of [24,60,120]){
  const s=start();
  const ride=(time,x=0,z=0,brake=false)=>{
   for(let n=0;n<Math.round(time*fps);n++)r.step(s,{x,z,brake},1/fps,ok);
  };
  ride(1.22,1);ride(.45,0,0,true);ride(1.81);
  assert.equal(s.done,1);
  ride(1.36,1);ride(2.56);
  assert.equal(s.done,3);
  ride(1.62,1);
  assert.ok(s.x>26&&s.x<29.5);
  ride(2.16,1);ride(.4,0,0,true);ride(.635,0,-1);ride(2.5);
  assert.equal(s.done,7);
 }
});
