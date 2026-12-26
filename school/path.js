// 循环校园步道。所有视窗共享静态模型，只有各自的平移和落叶相位不同。
(function(){
  'use strict';
  const shared=new WeakMap(),period=20,sky='#d6eff1',tau=Math.PI*2;
  function build(T){
    let seed=3123;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const pick=a=>a[Math.floor(random()*a.length)];
    const ivory='#fff9e5',mint='#a7d9c6',teal='#79b9ad',leaf='#92c88b',deep='#79b590',
      sun='#ffcd73',peach='#f8aa91',aqua='#abdddd',green='#b9dc96';
    // A single ground print keeps the joints crisp at a grazing camera angle.
    const ground=new T.MeshBasicMaterial({color:'#f3ddbc'});
    if(window.document?.createElement){
      const art=window.document.createElement('canvas');art.width=1024;art.height=2048;
      const c=art.getContext('2d');
      c.scale(art.width/12,art.height/period);
      c.fillStyle='#c9e0a6';c.fillRect(0,0,12,period);
      function oval(x,y,w,h,color,angle=0){
        c.fillStyle=color;
        for(const dy of [-period,0,period]){
          if(y+dy+h+w<0||y+dy-h-w>period)continue;
          c.beginPath();c.ellipse(x,y+dy,w,h,angle,0,tau);c.fill();
        }
      }
      for(let i=0;i<740;i++){
        const x=random()*12,y=random()*period;
        if(i<48)oval(x,y,.28+random()*.65,.37+random()*.65,'#aed19375');
        else oval(x,y,.013+random()*.026,.019+random()*.068,pick(['#b5d993','#e0eca9','#9fc782','#eaf1c5']),random()*3);
      }
      c.fillStyle='#cfb98c';c.fillRect(4.18,0,3.64,period);
      const stone=['#f7e6cb','#f5e2c3','#f8e9d0','#f8e7c6','#f5e2bf'];
      for(let row=-2;row<=2;row++){
        const x=6+row*.72-.36;
        for(let i=0;i<20;i++){
          const y=i+(row%2?.5:0),color=pick(stone);
          for(const dy of [0,-period]){
            if(y+dy+1<=0)continue;
            c.fillStyle='#fff2dc';c.beginPath();c.roundRect(x+.018,y+dy+.012,.692,.97,.05);c.fill();
            c.fillStyle=color;c.beginPath();c.roundRect(x+.048,y+dy+.035,.654,.936,.045);c.fill();
          }
          for(let j=0;j<6;j++)oval(x+.1+random()*.46,y+.06+random()*.85,.01,.01+random()*.02,'#dfc89e88');
        }
      }
      for(const s of [-1,1]){
        const x=6+s*1.945;
        c.fillStyle='#bcaf8e';c.fillRect(x-.143,0,.286,period);
        for(let i=0;i<40;i++){
          c.fillStyle=i%2?'#ffecc7':'#f7dab3';
          c.fillRect(x-.12,i/2+.016,.25,.47);
        }
        for(let k=0;k<8;k++){
          const z=k*2.5+.42;
          for(let i=0;i<14;i++){
            const a=random()*tau,r=.27+random()*1.28;
            oval(6+s*(3+.61*r*Math.cos(a)),z+r*Math.sin(a),.24+random()*.46,.31+random()*.28,'#72a57c26',a);
          }
          for(let i=0;i<9;i++){
            const x=6+s*(2.18+random()),y=z+random()*1.36;
            for(let j=0;j<5;j++)oval(x+.056*Math.sin(j*tau/5),y+.056*Math.cos(j*tau/5),.052,.044,ivory);
            oval(x,y,.031,.032,sun);
          }
        }
      }
      // Soft, broken patches of light rather than a second shadow-map pass.
      for(const z of [2.7,9,16.7]){
        for(let i=0;i<22;i++){
          const a=random()*tau,r=random();
          oval(4.74+r*Math.cos(a),z+.72*r*Math.sin(a),.13+random()*.29,.19+random()*.17,'#67897219',a);
        }
      }
      const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=8;map.wrapT=T.RepeatWrapping;map.repeat.y=3;
      ground.map=map;ground.color.set('#ffffff');
    }
    const lane=new T.Mesh(new T.PlaneGeometry(12,period*3),ground);
    lane.rotation.x=-Math.PI/2;lane.position.y=-.005;
    // A distant painted orchard closes the view down either end of the lane.
    const orchard=new T.Group();
    if(window.document?.createElement){
      const panel=window.document.createElement('canvas');panel.width=1536;panel.height=256;
      const ink=panel.getContext('2d');
      ink.fillStyle=sky;ink.fillRect(0,0,1536,256);
      function puff(x,y,a,b,c){
        ink.fillStyle=c;ink.beginPath();ink.ellipse(x,y,a,b,0,0,tau);ink.fill();
      }
      for(let i=0;i<10;i++){
        const x=i*168,y=67+42*Math.sin(i*2);
        puff(x,y,62,13,'#eef8f5');puff(x-12,y-9,24,16,'#eef8f5');
        puff(x+50,216+28*Math.sin(i*2),154,70,'#bfdfd0');
      }
      for(let i=0;i<38;i++){
        const x=i*42,y=193+18*Math.sin(i);
        ink.fillStyle='#b9cbb6';ink.fillRect(x-3,y,6,52);
        puff(x,y,20,26,i%2?'#b0d6c1':'#c6e2b4');
      }
      const mist=ink.createLinearGradient(0,189,0,256);
      mist.addColorStop(0,'#d6eff100');mist.addColorStop(1,sky);
      ink.fillStyle=mist;ink.fillRect(0,189,1536,67);
      const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
      const backdrop=new T.Mesh(new T.PlaneGeometry(11.5,1.92),new T.MeshBasicMaterial({map}));
      for(const direction of [-1,1]){
        const wall=backdrop.clone();
        wall.position.set(0,.954,direction*7.07);
        if(direction>0)wall.rotation.y=Math.PI;
        orchard.add(wall);
      }
    }

    // Bake directional tints into the vertices. The character lights can be
    // changed independently, and three neighboring blocks use the same mesh.
    const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,7,4),bud=new T.SphereGeometry(1,5,3),
      stem=new T.CylinderGeometry(.75,1,1,5,1,true),disc=new T.CircleGeometry(1,8);
    const color=new T.Color(),haze=new T.Color(sky),v=new T.Vector3();
    const material=new T.MeshBasicMaterial({vertexColors:true});
    const yard=new T.Group(),petals=new T.Group();
    // A fixed orthographic camera does not shrink distant paving stones.
    // Blend them into the sky before wrapping the chunks on either end.
    for(const m of [material,ground])m.onBeforeCompile=shader=>{
      shader.vertexShader='varying float laneDepth;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlaneDepth=(modelMatrix*vec4(position,1.)).z;');
      shader.uniforms.laneSky={value:haze};
      shader.fragmentShader='varying float laneDepth;uniform vec3 laneSky;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight=mix(outgoingLight,laneSky,smoothstep(4.1,7.05,abs(laneDepth)));\n#include <opaque_fragment>');
    };
    function shape(parent,geometry,c,x,y,z,w,h,d,rz=0,rx=0){
      const mesh=new T.Mesh(geometry,material);
      mesh.position.set(x,y,z);mesh.rotation.set(rx,0,rz);
      mesh.scale.set(w,h,d);mesh.userData.color=c;parent.add(mesh);return mesh;
    }
    const box=(...args)=>shape(yard,cube,...args),dot=(...args)=>shape(yard,bud,...args),
      oval=(...args)=>shape(yard,ball,...args),circle=(...args)=>shape(yard,disc,...args);
    function bake(g,center){
      const p=[],rgb=[],indices=[];
      for(const obj of g.children){
        if(obj.position.x<center-1.25||obj.position.x>=center+1.25)continue;
        const geo=obj.geometry,a=geo.attributes,start=p.length/3;
        obj.updateMatrix();
        const normal=new T.Matrix3().getNormalMatrix(obj.matrix);
        for(let i=0;i<a.position.count;i++){
          v.fromBufferAttribute(a.position,i).applyMatrix4(obj.matrix);
          p.push(v.x,v.y,v.z);
          v.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize();
          const tint=.91+.13*v.y+.058*v.z-.056*v.x;
          color.set(obj.userData.color).multiplyScalar(tint).lerp(haze,obj.position.z<-1.8?.27:.082);
          rgb.push(color.r,color.g,color.b);
        }
        for(const n of geo.index.array)indices.push(n+start);
      }
      const geo=new T.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      return new T.Mesh(geo,material);
    }
    function tree(x,y,z,k){
      const c=[leaf,green,'#a1d3a1','#c5df91'][k%4];
      shape(yard,stem,'#ad8e67',x,.48*y,z,.074,y,.074);
      for(const s of [-1,1]){
        shape(yard,stem,'#b29672',x+s*.107,.66*y,z,.042,.42*y,.042,-s*.52);
        oval(c===leaf?deep:c,x+s*.239,y*.93,z,.36,.36,.344,s*.37);
      }
      oval(c,x,y+.197,z,.42,.508,.394);
      dot('#e0e9af',x-.089,y+.37,z+.334,.101,.059,.027,.72);
      for(let i=0;i<3;i++)dot(i?ivory:sun,x+.166+.07*i,y+.097-.034*(i%2),z+.335,.036,.049,.037);
    }
    function cottage(x,z,roof){
      box('#ffe6bf',x,.554,z,3.11,1.108,1.32);
      for(const s of [-1,1]){
        box(roof,x,1.189,z+s*.389,3.49,.103,.895,0,s*.395);
        box('#fff0ca',x, .982,z+s*.799,3.47,.088,.094);
      }
      box(roof,x,1.375,z,3.51,.118,.172);
      for(let i=-2;i<=2;i++){
        const u=x+i*.584;
        box(ivory,u,.726,z+.675,.47,.479,.061);
        box(aqua,u,.732,z+.714,.395,.392,.018);
        box(ivory,u,.746,z+.729,.031,.396,.022);
        box(ivory,u,.782,z+.729,.403,.039,.024);
        box(mint,u,.483,z+.716,.495,.05,.117);
      }
      box('#fff4d5',x,1.23,z+.693,.533,.496,.381);
      for(const s of [-1,1])box(roof,x+s*.165,1.527,z+.69,.432,.078,.501,-s*.56);
      circle(teal,x,1.248,z+.899,.172,.172,1);
      circle(ivory,x,1.248,z+.902,.141,.141,1);
      box('#7a8773',x,1.295,z+.91,.018,.107,.014);
      box('#7a8773',x+.039,1.23,z+.91,.099,.018,.014,-.39);
    }
    function flowers(x,z){
      for(let i=0;i<3;i++){
        const u=x+(i-1)*.167;
        dot(i===1?deep:leaf,u,.099,z,.196,.151,.16);
        const y=.214+random()*.076;
        shape(yard,stem,deep,u,y*.5,z+.105,.01,y,.01);
        const tint=pick([ivory,ivory,'#ffb5a1','#ffc069']);
        for(let k=0;k<5;k++)circle(tint,u+.034*Math.sin(k*tau/5),y+.034*Math.cos(k*tau/5),z+.125,.034,.034,1);
        circle(sun,u,y,z+.131,.024,.024,1);
      }
    }
    for(let i=0;i<8;i++){
      const x=-8.75+i*2.5;
      if(i%2){
        box('#b7e1cf',x,.224,0,2.5,.448,.121);
        box(teal,x,.429,0,2.5,.042,.153);
        box('#f9f7df',x,.485,0,2.5,.08,.185);
        box(mint,x,.088,.065,2.5,.115,.019);
        for(const s of [-1,1])box('#d2ecdc',x+s*.612,.274,.066,1.108,.195,.019);
      }else{
        for(const h of [.142,.359])box('#eee9ce',x,h,-.015,2.5,.076,.06);
        for(let j=-5;j<=5;j++){
          const u=x+j*.214;
          box(ivory,u,.234,.063,.137,.46,.065);
          box(ivory,u,.462,.063,.097,.097,.064,.785);
        }
      }
      box(mint,x-1.25,.288,0,.174,.576,.18);
      box(ivory,x-1.25,.571,0,.218,.077,.236);
      flowers(x+.722,.173);
      if(i%2)flowers(x-.48,.18);
      tree(x-.826,1.064+.208*random(),-.446,i);
      oval(i%2?green:deep,x+.477,.26,-.558,.923,.475,.464);
      for(let j=0;j<2;j++){
        const y=.83+random()*.96;
        shape(petals,bud,j?ivory:'#ffce95',x-.2+random(),y,.221,.042,.019,.026,random()*3);
      }
    }
    for(const [x,c] of [[-6,'#9ec8c1'],[.236,'#eda18b'],[6.68,'#9dbfc4']])cottage(x,-1.79,c);
    const sections=Array.from({length:8},(_,i)=>{
      const center=-8.75+i*2.5;
      return {center,edge:bake(yard,center),dust:bake(petals,center)};
    });
    return {lane,sections,orchard};
  }
  window.schoolLane=function schoolLane(T){
    if(!shared.has(T))shared.set(T,build(T));
    const {lane,sections,orchard}=shared.get(T);
    const root=new T.Group(),tiles=[],road=lane.clone();
    root.add(road,orchard.clone());
    root.name='春芽小学 · 林荫步道';
    for(const [index,section] of sections.entries())for(const side of [-1,1]){
      const edge=section.edge.clone(),dust=section.dust.clone();
      edge.rotation.y=dust.rotation.y=-side*Math.PI/2;
      edge.position.x=dust.position.x=side*5.43;
      dust.visible=index%2===0;
      root.add(edge,dust);
      tiles.push({edge,dust,center:section.center*side,offset:side>0?0:4.63});
    }
    function step(distance=0,time=0){
      const z=distance%period;
      road.position.z=-z;
      for(const {edge,dust,center,offset} of tiles){
        const wrap=Math.round((z-center-offset)/period)*period;
        edge.position.z=offset-z+wrap;
        dust.position.z=edge.position.z+.14*Math.sin(time*.86);
        dust.position.y=.086*Math.cos(time*1.1);
      }
    }
    step(0,0);return {root,step};
  };
})();
