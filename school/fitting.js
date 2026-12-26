// Use the ride's own rig with an independent skeleton and clock. The studio
// can rotate this group freely without affecting the rider in the street.
window.makeFitting=async function(T,env){
 'use strict';
 const group=new T.Group();
 const rider=await window.makeCycle({...env,scene:group});
 group.position.y=-.68;
 group.scale.setScalar(.72);
 const state={...Ride.start(),x:0,z:0,theta:-.86,foot:0,cadence:1};
 function pose(t){
  state.clock=t;
  const distance=t*2.12;
  state.spin=distance/.34;
  state.crank=1.08+distance*1.68;
  state.lean=.012*Math.sin(state.crank);
  state.steer=.023*Math.sin(state.crank-.65);
  rider.pose(state,0);
 }
 pose(0);
 return {group,spine:rider.spine,pose};
};
