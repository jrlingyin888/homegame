/* 邻家的小牧场 · built before the yard's static bake. */
(function () {
  'use strict';

  window.makePasture = function ({T,C,world,piece,group,box,oval,cyl,twig,leaf,rosette,flower,eyes}) {
    const x=-15.76, z=13.80, pi=Math.PI, sides=[-1,1];
    const pen=piece(world,x,.09,z,'pasture');
    // The east edge including padding stops at -13.73. Keep the orchard lane at -13.15 clear.
    const blocks=[[x,z,3.66,5.46,.20]];
    // Stand by the gate, but pin the panel to the outer front post, clear of the animals.
    const spot={stand:[-13.15,z],yaw:-pi/2,anchor:[x-1.71,.73,z+2.55]};
    const ivory='#fff5d7', snow='#fffbed', cocoa='#775045', peach='#ef9b85';
    const butter='#ffcf62', honey='#d28b4a', coral='#df6052', mint='#438e82', pool='#66b9bd';
    const bead=(p,u,v,w,a,b,d,c)=>oval(p,u,v,w,a,b,d,c,true);
    const stem=(p,a,b,r,c)=>twig(p,a,b,r,r,c,6);

    // Still bodies bake into the field. Joints must be direct batch children,
    // since the yard removes the original modelling groups when it bakes.
    function animal(u,w,yaw) {
      const body=group(pen,u,.045,w);
      body.rotation.y=yaw;
      return body;
    }
    function joint(body,u,v,w) {
      const at=new T.Vector3(u,v,w).applyQuaternion(body.quaternion).add(body.position);
      const part=piece(pen,at.x,at.y,at.z);
      part.rotation.set(0,body.rotation.y,0,'YXZ');
      return part;
    }
    function legs(p,dx,dz,h,coat,foot) {
      for (const a of sides) for (const b of sides) {
        const u=a*dx, w=b*dz;
        cyl(p,u,h/2+.04,w,.102,.079,h,coat,8);
        bead(p,u,.073,w+.022,.105,.081,.123,foot);
      }
    }
    function cheeks(p,dx,v,w) {
      for (const s of sides) bead(p,s*dx,v,w,.061,.032,.022,peach).rotation.y=s*.67;
    }
    function bowl(u,w,r,paint,fill) {
      cyl(pen,u,.14,w,r,r*.79,.20,paint,12);
      cyl(pen,u,.24,w,r*1.02,r*1.02,.045,ivory,12);
      cyl(pen,u,.266,w,r*.86,r*.86,.012,C.edge,12);
      const serving=piece(pen,u,.275,w);
      cyl(serving,0,0,0,r*.88,r*.88,.023,fill,12);
      return serving;
    }

    // A low split rail and a short return at the front leave the faces clear.
    box(pen,0,.007,0,3.61,.07,5.34,'#92b06b',.032);
    for (const [u,w,a,b,c] of [
      [-.68,-1.04,.93,1.22,'#a6ba6c'],[.82,-1.27,.81,1.00,'#d0ae78'],
      [-.79,1.24,.94,1.18,'#87a866'],[.75,1.28,.94,1.13,'#b0be72']
    ]) oval(pen,u,.037,w,a,.024,b,c);
    function post(u,w,h) {
      box(pen,u,h/2+.035,w,.138,h,.138,C.oak,.017);
      box(pen,u,h+.03,w,.157,.096,.157,ivory,.018);
      cyl(pen,u,h+.132,w,.014,.121,.13,C.lightWood,4).rotation.y=pi/4;
    }
    for (const u of [-1.71,0,1.71]) post(u,-2.56,.79);
    for (const v of [.31,.64]) box(pen,0,v,-2.55,3.45,.134,.09,C.lightWood,.015);
    for (const w of [-.94,.86,2.55]) post(-1.71,w,.68);
    for (const v of [.28,.55]) box(pen,-1.71,v,0,.09,.115,5.10,C.plank,.018);
    post(-.65,2.55,.47);
    box(pen,-1.18,.35,2.55,1.08,.138,.085,C.lightWood,.018);
    for (const s of sides) {
      post(1.71,s*.56,.62);
      if(s>0)post(1.71,2.56,.62);
      for(const v of [.27,.50]) box(pen,1.71,v,s*1.56,.075,.10,2.02,C.lightWood,.014);
    }
    // Paw-print sign at the orchard-side gate.
    const gate=group(pen,1.61,.69,0);
    gate.rotation.y=.99;
    box(pen,1.61,.36,0,.11,.71,.11,C.oak,.018);
    box(gate,0,0,0,.66,.52,.098,ivory,.045);
    box(gate,0,0,.046,.59,.45,.046,mint,.021);
    bead(gate,0,-.075,.074,.126,.084,.025,ivory);
    for (const u of [-.143,0,.143]) bead(gate,u,u?.063:.116,.075,.055,.068,.023,ivory);
    for (const s of sides) stem(pen,[1.66,.33,0],[1.71,.33,s*.56],.039,C.plank);

    // Two round straw bales, bound with rope and showing the rolled ends.
    for (const [u,v,w,r] of [[-1.25,.44,-2.08,.385],[-.53,.375,-2.11,.32]]) {
      const bale=group(pen,u,v,w);
      bale.rotation.set(pi/2,0,-.18,'YXZ');
      cyl(bale,0,0,0,r,r,.62,'#eab758',14);
      for(const s of sides)cyl(bale,0,s*.18,0,r+.009,r+.009,.038,C.reed,14);
      for(let i=0;i<5;i++){
        const a=r*(.94-.18*i);
        cyl(bale,0,.315+i*.009,0,a,a,.012,i%2?C.gold:'#ffdf85',14);
      }
    }
    for (const [u,w] of [[-1.47,-.31],[-.54,2.32],[1.42,2.29],[1.42,-2.19],[1.38,.30]]) {
      rosette(pen,u,.045,w,.30,C.leaf,5);
      for (const s of sides) {
        const h=s<0?.30:.43;
        stem(pen,[u,.074,w],[u+s*.095,h,w],.014,C.deepLeaf);
        flower(pen,u+s*.095,h,w,.103,s<0?ivory:C.coral);
      }
    }
    for (let i=0;i<24;i++) {
      const u=Math.sin(i*2.41)*1.43,w=Math.cos(i*1.83)*2.28;
      leaf(pen,u,.061,w,.128,.064,i,.85,i%2?C.lightLeaf:C.leaf);
      leaf(pen,u,.061,w,.115,.058,i+2.8,1.04,C.moss);
    }

    // Lamb with a scalloped fleece, cinnamon ears and a bell.
    const sheep=animal(-.92,-.92,.57);
    legs(sheep,.21,.295,.44,'#ae8266',cocoa);
    oval(sheep,0,.566,0,.365,.363,.498,'#e6c9a3');
    const fleece=joint(sheep,0,.59,0);
    oval(fleece,0,0,0,.442,.437,.585,ivory);
    for(let i=0;i<10;i++){
      const angle=i*pi/5;
      bead(fleece,Math.sin(angle)*.355,.028,Math.cos(angle)*.474,.19,.236,.209,ivory);
    }
    for(const s of sides)for (const w of [-.30,0,.30]) {
      bead(fleece,s*.167,.263,w,.226,.217,.228,s<0?snow:ivory);
    }
    bead(sheep,0,.718,-.602,.129,.137,.135,snow);
    const lamb=joint(sheep,0,.838,.445);
    bead(lamb,0,-.229,-.052,.321,.114,.27,coral);
    bead(lamb,0,-.32,.181,.084,.095,.074,butter);
    bead(lamb,0,-.355,.245,.021,.026,.013,C.edge);
    oval(lamb,0,0,0,.342,.322,.303,'#a16c51');
    for (const s of sides) {
      bead(lamb,.345*s,.049,0,.179,.093,.086,cocoa).rotation.z=-s*.33;
      bead(lamb,.365*s,.043,.056,.111,.05,.039,peach).rotation.z=-s*.33;
      bead(lamb,s*.155,.228,.086,.156,.131,.159,ivory);
    }
    bead(lamb,0,.264,.149,.161,.143,.145,snow);
    eyes(lamb,.016,.278,.126,.049);
    bead(lamb,0,-.095,.249,.184,.127,.119,'#f5d5ac');
    bead(lamb,0,-.057,.362,.055,.034,.025,cocoa);
    for(const s of sides)stem(lamb,[0,-.128,.364],[s*.064,-.108,.357],.009,cocoa);
    const hay=bowl(-.75,.025,.276,C.oak,C.straw);
    for(let i=0;i<8;i++)leaf(hay,0,.005,0,.211+i%3*.05,.075,i*2.4,.86,i%2?butter:C.lightLeaf);

    // Pink piglet on a bed of straw, with a corkscrew tail.
    const pig=animal(.753,-1.44,-.16);
    legs(pig,.229,.271,.34,'#e68779','#9f5950');
    oval(pig,0,.493,0,.442,.392,.575,'#f29a92');
    const tailPoint=a=>[.20+.094*Math.cos(a)+a*.026,.676+.10*Math.sin(a),-.445-a*.008];
    for(let i=0;i<11;i++)stem(pig,tailPoint(i*.63),tailPoint((i+1)*.63),.032,'#ee807e');
    const snout=joint(pig,0,.623,.405);
    oval(snout,0,0,0,.415,.364,.351,'#ffafa1');
    for(const s of sides){
      const ear=group(snout,s*.266,.253,-.025);
      ear.rotation.z=-s*.51;
      cyl(ear,0,0,0,.032,.169,.32,'#f69487',6);
      bead(ear,0,-.006,.075,.079,.105,.032,'#d36c72');
    }
    eyes(snout,.017,.326,.157,.049);
    cheeks(snout,.233,-.058,.284);
    bead(snout,0,-.082,.323,.181,.126,.094,'#e7787f');
    for(const s of sides)bead(snout,s*.068,-.082,.411,.027,.044,.018,'#843f46');
    const straw=joint(pig,0,.026,0);
    for (let i=0;i<21;i++) {
      const a=i*2.4;
      box(straw,.515*Math.sin(a),.014+i%3*.009,.613*Math.cos(a),.295,.02,.049,i%2?butter:'#ffe59b').rotation.y=a+.28;
    }

    // High curved neck, broad orange bill and webbed feet.
    const goose=animal(-.946,1.012,.84);
    for(const s of sides){
      cyl(goose,s*.131,.209,0,.044,.044,.31,honey,7);
      bead(goose,s*.13,.067,.071,.112,.046,.186,'#ef912d').rotation.y=s*.19;
    }
    oval(goose,0,.497,0,.344,.31,.528,snow);
    bead(goose,0,.61,-.442,.201,.109,.264,ivory).rotation.x=.36;
    for (const s of sides) {
      bead(goose,s*.276,.522,-.045,.117,.211,.354,ivory).rotation.x=.24;
      for(let i=0;i<3;i++)bead(goose,s*.351,.46+i*.058,-.17-i*.073,.046,.064,.174,snow).rotation.x=.34;
    }
    const neck=joint(goose,0,.56,.303);
    twig(neck,[0,-.045,-.06],[0,.315,.087],.174,.122,snow,10);
    bead(neck,0,.30,.081,.13,.158,.13,snow);
    twig(neck,[0,.295,.088],[0,.72,.019],.126,.122,snow,10);
    oval(neck,0,.741,.092,.236,.226,.248,snow);
    eyes(neck,.756,.312,.10,.041);
    bead(neck,0,.68,.386,.142,.066,.175,'#f39b32');
    bead(neck,0,.64,.381,.121,.046,.162,'#dc7225');
    for(const s of sides) {
      bead(neck,s*.057,.734,.436,.013,.011,.026,C.edge);
      bead(neck,s*.092,.225,.218,.102,.079,.051,mint).rotation.z=s*.44;
    }
    bead(neck,0,.22,.255,.053,.055,.042,butter);
    const water=bowl(-.284,1.87,.313,mint,pool);
    for(const s of sides)bead(water,s*.108,.017,s*.071,.078,.012,.019,'#c6f6ef');

    // A short-legged herding dog, white socks, upright ears and a wagging brush.
    const dog=animal(.786,1.295,.46);
    legs(dog,.208,.278,.319,honey,snow);
    oval(dog,0,.433,0,.359,.314,.537,'#bd6a35');
    bead(dog,0,.435,.252,.322,.307,.237,ivory);
    bead(dog,0,.453,-.22,.359,.281,.321,'#965138');
    cyl(dog,0,.61,.287,.272,.268,.102,mint,12);
    bead(dog,0,.548,.548,.073,.079,.036,butter);
    const pup=joint(dog,0,.824,.337);
    for (const s of sides) {
      const ear=group(pup,s*.241,.261,-.046);
      ear.rotation.z=-s*.45;
      cyl(ear,0,0,0,.036,.175,.368,'#a65832',7);
      bead(ear,0,.141,0,.064,.065,.06,'#a65832');
      bead(ear,0,.015,.066,.088,.126,.04,peach);
    }
    oval(pup,0,0,0,.38,.327,.315,honey);
    bead(pup,0,.071,.249,.068,.243,.067,ivory);
    eyes(pup,.014,.291,.141,.052);
    for (const s of sides) {
      bead(pup,s*.166,.111,.257,.054,.024,.024,ivory);
      bead(pup,s*.079,-.107,.266,.143,.128,.109,snow);
    }
    bead(pup,0,-.063,.381,.081,.056,.05,C.ink);
    bead(pup,0,-.205,.305,.06,.087,.038,coral);
    const brush=joint(dog,-.12,.497,-.399);
    twig(brush,[0,0,0],[-.148,.242,-.209],.067,.115,honey);
    bead(brush,-.156,.268,-.221,.122,.144,.129,honey);
    bead(brush,-.222,.405,-.231,.113,.168,.106,snow).rotation.z=.56;
    const drink=bowl(.038,.64,.235,coral,pool);
    bead(drink,0,.019,0,.085,.011,.02,'#c6f6ef');

    // Care changes the actual feeding stations. No progress is stored in the scene.
    const stations={sheep:hay,pig:straw,goose:water,dog:drink};
    const kinds=Object.keys(stations);
    function update(state) {
      const farm=state?.farm;
      for(const kind of kinds)stations[kind].visible=!!farm?.[kind]?.cared;
      const growth=T.MathUtils.clamp(farm?.sheep?.growth??0,0,6);
      fleece.scale.setScalar(farm?.sheep ? .86+.034*growth : 1);
    }
    function step(dt,time,still) {
      const t=still?0:time;
      const nibble=still?0:Math.max(0,Math.sin(t*1.24))**4;
      lamb.rotation.x=-.23+nibble*(hay.visible ? .62 : .28);
      lamb.rotation.z=.07*Math.sin(t*1.37);
      snout.rotation.x=-.22+.10*Math.sin(t*2.83);
      snout.rotation.y=pig.rotation.y+.16*Math.sin(t*1.51);
      neck.rotation.x=-.12+.14*Math.sin(t*1.97);
      neck.rotation.y=goose.rotation.y+.25*Math.sin(t*.96);
      pup.rotation.x=-.24+.048*Math.sin(t*3.05);
      pup.rotation.z=.185*Math.sin(t*1.68);
      brush.rotation.z=.21+Math.sin(t*7.8)*(drink.visible ? .77 : .42);
    }
    update();
    step(0,0,true);
    return {blocks,spot,step,update};
  };
})();
