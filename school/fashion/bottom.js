// Lower garments for Xiaoman's school armature. Coordinates are in the
// original bind pose, +Z forward. The knees are at .412 and hips at .76.
window.sewBottom=function sewBottom(kit,id){
  'use strict';
  const {T,bones,copy,part,loft,thread,oval,blend,color,accent,light,dark,white,skin}=kit;
  const {sin,cos,PI,abs,max,min}=Math,{smoothstep,clamp}=T.MathUtils;
  const gold='#ffbd4d',turn=PI*2,sides=[-1,1];
  const jeans=id==='jeans',puff=id==='bloomers',shorts=id==='shorts';
  const skirt=!(jeans||puff||shorts);
  const leg=side=>{
    const suffix=side===1?'.L':'.R';
    return p=>p.y>.674
      ?blend('thigh'+suffix,'pelvis',smoothstep(p.y,.674,.858))
      :blend('shin'+suffix,'thigh'+suffix,smoothstep(p.y,.35,.48));
  };
  const hip='pelvis';
  // The original Blender crotch is a single continuous surface with a
  // shared centre seam. Keep it intact even under the swinging skirts.
  if(skirt||shorts){
    copy('b','body',27,skin);
    const cloth=copy('b','body',42,skirt?dark:color,!skirt,p=>p.y<.872);
    if(skirt){
      // Keep the lining close to the hip while the cuff follows the leg.
      // The outer shorts' looser cut otherwise shows through at peak stride.
      const {position,skinWeight,skinIndex}=cloth.geometry.attributes;
      const joints=cloth.skeleton.bones,pelvis=joints.indexOf(bones.pelvis);
      const left=joints.indexOf(bones['thigh.L']),right=joints.indexOf(bones['thigh.R']);
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i);
        const hold=smoothstep(y,.604,.703);
        position.setX(i,x*(1-.087*hold));
        position.setZ(i,position.getZ(i)*(1-.15*hold));
        skinIndex.setXYZW(i,x>0?left:right,pelvis,0,0);
        skinWeight.setXYZW(i,1-hold,hold,0,0);
      }
      cloth.geometry.computeVertexNormals();
    }
  }else{
    copy('a','body',20,color,true,p=>p.y<.873);
    copy('a','body',27,skin,false,p=>p.y<(puff?.335:.195));
  }
  function belt(y1,y2,shade,w=.207,d=.127){
    loft([[0,y1,-.009,w,d],[0,y2,-.009,w,d]],shade,hip,36);
  }
  function star(x,y,z,r,col,binding,tilt=0){
    const face=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*PI/5+tilt,len=r*(i%2?.53:1);
      face[i?'lineTo':'moveTo'](len*sin(a),len*cos(a));
    }
    face.closePath();
    const patch=new T.ExtrudeGeometry(face,{depth:.002,bevelSize:.0018,bevelThickness:.001,bevelSegments:2});
    patch.translate(x,y,z);
    // ExtrudeGeometry supplies non-indexed triangles.
    patch.setIndex(Array.from({length:patch.attributes.position.count},(_,j)=>j));
    part(patch,col,binding);
  }
  function bow(x,y,z,s){
    for(const k of sides){
      oval(x+k*.034*s,y+.007*s,z,.039*s,.025*s,.016*s,accent,hip,k*.29);
      oval(x+k*.025*s,y-.032*s,z-.005*s,.013*s,.041*s,.012*s,accent,hip,k*.45);
      thread([[x+k*.009*s,y,z+.012*s],[x+k*.036*s,y+.007*s,z+.017*s],
        [x+k*.056*s,y+.018*s,z+.014*s]],.0021*s,white,hip);
    }
    oval(x,y,z+.011*s,.018*s,.018*s,.013*s,light,hip);
    oval(x,y,z+.021*s,.009*s,.009*s,.006*s,gold,hip);
  }

  if(!skirt){
    belt(.798,.833,puff?dark:color,.208,.129);
    belt(.798,.806,puff?light:accent,.21,.131);
    if(jeans){
      oval(0,.814,.126,.012,.012,.004,gold,hip);
      thread([[0,.811,.123],[0,.781,.124],[.01,.755,.12]],.0024,light,hip);
    }else if(shorts){
      for(const k of sides){
        thread([[0,.809,.126],[k*.026,.821,.134],[k*.036,.808,.131],
          [k*.016,.798,.132],[0,.807,.136],[k*.017,.767,.124]],.0042,white,hip);
        oval(k*.017,.765,.124,.005,.009,.005,gold,hip);
      }
    }else bow(-.093,.787,.123,.61);
    for(const k of sides){
      const x=k*.113,weights=leg(k);
      function rows(profile,col,print=false){
        loft(profile.map(([y,w,d,z=0])=>[x,y,z,w,d]),col,weights,32,print);
      }
      if(shorts){
        // A deep turn-up, inset piping, and two stripes woven into each side.
        rows([[.562,.078,.087],[.568,.103,.108],[.596,.103,.111],[.615,.096,.11,-.003]],accent);
        rows([[.578,.104,.112],[.586,.104,.113]],white);
        for(const dz of [-.017,.012]){
          thread([[k*.2,.797,.009+dz],[k*.209,.706,.008+dz],[k*.209,.649,.008+dz],
            [k*.213,.601,.009+dz],[k*.214,.58,.008+dz]],.0058,white,weights);
        }
        if(k<0)star(x,.657,.107,.027,white,weights,-.15);
      }else if(jeans){
        rows([[.176,.073,.081],[.224,.076,.082],[.279,.076,.08],[.35,.08,.082,.007],
          [.395,.081,.081,.014],[.421,.081,.081,.014],[.449,.082,.083,.008],
          [.485,.085,.089,.005],[.532,.088,.097,.002],[.545,.087,.093,.001]],color,true);
        rows([[.167,.072,.074],[.169,.082,.087],[.211,.083,.088],[.218,.077,.082]],light);
        rows([[.177,.083,.089],[.181,.084,.089]],white);
        thread([[k*.194,.216,.002],[k*.19,.292,.006],[k*.194,.396,.015],
          [k*.199,.483,.009],[k*.201,.536,.005],[k*.207,.61,.003],[k*.211,.688,.004],
          [k*.204,.793,.021]],.0027,accent,weights);
        // Pocket welts, rivets and knee appliqués.
        thread([[k*.071,.799,.106],[k*.112,.758,.095],[k*.162,.742,.082],
          [k*.189,.749,.057]],.0046,light,weights);
        oval(k*.083,.787,.111,.008,.008,.004,gold,weights);
        thread([[k*.059,.775,-.125],[k*.069,.701,-.119],[k*.118,.675,-.119],
          [k*.164,.703,-.109],[k*.171,.775,-.088],[k*.116,.779,-.112],[k*.059,.775,-.125]],.0029,light,weights);
        if(k===-1){
          star(x,.443,.094,.042,accent,weights,.16);
          star(x+.034,.492,.088,.015,white,weights,.11);
        }else{
          star(x+.014,.296,.08,.022,white,weights,.39);
        }
      }else{
        // Gathered three-quarter trousers. Narrow before the ribbed cuffs
        // to leave room for taller boots, and crease at the bending knee.
        rows([[.312,.065,.069],[.341,.089,.094,.005],[.379,.103,.103,.012],
          [.419,.106,.108,.014],[.475,.108,.114,.01],[.54,.109,.114,.003],
          [.608,.103,.112,-.001],[.646,.095,.108,-.005]],color,true);
        rows([[.301,.063,.067],[.305,.068,.072],[.328,.071,.075],[.336,.078,.084]],dark);
        rows([[.312,.069,.074],[.32,.071,.075]],light);
        // Two softly rounded, buttoned patch pockets on the outer thighs.
        oval(k*.171,.604,.069,.055,.082,.038,light,weights,.06*k,true);
        oval(k*.17,.642,.087,.055,.032,.025,dark,weights);
        oval(k*.17,.631,.112,.012,.012,.005,gold,weights);
        for(const dz of [-.04,.04]){
          thread([[k*.157,.335,.07+dz*.26],[k*.178,.381,.091+dz*.32],
            [k*.188,.417,.095+dz*.25]],.003,light,weights);
        }
      }
    }
    return;
  }

  // Modest fitted shorts move with each leg, independent of the outer fabric.
  for(const k of sides){
    loft([[k*.113,.563,0,.073,.082],[k*.113,.57,0,.079,.092],
      [k*.113,.586,-.001,.094,.103],[k*.113,.595,-.002,.081,.09]],dark,leg(k));
  }
  const pleated=id==='pleats',ruffled=id==='ruffle';
  belt(.78,.829,pleated?dark:color,.215,.138);
  belt(.781,.791,pleated?accent:light,.218,.14);
  if(pleated)for(const k of sides)oval(k*.054,.807,.126,.009,.009,.004,gold,hip);
  const firstRibbon=kit.root.children.length;
  if(id==='bow')bow(-.088,.769,.143,1.14);
  if(ruffled)bow(.071,.785,.148,.716);

  // Each band uses the same angular samples. Hems share the exact outline
  // of the cloth above them even with a custom pattern or a lifted knee.
  const cloth=kit.root.children.slice(firstRibbon).map(mesh=>({mesh,original:mesh.geometry.attributes.position.array.slice()}));
  const count=pleated?112:120;
  function outline(a,t,layer){
    const ruffle=ruffled&&layer===1;
    const fall=ruffle?.147:pleated?.293:.307;
    const wave=ruffled?cos(15*a+layer*1.2):cos(9*a+.35);
    const depth=ruffle?.083:pleated?.079:ruffled?.116:.097;
    const side=ruffle?.092:pleated?.097:ruffled?.128:.102;
    const fold=pleated?(.03*clamp(2*sin(14*a),-.32,.93)):
      ruffled?.015*wave:.008*wave;
    const height=ruffled?.014*wave*t*t:.004*wave*t;
    const k=Math.pow(t,.825);
    const w=.205+k*(side+fold),d=.128+k*(depth+fold);
    return [w*sin(a),.795-fall*t+height,d*cos(a)-.008];
  }
  function panel(stops,col,print=false,layer=0){
    const pos=[],index=[];
    for(const [r,t] of stops.entries())for(let j=0;j<count;j++){
      const a=j*turn/count;
      pos.push(...outline(a,t,layer));
      if(!r)continue;
      const i=(r-1)*count+j,n=(r-1)*count+(j+1)%count;
      index.push(i,i+count,n,n,i+count,n+count);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(index);geo.computeVertexNormals();
    const mesh=part(geo,col,hip,print);
    cloth.push({mesh,original:mesh.geometry.attributes.position.array.slice()});
  }
  panel([0,.08,.18,.28,.4,.55,.7,.8,.86],color,true);
  if(pleated){
    panel([.86,.89],white);panel([.89,.918],color,true);
    panel([.918,.942],accent);panel([.942,1],dark);
  }else if(ruffled){
    panel([.86,.93],accent);panel([.93,1],white);
    panel([0,.16,.31,.46,.61,.74,.85],light,true,1);
    panel([.85,.917],accent,false,1);panel([.917,1],white,false,1);
  }else{
    panel([.86,.923],color,true);panel([.923,.951],accent);panel([.951,1],dark);
  }
  for(const {mesh} of cloth)mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage);

  // Work in the pelvis frame so turns, size and camera angle never affect
  // the cloth. Project each thigh onto the front/back half of the skirt.
  // The rising leg lifts fabric immediately, the trailing side settles
  // with short damping. Taper the displacement into the waist seam.
  const legs=sides.map(k=>{
    const side=k<0?'.R':'.L';
    return {joint:bones['thigh'+side],knee:bones['shin'+side],dir:new T.Vector3(),front:0,back:0};
  });
  return function sway({time=0,dt=0,action}={}){
    const lively=['run','skip','plane'].includes(action);
    const pedal=action==='cycle';
    const settle=dt>0?1-Math.exp(-dt*18):1;
    for(const l of legs){
      l.dir.copy(l.knee.position).applyQuaternion(l.joint.quaternion);
      const theta=clamp(Math.atan2(l.dir.z,-l.dir.y),-1.42,1.58);
      for(const [side,goal] of [['front',max(0,theta)],['back',max(0,-theta)]]){
        l[side]=max(goal,l[side]+(goal-l[side])*settle);
      }
    }
    // Fold only as the knees rise. The SitDown and StandUp clips include
    // standing frames, and LieDown also passes through a seated position.
    const both=min(legs[0].front,legs[1].front);
    const fold=pedal?0:smoothstep(both,action==='seat'?.46:.88,1.24);
    for(const {mesh,original} of cloth){
      const geo=mesh.geometry,pos=geo.attributes.position;
      for(let i=0,j=0;i<pos.count;i++,j+=3){
        const x=original[j],y=original[j+1],z=original[j+2],front=z>-.008;
        const key=front?'front':'back',l=legs[0][key],r=legs[1][key];
        const near=smoothstep(x,-.132,.132),arc=l+(r-l)*near;
        const phase=arc+.16*(max(l,r)-arc);
        const reach=clamp(abs(z+.008)*6.5,0,1);
        const d=max(0,.785-y),move=d*reach;
        // A raised thigh pushes the fabric out close to the waistband,
        // before the lower hem has travelled forward. Spread that pressure
        // over the upper skirt, then ease it away toward the hem.
        const hipLift=.092*smoothstep(d,0,.063)*smoothstep(phase,.43,.79)
          *(1-smoothstep(d,.1,.28))*reach;
        const ripple=.004*(lively?1.6:.74)*sin(6*time+x*15+z*10)*smoothstep(d,0,.239);
        let X=x,Y=y+move*(1-cos(phase))*.84,Z=z+(front?1:-1)*(move*sin(phase)*1.045+hipLift);
        if(fold||pedal){
          // Drape across the lap, then fold the sides down along the knees.
          // The bicycle also spreads the knees apart, especially when a
          // foot reaches sideways to the ground while waiting at a stop.
          const t=clamp((.795-y)/.30,0,1),leg=legs[x<0?0:1];
          const across=smoothstep(abs(x),0,.14);
          const rise=smoothstep(.795-y,-.018,.047);
          if(pedal)X+=Math.sign(x)*across*(abs(leg.dir.x)*.95*t+.023*rise);
          if(fold){
            Y+=d*.64*fold;
            Z+=.058*t*fold;
          }
          if(front){
            const over=smoothstep(z,.012,.106)*rise*smoothstep(phase,.59,1.24);
            const edge=smoothstep(abs(x),.155,.255)*smoothstep(t,.28,.96);
            const top=.769+.111*sin(phase)-(.098+.25*t)*cos(phase)
              -.082*smoothstep(t,.78,1.1)-.105*edge;
            Y+=over*(top-Y);
            Z+=over*(z+.185*t-Z);
          }
        }
        pos.setXYZ(i,X+ripple*.5,Y+ripple,Z);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    }
  };
};
