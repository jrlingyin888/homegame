// Every action is a pure sample of its progress. Scrubbing or replaying it
// must never spend food or water again. Dimensions are in the rig's local metres.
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
      id==='washFood'&&['saltChicken','colaWing'].includes(food)?'拌好调味料':
      id==='stir'&&food==='tomatoEgg'?'搅匀蛋液':id==='stir'&&food==='lemonade'?'挤出柠檬汁':
      id==='serveFood'&&food==='lemonade'?'搅匀柠檬水':labels[id]):labels[id];
    return {id,title,food,portions:l.lunchBox.slice(),cups:l.flask,stove:type==='prep'||['fillKettle','boil','fillFlask'].includes(type),
      duration:({stir:2.9,boil:2.75,drink:2.55,fillKettle:2.1})[id]||2.4};
  }
  function create({T,model,tools,expression}){
    const {PI,sin,cos,sqrt}=Math,up=new T.Vector3(0,1,0);
    const vec=(...v)=>new T.Vector3(...v),q=()=>new T.Quaternion();
    const {lerp,smoothstep:ease}=T.MathUtils;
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
    function pose(data,t){
      tools.clear();
      const {id,food,stove,portions}=data;
      const {kettle,cup,flask,pan,tub,burner,fire,tap,spoon,plate,boxMeal}=tools;
      const easeIn=(a,b)=>ease(t,a,b),arc=(a,b,c,d)=>easeIn(a,b)*(1-easeIn(c,d));
      const grasp=arc(.02,.23,.84,1),lift=arc(.18,.44,.7,.91),pour=arc(.30,.49,.64,.82);
      const sip=arc(.26,.53,.71,.88),wave=PI*2*t;
      const eating=id==='eatBox'||id==='eat',drinking=id==='drink',picnic=eating||drinking||id==='pour';
      const lean=grasp*(drinking?.036:picnic?.095:.154)+.018*sin(wave);
      const yaw=(drinking?-.068:stove?.09:-.13)*sin(wave)*grasp;
      const spine=tilt(lean,yaw,.023*sin(wave));
      bones.spine.quaternion.copy(spine);
      const bend=drinking?-.26*sip:(id==='fillFlask'?.082:.19)*grasp+.042*sin(wave);
      const head=tilt(bend,-.08*sin(wave),-.036*grasp);
      bones.neck.quaternion.identity();bones.head.quaternion.copy(head);
      const origin=vec(0,.91,0);
      const mouth=vec(0,.097,.207).applyQuaternion(head).add(vec(0,.46,0)).applyQuaternion(spine).add(origin);
      const R=vec(-.29,.79,.07),L=vec(.29,.79,.07);
      let right=R.clone(),left=L.clone(),holdR=grasp,holdL=grasp;
      const place=(obj,x,y,z,rz=0,rx=0,ry=0)=>{
        obj.visible=true;obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ');return obj;
      };
      const rel=(obj,...xyz)=>vec(...xyz).multiply(obj.scale).applyQuaternion(obj.quaternion).add(obj.position);
      const dish=(kind,slot,x,y,z,size=1)=>{
        const group=(tools.dishes[kind]||tools.dishes.plainRice)[slot];
        place(group,x,y,z);group.scale.setScalar(size);
      };
      const at=(prop,p)=>{prop.position.copy(p);prop.visible=true;return prop};
      const stream=(from,to)=>{if(pour>.22)tools.flow(from,to,.0105*sin(PI*(pour*.42)))};
      const y=id==='fillFlask'?.836:.94;
      if(!picnic){
        place(tools.table,0,y,0);
        place(tools.runner,0,y+.021,0);
      }
      if(id==='fillKettle'||id==='boil'){
        const filling=id==='fillKettle';
        const p=vec(-.055,filling?1.008:1.017,.351);
        if(filling){
          place(tap,p.x,y+.023,p.z-.075);
          stream(vec(p.x,1.408,p.z+.011),p.clone().add(vec(0,.19,0)));
          left=vec(.135,1.195,.339);
        }else{
          place(burner,p.x,y+.034,p.z);
          place(fire,p.x,1.011,p.z);fire.visible=t>.21&&t<.74;
          place(tools.light,.155,1.019,.307);tools.light.visible=t>.25;
          left=vec(.155,1.06+.065*(1-arc(.15,.25,.32,.44)),.306);
          tools.vapour(p.clone().add(vec(.182,.26,0)),t,arc(.24,.51,.72,.96));
        }
        at(kettle,p);kettle.rotation.z=-.012*sin(wave*7)*lift;
        right=rel(kettle,-.375,.299,0);
        if(!filling){holdL=arc(.04,.17,.30,.44);holdR=arc(.06,.18,.35,.48);}
        kettle.getObjectByName('kettleLid').visible=!filling;
        kettle.getObjectByName('kettleWater').visible=!filling||t>.37;
        kettle.getObjectByName('kettleReady').visible=!filling&&t>.68;
      }else if(id==='fillFlask'){
        place(kettle,-.247-.024*lift,y+.036+.395*lift,.379,-1.15*pour);
        kettle.getObjectByName('kettleWater').visible=t<.65;
        kettle.getObjectByName('kettleReady').visible=false;
        kettle.getObjectByName('kettleLid').visible=true;
        right=rel(kettle,-.37,.286,0);
        place(flask,.074,y+.034,.379);
        flask.getObjectByName('flaskCap').visible=false;
        const gauge=flask.getObjectByName('flaskWater');gauge.visible=t>.43;gauge.scale.y=Math.max(.001,easeIn(.43,.72));
        left=rel(flask,.145,.238,0);
        stream(rel(kettle,.34,.48,0),rel(flask,0,.506,0));
      }else if(id==='pour'){
        const start=R.clone().lerp(vec(-.225,1.32,.346),grasp);
        const end=L.clone().lerp(vec(.235,1.025,.352),grasp);
        place(cup,end.x-.098,end.y-.091,end.z);
        place(flask,start.x,start.y,start.z,-1.85*pour);
        flask.position.add(start.clone().sub(rel(flask,0,.19,0)));
        flask.getObjectByName('flaskCap').visible=false;
        const gauge=flask.getObjectByName('flaskWater');
        gauge.visible=true;gauge.scale.y=Math.max(.001,(data.cups-easeIn(.45,.7))/4);
        right=rel(flask,-.096,.2,0);left=rel(cup,.174,.155,0);
        stream(rel(flask,0,.517,0),rel(cup,0,.218,0));
        cup.getObjectByName('cupWater').visible=t>.50;
        holdR=holdL=1;
      }else if(drinking){
        const handle=vec(.17,1.012,.29).lerp(mouth,sip);
        place(cup,handle.x,handle.y,handle.z,0,-sip*(.75+.085*sin(wave*4)));
        const lip=rel(cup,0,.284,-.127);
        cup.position.add(mouth.clone().sub(lip).multiplyScalar(sip));
        cup.getObjectByName('cupWater').visible=t<.64;
        left=rel(cup,.183,.167,0);right=rel(cup,-.106,.092,0);
        right.lerp(R,1-grasp);holdL=1;
      }else if(eating){
        const base=vec(.111,1.002+.049*lift,.331);
        const boxed=id==='eatBox';
        at(boxed?boxMeal:plate,base);
        left=base.clone().add(vec(boxed?.202:.143,.082,0));
        const index=Math.max(0,portions.indexOf(food));
        const point=base.clone().add(vec(boxed?(index?1:-1)*.10:0,boxed?.13:.07,0));
        if(boxed)portions.forEach((key,i)=>dish(key,i,base.x+(i?1:-1)*.104,base.y+.124,base.z,i===index&&t>.53?.39:.62));
        else dish(food,0,point.x,point.y,point.z,.88);
        const spoonTip=point.clone().add(vec(-.047,.052,.012)).lerp(mouth,sip);
        spoonTip.x-=.08*sin(PI*sip);spoonTip.z+=.096*sin(PI*sip);
        place(spoon,...spoonTip.toArray(),1.02+sip*.86,.07,.44);
        right=rel(spoon,0,.25,0);
        if(t<.60)dish(food,2,spoonTip.x,spoonTip.y+.017,spoonTip.z,.22);
        holdR=holdL=1;
      }else{
        const washing=id==='washFood',mixing=id==='stir',box=id==='packMeal';
        const tomato=mixing&&food==='tomatoEgg',lemon=food==='lemonade';
        const heating=mixing&&!tomato&&!lemon;
        const pivot=vec(box?-.187:mixing?.018:-.073,.97,.364);
        if(heating){
          place(burner,pivot.x,y+.032,pivot.z);
          place(fire,pivot.x,1.006,pivot.z);
          pivot.y=1.015;
        }
        const dry=food==='colaWing'||food==='saltChicken';
        if(washing&&!dry){
          place(tap,pivot.x,y+.022,pivot.z-.075);
          stream(vec(pivot.x,1.405,pivot.z+.013),pivot.clone().add(vec(0,.135,0)));
        }
        const inBowl=washing||tomato;
        if(inBowl){pivot.y+=.045;at(tub,pivot)}
        else if(lemon){
          at(cup,pivot);cup.rotation.set(0,0,0);
          cup.getObjectByName('cupWater').visible=!mixing;
        }else at(box?plate:pan,pivot);
        const centre=pivot.clone();
        centre.y+=inBowl?.14:box?.054:lemon?.151:.168;
        const fruit=tools.ingredients[food];
        const angle=wave*2.5;
        if(washing&&fruit||mixing&&lemon){
          const press=mixing?.5+.5*cos(angle*2):0;
          const up=lift*(mixing?.182-.023*press:.103+.024*sin(angle));
          place(fruit,centre.x+.032*sin(angle)*grasp,centre.y+up,centre.z,.58*sin(angle),.42*cos(angle),.19*sin(wave));
          fruit.scale.set(1-.19*press,1+.06*press,1-.19*press);
          right=rel(fruit,-.07,0,0);
          left=mixing?rel(cup,.19,.147,0):rel(fruit,.07,0,0);
          if(mixing){
            stream(rel(fruit,0,-.066,0),centre);
            dish(food,0,centre.x,centre.y-.013,centre.z,.43);
          }
        }else if(washing||mixing||lemon){
          if(tomato||washing&&dry){
            place(tomato?tools.eggMix:tools.seasoning,...centre.toArray(),0,0,angle);
          }else{
            dish(washing?'plainRice':food,0,...centre.toArray(),lemon?.48:washing?.85:1);
          }
          if(heating)tools.vapour(centre,t,grasp*.85);
          const r=lemon?.031:.087;
          const tip=centre.clone().add(vec(r*sin(angle),.029+.013*sin(angle*2),r*cos(angle)));
          place(spoon,...tip.toArray(),(lemon?.42:1.03)+.22*cos(angle),-.36+.14*sin(angle),-.14);
          right=rel(spoon,0,.226,0);
          left=lemon?rel(cup,.19,.147,0):pivot.clone().add(vec(heating?.23:.161,.11,0));
          if(mixing&&food==='plainRice'){
            const cover=arc(.56,.72,.92,1);
            place(tools.lid,centre.x,centre.y+.006+.18*(1-cover),centre.z);
            tools.lid.visible=cover>.05;
            if(cover>.05){
              spoon.visible=false;
              right=rel(tools.lid,-.033,.08,0);
            }
          }
        }else{
          dish(food,0,...centre.toArray(),box?1-.36*lift:1);
          if(!box)tools.vapour(centre,t,grasp*.85);
          const dest=vec(.221,.978,.371);
          if(box){
            at(boxMeal,dest);
            portions.forEach((k,i)=>dish(k,i+1,dest.x+(i?1:-1)*.106,dest.y+.124,dest.z,.62));
          }else at(plate,dest);
          const end=dest.clone().add(vec(box?(portions.length?.10:-.10):-.025,box?.133:.057,0));
          const u=easeIn(.30,.69);
          const tip=centre.clone().lerp(end,u);tip.y+=.052+.135*sin(PI*u);
          place(spoon,...tip.toArray(),.785+u*.34,-.27);
          right=rel(spoon,0,.259,0);left=dest.clone().add(vec(.113,.085,-.028));
          if(t<.7)dish(food,3,tip.x,tip.y+.024,tip.z,.367);
          else dish(food,3,end.x,end.y,end.z,box?.62:.92);
        }
      }
      for(const [i,arm] of arms.entries()){
        const shoulder=bones[arm.upper].position.clone().applyQuaternion(spine).add(origin);
        const goal=i?L.clone().lerp(left,holdL):R.clone().lerp(right,holdR);
        reach(arm,spine,shoulder,goal);
      }
      expression?.grip(holdL*.86,holdR*.88);
      expression?.(t*4.1,.21+.68*easeIn(.74,.97),drinking||eating?.77*arc(.49,.57,.67,.76):0);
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
