// Houses use the same units, static mesh batches and picking as the rest of town.
// The roof and outer walls lift together. Nothing in a shell owns movable furniture.
(() => {
  'use strict';
  window.makeGardenHomes=function({world,C,piece,group,box,cyl,twig,oval,flower,star,potPlant,rug,
    flowerBox,dormerWindow,relative,pitchedRoof,low}){
    const pi=Math.PI,cream='#fff1d6',white='#fff7e6',oak='#885537',gold='#f9bb52',
      sage='#448c78',glass='#79b3bd',leaf='#6da35b',rose='#de7277',blue='#4269a3';
    const palettes={
      start:['#815236','#ae7551','#efc078','#f7e6c5','#e3b977'],
      mint:['#245b5b','#42867a','#80b9a1','#b4ddbc','#f9e1b6'],
      peach:['#a34339','#d76948','#f59d63','#efac87','#ffe1ae'],
      sky:['#354677','#536ba2','#8e9ed1','#c1b9df','#fce5cc'],
      honey:['#854333','#b96342','#e18e50','#ffd898','#ffe3ba']
    };
    const ground=[],lights=[];
    function panes(p,x,y,z,col,w=1.53,h=1.54,shutters=true){
      const s=group(p,x,y,z);
      box(s,0,0,.035,w+.27,h+.28,.13,white,.044);
      box(s,0,0,.106,w+.094,h+.096,.043,col);
      box(s,0,0,.137,w,h,.03,glass);
      for(const i of [-1,1]){
        box(s,.23*i*w,.23,.168,.052,h*.52,.018,'#c2e5da').rotation.z=-.46;
        if(shutters){
          box(s,i*(w/2+.34),0,.096,.34,h+.1,.091,col,.027);
          for(let j=0;j<5;j++)box(s,i*(w/2+.34),(j-2)*.24,.15,.25,.075,.06,sage,.015);
        }
      }
      box(s,0,0,.183,.083,h,.07,cream);
      box(s,0,.12,.19,w,.09,.059,cream);
      box(s,0,h/2+.161,.09,w+.43,.117,.29,C.lightWood,.02);
      box(s,0,-h/2-.125,.138,w+.37,.105,.36,white,.018);
    }
    function stripes(p,x,y,z,w,col){
      const n=9;
      for(let i=0;i<n;i++){
        const xx=x+(i-4)*w/n,tint=i%2?white:col;
        box(p,xx,y,z+.38,w/n+.007,.107,.85,tint,.018).rotation.x=.31;
        oval(p,xx,y-.14,z+.77,w/n*.51,.16,.059,tint,true);
      }
    }
    const entrancePlan=HomeLayout.entry,doorways=[];
    // The double doors are separate baked pivots. The central pet opening
    // remains clear when they are closed. The cutaway uses the same sill.
    function splitBase(p,y,z,w,h,d,c){
      const half=entrancePlan.half,side=w/2-half;
      for(const sign of [-1,1])box(p,sign*(half+side/2),y,z,side,h,d,c);
      if(y+h/2>2.72)box(p,0,(y+h/2+2.72)/2,z,w-side*2,y+h/2-2.72,d,c);
    }
    function entrance(p,z,col,pets,moving=false){
      const entry=group(p,0,0,z);
      const half=pets?entrancePlan.half:.87;
      if(pets){
        box(entry,0,1.52,-1.53,half*2,2.44,.07,'#594131');
        box(entry,0,.251,-.65,half*2,.165,1.83,oak);
      }
      box(entry,0,2.738,.145,half*2+.29,.185,.318,white,.041);
      box(entry,0,2.853,.15,half*2+.43,.085,.37,col,.036);
      const hinges=[];
      for(const sign of [-1,1]){
        box(entry,sign*(half+.035),1.526,.108,.156,2.445,.275,cream,.031);
        box(entry,sign*(half+.047),.516,.128,.209,.474,.314,white,.024);
        const wing=moving?piece(p,sign*half,0,z+.118):group(entry,sign*half,0,.118);
        hinges.push(wing);
        const w=half-.011,center=-sign*w/2;
        box(wing,center,1.914,0,w,1.474,.134,col,.025);
        box(wing,center,1.994,.078,w-.23,.962,.063,cream,.035);
        box(wing,center,1.997,.121,w-.337,.846,.034,glass,.019);
        box(wing,center,1.996,.152,.044,.864,.03,cream);
        box(wing,center,1.997,.153,w-.336,.048,.03,cream);
        const panel=pets?w-.482:w;
        box(wing,-sign*panel/2,.762,0,panel,.886,.134,col);
        box(wing,-sign*panel/2,.749,.078,panel-.154,.635,.059,oak,.04);
        box(wing,-sign*panel/2,.749,.117,panel-.24,.548,.036,col,.021);
        if(pets){
          box(wing,-sign*(w-.235),1.189,.091,.482,.102,.086,cream,.015);
          box(wing,-sign*(w-.49),.755,.091,.083,.921,.09,cream,.012);
          box(wing,-sign*(w-.35),1.292,.088,.142,.197,.091,cream,.02).rotation.z=-sign*.314;
        }
        oval(wing,-sign*(w-.174),1.392,.187,.077,.077,.082,gold);
        const x=sign*(half+.236);
        box(entry,x,2.323,.162,.12,.108,.384,oak);
        cyl(entry,x,2.151,.32,.126,.133,.306,'#ffdc88',8);
        cyl(entry,x,2.347,.32,.063,.195,.131,col,8);
        cyl(entry,x,1.965,.32,.141,.092,.082,col,8);
      }
      if(moving)doorways.push(hinges);
      for(let i=0;i<2;i++)box(entry,0,.166+.091*i,.608-.183*i,half*2+.38-.21*i,.135,1.157-.407*i,i?C.honey:C.stone,.051);
    }
    function chimney(p,x,z,y){
      box(p,x,y,z,.83,2.48,.77,'#c36c57',.048);
      for(let i=0;i<5;i++)box(p,x+(i%2?.147:-.15),y+.876-i*.25,z+.39,.322,.122,.043,'#ea9a6a');
      box(p,x,y+1.24,z,1.071,.19,1.012,cream,.03);
      box(p,x,y+1.354,z,.83,.054,.752,oak);
    }
    function walls(p,w,d,h,pal,upper){
      const [dark,mid,,accent,base]=pal;
      const z=d/2;
      const pets=w>10;
      if(pets)splitBase(p,h/2+.11,0,w,h-.22,d,base);
      else box(p,0,h/2+.11,0,w,h-.22,d,base,.047);
      if(upper)box(p,0,4.64,0,w+.061,2.92,d+.061,accent,.06);
      for(const y of upper?[.38,3.19,6.04]:[.38,h-.09]){
        if(pets&&y<1){
          splitBase(p,y,0,w+.214,.197,d+.17,C.edge);
          splitBase(p,y+.134,0,w+.251,.078,d+.211,C.honey);continue;
        }
        box(p,0,y,0,w+.214,.197,d+.17,y<1?C.edge:white,.03);
        box(p,0,y+.134,0,w+.251,.078,d+.211,y<1?C.honey:mid);
      }
      for(const sign of [-1,1]){
        const end=group(p,sign*(w/2+.041),0,0);
        end.rotation.y=sign*pi/2;
        for(const x of [-z+.08,z-.08])box(end,x,h/2,0,.244,h,.22,white,.025);
        for(const x of upper?[-4.37,0,4.37]:[-1.865,1.865]){
          panes(end,x,1.826,.015,dark,1.486,1.35,upper);
          if(upper)panes(end,x,4.61,.048,dark,1.486,1.35);
        }
      }
      const rear=group(p,0,0,-z-.045);rear.rotation.y=pi;
      for(const x of upper?[-3.66,0,3.66]:[-2,2]){
        panes(rear,x,1.81,0,dark);
        if(upper)panes(rear,x,4.603,0,dark);
      }
      entrance(p,z,dark,pets,pets&&upper);
    }
    function balcony(p,x,y,z,w,col){
      box(p,x,y,z+.53,w,.191,1.28,C.honey,.038);
      for(let i=0;i<=12;i++)box(p,x-w/2+.082+(w-.164)*i/12,y+.473,z+1.091,.071,.82,.076,white);
      for(const i of [-1,1])box(p,x+i*(w/2-.082),y+.899,z+.51,.093,.098,1.24,col);
      box(p,x,y+.899,z+1.091,w+.068,.098,.122,col);
      flowerBox(p,x,y+.387,z+1.153,w*.81);
    }
    function peak(p,x,z,width,depth,height,pal,y=6.13){
      const g=group(p,x,y,z);
      box(g,0,.343,0,width,.791,depth,cream);
      pitchedRoof(group(g,0,.716,0),width/2,height,depth,6,pal);
      dormerWindow(g,0,.962,depth/2+.051,.559);
      flowerBox(g,0,.151,depth/2+.067,width*.76);
      return g;
    }
    function buildShell(key){
      const pal=palettes[key], [dark,mid,pale]=pal;
      const p=piece(outside),z=6.77;
      walls(p,11.34,13.54,6.14,pal,true);
      const roof=group(p,0,6.197,0);
      if(key==='start'){
        roof.rotation.y=pi/2;pitchedRoof(roof,6.77,2.43,11.49,12,pal);
        for(const x of [-3.51,0,3.51])panes(p,x,4.59,z+.022,dark,1.73,1.51);
      }else if(key==='mint'){
        roof.rotation.y=pi/2;
        pitchedRoof(roof,6.77,2.8,11.49,12,pal);
        for(const s of [-1,1])peak(p,s*3.476,5.224,3.719,3.655,1.704,pal);
        chimney(p,-4.09,-1.952,8.387);
        for(const x of [-5.221,-1.689,1.689,5.221]){
          box(p,x,1.731,z+1.052,.174,2.89,.174,white,.027);
          box(p,x,.659,z+1.052,.271,.733,.263,mid,.023);
          for(const s of [-1,1])if(Math.abs(x+.63*s)<5.6)
            twig(p,[x,2.401,z+1.052],[x+.605*s,3.013,z+1.052],.063,.063,white);
        }
        for(let i=-13;i<=13;i++)box(p,i*.402,3.148,z+.63,.408,.133,1.637,i%2?pale:mid,.019).rotation.x=.149;
        box(p,0,3.01,z+1.406,10.977,.13,.121,cream);
      }else if(key==='peach'){
        pitchedRoof(roof,5.684,2.932,13.649,12,pal);
        chimney(p,2.829,-3.503,8.14);
        peak(p,2.891,5.318,3.46,3.47,1.606,pal);
        const tower=piece(p,-3.349,0,z+.071);
        cyl(tower,0,4.462,0,1.61,1.61,8.17,'#ffd29f',10);
        for(const h of [.56,3.239,5.988,8.14])cyl(tower,0,h,0,1.731,1.731,.181,cream,10);
        for(const h of [1.842,4.649]){
          panes(tower,0,h,1.531,dark,1.296,1.52,false);
          flowerBox(tower,0,h-.823,1.663,1.593);
          for(const s of [-1,1]){
            const side=group(tower);side.rotation.y=s*pi*.4;
            panes(side,0,h,1.532,dark,1.131,1.49,false);
          }
        }
        for(let i=0;i<7;i++)cyl(tower,0,8.44+i*.36,0,1.72-.256*i,2.011-.256*i,.427,i%2?dark:mid,10);
        oval(tower,0,10.919,0,.161,.212,.161,gold);
        for(const [r,d,c] of [[.806,1.56,dark],[.71,1.63,gold],[.636,1.682,white]])
          cyl(tower,0,7.077,d,r,r,.09,c,36).rotation.x=pi/2;
        for(let i=0;i<12;i++)oval(tower,.536*Math.cos(i*pi/6),7.077+.536*Math.sin(i*pi/6),1.743,.04,.04,.023,oak,true);
        if(window.townClimate){
          for(const [period,len] of [[720,0.34],[60,0.47]] ){
            const hand=piece(tower,0,7.077,1.754+(period===60?.018:0));
            hand.userData.townHand=period;
            twig(hand,[0,0,0],[0,len,0],0.04760000000000001,0.024139999999999998,period===60?'#c24029':'#125a5b');
          }
        }else for(const [x,y] of [[-.32,.157],[.326,.32]])twig(tower,[0,7.077,1.754],[x,7.077+y,1.754],.049,.023,dark);
      }else{
        roof.rotation.y=pi/2;
        pitchedRoof(roof,6.77,2.52,11.54,12,pal);
        const peakRoom=peak(p,0,5.209,4.202,3.93,2.29,pal);
        for(const x of [-1.177,1.177])star(peakRoom,x,.927,2.054,.224,gold);
        const dome=group(p,3.193,7.787,-.497);
        cyl(dome,0,.565,0,1.943,1.943,1.913,cream,24);
        oval(dome,0,1.512,0,2.03,1.955,2.03,blue);
        for(const y of [1.268,1.512,1.747])cyl(dome,0,y,0,2.053,2.053,.082,gold,32);
        for(let i=0;i<12;i++){
          const spoke=group(dome);spoke.rotation.y=i*pi/6;
          star(spoke,0,1.03,1.965,.19,gold);
          twig(spoke,[0,1.75,2.029],[0,2.729,1.626],.031,.031,pale);
          twig(spoke,[0,2.729,1.626],[0,3.473,0],.031,.031,pale);
        }
        const telescope=group(dome,0,2.871,.989);telescope.rotation.x=1.012;telescope.rotation.z=.325;
        cyl(telescope,0,.856,0,.402,.332,2.318,dark,18);
        cyl(telescope,0,1.943,0,.494,.494,.421,gold,18);
        cyl(telescope,0,2.16,0,.401,.401,.034,glass,18);
        for(const x of [-3.84,-2.14])for(let i=0;i<3;i++)
          box(roof,1.97+i*1.427,.14+2.52*(1-(1.97+i*1.427)/6.77)+.223,x,1.378,.068,1.481,glass,.025).rotation.z=-.357;
        for(let i=-5;i<=5;i++)star(p,i*.912,5.87-.143*Math.cos(i),z+.231,.113+(i%2===0?.052:0),gold);
      }
      for(const s of [-1,1]){
        if(s===-1&&key==='peach')continue;
        const x=s*3.488;
        const lit=piece(p);lights.push(lit);
        for(const y of [1.779,4.737]){
          box(lit,x,y,z+.197,1.93,1.46,.005,'#ffd477');
          panes(p,x,y,z+.04,dark,1.934,1.465);
          flowerBox(p,x,y-.861,z+.276,2.215);
          if(y>3||key!=='mint')stripes(p,x,y+.962,z+.167,2.702,key==='sky'?blue:s===-1?rose:mid);
        }
      }
      panes(p,0,4.608,z+.045,dark,1.719,1.684,false);
      balcony(p,0,3.23,z+.092,2.948,dark);
      return p;
    }
    // The upper-storey cutaway keeps the front door in its street position
    // even when a particular plan has a deeply recessed entrance.
    function makePorch(p,key,back){
      const col=palettes[key][0],z=2.714,d=z-back;
      const bay=group(p,-6.344,0,0);
      splitBase(bay,1.46,z-d/2,2.7,2.89,d,cream);
      entrance(bay,z,col,true);
      box(bay,0,2.978,z-d/2,2.931,.139,d+.261,oak,.04);
      box(bay,0,3.078,z-d/2,2.952,.132,d+.293,col,.048);
      for(const i of [-1,1])box(bay,i*1.314,1.547,z,.109,2.82,.126,col);
      flowerBox(bay,0,3.238,z-.124,2.434);
    }
    const outside=piece(world,entrancePlan.x,0,entrancePlan.z-6.77,'frontDoor');
    // The cutaway keeps the lower facade in place when seen from above.
    const foundation=piece(world,-6.344,0,-4.056);
    walls(foundation,11.34,13.54,3.02,palettes.mint,false);
    for(const x of [-3.48,3.48]){
      panes(foundation,x,1.78,6.8,sage,1.934,1.392);
      flowerBox(foundation,x,.918,7.023,2.215);
    }
    const supports=piece(foundation);
    box(supports,0,4.515,-3.61,11.01,2.86,6.21,'#f1d5a8');
    box(supports,0,5.856,-3.61,11.19,.158,6.35,cream);
    // A pitched canopy, two glazed panels and the front eaves below the deck.
    const canopies={};
    for(const [id,pal] of Object.entries(palettes)){
      if(id==='honey')continue;
      const slope=canopies[id]=piece(supports,0,5.88,-.47);
      slope.rotation.x=.346;
      for(let i=0;i<14;i++){
        box(slope,0,0,i*.568+.282,11.53,.138,.579,pal[i%2]);
        box(slope,0,.102,i*.568+.518,11.58,.063,.089,pal[2]);
      }
      for(const x of [-3.22,3.22]){
        box(slope,x,.197,3.99,2.633,.123,3.448,cream,.046);
        for(const i of [-1,1])for(const j of [-1,1])box(slope,x+i*.603,.273,3.99+j*.797,1.136,.058,1.509,glass);
      }
      for(const x of [-5.72,5.72])box(slope,x,.079,3.962,.131,.179,8.0,cream);
    }
    const shells=Object.fromEntries(Object.keys(window.Household.names).map(k=>[k,buildShell(k)]));
    // The cottage has its own door, residents, floor and solid furniture.
    const px=-22.87,pz=-3.96;
    const cottage=piece(world,px,0,pz,'parentsDoor');
    walls(cottage,8.14,7.52,3.25,palettes.honey,false);
    const roof=group(cottage,0,3.267,0);roof.rotation.y=pi/2;
    pitchedRoof(roof,3.786,2.033,8.213,8,palettes.honey);
    peak(cottage,0,2.576,2.927,3.088,1.255,palettes.honey,3.176);
    chimney(cottage,2.477,-1.038,4.874);
    const cottageLight=piece(cottage);lights.push(cottageLight);
    for(const x of [-2.637,2.637]){
      box(cottageLight,x,1.813,3.933,1.405,1.438,.005,'#ffd477');
      panes(cottage,x,1.813,3.777,oak,1.408,1.44);
      stripes(cottage,x,2.74,3.876,2.27,rose);
      flowerBox(cottage,x,.842,3.993,2.005);
    }
    const room=piece(world,px,0,pz),back=piece(room);
    const parentBounds=[px-4.05,pz-3.74,px+4.05,pz+3.74];
    const block=(x,z,w,d)=>ground.push([px+x,pz+z,w,d]);
    box(room,0,.192,0,8.08,.212,7.46,C.edge);
    for(let i=0;i<16;i++)box(room,0,.314,(i-7.5)*.466,8.07,.052,.458,i%2?'#e5bc91':'#d7a87b');
    box(back,0,1.734,-3.652,8.074,2.827,.164,'#ffe5b9');
    block(0,-3.652,8.074,.16);
    for(const s of [-1,1]){
      box(room,3.949*s,.641,0,.143,.604,7.449,cream);
      box(room,3.949*s,.966,0,.18,.058,7.46,C.honey);
      block(3.949*s,0,.14,7.449);
      panes(back,2.278*s,1.962,-3.569,oak,1.646,1.469);
      potPlant(room,3.38*s,low,3.157,1.19,rose);
      block(3.38*s,3.157,.527,.527);
    }
    const familyBed=piece(room,0,0,0,'parentsBed');
    box(familyBed,-2.391,.57,-1.892,2.546,.49,2.894,C.oak,.07);
    box(familyBed,-2.391,.89,-1.892,2.533,.268,2.906,cream,.104);
    box(familyBed,-2.391,1.053,-1.486,2.557,.192,2.151,'#e8927e',.081);
    for(const x of [-2.986,-1.836])box(familyBed,x,1.104,-2.919,.987,.221,.613,white,.102);
    for(let i=0;i<5;i++)flower(familyBed,-3.348+i*.481,1.151,-2.097,.125,cream);
    block(-2.391,-1.892,2.555,2.91);
    const familyCounter=piece(room,0,0,0,'parentsSink');
    box(familyCounter,2.019,.815,-2.968,3.457,.957,1.082,sage,.068);
    box(familyCounter,2.019,1.313,-2.968,3.498,.121,1.138,cream,.023);
    for(let i=0;i<4;i++){
      const x=.783+.83*i;
      box(familyCounter,x,.816,-2.415,.751,.759,.063,'#a3cdb2',.03);
      oval(familyCounter,x,1.06,-2.363,.058,.058,.055,gold,true);
    }
    potPlant(familyCounter,3.254,1.38,-2.953,.806,rose);
    cyl(familyCounter,1.194,1.523,-2.969,.351,.306,.325,rose);
    cyl(familyCounter,1.194,1.714,-2.969,.296,.364,.077,cream);
    oval(familyCounter,1.194,1.798,-2.969,.094,.073,.094,C.oak,true);
    block(2.019,-2.968,3.498,1.138);
    rug(room,0,low+.006,1.87,4.957,2.687,'#d08c54',cream);
    const familySofa=piece(room,0,0,0,'parentsSeat');
    box(familySofa,-2.011,.633,2.29,2.483,.592,.939,sage,.142);
    box(familySofa,-2.011,1.031,1.846,2.505,.843,.281,sage,.124);
    for(const x of [-2.566,-1.448]){
      box(familySofa,x,.93,2.312,1.053,.217,.722,'#add6bd',.091);
      box(familySofa,x,1.191,2.134,.579,.476,.224,cream,.068).rotation.z=.193;
    }
    block(-2.011,2.277,2.49,1.08);
    const familyTable=piece(room,0,0,0,'parentsTable');
    cyl(familyTable,1.863,.633,1.895,.113,.292,.59,C.oak);
    cyl(familyTable,1.863,.962,1.895,.841,.841,.118,C.honey,24);
    for(const x of [1.537,2.117])cyl(familyTable,x,1.131,1.863,.127,.091,.216,white);
    block(1.863,1.895,1.498,1.498);
    for(const sign of [-1,1])block(sign*2.485,3.713,3.154,.094);
    // A wash bowl and tap distinguish the kitchen sink from the tea table.
    cyl(familyCounter,2.305,1.407,-2.814,.459,.42,.103,white,24);
    cyl(familyCounter,2.305,1.463,-2.814,.369,.368,.023,glass,24);
    twig(familyCounter,[2.305,1.34,-3.316],[2.305,1.93,-3.316],.039,.04,gold);
    twig(familyCounter,[2.305,1.93,-3.316],[2.305,1.93,-2.965],.04,.04,gold);
    const residents=piece(world);
    const mom=relative(residents,true,px-1.26,low,pz+.575,.416);
    const dad=relative(residents,false,px+1.625,low,pz-.653,-.41);

    const spots={
      parentsBed:{floor:1,stand:[px-2.4,pz+.095],anchor:[px-2.391,1.12,pz-1.89],yaw:0,
        bed:{x:px-2.391,y:1.153,z:pz-1.892,yaw:0}},
      parentsSeat:{floor:1,stand:[px-2.011,pz+1.225],anchor:[px-2.011,1.02,pz+2.29],yaw:0,
        seat:{x:px-2.011,y:1.035,z:pz+2.52,yaw:0}},
      parentsTable:{floor:1,stand:[px+.675,pz+1.89],anchor:[px+1.86,1.09,pz+1.89],yaw:pi/2,
        thing:{kind:'tea',node:familyTable}},
      parentsSink:{floor:1,stand:[px+2.305,pz-1.938],anchor:[px+2.305,1.43,pz-2.814],yaw:pi,
        thing:{kind:'sink',node:familyCounter,x:px+2.305,y:1.458,z:pz-2.814,yaw:0}},
      frontDoor:{stand:[entrancePlan.x,1.90],anchor:[-6.34,1.71,2.98],yaw:pi},
      gardenEntry:{stand:[entrancePlan.x,4.92],anchor:[entrancePlan.x,.34,4.92],yaw:pi},
      parentsDoor:{stand:[px,pz+2.707],anchor:[px,1.83,pz+3.957],yaw:pi},
      parentsGarden:{stand:[px,2.193],anchor:[px,.29,2.193],yaw:pi},
      mom:{floor:1,stand:[px-.43,pz+1.298],yaw:-2.286,anchor:[px-1.26,low+1.58,pz+.575]},
      dad:{floor:1,stand:[px+.69,pz+.093],yaw:2.31,anchor:[px+1.625,low+1.62,pz-.653]}
    };
    // Keep the skipping squares and football pitch clear. The western walk
    // joins the paving by the well, so the two gardens share a continuous path.
    const garden=piece(world);
    function path(x,z,dx,dz,n,w,d){
      for(let i=0;i<n;i++)box(garden,x+i*dx,.108,z+i*dz,w,.058,d,i%3?'#f3d7ac':'#edc898',.027);
    }
    const pathX=entrancePlan.x;
    path(pathX,4.01,0,.481,15,2.249,.44);
    // The same two steps remain when the facade lifts.
    const landing=piece(world);
    for(let j=0;j<2;j++)box(landing,pathX,.166+j*.091,3.53-j*.517,2.74-j*.21,.135,.59,j?C.honey:C.stone,.036);
    for(const s of [-1,1]){
      box(landing,pathX+s*1.176,.421,3.183,.134,.244,1.163,cream,.027);
      box(landing,pathX+s*1.176,.57,3.183,.158,.076,1.211,oak,.026);
    }
    // Two low ribbons of blooms leave both the path and the games accessible.
    for(const s of [-1,1]){
      const x=pathX+s*1.432;
      for(let i=0;i<13;i++){
        const z=6.078+i*.321;
        oval(garden,x,.192,z,.256,.16,.226,i%2?sage:leaf,true);
        flower(garden,x,.343,z,.167,[cream,rose,'#c9a4d4',gold][i%4]);
      }
      ground.push([pathX+s*2.421,4.442,1.818,.536,.064]);
      ground.push([x,8.064,.43,4.18,.052]);
      for(let i=0;i<4;i++){
        const x=pathX+s*(1.8+.415*i);
        oval(garden,x,.275,4.442,.324,.328,.288,leaf,true);
        flower(garden,x,.571,4.478,.185,i%2?cream:rose);
      }
    }
    path(px,1.093,0,.539,6,1.643,.493);
    path(px+1.251,3.24,.592,0,15,.544,1.195);
    function border(x,z,w){
      for(const y of [.378,.702])box(garden,x,y,z,w,.086,.08,cream);
      const n=Math.ceil(w/.43);
      for(let i=0;i<n;i++){
        const xx=x+(i-(n-1)/2)*w/n;
        box(garden,xx,.493,z,.225,.735,.085,white,.024);
        cyl(garden,xx,.915,z,.015,.15,.148,white,4).rotation.y=pi/4;
        oval(garden,xx,.241,z+.202,.293,.217,.258,i%2?sage:leaf,true);
        flower(garden,xx,.421,z+.278,.144,[rose,cream,gold][i%3]);
      }
      ground.push([x,z,w,.116,.1]);
    }
    for(const s of [-1,1]){
      border(px+2.668*s,1.977,2.825);
      border(-6.31+4.36*s,4.942,1.793);
      potPlant(garden,px+1.532*s,.121,.187,.887,rose);
      for(const x of [px+s*1.192,pathX+s*1.443]){
        const z=x<-15?2.111:5.642;
        box(garden,x,.693,z,.213,1.17,.214,white,.035);
        box(garden,x,1.253,z,.309,.096,.31,sage,.018);
        oval(garden,x,1.422,z,.149,.172,.149,gold);
        ground.push([x,z,.207,.207,.094]);
      }
    }
    function tree(x,z,h,tint){
      cyl(garden,x,.53*h,z,.091,.167,h,oak,9);
      for(let i=0;i<5;i++){
        const a=i*2.4;
        oval(garden,x+.576*Math.cos(a),h+.27*(i%3),z+.527*Math.sin(a),.873,.912,.797,i%2?tint:leaf,true);
      }
      ground.push([x,z,.507,.507]);
    }
    for(let i=0;i<5;i++)tree(-26.61+2.193*i,-9.673,2.234+.36*(i%2),'#a6bf66');
    for(const x of [-26.446,-22.003,-19.178]){
      tree(x,6.443,1.976,'#eeb4a8');
      // Leave the sightline into the grove collection bay open.
      if(x<-20)tree(x,15.09,2.283,'#b6c676');
      else for(let j=0;j<5;j++){
        const u=x+(j-2)*.46;
        oval(garden,u,.293,15.09,.381,.237,.312,j%2?sage:leaf,true);
        flower(garden,u,.522,15.16,.158,j%2?cream:gold);
      }
      for(let j=0;j<6;j++)flower(garden,x+Math.cos(j)*1.301,.137,6.441+Math.sin(j)*1.154,.193,j%2?rose:cream);
    }
    // Picnic blanket in the apple grove.
    for(let i=0;i<8;i++)for(let j=0;j<6;j++)
      box(garden,-24.65+.481*i,.114,9.167+j*.481,.481,.026,.481,(i+j)%2?cream:'#dd8b78');
    for(let i=0;i<4;i++)oval(garden,-23.168+Math.sin(i*1.57)*.273,.267,10.36+Math.cos(i*1.57)*.27,.17,.167,.177,i%2?rose:gold,true);
    // Loops stay in the clear aisle between bed, stove, couch and tea table.
    // Pause the person being approached so the conversation target never
    // drifts while Xiaoman walks to it.
    function resident(draw,id,path,heading){
      let i=1,point=path[0].slice(),stride=0,last=null,waiting=0,pace=0;
      const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
      return (time,player,target,walkable)=>{
        const dt=Math.min(.12,time-(last??time));last=time;
        const dx=path[i][0]-point[0],dz=path[i][1]-point[1],d=Math.hypot(dx,dz);
        const toGirl=Math.hypot(px+point[0]-player.x,pz+point[1]-player.z);
        const greeting=target===id||toGirl<1.09;
        const step=greeting||time<waiting?0:Math.min(.807*dt,d);
        if(step>0){
          point[0]+=dx*step/d;point[1]+=dz*step/d;stride+=step*6.4;
          heading=turn(heading,Math.atan2(dx,dz),Math.min(1,dt*6));
          if(step>=d-.0001){waiting=time+1.7+Math.random()*2.1;i=(i+1)%path.length;}
        }else if(greeting)heading=turn(heading,Math.atan2(player.x-px-point[0],player.z-pz-point[1]),Math.min(1,dt*6));
        pace+=(Number(step>0)-pace)*Math.min(1,dt*8);
        const x=px+point[0],z=pz+point[1],spot=spots[id];
        spot.anchor[0]=x;spot.anchor[2]=z;
        if(target!==id){
          for(const yaw of [id==='mom'?1.1:-1.1,0,Math.PI,1.57,-1.57]){
            const stand=[x+.854*Math.sin(yaw),z+.854*Math.cos(yaw)];
            if(walkable(stand)){spot.stand=stand;spot.yaw=yaw+Math.PI;break;}
          }
        }
        draw(time,player,[x,z],heading,stride,pace);
      };
    }
    const mother=resident(mom,'mom',[[-1.26,.575],[-2.996,.825],[-.64,.759],[-.583,-2.15],[-.61,-.268]],.416);
    const father=resident(dad,'dad',[[1.625,-.653],[2.997,-1.733],[3.162,.874],[2.21,.459],[.601,-.226],[.618,-1.711]],-.41);
    let style,evening;
    return {makePorch,outside,shells,cottage,foundation,parentBounds,ground,spots,
      update(state){
        const key=state.life?.estate?.house||'start';
        const dusk=state.time?state.time.light!=='day':(state.life?.minute??450)>=1080;
        if(style===key&&dusk===evening)return false;
        style=key;evening=dusk;
        for(const lamp of lights)lamp.visible=dusk;
        for(const [id,node] of Object.entries(shells))node.visible=canopies[id].visible=id===style;
        return true;
      },
      reveal(open,visiting,front,level){
        landing.visible=open&&level===1;
        foundation.visible=level>1;supports.visible=level===3;
        const changed=outside.visible===open||cottage.visible===visiting||back.visible!==front;
        outside.visible=!open;cottage.visible=!visiting;
        room.visible=residents.visible=visiting;back.visible=front;
        return changed;
      },
      animate(t,level,player,target,walkable){
        if(level===1){
          const near=player.z>1.8&&Math.abs(player.x-entrancePlan.x)<1.5;
          const f=near?Math.max(0,Math.min(1,(5.14-player.z)/1.46)):0;
          const turn=f*f*(3-2*f)*1.476;
          for(const [left,right] of doorways){left.rotation.y=turn;right.rotation.y=-turn;}
        }
        if(level===1&&residents.visible){mother(t,player,target,walkable);father(t,player,target,walkable);}
      }
    };
  };
})();
