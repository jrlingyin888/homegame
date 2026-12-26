// Augment the game's original Blender export directly, leaving all animation
// streams, facial morphs and inverse bind matrices byte-for-byte intact.
// Run node tools/build-wardrobe.cjs after exporting the Blender school rig.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const home=path.join(__dirname,'..');
const T=require(path.join(home,'vendor/three.min.js'));
const source=fs.readFileSync(path.join(home,'assets/xiaoman-school.glb'));
const len=source.readUInt32LE(12),{sin,cos,PI}=Math;
const {smoothstep}=T.MathUtils;
const vec=(...xyz)=>new T.Vector3(...xyz);
const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const le=x=>{const b=Buffer.alloc(4);b.writeUInt32LE(x);return b};
function make(look){
  const g=JSON.parse(source.subarray(20,20+len).toString());
  const bin=Buffer.from(source.subarray(len+28));
  const blocks=[bin];let size=bin.length;
  function array(i){
    const a=g.accessors[i],b=g.bufferViews[a.bufferView];
    if(b.byteStride)throw Error('Expected contiguous Blender buffer');
    return new types[a.componentType](bin.buffer,bin.byteOffset+(b.byteOffset||0)+(a.byteOffset||0),a.count*widths[a.type]);
  }
  function bounds(pos){
    const max=[-Infinity,-Infinity,-Infinity],min=max.map(x=>-x);
    for(let i=0;i<pos.length;i++){
      max[i%3]=Math.max(max[i%3],pos[i]);
      min[i%3]=Math.min(min[i%3],pos[i]);
    }
    return {min,max};
  }
  function store(data,type,componentType=5126,isPosition=false){
    const values=new types[componentType](data),block=Buffer.from(values.buffer),extra=(4-block.length%4)%4;
    const view=g.bufferViews.push({buffer:0,byteOffset:size,byteLength:block.length,target:type==='SCALAR'?34963:34962})-1;
    size+=block.length+extra;blocks.push(block,Buffer.alloc(extra));
    const field={bufferView:view,type,componentType,count:values.length/widths[type]};
    if(isPosition)Object.assign(field,bounds(values));
    return g.accessors.push(field)-1;
  }
  const body=g.meshes.find(m=>m.name==='Sunflower dungarees');
  const hair=g.meshes.find(m=>m.name==='Chestnut bob and daisy');
  if(!body||!hair||g.materials[20]?.name!=='Xiaoman / Denim'||g.materials[25]?.name!=='Xiaoman / Leather')
    throw Error('Unexpected school model: check the Blender material slots before rebuilding.');
  const joint=Object.fromEntries(g.skins[0].joints.map((id,index)=>[g.nodes[id].name,index]));
  const A=look==='a',B=look==='b',C=look==='c';
  const accent=A?'538568':B?'F45B58':'285997',trim=A?'F9BB39':B?'FFB04B':'7AB6DB';
  const white='FFFCED',navy='294D7C',skin='FFCEAA';
  function tint(i,rgb){
    const pbr=g.materials[i].pbrMetallicRoughness;
    pbr.baseColorFactor=[...new T.Color('#'+rgb).toArray(),1];
  }
  tint(20,A?'4B8669':B?'874065':navy);tint(21,A?'79AA85':accent);
  tint(22,A?'F3D57B':trim);tint(24,A?'C38C54':accent);tint(25,white);tint(23,white);tint(26,accent);
  if(!A){tint(18,B?'FF896D':white);tint(19,accent)}
  // Cut along the original leg rings. Retain the original hip seam and
  // only remove whole connected triangles, preserving joint interpolation.
  const hem=A?.532:B?.584:.532;
  body.primitives=body.primitives.filter(p=>{
    const mat=p.material,idx=array(p.indices),pos=array(p.attributes.POSITION);
    const used=[];
    for(let j=0;j<idx.length;j+=3){
      const f=[idx[j],idx[j+1],idx[j+2]];
      const y=f.map(i=>pos[3*i+1]);
      if([20,21,22].includes(mat)){
        if(Math.min(...y)<hem-.0001)continue;
        if(!A&&Math.max(...y)>.875)continue;
      }
      if(!A&&(mat===16||mat===17&&y[0]>.5))continue;
      used.push(...f);
    }
    if(!used.length)return false;
    if(used.length!==idx.length)p.indices=store(used,'SCALAR',5123);
    if([20,21,22].includes(mat)){
      // The long outfit used a wide transition into the hip. With a short
      // hem, keep the whole leg opening attached to the thigh at high lift.
      const j=array(p.attributes.JOINTS_0),w=array(p.attributes.WEIGHTS_0);
      for(let k=0;k<pos.length/3;k++){
        const y=pos[3*k+1],x=pos[3*k];
        if(y>.677)continue;
        const hip=(1-smoothstep(Math.abs(x),0,.092))*smoothstep(y,.608,.708);
        j.set([joint[x>0?'thigh.L':'thigh.R'],joint.pelvis,0,0],4*k);w.set([1-hip,hip,0,0],4*k);
      }
    }
    // Preserve the original toe and heel contacts used by gait.js. Narrow
    // the uppers and remove some bulk from the sides of the rubber sole.
    if([23,24,25,26,17].includes(mat)){
      for(let j=0;j<pos.length;j+=3){
        const h=pos[j+1];if(h>.145)continue;
        const mid=Math.sign(pos[j])*.113;
        pos[j]=mid+(pos[j]-mid)*(.867+.133*smoothstep(h,.079,.145));
      }
      Object.assign(g.accessors[p.attributes.POSITION],bounds(pos));
    }
    return true;
  });
  // Pull the nape in and up into a shorter, gathered shape for the buns.
  if(B)for(const p of hair.primitives){
    const pos=array(p.attributes.POSITION);
    for(let j=0;j<pos.length;j+=3){
      const w=1-smoothstep(pos[j+1],1.31,1.594);
      pos[j]*=1-.197*w;pos[j+2]*=1-.288*w;pos[j+1]+=.117*w;
    }
    Object.assign(g.accessors[p.attributes.POSITION],bounds(pos));
  }
  if(C)for(const p of hair.primitives){
    // Follow the tilted brim so the bangs tuck underneath the cap.
    const pos=array(p.attributes.POSITION);
    for(let j=0;j<pos.length;j+=3){
      const w=smoothstep(pos[j+1]-pos[j]*.14,1.795,1.836);
      pos[j]*=1-.204*w;pos[j+2]*=1-.204*w;
    }
    Object.assign(g.accessors[p.attributes.POSITION],bounds(pos));
  }
  const materials=new Map(),groups=new Map();
  function part(geo,color,bone){
    const target=bone==='head'?hair:body;
    if(!materials.has(color)){
      materials.set(color,g.materials.push({name:'Xiaoman / Thread '+color,doubleSided:true,
        pbrMetallicRoughness:{roughnessFactor:.81,metallicFactor:0,baseColorFactor:[...new T.Color('#'+color).toArray(),1]}})-1);
    }
    const key=(target===hair?'cap':'costume')+color;
    if(!groups.has(key))groups.set(key,{target,color,position:[],normal:[],joints:[],weights:[],indices:[]});
    const item=groups.get(key),base=item.position.length/3;
    const a=geo.attributes;
    for(let j=0;j<a.position.count;j++){
      const point=vec().fromBufferAttribute(a.position,j);
      item.position.push(...point.toArray());item.normal.push(...vec().fromBufferAttribute(a.normal,j).normalize().toArray());
      const mix=typeof bone==='function'?bone(point):[[bone,1]];
      for(let i=0;i<4;i++){
        const [id,value]=mix[i]||['pelvis',0];
        if(joint[id]===undefined)throw Error(id);
        item.joints.push(joint[id]);item.weights.push(value);
      }
    }
    for(const i of geo.index.array)item.indices.push(i+base);
  }
  function oval(x,y,z,rx,ry,rz,color,bone,rot=0){
    const geo=new T.SphereGeometry(1,14,9);
    geo.scale(rx,ry,rz);geo.rotateZ(rot);geo.translate(x,y,z);part(geo,color,bone);
  }
  function thread(coords,r,color,bone,closed=false){
    const curve=new T.CatmullRomCurve3(coords.map(p=>vec(...p)),closed);
    part(new T.TubeGeometry(curve,Math.max(coords.length*2,8),r,6,closed),color,bone);
  }
  // Closed elliptical row around a body or limb, bottom to top.
  function loft(rows,color,bone,count=26){
    const v=[],idx=[];
    rows.forEach(([x,y,z,w,d],j)=>{
      for(let i=0;i<count;i++){
        const a=i*2*PI/count;
        v.push(x+w*sin(a),y,z+d*cos(a));
        if(j){
          const b=(j-1)*count+i,n=(j-1)*count+(i+1)%count;
          idx.push(b,n,b+count,n,n+count,b+count);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
    part(geo,color,bone);
  }
  function daisy(x,y,z,r,bone){
    for(let j=0;j<5;j++){
      const a=j*PI*.4;
      oval(x+sin(a)*.59*r,y+cos(a)*.59*r,z,.393*r,.37*r,.158*r,'FFF7D3',bone);
    }
    oval(x,y,z+.14*r,.39*r,.39*r,.2*r,'FFB849',bone);
  }
  const blend=(a,b,t)=>[[a,1-t],[b,t]];
  const torso=p=>blend('pelvis','spine',smoothstep(p.y,.86,1.01));
  for(const sign of [-1,1]){
    const suffix=sign===1?'.L':'.R',x=.113*sign;
    const foot='foot'+suffix,shin='shin'+suffix,thigh='thigh'+suffix;
    const leg=p=>blend(shin,thigh,smoothstep(p.y,.35,.48));
    function legRows(rows,col){loft(rows.map(([y,z,w,d])=>[x,y,z,w,d]),col,leg)}
    legRows([[.133,0,.043,.044],[.179,0,.043,.049],[.23,0,.047,.052],[.289,-.002,.053,.057],
      [.335,.003,.057,.059],[.373,.011,.056,.058],[.393,.013,.055,.058],[.419,.014,.056,.061],
      [.437,.013,.058,.062],[.465,.009,.062,.066],[.493,.006,.066,.072],[hem,.002,.071,.081],
      [hem+.015,0,.059,.072]],skin);
    const sock=A?.263:B?.222:.335;
    legRows([[.143,0,.05,.056],[.168,0,.055,.06],[.193,0,.051,.056],[sock-.041,0,.057,.06],
      [sock-.017,0,.059,.064],[sock,0,.057,.063],[sock+.004,0,.049,.055]],white);
    for(const [y,col] of [[sock-.033,accent],[sock-.017,trim]])legRows([[y,0,.06,.065],[y+.009,0,.06,.065]],col);
    const w=B?.098:.094;
    legRows([[hem-.015,0,.078,.084],[hem-.012,0,w,.109],[hem+.021,0,w+.003,.111],[hem+.033,-.002,w-.002,.107]],A?'80B492':accent);
    legRows([[hem-.003,0,w+.003,.111],[hem+.004,0,w+.003,.111]],A?'EBD585':white);
    // Coloured sidewall, raised heel loops and a little running stripe.
    for(const k of [-1,1]){
      thread([[x+k*.053,.061,-.028],[x+k*.061,.04,.053],[x+k*.052,.041,.137]],.006,accent,foot);
      thread([[x+k*.062,.071,.018],[x+k*.062,.05,.054],[x+k*.061,.069,.098]],.006,trim,foot);
    }
    thread([[x-.015,.071,-.063],[x-.012,.113,-.072],[x+.011,.113,-.072],[x+.015,.071,-.063]],.005,accent,foot);
    if(B){
      const arm=p=>blend('forearm'+suffix,'upper_arm'+suffix,smoothstep(p.y,.923,1.043));
      for(const [h,c] of [[1.05,white],[1.026,accent],[.934,white]]){
        const cx=sign*(.24+(1.108-h)*.105);
        loft([[cx,h-.008,0,.065,.067],[cx,h+.008,0,.065,.067]],c,arm);
      }
      for(const delta of [-.024,.004])thread([[sign*.191,.853,.042],[sign*.204,.765,.028],[sign*.208,.652,.016],[sign*.21,.601,.022]].map(([x,y,z])=>[x,y,z+delta]),.006,white,leg);
    }
  }
  if(!A){
    const coat=B?'FF896D':white;
    loft([[0,.827,-.012,.204,.13],[0,.841,-.011,.215,.134],[0,.881,-.01,.211,.132],
      [0,.935,-.009,.187,.121],[0,1.008,-.008,.174,.113],[0,1.055,-.008,.178,.112],
      [0,1.107,-.008,.185,.114]],coat,torso);
    for(const [y,c] of [[.837,accent],[.855,white],[.872,accent]]){
      loft([[0,y-.007,-.011,.216,.136],[0,y+.006,-.011,.216,.136]],c,torso);
    }
  }
  if(B){
    for(const sign of [-1,1]){
      // Each bun has a ribbon band and individually wound strands.
      const x=.259*sign,y=1.843,z=-.049;
      oval(x,y,z,.121,.124,.117,'382325','head');
      for(let i=-2;i<=2;i++){
        const a=i*.027;
        thread(Array.from({length:16},(_,j)=>{
          const t=j*.125*PI,r=Math.sqrt(.121*.121-a*a);
          return [x+a*cos(.61)-sin(.61)*sin(t)*r,y+sin(t)*r*cos(.61)+a*sin(.61),z+cos(t)*r];
        }),.006,i%2?'432826':'4E302C','head',true);
      }
      oval(sign*.259,1.791,.063,.061,.025,.024,accent,'head',sign*.41);
      oval(sign*.307,1.787,.067,.043,.027,.023,trim,'head',sign*-.47);
      daisy(sign*.275,1.806,.084,.034,'head');
      thread([[sign*.012,1.105,.114],[sign*.096,1.157,.098],[sign*.169,1.214,.067]],.019,white,'spine');
      thread([[sign*.013,1.073,.117],[sign*.103,1.127,.101],[sign*.18,1.185,.064]],.009,accent,'spine');
      thread([[sign*.059,.878,.122],[sign*.108,.953,.098],[sign*.139,.988,.067]],.009,white,torso);
    }
    thread([[0,.84,.124],[0,.92,.116],[0,1.008,.106],[0,1.153,.115],[0,1.211,.104],[0,1.277,.077]],.006,white,torso);
    oval(0,1.209,.123,.013,.021,.008,trim,'spine');
    daisy(-.086,1.029,.092,.034,'spine');
    loft([[0,1.25,-.006,.137,.095],[0,1.304,-.006,.104,.089],[0,1.316,-.006,.094,.081]],accent,'spine');
  }
  if(C){
    // Sailor collar, embroidered border, and a softly tied red neckerchief.
    const cape=new T.PlaneGeometry(.30,.134,16,12);
    const corners=cape.attributes.position;
    const back=(x,y)=>-.146+.028*(x/.15)**2+.039*((y-1.12)/.134)**2;
    for(let j=0;j<corners.count;j++){
      const x=corners.getX(j),y=1.187+corners.getY(j);
      corners.setXYZ(j,x,y,back(x,y));
    }
    cape.computeVertexNormals();part(cape,accent,'spine');
    thread(Array.from({length:15},(_,i)=>[(i-7)*.019,1.14,back((i-7)*.019,1.14)-.005]),.005,white,'spine');
    for(const sign of [-1,1]){
      const tape=[[sign*.021,1.121,.12],[sign*.086,1.17,.105],[sign*.139,1.229,.074],
                  [sign*.15,1.258,-.004],[sign*.146,1.21,-.085],[sign*.139,1.126,-.106]];
      thread(tape,.038,accent,'spine');
      thread(tape.map(([x,y,z])=>[x,y+.008,z+(z>0?.036:-.036)]),.005,white,'spine');
      oval(sign*.044,1.11,.162,.059,.031,.024,'E24D50','spine',sign*.482);
      oval(sign*.029,1.041,.139,.018,.068,.014,'D93948','spine',sign*.292);
    }
    oval(0,1.099,.171,.024,.025,.021,'FFB849','spine');
    daisy(-.128,.942,.094,.027,torso);
    // Soft beret, contrasting welt and soft gold button.
    oval(.042,1.893,-.025,.296,.132,.274,accent,'head',.19);
    oval(.008,1.868,-.012,.285,.083,.268,accent,'head',.143);
    const welt=Array.from({length:36},(_,j)=>{
      const t=j*PI/18;
      return [.269*sin(t),1.837+.038*sin(t),.251*cos(t)-.012];
    });
    thread(welt,.019,navy,'head',true);
    thread(welt.map(([x,y,z])=>[x*1.06,y-.008,z*1.07]),.003,trim,'head',true);
    oval(.092,2.024,-.023,.031,.018,.03,'FFBD4B','head');
    daisy(.155,1.889,.222,.042,'head');
    for(const sign of [-1,1]){
      const arm=p=>blend('forearm'+(sign===1?'.L':'.R'),'upper_arm'+(sign===1?'.L':'.R'),smoothstep(p.y,.923,1.043));
      loft([[sign*.24,1.087,.003,.069,.071],[sign*.24,1.109,.003,.069,.071]],navy,arm);
      loft([[sign*.24,1.078,.003,.068,.071],[sign*.24,1.086,.003,.068,.071]],trim,arm);
    }
  }
  for(const s of groups.values()){
    const attributes={POSITION:store(s.position,'VEC3',5126,true),NORMAL:store(s.normal,'VEC3'),
      JOINTS_0:store(s.joints,'VEC4',5121),WEIGHTS_0:store(s.weights,'VEC4')};
    s.target.primitives.push({attributes,indices:store(s.indices,'SCALAR',5123),material:materials.get(s.color)});
  }
  return {g,data:Buffer.concat(blocks),hair,body};
}

// All three looks use the same armature, eyes, hands, and 26 animation
// clips. Keep shared geometry (including topology, weights, and materials)
// only once. There is no runtime rebuild or download on an outfit change.
function buildWardrobe(){
  const base=make('a');
  const g={...base.g,meshes:[],accessors:[],bufferViews:[],materials:[]};
  const blocks=[],views=new Map(),accessors=new Map(),materials=new Map();
  let size=0;
  function register(key,map,list,value){
    if(!map.has(key))map.set(key,list.push(value)-1);
    return map.get(key);
  }
  function view(source,id,packRigid=false){
    const description=source.g.bufferViews[id],offset=description.byteOffset||0;
    let block=source.data.subarray(offset,offset+description.byteLength);
    if(packRigid){
      // A rigid head or hand has weights of exactly 0 and 1. glTF supports
      // lossless normalized bytes here. Leave all soft blends in float32.
      const weights=new Float32Array(block.buffer,block.byteOffset,block.length/4);
      block=Buffer.from(Uint8Array.from(weights,n=>n*255));
    }
    const key=[description.target,description.byteStride,block.toString('base64')].join('/');
    if(!views.has(key)){
      const padding=(4-block.length%4)%4;
      const desc={...description,byteOffset:size,byteLength:block.length};
      views.set(key,g.bufferViews.push(desc)-1);
      blocks.push(block,Buffer.alloc(padding));size+=block.length+padding;
    }
    return views.get(key);
  }
  function accessor(source,index,type){
    const field={...source.g.accessors[index]};
    if(field.bufferView!==undefined){
      let rigid=false;
      if(type==='WEIGHTS_0'&&field.componentType===5126&&!field.sparse){
        const v=source.g.bufferViews[field.bufferView],start=source.data.byteOffset+(v.byteOffset||0);
        rigid=!v.byteStride&&!field.byteOffset&&v.byteLength===16*field.count&&
          new Float32Array(source.data.buffer,start,field.count*4).every(n=>n===0||n===1);
        if(rigid){field.componentType=5121;field.normalized=true}
      }
      field.bufferView=view(source,field.bufferView,rigid);
    }
    if(field.sparse){
      const remap=x=>({...x,bufferView:view(source,x.bufferView)});
      field.sparse={...field.sparse,indices:remap(field.sparse.indices),values:remap(field.sparse.values)};
    }
    return register(JSON.stringify(field),accessors,g.accessors,field);
  }
  function assemble(source,m,name=m.name){
    const attributes=entry=>Object.fromEntries(Object.entries(entry).map(([k,i])=>[k,accessor(source,i,k)]));
    const primitives=m.primitives.map(p=>{
      const mat=source.g.materials[p.material];
      const material=register(JSON.stringify(mat),materials,g.materials,mat);
      const part={...p,material,indices:accessor(source,p.indices),attributes:attributes(p.attributes)};
      if(p.targets)part.targets=p.targets.map(attributes);
      return part;
    });
    return g.meshes.push({...m,name,primitives})-1;
  }
  for(const m of base.g.meshes)assemble(base,m);
  for(const skin of g.skins)skin.inverseBindMatrices=accessor(base,skin.inverseBindMatrices);
  for(const clip of g.animations)for(const sampler of clip.samplers){
    sampler.input=accessor(base,sampler.input);
    sampler.output=accessor(base,sampler.output);
  }
  const avatar=g.nodes.find(n=>n.name==='Xiaoman');
  avatar.extras={schoolWardrobe:true,look:'b',helmet:false};
  for(const layer of ['hair','body']){
    const index=base.g.meshes.indexOf(base[layer]);
    const node=g.nodes.find(n=>n.mesh===index);
    node.extras={look:'a',layer};
  }
  for(const look of ['b','c']){
    const variant=make(look);
    for(const layer of ['hair','body']){
      const name='School '+look+' '+layer;
      const mesh=assemble(variant,variant[layer],name);
      avatar.children.push(g.nodes.push({name,mesh,skin:0,extras:{look,layer}})-1);
    }
  }
  g.buffers=[{byteLength:size}];
  const json=Buffer.from(JSON.stringify(g));
  const meta=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  return Buffer.concat([Buffer.from('glTF'),le(2),le(28+meta.length+size),le(meta.length),Buffer.from('JSON'),
    meta,le(size),Buffer.from('BIN\0'),...blocks]);
}
if(require.main===module){
  const out=buildWardrobe();
  fs.writeFileSync(path.join(home,'assets/xiaoman-wardrobe.glb'),out);
  console.log('小满的三套服装已生成，合并后 '+Math.round(out.length/1024)+' KiB');
}
module.exports=buildWardrobe;
