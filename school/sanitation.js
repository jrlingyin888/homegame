// Collection points are part of the walking map. Bins, loads and the bag in
// Xiaoman's hand are projections of the persistent household ledger.
window.makeSanitation=function({world,figure,C,box,cyl,oval,twig,piece,low,canvas}){
  const H=window.Household;
  const teal='#237f79',paper='#fff3cf',steel='#42606a',orange='#f38d32',ink='#3c4147';
  const spots={},blocks=[];
  function sack(p,x,y,z,r){
    const g=piece(p,x,y,z);g.scale.setScalar(r);
    oval(g,0,.249,0,.249,.274,.213,steel);
    cyl(g,0,.525,0,.114,.048,.139,steel);
    cyl(g,0,.466,0,.064,.074,.059,orange);
    return g;
  }
  function bin(g,x,z,c){
    cyl(g,x,.34,z,.32,.267,.64,c,18);
    cyl(g,x,.083,z,.283,.28,.071,ink,18);
    cyl(g,x,.624,z,.338,.338,.069,paper,18);
    cyl(g,x,.689,z,.328,.348,.069,c,18);
    cyl(g,x,.729,z,.076,.083,.067,steel);
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3;
      box(g,x+.086*Math.sin(a),.384+.086*Math.cos(a),z+.303,.151,.042,.039,paper,.016).rotation.z=-a;
    }
  }
  const home=piece(world,-1.68,low,1.783,'homeBin');
  bin(home,0,0,teal);
  const contents=Array.from({length:H.capacity},(_,i)=>sack(home,(i%2-.5)*.23,.653+.183*Math.floor(i/2),.02,.43));
  spots.homeBin={stand:[-2.47,1.813],yaw:Math.PI,anchor:[-1.68,1.136,1.783]};
  blocks.push([-1.68,1.783,.593,.574]);
  const carried=sack(figure,-.422,.278,.154,1.08);
  const stations=H.stations.map(({id,x,z})=>{
    const g=piece(world,x,.115,z,id);
    spots[id]={stand:[x-.58,z+1.49],yaw:Math.PI,anchor:[x,1.82,z]};
    blocks.push([x,z,2.28,1.243,.16]);
    box(g,0,.066,0,2.5,.135,1.51,'#ddcba6',.062);
    box(g,0,.778,-.583,2.284,1.432,.138,'#9fc6b1',.049);
    for(const t of [-1,1]){
      box(g,t*1.078,.901,0,.116,1.802,1.171,teal,.033);
      box(g,t*.57,1.899,0,1.241,.119,1.639,teal,.038).rotation.z=-t*.283;
    }
    box(g,0,1.588,.609,2.173,.414,.109,paper,.041);
    for(const t of [-1,0,1]){
      const a=t*2*Math.PI/3;
      box(g,.126*Math.sin(a),1.579+.12*Math.cos(a),.687,.225,.071,.049,teal,.023).rotation.z=-a;
      if(t)box(g,.619*t,1.58,.69,.48,.064,.044,teal,.02);
    }
    for(const [i,t] of [-1,0,1].entries())bin(g,t*.682,.124,[teal,'#4b8ab2','#987b61'][i]);
    const sacks=[-1,0,1].map(i=>sack(g,i*.687,.817,.093,.808));
    const worker=piece(g,0,0,1.08),legs=[];
    for(const t of [-1,1]){
      const leg=piece(worker,t*.119,.639,0);legs.push(leg);
      cyl(leg,0,-.281,0,.094,.084,.59,ink);
      oval(leg,0,-.548,.044,.112,.09,.168,steel);
    }
    cyl(worker,0,.918,0,.22,.278,.685,orange,18);
    for(const y of [.729,.817])cyl(worker,0,y,0,.271,.271,.043,paper);
    oval(worker,0,1.469,0,.305,.321,.303,'#ffca9c');
    oval(worker,0,1.484,-.053,.316,.326,.279,ink);
    for(const t of [-1,1]){
      oval(worker,t*.295,1.45,0,.047,.07,.049,'#ffca9c');
      oval(worker,t*.107,1.467,.282,.03,.043,.026,ink);
      oval(worker,t*.167,1.402,.25,.041,.019,.018,'#fb9c77');
      twig(worker,[0,1.362,.281],[.057*t,1.38,.284],.009,.008,ink);
    }
    oval(worker,0,1.687,0,.339,.184,.328,teal);
    oval(worker,0,1.641,.153,.346,.041,.308,teal);
    twig(worker,[-.23,1.148,0],[-.28,.763,.151],.102,.073,orange);
    oval(worker,-.28,.739,.151,.084,.091,.081,paper);
    const broom=piece(worker,.23,1.153,.044);
    twig(broom,[0,0,0],[.188,-.313,.221],.1,.071,orange);
    oval(broom,.193,-.345,.229,.087,.083,.088,paper);
    twig(broom,[.093,-.053,.177],[.423,-.99,.413],.031,.039,C.oak);
    box(broom,.435,-1.035,.421,.507,.207,.124,'#dbac59',.038);
    box(broom,.435,-.957,.421,.51,.07,.128,steel,.02);
    return {worker,broom,legs,sacks};
  });
  let minute=450;
  return {spots,blocks,home,carried,
    update(s,active){
      const w=s.life?.estate?.waste||H.empty(s);minute=s.life?.minute||450;
      const [x,,z]=(active?.entries.homeBin||spots.homeBin).anchor;
      home.position.set(x,low,z);
      contents.forEach((g,i)=>g.visible=i<w.bin.length);
      carried.visible=!!w.bag.length;
      canvas.dataset.trash=w.bin.length+','+w.bag.length;
      const shift=H.shifts.find(t=>minute>=t-10&&minute<t+20);
      canvas.dataset.collection=shift===480?'morning':shift?'evening':'off';
      stations.forEach(({worker,sacks},i)=>{
        worker.visible=!!shift;
        sacks.forEach((g,j)=>g.visible=j<w.loads[i]);
      });
    },
    animate(t){
      stations.forEach(({worker,broom,legs},i)=>{
        if(!worker.visible)return;
        const a=t*.77+i*2;
        worker.position.x=.64+Math.sin(a)*.365;
        legs[0].rotation.x=.19*Math.sin(t*4)*Math.cos(a);
        legs[1].rotation.x=-legs[0].rotation.x;
        worker.position.y=.033*Math.abs(Math.sin(t*4));
        worker.rotation.y=Math.cos(a)*.45;
        broom.rotation.z=.45*Math.sin(t*4);
        broom.rotation.x=.054*Math.cos(t*4);
      });
    }
  };
};
