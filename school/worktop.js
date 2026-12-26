// Draw the current physical arrangement and give the arm solver two grip points.
// Only the gesture controller can change inventory. No recipe plays on a timeline.
window.makeWorktop=function(T,o){
  'use strict';
  const H=window.KitchenHands,{sin,cos,PI}=Math;
  const v=(...args)=>new T.Vector3(...args);
  function put(item,p,z=0,x=0,y=0){
    item.visible=true;item.position.fromArray(p);item.rotation.set(x,y,z,'YXZ');
    return item;
  }
  const rel=(item,...point)=>v(...point).multiply(item.scale).applyQuaternion(item.quaternion).add(item.position);
  function dish(key,i,p,size=1){
    const mesh=(o.dishes[key]||o.dishes.plainRice)[i];
    put(mesh,p);mesh.scale.setScalar(size);return mesh;
  }
  function flask(p,cups,closed=false,angle=0){
    put(o.flask,p,angle);
    o.flask.getObjectByName('flaskCap').visible=closed;
    const meter=o.flask.getObjectByName('flaskWater');
    meter.visible=cups>.001;meter.scale.y=Math.max(.001,cups/4);
  }
  function cup(p,level){
    put(o.cup,p);
    o.cup.getObjectByName('cupWater').visible=false;
    if(level>0)put(o.pourLevel,[p[0],p[1]+.039+level*.113,p[2]]);
  }
  function kettle(p,angle,open,level,ready){
    put(o.kettle,p,angle);
    o.kettle.getObjectByName('kettleLid').visible=!open;
    const gauge=o.kettle.getObjectByName('kettleWater');
    gauge.visible=level>0;gauge.scale.y=Math.max(.001,level);
    o.kettle.getObjectByName('kettleReady').visible=ready;
    if(open&&level)put(o.waterLevel,[p[0],p[1]+.24,p[2]]);
  }
  function bento(p,meals,closed=false){
    put(o.boxMeal,p);
    if(closed)put(o.boxLid,p);
    else meals.forEach((key,i)=>dish(key,i,[p[0]+(i?.106:-.106),p[1]+.126,p[2]],.635));
  }
  function workSurface(y){
    put(o.table,[0,y-.035,0]);put(o.runner,[0,y-.013,0]);
  }
  function burner(x,z,y){
    put(o.burner,[x,y,z]);put(o.fire,[x,y+.036,z]);
  }
  // Each morsel is pushed by the moving blade. A quick stroke imparts an
  // upward impulse. Gravity settles it back into the curved pan.
  function fry(t,blade,center,dt){
    if(!t.pieces)t.pieces=o.chunks.map((_,i)=>{
      const a=i*2.4,r=.135*Math.sqrt(i/16);
      return {x:r*cos(a),z:r*sin(a),y:0,dy:0,spin:0};
    });
    const [dx,dy]=t.sweep||[0,0];t.sweep=null;
    const speed=Math.hypot(dx,dy);
    t.pieces.forEach((p,i)=>{
      const u=p.x+center.x-blade.x,w=p.z+center.z-blade.z;
      if(speed&&Math.hypot(u,w)<.104){
        p.x+=dx*.85;p.z-=dy*.85;
        if(p.y<.012)p.dy=Math.min(1.12,.44+speed*11);
      }
      const r=Math.hypot(p.x,p.z);
      if(r>.136){p.x*=.136/r;p.z*=.136/r}
      p.dy-=dt*5.5;p.y=Math.max(0,p.y+dt*p.dy);
      if(p.y>0)p.spin+=dt*8;
      put(o.chunks[i],[center.x+p.x,center.y+.017+p.y,center.z+p.z],p.spin,0,i*2.4);
    });
  }
  return function draw(session,clock,dt,mouth){
    o.clear();
    o.boxMeal.scale.setScalar(1);o.boxLid.scale.setScalar(1);
    const {task:t,desk,life,action,placed}=session;
    const id=t?.id,hand=t?.pos,amount=t?.amount||0;
    const portions=desk?life.lunchBox:action.portions,cups=desk?life.flask:action.cups;
    let right=null,left=null;
    if(desk){
      if(placed.lunch)bento(H.box,portions);
      if(placed.water&&id!=='pour')flask(H.bottle,cups,true);
      if((placed.water||id==='setWater')&&id!=='drink'&&id!=='pour')cup(H.cup,life.cup?1:0);
    }
    if(!t)return [null,null];
    const food=t.food;
    if(id==='setLunch'||id==='setWater'){
      const meal=id==='setLunch';
      const sway=t.travel||0;
      // Leave room to clear the bag, and keep both palms on the item
      // while handing it across from the bag side of the desk.
      const lift=Math.sin(PI*sway)*(meal?.064:.103);
      const p=[hand[0],Math.max(H.deskTop,hand[1]-(meal?.078:.143))+lift,hand[2]];
      if(meal){
        bento(p,[],true);
        const scale=.67+.33*H.clamp(sway*3);
        o.boxMeal.scale.setScalar(scale);o.boxLid.scale.setScalar(scale);
      }else flask(p,cups,true);
      if(t.held){
        const span=meal?.166:.074;
        const height=p[1]+(meal?.064:.141);
        const standBy=side=>v(side*.29,1.077,.314);
        const pass=T.MathUtils.smoothstep;
        right=standBy(-1).lerp(v(Math.max(p[0],-.39)-span,height,p[2]-.035),
          1-pass(p[0],.005,.249));
        left=standBy(1).lerp(v(p[0]+span,height,p[2]-.035),pass(p[0],-.44,-.117));
      }
    }else if(id==='fillKettle'){
      workSurface(.948);
      put(o.tap,[.2,.95,.282]);
      const p=[hand[0]+.198,.994,.36];
      kettle(p,0,true,amount,false);
      right=rel(o.kettle,-.37,.29,0);
      if(t.aligned){
        o.flow(v(.2,1.396,.37),v(p[0],1.229,.36),.013);
        left=v(p[0]+.137,1.13,.36);
      }
    }else if(id==='boil'){
      workSurface(.961);burner(-.018,.368,.973);
      o.fire.visible=t.aligned&&amount<.9;
      put(o.light,t.start);o.light.scale.setScalar(t.aligned?1.38:1.85);
      kettle([-.018,1.013,.368],.004*sin(clock*20)*amount,false,1,amount>.83);
      if(t.aligned){
        left=v(...t.start).add(v(0,.045,0));
        o.vapour(v(.168,1.268,.368),clock*.42,Math.min(1,amount*2));
      }
    }else if(t.kind==='pour'){
      const hot=id==='fillFlask',a=t.angle;
      if(!desk)workSurface(hot?.821:.88);
      const grip=v(...hand);
      if(hot){
        kettle([0,0,0],a,false,1-amount,false);
        o.kettle.position.sub(rel(o.kettle,-.37,.29,0)).add(grip);
        flask([t.rim[0],.821,t.rim[2]],amount*4);
        right=grip;left=rel(o.flask,.143,.292,0);
      }else{
        flask([0,0,0],cups-amount,false,a);
        o.flask.position.sub(rel(o.flask,desk?.077:-.077,.232,0)).add(grip);
        cup(desk?H.cup:[.105,.88,.377],amount);
        if(desk)left=grip;
        else{right=grip;left=rel(o.cup,.164,.15,0)}
      }
      if(t.flow>0)o.flow(v(...t.spout),v(...t.rim),.006+t.flow*.008);
    }else if(t.kind==='sip'){
      if(!desk)workSurface(.94);
      const sip=t.approach||0;
      put(o.cup,[hand[0],hand[1]-.084,hand[2]],0,-.79*sip);
      const lip=rel(o.cup,0,.28,-.124);
      o.cup.position.add(mouth.clone().sub(lip).multiplyScalar(sip));
      o.cup.getObjectByName('cupWater').visible=amount<.67;
      left=rel(o.cup,.184,.154,0);
      if(t.held)right=rel(o.cup,-.108,.098,0);
    }else if(t.kind==='bite'){
      if(!desk){
        workSurface(.968);
        if(id==='eatBox')bento([0,.968,.357],portions);
        else{put(o.plate,[0,.968,.357]);dish(food,0,[0,1.039,.357])}
      }
      const point=v(...hand).lerp(mouth,t.approach||0);
      put(o.spoon,point.toArray(),1.09+(t.approach||0)*.83,.08,.49);
      right=rel(o.spoon,0,.255,0);
      if(amount<.68)dish(food,3,point.clone().add(v(0,.018,0)).toArray(),.26);
    }else if(t.kind==='mix'||t.kind==='squeeze'){
      const lemon=food==='lemonade',dry=['saltChicken','colaWing'].includes(food);
      const water=id==='washFood'&&!dry;
      workSurface(.957);
      if(water)put(o.tap,[0,.961,.306]);
      if(t.pan){
        burner(0,.4,.969);put(o.pan,[0,1.008,.4]);
        o.vapour(v(0,1.176,.4),clock*.41,.66);
      }else if(lemon&&!water)cup([0,.959,.38],.62);
      else put(o.tub,[0,.98,.38]);
      const middle=v(0,t.pan?1.177:1.117,.393);
      const diff=hand[0]-t.start[0],depth=t.start[1]-hand[1];
      if(t.fruit||t.kind==='squeeze'){
        const squeeze=t.kind==='squeeze';
        const item=o.ingredients[food],force=squeeze&&t.aligned?.5+.5*sin(clock*12):0;
        put(item,[diff*.51,hand[1]-.016,hand[2]],diff*5,depth*5,amount*6);
        item.scale.set(1-force*.22,1+.09*force,1-force*.22);
        right=rel(item,-.07,0,0);left=rel(item,.07,0,0);
        if(squeeze&&t.aligned)o.flow(rel(item,0,-.066,0),middle,.008);
      }else{
        const size=lemon?.33:.87;
        const tip=middle.clone().add(v(diff*size,.017,depth*size));
        const spat=t.pan?o.spatula:o.spoon;
        put(spat,tip.toArray(),.78-diff*1.34,-.23+depth*.9,-.08);
        right=rel(spat,0,t.pan?.275:.237,0);
        left=v(t.pan?.218:.159,1.111,.377);
        if(id==='fry')fry(t,tip,middle,dt);
        else if(food==='tomatoEgg'||dry&&water===false&&!t.pan){
          put(food==='tomatoEgg'?o.eggMix:o.seasoning,middle.toArray(),0,0,t.effort*6);
        }else{
          const dishMesh=dish(water?'plainRice':food,0,middle.toArray(),lemon?.44:.93);
          dishMesh.rotation.y=t.effort*4;dishMesh.position.x+=diff*.159;
        }
      }
      if(water&&t.held)o.flow(v(0,1.401,.397),middle,.009);
    }else{
      const pack=id==='packMeal',dest=[.217,.976,.397];
      workSurface(.975);
      if(pack){put(o.plate,[-.19,.976,.397]);bento(dest,portions)}
      else{
        put(o.pan,[-.19,.976,.397]);put(o.plate,dest);
        o.vapour(v(-.19,1.15,.395),clock*.42,.46);
      }
      dish(food,2,[-.19,pack?1.042:1.148,.397],1-.27*(t.travel||0));
      const point=v(...hand);
      point.y+=.12*sin(PI*(t.travel||0));
      put(o.spoon,point.toArray(),.84+.42*(t.travel||0),-.25);
      right=rel(o.spoon,0,.253,0);left=v(.354,1.064,.356);
      if(amount>=1)dish(food,3,[t.goal[0],pack?1.105:1.038,.397],pack?.62:.96);
      else dish(food,3,point.clone().add(v(0,.021,0)).toArray(),.36);
    }
    return [right,left];
  };
};
