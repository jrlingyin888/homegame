// Face shape keys are shared by the rider, the animation gallery and the school.
window.schoolExpression=function(model){
 const channels=new Map();
 model.traverse(o=>{
   if(!o.morphTargetDictionary)return;
   for(const [key,index] of Object.entries(o.morphTargetDictionary)){
    if(!channels.has(key))channels.set(key,[]);
    channels.get(key).push(value=>{o.morphTargetInfluences[index]=value});
   }
 });
 function put(id,value){
  for(const update of channels.get(id)||[])update(Math.min(1,Math.max(0,value)));
 }
 function animate(t,joy=0,squint=0){
  const phase=t%7.9;
  const near=Math.min(...[2.66,5.77,6.073].map(time=>Math.abs(phase-time)));
  put('Blink',Math.max(squint,1.7-near*16));
  put('Smile',.10+.06*Math.sin(t*2)+.83*joy);
 }
 animate.grip=(left,right)=>{put('GripLeft',left);put('GripRight',right)};
 return animate;
};
