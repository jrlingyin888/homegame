// All clothes are drawn on the exported school rig, in its bind space.
(function(){
'use strict';
const registry=new WeakMap();
function prepare(model){
  if(registry.has(model))return registry.get(model);
  const bones={},pieces=new Map();
  let actor,ref;
  model.scene.traverse(o=>{
    if(o.userData.schoolWardrobe)actor=o;
    if(o.isBone)bones[o.userData.name||o.name]=o;
    const {layer,look}=o.userData;
    if(layer==='body'||layer==='hair'){
      o.visible=false;
      for(const child of o.children){
        if(!child.isSkinnedMesh)continue;
        const i=model.parser.associations.get(child.material).materials;
        pieces.set(look+'/'+layer+'/'+i,child);
        ref=child;
      }
    }
  });
  const names=Object.fromEntries(ref.skeleton.bones.map((b,i)=>[b.userData.name||b.name,i]));
  const info={actor,bones,pieces,ref,names};
  registry.set(model,info);return info;
}
window.makeKit=function makeKit(model,slot,config){
  const T=window.THREE,{actor,bones,pieces,ref,names}=prepare(model);
  const {color,accent,pattern}=config;
  const root=new T.Group();root.name='atelier-'+slot;actor.add(root);
  const V=(...a)=>new T.Vector3(...a);
  const rgb=c=>new T.Color(typeof c==='string'&&/^[A-F0-9]{6}$/i.test(c)?'#'+c:c);
  const mix=(c,s)=>'#'+rgb(color).lerp(rgb(c),s).getHexString();
  const dark=mix('#301c31',.53),light=mix('#fff2d9',.32),white='#fffbed',skin='#ffceaa';
  const mats=new Map(),maps=new Set(),updates=[];
  function attach(g,material){
    const mesh=new T.SkinnedMesh(g,material);
    mesh.bind(ref.skeleton,ref.bindMatrix);mesh.frustumCulled=false;
    mesh.castShadow=ref.castShadow;
    root.add(mesh);return mesh;
  }
  function mount(g,c,print){
    if(!g.attributes.normal)g.computeVertexNormals();
    const tone='#'+rgb(c).getHexString(),use=!!(print&&pattern&&pattern!=='plain'&&window.AtelierPrint);
    const key=tone+use;
    if(!mats.has(key)){
      const m=new T.MeshStandardMaterial({color:use?0xffffff:tone,roughness:.81,metalness:0,side:T.DoubleSide});
      if(use){
        const tex=new T.CanvasTexture(window.AtelierPrint.fabric(tone,accent,pattern,config.paint));
        tex.wrapS=tex.wrapT=T.RepeatWrapping;
        tex.colorSpace=T.SRGBColorSpace;tex.flipY=true;tex.anisotropy=4;
        maps.add(tex);m.map=tex;
      }
      mats.set(key,m);
    }
    if(use){
      const p=g.attributes.position,uv=[];
      const span=({shoes:.098,top:.187,hair:.133,bottom:.204})[slot]*(config.size||1);
      for(let i=0;i<p.count;i++)uv.push(.5+(p.getX(i)+.30*p.getZ(i))/span,.5+(p.getY(i)+.06*p.getZ(i))/span);
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    const mesh=attach(g,mats.get(key));
    mesh.userData.fabric=!!print;
    return mesh;
  }
  function copy(look,layer,index,col,print=false,filter=null){
    const source=pieces.get(look+'/'+layer+'/'+index);
    if(!source)throw Error('Missing garment '+[look,layer,index].join('/'));
    const g=source.geometry.clone();
    if(filter){
      const pos=g.attributes.position,ind=g.index.array,out=[],v=V(),t=V();
      for(let i=0;i<ind.length;i+=3){
        v.fromBufferAttribute(pos,ind[i]);
        v.add(t.fromBufferAttribute(pos,ind[i+1])).add(t.fromBufferAttribute(pos,ind[i+2])).multiplyScalar(1/3);
        if(filter(v))out.push(ind[i],ind[i+1],ind[i+2]);
      }
      g.setIndex(out);
    }
    const mesh=mount(g,col??source.material.color,print);
    mesh.userData.skinPatch=layer==='body'&&(index===0||index===27);
    return mesh;
  }
  function part(g,col,bone,print=false){
    const pos=g.attributes.position,n=pos.count,idx=new Uint16Array(n*4),w=new Float32Array(n*4);
    const point=V();
    for(let i=0;i<n;i++){
      if(typeof bone==='string'){idx[i*4]=names[bone];w[i*4]=1;continue;}
      const weights=bone(point.fromBufferAttribute(pos,i));
      for(let j=0;j<weights.length;j++){
        const [name,weight]=weights[j];
        if(names[name]===undefined)throw Error(name);
        idx[i*4+j]=names[name];w[i*4+j]=weight;
      }
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));
    return mount(g,col,print);
  }
  function oval(x,y,z,rx,ry,rz,col,bone,rot=0,print=false){
    const g=new T.SphereGeometry(1,20,13);
    g.scale(rx,ry,rz);g.rotateZ(rot);g.translate(x,y,z);
    return part(g,col,bone,print);
  }
  function loft(rows,col,bone,count=28,print=false){
    const pos=[],idx=[];
    rows.forEach(([x,y,z,w,d],j)=>{
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count;
        pos.push(x+w*Math.sin(a),y,z+d*Math.cos(a));
        if(j){const b=(j-1)*count+i,n=(j-1)*count+(i+1)%count;idx.push(b,n,b+count,n,n+count,b+count);}
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
    return part(g,col,bone,print);
  }
  function thread(coords,r,col,bone,closed=false){
    const path=new T.CatmullRomCurve3(coords.map(p=>V(...p)),closed);
    return part(new T.TubeGeometry(path,Math.max(10,coords.length*3),r,7,closed),col,bone);
  }
  const blend=(a,b,t)=>[[a,1-t],[b,t]];
  // All parts share a bind space. Bake small seams, patches and buttons into
  // vertex colours. A printed bolt, a swinging braid or a bending hem still
  // needs its own draw call, but individual stitches no longer do.
  function batch(){
    const groups=new Map();
    for(const mesh of root.children){
      const {geometry:g,material:m}=mesh;
      const morph=g.morphAttributes.position?.length||0;
      const key=[m.map?.uuid,morph,g.attributes.position.usage].join('/');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(mesh);
    }
    for(const group of groups.values()){
      if(group.length<2)continue;
      const first=group[0],map=first.material.map;
      const dynamic=first.geometry.attributes.position.usage===T.DynamicDrawUsage;
      const size=group.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
      const indices=group.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count),0);
      const g=new T.BufferGeometry();
      g.setIndex(new T.BufferAttribute(size>65535?new Uint32Array(indices):new Uint16Array(indices),1));
      const floats=n=>new T.BufferAttribute(new Float32Array(size*n),n);
      g.setAttribute('position',floats(3));
      g.setAttribute('normal',floats(3));
      g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(size*4),4));
      g.setAttribute('skinWeight',floats(4));
      if(map)g.setAttribute('uv',floats(2));
      else g.setAttribute('color',floats(3));
      const attrs=g.attributes;
      if(dynamic)for(const attr of [attrs.position,attrs.normal])updates.push(attr.setUsage(T.DynamicDrawUsage));
      // Hair locks all use the same phase and relative displacements.
      const morphs=first.geometry.morphAttributes.position;
      if(morphs){
        g.morphTargetsRelative=true;
        g.morphAttributes.position=morphs.map(()=>floats(3));
      }
      let offset=0,cursor=0;
      for(const mesh of group){
        const source=mesh.geometry,a=source.attributes,n=a.position.count;
        for(const key of ['position','normal']){
          const array=attrs[key].array;
          array.set(a[key].array,offset*3);
          // Let the existing cloth solver write directly to the new mesh.
          if(dynamic)a[key].array=array.subarray(offset*3,(offset+n)*3);
        }
        attrs.skinIndex.array.set(a.skinIndex.array,offset*4);
        if(a.skinWeight.normalized){
          const w=a.skinWeight;
          for(let i=0;i<n;i++)attrs.skinWeight.setXYZW(offset+i,w.getX(i),w.getY(i),w.getZ(i),w.getW(i));
        }else attrs.skinWeight.array.set(a.skinWeight.array,offset*4);
        if(map)attrs.uv.array.set(a.uv.array,offset*2);
        else for(let i=0;i<n;i++)mesh.material.color.toArray(attrs.color.array,(offset+i)*3);
        if(morphs)source.morphAttributes.position.forEach((attr,i)=>{
          g.morphAttributes.position[i].array.set(attr.array,offset*3);
        });
        if(source.index)for(const index of source.index.array)g.index.array[cursor++]=index+offset;
        else for(let i=0;i<n;i++)g.index.array[cursor++]=i+offset;
        offset+=n;
        root.remove(mesh);
        source.dispose();
      }
      if(!map&&!mats.has('solid'))mats.set('solid',new T.MeshStandardMaterial({
        vertexColors:true,roughness:.81,metalness:0,side:T.DoubleSide
      }));
      const merged=attach(g,map?first.material:mats.get('solid'));
      merged.userData.fabric=!!map;
      if(morphs)for(const mesh of group)mesh.morphTargetInfluences=merged.morphTargetInfluences;
    }
  }
  function flush(){for(const attr of updates)attr.needsUpdate=true;}
  function dispose(){
    root.removeFromParent();
    root.traverse(n=>n.geometry?.dispose());root.clear();
    for(const m of mats.values())m.dispose();
    for(const t of maps)t.dispose();
    maps.clear();mats.clear();updates.length=0;
  }
  return {T,model,root,bones,part,copy,loft,thread,oval,blend,color,accent,light,dark,white,skin,batch,flush,dispose};
};
})();
