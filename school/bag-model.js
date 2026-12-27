(function(){
 'use strict';
 function create(T,b,small=false){
  const root=new T.Group(),{color,accent,trim,shape,art}=b;
  const white='#fff5df',gold='#ffbb35',ink='#583831',peach='#ff8e89',green='#4cad72';
  const material=new Map(),ball=new T.SphereGeometry(1,small?10:32,small?7:24);
  function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
  function mesh(p,geo,c,x,y,z){
   if(!material.has(c))material.set(c,new T.MeshStandardMaterial({color:c,roughness:c===gold?.33:.83,metalness:c===gold?.18:0}));
   const m=new T.Mesh(geo,material.get(c));m.position.set(x,y,z);p.add(m);return m;
  }
  function oval(p,c,x,y,z,w,h,d,r=0){
   const m=mesh(p,ball,c,x,y,z);m.scale.set(w,h,d);m.rotation.z=r;return m;
  }
  function path(w,h,r,br=r){
   const a=w/2,k=h/2,s=new T.Shape();
   s.moveTo(-a+br,-k);s.lineTo(a-br,-k);s.quadraticCurveTo(a,-k,a,-k+br);s.lineTo(a,k-r);
   s.quadraticCurveTo(a,k,a-r,k);s.lineTo(-a+r,k);s.quadraticCurveTo(-a,k,-a,k-r);
   s.lineTo(-a,-k+br);s.quadraticCurveTo(-a,-k,-a+br,-k);return s;
  }
  function pad(p,c,x,y,z,w,h,d,r,bevel,br=r){
   const q=new T.ExtrudeGeometry(path(w,h,r,br),{depth:d,bevelThickness:bevel,bevelSize:bevel,bevelSegments:small?2:9,curveSegments:small?4:12});
   return mesh(p,q,c,x,y,z-d/2)
  }
  function cord(p,c,pts,r,closed=false){
   const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)),closed);
   return mesh(p,new T.TubeGeometry(curve,Math.max(12,pts.length*(small?2:5)),r,small?6:10,closed),c,0,0,0);
  }
  function seam(p,c,x,y,z,w,h,r,stroke,br=r){
   return cord(p,c,path(w,h,r,br).getPoints(7).slice(0,-1).map(v=>[x+v.x,y+v.y,z]),stroke,true);
  }
  function star(p,x,y,z,r){
   const s=new T.Shape();
   for(let i=0;i<10;i++){
    const a=i*Math.PI/5,d=r*(i%2?.62:1);
    s[i?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d);
   }
   s.closePath();
   mesh(p,new T.ExtrudeGeometry(s,{depth:r*.16,bevelSize:r*.15,bevelThickness:r*.18,bevelSegments:6}),gold,x,y,z)
  }
  function flower(p,x,y,z,r){
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    oval(p,white,x-Math.sin(a)*r*.66,y+Math.cos(a)*r*.66,z,r*.35,r*.52,r*.27,a);
   }
   oval(p,gold,x,y,z+r*.12,r*.55,r*.55,r*.27);
  }
  function sticker(p,art){
   if(b.drawing){
    const img=document.createElement('canvas');img.width=img.height=small?128:512;
    window.Doodle.paint(img,b.drawing);
    const texture=new T.CanvasTexture(img);texture.colorSpace=T.SRGBColorSpace;
    const patch=new T.Mesh(new T.PlaneGeometry(.39,.39),new T.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.32,roughness:1}));
    patch.position.z=.021;p.add(patch);
    const welt=new T.Mesh(new T.TorusGeometry(.176,.014,9,48),new T.MeshStandardMaterial({color:accent}));
    welt.position.z=.006;p.add(welt);
    return;
   }
   const pale=art==='bear'?'#d48b53':art==='cat'?'#ffce8d':white;
   const panda=art==='panda',long=art==='bunny';
   if(art==='flower')flower(p,0,0,0,.153);
   else if(art==='star')star(p,0,0,0,.158);
   else{
    for(const i of [-1,1]){
     const ear=panda?ink:pale;
     if(art==='cat'){
      const tip=new T.Shape();tip.moveTo(-.06,-.048);tip.lineTo(.022*i,.077);tip.lineTo(.06,-.048);tip.closePath();
      mesh(p,new T.ExtrudeGeometry(tip,{depth:.012,bevelSize:.009,bevelThickness:.014,bevelSegments:6}),ear,i*.098,.091,0);
      oval(p,peach,i*.113,.112,.026,.019,.026,.008,-i*.22);
     }else{
      const x=long?.077:.116,y=long?.128:.092;
      oval(p,ear,i*x,y,0,long?.046:.061,long?.106:.062,.031,-i*.25);
      if(!panda)oval(p,peach,i*x,y+.013,.024,long?.022:.035,long?.072:.032,.011,-i*.25);
     }
    }
    oval(p,pale,0,0,.014,.173,.131,.054);
    if(art==='cat'){
     for(let i=-1;i<=1;i++)oval(p,'#bf6b42',i*.042,.104,.047,.009,.024,.005,i*.15);
     for(const i of [-1,1])for(const y of [-.019,-.047])cord(p,'#965337',[[i*.135,y,.055],[i*.188,y*1.55+.009,.05]],.004);
    }
    if(art==='bear')oval(p,'#ffe4b7',0,-.038,.063,.067,.049,.009);
    if(panda)for(const i of [-1,1])oval(p,ink,i*.074,.003,.062,.046,.053,.009,-i*.45);
   }
   const z=art==='flower'?.066:art==='star'?.055:.072;
   const sc=art==='flower'?.58:art==='star'?.8:1;
   for(const i of [-1,1]){
    oval(p,ink,i*sc*.064,0,z,.014*sc,.019*sc,.009);
    if(!small)oval(p,white,i*sc*.064-.003,.006,z+.008,.004,.005,.003);
    oval(p,peach,i*sc*.105,-.032*sc,z-.011,.024*sc,.012*sc,.006);
   }
   if(art!=='flower'&&art!=='star')oval(p,ink,0,-.025,z+.002,.015,.01,.008);
   cord(p,ink,[[-.025*sc,-.033*sc,z+.005],[0,-.047*sc,z+.004],[.025*sc,-.033*sc,z+.005]],.0048);
  }
  // Piped canvas body, padded handle, two separate parts to the main zip.
  const round=shape===0?.355:.19;
  cord(root,accent,[[-.139,.445,-.05],[-.103,.578,-.05],[0,.609,-.05],[.103,.578,-.05],[.139,.445,-.05]],.036);
  pad(root,color,0,0,0,.752,.886,.20,round,.075,.134);
  seam(root,accent,0,0,-.092,.898,1.031,round+.073,.014,.202);
  seam(root,accent,0,0,.063,.899,1.031,round+.073,.022,.203);
  seam(root,trim,0,0,.063,.926,1.056,round+.086,.008,.214);
  seam(root,accent,0,0,.158,.825,.953,round+.036,.012,.17);
  pad(root,accent,0,-.442,.001,.761,.061,.22,.03,.046);
  for(const i of [-1,1]){
   const side=group(root,i*.429,-.241,.004);side.rotation.y=i*1.57;
   pad(side,color,0,0,0,.21,.266,.032,.041,.046,.07);
   pad(side,accent,0,.127,.005,.257,.023,.078,.011,.023);
   if(!small)for(let k=-2;k<=2;k++)cord(side,trim,[[k*.046,-.106,.061],[k*.046,.103,.061]],.002);
   if(!small){
    const strap=cord(root,accent,[[i*.155,.377,-.152],[i*.21,.397,-.28],[i*.258,.102,-.386],[i*.263,-.226,-.348],[i*.315,-.382,-.145]],.056);
    strap.scale.z=.87;
    pad(root,gold,i*.266,-.229,-.305,.116,.037,.025,.012,.016);
   }
  }
  if(shape===1){
   pad(root,accent,0,.191,.197,.745,.42,.012,.115,.032,.19);
   pad(root,trim,0,.20,.227,.742,.404,.009,.114,.028,.183);
   for(const i of [-1,1]){
    pad(root,accent,i*.25,-.064,.22,.072,.231,.021,.022,.02);
    oval(root,gold,i*.25,-.134,.257,.033,.033,.015);
   }
  }
  const twin=shape===2;
  for(const k of twin?[-1,1]:[0]){
   const p=group(root,k*.192,shape===1?-.293:-.24,.212),w=(twin?.268:.634),h=shape===1?.165:.298;
   pad(p,accent,0,0,-.012,w+.012,h+.014,.057,.077,.047);
   pad(p,trim,0,0,.031,w,h,.053,.068,.039);
   seam(p,accent,0,0,.093,w+.009,h+.008,.075,.006);
   const y=h*.255;
   pad(p,accent,0,y,.1,w-.044,.015,.003,.006,.007);
   oval(p,gold,w*.364,y,.122,.021,.019,.012);
   pad(p,accent,w*.364-.008,y-.033,.13,.018,.045,.005,.009,.008).rotation.z=-.19;
   if(!k||k===-1){
    pad(p,accent,0,-h*.19,.106,.142,.046,.006,.011,.009);
    for(let j=-1;j<=1;j++)oval(p,white,.043*j,-h*.19,.121,.009,.009,.004);
   }else flower(p,0,-.063,.108,.044);
   if(!small)for(let i=0;i<12;i++){
    const x=(i/11-.5)*(w-.06);
    cord(p,white,[[x-.006,-h*.44,.098],[x+.006,-h*.44,.098]],.003);
   }
  }
  const badge=group(root,0,shape===1?.181:.171,shape===1?.272:.188);sticker(badge,art);
  if(shape===1)badge.scale.setScalar(.83);
  if(!small&&shape!==1)for(const i of [-1,1]){
   flower(root,.261*i,.172+i*.046,.178,.038);
   oval(root,white,.224*i,.265+i*.017,.178,.012,.012,.006);
   oval(root,white,.281*i,.103+i*.023,.178,.012,.012,.006);
  }
  const tab=group(root,.383,.29,.095);tab.rotation.z=.41;
  pad(tab,gold,0,-.016,0,.032,.069,.015,.015,.01);
  const charm=group(root,.406,.276,.124);root.userData.charm=charm;
  if(b.charm!==4){
   cord(charm,gold,[[0,0,0],[.058,-.038,.068],[.068,-.13,.099]],.011);
   const f=group(charm,.068,-.147,.099);
   if(!b.charm){
    for(const i of [-1,1]){
     cord(f,'#498554',[[0,.025,0],[.038*i,-.028,0],[.054*i,-.084,0]],.008);
     oval(f,'#ed4353',i*.057,-.102,0,.056,.058,.055);
     oval(f,white,i*.057-.02,-.084,.047,.009,.011,.006);
    }
    oval(f,green,.045,.004,.01,.058,.024,.012,.18);
   }else if(b.charm===1){
    oval(f,gold,0,-.062,0,.089,.085,.089);
    oval(f,ink,0,-.09,.078,.016,.018,.007);
    oval(f,'#ffe698',0,-.061,0,.095,.016,.095);
   }else if(b.charm===2)star(f,0,-.066,0,.092);
   else flower(f,0,-.064,0,.093);
  }
  root.name='小满的书包';return root;
 }
 // The shoulder pads wrap from the rear panel, over the shoulders and
 // under the arms. Narrow the webbing below the chest for free arm swing.
 function straps(T,harness,b){
  const points=[[.104,.297,-.194],[.111,.317,-.123],[.126,.357,-.059],[.132,.36,.04],
    [.134,.318,.088],[.13,.237,.11],[.134,.163,.1],[.15,.094,.068],
    [.171,.047,.003],[.166,.017,-.086],[.134,.015,-.188]];
  const shade=new T.Color(b.accent),face=new T.Color(b.color);
  const p=[],index=[],col=[],steps=42,around=16;
  for(const sign of [-1,1]){
   const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(sign*x,y,z)));
   for(let i=0;i<=steps;i++){
    const u=i/steps,center=curve.getPointAt(u),dir=curve.getTangentAt(u);
    const across=new T.Vector3(1,0,0).projectOnPlane(dir).normalize();
    const normal=new T.Vector3().crossVectors(dir,across);
    const w=.022-.009*T.MathUtils.smoothstep(u,.55,.71);
    for(let j=0;j<around;j++){
     const a=j*Math.PI*2/around;
     const start=p.length/3,next=start+(j+1===around?1-around:1);
     p.push(...center.clone().addScaledVector(across,w*Math.cos(a)).addScaledVector(normal,.011*Math.sin(a)).toArray());
     col.push(...(Math.sin(a)>.63&&u<.63?face:shade).toArray());
     if(i)index.push(start-around,next-around,start,next-around,next,start);
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(index);g.computeVertexNormals();
  harness.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.87})));
 }
 function wear(T,spine,b){
  const old=spine.getObjectByName('xiaoman-backpack');
  if(old)dispose(old);
  const harness=new T.Group();harness.name='xiaoman-backpack';spine.add(harness);
  const bag=create(T,b,true);harness.add(bag);bag.scale.setScalar(.415);
  bag.rotation.y=Math.PI;bag.position.set(0,.148,-.214);
  straps(T,harness,b);
  return bag;
 }
 function dispose(node){
  node.removeFromParent();
  const all=new Set();node.traverse(m=>{if(m.isMesh){all.add(m.geometry);if(m.material.map)all.add(m.material.map);all.add(m.material)}});
  all.forEach(m=>m.dispose());
 }
 // This version of Three can cache the shadow pass's skin matrices for
 // the next visible frame when shadow updates are intermittent. Refresh
 // after world transforms, before the draw list is built, so rigid props
 // and the skinned rider always use the exact same pose.
 function syncSkin(scene,model){
  const skins=new Set();
  model.traverse(o=>{if(o.isSkinnedMesh)skins.add(o.skeleton)});
  const prior=scene.onBeforeRender;
  scene.onBeforeRender=function(...args){
   prior.apply(this,args);
   for(const skin of skins)skin.update();
  };
 }
 window.BagModel={create,dispose,wear,syncSkin};
})();
