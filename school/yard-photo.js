// A single, disposable render for the school portrait studio. All distances are
// in the same metre scale as the avatar. Keep the middle free for the hands.
window.schoolBackdrop=function schoolBackdrop(env,w,h){
  'use strict';
  const {T,box,oval,cyl,twig,bake}=env;
  const width=Math.max(1,Math.round(w)),height=Math.max(1,Math.round(h));
  const aspect=width/height,half=aspect*1.31,span=1.31;
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const scene=new T.Scene(),base=new T.Group();
  scene.add(base);
  const camera=new T.OrthographicCamera(-half,half,span,-span,.01,25);
  camera.position.set(0,1.65,6);camera.lookAt(0,.99,0);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setSize(width,height,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const {sin,cos,PI}=Math;
  const clamp=T.MathUtils.clamp;
  let seed=614;
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  const pick=a=>a[Math.floor(random()*a.length)];
  const group=(parent,x,y,z)=>{
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  };
  const sky=document.createElement('canvas');sky.width=8;sky.height=256;
  const c=sky.getContext('2d'),gradient=c.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,'#92d9e8');gradient.addColorStop(.32,'#ccf2e8');gradient.addColorStop(.54,'#fff7d6');
  c.fillStyle=gradient;c.fillRect(0,0,8,256);
  const wash=new T.CanvasTexture(sky);wash.colorSpace=T.SRGBColorSpace;
  scene.background=wash;
  scene.fog=new T.Fog('#f0f8e1',6.55,17.4);
  const ambient=new T.HemisphereLight(0xfffdf2,0xffe6c5,2.08);
  const key=new T.DirectionalLight(0xffeccf,1.87);
  key.position.set(-3.7,6.8,3.5);
  key.target.position.set(0,.6,-1.5);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-5,top:4,near:.1,far:20});
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.006;key.shadow.bias=-.00028;
  key.shadow.mapSize.set(1024,1024);
  scene.add(ambient,key,key.target);
  const cream='#fff4d9',lemon='#f6bc50',pine='#559c82',coral='#e77959',leaf='#7eae60';
  const white='#fffdf1';
  const pop=(g,x,y,z,r,tint)=>oval(g,x,y,z,r,r,r,tint,true);
  function blossom(g,x,y,z,r,tint,n=5){
    for(let j=0;j<n;j++){
      const a=2*PI*j/n;
      oval(g,x+sin(a)*r*.56,y+cos(a)*r*.56,z,r*.39,r*.52,r*.32,tint,true).rotation.z=-a;
    }
    oval(g,x,y,z+r*.27,r*.39,r*.39,r*.28,lemon,true);
  }
  function cloud(x,y,z,s){
    oval(base,x,y,z,s,.046,.12,white);
    for(const [d,t,r] of [[-.58,.05,.32],[-.26,.10,.42],[.19,.04,.45],[.62,.025,.22]])
      oval(base,x+d*s,y+t*s,z,r*s,.57*r*s,.12,white);
  }
  function hill(x,y,z,rx,ry,tint){
    oval(base,x,y,z,rx,ry,.65,tint);
  }
  function pane(g,x,y,z,w,h){
    box(g,x,y,z,w,h,.046,cream,.014);
    box(g,x,y,z+.024,w-.031,h-.032,.022,'#71aec0',.007);
    box(g,x,y-h*.15,z+.036,w-.04,h*.55,.005,'#98cfd6');
    for(const dx of [-.22,.21])
      box(g,x+w*dx,y+h*.12,z+.04,.02,h*.38,.004,'#daf0e6').rotation.z=-.47;
    box(g,x,y,z+.043,w*.054,h,.015,cream);
    box(g,x,y+h*.17,z+.043,w,.012,.015,cream);
    box(g,x,y-h*.5,z+.02,w+.035,.028,.084,cream,.007);
  }
  function school(x,z){
    const house=group(base,x,0,z);house.rotation.y=.099;
    box(house,-.24,.427,-.24,1.82,.854,.48,'#ffdc99',.026);
    box(house,-.24,.084,-.235,1.88,.12,.52,'#eab176',.012);
    box(house,-.24,.423,-.235,1.86,.042,.52,cream,.01);
    box(house,-.24,.83,-.24,1.93,.082,.59,cream,.015);
    for(let i=0;i<2;i++){
      for(let j=0;j<6;j++)pane(house,-.998+.295*j,.239+.393*i,.004,.216,.259);
    }
    for(let i=-1;i<=1;i+=2){
      box(house,-.24,.928,-.24+i*.154,1.962,.06,.387,coral,.02).rotation.x=i*.414;
      for(let j=0;j<28;j++)
        box(house,-1.183+j*.07,.949,-.24+i*.159,.018,.034,.38,'#ee9068',.008).rotation.x=i*.414;
    }
    box(house,-.24,1.009,-.24,1.985,.057,.079,'#eb845b',.02);
    // Clock tower with a striped awning, brass handles and bell cupola.
    const tower=group(house,0,0,.074);
    box(tower,0,.524,-.215,.504,1.048,.464,'#fff1c1',.016);
    box(tower,0,.482,.019,.536,.08,.086,cream,.012);
    for(const side of [-1,1]){
      box(tower,side*.222,.533,.027,.046,.94,.048,'#f8c67d',.015);
      box(tower,side*.079,.216,.048,.15,.372,.048,pine,.012);
      box(tower,side*.079,.303,.075,.12,.15,.012,'#b3e3de',.008);
      box(tower,side*.079,.123,.075,.112,.103,.012,'#78baa0',.008);
      pop(tower,side*.026,.196,.08,.015,lemon);
    }
    for(let i=0;i<9;i++){
      const tone=i%2?cream:'#f8ac4e';
      const xx=(i-4)*.046;
      box(tower,xx,.49,.115,.047,.03,.165,tone,.006).rotation.x=.33;
      oval(tower,xx,.46,.186,.024,.026,.015,tone);
    }
    for(let i=0;i<2;i++)box(tower,0,.012+i*.024,.098-i*.035,.548-i*.06,.025,.204-i*.07,cream,.005);
    const t=.795;
    for(const [radius,depth,color] of [[.191,.072,'#da8962'],[.166,.098,cream]]){
      cyl(tower,0,t,depth,radius,radius,.043,color,36).rotation.x=PI/2;
    }
    for(let j=0;j<12;j++){
      const a=PI*j/6;
      pop(tower,.133*sin(a),t+.133*cos(a),.124,j%3?.007:.011,'#ab7641');
    }
    twig(tower,[0,t,.127],[0,t+.111,.127],.01,.01,'#675543');
    twig(tower,[0,t,.13],[-.076,t-.037,.13],.012,.012,'#675543');
    pop(tower,0,t,.141,.019,coral);
    box(tower,0,1.045,-.128,.594,.058,.614,pine,.014);
    for(let i=0;i<5;i++){
      const size=.575-i*.072;
      box(tower,0,1.089+i*.035,-.128,size,.047,size,'#68a991',.02);
    }
    box(tower,0,1.28,-.116,.231,.044,.242,cream,.006);
    for(const side of [-1,1])box(tower,side*.087,1.38,-.013,.028,.182,.052,cream,.006);
    cyl(tower,0,1.392,-.042,.033,.064,.1,lemon);
    cyl(tower,0,1.332,-.042,.078,.078,.02,'#db8b38');
    pop(tower,0,1.317,-.042,.023,'#ce7f31');
    cyl(tower,0,1.536,-.1,.013,.224,.169,'#6bac93',4).rotation.y=PI/4;
    pop(tower,0,1.633,-.1,.027,lemon);
  }
  function tree(x,z,h,s,cherry=false){
    const plant=group(base,x,0,z);
    const colors=cherry?['#feb8ae','#ffcec4','#ffb4a6','#ffdbbb']:['#99c971','#acd374','#add276','#92bc6b'];
    const bark='#ba8155';
    cyl(plant,0,h*.39,0,.051,.078,h*.8,bark);
    for(const side of [-1,1])twig(plant,[0,h*.38,0],[.22*side,h*.66,.012],.046,.026,bark);
    const branches=[[0,h,0,s,.84*s,.83*s]];
    oval(plant,0,h,0,s,s*.84,s*.83,colors[0]);
    for(let i=0;i<9;i++){
      const a=i*PI*2/9,r=s*(.43+.16*random());
      const lobe=[.63*s*cos(a),h+.52*s*sin(a),.05+random()*.16,r,r*.96,r];
      branches.push(lobe);
      oval(plant,...lobe,pick(colors));
    }
    // Seat each blossom on the foremost lobe of the crown.
    function surface(x,y){
      let near=0;
      for(const [cx,cy,cz,rx,ry,rz] of branches){
        const d=1-((x-cx)/rx)**2-((y-cy)/ry)**2;
        if(d>0)near=Math.max(near,cz+rz*Math.sqrt(d));
      }
      return near;
    }
    for(let i=0;i<21;i++){
      const a=i*2.4,r=.198*Math.sqrt(i+1);
      const xx=1.2*s*r*cos(a),yy=h+s*r*sin(a);
      const zz=surface(xx,yy);
      if(!zz)continue;
      if(cherry){
        const size=.031+random()*.029;
        blossom(plant,xx,yy,zz+.022,size,pick([cream,'#ffe3e9','#fff4ec','#ffa5a0']));
        if(i%3===0){
          const dy=yy-.055;
          blossom(plant,xx-.058,dy,surface(xx-.058,dy)+.01,size*.65,white);
        }
        if(i%4===0)oval(plant,xx+.039,yy+.04,zz+.016,.016,.04,.02,'#9ebd65',true).rotation.z=-.85;
      }else oval(plant,xx,yy,zz+.01,.02,.044,.013,pick(['#d3e377','#c7e081']),true).rotation.z=cos(a)*1.5;
    }
  }
  function fence(side){
    const fence=group(base,side*.567,0,-1.875);
    for(const y of [.134,.33])box(fence,side*1.24,y,-.015,2.55,.061,.05,'#f6dec1',.01);
    for(let j=0;j<14;j++){
      const x=j*side*.149;
      box(fence,x,.213,.016,.105,.43,.054,white,.014);
      box(fence,x,.418,.015,.077,.077,.052,white,.009).rotation.z=PI/4;
      for(const y of [.134,.33])pop(fence,x,y,.046,.007,'#d9b682');
    }
    box(fence,0,.244,.054,.135,.488,.107,cream,.021);
    box(fence,0,.487,.054,.16,.04,.142,white,.012);
    pop(fence,0,.547,.054,.052,'#ffc459');
  }
  function garden(side){
    for(let i=0;i<18;i++){
      const x=.48+i*.103,y=.10+random()*.16;
      oval(base,side*x,y*.28,-2.22,.193,y+.16,.21,pick(['#97c376','#84ba69','#92c266']));
    }
    for(let j=0;j<31;j++){
      const x=.62+random()*1.54,z=-1.45+random()*.52,h=.08+random()*.21;
      const tone=pick([white,'#ffa59b','#ffca4e','#fff1ac']);
      oval(base,side*x,h*.3,z,.105,h*.54,.093,pick(['#8ab454','#b0ce68','#9dc65d']),true);
      twig(base,[side*x,0,z],[side*x,h,z],.005,.004,leaf);
      for(const sign of [-1,1])oval(base,x*side+sign*.023,h*.61,z,.017,.043,.017,leaf,true).rotation.z=-sign*.78;
      blossom(base,x*side,h,z+.01,.035+random()*.035,tone);
    }
    for(let i=0;i<44;i++){
      const z=-1+random()*4.5,x=.83+random()*1.45,y=random()*.077;
      const tint=pick(['#9fc968','#b6cf65','#e9eb8c','#b8d179']);
      oval(base,side*x,.007,z,.023,y+.018,.018,tint,true).rotation.z=side*(random()-.5)*1.4;
      if(i%4===0)blossom(base,side*x,y,z+.01,.024+random()*.03,i%3?white:lemon);
    }
  }
  // Wider stones toward the viewer give the orthographic path a little depth.
  function path(){
    box(base,0,-.055,-2,7,.09,12,'#b2d373');
    const colors=['#f9e5bd','#f6dfba','#f8e1bc','#f1d5ab','#f4dcba'];
    for(let row=0;row<17;row++){
      const z=-4.48+row*.518;
      // Shear each slab to meet its neighbours, without altering any cached mesh.
      function slab(mid,w,y,tone){
        const o=box(base,0,y,z,w,.032,.513,tone,.008);
        const geo=o.geometry=o.geometry.clone();
        const p=geo.attributes.position;
        for(let i=0;i<p.count;i++){
          const t=z+p.getZ(i);
          const bend=clamp((-t-1.6)/2.92,0,1);
          const size=.181+.034*(t+4.6);
          p.setX(i,(mid+p.getX(i))*size-.70*bend);
        }
        geo.computeVertexNormals();
      }
      slab(0,5.06,-.026,'#e1c599');
      if(row%2){
        for(const i of [-2.25,-1.5,-.5,.5,1.5,2.25])
          slab(i,Math.abs(i)>2?.483:.983,-.016,pick(colors));
      }else{
        for(let i=-2;i<=2;i++)slab(i,.983,-.016,pick(colors));
      }
    }
  }
  // The yard caches its material for the live world. Use a separate one so
  // the temporary renderer can release its shader and event listeners here.
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
  try{
    cloud(-.292*half,1.002,-10.5,.349);
    cloud(.5*half,1.029,-10,.34);
    cloud(.17*half,.734,-9.8,.198);
    hill(-.17,.04,-8.3,1.25,.54,'#9ac99b');
    hill(1.3,-.16,-7.8,1.32,.87,'#9dcab6');
    hill(-1.57,-.15,-7.7,1.12,.72,'#99c6a0');
    path();
    school(-clamp(.64*half,.687,1.02),-4.63);
    tree(half*.858,-2.83,1.349,.546,true);
    tree(-half-.316,-2.39,1.48,.476);
    tree(.412*half,-5.44,.483,.267);
    for(const sign of [-1,1]){fence(sign);garden(sign)}
    for(let i=0;i<27;i++){
      const z=-1+random()*3.2,x=(i%2?-1:1)*(.36+random()*1.56);
      const y=i<17?.016:random()*1.9+.1;
      if(i>16&&x<0&&y>.69)continue;
      const petal=oval(base,x,y,z,.039,.007,.019,pick(['#ffa298','#ffcfc6','#ffd6b8']),true);
      petal.rotation.set(random()*.85,random()*1.8,i>16?random()*3:0);
    }
    bake(base);
    for(const mesh of base.children)if(mesh.isMesh)mesh.material=finish;
    renderer.render(scene,camera);
    canvas.getContext('2d').drawImage(renderer.domElement,0,0);
    return canvas;
  }finally{
    // The single merged buffer is owned here. The original meshes, cached
    // source geometry and material belong to makeYard and remain in service.
    for(const object of base.children)if(object.isMesh&&!object.userData.tint)object.geometry.dispose();
    finish.dispose();wash.dispose();key.shadow.dispose();
    renderer.dispose();renderer.forceContextLoss();
  }
};
