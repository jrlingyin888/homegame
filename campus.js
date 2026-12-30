// The east bank shares the town's ground graph. Only the plank bridge
// crosses the water. All room furniture is baked with its own hit target.
(function(){
  'use strict';
  window.makeCampus=function({T,C,world,piece,group,box,cyl,twig,bead,flower,tree,solid,spots,cover,apple,bottle,girl,camera,cycling}){
    const pi=Math.PI, sides=[-1,1];
    const cream='#fff2d3',sun='#ffd275',tile='#db6643',clay='#ae4a39',sky='#6c9bbe',
      blue='#416889',fern='#508570',mint='#8dc6a4',coral='#ee8372',ochre='#d9a254',pool='#96cfd3';
    const palette=[fern,coral,sun,sky,cream];
    function place(id,x,z,stand,anchor,yaw=pi,y=0){
      spots[id]={stand,anchor,yaw,upper:y>0};
      return piece(world,x,y,z,id);
    }
    const land=piece(world);
    const size=3.24,bank=29.5;
    // The post bicycle is parked at the current delivery stop.
    const bike=cycling?null:piece(world,0,0,0,'postOffice');
    if(bike){
      for(const side of sides){
        for(let i=0;i<16;i++){
          const point=a=>[side*.56+.36*Math.sin(a),.49+.36*Math.cos(a),0];
          twig(bike,point(i*pi/8),point((i+1)*pi/8),.035,.035,C.darkWood,6);
          if(i%2===0)twig(bike,point(i*pi/8),[side*.56,.49,0],.011,.011,cream,4);
        }
      }
      for(const [x1,y1,x2,y2] of [[-.56,.49,-.23,.96],[-.23,.96,.41,.91],[.41,.91,-.04,.42],[-.04,.42,-.56,.49],[-.04,.42,-.23,.99],[.56,.49,.36,1.22]]){
        twig(bike,[x1,y1,.026],[x2,y2,.026],.037,.037,fern);
      }
      box(bike,-.23,1.02,0,.37,.09,.24,C.edge,.04);
      box(bike,.36,1.22,0,.09,.081,.55,C.edge);
      box(bike,.66,1.03,0,.44,.24,.41,ochre);
      box(bike,.65,1.17,0,.28,.17,.025,cream);
    }
    // Split the river collision into two long rectangles so even diagonal
    // walks to the far side must enter between the two railings.
    for(const [a,b] of [[-13,8.23],[10.47,18]])solid(27.5,(a+b)/2,4.03,b-a,.12);
    box(land,27.5,.09,2.46,4.05,.025,29.66,'#64b8bb');
    for(let i=0;i<62;i++){
      const x=25.8+(i*1.28)%3.4,z=-12+i*.469;
      box(land,x,.106,z,.14+i%4*.068,.006,.04,i%2?'#c9ebe1':'#7ad0cf').rotation.y=.12;
      if(i%3===0)for(const side of sides){
        const u=27.5+side*1.94;
        bead(land,u,.1,z,.23,.17,.37,i%2?C.stone:C.seam);
        if(i%2)flower(land,u+side*.26,.21,z,.21,i%4===1?cream:coral);
      }
    }
    const bridge=place('bridge',27.5,9.35,[27.5,9.35],[27.5,.17,9.35],1.58);
    for(let i=-7;i<=7;i++)box(bridge,.32*i,.12,0,.304,.08,2.65,i%2?C.lightWood:C.plank);
    for(const side of sides){
      for(let i=-3;i<=3;i++){
        box(bridge,i*.75,.51,side*1.22,.115,.85,.12,C.oak);
        bead(bridge,i*.75,.96,side*1.22,.105,.1,.105,ochre);
      }
      for(const y of [.42,.8])box(bridge,0,y,side*1.22,4.66,.106,.1,C.honey);
    }
    for(const [x,z] of [[26.8,11.3],[27.7,11.8],[27.3,12.7]]){
      bead(land,x,.24,z,.25,.145,.33,sun);bead(land,x,.44,z-.2,.186,.18,.184,sun);
      bead(land,x,.41,z-.38,.11,.044,.095,tile);
      for(const s of sides)bead(land,x+s*.108,.47,z-.32,.03,.03,.03,C.ink);
    }
    for(let i=0;i<21;i++)for(let k=0;k<3;k++){
      box(land,bank+.43+i*.847,.095,8.57+k*.78,.82,.019,.756,[C.stone,'#e7d3b3','#efdcb8'][(i+k)%3]);
      box(land,42.24+(k-1)*.79,.096,-4.3+i*.59,.77,.018,.56,[C.stone,'#e7d3b3','#efdcb8'][(i+2*k)%3]);
    }
    // Gate, round crest, hanging lanterns and a hedge with small gaps.
    for(const s of sides){
      const z=9.35+s*1.79;
      const column=cycling?piece(world):land;
      if(cycling)cover(column,30.7,z,.83,.78,3.22);
      box(column,30.7,1.36,z,.61,2.56,.67,C.oat);
      for(const y of [.24,2.52])box(column,30.7,y,z,.72,.25,.77,ochre);
      bead(column,30.7,2.86,z,.25,.29,.25,sun);
      solid(30.7,z,.62,.67);
      for(let i=0;i<7;i++){
        const v=z+s*(i+.75)*.62;
        box(land,30.7,.52,v,.15,.85,.43,cream);
        bead(land,30.7,.24,v,.48,.28,.38,i%2?C.leaf:C.lightLeaf);
        flower(land,30.89,.5,v,.15,i%2?sun:coral);
      }
    }
    const gate=piece(world,30.7,0,9.35,'school');
    box(gate,0,2.56,0,.48,.42,3.42,C.plank);
    for(let i=-4;i<=4;i++)box(gate,0,2.95-.018*i*i,i*.391,.58,.19,.44,tile);
    cyl(gate,.32,2.63,0,.43,.43,.1,cream,20).rotation.z=pi/2;
    for(const s of sides)bead(gate,.397,2.63,s*.133,.046,.18,.098,fern).rotation.x=s*.69;
    cover(gate,30.7,9.35,.6,3.4,3.2,2.35);
    function roof(p,w,d,y,color,trim){
      const rise=d*.23;
      for(const s of sides){
        const panel=box(p,0,y+rise/2,s*d/4,w,.16,Math.hypot(d/2,rise)+.16,color);
        panel.rotation.x=s*Math.atan2(rise,d/2);
        box(p,0,y-.012,s*d/2,w,.19,.17,trim);
        for(let i=1;i<w/.57;i++)twig(p,[i*.57-w/2,y+rise+.075,0],[i*.57-w/2,y+.075,s*d/2],.041,.041,trim,5);
      }
      box(p,0,y+rise+.08,0,w+.06,.16,.24,trim);
    }
    function windowPane(p,x,z){
      box(p,x,1.76,z,1.4,1.64,.15,C.honey);
      box(p,x,1.76,z+.08,1.18,1.45,.05,pool);
      box(p,x,1.76,z+.12,.066,1.46,.06,cream);
      box(p,x,1.76,z+.12,1.18,.064,.056,cream);
      box(p,x,.94,z+.12,1.54,.11,.28,C.plank);
    }
    function table(p,x,z,w,d,h=.81){
      box(p,x,h,z,w,.115,d,C.lightWood,.04);
      for(const s of sides)for(const t of sides)box(p,x+s*(w/2-.091),h/2,z+t*(d/2-.091),.097,h,.097,C.oak);
    }
    function shelves(p,x,z,n){
      box(p,x,1.23,z,n+.14,2.18,.44,C.oak);
      for(let j=0;j<3;j++){
        box(p,x,.34+j*.65,z+.12,n,.095,.58,C.lightWood);
        for(let i=0;i<n*5-1;i++){
          const h=.39+(i+j)%3*.065;
          box(p,x-n/2+i*.2+.2,.39+h/2+j*.65,z+.187,.168,h,.33,palette[(i+j)%5]);
        }
      }
    }
    // Open-front, two-storey schoolhouse. The gallery in front connects
    // all three rooms on either floor without routing through a desk.
    const upper=piece(world),roofTop=piece(world,42,0,-7.61,'school');
    const ids=[['school','locker','nurse'],['musicRoom','artRoom','natureRoom']];
    const rooms={};
    for(const floor of [0,1])for(let col=0;col<3;col++){
      const id=ids[floor][col],x=36+col*6,y=floor*size;
      const p=rooms[id]=place(id,x,-7.6,[x,-6],[x,y+1.48,-8.45],pi,y);
      if(floor)upper.add(p);
      box(p,0,.015,0,6,.206,5.9,floor?'#f2d8a9':'#f0c894');
      box(p,0,1.69,-2.83,6,3.13,.2,floor?'#fff1ce':'#f9dfb6');
      for(const u of [-1.8,0,1.8])windowPane(p,u,-2.69);
      for(const s of sides){
        box(p,s*2.92,1.67,-.68,.154,3.17,4.48,cream);
        box(p,s*2.81,1.65,2.69,.264,3.14,.26,cream);
        for(const h of [.35,2.95])box(p,s*2.81,h,2.69,.34,.23,.35,ochre);
      }
      box(p,0,3.06,2.64,6,.18,.35,C.honey);
      box(p,0,.14,.39,3.53,.023,1.23,[mint,sun,coral][col]);
      for(let i=-2;i<=2;i++)box(p,i*.53,.162,.4,.21,.014,.21,cream).rotation.y=pi/4;
      if(!floor){
        solid(x,-9.46,6,2.32);
        for(const s of sides)solid(x+s*2.91,-8.28,.165,4.47,.14);
      }
    }
    roof(roofTop,18.9,6.9,6.55,tile,clay);
    const front=piece(world,42,0,-7.6,'school');
    front.name='schoolFront';
    for(const floor of [0,1]){
      const wall=group(front,0,floor*size,2.79);
      box(wall,0,1.66,0,17.97,3.14,.2,'#f8d69e');
      for(const y of [.31,3.06])box(wall,0,y,.11,18.17,.27,.34,cream);
      for(const s of sides){
        for(const x of [1.87,5.44,8.8]){
          box(wall,s*x,1.67,.17,.27,2.92,.32,cream);
          box(wall,s*x,2.84,.17,.42,.14,.43,C.oat);
        }
        for(const u of [2.79,4.5,6.33,7.91]){
          const x=s*u;
          windowPane(wall,x,.19);
          if(u===4.5||u===7.91){
            box(wall,x,.96,.45,1.31,.24,.36,fern);
            for(let k=-1;k<=1;k++){
              bead(wall,x+k*.38,1.12,.47,.27,.143,.18,C.leaf);
              flower(wall,x+k*.38,1.24,.54,.167,k===0?coral:sun);
            }
          }
        }
      }
    }
    // A clock tower sits in front of the eaves. The doors and both rows
    // of windows lift together to show the furnished rooms on approach.
    box(front,0,3.21,3.22,3.3,6.18,.61,cream);
    box(front,0,1.57,3.61,2.53,2.91,.16,C.honey);
    for(const s of sides){
      box(front,s*.58,1.54,3.72,1.09,2.69,.14,fern);
      box(front,s*.58,1.93,3.8,.85,1.48,.04,pool);
      box(front,s*.58,1.93,3.84,.86,.087,.064,cream);
      bead(front,s*.19,1.29,3.86,.075,.075,.06,sun);
      box(front,s*1.57,3.25,3.53,.24,6.27,.32,ochre);
    }
    box(front,0,3.22,3.91,3.75,.18,1.44,tile);
    box(front,0,4.48,3.62,4.34,1.35,.23,C.honey);
    box(front,0,4.48,3.75,4.12,1.15,.09,'#276550');
    let sign;
    if(window.document?.createElement){
      const board=window.document.createElement('canvas');
      board.width=512;board.height=128;
      const ink=board.getContext('2d');
      ink.fillStyle='#276550';ink.fillRect(0,0,512,128);
      ink.fillStyle=cream;ink.textAlign='center';ink.textBaseline='middle';
      ink.font='bold 103px "PingFang SC","Microsoft YaHei",sans-serif';
      ink.fillText('春芽小学',256,69);
      const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
      sign=new T.Mesh(new T.PlaneGeometry(4.08,1.1),new T.MeshBasicMaterial({map}));
      sign.position.set(0,4.48,3.81);front.add(sign);
    }
    for(let k=0;k<9;k++){
      const x=(k-4)*1.96;
      twig(front,[x-.98,5.74,3.73],[x+.98,5.74,3.73],.024,.024,C.honey);
      cyl(front,x,5.51,3.73,.27,.02,.411,palette[k%5],4);
    }
    box(roofTop,0,7.47,2.82,2.36,2.49,1.97,cream);
    const turret=group(roofTop,0,0,2.82);
    roof(turret,2.94,2.44,8.73,tile,clay);
    for(const [z,r,c] of [[3.86,1,C.honey],[3.97,.86,cream]])cyl(roofTop,0,7.6,z,r,r,.135,c,32).rotation.x=pi/2;
    for(let i=0;i<12;i++)bead(roofTop,.71*Math.sin(i*pi/6),7.6+.71*Math.cos(i*pi/6),4.07,.046,.046,.04,C.edge);
    if(window.townClimate){
      for(const [period,len] of [[720,0.43],[60,0.63]] ){
        const hand=piece(roofTop,0,7.6,4.1+(period===60?.018:0));
        hand.userData.townHand=period;
        twig(hand,[0,0,0],[0,len,0],0.060200000000000004,0.030529999999999998,period===60?'#c24029':'#125a5b');
      }
    }else for(const [x,y] of [[-.42,.23],[.32,.49]])twig(roofTop,[0,7.6,4.1],[x,7.6+y,4.1],.048,.048,C.darkWood);
    cyl(roofTop,0,9.89,2.84,.045,.052,1.77,C.oak);
    for(let i=-4;i<=4;i++){const w=1+.075*Math.abs(i);box(roofTop,w/2,10.28+.086*i,2.84,w,.098,.055,tile);}
    // Desks, schoolbags, drinking fountain, infirmary and the central stairs.
    const room=rooms.school;
    box(room,0,1.94,-2.25,3.33,1.78,.16,C.oak);
    box(room,0,1.94,-2.14,3.11,1.56,.085,'#276356');
    for(const x of [-1,-.21])box(room,x,1.93,-2.07,.067,.49,.043,cream);
    for(const r of [0,pi/2])box(room,-.59,1.93,-2.07,.062,.33,.04,cream).rotation.z=r;
    for(const y of [1.85,2])box(room,.15,y,-2.07,.265,.055,.043,cream);
    for(const y of [1.72,1.94,2.16])box(room,.67,y,-2.07,.38,.054,.042,sun);
    for(const s of sides)box(room,.67+s*.155,1.94+s*.11,-2.07,.055,.22,.043,sun);
    for(const x of [-1.72,0,1.72]){
      table(room,x,-1.23,1.36,.8);
      box(room,x,.927,-1.23,.6,.082,.39,cream).rotation.y=.14*x;
      box(room,x,.45,-.48,.74,.59,.46,mint,.06);
      box(room,x,.76,-.25,.76,.6,.1,C.jade,.04);
    }
    // The two side seats use a town-only layer. Close-up lunch and lesson
    // cameras keep their own seating arrangements and a clear line of sight.
    const classmates=[];
    if(window.SchoolFriends){
      const layer=4;
      camera.layers.enable(layer);
      for(const s of sides){
        const pupil=window.SchoolFriends.child(T,s<0?0:1);
        pupil.root.traverse(node=>node.layers.set(layer));
        pupil.root.position.set(s*1.72,.745,-.61);
        pupil.root.rotation.y=pi+s*.16;
        pupil.root.scale.setScalar(.89);pupil.step(0,'sit');
        room.add(pupil.root);classmates.push(pupil);
      }
    }
    const hall=rooms.locker;
    for(let i=0;i<3;i++){
      const x=-2.24+i*.63;
      box(hall,x,1,-1.87,.61,1.79,.73,C.oak);
      box(hall,x,1,-1.46,.54,1.67,.13,[sky,sun,coral][i]);
      bead(hall,x+.13,1,-1.38,.05,.05,.052,cream);
      box(hall,x,1.57,-1.38,.28,.14,.03,cream);
    }
    box(hall,2,.91,-1.56,.85,1.59,.71,cream,.07);
    cyl(hall,2,2.04,-1.56,.36,.31,.76,sky);
    box(hall,2,1.09,-1.17,.55,.51,.08,blue);bottle(hall,2,.82,-1.05,pool);
    const steps=piece(world,42,0,-7.6,'artRoom');
    for(let i=0;i<10;i++)box(steps,.32,.28+i*.32,.42-i*.292,1.38,.32,.32,C.plank);
    for(const s of sides)twig(steps,[.32+s*.72,1,.39],[.32+s*.72,3.89,-2.32],.057,.057,C.oak);
    for(const s of sides){
      const p=rooms.nurse,x=s*1.62;
      box(p,x,.48,-1.38,1.42,.66,2.27,C.lightWood,.07);
      box(p,x,.87,-1.38,1.46,.24,2.3,cream,.08);
      box(p,x,1,-.87,1.47,.2,1.26,mint,.074);
      box(p,x,1.07,-2.1,1.01,.26,.44,'#fffaf3',.099);
    }
    box(rooms.nurse,0,1.58,-2.12,1.07,1.41,.26,cream);
    for(const a of [0,pi/2])box(rooms.nurse,0,1.64,-1.97,.19,.73,.06,coral).rotation.z=a;
    const music=rooms.musicRoom;
    box(music,-1.05,1.14,-1.91,2.76,2.04,.64,C.darkWood,.074);
    for(let i=0;i<15;i++){
      const x=-2.27+i*.174;
      box(music,x,1.12,-1.38,.159,.17,.58,cream);
      if(![2,6].includes(i%7))box(music,x+.075,1.24,-1.53,.093,.1,.32,C.ink);
    }
    cyl(music,1.56,.56,-1.46,.63,.58,.81,coral);
    cyl(music,1.56,1,-1.46,.68,.68,.12,cream);
    for(let i=0;i<6;i++)box(music,-.96+.38*i,.42,-.33,.34,.13,.88-.073*i,palette[i%5]);
    const art=rooms.artRoom;
    table(art,1.25,-1.18,2.33,1.25);
    for(let i=0;i<5;i++)cyl(art,.51+i*.38,1.03,-1.3,.14,.11,.34,palette[i],8);
    for(const s of sides)twig(art,[-1.53+s*.85,.13,-1],[-1.53,2.7,-1.44],.054,.06,C.oak);
    box(art,-1.53,1.72,-1.1,1.65,1.48,.1,cream);
    bead(art,-1.24,2,-1,.24,.25,.05,sun);bead(art,-1.52,1.34,-1,.64,.29,.06,mint);
    const lab=rooms.natureRoom;
    table(lab,0,-1.37,4.91,1.15);
    bead(lab,-1.53,1.64,-1.35,.69,.69,.69,sky);
    for(const [x,y] of [[-1.69,1.97],[-1.16,1.42]])bead(lab,x,y,-.805,.26,.23,.1,mint);
    for(let i=0;i<4;i++){cyl(lab,.12+i*.53,1.16,-1.34,.19,.148,.58,pool);bead(lab,.13+i*.53,1.5,-1.34,.139,.12,.083,C.lightLeaf);}
    // Reading pavilion, lunch counter, garden and a small repair shop.
    function pavilion(id,x,z,w,color,trim){
      const p=place(id,x,z,[x,z+1.34],[x,1.53,z+.3]);
      const lid=piece(world,x,0,z,id);
      roof(lid,w+.54,4.07,2.75,color,trim);
      cover(lid,x,z,w+.54,4.07,3.89,2.64);
      const back=piece(world,x,0,z,id);
      cover(back,x,z-1.56,w,.28,2.8);
      box(back,0,1.44,-1.56,w,2.69,.24,C.oat);
      for(const s of sides){
        windowPane(back,s*w*.245,-1.37);
        box(p,s*(w/2-.12),1.45,0,.19,2.74,3.29,cream);
        box(p,s*(w/2-.12),.36,1.61,.28,.52,.29,trim);
        solid(x+s*(w/2-.12),z,.17,3.29,.12);
      }
      box(p,0,.1,0,w,.045,3.42,C.linen);
      solid(x,z-.79,w,2.06);
      return p;
    }
    const library=pavilion('library',38.45,3.56,5.33,sky,blue);
    for(const s of sides)shelves(library,1.26*s,-1.04,2.05);
    table(library,0,.16,2.24,.76);
    for(const s of sides){
      const page=group(library,s*.31,1,.12);page.rotation.z=.21*s;
      box(page,0,0,0,.633,.085,.66,tile);
      box(page,0,.056,0,.582,.054,.59,cream);
      for(const z of [-.11,0,.11])box(page,0,.09,z,.34,.009,.025,C.honey);
    }
    const lunch=pavilion('canteen',52.43,-.11,6.16,coral,clay);
    table(lunch,0,-.18,5.6,1.27,1.02);
    for(let i=-2;i<=2;i++){
      const x=i*1.04;
      cyl(lunch,x,1.21,0,.41,.25,.27,cream);
      for(const s of sides)bead(lunch,x+.13*s,1.35,-.03,.19,.13,.22,[mint,coral,cream,sun,C.leaf][i+2]);
    }
    for(let i=-5;i<=5;i++)box(lunch,i*.53,2.52,1.45,.53,.36,.66,i%2?sun:cream);
    const repair=pavilion('repair',54.51,-7.92,4.21,fern,C.deepLeaf);
    table(repair,0,-.19,3.52,.85);
    for(let i=0;i<6;i++)box(repair,i*.46-1.15,1.03,-.18,.39,.38,.38,palette[i%5]).rotation.y=.41*i;
    const glass=place('greenhouse',52.23,5.47,[52.23,6.66],[52.23,1.36,5.48]);
    const frame=piece(world,52.23,0,5.47,'greenhouse');
    cover(frame,52.23,5.47,6.51,3.9,3.36,2.14);
    for(let i=-3;i<=3;i++)for(const s of sides){
      const x=i*1.02;
      twig(frame,[x,2.04,1.8*s],[x,3.18,0],.055,.056,cream);
      if(Math.abs(i)>0)box(frame,x,1.1,1.8*s,.086,2,.077,cream);
      box(frame,x,2.01,1.8*s,1.04,.12,.11,cream);
    }
    box(frame,0,3.18,0,6.23,.105,.13,cream);
    const crops=[0,1,2,3].map(()=>piece(world,52.23,0,5.47,'greenhouse'));
    const bean=piece(world,52.23,0,5.47,'greenhouse');
    for(let i=-3;i<=3;i++){
      const x=i*.82;
      cyl(glass,x,.48,-.32,.421,.297,.68,C.honey);
      cyl(glass,x,.85,-.32,.39,.39,.058,C.soil);
      box(glass,x,.64,.123,.34,.18,.052,cream);
      for(let stage=0;stage<4;stage++){
        const p=i===-3?bean:crops[stage];
        if(i===-3&&stage!==2)continue;
        const h=1.01+stage*.34;
        twig(p,[x,.84,-.32],[x,h,-.32],.047,.039,C.leaf);
        for(const s of sides)bead(p,x+.14*s,h-.08*s,-.34,.199,.103,.132,C.lightLeaf).rotation.z=.48*s;
        if(stage>=2&&p!==bean)apple(p,x,h-.24,-.12,stage===3?tile:mint);
      }
    }
    solid(52.23,5,6.22,1.31);
    // Athletic oval, white field markings, netted goals and relay flags.
    const track=place('track',41.43,12.75,[41.43,12.4],[41.43,.194,12.75],0);
    function ovalField(y,w,d,c){
      cyl(track,0,y,0,1,1,.008,c,64).scale.set(w,.008,d);
    }
    ovalField(.095,8.46,3.67,tile);
    for(let j=0;j<3;j++){
      ovalField(.105+j*.014,8.31-.46*j,3.58-.34*j,cream);
      ovalField(.112+j*.014,8.24-.46*j,3.525-.34*j,j===2?'#88b46a':tile);
    }
    for(const s of sides){
      box(track,0,.153,2.3*s,10,.009,.07,cream);
      box(track,5*s,.153,0,.072,.009,4.6,cream);
      for(const v of [-1,1])box(track,s*5,.848,v,.1,1.42,.105,cream);
      box(track,s*5,1.548,0,.11,.12,2.1,cream);
      for(let j=-3;j<=3;j++)twig(track,[5*s,1.51,j*.294],[5.67*s,.16,j*.294],.014,.014,cream,4);
      for(let j=1;j<=4;j++)box(track,s*(5+j*.134),1.51-j*.27,0,.021,.022,1.91,cream);
      solid(41.43+s*5.3,12.75,.7,2.1,.09);
    }
    box(track,0,.155,0,.074,.009,4.6,cream);
    ovalField(.161,1,1,cream);ovalField(.168,.92,.92,'#88b46a');
    bead(track,2.56,.52,.75,.362,.362,.362,cream);
    for(let i=0;i<6;i++)bead(track,2.56+.31*Math.sin(i*pi/3),.57,.75+.31*Math.cos(i*pi/3),.094,.122,.096,blue);
    const shade=place('camphor',33.36,4.17,[33.36,5.99],[33.36,1.18,4.17]);
    tree(33.36,4.17,1.54);
    cyl(shade,0,.32,0,1.37,1.36,.38,C.honey,18);
    cyl(shade,0,.55,0,1.46,1.46,.14,C.lightWood,18);
    solid(33.36,4.17,2.85,2.85,.11);
    const park=place('kitePark',31.77,-1.47,[32.22,-.13],[31.77,2.64,-1.47]);
    const kite=piece(world,31.77,3.35,-1.47,'kitePark');
    const line=piece(world,31.77,.14,-.96);
    twig(line,[0,0,0],[0,3.21,-.51],.021,.018,cream);
    let flying=false;
    function step(time,still){
      const t=still?0:time;
      for(const pupil of classmates)if(pupil.root.visible)pupil.step(t,'sit');
      const y=flying?4.75+.25*Math.sin(t*1.54):3.35;
      kite.position.y=y;
      line.scale.y=(y-.14)/3.21;
      kite.rotation.z=flying?.21*Math.sin(t*1.72):0;
    }
    for(const s of sides){
      const wing=box(kite,s*.36,0,0,.77,.77,.094,s===1?tile:sun);wing.rotation.z=pi/4;
      twig(kite,[s*.38,-.41,0],[s*.29,-1.27,0],.03,.03,blue);
    }
    const booth=place('swapMeet',31.4,-7.33,[31.44,-5.78],[31.4,1.45,-7.33]);
    for(const s of sides)box(booth,s*1.24,1.2,0,.11,2.18,.12,C.oak);
    for(let i=-3;i<=3;i++)box(booth,i*.443,2.43,0,.449,.21,2.28,i%2?cream:sun).rotation.x=.16;
    table(booth,0,0,2.87,1.44);
    solid(31.4,-7.33,2.99,1.5);
    for(let i=0;i<5;i++)box(booth,-.88+i*.34,1.09,.11,.28,.44,.58,palette[i]).rotation.z=.2;
    const movie=place('cinema',53.42,11.36,[53.4,12.96],[53.42,1.83,11.36]);
    for(const s of sides)box(movie,2.45*s,1.93,0,.118,3.69,.14,C.oak);
    box(movie,0,2.06,0,4.8,2.76,.132,C.honey);
    box(movie,0,2.06,.1,4.54,2.51,.09,'#394e73');
    solid(53.42,11.36,5.05,.25);
    const film=piece(world,53.42,0,11.36,'cinema');
    bead(film,.72,2.56,.17,.43,.43,.05,sun);
    for(let i=0;i<10;i++)bead(film,-1.93+.394*i,2.07+Math.sin(i*8)*.85,.19,.048,.054,.02,cream);
    for(let i=0;i<10;i++){
      const x=-2.16+i*.48;
      bead(movie,x,3.62,.13,.149,.163,.154,palette[i%5]);
      if(i%2===0)cyl(movie,x,.34,3.04,.33,.28,.44,C.plank);
    }
    solid(53.19,14.41,4.72,.57,.12);
    for(const [x,z] of [[30.55,15.88],[32.06,12.42],[34,16.47],[48.16,8.14],[46.25,2.84],
      [54.25,16.1],[56.48,8.41],[56.54,-3.08],[48.1,-11.48],[34.85,-11.41],[31.26,-10.92]]){
      tree(x,z,.82+(x%1)*.23,x<40||x>54);
    }
    for(let i=0;i<29;i++){
      const x=30.58+i*.89;
      bead(land,x,.27,-11.81,.59,.38,.414,i%2?C.leaf:C.lightLeaf);
      flower(land,x,.628,-11.81,.146,palette[i%5]);
    }
    for(let i=0;i<20;i++){
      const x=33.5+i*1.12;
      if(Math.abs(x-42.24)<1.5)continue;
      for(const z of [7.84,-3.32]){
        box(land,x,.098,z,1,.018,.56,i%2?C.stone:C.tile);
        if(i%3===0)flower(land,x,.135,z,.209,coral);
      }
    }
    const riverFilm=piece(film),forestFilm=piece(film);
    riverFilm.name='riverFilm';forestFilm.name='forestFilm';
    for(let i=0;i<5;i++){
      box(riverFilm,.72,1.01+i*.11,.212,.75-.06*i,.065,.025,i%2?pool:sun);
      if(i>1)cyl(forestFilm,-1.76+(i-2)*1.25,1.9,.25,.06,.62,1.65,fern,6);
    }
    // A small projector silhouette appears when the film starts.
    bead(film,-.59,1.44,.43,.24,.37,.082,cream);
    bead(film,-.56,1.88,.43,.269,.25,.085,cream);
    for(const s of sides)bead(film,-.57+s*.129,2.23,.43,.103,.247,.073,cream).rotation.z=-s*.167;
    bead(film,-.41,1.94,.51,.047,.045,.022,C.ink);
    const deskAnchor=spots.school.anchor,clockAnchor=[42,7.6,-3.5];
    let upstairs=false;
    function setUpper(value){upstairs=!!value;}
    function reveal(){
      const {x,z}=girl.position;
      const near=x>32.3&&x<51.7&&z<-3.1;
      const m=camera.matrixWorld.elements;
      const block=m[10]<0&&x>31&&x<53&&z<-5;
      const visible=upstairs||!near;
      const closed=!near&&!block;
      const changed=upper.visible!==visible||roofTop.visible!==closed;
      upper.visible=visible;roofTop.visible=front.visible=closed;steps.visible=!upstairs;
      for(const pupil of classmates)pupil.root.visible=!closed&&!upstairs;
      spots.school.anchor=closed?clockAnchor:deskAnchor;
      return changed;
    }
    function update(state){
      const j=state?.journal;
      crops.forEach((p,i)=>p.visible=(j?.garden||0)===i);
      bean.visible=j?.beans===3;
      film.visible=(j?.daily.movie||0)>=2;
      riverFilm.visible=film.visible&&j.daily.movie===3&&j.film===1;
      forestFilm.visible=film.visible&&j.daily.movie===3&&j.film===2;
      flying=j?.daily.kite===3;
      const stop=j?.daily.post&&window.TownJourneys?.deliveryRoute(j.daily)[j.daily.post-1];
      const parking={duoduoHome:[23.64,.05,7.89],neighborHome:[16.97,.05,7.84],library:[39.98,.05,5.83]};
      bike?.position.set(...(parking[stop]||[13.58,.05,8.44]));
    }
    function dispose(){
      sign?.material.map.dispose();sign?.material.dispose();
      for(const pupil of classmates)pupil.dispose();
    }
    return {update,step,reveal,dispose,setUpper,get upstairs(){return upstairs;},height:size+.12};
  };
})();
