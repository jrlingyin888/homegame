// Accessories are sewn in the same bind pose as the Blender model. One
// skinned group per accessory follows the head for every pose and angle.
(function(){
'use strict';
const {PI,sin,cos,pow,max,abs}=Math,TAU=PI*2;
const bone='head',gold='#ffbd35',cream='#fff7db',ink='#44262a',side=[-1,1];
const run=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i));
const present=id=>id&&id!=='none';
const tint=(k,c,amount,to=cream)=>new k.T.Color(c).lerp(new k.T.Color(to),amount);
function shift(k,start,apply){
  for(const m of k.root.children.slice(start)){
    const g=m.geometry,p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setXYZ(i,...apply(p.getX(i),p.getY(i),p.getZ(i)));
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
}
window.sewUnderHat=function(k,id){
  const covered=present(k.hat),clipped=present(k.clip);
  // Preserve the actual saved style and its ribbons when a hat comes off.
  // The base cap and fringe are the first four pieces of each hairstyle.
  const start=k.root.children.length,move=window.sewHair(k,id);
  if(covered&&(id==='beret'||id==='bow')||(covered||clipped)&&id==='bob'){
    for(const m of k.root.children.slice(start+4)){
      m.removeFromParent();m.geometry.dispose();
    }
  }else if(covered&&id==='buns'){
    shift(k,start+4,(x,y,z)=>[Math.sign(x)*(.26+(abs(x)-.26)*.86),1.59+(y-1.844)*.83,-.139+(z+.04)*.86]);
  }else if(covered&&id==='pony'){
    const tiedLow=k.hat==='bunny'||k.hat==='bucket';
    const base=tiedLow?1.543:1.609;
    shift(k,start+4,(x,y,z)=>[x,base+(y-1.892)*(tiedLow?.69:.76),z-.085]);
    // A visible scrunchie at the new tie point under the back brim.
    for(const d of [-.01,.01]){
      k.thread(run(16,(_,i)=>{
        const a=i*TAU/16;
        return [.188+d+.063*cos(a),base+.041+.062*sin(a),-.294-d+.063*cos(a)];
      }),.014,d<0?k.accent:tint(k,k.accent,.26),bone,true);
    }
    motif(k,.132,base+.044,-.354,-2.92).flower(0,0,0,.034,k.accent,gold);
  }
  return move;
};
// A small local coordinate frame on the surface of the hat or fringe.
function motif(k,x,y,z,yaw=0,lean=0,scale=1){
  const {T}=k;
  const q=new T.Quaternion().setFromEuler(new T.Euler(lean,yaw,0,'YXZ'));
  const at=(a,b,d=0)=>new T.Vector3(a,b,d).multiplyScalar(scale).applyQuaternion(q).add(new T.Vector3(x,y,z));
  function oval(a,b,d,w,h,t,c,angle=0){
    const g=new T.SphereGeometry(1,15,10);
    g.scale(w*scale,h*scale,t*scale).rotateZ(angle).applyQuaternion(q).translate(...at(a,b,d).toArray());
    k.part(g,c,bone);
  }
  function line(points,r,c,closed=false){
    k.thread(points.map(p=>at(...p).toArray()),r*scale,c,bone,closed);
  }
  function shape(path,d,c,depth=.006,edge=.0025){
    const geom=new T.ExtrudeGeometry(path,{steps:1,depth,bevelSegments:2,bevelSize:edge,bevelThickness:edge,curveSegments:10});
    geom.translate(0,0,d).scale(scale,scale,scale).applyQuaternion(q).translate(x,y,z);
    k.part(geom,c,bone);
  }
  function star(a,b,d,r,c,twist=0){
    const path=new T.Shape();
    for(let i=0;i<=10;i++){
      const len=i%2?r*.51:r,u=twist+i*PI/5;
      path[i?'lineTo':'moveTo'](a+len*sin(u),b+len*cos(u));
    }
    shape(path,d,c,r*.105,r*.066);
  }
  function flower(a,b,d,r,c,centre,n=6){
    for(let i=0;i<n;i++){
      const u=i*TAU/n;
      oval(a+.565*r*sin(u),b+.565*r*cos(u),d+.006,.258*r,.448*r,.153*r,c,-u);
    }
    oval(a,b,d+.014,.375*r,.375*r,.204*r,centre);
    oval(a-.10*r,b+.11*r,d+.19*r+.014,.092*r,.076*r,.032*r,cream);
  }
  return {line,shape,star,oval,flower};
}
// The front rises slightly above her fringe. The back fits lower on the
// crown; the tilt and fluting follow each ring, including its piping.
function hatTool(k,tilt=0){
  const {T}=k;
  const point=([height,w,d,rise=0,shiftX=0,shiftZ=0,wave=0],a)=>{
    const x=shiftX+w*sin(a),z=shiftZ-.012+d*cos(a);
    return [x,height+x*tilt+rise*cos(a)+wave*(sin(4*a+.9)+.6*cos(3*a)),z];
  };
  function rows(list,c,count=68){
    const p=[],ix=[];
    for(let i=0;i<list.length;i++){
      for(let j=0;j<count;j++){
        p.push(...point(list[i],TAU*j/count));
        if(!i)continue;
        const l=(i-1)*count+j,r=(i-1)*count+(j+1)%count;
        ix.push(l,r,l+count,r,r+count,l+count);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
    return k.part(g,c,bone);
  }
  const trim=(p,r,c)=>k.thread(run(33,(_,i)=>point(p,i*TAU/33)),r,c,bone,true);
  return {point,rows,trim};
}
function straw(k){
  const {color:c,accent:a}=k,{rows,trim}=hatTool(k,-.047),shade=tint(k,c,.28,'#723419');
  const edge=[1.796,.462,.398,.028,0,0,.011];
  rows([[1.801,.302,.283,.027],[1.809,.366,.347,.027,0,0,.003],[1.799,.448,.388,.027,0,0,.01],
    edge,[1.808,.468,.401,.03,0,0,.011],[1.818,.452,.395,.028,0,0,.011],
    [1.822,.384,.362,.027,0,0,.004],[1.828,.323,.3,.026],[1.83,.315,.298,.026],
    [1.928,.282,.265,.015],[1.966,.257,.24,.01],[1.987,.218,.211,.008],
    [1.994,.152,.146],[1.996,.065,.062],[1.996,0,0]],c);
  trim([1.804,.467,.403,.03,0,0,.011],.0065,shade);
  for(let i=0;i<5;i++){
    trim([1.82+i*.002,.449-i*.024,.39-i*.018,.028,0,0,.010-i*.002],.0025,i%2?shade:tint(k,c,.32));
    trim([1.997,.211-i*.04,.199-i*.038,0,0,0,0],.0022,shade);
  }
  for(let i=0;i<4;i++)trim([1.907+i*.014,.297-i*.007,.279-i*.007,.015],.0028,shade);
  rows([[1.826,.325,.306,.026],[1.843,.323,.301,.026],[1.889,.307,.288,.022],[1.899,.301,.281,.022]],a);
  trim([1.836,.326,.305,.026],.002,cream);
  trim([1.889,.308,.289,.022],.003,tint(k,a,.36));
  const m=motif(k,-.202,1.886,.227,-.59,-.23);
  m.oval(-.048,.009,0,.023,.061,.01,'#478452',1.03);
  m.oval(.032,.044,0,.028,.051,.01,'#71a44e',-.52);
  m.flower(0,0,.001,.076,gold,'#783f21',11);
  for(let i=0;i<7;i++)m.oval(.017*sin(i*TAU/7),.017*cos(i*TAU/7),.031,.0029,.0029,.002,'#efb650');
}
function cap(k){
  const {T,color:c,accent:a}=k,{rows,trim,point}=hatTool(k);
  const base=[[1.758,.32,.301,.027],[1.85,.315,.302,.022],[1.919,.289,.276,.011],
    [1.973,.232,.228,.005],[2.004,.153,.143],[2.019,.078,.07],[2.024,0,0]];
  rows(base,c);
  const seam=tint(k,c,.17);
  for(let i=0;i<6;i++)k.thread(base.map(p=>point(p,TAU*(.5+i)/6)),.0037,seam,bone);
  trim([1.765,.32,.302,.027],.008,tint(k,c,.32,ink));
  k.oval(0,2.026,-.012,.041,.021,.04,a,bone);
  // The swept peak has a soft downward roll at both temples.
  const peak=(i,t,dy=0)=>{
    const radius=1-i*i,u=i*1.32;
    return [(.322+.088*t*radius)*sin(u),1.798-.033*i*i+.011*t-.027*t*t*radius+dy,
      -.012+.304*cos(u)+.142*t*pow(max(0,radius),.73)];
  };
  const p=[],ix=[],count=40;
  for(let i=0;i<=count;i++){
    const u=i*2/count-1;
    const path=[[0,.001],[.51,.001],[.98,0],[1,-.006],[.98,-.012],[.5,-.014],[0,-.017]];
    for(let j=0;j<path.length;j++){
      p.push(...peak(u,...path[j]));
      if(i&&j){const b=(i-1)*path.length+j-1,r=b+path.length;ix.push(b,b+1,r,b+1,r+1,r);}
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));k.part(g,a,bone);
  k.thread(run(32,t=>peak(1.92*t-.96,.907,.003)),.003,cream,bone);
  const mark=motif(k,0,1.899,.282,0,-.25);
  mark.oval(0,0,0,.080,.080,.012,cream);
  mark.oval(0,0,.009,.068,.068,.009,a);
  mark.star(0,.002,.019,.057,cream,-.12);
  for(const s of side){
    const hole=motif(k,s*.266,1.928,.101,s*1.166,-.38);
    hole.oval(0,0,0,.012,.012,.004,cream);hole.oval(0,0,.003,.008,.008,.005,ink);
  }
}
function beret(k){
  const {color:c,accent:a}=k,{rows,trim}=hatTool(k,-.11);
  rows([[1.799,.307,.29,.022],[1.803,.319,.306,.022],[1.84,.309,.29,.02],[1.855,.3,.281,.017]],tint(k,c,.34,ink));
  trim([1.807,.32,.305,.022],.0048,a);
  rows([[1.837,.293,.28,.025],[1.849,.33,.298,.024,.018],[1.878,.344,.313,.02,.033],
    [1.929,.345,.311,.011,.043],[1.979,.296,.278,.006,.048],[2.014,.212,.197,.002,.045],
    [2.027,.126,.112,0,.037],[2.033,0,0,0,.034]],c);
  trim([1.867,.346,.31,.021,.034],.0044,tint(k,c,.16,ink));
  k.thread([[.037,2.023,-.021],[.044,2.055,-.017],[.078,2.063,-.015]],.0138,a,bone);
  k.oval(.078,2.063,-.015,.014,.014,.014,a,bone);
  const m=motif(k,-.168,1.904,.254,-.53,-.14);
  for(let i=0;i<3;i++){
    m.oval(-.024*i,.011*(i%2),.002,.013,.013,.011,a);
    m.oval(-.024*i-.003,.011*(i%2)+.004,.012,.0035,.0035,.002,cream);
  }
}
function beanie(k){
  const {color:c,accent:a}=k,{rows,trim,point}=hatTool(k);
  const dome=[[1.815,.331,.305,.029],[1.904,.31,.289,.02],[1.968,.276,.253,.015],
    [2.008,.221,.208,.01],[2.036,.151,.144,.005],[2.05,.071,.066],[2.053,0,0]];
  rows(dome,c);
  const rib=tint(k,c,.16,ink);
  for(let i=0;i<21;i++)k.thread(dome.slice(0,-1).map(p=>point(p,TAU*i/21)),.0054,rib,bone);
  const band=[[1.735,.311,.295,.043],[1.74,.334,.314,.043],[1.752,.341,.322,.042],[1.84,.336,.319,.036],
    [1.854,.328,.307,.036],[1.853,.305,.282,.032]];
  rows(band,c);
  for(let i=0;i<57;i++){
    const coords=band.slice(1,5).map(p=>point(p,TAU*i/57));
    k.thread(coords,.0056,tint(k,c,.055),bone);
  }
  trim([1.752,.342,.322,.042],.0075,a);
  trim([1.832,.338,.317,.038],.004,a);
  const snow=motif(k,-.143,1.826,.281,-.42,-.15);
  snow.oval(0,0,-.002,.059,.052,.017,a);
  snow.oval(0,0,.006,.049,.044,.012,cream);
  snow.star(0,0,.017,.037,c);
  k.oval(-.022,2.088,-.036,.087,.08,.083,a,bone);
  for(let i=0;i<32;i++){
    const u=i*2.4,v=Math.acos(1-2*(i+.5)/32);
    k.oval(-.022+.065*sin(v)*cos(u),2.088+.061*cos(v),-.036+.065*sin(v)*sin(u),
      .027,.027,.027,tint(k,a,i%3*.061),bone);
  }
}
function bucket(k){
  const {color:c,accent:a}=k,{rows,trim}=hatTool(k,.025);
  const edge=[1.713,.404,.363,.071,0,0,.004];
  rows([[1.732,.312,.294,.071],edge,[1.722,.408,.366,.07,0,0,.004],
    [1.794,.346,.324,.039],[1.811,.333,.312,.033],[1.950,.286,.265,.012],
    [1.977,.272,.248,.007],[1.989,.247,.228,.005],[1.995,.178,.166],[1.997,0,0]],c);
  trim([1.721,.405,.364,.07,0,0,.004],.009,a);
  for(let i=0;i<3;i++)trim([1.74+.019*i,.395-.016*i,.358-.011*i,.064-.008*i,0,0,.003],.0023,tint(k,c,.46));
  trim([1.807,.338,.316,.033],.005,tint(k,c,.27,ink));
  trim([1.977,.274,.25,.007],.004,tint(k,c,.28));
  for(const s of side){
    k.oval(s*.242,1.983,.026,.092,.094,.045,c,bone);
    k.oval(s*.242,1.985,.054,.063,.067,.023,a,bone);
    const m=motif(k,s*.081,1.931,.254,s*.28,-.32);
    m.oval(0,0,0,.014,.018,.008,ink);m.oval(-.004,.006,.007,.0047,.0047,.002,cream);
    m.oval(s*.016,-.036,.009,.019,.008,.003,'#fb986f');
  }
  const bear=motif(k,0,1.901,.281,0,-.24);
  bear.oval(0,0,.002,.061,.042,.018,cream);
  bear.oval(0,.013,.019,.016,.011,.007,ink);
  for(const s of side)bear.line([[0,.014,.025],[0,-.006,.022],[s*.014,-.016,.02],[s*.022,-.01,.018]],.003,ink);
}
function bunny(k){
  const {color:c,accent:a}=k,{rows,trim}=hatTool(k);
  rows([[1.708,.322,.292,.064],[1.751,.336,.313,.053],[1.834,.327,.304,.024],
    [1.921,.284,.272,.014],[1.983,.213,.202,.005],[2.013,.12,.114],[2.024,0,0]],c);
  trim([1.721,.33,.303,.065],.011,a);
  for(let i=0;i<34;i++){
    const u=i*TAU/34;
    k.oval(.322*sin(u),1.71+.065*cos(u),-.012+.292*cos(u),.033,.026,.032,c,bone);
  }
  for(const s of side){
    const tilt=s===1?-.32:.21;
    k.oval(s*.162,2.039,-.007,.071,.151,.056,c,bone,tilt);
    k.oval(s*.164,2.055,.034,.044,.105,.022,a,bone,tilt);
    const m=motif(k,s*.073,1.905,.274,s*.25,-.28);
    m.oval(0,0,.002,.011,.018,.009,ink);m.oval(-.003,.005,.01,.004,.004,.002,cream);
    m.oval(s*.013,-.032,.005,.022,.01,.006,'#ff9999');
    m.oval(s*.013,-.032,.011,.014,.002,.001,cream,-.39);
  }
  const face=motif(k,0,1.882,.286,0,-.19);
  face.oval(0,0,.004,.014,.009,.008,'#d5667e');
  for(const s of side)face.line([[0,0,.01],[0,-.009,.011],[s*.013,-.017,.012],[s*.022,-.012,.011]],.0036,ink);
}
window.sewHat=function(k,id){
  if(present(id))({straw,cap,beret,beanie,bucket,bunny})[id](k);
};

window.sewClip=function(k,id){
  if(!present(id))return;
  const {T,color:c,accent:a}=k;
  const hat=present(k.hat)?k.hat:k.hair==='beret'?'classic':'none';
  // Pin to the outer layer. The local frame follows the surface normal.
  const anchors={
    none:[.197,1.757,.213,.64,-.09,.89],
    classic:[-.154,1.86,.222,-.52,-.19,.92],
    straw:[.176,1.892,.241,.61,-.25,.97],
    cap:[.192,1.903,.223,.65,-.21,.95],
    beret:[.219,1.874,.259,.56,-.15,1],
    beanie:[.169,1.83,.272,.51,-.12,.96],
    bucket:[.214,1.901,.201,.70,-.27,.88],
    bunny:[.209,1.866,.212,.65,-.15,.92]
  };
  const m=motif(k,...(k.display?[0,1.6,.3]:anchors[hat]));
  const {line,oval,star,shape,flower}=m;
  // A spring bar underneath the ornament, visible with an empty space behind the clasp.
  oval(0,0,-.004,.034,.009,.014,'#bd853a',.12);
  if(id==='daisy'){
    oval(.033,-.02,0,.019,.04,.012,'#71ae66',-.94);
    flower(-.017,.002,.001,.057,c,a,7);
    flower(.039,.021,.008,.033,cream,a);
  }else if(id==='star'){
    const p=new T.Shape();
    p.moveTo(.003,.055);
    p.bezierCurveTo(-.083,.068,-.088,-.071,-.005,-.059);
    p.quadraticCurveTo(.024,-.055,.031,-.026);
    p.bezierCurveTo(-.031,-.056,-.051,.035,.003,.055);
    shape(p,0,c);
    star(.025,.009,.012,.043,a,-.23);
    star(-.002,.059,.004,.015,cream,-.35);
    oval(.059,.049,.012,.009,.009,.009,c);
  }else if(id==='cherry'){
    for(const s of side){
      line([[-.014,.043,0],[s*.028,.014,.007],[s*.033,-.017,.01]],.005,a);
      const y=s*.009-.023;
      oval(.032*s,y,.012,.033,.033,.027,c);
      oval(.032*s-.009,y+.012,.036,.008,.007,.004,cream);
    }
    oval(.017,.041,.006,.042,.016,.01,a,.33);
    line([[-.012,.041,.014],[.022,.045,.017],[.041,.05,.014]],.002,tint(k,a,.38));
  }else if(id==='bow'){
    for(const s of side){
      const path=new T.Shape();
      path.moveTo(0,0);
      path.bezierCurveTo(.038*s,.038,.082*s,.081,.075*s,.013);
      path.bezierCurveTo(.077*s,-.036,.055*s,-.034,0,0);
      shape(path,0,c,.015,.004);
      oval(.025*s,-.026,.002,.014,.038,.008,c,s*.45);
      line([[s*.014,.005,.019],[s*.035,.012,.02],[s*.055,.013,.019]],.004,a);
    }
    oval(0,0,.015,.021,.021,.017,a);
    oval(-.004,.004,.03,.006,.006,.003,cream);
  }else if(id==='butterfly'){
    for(const s of side){
      oval(.036*s,.019,.002,.027,.052,.012,c,-s*.77);
      oval(.033*s,-.023,.004,.023,.031,.011,a,s*.65);
      oval(.045*s,.031,.013,.014,.022,.004,a,-s*.77);
      oval(.04*s,-.029,.014,.009,.009,.005,cream);
      oval(.047*s,.037,.017,.005,.005,.003,cream);
      line([[0,.006,.016],[.008*s,.034,.01],[.016*s,.042,.009]],.0028,ink);
      oval(s*.016,.042,.01,.005,.005,.005,gold);
    }
    oval(0,-.002,.019,.01,.035,.01,gold);
  }else if(id==='rainbow'){
    for(const [i,color] of [c,gold,'#69c18e',a].entries()){
      const r=.068-i*.014;
      line(run(15,t=>[r*cos(t*PI),-.022+r*sin(t*PI),.006]),.008,color);
    }
    for(const s of side){
      oval(s*.053,-.025,.014,.031,.013,.012,cream);
      oval(s*.057,-.015,.018,.016,.017,.012,cream);
    }
  }
};
})();
