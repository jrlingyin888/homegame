// Seasonal lighting and precipitation for the live town only. Weather runs in
// scene coordinates so particles occlude correctly behind walls and roofs.
(function(root){
  'use strict';
  root.townClimate=function({T,scene,world,opaque,canvas,girl,camera,renderer,piece,box,cyl,oval,twig,bake}){
    const season={value:0},cover={value:0},swept={value:0};
    // The town shares a vertex-colour material. Keep outfits, props and floors
    // intact. Tint grass, tree canopies and the upward faces of exterior roofs.
    opaque.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{season,cover,swept});
      shader.vertexShader='uniform float season,cover,swept;\n'+shader.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
        vec3 shade=vColor.rgb;
        float topFace=normalize(mat3(modelMatrix)*normal).y;
        bool outside=!(pos.x>-12.0&&pos.x<-.7&&pos.z<2.74&&pos.z>-10.83)
          && !(pos.x>-27.1&&pos.x< -18.5&&pos.z<.2&&pos.z> -8.)
          && !(pos.x>30.&&pos.x<53.&&pos.z< -1.&&pos.z> -12.);
        bool grass=pos.y<.12&&abs(shade.r-.3864)<.007&&abs(shade.g-.4793)<.007;
        bool leaves=outside&&shade.g>shade.r*1.045&&shade.g>shade.b*1.47
          &&shade.r>.09&&shade.g>.17&&shade.b>.038&&pos.y>.63;
        if(grass||leaves){
          if(season<.5)shade=grass?vec3(.39,.57,.209):mix(shade,vec3(.97,.52,.59),smoothstep(.25,.53,shade.r));
          else if(season<1.5)shade*=vec3(.73,.98,.72);
          else if(season<2.5)shade=grass?vec3(.63,.454,.17):vec3(.83,shade.g*.73,.053);
          else shade=mix(shade,vec3(.225,.397,.373),.71);
        }
        if(cover>.0){
          bool roof=(pos.x< -18.5&&pos.x> -27.5&&pos.z<.5&&pos.z> -8.5&&pos.y>3.29)
            ||(pos.y>6.15&&pos.x<0.&&pos.z<4.)||(pos.y>4.1&&pos.x>0.&&pos.z<.1);
          bool path=abs(pos.x+6.344)<1.28&&pos.z>3.7&&pos.z<10.1&&pos.y>.09&&pos.y<.27&&swept<.5;
          float snow=grass?.94:leaves?.83*smoothstep(.06,.67,topFace):
            (roof||path)?.93*smoothstep(.39,.84,topFace):0.;
          shade=mix(shade,vec3(.84,.937,1.),snow*cover);
        }
        vColor.rgb=shade;
      `);
    };
    const snowman=piece(world,-4.22,.116,7.18,'snowFriend');
    const balls=[piece(snowman),piece(snowman),piece(snowman),piece(snowman)];
    oval(balls[0],0,.17,0,.462,.206,.402,'#edfaff');
    oval(balls[1],0,.475,0,.485,.517,.49,'#f4fbff');
    oval(balls[2],0,1.157,0,.392,.384,.378,'#fffcf3');
    for(const side of [-1,1]){
      oval(balls[2],side*.14,1.221,.346,.042,.052,.036,'#332d34');
      twig(balls[3],[side*.324,.64,0],[side*.73,.918,.041],.043,.024,'#804533');
    }
    twig(balls[3],[0,1.128,.354],[0,1.091,.647],.075,.012,'#eb7924');
    cyl(balls[3],0,.91,0,.344,.362,.134,'#de5838',18);
    box(balls[3],.137,.71,.408,.135,.411,.082,'#de5838').rotation.x=-.36;
    cyl(balls[3],0,1.437,0,.375,.412,.106,'#256861',20);
    oval(balls[3],0,1.542,0,.293,.198,.295,'#509992');
    oval(balls[3],0,1.77,0,.105,.11,.109,'#ffbf4d');
    bake(snowman);snowman.visible=false;
    const count=1350,pos=new Float32Array(count*3),geometry=new T.BufferGeometry();
    const seed=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
    const dot=document.createElement('canvas');dot.width=dot.height=32;
    const brush=dot.getContext('2d');brush.fillStyle='#fff';brush.beginPath();brush.arc(16,16,14,0,Math.PI*2);brush.fill();
    const map=new T.CanvasTexture(dot);
    const flakes=new T.Points(geometry,new T.PointsMaterial({map,size:5,opacity:.91,transparent:true,depthWrite:false,sizeAttenuation:false}));
    geometry.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
    flakes.frustumCulled=false;flakes.visible=false;
    const weather=piece(scene);weather.add(flakes);
    const printMesh=new T.InstancedMesh(new T.CircleGeometry(1,10),new T.MeshBasicMaterial({color:0x7893ac,transparent:true,opacity:.45,depthWrite:false}),32);
    printMesh.frustumCulled=false;printMesh.count=0;weather.add(printMesh);
    const front=new T.Vector3(),mark=new T.Object3D();
    let lastX,lastZ,foot=0,phase,snowing=false,seasonal=false;
    function update(s){
      if(!s.time)return;
      const t=s.time;
      season.value=t.season;
      cover.value=t.snow?Math.min(1,Math.max(0,(t.snow-t.now)/3600000)):0;
      swept.value=t.swept||0;
      snowing=t.kind==='snow';
      seasonal=!snowing&&t.kind!=='rain'&&(t.season===2||t.season===0);
      flakes.visible=snowing||seasonal;
      snowman.visible=!!t.snow;
      balls.forEach((m,i)=>m.visible=i===0?!t.snowman:i<=t.snowman);
      const color=snowing?0xffffff:t.season===2?0xf08b39:0xffafbc;
      flakes.material.color.setHex(color);
      geometry.setDrawRange(0,snowing?count:155);
      const signature=[t.kind,t.season,t.light,s.life.estate?.house,s.life.minute].join('/');
      if(phase!==signature){
        world.traverse(o=>{
          const period=o.userData.townHand;
          if(period)o.rotation.z=-s.life.minute*Math.PI*2/period;
        });
        phase=signature;
      }
      canvas.dataset.weather=t.kind;canvas.dataset.season=['spring','summer','autumn','winter'][t.season];
      canvas.dataset.daylight=t.light;canvas.dataset.snowman=String(t.snowman||0);
      if(!cover.value){printMesh.count=0;foot=0;}
    }
    const sheltered=(x,z)=>x> -12.5&&x<-.35&&z<3.25&&z> -11.4||
       x> -27.4&&x< -18&&z<.7&&z> -8||x>30&&x<53&&z< -1.4&&z> -12||
       x>1&&x<8&&z< -1.7&&z> -5;
    function draw(sec,floor){
      const {x,z}=girl.position,inside=sheltered(x,z);
      const stride=Math.hypot(lastX-x,lastZ-z);
      if(!Number.isFinite(stride)||stride>.37){
        if(floor===1&&cover.value&&!inside&&stride<1.45&&girl.position.y<.36){
          const a=Math.atan2(x-lastX,z-lastZ),s=foot%2?.107:-.107;
          mark.position.set(x+s*Math.cos(a),girl.position.y+.016,z-s*Math.sin(a));
          mark.rotation.set(-Math.PI/2,a,0,'YXZ');mark.scale.set(.064,.135,1);mark.updateMatrix();
          printMesh.setMatrixAt(foot++%32,mark.matrix);printMesh.instanceMatrix.needsUpdate=true;
          printMesh.count=Math.min(foot,32);
        }
        lastX=x;lastZ=z;
      }
      if(!flakes.visible)return;
      const h=camera.top,w=camera.right,extent=Math.max(w*1.65,11);
      flakes.material.size=renderer.getPixelRatio()*Math.max(2,Math.min(6,29/h));
      // Keep the projected cutaway clear indoors, including when turning it.
      for(let i=0;i<geometry.drawRange.count;i++){
        const [u,v,r,k]=seed[i];
        const px=x+(u*2-1)*extent+Math.sin(sec*1.3+k*6)*.74,pz=z+(r*2-1)*Math.max(10,h*2);
        let py=(1-(v+sec*(.055+k*.069))%1)*(snowing?11:4.8);
        if(sheltered(px,pz)||px< -29||px>58||pz>18||pz< -26)py=-80;
        if((inside||floor>1)&&py>0){
          front.set(px,py,pz).project(camera);
          if(Math.abs(front.x)<.63&&Math.abs(front.y)<.86)py=-80;
        }
        pos[i*3]=px;pos[i*3+1]=py;pos[i*3+2]=pz;
      }
      geometry.attributes.position.needsUpdate=true;
    }
    return {draw,update,sheltered,dispose(){map.dispose();printMesh.dispose()}};
  };
})(window);

// A temporary outdoor layer. It must not overwrite the child's outfit or wardrobe.
window.makeWeatherGear=function({T,model,figure,grip,canvas,piece,twig,oval,bake}){
  const actor=window.XiaomanCharacter,hand=new T.Vector3();
  let selected=null,hat=null,umbrella=null,shown=null;
  function makeUmbrella(){
    const group=piece(figure,0,0,0);
    const rib='#b65841';
    twig(group,[0,-.09,0],[0,1.55,0],.016,.012,'#664b43');
    twig(group,[0,-.09,0],[0,.06,0],.031,.031,'#ee9260');
    oval(group,0,1.54,0,.035,.05,.035,rib);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      const point=u=>[Math.cos(a)*.82*Math.sin(u),1.17+.36*Math.cos(u),Math.sin(a)*.82*Math.sin(u)];
      for(let i=0;i<5;i++)twig(group,point(i*Math.PI/10),point((i+1)*Math.PI/10),.009,.009,rib);
      oval(group,...point(Math.PI/2),.024,.025,.024,rib);
    }
    bake(group);
    // A translucent canopy keeps the face visible from the overhead camera.
    const canopy=new T.Mesh(new T.SphereGeometry(1,30,10,0,Math.PI*2,0,Math.PI/2),
      new T.MeshStandardMaterial({color:'#ffb975',transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide}));
    canopy.scale.set(.82,.36,.82);canopy.position.y=1.17;group.add(canopy);
    return group;
  }
  function display(id){
    if(shown===id)return;
    if(shown==='hat'){
      hat.root.visible=false;
      actor.helmet(model,false);
    }
    if(umbrella)umbrella.visible=false;
    if(id==='hat'){
      hat??=actor.fashionKit(model,'hat',window.Catalog.make('hat','straw'),{}).kit;
      // Use the hair tucked under the bike helmet while wearing the straw hat.
      actor.helmet(model,true);hat.root.visible=true;
    }
    if(id==='umbrella'){umbrella??=makeUmbrella();umbrella.visible=true;}
    shown=id;canvas.dataset.outdoor=id||'';
  }
  return {
    get selected(){return selected;},
    select(id){selected=id;display(null);},
    hide(){display(null);},
    update(outdoors,freeHands){
      display(outdoors&&(freeHands||selected==='hat')?selected:null);
      if(shown!=='umbrella')return;
      grip.getWorldPosition(hand);figure.worldToLocal(hand);
      umbrella.position.copy(hand);
      umbrella.rotation.z=hand.x*.17;
    },
    dispose(){hat?.dispose();umbrella?.children.forEach(child=>{if(child.material?.transparent)child.material.dispose();});}
  };
};
