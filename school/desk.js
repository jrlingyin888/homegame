// Personal lunch place in the classroom. Everything is in the figure's frame,
// so an older, taller Xiaoman can use the very same hand targets and camera.
window.makeLunchDesk=function makeLunchDesk(env){
  'use strict';
  const {T,figure,model,piece,box,cyl,oval,twig,bake}=env;
  const vec=(...v)=>new T.Vector3(...v),quat=()=>new T.Quaternion();
  const up=vec(0,1,0),sides=[-1,1];
  const root=piece(figure,0,0,0);
  root.name='Lunch desk';
  const chair=piece(root,0,0,0),legs=piece(root,0,0,0);
  const desk=piece(root,0,0,0),bagSeat=piece(root,-.61,1.21,.35);
  chair.name='Lunch chair';desk.name='Xiaoman’s desk';bagSeat.name='Bag opening';
  const oak='#b77a47',maple='#efbf82',edge='#cb9457',ivory='#fff6d8',dark='#3f7169',
    leaf='#69af9e',mint='#9dd1b9',boot='#345c56',brass='#e6ad45';
  const seat=.665;
  // Rounded wooden seat and a padded, open-backed chair.
  box(chair,0,seat-.049,.005,.588,.071,.465,edge,.035);
  box(chair,0,seat-.018,.005,.574,.036,.45,mint,.018);
  for(const side of sides){
    for(const end of sides){
      const x=side*.242,z=end*.184;
      twig(legs,[x,seat-.073,z],[x*1.14,.025,z*1.13],.029,.025,dark,12);
      cyl(legs,x*1.14,.037,z*1.13,.032,.036,.052,boot);
    }
    twig(chair,[side*.244,seat-.068,-.18],[side*.256,seat+.48,-.25],.025,.026,dark,12);
    oval(chair,side*.256,seat+.48,-.25,.026,.027,.026,dark);
  }
  for(const h of [.251,.394]){
    box(chair,0,seat+h,-.218,.588,.129,.056,leaf,.026).rotation.x=-.112;
    for(const side of sides)oval(chair,side*.251,seat+h,-.189,.015,.015,.006,brass,true);
  }

  // The upper surface is precisely 1.035. The knee space under it remains
  // open and the left side carries a separate rack for the selected bag.
  const mid=.087,front=.802;
  box(desk,mid,.989,.525,.994,.067,.553,oak,.031);
  box(desk,mid,1.013,.525,.999,.044,.556,maple,.020);
  box(desk,mid,.997,front,.930,.012,.006,'#ffe0a4',.003);
  box(desk,mid,.891,.734,.876,.154,.057,leaf,.022);
  box(desk,mid,.82,.741,.887,.022,.064,dark,.010);
  for(const side of sides){
    const x=mid+.423*side;
    box(desk,x,.892,.519,.048,.156,.477,dark,.016);
    for(const z of [.319,.719]){
      cyl(desk,x,.476,z,.027,.024,.899,leaf,16);
      cyl(desk,x,.042,z,.032,.035,.066,boot);
      cyl(desk,x,.802,z,.033,.033,.043,dark);
    }
    twig(desk,[x,.184,.322],[x,.184,.717],.018,.018,dark);
    oval(desk,x-side*.017,.899,.763,.011,.011,.005,ivory,true);
  }
  box(desk,mid,.895,.77,.383,.107,.018,dark,.009);
  box(desk,mid,.895,.783,.37,.097,.012,ivory,.006);
  for(const side of sides){
    const x=mid+.141*side;
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      oval(desk,x+.018*Math.sin(a),.895+.018*Math.cos(a),.79,.012,.012,.006,side===1?'#ee8060':'#75beb0',true);
    }
    oval(desk,x,.895,.796,.011,.011,.005,brass,true);
  }
  for(const z of [.235,.481]){
    twig(desk,[-.335,.854,z],[-.463,.723,z],.021,.021,dark);
    twig(desk,[-.336,.72,z],[-.786,.72,z],.017,.017,dark);
  }
  box(desk,-.61,.742,.365,.431,.032,.324,edge,.015);
  box(desk,-.61,.763,.52,.431,.03,.023,leaf,.011);
  // Support the entire shoe, with the heels slightly staggered.
  const footrest=piece(root,0,0,0);
  footrest.name='Footrest';
  for(const side of sides){
    box(footrest,side*.323,-.028,.408,.042,.045,.312,dark,.016);
    twig(footrest,[side*.323,-.026,.322],[mid+side*.423,-.026,.322],.021,.021,dark);
  }
  box(footrest,0,-.023,.409,.662,.046,.308,edge,.021);
  for(const z of [.30,.35,.40,.45,.50])box(footrest,0,-.001,z,.596,.006,.012,maple,.003);
  bake(root);

  // A small enamel nameplate belongs to the desk, not the UI.
  let refreshName;
  if(window.document?.createElement){
    const label=document.createElement('canvas');label.width=384;label.height=144;
    const ctx=label.getContext('2d');
    if(ctx){
      ctx.fillStyle=boot;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 115px "PingFang SC","Microsoft YaHei",sans-serif';
      const texture=new T.CanvasTexture(label);texture.colorSpace=T.SRGBColorSpace;
      refreshName=()=>{
        ctx.clearRect(0,0,label.width,label.height);
        ctx.fillText(window.TownPlayer?.name||'小满',192,77,362);
        texture.needsUpdate=true;
      };
      const tag=new T.Mesh(new T.PlaneGeometry(.214,.080),
        new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
      tag.position.set(mid,.895,.791);desk.add(tag);
    }
  }

  // The school rig has a spine pivot at .91, and its actual hip joint .15
  // below that. Keep the torso and the lunch animation's arm IK untouched.
  const bone={},rest={};
  model.scene.traverse(node=>{
    if(!node.isBone)return;
    const name=node.userData.name||node.name;
    bone[name]=node;
    const parent=node.parent;
    rest[name]=parent.isBone?rest[parent.userData.name||parent.name].clone().multiply(node.quaternion):node.quaternion.clone();
  });
  const point=(id,direction)=>quat().setFromUnitVectors(up.clone().applyQuaternion(rest[id]),direction.normalize()).multiply(rest[id]);
  const lower=sides.map(side=>{
    const suffix=side===1?'.L':'.R';
    const [thigh,shin,foot]=['thigh','shin','foot'].map(id=>id+suffix);
    const upper=point(thigh,vec(.049*side,-.112,1));
    const calf=point(shin,vec(-.022*side,-1,.066*side));
    const shoe=quat().setFromAxisAngle(up,.086*side).multiply(rest[foot]);
    const drop=-bone[shin].position.clone().applyQuaternion(upper).y-bone[foot].position.clone().applyQuaternion(calf).y;
    return {thigh:bone[thigh],shin:bone[shin],foot:bone[foot],upper,drop,
      knee:upper.clone().invert().multiply(calf),ankle:calf.clone().invert().multiply(shoe)};
  });

  // Fold a fabric collar out above the original bag. The lining sits above
  // its closed crown, with the front lip dipped for a clear view inside.
  const fabric=new T.MeshStandardMaterial({roughness:.89,side:T.DoubleSide});
  const piping=fabric.clone(),lining=fabric.clone();
  const mouth=new T.Group();bagSeat.add(mouth);
  const count=36;
  function ring(x,z,y,dip=0){
    return Array.from({length:count},(_,i)=>{
      const a=i*Math.PI*2/count;
      const round=v=>Math.sign(v)*Math.abs(v)**.76;
      return vec(x*round(Math.cos(a)),y-dip*Math.sin(a),z*round(Math.sin(a)));
    });
  }
  function band(from,to,material){
    const geo=new T.BufferGeometry().setFromPoints([...from,...to]),index=[];
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      index.push(i,i+count,j,j,i+count,j+count);
    }
    geo.setIndex(index);geo.computeVertexNormals();
    mouth.add(new T.Mesh(geo,material));
  }
  function cord(points,radius,material,closed=false){
    const curve=new T.CatmullRomCurve3(points,closed);
    mouth.add(new T.Mesh(new T.TubeGeometry(curve,closed?48:20,radius,8,closed),material));
  }
  const rim=ring(.18,.109,0,.022),inside=ring(.16,.088,-.035);
  band(ring(.15,.061,-.116),rim,fabric);
  band(rim,inside,lining);
  band(inside,ring(0,0,-.038),lining);
  cord(rim,.009,piping,true);
  cord(ring(.177,.106,-.015,.022),.0022,new T.MeshStandardMaterial({color:ivory}),true);
  cord([vec(-.069,.018,-.105),vec(-.05,.069,-.116),vec(0,.084,-.117),
    vec(.05,.069,-.116),vec(.069,.018,-.105)],.011,piping);

  // Move the player's own bag, including custom doodles and charm. Only
  // the shoulder straps stay on the hidden harness. Never duplicate a texture.
  let active=false,carried=null;
  function unpack(){
    const harness=env.bag?.(),bag=harness?.getObjectByName('小满的书包');
    mouth.visible=!!bag;
    if(!bag)return;
    const body=bag.children.find(node=>node.geometry?.type==='ExtrudeGeometry');
    const strap=harness.children.find(node=>node.isMesh);
    const handle=bag.children.find(node=>node.geometry?.type==='TubeGeometry');
    fabric.color.copy(body.material.color);
    piping.color.copy(strap.material.color);
    lining.color.copy(piping.color).multiplyScalar(.115);
    carried={harness,bag,handle,handleVisible:handle.visible,visible:harness.visible,position:bag.position.clone(),
      rotation:bag.quaternion.clone(),scale:bag.scale.clone()};
    harness.visible=handle.visible=false;
    bagSeat.add(bag);
    bag.position.set(-.006,-.256,0);bag.rotation.set(0,-.17,0);bag.scale.set(.392,.378,.392);
  }
  function repack(){
    if(!carried)return;
    const {bag,harness,handle,handleVisible,visible,position,rotation,scale}=carried;
    carried=null;
    // Changing bags replaces and disposes the harness. Its detached bag
    // is still ours to release if the wardrobe changed during the meal.
    if(!harness.parent&&env.bag?.()!==harness){
      window.BagModel.dispose(bag);
      return;
    }
    harness.add(bag);harness.visible=visible;handle.visible=handleVisible;
    bag.position.copy(position);bag.quaternion.copy(rotation);bag.scale.copy(scale);
  }
  function pose(){
    if(!active)return;
    if((env.bag?.()||null)!==(carried?.harness||null)){repack();unpack();}
    const hips=bone.pelvis;
    const offset=hips.position.y-.76;
    chair.position.y=offset;
    legs.scale.y=1+offset/(seat-.073);
    footrest.position.y=hips.position.y-lower[0].drop-.091;
    for(const leg of lower){
      leg.thigh.quaternion.copy(hips.quaternion).invert().multiply(leg.upper);
      leg.shin.quaternion.copy(leg.knee);
      leg.foot.quaternion.copy(leg.ankle);
    }
  }
  function enter(){
    if(active)return;
    refreshName?.();
    for(const leg of lower)leg.saved=[leg.thigh,leg.shin,leg.foot].map(j=>j.quaternion.clone());
    root.visible=active=true;
    unpack();pose();
  }
  function leave(){
    if(!active)return;
    root.visible=active=false;
    for(const leg of lower){
      [leg.thigh,leg.shin,leg.foot].forEach((joint,i)=>joint.quaternion.copy(leg.saved[i]));
      leg.saved=null;
    }
    repack();
  }
  root.visible=false;
  return {root,desk,chair,bagSeat,footrest,enter,pose,leave};
};
