// Sew in the school rig's bind pose. The arm, elbow and hem share the
// underlying skin weights, including on the contrasting fabric and trims.
window.sewTop=function sewTop(kit,id){
  'use strict';
  const {T,part,copy,loft,thread,oval,blend,color,accent,light,dark,white}=kit;
  const {sin,cos,PI,abs,sqrt}=Math,{smoothstep,lerp}=T.MathUtils;
  const sides=[-1,1],gold='#ffbe45',cherry='#e15058',ink='#503434',ivory='#fff6dc';
  const sailor=id==='sailor',knit=id==='cardigan',puff=id==='puff',
    sport=id==='sport',hood=id==='hoodie',frog=id==='frog';
  const torso=p=>blend('pelvis','spine',smoothstep(p.y,.86,1.01));
  copy('a','body',0,kit.skin);
  const ease=hood?.016:sport?.009:knit?.006:0;
  const bodice=[
    [.826,.205,.134],[.836,.215,.141],[.86,.214,.139],[.883,.211+ease,.136+ease],
    [.921,.199+ease,.128+ease],[.989,puff?.166:.182+ease,.117+ease],
    [1.054,.18+ease,.115+ease],[1.11,.188+ease,.121+ease],
    [1.163,.198+ease,.123+ease],[1.2,.216,.117+ease],
    [1.227,.218,.11+ease],[1.244,.194,.101+ease],[1.258,.164,.093+ease],
    [1.272,.125,.088],[1.282,.084,.075],[1.277,.063,.05]
  ];
  function torsoRows(rows,c,print=false){loft(rows.map(([y,w,d])=>[0,y,-.008,w,d]),c,torso,36,print);}
  if(puff)for(const row of bodice){
    if(row[0]<.954){row[1]-=.019;row[2]-=.016;}
  }
  torsoRows(bodice,color,true);
  function cross(y){
    let i=1;
    while(i<bodice.length-2&&bodice[i][0]<y)i++;
    const prev=bodice[i-1],next=bodice[i],t=T.MathUtils.clamp((y-prev[0])/(next[0]-prev[0]),0,1);
    return [lerp(prev[1],next[1],t),lerp(prev[2],next[2],t)];
  }
  function front(x,y,lift=.005,back=false){
    const [w,d]=cross(y);
    return [x,y,-.008+(back?-1:1)*(d*sqrt(Math.max(.01,1-(x/w)**2))+lift)];
  }
  function welt(coords,r,c,lift=.007,back=false){
    thread(coords.map(([x,y])=>front(x,y,lift,back)),r,c,torso);
  }
  function stripe(y,width,c,lift=.002){
    torsoRows([y-width/2,y,y+width/2].map(h=>{
      const [w,d]=cross(h);return [h,w+lift,d+lift];
    }),c);
  }
  // Individual swept panels, including gathers, curved edges and a turn
  // around the lapels. Both halves face outwards even after mirroring.
  function panel(c,point,flip=false,cols=12,rows=10){
    const xyz=[],idx=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      xyz.push(...point(i/cols,j/rows));
      if(!i||!j)continue;
      const k=j*(cols+1)+i,a=k-cols-2,b=a+1;
      if(flip)idx.push(a,k,b,a,k-1,k);else idx.push(a,b,k,a,k,k-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setIndex(idx);geo.computeVertexNormals();return part(geo,c,torso);
  }
  function patch(c,fn,flip=false){
    return panel(c,(u,v)=>front(...fn(u,v)),flip);
  }
  function button(x,y,r,c,offset=.008){
    const [,,z]=front(x,y,offset);
    oval(x,y,z,r,r,.55*r,c,torso);
    oval(x-.25*r,y+.28*r,z+.47*r,.21*r,.17*r,.14*r,white,torso);
  }
  function blossom(x,y,size,c){
    for(let i=0;i<5;i++){
      const a=i*.4*PI,X=x+size*.57*sin(a),Y=y+size*.57*cos(a);
      oval(...front(X,Y,.009),size*.36,size*.45,size*.191,c,torso,-a);
    }
    button(x,y,size*.32,gold,.013);
  }
  const tails=[];
  function loose(mesh,anchor,length,side){
    const pos=mesh.geometry.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    const weights=Float32Array.from({length:pos.count},(_,i)=>
      smoothstep(anchor-pos.getY(i),0,length*.88)*length);
    tails.push({pos,rest:pos.array.slice(),weights,side});
  }
  function bow(y,r,c){
    for(const s of sides){
      panel(c,(u,v)=>{
        const a=(v-.5)*2;
        const x=s*r*(.05+u*(.92-.064*a*a));
        const high=y+r*(.23*u+a*(.124+.279*sin(u*1.91)));
        return front(x,high,.031+r*(.117*cos(PI*a)+.073*sin(u*PI)));
      },s<0);
      const ribbon=patch(c,(u,v)=>[s*r*((1-v)*.542+.065+(u-.5)*(.37-.18*v)),
        y-r*(1-v)*(.95-.177*sin(PI*u)),.017+.005*sin(PI*u)],s<0);
      loose(ribbon,y,r,s);
    }
    oval(...front(0,y,.039),.022,.024,.018,gold,torso);
  }

  // Each sleeve follows the elbow's bend through the upper-arm and
  // forearm blend. The cuff sits on the wrist, not on the moving palm.
  for(const s of sides){
    const suffix=s>0?'.L':'.R',upper='upper_arm'+suffix,lower='forearm'+suffix;
    function arm(p){
      if(p.y>1.14){
        const gather=smoothstep(p.y,1.145,1.245)*(1-smoothstep(abs(p.x),.149,.241));
        return blend(upper,'spine',gather);
      }
      return blend(lower,upper,smoothstep(p.y,.921,1.045));
    }
    function axis(y){
      const x=y<.982?.253+(.982-y)*.132:.253-(y-.982)*.21;
      return [s*x,y,Math.max(0,.982-y)*.063];
    }
    function sleeve(rows,c,print=false){
      loft(rows.map(([y,w,d=w])=>[...axis(y),w,d]),c,arm,24,print);
    }
    function band(y,w,r,c){sleeve([[y-w/2,r],[y+w/2,r]],c);}
    const full=hood?.013:knit?.006:0;
    const fore=puff?[[.823,.044],[.838,.066],[.863,.079],[.895,.081],[.952,.069]]:
      [[.816,.049],[.846,.057+full],[.875,.058+full],[.928,.064+full]];
    sleeve([...fore,[.958,.066+full],[.982,.066+full],[1.006,.066+full],[1.046,.068+full],
      [1.074,.071+full],[1.109,.074+full],[1.162,.078+full],[1.195,.091+full],
      [1.225,.092+full],[1.249,.077+full],[1.264,.057],[1.269,.029],[1.26,.006]],
      puff?light:color,true);
    sleeve([[.79,.029],[.792,.046],[.798,.048],[.828,.052],[.838,.053],[.841,.046]],puff?white:accent);
    band(.807,.009,.051,puff?accent:white);
    if(sailor||sport||knit)band(.822,.006,.054,light);
    if(sailor){
      band(1.078,.049,.077,accent);band(1.077,.01,.079,white);
    }
    if(puff){
      sleeve([[1.057,.061],[1.067,.082],[1.087,.101],[1.127,.112],[1.189,.121],
        [1.24,.116],[1.27,.094],[1.286,.066],[1.288,.031],[1.277,.008]],color,true);
      sleeve([[1.041,.069],[1.051,.079],[1.067,.085]],white);
      band(1.055,.009,.083,accent);
      for(const a of [-.72,.12,.93,1.64]){
        const line=[[1.079,.094],[1.137,.113],[1.204,.121],[1.254,.106],[1.279,.079]].map(([y,w])=>{
          const [x,,z]=axis(y);return [x+s*w*sin(a),y,z+w*cos(a)];
        });
        thread(line,.0035,light,arm);
      }
    }else if(sport){
      for(const a of [.92,1.32]){
        const pts=[[.839,.057],[.91,.063],[.982,.066],[1.04,.068],[1.134,.076],[1.22,.091],[1.247,.078],[1.261,.057]].map(([y,w])=>{
          const [x,,z]=axis(y);return [x+s*w*sin(a),y,z+w*cos(a)];
        });
        thread(pts,.008,white,arm);
      }
    }else if(frog){
      sleeve([[.792,.047],[.8,.078],[.813,.083],[.872,.079],[.889,.062]],accent);
      band(.817,.008,.085,gold);band(.838,.005,.084,ivory);
    }
  }

  if(sailor){
    stripe(.854,.043,accent);stripe(.854,.009,white,.004);
    panel(accent,(u,v)=>front((u-.5)*.31,1.104+v*.146,.012,true),true);
    for(const y of [1.118,1.134])welt([-.147,-.081,0,.081,.147].map(x=>[x,y]),.0038,white,.014,true);
    for(const s of sides){
      const lapel=(u,v)=>{
        const x=s*(.094+.063*u)*v;
        const y=1.152-.073*u+.107*v+.057*u*v-.019*sin(v*PI);
        return front(x,y,.011+.004*sin(u*PI));
      };
      panel(accent,lapel,s<0);
      const turn=(u,v)=>{
        const [x,y,z]=lapel(u,1);
        return [x,y+v*(1.232-y)+.034*sin(PI*v),lerp(z,front(x,1.232,.012,true)[2],v)];
      };
      panel(accent,turn,s<0);
      for(const u of [.69,.89]){
        const tape=Array.from({length:25},(_,i)=>{
          const [x,y,z]=i<=12?lapel(u,i/12):turn(u,(i-12)/12);
          return [x,y+.002,z+.003];
        });
        thread(tape,.0033,ivory,'spine');
      }
    }
    if(!kit.scarf||kit.scarf==='none')bow(1.096,.092,cherry);
  }
  if(knit){
    stripe(.857,.052,dark);stripe(.845,.007,light,.005);
    patch(white,(u,v)=>[(u-.5)*(.01+.221*v),1.034+.24*v,.004]);
    for(const s of sides){
      welt([[.003,1.042],[.071,1.148],[.132,1.257]].map(([x,y])=>[s*x,y]),.017,accent,.008);
      patch(ivory,(u,v)=>[s*(.009+.081*u+.019*v),1.185+.04*Math.abs(u-.5)+v*.053,.023+.003*sin(PI*v)],s<0);
      patch(dark,(u,v)=>{
        const x=.071+.094*u;
        return [s*x,.901+.011*(2*u-1)**2+v*(.083-.016*u),.006];
      },s<0);
      welt([[s*.07,.99],[s*.122,.981],[s*.164,.98]],.006,accent,.012);
    }
    welt([[0,.837],[0,.919],[0,.99],[0,1.046]],.015,accent,.004);
    for(const y of [.879,.944,1.011])button(0,y,.014,gold,.021);
    if(!kit.scarf||kit.scarf==='none')bow(1.213,.057,accent);
  }
  if(puff){
    // A fluted peplum and a pair of scalloped petals sit over the blouse.
    function peplum(u,v){
      const a=u*2*PI,r=(1-v)*(.048+.01*cos(16*a));
      return [(.176+r)*sin(a),.834+.145*v-.007*cos(16*a)*(1-v),-.008+(.123+r*.66)*cos(a)];
    }
    panel(color,peplum,false,80,7);
    thread(Array.from({length:80},(_,i)=>peplum(i/80,.027)),.0038,ivory,torso,true);
    stripe(.982,.042,accent,.011);stripe(.98,.008,light,.013);
    for(const s of sides){
      patch(white,(u,v)=>{
        const x=.002+.148*u;
        return [s*x,1.227-.071*sin(PI*u)**.65+v*(.04+.066*sin(PI*u)**.65),.013+.009*sin(PI*v)];
      },s<0);
      blossom(.097*s,1.207,.025,light);
    }
    for(const y of [1.043,1.101,1.159])button(0,y,.011,ivory);
    bow(.975,.069,accent);
  }
  if(sport){
    stripe(.859,.055,accent,.004);stripe(.859,.014,white,.006);
    torsoRows([[1.253,.151,.099],[1.289,.118,.091],[1.303,.116,.09],[1.308,.098,.076],[1.279,.077,.061]],accent);
    torsoRows([[1.289,.12,.093],[1.298,.119,.093]],white);
    for(const s of sides){
      const diagonal=[[.004,1.072],[.071,1.101],[.13,1.132],[.177,1.161],[.192,1.199]];
      welt(diagonal.map(([x,y])=>[x*s,y]),.021,white,.002);
      welt(diagonal.map(([x,y])=>[x*s,y-.031]),.008,accent,.004);
      welt([[.055*s,.893],[.107*s,.941],[.143*s,.977]],.008,dark,.005);
    }
    welt([.834,.88,.92,.99,1.05,1.11,1.163,1.2,1.238].map(y=>[0,y]),.008,white,.007);
    thread([[0,1.234,.111],[0,1.267,.096],[0,1.299,.088]],.008,white,'spine');
    oval(0,1.24,.128,.014,.025,.009,gold,'spine');
    const star=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*PI/5,r=i%2?.016:.031;star[i?'lineTo':'moveTo'](r*sin(a),r*cos(a));
    }
    const badge=new T.ExtrudeGeometry(star,{bevelSize:.002,bevelThickness:.002,bevelSegments:2,depth:.004});
    badge.rotateY(.23);badge.translate(.077,1.177,.119);
    part(badge,gold,'spine');
  }
  if(hood){
    stripe(.859,.053,dark);stripe(.873,.006,light,.006);
    // Collapsed hood, with a soft piped edge and two drawstrings.
    oval(0,1.174,-.122,.183,.132,.091,color,'spine',0,true);
    for(const s of sides){
      thread([[s*.021,1.232,.111],[s*.113,1.257,.061],[s*.149,1.249,-.061],
        [s*.112,1.235,-.155],[s*.008,1.177,-.195]],.045,color,'spine');
      thread([[s*.021,1.245,.149],[s*.105,1.269,.118],[s*.15,1.29,.019],[s*.146,1.29,-.063]],.009,accent,'spine');
      button(s*.062,1.225,.015,accent,.024);
      const cord=thread([[s*.062,1.224,.139],[s*.054,1.187,.152],[s*.075,1.126,.147]],.006,ivory,'spine');
      const end=oval(s*.074,1.116,.148,.009,.015,.009,gold,'spine');
      for(const mesh of [cord,end])loose(mesh,1.224,.103,s);
    }
    patch(light,(u,v)=>[(u-.5)*(.3-.105*v),.901+.094*v,.008+.006*sin(PI*v)]);
    for(const s of sides){
      welt([[s*.146,.905],[s*.119,.948],[s*.097,.993]],.006,accent,.012);
      oval(s*.044,1.117,.131,.021,.021,.014,accent,'spine');
      oval(s*.044,1.116,.142,.013,.013,.01,ivory,'spine');
    }
    oval(0,1.087,.13,.061,.054,.016,accent,'spine');
    oval(0,1.068,.146,.028,.019,.01,ivory,'spine');
    for(const s of sides)oval(s*.027,1.089,.146,.005,.008,.004,ink,'spine');
    oval(0,1.075,.156,.009,.006,.004,ink,'spine');
  }
  if(frog){
    torsoRows([[1.254,.121,.098],[1.273,.103,.086],[1.313,.099,.084],[1.317,.088,.077],[1.288,.072,.058]],color);
    torsoRows([[1.302,.103,.087],[1.313,.102,.087]],accent);
    const edge=[[0,1.278],[.011,1.211],[.083,1.148],[.134,1.079],[.143,.97],[.164,.878],[.169,.835]];
    welt(edge,.008,accent);
    welt(edge.map(([x,y])=>[x-.013,y]),.003,gold,.006);
    stripe(.847,.024,accent,.003);
    stripe(.867,.006,gold,.005);
    for(const [x,y] of [[.006,1.222],[.101,1.12],[.138,1.021],[.147,.924]]){
      for(const s of sides){
        const knot=[[0,0],[.017,.008],[.031,.009],[.041,0],[.031,-.009],[.017,-.008],[0,0]];
        welt(knot.map(([u,v])=>[x+u*s,y+v]),.0049,accent,.015);
      }
      button(x,y,.011,gold,.02);
    }
    welt([[-.155,.912],[-.119,.942],[-.084,.954],[-.069,1.014]],.0036,accent);
    welt([[-.081,.954],[-.04,.967],[-.02,.992]],.0034,accent);
    blossom(-.115,.945,.031,ivory);blossom(-.054,.981,.026,'#ff899a');blossom(-.067,1.018,.019,ivory);
  }
  if(!tails.length)return;
  // Keep the knot pinned. Both the cord and its brass tip follow the same
  // damped displacement, evaluated from the original, unposed vertices.
  let motion=0;
  return ({time=0,action='idle',dt=0})=>{
    const target=action==='idle'||action==='seat'?0:action==='wave'||action==='walk'||action==='cycle'?.52:1;
    motion+=(target-motion)*(dt>0?1-Math.exp(-11*dt):1);
    const phase=time*(target===1?9.8:7.7);
    for(const {pos,rest,weights,side} of tails){
      const sway=.168*motion*sin(phase+side*.28);
      const bounce=.077*motion*(1+cos(phase*2+side*.24));
      for(let i=0;i<pos.count;i++){
        const j=3*i,k=weights[i];
        pos.setXYZ(i,rest[j]+k*sway,rest[j+1]+k*bounce*.54,rest[j+2]+k*bounce);
      }
      pos.needsUpdate=true;
    }
  };
};
