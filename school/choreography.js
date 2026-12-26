// Drive the actual shoulder, elbow and wrist bones toward the moving utensils.
window.KitchenMoves=(()=>{
  'use strict';
  const labels={
    fillKettle:'给小鸭壶接水',boil:'和大人一起烧水、晾温',fillFlask:'把温水装进随身壶',
    pour:'给小花杯倒水',drink:'小口喝水',packMeal:'把饭菜装进饭盒',eatBox:'打开饭盒吃午餐',
    eat:'开饭啦',washFood:'洗一洗',stir:'慢慢搅一搅',serveFood:'盛好，端上桌'
  };
  function action(type,value,state){
    const l=state.life;
    let id=type,food=value;
    if(type==='prep'){
      food=state.cooking.kind;
      id=['washFood','stir','serveFood'][state.cooking.step];
    }
    if(id==='eat'&&['milk','lemonade'].includes(food))id='drink';
    if(!Object.hasOwn(labels,id))return null;
    const recipe=window.YardRules.recipes[food];
    const title=id==='drink'&&food?(food==='milk'?'喝牛奶':'喝柠檬水'):type==='prep'?recipe.name+' · '+(
      id==='stir'&&food==='plainRice'?'和大人一起煮饭':id==='washFood'&&food==='plainRice'?'淘洗大米':
      id==='washFood'&&food==='omelette'?'搅匀蛋液':
      id==='washFood'&&['saltChicken','colaWing','panFish'].includes(food)?'拌好调味料':
      id==='stir'&&food==='tomatoEgg'?'搅匀蛋液':id==='stir'&&food==='lemonade'?'挤出柠檬汁':
      id==='serveFood'&&food==='lemonade'?'搅匀柠檬水':labels[id]):id==='eat'?('吃'+(recipe?.name||window.YardRules.names[food]||'午餐')):labels[id];
    return {id,title,food,portions:l.lunchBox.slice(),cups:l.flask,stove:type==='prep'||['fillKettle','boil','fillFlask'].includes(type)};
  }
  function create({T,model,tools,expression}){
    const {sin,sqrt}=Math,up=new T.Vector3(0,1,0);
    const vec=(...v)=>new T.Vector3(...v),q=()=>new T.Quaternion();
    const tilt=(x,y=0,z=0)=>q().setFromEuler(new T.Euler(x,y,z,'YXZ'));
    const bones={},bind={};
    model.scene.traverse(b=>{
      if(!b.isBone)return;
      const id=b.userData.name||b.name;
      bones[id]=b;
      bind[id]=b.getWorldQuaternion(q());
    });
    const arms=[-1,1].map(side=>{
      const suffix=side===1?'.L':'.R';
      const [upper,lower,hand]=['upper_arm','forearm','hand'].map(key=>key+suffix);
      return {side,upper,lower,hand,arm:bones[lower].position.length(),fore:bones[hand].position.length()+.058};
    });
    // Solve shoulder, elbow and wrist together. An outward elbow pole keeps
    // the forearm on the same side of the body throughout a pouring arc.
    function reach({side,upper,lower,hand,arm,fore},spine,shoulder,target){
      const line=target.clone().sub(shoulder);
      const distance=T.MathUtils.clamp(line.length(),.084,arm+fore-.003);
      line.normalize();
      const dot=(distance*distance+arm*arm-fore*fore)/(2*distance);
      const elbow=vec(side*.78,-1,-.56).projectOnPlane(line).normalize()
        .multiplyScalar(sqrt(Math.max(0,arm*arm-dot*dot))).addScaledVector(line,dot);
      function direct(id,dir){
        return q().setFromUnitVectors(up.clone().applyQuaternion(bind[id]),dir.normalize()).multiply(bind[id]);
      }
      const first=direct(upper,elbow.clone());
      const next=line.multiplyScalar(distance).sub(elbow);
      const second=direct(lower,next.clone());
      bones[upper].quaternion.copy(spine).invert().multiply(first);
      bones[lower].quaternion.copy(first).invert().multiply(second);
      bones[hand].quaternion.copy(second).invert().multiply(direct(hand,next));
    }
    const worktop=window.makeWorktop(T,tools);
    function pose(session,clock,dt){
      const t=session.task;
      const holding=!!t?.held;
      const sip=t?.kind==='sip'||t?.kind==='bite';
      const close=sip?(t.approach||0):0;
      const reachBag=t?.id==='setLunch'||t?.id==='setWater';
      const stirring=t?.kind==='mix';
      const x=t?.pos[0]||0;
      const lean=(holding?.17:.087)+.012*sin(clock*2.6)-close*.14;
      const turn=reachBag?Math.min(0,x)*.56:holding?x*.34:0;
      const spine=tilt(lean,turn,-turn*.21);
      bones.spine.quaternion.copy(spine);
      const head=tilt(.18-.41*close+.014*sin(clock*3),turn*.29,-.035+turn*.18);
      bones.neck.quaternion.identity();bones.head.quaternion.copy(head);
      const origin=vec(0,.91,0);
      const mouth=vec(0,.097,.207).applyQuaternion(head).add(vec(0,.46,0)).applyQuaternion(spine).add(origin);
      const hands=worktop(session,clock,dt,mouth);
      for(const [i,arm] of arms.entries()){
        const shoulder=bones[arm.upper].position.clone().applyQuaternion(spine).add(origin);
        const goal=hands[i]||vec(arm.side*.29,session.desk?1.077:.8,session.desk?.314:.07);
        reach(arm,spine,shoulder,goal);
      }
      const grip=i=>hands[i]?(holding||stirring?.91:.61):.12;
      expression?.grip(grip(1),grip(0));
      expression?.(clock,session.success?.89:.36,close*.82);
    }
    function reset(){
      for(const id of ['spine','neck','head',...arms.flatMap(a=>[a.upper,a.lower,a.hand])]){
        const b=bones[id];
        b.quaternion.copy(bind[id]);
        if(b.parent.isBone)b.quaternion.premultiply(bind[b.parent.userData.name||b.parent.name].clone().invert());
      }
      expression?.grip(0,0);
    }
    return {pose,reset};
  }
  return {create,action};
})();
