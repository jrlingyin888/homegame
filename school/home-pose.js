// The school rig's clips are in metres, facing +Z. Furniture contact points
// are in world space, including the height of the storey and the cushion.
(function(root){
  'use strict';
  function makeHomePose(T,model,expression){
    const {smoothstep,clamp}=T.MathUtils;
    function align(figure,origin,spot,weight){
      const bed=spot.bed,{x,y,z,yaw}=bed||spot.seat;
      const scale=figure.scale.x,s=Math.sin(yaw),c=Math.cos(yaw);
      // SitIdle places the hips .31 behind the ankles. LieIdle rolls the child
      // .427 to her right and rests her head .70 behind the clip origin.
      const side=bed ? .427*scale : 0,forward=bed ? .70*scale-.92 : .31*scale;
      const lift=y-origin.y-(bed ? .885 : .35)*scale;
      const slide=bed?smoothstep(weight,.28,.86):smoothstep(weight,0,.78);
      figure.position.set((x-origin.x+side*c+forward*s)*slide,
        lift*smoothstep(weight,0,.65),(z-origin.z-side*s+forward*c)*slide);
      const turn=yaw-figure.rotation.y;
      figure.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*smoothstep(weight,0,.4);
      figure.rotation.x=0;
    }
    const vec=(...p)=>new T.Vector3(...p),q=()=>new T.Quaternion();
    const bones={};
    model.scene.traverse(b=>{if(b.isBone)bones[b.userData.name||b.name]=b;});
    const {spine,head}=bones;
    const arms=[-1,1].map(side=>{
      const suffix=side>0?'.L':'.R';
      const [upper,lower,hand]=['upper_arm','forearm','hand'].map(id=>bones[id+suffix]);
      const bind=q();
      const [aimUpper,aimLower,aimHand]=[upper,lower,hand].map(bone=>{
        const rest=bind.multiply(bone.quaternion).clone(),axis=vec(0,1,0).applyQuaternion(rest),turn=q();
        return dir=>turn.setFromUnitVectors(axis,dir.normalize()).multiply(rest);
      });
      return {side,upper,lower,hand,arm:lower.position.length(),fore:hand.position.length()+.058,
        aimUpper,aimLower,aimHand};
    });
    // Solve both arms in spine coordinates, so the palms follow the tummy
    // through a step, a turn, a sit or the side-to-side rocking motion.
    const line=vec(),elbow=vec();
    function cradle({side,upper,lower,hand,arm,fore,aimUpper,aimLower,aimHand},doll){
      line.set(side*.31,.35,.253).applyMatrix4(doll.matrix).sub(upper.position);
      const distance=clamp(line.length(),.09,arm+fore-.001);
      line.normalize();
      const along=(distance*distance+arm*arm-fore*fore)/(2*distance);
      elbow.set(side*.8,-1,-.45).projectOnPlane(line).normalize()
        .multiplyScalar(Math.sqrt(Math.max(0,arm*arm-along*along))).addScaledVector(line,along);
      const palm=line.multiplyScalar(distance).sub(elbow);
      const first=aimUpper(elbow),next=aimLower(palm);
      upper.quaternion.copy(first);
      lower.quaternion.copy(first.invert()).multiply(next);
      hand.quaternion.copy(next.invert()).multiply(aimHand(palm));
    }
    // The mixer may skip writing a constant channel. Restore exactly the
    // underlying pose before the next sample, even when motion is reduced.
    const channels=[head,...arms.flatMap(a=>[a.upper,a.lower,a.hand])].map(b=>[b,q()]);
    let toy=null;
    function release(detach=false){
      if(!toy)return;
      for(const [bone,saved] of channels)bone.quaternion.copy(saved);
      expression.grip(0,0);
      if(detach){toy.removeFromParent();toy=null;}
    }
    function hug(mesh,time,still){
      if(mesh!==toy){
        toy?.removeFromParent();
        toy=mesh;
        if(!toy)return;
        spine.add(toy);
        toy.scale.setScalar(.397);
      }
      if(!toy)return;
      for(const [bone,saved] of channels)saved.copy(bone.quaternion);
      const t=still?0:time;
      const sway=Math.sin(2.7*t),bounce=Math.sin(5.4*t);
      toy.position.set(.04*sway,-.105+.033*bounce,.265+.01*bounce);
      toy.rotation.set(.058+.035*bounce,.16*sway,-.12*sway);
      toy.updateMatrix();
      for(const arm of arms)cradle(arm,toy);
      head.rotation.set(.14+.037*bounce,.1*sway,-.065*sway);
      expression.grip(.48,.48);
      expression(t,.86);
    }
    return {align,hug,release};
  }
  root.makeHomePose=makeHomePose;
})(globalThis);
