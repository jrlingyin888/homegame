/* 东街、早市与邻居家。Classic script, loaded before makeYard(). */
(function () {
  'use strict';

  window.makeEastTown = function ({
    T,C,world,girl,camera,piece,group,part,geom,box,oval,cyl,twig,leaf,rosette,basket,crate,eyes,
    walkable,clearLine,findPath,passAround,approachAngle,begin,feet,houseFloor,cycling,rideOnly,north
  }) {
    const pi=Math.PI, tau=2*pi, sides=[-1,1], floor=.12;
    const blocks=[], spots={}, residents=new Map(), walkers=[], cutaways=[];
    const street=piece(world), square=piece(world), green=piece(world);
    const mint='#86bba5', berry='#ca5961', denim='#527d94', butter='#ffda80', chalk='#fff5de';
    const stone=['#e9d2af','#e4c6a4','#e6cdad','#f0dab9'];
    // Most details are a few pixels across. Reuse indexed, low-resolution
    // meshes for these and keep the round silhouettes for faces and crowns.
    const tiny=geom('town/tiny',()=>new T.SphereGeometry(1,5,3));
    const small=geom('town/small',()=>new T.SphereGeometry(1,7,4));
    function bead(p,x,y,z,w,h,d,c) {
      const r=Math.max(w,h,d);
      return r>.26?oval(p,x,y,z,w,h,d,c,true):part(p,r<.101?tiny:small,c,x,y,z,w,h,d);
    }
    function flower(p,x,y,z,r,c) {
      for (let i=0;i<5;i++) {
        const a=i*tau/5;
        bead(p,x+Math.sin(a)*r*.54,y,z+Math.cos(a)*r*.54,r*.44,r*.25,r*.44,c);
      }
      bead(p,x,y+r*.19,z,r*.31,r*.22,r*.31,'#e69434');
    }
    const solid=(x,z,w,d,pad=.22)=>blocks.push([x,z,w,d,pad]);

    // Paving sits between the grass and the painted foot shadow. Keep the full
    // x=10..12 lane and both approaches from the old market free of furniture.
    box(street,11.08,.096,2.58,2.94,.018,29.08,'#b99779');
    for (let i=0;i<48;i++) {
      const z=-11.66+i*.605;
      for (const s of sides) {
        box(street,11.08+s*1.32,.109,z,.25,.021,.58,i%3?C.tile:C.stone);
        box(street,11.08+s*.58,.108,z,1.14,.012,.584,
          ['#cfbea5','#d5c4ab','#d7c9b5','#d0c2ae'][(i*3+(s===1?1:0))%4]);
      }
    }
    for (const z of [-7.13,-.25,9.35,14.55]) {
      for (let i=-2;i<=2;i++) box(street,11.08+i*.45,.118,z,.25,.008,1.04,chalk);
    }
    box(square,18.83,.093,-5.16,12.54,.012,12.25,'#c99570');
    for (let j=0;j<16;j++) {
      const z=-10.81+j*.755;
      for (let i=0;i<14;i++) {
        const x=13.11+i*.88;
        const border=i===0 || i===13 || j===0 || j===15;
        box(square,x,.109,z,.858,.017,.733,border?(i+j)%2?C.plank:'#ebb884':stone[(i*5+j*3)%4]);
      }
    }
    // Inlaid compass flowers mark the two wide cross streets.
    function pavingFlower(p,x,z,r,tint) {
      cyl(p,x,.120,z,r,r,.004,tint,24);
      cyl(p,x,.124,z,r*.91,r*.91,.004,chalk,24);
      for (let i=0;i<8;i++) {
        const a=i*pi/4;
        bead(p,x+Math.sin(a)*r*.50,.127,z+Math.cos(a)*r*.50,r*.13,.004,r*.29,i%2?tint:C.gold).rotation.y=a;
      }
      cyl(p,x,.128,z,r*.17,r*.17,.005,tint,12);
    }
    pavingFlower(square,18.96,-6.32,1.19,'#cc7856');
    pavingFlower(square,18.96,-.51,.76,C.jade);

    // One small bake per roof/crown, so a foreground obstruction can lift
    // without hiding the contents of a shop or the furniture in a cottage.
    function cover(root,x,z,w,d,h,base=0,treeScale=0) {
      cutaways.push({root,x,z,w:w/2,d:d/2,h,base,treeScale});
    }
    function tree(x,z,s,pink=false) {
      const p=group(green,x,.09,z), top=piece(world,x,.09,z);
      p.scale.setScalar(s); top.scale.setScalar(s);
      twig(top,[0,0,0],[-.05,1.96,.02],.16,.088,C.edge);
      for (const side of sides) twig(top,[0,.89,0],[.47*side,1.75,.12*side],.095,.045,C.oak);
      const shades=pink?['#e2a38f','#eeb7a0','#f6cab0']:['#759859','#95b460','#adc474'];
      for (const [i,[dx,y,dz,r]] of [[-.42,1.81,.05,.62],[.40,1.89,.12,.61],[.12,2.13,-.36,.66],[-.08,2.43,.15,.64]].entries()) {
        bead(top,dx,y,dz,r,r*.92,r,shades[i===3?2:i%2]);
        for (const a of [.15,1.27,2.45]) {
          const u=dx+Math.sin(a)*r*.83, v=dz+Math.cos(a)*r*.83;
          if (pink) {
            for (let j=0;j<4;j++) bead(top,u+Math.sin(pi*j/2)*.057,y+.28,v+Math.cos(pi*j/2)*.057,.059,.035,.057,chalk);
            bead(top,u,y+.302,v,.046,.033,.046,C.gold);
          } else {
            bead(top,u,y+.24,v,.106,.109,.102,i%2?butter:'#ec9251');
            leaf(top,u,y+.30,v,.211,.105,a,.93,C.leaf);
          }
        }
      }
      cyl(p,0,.10,0,.53,.48,.18,C.straw,10);
      cyl(p,0,.20,0,.46,.46,.04,C.moss,10);
      for (let i=0;i<6;i++) rosette(p,Math.sin(i*pi/3)*.29,.21,Math.cos(i*pi/3)*.29,.29,C.leaf,4);
      cover(top,x,z,1.71*s,1.58*s,3.07*s,1.35*s,s);
      solid(x,z,1.03*s,1.03*s,.16);
    }
    for (const [x,z,s,pink] of [[12.83,-10.85,.73],[12.86,-4.03,.71,true],[12.88,2.45,.88],
      [12.95,7.24,.82,true],[12.85,12.35,.75],[13.05,16.27,.74,true],[24.29,2.45,.88,true],
      [24.38,15.98,.90],[19,12.45,.91,true]]) tree(x,z,s,pink);

    function lamp(x,z) {
      const post=cycling?piece(world):street;
      if(cycling)cover(post,x,z,.62,.62,2.98,.22);
      cyl(post,x,.29,z,.14,.23,.39,C.jade,8);
      cyl(post,x,1.29,z,.059,.078,1.98,C.jade,8);
      for (const y of [.52,1.90,2.20]) cyl(post,x,y,z,.104,.104,.075,C.gold,8);
      cyl(post,x,2.44,z,.205,.16,.42,'#fff0ad',6);
      cyl(post,x,2.74,z,.055,.31,.21,C.jade,6);
      bead(post,x,2.87,z,.074,.083,.074,C.gold);
      for (let i=0;i<6;i++) {
        const a=i*pi/3, u=Math.sin(a), v=Math.cos(a);
        twig(post,[x+.16*u,2.23,z+.16*v],[x+.21*u,2.65,z+.21*v],.017,.017,C.jade,5);
      }
      solid(x,z,.44,.44);
    }
    for (const z of [-8.38,-1.73,5.10,10.80,15.43]) lamp(cycling&&z===10.80?9.38:12.69,z);

    // North Street continues the old market lane. The two entrance mats are
    // walkable. Building footprints join the town's normal visibility graph.
    function northStreet(){
      const lane=piece(world), sky='#6dbcc6', sea='#377d95', rose='#df6175', aqua='#57b9ab';
      const gold='#f6b93e', red='#d35443', ivory='#fff4d8';
      const colors=[rose,gold,aqua,'#9292d9',sky,'#f49a51'];
      const front=-18.28, mallX=3.56, parkX=18.47;
      spots.north={stand:[11.08,-14.2],anchor:[11.08,.15,-14.2],yaw:pi};
      for(const [id,x] of [['mallGate',mallX],['parkGate',parkX]]){
        const skyline=id==='mallGate'?[x,9.8,front-3.4]:[x-1.1,10.55,front-5.3];
        spots[id]={stand:[x,front+.95],landing:[x,-14.6],yaw:pi,gate:true,skyline,anchor:[x,2.72,front+.19]};
        box(lane,x,.095,front+1.08,3.58,.014,2.17,C.honey);
        for(let j=0;j<3;j++)for(let i=-2;i<=2;i++)box(lane,x+i*.71,.107,front+.37+j*.72,
          .69,.014,.70,i%2?C.linen:ivory);
      }
      // Pave to the existing last row without overlapping the new crossroad.
      box(lane,11.08,.098,-12.8,2.94,.014,1.68,'#b99779');
      for(let j=0;j<3;j++)for(const s of sides){
        const z=-12.237-j*.563;
        box(lane,11.08+s*1.32,.108,z,.25,.017,.54,j%2?C.tile:C.stone);
        box(lane,11.08+s*.58,.108,z,1.14,.012,.54,'#d5c4ab');
      }
      box(lane,11.08,.096,-15.12,25.4,.015,2.96,'#bf996f');
      for(let i=-15;i<=15;i++)for(let j=-2;j<=2;j++)box(lane,11.08+i*.817,.11,-15.12+j*.59,
        .798,.013,.573,Math.abs(j)===2?i%2?C.plank:'#edc18c':stone[(i+2*j+20)%4]);
      pavingFlower(lane,11.08,-15.12,1.04,sea);
      for(const x of [mallX,parkX])pavingFlower(lane,x,-15.12,.78,x===mallX?aqua:rose);
      for(const [x,z,k,pink] of [[-2.67,-13.38,.85,true],[-2.52,-18.08,.78],[9.58,-20.12,.92,true],
        [12.46,-19.63,.86],[24.13,-18.24,.97,true],[24.24,-13.1,.71]])tree(x,z,k,pink);
      for(const x of [1.11,6.02,16.02,20.92])lamp(x,-17.21);
      for(const x of [-.17,7.51,14.57,22.34]){
        box(lane,x,.28,-17.48,1.53,.37,.84,'#c7774f',.1);
        box(lane,x,.48,-17.48,1.62,.14,.92,'#e99467',.055);
        for(let i=-2;i<=2;i++){
          bead(lane,x+i*.27,.62,-17.48,.27,.24,.34,i%2?C.leaf:C.lightLeaf);
          flower(lane,x+i*.27,.83,-17.48,i%2?.16:.13,i%2?ivory:gold);
        }
        solid(x,-17.48,1.57,.86);
      }

      // The three shop floors share a cloud-shaped marquee and stepped
      // cornices. Alternate the display bays and their striped awnings.
      const mall=piece(world,mallX,.1,front,'mallGate');
      solid(mallX,front-3.44,10.26,6.88);
      cover(mall,mallX,front-3.44,10.24,6.88,8.77);
      box(mall,0,3.41,-3.47,10.2,6.82,6.83,'#efb46c',.25);
      for(let f=0;f<3;f++){
        const y=f*2.23;
        box(mall,0,y+.11,-3.45,10.31,.21,6.96,ivory,.072);
        for(const s of sides){
          for(let j=0;j<3;j++){
            box(mall,s*5.09,y+1.18,-1.42-j*2.04,.09,1.5,1.77,ivory);
            box(mall,s*5.14,y+1.18,-1.42-j*2.04,.05,1.31,1.57,sky);
            box(mall,s*5.18,y+1.18,-1.42-j*2.04,.045,1.34,.064,chalk);
          }
          for(let j=0;j<2;j++){
            const x=s*(2.22+j*1.82);
            box(mall,x,y+1.17,-.035,1.66,1.71,.25,ivory,.12);
            box(mall,x,y+1.16,.09,1.47,1.5,.08,f?sky:sea,.084);
            box(mall,x,y+1.16,.14,.069,1.53,.026,ivory);
            box(mall,x,y+1.54,.14,1.5,.059,.026,ivory);
            if(f)continue;
            const color=colors[j+(s>0?2:0)];
            box(mall,x,.43,.21,1.53,.38,.27,color,.07);
            bead(mall,x,.91,.25,.285,.32,.18,butter);
            for(const side of sides){
              bead(mall,x+side*.24,1.125,.23,.123,.13,.084,butter);
              bead(mall,x+side*.098,.975,.417,.027,.036,.021,C.darkWood);
            }
            bead(mall,x,.872,.424,.103,.084,.05,ivory);
            bead(mall,x,.91,.466,.043,.029,.023,C.darkWood);
            for(let k=-2;k<=2;k++){
              const tint=k%2?ivory:color;
              box(mall,x+k*.33,2.07,.34,.33,.105,.78,tint).rotation.x=.31;
              bead(mall,x+k*.33,1.94,.68,.17,.134,.08,tint);
            }
          }
        }
      }
      box(mall,0,3.5,-.05,2.97,7.0,.58,sea,.17);
      for(const s of sides){
        box(mall,s*.63,3.56,.23,1.18,6.88,.09,sky,.045);
        box(mall,s*.60,1.29,.34,1.16,2.5,.15,'#306275');
        box(mall,s*.60,1.34,.44,1.03,2.33,.075,'#92d9db');
        box(mall,s*.18,1.09,.525,.086,.68,.11,gold,.042);
      }
      for(const y of [2.58,4.5,5.63,6.78])box(mall,0,y,.29,2.76,.12,.09,ivory);
      box(mall,0,2.68,.53,3.23,.25,1.72,'#40999c',.1);
      box(mall,0,2.77,.56,3.3,.12,1.75,ivory,.043);
      for(let j=-4;j<=4;j++)bead(mall,.33*j,2.6,1.355,.092,.092,.086,butter);
      box(mall,0,6.8,-3.45,10.5,.32,7.15,ivory,.12);
      box(mall,0,7.02,-3.45,10.16,.17,6.8,sea,.08);
      box(mall,0,7.11,-3.45,9.87,.08,6.51,'#99d1cd');
      for(const s of sides)for(let i=-2;i<=2;i++){
        bead(mall,s*3.42,7.27,-3.59+i*.91,.6,.51,.6,i%2?C.leaf:C.lightLeaf);
      }
      const cloud=group(mall,0,7.61,-1);
      cloud.rotation.x=-.23;
      bead(cloud,.97,.58,-.17,.91,.91,.39,gold);
      for(const s of sides)bead(cloud,s*1.22,0,0,.74,.67,.52,ivory);
      bead(cloud,-.18,.44,0,1.0,1.04,.61,ivory);
      box(cloud,0,-.12,.162,2.64,1.11,.91,ivory,.45);
      for(const s of sides){
        bead(cloud,s*.46,.117,.63,.087,.125,.077,sea);
        bead(cloud,s*.75,-.12,.627,.136,.073,.032,C.pink);
        twig(cloud,[0,-.259,.626],[s*.18,-.157,.626],.035,.033,sea);
      }

      // Keep the cars level as the wheel turns. Only the rim and twelve
      // gondolas move, the ticket towers and pavilion stay batched.
      const park=piece(world,parkX,.1,front,'parkGate');
      solid(parkX,front-3.56,10.06,7.12);
      cover(park,parkX,front-3.56,10.1,7.12,10.72);
      box(park,0,.078,-3.48,10.07,.15,6.98,'#e4ac82',.071);
      const hub=piece(park,-1.37,5.64,-5.13),cabins=[];
      const rim=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z];
      for(const side of sides){
        for(const s of sides)twig(park,[-1.37+2.31*s,.14,-5.13+side*1.02],[-1.37,5.64,-5.13+side*.64],.18,.12,sea);
        for(let i=0;i<36;i++){
          const a=i*pi/18;
          twig(hub,rim(a,4,side*.31),rim(a+pi/18,4,side*.31),.098,.098,side<0?red:rose);
          bead(hub,...rim(a,4,.45),.095,.095,.095,ivory);
        }
      }
      for(let i=0;i<12;i++){
        const a=i*pi/6,col=colors[i%6];
        twig(hub,[0,0,0],rim(a,4,0),.071,.047,ivory);
        twig(hub,rim(a,4,.43),rim(a,4,-.43),.081,.081,gold);
        const car=piece(hub,...rim(a,4,0));
        cabins.push(car);
        box(car,0,-.5,.025,.94,.86,.77,col,.18);
        for(const s of sides)box(car,0,-.398,s*.403,.74,.39,.047,'#c6edf1',.02);
        box(car,0,-.099,0,1.02,.13,.86,col,.06);
        bead(car,0,-.748,.4,.091,.09,.046,ivory);
      }
      for(const [z,r,c] of [[0,.85,red],[.87,.74,gold],[.98,.50,ivory]])cyl(hub,0,0,z,r,r,z?.15:1.72,c,20).rotation.x=pi/2;
      const carousel=group(park,3.17,0,-3.58);
      cyl(carousel,0,.32,0,1.64,1.67,.41,rose,20);
      for(let i=0;i<8;i++){
        const a=i*pi/4;
        cyl(carousel,1.18*Math.sin(a),1.66,1.18*Math.cos(a),.064,.066,2.29,ivory,7);
        bead(carousel,1.18*Math.sin(a),1.33,1.18*Math.cos(a),.26,.28,.36,colors[i%6]);
      }
      cyl(carousel,0,3.49,0,.06,2,1.62,rose,16);
      for(let i=0;i<16;i++){
        const a=i*pi/8;
        bead(carousel,1.81*Math.sin(a),2.64,1.81*Math.cos(a),.39,.25,.39,i%2?ivory:gold);
      }
      for(const side of sides){
        const tower=group(park,side*2.47,0,-.91);
        cyl(tower,0,1.61,0,.89,.99,3.18,ivory);
        for(const y of [.31,2.91,3.18])cyl(tower,0,y,0,1.02,1.02,.21,gold);
        cyl(tower,0,4.22,0,.07,1.15,2.04,side<0?sky:rose);
        bead(tower,0,5.34,0,.18,.18,.18,gold);
        box(tower,0,1.56,.93,1.01,1.25,.12,sea,.059);
        box(tower,0,.99,1.07,1.21,.13,.61,rose,.05);
        for(let i=0;i<6;i++){
          const x=side*(3.44+i*.28);
          box(park,x,.68,-.28,.135,1.26,.11,i%2?ivory:aqua);
          bead(park,x,1.34,-.28,.109,.108,.109,gold);
        }
      }
      for(let i=-6;i<=6;i++){
        const a=i*.174;
        const x=Math.sin(a)*2.51,y=1.53+Math.cos(a)*2.35;
        box(park,x,y,-.35,.467,.65,.69,i%2?rose:red,.043).rotation.z=-a;
        bead(park,x,y,.012,.103,.103,.086,butter);
      }
      for(const side of sides){
        cyl(park,side*1.56,1.53,-.33,.15,.19,3.05,rose);
        for(let j=0;j<4;j++)cyl(park,side*1.56,.18+j*.66,-.33,.197,.21,.135,ivory);
      }
      return (time,still)=>{
        if(still)return;
        hub.rotation.z=time*.12;
        for(const car of cabins)car.rotation.z=-hub.rotation.z;
      };
    }
    const turnWheel=north?northStreet():null;

    // Portraits are shared by walking neighbours and counter staff. Hair,
    // scarves, hats and aprons distinguish the silhouettes even at a distance.
    function portrait(p,kind,tint) {
      const grandma=kind==='neighbor', child=kind==='child', hair=grandma?'#aaa097':child?'#6b402b':C.hair;
      bead(p,0,.03,-.058,.368,.377,.328,hair);
      oval(p,0,-.021,.041,.327,.32,.294,C.skin);
      eyes(p,.002,.319,.123,.041);
      for (const s of sides) {
        bead(p,.309*s,-.04,.036,.055,.078,.06,C.skin);
        bead(p,.216*s,-.079,.251,.063,.038,.021,'#e89678').rotation.y=s*.57;
        twig(p,[0,-.139,.308],[s*.065,-.112,.312],.009,.013,'#a85840',6);
        bead(p,s*.144,(grandma || child) ? .232 : .15,.19,.189,.10,.108,hair).rotation.z=s*-.39;
        if (child) {
          bead(p,s*.316,.074,-.079,.15,.18,.15,hair);
          bead(p,s*.321,.184,.018,.082,.07,.082,butter);
        }
        if (grandma) {
          const rim=group(p,.128*s,0,.331);
          rim.rotation.y=s*.32;
          for (let i=0;i<10;i++) {
            const pt=a=>[.109*Math.cos(a),.094*Math.sin(a),0];
            twig(rim,pt(i*pi/5),pt((i+1)*pi/5),.012,.012,C.darkWood,5);
          }
        }
      }
      if (grandma) {
        bead(p,0,.27,-.25,.25,.21,.18,hair);
        box(p,0,.015,.363,.058,.022,.02,C.darkWood);
      } else if (kind==='bakery') {
        cyl(p,0,.29,-.018,.368,.369,.16,chalk);
        for (let i=-1;i<=1;i++) bead(p,i*.19,.418-Math.abs(i)*.06,0,.202,.20,.30,chalk);
      } else if (!child) {
        const straw=kind==='grain' || kind==='shopper';
        const color=straw?'#e2b458':tint;
        bead(p,0,.254,-.022,.396,.234,.386,color);
        cyl(p,0,.233,-.014,.396,.397,.068,straw?berry:chalk);
        if (kind==='postman') {
          bead(p,0,.218,.248,.344,.041,.235,denim);
          box(p,0,.318,.34,.136,.09,.018,butter);
        } else if (straw) cyl(p,0,.198,0,.51,.54,.06,color,16);
        else bead(p,.188,.433,.03,.084,.089,.09,chalk);
      }
    }

    function vendor(p,kind,tint) {
      const q=group(p,-.15,0,-.068);
      for (const s of sides) {
        cyl(q,.138*s,.40,0,.117,.10,.79,C.darkWood,8);
        twig(q,[s*.237,1.22,0],[s*.39,1.075,.20],.119,.086,tint);
        bead(q,s*.39,1.06,.24,.094,.09,.113,C.skin);
      }
      bead(q,0,.99,0,.34,.48,.235,tint);
      box(q,0,1.03,.20,.39,.45,.063,C.cream,.03);
      for (const s of sides) twig(q,[s*.15,1.35,.097],[s*.17,1.12,.228],.033,.037,C.cream);
      const head=group(q,0,1.67,.04);
      head.rotation.set(-.075,.18,.065);
      portrait(head,kind,tint);
    }

    function loaf(p,x,y,z) {
      bead(p,x,y,z,.34,.142,.156,'#d58538');
      for (let i=-1;i<=1;i++) {
        bead(p,x+i*.143,y+.106-Math.abs(i)*.012,z+.06,.03,.03,.086,'#ffe8ac').rotation.y=.43;
      }
    }
    function bottle(p,x,y,z,tint) {
      cyl(p,x,y+.17,z,.107,.112,.34,chalk);
      cyl(p,x,y+.38,z,.062,.107,.09,chalk);
      cyl(p,x,y+.45,z,.065,.065,.081,chalk);
      cyl(p,x,y+.50,z,.081,.081,.052,tint);
      cyl(p,x,y+.19,z,.114,.114,.115,tint);
    }
    function apple(p,x,y,z,c) {
      bead(p,x,y,z,.162,.158,.157,c);
      twig(p,[x,y+.10,z],[x+.027,y+.217,z],.018,.013,C.edge,5);
      leaf(p,x+.013,y+.155,z,.168,.092,-1.3,1.07,C.deepLeaf);
    }
    function bream(p,x,y,z,c) {
      bead(p,x,y,z,.279,.114,.139,c);
      const fin=cyl(p,x+.292,y,z,.124,.019,.178,c,4);
      fin.rotation.z=-pi/2; fin.scale.x*=.42;
      for (const i of [-1,0,1]) bead(p,x+.063*i,y+.086,z,.013,.024,.082,chalk);
      bead(p,x-.165,y+.085,z+.024,.032,.03,.033,C.ink);
    }
    function wheat(p,x,y,z,tilt) {
      const q=group(p,x,y,z); q.rotation.z=tilt;
      twig(q,[0,0,0],[0,.46,0],.018,.014,C.reed,5);
      for (let i=0;i<6;i++) {
        const side=i%2?1:-1;
        bead(q,.046*side,.16+i*.056,0,.044,.083,.031,'#edac38').rotation.z=-side*.66;
      }
    }
    // The emblem and the raised canopy inherit the counter's pick ID.
    function sign(p,id,tint) {
      const badge=group(p,1.00,2.12,.075);
      badge.rotation.x=-.32;
      for (const [z,r,c] of [[0,.451,C.edge],[.047,.412,tint],[.078,.36,chalk]]) {
        cyl(badge,0,0,z,r,r,.06,c,20).rotation.x=pi/2;
      }
      const icon=group(badge,0,0,.12);
      if (id==='bakery') {
        icon.rotation.set(.61,0,.30,'ZXY'); loaf(icon,0,0,0);
      } else if (id==='dairy') bottle(icon,0,-.26,0,denim);
      else if (id==='grain') for (const s of sides) wheat(icon,0,-.24,0,s*.43);
      else if (id==='fruit') {
        icon.scale.setScalar(1.45); apple(icon,0,-.036,0,berry);
      } else if (id==='fish') {
        icon.rotation.x=pi/2; bream(icon,-.03,0,0,denim);
      }
    }
    function shop(id,x,z,tint,trim) {
      const p=piece(world,x,floor,z,id), roof=piece(p,0,0,0);
      // Separate the canvas from the face line. Viewed from the street, the
      // sellers, their hands and the food are in front of the scalloped hem.
      for (const s of sides) {
        box(roof,s*1.369,1.26,-.80,.119,2.52,.13,C.oak);
        twig(roof,[s*1.37,1.71,-.80],[s*1.37,2.37,-.23],.053,.047,C.honey);
        box(roof,s*1.37,1.52,-.80,.15,.09,.16,trim);
      }
      box(roof,0,2.35,-.80,2.79,.11,.13,C.honey);
      for (let i=-4;i<=4;i++) {
        const c=i%2?trim:tint;
        box(roof,i*.35,2.56,-.83,.35,.095,1.33,c).rotation.x=.21;
        box(roof,i*.35,2.37,-.172,.35,.132,.062,c);
        bead(roof,i*.35,2.318,-.173,.177,.119,.038,c);
      }
      cover(roof,x,z-.61,3.18,1.87,2.91,1.71);
      box(p,0,.47,.65,2.88,.93,.884,C.honey,.032);
      for (let i=-4;i<=4;i++) box(p,i*.31,.461,1.10,.30,.77,.039,i%2?C.lightWood:C.plank);
      box(p,0,.914,.65,3.00,.133,1.02,id==='fish'?C.tile:C.lightWood,.031);
      box(p,0,.78,1.138,2.82,.169,.036,tint);
      box(p,0,.19,1.134,2.86,.076,.043,C.edge);
      for (let i=-3;i<=3;i++) {
        const pennon=cyl(p,i*.36,.63,1.157,.119,.002,.155,i%2?trim:tint,4);
        pennon.scale.z*=.13;
      }
      vendor(p,id,tint);
      sign(roof,id,tint);
      solid(x,z+.16,3.0,2.02);
      spots[id]={stand:[x,z+1.74],yaw:pi,anchor:[x,1.21,z+.71]};
      return p;
    }
    const bakery=shop('bakery',14.95,-9.88,'#ce684a','#ffdea4');
    const dairy=shop('dairy',19,-9.88,'#6cabc7','#eef3db');
    const grain=shop('grain',23.05,-9.88,'#d5973f','#ffdf82');
    const fruit=shop('fruit',14.95,-3.47,'#80a449','#e7ee91');
    const fish=shop('fish',23.05,-3.47,'#38878e','#a7dfdb');
    for (const x of [-.95,0,.95]) {
      const tray=group(bakery,x,1.016,.65);
      box(tray,0,0,0,.89,.076,.86,C.edge,.028);
      box(tray,0,.044,0,.815,.024,.794,'#f8dfab');
      if (x<0) {
        for (const i of [-1,0,1]) {
          const bread=group(tray,i*.221,.185,0);
          bread.rotation.y=1.45; bread.scale.set(1.16,.91,.76);
          loaf(bread,0,0,0);
        }
      } else if (x===0) {
        for (const s of sides) loaf(tray,0,.18,s*.182);
        loaf(tray,0,.36,0);
      } else for (const i of sides) for (const j of sides) {
        bead(tray,i*.19,.18,j*.193,.166,.14,.17,'#d99854');
        bead(tray,i*.19,.303,j*.193,.092,.062,.09,chalk);
        bead(tray,i*.19,.356,j*.193,.047,.05,.046,berry);
      }
    }
    const churn=group(dairy,-.987,.988,.624);
    cyl(churn,0,.25,0,.263,.274,.5,'#a1bcb6');
    cyl(churn,0,.566,0,.159,.263,.139,C.tile);
    cyl(churn,0,.65,0,.185,.18,.066,denim);
    box(dairy,1.043,1.043,.65,.559,.12,.837,C.straw,.042);
    for (const s of sides) {
      box(churn,s*.267,.418,0,.119,.084,.086,C.metal,.027);
      for (let i=-1;i<=1;i++) bead(dairy,1.043+.124*s,1.208,.65+.24*i,.096,.134,.094,i?chalk:C.linen);
      for (let i=-2;i<=2;i++) bottle(dairy,i*.257,.984,.65+s*.174,s===1?denim:berry);
    }
    for (let i=-1;i<=1;i++) {
      const sack=group(grain,i*.89,.982,.64);
      cyl(sack,0,.22,0,.38,.276,.44,i?C.straw:'#dba86f');
      cyl(sack,0,.425,0,.403,.38,.089,C.linen);
      cyl(sack,0,.171,0,.333,.32,.079,i?C.jade:berry);
      bead(sack,0,.46,0,.361,.141,.36,[butter,chalk,'#ac5443'][i+1]);
      for (let j=0;j<11;j++) {
        const a=j*2.4, r=Math.sqrt(j)*.091;
        bead(sack,Math.sin(a)*r,.593-r*r*.74,Math.cos(a)*r,.038,.027,.051,[C.gold,chalk,'#824032'][i+1]);
      }
      if (i===0) {
        bead(sack,.17,.61,0,.134,.042,.09,C.honey);
        twig(sack,[.21,.614,0],[.41,.86,-.07],.038,.044,C.edge);
      }
      const bin=crate(fruit,i*.915,.976,.65,.845,.82);
      if (i===0) {
        for (const s of sides) for (const t of sides) bead(bin,s*.18,.327,t*.182,.192,.144,.146,'#ffcc3f').rotation.y=s*.31;
        bead(bin,0,.509,0,.211,.151,.151,'#ffe253').rotation.y=.32;
        leaf(bin,0,.608,0,.205,.109,.99,1.26,C.leaf);
      } else {
        for (const s of sides) for (const t of sides) apple(bin,s*.183,.33,t*.182,i<0?berry:'#9eb843');
        apple(bin,0,.545,0,i<0?'#ea6150':'#b7ca5b');
      }
      const ice=group(fish,i*.909,1.024,.65);
      box(ice,0,0,0,.874,.12,.858,denim,.025);
      box(ice,0,.069,0,.818,.047,.797,'#c8e8e4');
      for (const s of sides) {
        bream(ice,-.042,.198,s*.182,i===0?'#db7865':s===1?denim:'#69a2ae');
        box(ice,s*.325,.142,-s*.324,.117,.106,.122,chalk).rotation.y=.42;
      }
    }
    for (const i of [-1,0,1]) wheat(grain,-1.19+i*.062,1.35,.36,i*.26);

    // A shorter handcart, deliberately open at the back. Xiaoman stands in
    // the empty seller's place and looks out over her own basket of produce.
    const fair=piece(world,19,floor,-2.85,'fair');
    box(fair,0,.52,0,2.36,.59,.89,C.plank,.04);
    box(fair,0,.839,0,2.54,.104,1.04,C.lightWood,.037);
    for (let i=-4;i<=4;i++) {
      const x=i*.241, c=i%2?chalk:'#efb49d';
      box(fair,x,.901,0,.241,.021,1.056,c);
      box(fair,x,.739,.524,.241,.304,.026,c);
    }
    for (const s of sides) {
      const x=s*1.21;
      cyl(fair,x,.337,.03,.337,.337,.133,C.edge,14).rotation.z=pi/2;
      cyl(fair,s*1.287,.337,.03,.235,.235,.04,C.straw,14).rotation.z=pi/2;
      cyl(fair,x,.74,-.416,.053,.063,1.47,C.honey);
      bead(fair,x,1.498,-.416,.094,.102,.094,C.gold);
      basket(fair,s*.71,.906,0,.94);
      for (const i of sides) apple(fair,s*.71+i*.124,1.268,0,s<0?C.red:'#9db54b');
    }
    const sun=group(fair,0,.639,.587);
    sun.rotation.x=pi/2;
    flower(sun,0,0,0,.32,'#ffda64');
    box(fair,0,.99,.032,.592,.15,.408,C.jade,.044);
    for (let i=-1;i<=1;i++) cyl(fair,i*.144,1.08,.1,.066,.066,.036,C.gold);
    solid(19,-2.85,2.63,1.074);
    spots.fair={stand:[19,-3.86],yaw:0,anchor:[19,1.15,-2.81]};

    // Two neighbouring cottages. The front walls and roof lift together, leaving
    // a fully furnished floor at lawn height, with a 2.06-wide doorway.
    function cottage(x,kids) {
      const id=kids?'duoduoHome':'neighborHome';
      const z=5.58, inside=piece(world,x,0,z,id), shell=piece(world,x,0,z,id);
      spots[id]={stand:[x,z+.82],yaw:kids?pi:-2.02,anchor:[x,2.86,z+1.72]};
      const roof=kids?'#4e8789':'#bc5741', tile=kids?'#72a7a3':'#df7959';
      const trim=kids?'#dea046':'#88a875', walls=kids?'#fce6ad':'#ffe2c3';
      cover(shell,x,z,4.91,3.43,3.67);
      solid(x,z-1.46,4.62,.17);
      for (let i=-3;i<=3;i++) box(inside,0,.102,i*.421,4.49,.021,.407,i%2?'#ebc683':'#f6d799');
      box(inside,0,.118,.54,2.42,.009,1.48,trim);
      box(inside,0,.126,.54,2.24,.007,1.29,kids?'#85beb8':'#f1ac8d');
      for (const i of [-1,0,1]) box(inside,i*.65,.132,.54,.269,.004,.269,C.cream).rotation.y=pi/4;
      const back=piece(world,x,0,z,id);
      cover(back,x,z-1.34,4.58,.41,2.51);
      box(back,0,1.26,-1.46,4.58,2.34,.17,walls);
      box(back,0,1.56,-1.34,1.75,1.15,.087,C.edge);
      box(back,0,1.56,-1.28,1.57,1.00,.06,'#b9dee0');
      box(back,0,1.56,-1.22,1.59,.069,.073,chalk);
      box(back,0,1.56,-1.22,.077,1,.073,chalk);
      box(back,0,2.456,-1.46,4.66,.124,.25,C.oak);
      box(back,0,.266,-1.364,4.56,.31,.119,C.honey);
      for (const s of sides) {
        solid(x+s*2.215,z,.17,3.02);
        solid(x+s*1.655,z+1.531,1.25,.46);
        box(shell,s*2.215,1.26,0,.17,2.34,3.02,walls);
        box(shell,s*2.31,1.53,.10,.04,1.10,1.57,trim);
        box(shell,s*2.35,1.53,.10,.051,.91,1.30,'#fdf1be');
        box(shell,s*2.39,1.53,.10,.04,.91,.08,C.oak);
        box(shell,s*2.39,1.53,.10,.04,.08,1.31,C.oak);
        box(shell,s*1.65,1.26,1.46,1.23,2.34,.18,walls);
        for (const dx of [1.04,2.23]) box(shell,dx*s,1.28,1.562,.129,2.34,.145,C.oak);
        box(shell,s*1.64,1.47,1.58,1.011,1.07,.095,trim,.043);
        box(shell,s*1.64,1.47,1.64,.839,.90,.064,'#ffefa7');
        box(shell,s*1.64,1.47,1.674,.076,.91,.059,C.honey);
        box(shell,s*1.64,1.47,1.674,.85,.066,.059,C.honey);
        box(shell,s*1.64,.943,1.74,1.11,.236,.328,trim,.027);
        for (const i of [-1,0,1]) {
          rosette(shell,s*1.64+i*.302,1.034,1.75,.267,C.leaf,4);
          flower(shell,s*1.64+i*.302,1.198,1.87,.124,i?chalk:berry);
        }
        box(back,s*.83,1.54,-1.18,.291,1.25,.149,tile,.046).rotation.z=s*.074;
        box(inside,s*2.208,.307,0,.162,.407,2.78,walls);
        box(inside,s*2.208,.525,0,.196,.061,2.78,C.oak);
        // Shingle courses follow the slope. The fascia also frames the gable.
        const pitch=group(shell,s*1.285,2.99,0);
        pitch.rotation.z=-s*.389;
        box(pitch,0,0,0,2.81,.19,3.79,roof,.032);
        for (let j=-2;j<=2;j++) {
          box(pitch,j*.54,.105,0,.499,.082,3.77,j%2?tile:roof,.032);
        }
        box(pitch,0,.012,1.93,2.87,.183,.112,C.cream,.036);
      }
      box(shell,0,2.37,1.55,4.70,.225,.23,C.honey);
      for (let j=0;j<9;j++) {
        const w=4.64-j*.499;
        for (const s of sides) box(shell,0,2.50+j*.104,s*1.45,w,.109,.179,walls);
      }
      box(shell,0,3.589,0,.236,.193,3.99,roof,.051);
      const chimney=kids?1.43:-1.49;
      box(shell,chimney,3.25,-.82,.46,1.11,.542,'#ba7759');
      box(shell,chimney,3.82,-.82,.57,.15,.65,C.cream,.027);
      cyl(shell,0,2.862,1.57,.333,.333,.13,trim,18).rotation.x=pi/2;
      cyl(shell,0,2.862,1.65,.24,.24,.067,'#ffefb5',18).rotation.x=pi/2;
      for (const angle of [0,pi/2]) box(shell,0,2.862,1.7,.05,.524,.055,trim).rotation.z=angle;
      // A reading chair, a low shelf, and a different collection in each room.
      box(inside,-1.43,.424,-.84,.99,.46,.91,trim,.104);
      box(inside,-1.43,.787,-1.144,1.01,1.09,.289,trim,.107);
      box(inside,-1.43,.696,-.79,.857,.143,.69,C.cream,.072);
      box(inside,-1.43,.959,-.95,.58,.432,.162,tile,.067).rotation.z=.19;
      box(inside,1.31,.44,-.932,1.41,.64,.65,C.honey,.023);
      box(inside,1.31,.49,-.596,1.23,.355,.061,C.lightWood,.023);
      bead(inside,1.31,.49,-.553,.079,.052,.047,roof);
      box(inside,1.31,.769,-.932,1.54,.09,.77,C.lightWood,.035);
      for (let i=0;i<5;i++) box(inside,.812+i*.139,1.014,-.963,.123,.4+.109*Math.sin(i),.317,[roof,trim,mint,berry,denim][i]);
      if (kids) {
        box(inside,1.75,.944,-.91,.26,.259,.25,berry);
        cyl(inside,1.75,1.194,-.91,.012,.207,.264,butter,4);
      } else {
        cyl(inside,1.74,.962,-.91,.193,.137,.30,tile);
        rosette(inside,1.74,1.05,-.91,.49,C.deepLeaf);
      }
      solid(x-1.43,z-.84,1.04,1.01);
      solid(x+1.31,z-.932,1.54,.77);
      for (let i=0;i<4;i++) box(green,x,.102,7.39+i*.492,1.48,.029,.457,stone[i],.013);
    }
    cottage(16.10,false);
    cottage(22.04,true);

    // Shared pedestrian paths meet the zebra crossings and leave openings
    // between the pickets for the two front gardens and the dog run.
    for (const z of [9.35,14.55]) {
      for (let i=0;i<15;i++) box(green,12.98+i*.811,.10,z,.78,.023,1.29,stone[(i*3)%4]);
    }
    for (let i=0;i<6;i++) box(green,19.03,.105,1.46+i*.837,1.16,.026,.789,stone[i%4]);
    function pickets(x,z,w,color) {
      const n=Math.round(w/.302);
      solid(x,z,w,.128,.17);
      for (const y of [.28,.568]) box(green,x,y,z,w,.098,.091,C.lightWood);
      for (let i=0;i<n;i++) {
        const u=x+((i+.5)/n-.5)*w;
        box(green,u,.454,z+.059,.192,.693,.082,color);
        cyl(green,u,.85,z+.059,.013,.132,.125,color,4).rotation.y=pi/4;
      }
    }
    function border(x,z,w) {
      solid(x,z,w,.62,.14);
      box(green,x,.204,z,w,.214,.599,C.honey,.05);
      const n=Math.floor(w/.293);
      for (let j=0;j<n;j++) {
        const u=x+((j+.5)/n-.5)*w;
        rosette(green,u,.295,z,.417,C.leaf,5);
        flower(green,u,.531+.056*(j%3),z+.074,.137,[berry,butter,chalk,C.pink][j%4]);
      }
    }
    for (const x of [16.10,22.04]) {
      for (const s of sides) pickets(x+s*1.817,8.318,1.61,C.cream);
      border(x,3.46,3.98);
    }
    pickets(16.52,16.36,4.88,C.cream);
    pickets(21.99,16.36,2.68,C.cream);
    border(15.54,15.92,2.43);
    border(23.78,10.87,1.93);
    // Street-corner letter box and the shaded garden bench.
    const mail=piece(world,14.39,0,8.493,'postOffice');
    spots.postOffice={stand:[14.39,9.38],yaw:pi,anchor:[14.39,1.22,8.71]};
    cyl(mail,0,.639,0,.069,.086,1.11,C.edge);
    box(mail,0,1.21,0,.609,.444,.444,berry,.097);
    box(mail,0,1.29,.229,.43,.064,.029,C.darkWood);
    box(mail,0,1.12,.231,.201,.112,.022,chalk);
    solid(14.39,8.49,.61,.445);
    const benchZ=cycling?11.84:10.99;
    const bench=piece(world,15.26,0,benchZ,'bench');
    spots.bench={stand:[15.26,benchZ+.97],yaw:pi,anchor:[15.26,.74,benchZ+.05]};
    for (const s of sides) {
      for (const z of [-.217,.217]) box(bench,s*.91,.35,z,.123,.51,.108,C.jade);
      box(bench,s*.91,.76,-.219,.118,.923,.094,C.jade);
    }
    for (let i=-1;i<=1;i++) {
      box(bench,0,.598,i*.226,2.33,.084,.194,C.lightWood,.022);
      box(bench,0,.969+i*.163,-.16,2.325,.133,.078,C.plank,.022);
    }
    solid(15.26,benchZ,2.33,.66);
    for(const s of sides){
      const page=group(bench,s*.18,.70,.07);page.rotation.z=s*.18;
      box(page,0,0,0,.365,.06,.426,berry,.018);
      box(page,0,.05,0,.344,.06,.394,chalk);
      for(const v of [-.09,0,.09])box(page,0,.084,v,.232,.009,.022,denim);
    }
    // The kennel has a matching little tiled roof and a refillable bowl.
    const kennel=group(green,17.61,.091,12.46);
    box(kennel,0,.467,0,1.25,.934,1.19,C.lightWood,.036);
    box(kennel,0,.334,.602,.63,.669,.033,C.darkWood,.014);
    cyl(kennel,0,.632,.607,.316,.316,.046,C.darkWood,14).rotation.x=pi/2;
    for (const s of sides) box(kennel,.35*s,1.009,0,.872,.117,1.488,berry,.025).rotation.z=-s*.405;
    for (let i=0;i<3;i++) box(kennel,0,.98+i*.064,0,.88-i*.253,.077,1.20,C.lightWood);
    solid(17.61,12.46,1.32,1.23);
    cyl(green,18.74,.175,13.25,.257,.31,.16,denim);
    cyl(green,18.74,.258,13.25,.205,.218,.014,C.metal);
    const water=piece(world,18.74,.274,13.25);
    cyl(water,0,0,0,.219,.215,.015,'#8fdade',16);
    water.visible=false;
    solid(18.74,13.25,.56,.56,.12);
    // Chalk in the play yard is flat. Children and pets can cross it freely.
    const chalkCourt=piece(world,0,0,0,'chalk');
    spots.chalk={stand:[21.79,13.71],yaw:pi,anchor:[21.79,.13,12.44]};
    pavingFlower(chalkCourt,21.79,12.44,1.16,'#d8837c');
    for (let i=0;i<9;i++) {
      const a=i*tau/9;
      const petal=box(chalkCourt,21.79+1.51*Math.sin(a),.106,12.44+1.51*Math.cos(a),.27,.024,.27,[chalk,butter,mint][i%3]);
      petal.rotation.y=a+pi/4;
    }

    // Fixed, unobstructed shortcut landings also work while a resident is
    // walking beside a fence. Proximity and taps track the live center.
    const landings={neighbor:[19,9.35],child:[21.82,9.35],postman:[11.08,1.44],puppy:[16.2,13.71]};
    function walker(id,stops,speed,height,yaw,wait) {
      const [x,z]=stops[0], root=piece(world,x,floor,z,id);
      root.rotation.y=yaw;
      const a={id,root,stops,speed,height,wait,next:1,path:[],detours:0,
        phase:walkers.length*1.43,gait:0,legs:[],arms:[]};
      walkers.push(a);
      if (id) {
        residents.set(id,a);
        a.spot=spots[id]={stand:landings[id],center:root.position,yaw:pi,anchor:[x,height,z]};
      }
      return a;
    }
    function person(id,tint,stops,speed,scale,yaw,wait,kind=id||'shopper') {
      const a=walker(id,stops,speed,floor+1.63*scale,yaw,wait);
      const p=a.root, coat=kind==='neighbor' || kind==='child';
      p.scale.setScalar(scale);
      const torso=a.torso=piece(p,0,0,0);
      torso.rotation.x=kind==='neighbor'?.095:0;
      bead(torso,0,1.007,0,.306,.429,.219,tint);
      cyl(torso,0,.839,0,.254,coat?.364:.303,coat?.51:.319,tint);
      cyl(torso,0,1.327,0,.127,.149,.198,C.skin,9);
      for (const s of sides) {
        const leg=piece(p,s*.131,.708,0);
        a.legs.push(leg);
        cyl(leg,0,-.29,0,.112,.081,.59,coat?'#845c58':'#415c62',8);
        bead(leg,0,-.612,.051,.114,.101,.176,kind==='child'?berry:C.darkWood);
        const arm=piece(torso,s*.251,1.227,.004);
        a.arms.push(arm);
        twig(arm,[0,0,0],[s*.121,-.446,.076],.111,.084,tint);
        bead(arm,s*.122,-.468,.096,.088,.107,.096,C.skin);
        bead(torso,.079*s,1.276,.137,.117,.044,.112,chalk).rotation.z=s*.37;
      }
      portrait(group(torso,0,1.641,.029),kind,tint);
      if (kind==='postman') {
        twig(torso,[-.219,1.298,.109],[.294,.787,.21],.044,.049,C.edge);
        box(torso,.212,.757,.206,.414,.354,.19,C.oak,.046);
        box(torso,.214,.828,.294,.41,.177,.057,C.lightWood,.023);
        box(torso,.201,.778,.329,.067,.063,.027,butter);
        a.letter=piece(a.arms[0],-.074,-.424,.203);
        box(a.letter,0,0,0,.367,.226,.039,chalk,.018);
        for (const s of sides) twig(a.letter,[s*.173,.102,.022],[0,-.03,.024],.011,.011,C.jade,5);
        bead(a.letter,0,-.026,.027,.036,.037,.012,berry);
      } else if (kind==='shopper') {
        basket(a.arms[1],.156,-.986,.109,.80);
        apple(a.arms[1],.297,-.651,.109,C.red);
      } else if (kind==='child') {
        box(torso,0,.993,-.231,.522,.568,.262,butter,.094);
        for (const s of sides) twig(torso,[.178*s,1.33,-.10],[.214*s,.932,.176],.043,.042,butter);
        bead(torso,0,1.204,.198,.089,.081,.047,berry);
      } else {
        for (let i=0;i<3;i++) bead(torso,0,.86+i*.129,.236,.03,.03,.027,butter);
        bead(torso,0,1.254,.178,.105,.092,.075,'#a8cdba');
      }
      return a;
    }
    // Keep the post route between the doors and the bench clear for riders.
    person('neighbor','#ab7285',cycling?[[15.76,8.04],[15.68,7.72],[16.13,7.86]]:
      [[15.79,9.44],[14.31,9.33],[16.13,7.86],[16.48,9.77],[15.12,10.07]],.66,.98,.51,1.84);
    const friend=person('child','#ec805c',cycling?[[21.64,8.06],[22.07,7.76],[21.94,8.25]]:
      [[21.61,10.27],[22.07,7.76],[23.16,9.49],[21.92,12.16],[20.17,11.19]],1.33,.821,-.37,.76);
    const postRoute=rideOnly?[[10.22,6.96],[11.82,6.3],[10.49,4.24]]:[[11.52,9.27],[13.84,9.34],[10.49,9.63]];
    const postman=person('postman','#438877',[[11.53,3.22],...postRoute,
      [10.5,-5.95],[11.64,-7.26],[11.56,-.29]],1.092,1.04,.26,.12);
    person(null,'#9c718b',[[16.6,-6.16],[21.9,-6.51],[22.12,-7.64],[17.04,-6.14],
      [16.99,-.85],[20.86,-.74],[20.96,-5.53]],.83,1.01,1.31,.54);

    const byBowl=[18.78,13.94];
    const puppy=walker('puppy',[[17.1,13.64],[15.23,12.57],[14.65,14.57],[18.18,15.25],
      [19.77,14.25],byBowl],1.51,.855,-.85,.24);
    const dog=piece(puppy.root,0,0,0), fur='#c98142';
    bead(dog,0,.409,0,.241,.244,.463,chalk);
    bead(dog,.085,.468,-.122,.177,.191,.27,fur);
    cyl(dog,0,.605,.252,.172,.217,.084,berry,10);
    bead(dog,0,.572,.465,.054,.065,.039,butter);
    const muzzle=piece(dog,0,.807,.293);
    bead(muzzle,0,0,0,.313,.278,.28,chalk);
    bead(muzzle,-.14,.049,.083,.184,.22,.189,fur);
    for (const s of sides) {
      bead(muzzle,.284*s,-.004,-.026,.108,.239,.133,fur).rotation.z=.37*s;
      const legs=piece(puppy.root,0,.331,0);
      puppy.legs.push(legs);
      for (const side of sides) {
        const x=.133*side,z=.238*s*side;
        cyl(legs,x,-.096,z,.088,.073,.234,side<0?fur:chalk,7);
        bead(legs,x,-.212,z+.031,.082,.072,.113,chalk);
      }
    }
    eyes(muzzle,.021,.256,.112,.048);
    bead(muzzle,0,-.079,.233,.147,.11,.108,chalk);
    bead(muzzle,0,-.03,.334,.072,.053,.037,C.ink);
    bead(muzzle,0,-.177,.259,.055,.076,.041,C.pink);
    const toys=[berry,denim].map((color,i)=>{
      const toy=piece(muzzle,0,-.217,.386);
      toy.name=i?'blueBall':'redBall';
      bead(toy,0,0,0,.154,.154,.154,color);
      bead(toy,-.052,.029,.138,.038,.038,.031,chalk);
      return toy;
    });
    const tail=piece(dog,0,.429,-.354);
    twig(tail,[0,0,0],[0,.274,-.215],.053,.091,fur);
    bead(tail,0,.273,-.215,.097,.131,.11,chalk);
    const puppyHead=new T.Vector3();
    function trackPuppy() {
      muzzle.localToWorld(puppyHead.set(0,0,0)).toArray(puppy.spot.anchor);
    }
    trackPuppy();

    // Two tiny ducklings waddle alongside the street, out of the shop queues.
    for (const i of [0,1]) {
      const x=10.38+i*.81;
      const bird=walker(null,[[x,12.53+i*.63],[x,15.85],[x,10.26],[x,13.33]],.66-i*.06,.52,.16,.29+i*.83);
      const p=bird.root;
      bead(p,0,.241,0,.173,.159,.242,butter);
      bead(p,0,.471,.103,.172,.18,.175,butter);
      eyes(p,.483,.25,.079,.029);
      bead(p,0,.411,.267,.102,.039,.088,'#e58837');
      for (const s of sides) {
        bead(p,s*.144,.253,-.021,.055,.081,.136,chalk);
        bead(p,s*.093,.057,.041,.069,.052,.107,'#e58837');
      }
    }

    // The player and walkers use the same padded footprints. Waypoints are
    // destinations only. Compute a route once per leg, never per animation tick.
    function advance(a,dt) {
      const p=a.root.position;
      if (!a.path.length) {
        a.wait-=dt;
        if (a.wait>0) return 0;
        const home=a===puppy && water.visible;
        const end=home?byBowl:a.stops[a.next];
        if (!home) a.next=(a.next+1)%a.stops.length;
        a.path=findPath([p.x,p.z],end) || [];
        a.wait=.79+(a.next*1.873+a.speed)%2.19;
        a.detours=0;
        if (!a.path.length) return 0;
      }
      const [x,z]=a.path[0],dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz);
      if (len<.0001) { a.path.shift(); return 0; }
      const yaw=Math.atan2(dx,dz);
      a.root.rotation.y=approachAngle(a.root.rotation.y,yaw,1-Math.exp(-dt*8));
      const alignment=Math.max(0,Math.cos(yaw-a.root.rotation.y));
      const stride=a.speed*dt*(.49+.51*a.gait)*alignment;
      const step=Math.min(len,stride*Math.min(1,.42+len*2.1));
      const nx=p.x+step*dx/len, nz=p.z+step*dz/len;
      for (let i=-1;i<walkers.length;i++) {
        const b=walkers[i];
        if (b===a) continue;
        const other=b?b.root.position:girl.position;
        const radius=(a.height<.6 || b?.height<.6) ? .44 : .78;
        const gap=(nx-other.x)**2+(nz-other.z)**2;
        if (gap<radius*radius && gap<(p.x-other.x)**2+(p.z-other.z)**2) {
          if (a.detours++>=2 || !passAround(a,other,radius)) {
            a.path.length=0; a.wait=.61;
          }
          return 0;
        }
      }
      p.x=nx; p.z=nz;
      if (step===len) a.path.shift();
      if (a.spot) {
        a.spot.anchor[0]=nx; a.spot.anchor[2]=nz;
      }
      return step;
    }
    // Leave the street together. When the yard comes into view, Duoduo is
    // waiting by the flower border with a clear path to either game.
    const streetStops=friend.stops,streetLanding=friend.spot.stand;
    const playStops=[[-5.18,5.36],[-7.54,5.26],[-7.55,8.05],[-7.56,5.25]];
    let invited=false,played=false;
    function meetInYard(atYard){
      friend.stops=atYard?playStops:streetStops;
      friend.spot.stand=atYard?[-5.74,4.39]:streetLanding;
      const [x,z]=friend.stops[0];
      friend.root.position.set(x,floor,z);
      friend.spot.anchor[0]=x;friend.spot.anchor[2]=z;
      friend.wait=1.1;friend.path.length=0;friend.next=1;
    }
    // Borrow the resident's existing model for the scene. Keep their route paused
    // and put them back at the same waypoint when Xiaoman leaves the room.
    const campus=window.makeCampus?.({T,C,world,piece,group,box,cyl,twig,bead,flower,tree,solid,spots,cover,apple,bottle,girl,camera,cycling});
    if(campus){
      person(null,mint,[[40.4,-2.19],[42.05,1.72],[43.61,-.53],[45.12,-2.43]],.95,.806,-.26,.72,'child');
      person(null,denim,[[44.55,12.96],[43.72,11.61],[40.04,11.91],[38.01,13.61]],1.37,.776,-1.22,1.39,'child');
      person(null,berry,[[38.82,13.39],[40.31,13.75],[43.36,13.16]],1.13,.79,1.24,.86,'child');
      person(null,'#b27ba4',[[47.66,3.87],[45.67,6.84],[43.47,4.97],[46.78,1.38]],.83,.99,-.57,1.7,'teacher');
    }
    const umbrella=piece(world,27.88,.16,9.35);
    umbrella.name='yellowUmbrella';
    cyl(umbrella,0,1.54,0,.026,.026,1.77,C.edge);
    cyl(umbrella,0,2.43,0,.093,1.17,.51,butter,12);
    bead(umbrella,0,2.72,0,.078,.103,.078,C.honey);
    for(let i=0;i<12;i++){
      const angle=i*pi/6;
      twig(umbrella,[0,2.703,0],[1.17*Math.sin(angle),2.18,1.17*Math.cos(angle)],.014,.012,C.honey,5);
    }
    let hostChoice,visit=null,away=false,guest=false,companion=false;
    function updateVisit(room,target){
      if(visit&&target===visit.person.id)return false;
      const id=room==='neighborHome'?'neighbor':room==='home'?(guest?'child':['neighbor','child'][hostChoice]):
        room==='duoduoHome'&&!away||room==='library'&&(away||companion)||room==='bridge'&&companion||
        room==='track'||room==='kitePark'?'child':null;
      if(!visit&&!id||visit&&visit.room===room&&visit.person.id===id)return false;
      if(visit){
        const {person,position,yaw}=visit;
        person.root.position.copy(position);person.root.rotation.y=yaw;
        person.spot.anchor=[position.x,person.height,position.z];
        visit=null;
      }
      if(id){
        const person=residents.get(id),p=person.root.position;
        visit={room,person,position:p.clone(),yaw:person.root.rotation.y};
        if(room==='home')p.set(-2.68,houseFloor,.48);
        else if(room==='neighborHome')p.set(15.08,floor,5.99);
        else if(room==='duoduoHome')p.set(21.12,floor,6.12);
        else p.set(girl.position.x+(room==='bridge'?.84:1.12),floor,girl.position.z-.1);
        person.root.rotation.y=Math.atan2(girl.position.x-p.x,girl.position.z-p.z);
        person.spot.anchor=[p.x,p.y-floor+person.height,p.z];
      }
      return true;
    }
    function step(dt,time,still,target,room) {
      let moved=updateVisit(room,target);
      umbrella.visible=room==='bridge'&&companion;
      campus?.step(time,still);
      turnWheel?.(time,still);
      if(invited && friend.stops===streetStops && girl.position.x<2 && target!=='child'&&visit?.person!==friend)meetInYard(true);
      for (const a of walkers) {
        const engaged=a.id && (target===a.id||visit?.person===a), p=a.root.position;
        const resting=a===puppy && water.visible && !engaged && Math.hypot(p.x-byBowl[0],p.z-byBowl[1])<.02;
        const travel=still || (rideOnly&&(a===friend||a.id==='neighbor')) || engaged || resting?0:advance(a,dt);
        if (travel && a.id) moved=true;
        if (engaged && Math.hypot(p.x-girl.position.x,p.z-girl.position.z)<2.1) {
          const yaw=Math.atan2(girl.position.x-p.x,girl.position.z-p.z);
          a.root.rotation.y=still?yaw:approachAngle(a.root.rotation.y,yaw,1-Math.exp(-dt*7));
        }
        a.gait=still?0:a.gait+((travel>.00001?1:0)-a.gait)*(1-Math.exp(-dt*13));
        a.phase=(a.phase+travel*tau/(a===puppy?.65:a.height<.6?.41:1.18*a.root.scale.x))%tau;
        const swing=Math.sin(a.phase)*a.gait, lift=Math.abs(swing);
        if (a===puppy) {
          if (resting) {
            const yaw=Math.atan2(water.position.x-p.x,water.position.z-p.z);
            a.root.rotation.y=still?yaw:approachAngle(a.root.rotation.y,yaw,1-Math.exp(-dt*6));
          }
          for (let i=0;i<2;i++) a.legs[i].position.set(0,.331+.063*Math.max(0,sides[i]*swing),sides[i]*swing*.087);
          tail.rotation.z=still?0:Math.sin(time*(engaged?12:7))*(engaged?.78:.43);
          muzzle.rotation.z=still?0:engaged?.19:.04*swing;
          muzzle.rotation.x=resting?.48:still?0:.079*Math.sin(time*3.8);
          dog.position.y=resting?-.105:.036*lift;
          trackPuppy();
        } else if (!a.legs.length) {
          p.y=floor+.036*lift;
          a.root.rotation.z=swing*.18;
        } else {
          a.torso.position.y=.031*lift;
          for (let i=0;i<2;i++) {
            a.legs[i].rotation.x=.377*swing*sides[i];
            a.arms[i].rotation.x=-.335*swing*sides[i]-(a===postman && !i?.57:.11);
          }
          a.arms[1].rotation.z=engaged && !still?.91+.16*Math.sin(time*5):0;
          if(a===friend&&friend.stops===playStops&&played&&!still){
            a.arms[1].rotation.z=1.7+.28*Math.sin(6*time);
          }
          a.root.rotation.z=.033*swing;
        }
      }
      return moved;
    }

    // Approach the current location from the incoming side. The target holds
    // through arrival and conversation, then resumes its walk on redirection.
    function approach(id) {
      const a=residents.get(id), {x,z}=a.root.position, center=[x,z], start=feet();
      const path=findPath(start,center);
      if (!path) return false;
      const from=path.at(-2) || start, radius=a===puppy?.86:.98;
      const angle=Math.atan2(from[0]-x,from[1]-z);
      // Prefer side by side on screen so both faces stay in view.
      const m=camera.matrixWorld.elements;
      const side=Math.atan2(m[0],m[2])+((from[0]-x)*m[0]+(from[1]-z)*m[2]<0?pi:0);
      for (const yaw of [side,angle,angle+pi/4,angle-pi/4,side+pi,angle+pi/2,angle-pi/2,angle+pi]) {
        const end=[x+radius*Math.sin(yaw),z+radius*Math.cos(yaw)];
        if (!walkable(end) || !clearLine(center,end)) continue;
        if (yaw===side && !clearLine(from,end)) continue;
        if (walkers.some(b=>b!==a && Math.hypot(end[0]-b.root.position.x,end[1]-b.root.position.z)<.62)) continue;
        let route;
        if (clearLine(from,end)) { path[path.length-1]=end; route=path; }
        else route=findPath(start,end);
        if (!route) continue;
        a.spot.yaw=yaw+pi;
        return begin(id,end,route);
      }
      return false;
    }
    function touch(project,x,y,rect) {
      let selected=null, limit=18;
      for (const id of residents.keys()) {
        const at=project(id);
        if (!at) continue;
        const gap=Math.hypot((x-at.x)*rect.width,(y-at.y)*rect.height);
        if (gap<limit) { selected=id; limit=gap; }
      }
      return selected;
    }
    function update(life,state) {
      campus?.update(state);
      const j=state?.journal;
      toys.forEach((toy,i)=>toy.visible=j?.ball===i+1);
      away=!!j&&state.day%2===0&&!j.daily.guest&&!j.daily.visit&&j.umbrella!==3;
      guest=!!j?.daily.guest;
      companion=!!j&&j.umbrella>0&&j.umbrella<4;
      hostChoice=life?.outings?.host;
      invited=!!life?.friend;played=!!life?.played;
      if(!invited && friend.stops===playStops)meetInYard(false);
      postman.letter.visible=!life || life.letter==='post';
      const helped=!!life?.helped;
      if (water.visible!==helped) {
        water.visible=helped;
        puppy.path.length=0;
        puppy.wait=0;
      }
    }
    // Test the line from Xiaoman to the orthographic camera against each
    // foreground piece. This also opens a cottage as she enters its doorway.
    function reveal() {
      const {x,z}=girl.position, m=camera.matrixWorld.elements;
      const dx=m[8]/m[9], dz=m[10]/m[9];
      let changed=campus?.reveal()||false;
      for (const c of cutaways) {
        const x0=(c.x-c.w-.24-x)/(dx || 1e-8), x1=(c.x+c.w+.24-x)/(dx || 1e-8);
        const z0=(c.z-c.d-.24-z)/(dz || 1e-8), z1=(c.z+c.d+.24-z)/(dz || 1e-8);
        const near=Math.max(0,c.base-2,Math.min(x0,x1),Math.min(z0,z1));
        const far=Math.min(c.h-.46,Math.max(x0,x1),Math.max(z0,z1));
        const visible=near>far || camera.top>=9.5&&!!spots[c.root.userData.place]?.gate;
        if (c.treeScale) {
          const scale=c.treeScale*(visible?1:.29);
          if (c.root.scale.x!==scale) { c.root.scale.setScalar(scale); changed=true; }
        } else if (visible!==c.root.visible) { c.root.visible=visible; changed=true; }
      }
      return changed;
    }
    return {blocks,spots,residents,step,approach,touch,update,reveal,campus};
  };
}());
