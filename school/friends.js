// School friends face local +Z. The caller owns the placement and heading.
(function(){
  'use strict';
  const pi=Math.PI, sides=[-1,1], paper='#fff5d8', ink='#382533', gold='#ffb641',
    spruce='#397570', mint='#8dcbb1', oak='#ac6940', honey='#e4a96b';
  const names=['小禾','乐乐','小川','果果','阿树','桃桃'];
  const uniforms=[
    ['#f7bd91','#573126','#ed8265','#98455b'],
    ['#f6c59f','#332535','#68add3','#385585'],
    ['#bb7750','#301e29','#f8bd47','#217a79'],
    ['#ffd0ac','#804430','#ad95d9','#674c86'],
    ['#d99463','#432820','#6cc2a2','#34675d'],
    ['#f9c59b','#452934','#ee9cae','#a73f56'],
    ['#f0ad83','#452a2b','#fff0cd','#247a72']
  ];
  function group(T,parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g;
  }
  function release(root){
    root.removeFromParent();
    const materials=new Set();
    root.traverse(node=>{if(node.isMesh){node.geometry.dispose();materials.add(node.material);}});
    for(const material of materials){material.map?.dispose();material.dispose();}
  }

  // Batch every rigid part in one indexed mesh, including details of the face.
  // No shared GPU resources: an independent playground child can be recycled.
  function parts(T){
    const sphere=new T.SphereGeometry(1,12,9),bead=new T.SphereGeometry(1,8,6),
      block=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(1,1,1,10),
      ring=new T.TorusGeometry(1,.075,5,18);
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
    const batches=new Map(),v=new T.Vector3(),tint=new T.Color();
    function add(g,shape,x,y,z,w,h,d,c,rz=0,rx=0,ry=0){
      if(!batches.has(g))batches.set(g,{p:[],n:[],c:[],i:[]});
      const batch=batches.get(g),offset=batch.p.length/3;
      const rotation=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
      const a=shape.attributes;tint.set(c);
      for(let k=0;k<a.position.count;k++){
        v.fromBufferAttribute(a.position,k);
        v.set(v.x*w,v.y*h,v.z*d).applyQuaternion(rotation);
        batch.p.push(v.x+x,v.y+y,v.z+z);
        v.fromBufferAttribute(a.normal,k);
        v.set(v.x/w,v.y/h,v.z/d).normalize().applyQuaternion(rotation);
        batch.n.push(v.x,v.y,v.z);batch.c.push(tint.r,tint.g,tint.b);
      }
      for(const i of shape.index.array)batch.i.push(offset+i);
    }
    function bake(){
      for(const [g,b] of batches){
        const geom=new T.BufferGeometry();
        geom.setIndex(b.i);
        for(const [key,values] of [['position',b.p],['normal',b.n],['color',b.c]])
          geom.setAttribute(key,new T.Float32BufferAttribute(values,3));
        g.add(new T.Mesh(geom,material));
      }
      batches.clear();
    }
    const draw=shape=>(g,...a)=>add(g,shape,...a);
    return {oval:draw(sphere),dot:draw(bead),box:draw(block),cyl:draw(rod),ring:draw(ring),bake};
  }

  function child(T,index=0){
    const teacher=index===6;
    const [skin,hair,shirt,trim]=uniforms[index]||uniforms[0];
    const {oval,dot,box,cyl,ring,bake}=parts(T);
    const root=group(T),hips=group(T,root),body=group(T,hips);
    root.userData.batchRoot=true;
    root.name=teacher?'班主任':names[index];
    oval(hips,0,.02,0,.143,.107,.1,trim);
    oval(body,0,.188,0,.146,.189,.107,shirt);
    cyl(body,0,.295,0,.067,.121,.075,paper);
    dot(body,0,.273,.105,.024,.033,.015,trim);
    for(const side of sides){
      dot(body,.047*side,.276,.092,.044,.022,.02,trim,.39*side);
      if(index%2===0)box(body,.086*side,.181,.079,.032,.185,.027,trim,-side*.15);
      dot(body,.074*side,.182,.095,.012,.012,.01,gold);
    }
    const head=group(T,body,0,.504,.014),eyes=group(T,head,0,-.026,0);
    oval(head,0,0,0,.205,.207,.19,skin);
    oval(head,0,.036,-.04,.219,.217,.198,hair);
    oval(head,0,.147,.014,.209,.112,.178,hair);
    const smile=group(T,head,0,-.091,.165);
    for(const s of sides){
      dot(head,.2*s,-.035,0,.04,.049,.041,skin);
      oval(head,.173*s,.073,.085,.041,.118,.059,hair,s*.236);
      dot(head,.118*s,-.074,.141,.039,.019,.012,'#ed846f',0,0,s*.61);
      oval(eyes,s*.077,0,.173,.021,.03,.012,ink);
      dot(eyes,s*.077-.005,.01,.184,.007,.008,.004,paper);
      dot(head,s*.078,.031,.17,.029,.006,.006,hair,-s*.11);
      dot(smile,.013*s,0,0,.016,.005,.005,ink,s*.41);
      if(index===1||teacher)ring(head,s*.078,-.022,.195,.058,.055,.053,'#693d30');
      if(index===0||index===5){
        const y=index===0?.116:-.055;
        oval(head,s*.212,y,-.078,.087,.108,.093,hair,-s*.4);
        dot(head,s*.211,y+.029,.008,.029,.024,.031,gold);
        for(const k of sides)dot(head,s*.21+k*.028,y+.03,.008,.026,.039,.028,shirt,k*.32);
      }
      if(index===3)oval(head,.175*s,-.038,-.032,.058,.161,.116,hair,-s*.18);
    }
    if(teacher||index===1)box(head,0,-.011,.194,.047,.01,.009,'#693d30');
    if(teacher)oval(head,0,.204,-.143,.135,.136,.127,hair);
    if(index===2){
      for(let i=-3;i<=3;i++)dot(head,i*.056,.178-.009*i*i,.111,.067,.072,.064,hair);
    }else{
      oval(head,-.067,.13,.131,.115,.051,.061,hair,.49);
      oval(head,.097,.127,.121,.09,.054,.066,hair,-.57);
    }
    if(index===3||index===4){
      for(let i=0;i<5;i++)dot(head,.141+.03*Math.cos(i*pi*.4),.088+.03*Math.sin(i*pi*.4),.168,.018,.018,.016,index===3?paper:gold);
      dot(head,.141,.088,.18,.02,.02,.013,index===3?gold:shirt);
    }

    const limbs=sides.map(s=>{
      const thigh=group(T,hips,s*.076,0,0),shin=group(T,thigh,0,-.194,0);
      oval(thigh,0,-.073,0,.063,.129,.07,trim);
      cyl(shin,0,-.079,0,.042,.17,.042,skin);
      cyl(shin,0,-.144,0,.047,.115,.047,paper);
      cyl(shin,0,-.096,0,.048,.023,.048,shirt);
      oval(shin,0,-.192,.032,.065,.056,.106,trim);
      oval(shin,0,-.219,.035,.068,.032,.109,paper);
      dot(shin,0,-.163,.087,.052,.015,.024,shirt);
      const arm=group(T,body,s*.139,.247,.007),elbow=group(T,arm,0,-.15,0);
      oval(arm,0,-.057,0,.059,.106,.065,shirt);
      cyl(arm,0,-.106,0,.056,.026,.056,paper);
      oval(elbow,0,-.061,0,.039,.099,.04,skin);
      dot(elbow,0,-.149,0,.047,.055,.047,skin);
      dot(elbow,-s*.034,-.129,.022,.024,.034,.023,skin);
      return {s,arm,elbow,thigh,shin};
    });
    const pencil=group(T,limbs[0].elbow,0,-.153,.025);
    cyl(pencil,0,0,0,.011,.216,.011,gold);
    dot(pencil,0,-.111,0,.01,.02,.01,ink);
    cyl(pencil,0,.097,0,.012,.025,.012,'#ea7863');
    bake();
    function step(time,mode='idle'){
      const ride=mode==='ride',sit=mode==='sit'||ride,walk=mode==='walk',t=time+index*1.61;
      const phase=Math.sin(time*7.6+index),bob=Math.sin(t*2.24);
      const wave=walk?0:ride?.65+.35*Math.sin(t*2.7):Math.max(0,Math.sin(t*.87)-.76)/.24;
      hips.position.y=sit?.088:walk?.441+.023*Math.abs(phase):.445;
      body.rotation.set(sit?.083+.04*bob:walk?.083:0,walk?.096*phase:.033*bob,walk?.055*phase:.016*bob);
      body.position.y=.006*bob;
      head.rotation.set((sit?.055-.22*wave:-.076)+.06*Math.sin(t*2.8),
        (ride?.41:.15)*Math.sin(t*1.44),.074*Math.cos(t*1.61));
      eyes.scale.y=Math.max(.09,Math.min(1,Math.abs(t%3.57-1.81)*12));
      pencil.visible=sit&&!ride;
      for(const {s,arm,elbow,thigh,shin} of limbs){
        const swing=s*phase;
        thigh.rotation.x=sit?-1.53:walk?.52*swing-.1:0;
        shin.rotation.x=sit?1.54+.084*Math.sin(t*2+s):walk?.16+.49*Math.max(0,s*Math.cos(time*7.6+index)):0;
        const greet=s===1?wave:0;
        arm.rotation.z=s*(.183+greet*(1.86+.23*Math.sin(t*12)));
        arm.rotation.x=walk?-.54*swing:ride?-.91:sit?-1.23-.047*Math.sin(t*8+s):-.09;
        arm.rotation.y=sit?-s*(.4+.062*Math.sin(t*7)):0;
        elbow.rotation.x=ride?-.57:sit?-.85:-.28-.24*greet;
      }
      pencil.rotation.x=2.04;
    }
    step(0);return {root,step,joints:{hips,body,head,limbs,smile},dispose:()=>release(root)};
  }

  // The artwork spans the back wall, high enough to read between heads.
  const courses={
    chinese:['语文','山 水 日','#285e56','#fc9e87'],
    math:['数学','2 + 3 = ?','#305969','#ffd471'],
    art:['美术','三 原 色','#734c60','#f6a197'],
    nature:['自然','种 子 发 芽','#35644e','#c2dd80'],
    music:['音乐','do    mi    sol','#3d5376','#f4b962'],
    library:['阅读','今 天 的 故 事','#634738','#9bd6c5']
  };
  function chalkboard(T,stage){
    if(!window.document?.createElement)return;
    const canvas=window.document.createElement('canvas');canvas.width=1280;canvas.height=448;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(2.99,1.047),new T.MeshBasicMaterial({map}));
    sign.position.set(-.27,1.258,-1.965);stage.add(sign);
    return (id,index)=>{
      const [title,lesson,bg,accent]=courses[id];
      const topic=window.Stationery?.subjects[id]?.pages[index];
      const caption=topic?(id==='math'?topic[3]+' ?':id==='chinese'?lesson:topic[0]):lesson;
      ctx.fillStyle=bg;ctx.fillRect(0,0,1280,448);
      ctx.save();ctx.translate(0,124);ctx.scale(1,.79);
      ctx.lineCap='round';ctx.lineWidth=7;
      function line(x,y,u,v,color=paper){
        ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
      }
      function dot(x,y,r,color){
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fill();
      }
      // The floating title lives above the center of the board. Leave space
      // for it even when the narrowest view crops off the teacher.
      ctx.font='bold 65px "Kaiti SC", KaiTi, serif';ctx.fillStyle=accent;ctx.fillText(title,117,110);
      line(110,137,267,129,accent);
      ctx.fillStyle=paper;ctx.font='bold 62px "Kaiti SC", KaiTi, serif';ctx.fillText(caption,420,110,235);
      if(id==='chinese'){
        dot(870,203,42,accent);
        for(let k=0;k<3;k++){
          const x=510+k*123,y=212-37*(k%2);
          line(x-78,282,x,y,'#c0e5b4');line(x,y,x+78,282,'#c0e5b4');
          line(x-89,310,x+32,310,'#97d7eb');
        }
        line(488,339,1012,339,'#97d7eb');line(833,310,941,310,'#97d7eb');
      }
      const count=id==='math'?[5,6,8][index]:5;
      for(let i=0;i<count;i++){
        const x=421+i*468/(count-1),y=220;
        if(id==='math'){
          dot(x,y,28,index===0&&i>=2?accent:'#ef746c');line(x,y-30,x+4,y-45,'#cbedab');
        }else if(id==='art'&&i<3)dot(x+110,y,56,['#ff7272','#ffcc65','#67c4ef'][i]);
        else if(id==='music'){
          line(277,y+i*24,1020,y+i*24,'#8ca6c0');
          dot(x,y+96-i*21,16,accent);line(x+13,y+96-i*21,x+13,y+20-i*21,accent);
        }else if(id==='library'){
          for(const side of sides){
            line(x,y,x+side*43,y-14,accent);
            line(x+side*43,y-14,x+side*43,y+48);
            line(x+side*43,y+48,x,y+62);
          }
          line(x,y,x,y+62);
        }else if(id==='nature'){
          line(x,300,x,y+55-15*i,'#a5cb79');dot(x+13,y+66-13*i,12,'#bbd977');
          if(i>1)for(let k=0;k<5;k++)dot(x+21*Math.sin(k*.4*pi),y+43-15*i+21*Math.cos(k*.4*pi),15,accent);
          dot(x,y+43-15*i,14,gold);
        }
      }
      for(const [x,y] of [[64,66],[1065,80],[1156,139],[1210,59],[78,332]]){
        for(let k=0;k<4;k++)line(x,y,x+15*Math.sin(k*pi/2),y+15*Math.cos(k*pi/2),accent);
      }
      ctx.restore();map.needsUpdate=true;
    };
  }

  function classroom({T,figure}){
    const stage=group(T,figure);
    stage.name='春芽小学 · 课堂';stage.visible=false;
    const {box,dot,oval,cyl,bake}=parts(T);
    const swatches=['#ea8874','#77bec5','#aec669','#fad37b','#9b9ed1',paper];
    // Warm timber floor, chair shadows and a paneled wall behind the class.
    box(stage,0,-.065,5,24,.1,15,oak);
    for(let k=0;k<35;k++){
      box(stage,0,-.034,k*.41-2,24,.064,.406,k%2?'#e9bb86':'#efc590');
    }
    box(stage,0,4,-2.18,24,8.1,.14,'#fff0ca');
    box(stage,0,2.85,-2.04,24,.055,.067,honey);
    // A clock above the board, flanked by the class paper chain.
    cyl(stage,-.27,2.27,-2.02,.246,.084,.246,spruce,0,pi/2);
    cyl(stage,-.27,2.27,-1.974,.209,.019,.209,paper,0,pi/2);
    box(stage,-.32,2.241,-1.957,.018,.13,.014,oak,-1.02);
    box(stage,-.27,2.352,-1.958,.016,.165,.013,oak);
    dot(stage,-.27,2.27,-1.94,.028,.028,.028,gold);
    for(const side of sides)for(let i=0;i<5;i++){
      box(stage,-.27+side*(.45+i*.207),2.27+.068*Math.cos(i*pi/2),-2.047,.145,.145,.024,swatches[i],pi/4);
    }
    box(stage,0,.485,-2.105,24,.97,.085,mint);
    for(let i=-25;i<=25;i++)box(stage,i*.43,.45,-2.04,.034,.9,.03,'#75b299');
    box(stage,0,.93,-2.048,24,.075,.108,spruce);
    box(stage,-.27,1.26,-2.03,3.136,1.18,.092,oak);
    box(stage,-.27,1.263,-1.982,3.013,1.067,.02,'#355f56');
    box(stage,-.27,.728,-1.925,3.17,.043,.175,honey);
    const draw=chalkboard(T,stage);
    for(let i=0;i<4;i++)box(stage,.71+i*.103,.76,-1.912,.078,.02,.027,swatches[i]);
    for(const x of [-4.95,-2.29,3.78,6.05]){
      box(stage,x,1.82,-2,1.49,1.59,.035,'#bde3eb');
      box(stage,x,1.19,-1.975,1.49,.28,.015,'#c6dc95');
      for(const s of sides){
        box(stage,x+s*.729,1.81,-1.92,.081,1.67,.093,honey);
        box(stage,x,1.8+s*.775,-1.92,1.5,.09,.121,honey);
        oval(stage,x+s*.67,1.91,-1.83,.159,.69,.089,'#e79674',-s*.125);
        dot(stage,x+s*.728,1.43,-1.8,.129,.045,.127,gold);
      }
      box(stage,x,1.8,-1.93,.037,1.5,.062,paper);
      box(stage,x,1.75,-1.93,1.5,.037,.062,paper);
    }
    function shelf(g,x,width){
      box(g,x,.89,-1.99,width,1.78,.067,'#744732');
      for(const s of sides)box(g,x+s*width/2,.9,-1.84,.066,1.8,.28,honey);
      for(let j=0;j<5;j++){
        const y=.16+j*.403;
        box(g,x,y,-1.833,width,.05,.314,honey);
        if(j===4)break;
        for(let i=0;i<Math.floor((width-.1)/.087);i++){
          const xpos=x-width/2+.085+i*.087,h=.205+.031*((i*7+j*3)%5);
          box(g,xpos,y+.023+h/2,-1.833,.083,h,.213,swatches[(i+3*j)%6]);
          box(g,xpos,y+.09,-1.721,.06,.022,.014,paper);
        }
      }
    }
    shelf(stage,2.086,1.435);shelf(stage,-3.554,.95);
    const reading=group(T,stage);
    shelf(reading,-.23,2.87);reading.position.z=.35;
    // Each subject has its own teaching materials on the demonstration table.
    const props=Object.fromEntries(Object.keys(courses).map(id=>[id,group(T,stage,1.028,.974,-1.59)]));
    const {art,math,nature,chinese,music}=props;
    box(stage,1.028,.925,-1.64,.77,.083,.38,honey);
    for(const side of sides)box(stage,1.028+.319*side,.477,-1.64,.058,.9,.32,oak);
    for(let i=0;i<5;i++){
      const x=(i-2)*.12;
      box(math,x,.26,0,.014,.51,.015,gold);
      for(let j=0;j<=i;j++)dot(math,x,.054+j*.073,0,.055,.031,.045,swatches[i]);
      box(music,x,.074,0,.109,.072,.43-i*.049,swatches[i],0,.263);
      cyl(nature,x,.055,0,.056,.11,.041,oak);
      cyl(nature,x,.17+i*.019,0,.011,.145+i*.052,.011,spruce);
      for(const side of sides)oval(nature,x+side*.03,.217+i*.04,0,.046,.018,.024,'#99c44f',side*.65);
      dot(nature,x,.25+i*.044,0,.037,.037,.037,swatches[i]);
    }
    box(math,0,.517,0,.69,.041,.07,oak);
    box(art,0,.278,0,.566,.51,.04,paper,-.056);
    dot(art,-.12,.406,.027,.066,.066,.01,gold);
    for(const side of sides)oval(art,side*.119,.198,.023,.142,.073,.016,side===1?'#82b877':mint,-side*.3);
    for(let i=0;i<4;i++)box(chinese,0,.033+i*.057,0,.456,.051,.272,swatches[i],0,0,.129*i);
    cyl(chinese,.277,.108,0,.073,.212,.068,spruce);
    for(const side of sides)cyl(chinese,.277+side*.047,.288,0,.016,.228,.016,oak,-side*.23);
    // Leave the center clear for the player's own desk and bag.
    const teacher=child(T,6);
    teacher.root.scale.set(1.26,1.35,1.26);teacher.root.position.set(-1.42,0,-1.29);
    teacher.root.rotation.y=.38;stage.add(teacher.root);
    const pupils=[];
    for(const [i,x,z,angle] of [
      [0,-.53,-1.01,.052],[1,.951,-.971,-.23],[2,-1.88,-.093,.29],
      [3,1.905,-.066,-.32],[4,2.78,-1.025,-.25],[5,-2.73,-.983,.12]
    ]){
      const desk=group(T,stage,x,0,z);desk.rotation.y=angle;
      const pupil=child(T,i),seat=.546;
      pupil.root.position.y=seat;pupil.root.scale.setScalar(1.105);
      desk.add(pupil.root);
      oval(desk,0,.002,.17,.57,.006,.427,'#d9a772');
      box(desk,0,seat-.031,0,.485,.06,.396,mint);
      box(desk,0,seat+.209,-.175,.472,.183,.042,spruce);
      box(desk,0,.821,.433,.836,.068,.427,honey);
      box(desk,0,.842,.433,.838,.032,.433,'#f2c185');
      box(desk,0,.739,.551,.743,.107,.08,mint);
      for(const s of sides){
        for(const v of sides){
          cyl(desk,s*.335,.387,.423+v*.146,.022,.774,.022,spruce);
          cyl(desk,s*.195,.259,.136*v,.022,.518,.022,spruce);
        }
        box(desk,s*.199,.63,-.147,.028,.367,.039,spruce);
        box(desk,s*.122,.871,.403,.238,.026,.286,swatches[i]);
        box(desk,s*.12,.89,.403,.234,.026,.275,paper,-s*.029);
        for(let j=0;j<4;j++)box(desk,s*.12,.906,.337+.044*j,.159,.002,.006,j===0?swatches[i]:'#abc3bf');
      }
      const page=group(T,desk,0,.915,.403);
      box(page,.111,0,0,.22,.005,.27,'#fffadd');
      for(let j=0;j<4;j++)box(page,.11,.003,-.065+.045*j,.135,.002,.006,'#cee0cf');
      cyl(desk,.318,.919,.499,.059,.118,.059,swatches[(i+1)%6]);
      for(let j=-1;j<=1;j++)cyl(desk,.318+.031*j,.998,.499,.011,.182,.011,swatches[j+1],-.16*j);
      pupils.push({pupil,page});
    }
    bake();
    function step(time){
      if(!stage.visible)return;
      teacher.step(time,'idle');
      teacher.root.rotation.y=.41+.236*Math.sin(time*.83);
      for(let i=0;i<pupils.length;i++){
        const {pupil,page}=pupils[i];
        pupil.step(time,'sit');
        const progress=((time+1.67*i)%6.8)/1.36;
        page.visible=progress<1;
        if(page.visible)page.rotation.z=pi*progress;
      }
    }
    let lastPage='';
    function page(subject,index=0){
      const key=subject+':'+index;
      if(key===lastPage)return;
      lastPage=key;
      reading.visible=subject==='library';
      for(const [id,g] of Object.entries(props))g.visible=id===subject;
      draw?.(courses[subject]?subject:'chinese',index);
    }
    function enter(subject,index=0){
      page(subject,index);
      stage.visible=true;step(0);
    }
    function leave(){stage.visible=false;}
    function dispose(){
      leave();release(stage);
    }
    return {enter,page,step,leave,dispose};
  }

  window.SchoolFriends={child,classroom,names,parts,release};
})();
