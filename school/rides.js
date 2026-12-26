// Local right-handed coordinates. Each moving part is one vertex-coloured
// mesh. The small empty child groups are the sitting surfaces for passengers.
(function(){
'use strict';
const rows=[
 ['wheel','摩天轮','cruise','转动观景舱，和朋友一起俯瞰乐园。'],
 ['carousel','旋转木马','jump','跟着音乐的节奏让小马起伏。'],
 ['castle','梦幻城堡塔','fly','登上城堡阳台，看看哪座塔最高。'],
 ['teacups','旋转茶杯','spin','转动杯底，像搅拌奶茶一样打圈。'],
 ['pumpkin','南瓜马车','drive','驾着南瓜马车绕花园巡游。'],
 ['musicbox','八音盒','spin','转动发条，和音符一起翩翩旋转。'],
 ['splash','激流勇进','cruise','坐稳圆木船，顺着水道冲下斜坡。'],
 ['pirate','海盗船','swing','跟着海浪前后摆，看看能荡多高。'],
 ['dolphin','海豚跳','jump','和海豚一起跃出浪花。'],
 ['swan','天鹅船','drive','轻轻转向，让天鹅带你游湖。'],
 ['octopus','章鱼转盘','spin','乘着章鱼的触手，上下转圈。'],
 ['boats','碰碰船','drive','掌好方向盘，在池塘里绕开小船。'],
 ['swings','旋转飞椅','swing','张开双臂，让飞椅向外飘起来。'],
 ['rocket','太空火箭','fly','调整推力，乘着火箭升空。'],
 ['balloon','热气球','fly','给气球加热，乘风缓缓升高。'],
 ['plane','旋转飞机','fly','握住操纵杆，驾驶小飞机飞翔。'],
 ['ufo','飞碟','spin','让飞碟在星环里旋转升空。'],
 ['glider','滑翔伞','fly','顺着风向，张开伞翼滑翔。'],
 ['coaster','过山车','cruise','乘着小车穿越起伏的轨道。'],
 ['drop','跳楼机','jump','缓缓爬到高处，再一口气落下来。'],
 ['hammer','大摆锤','swing','跟着摆锤借力，荡向半空。'],
 ['mine','矿山小火车','cruise','开动蒸汽机车，绕过岩石矿洞。'],
 ['cable','峡谷缆车','cruise','乘缆车在两座山峰间来回穿梭。'],
 ['surf','冲浪板','swing','压低身子，踩着波浪来回滑行。'],
 ['monorail','高架单轨车','cruise','沿着高架轨道绕城观光。'],
 ['pedal','摩天自行车','drive','用力踩动踏板，在空中骑行。'],
 ['firetruck','消防云梯车','fly','操纵消防梯，登上高处的救援篮。'],
 ['bumper','碰碰车','drive','握紧方向盘，绕开其他彩色小车。'],
 ['kart','卡丁车','drive','沿着赛道转弯，挑战最快一圈。'],
 ['jeep','越野吉普','drive','选好路线，驶过起伏的小土坡。'],
 ['caterpillar','毛毛虫列车','cruise','开着毛毛虫列车绕蘑菇岛转一圈。'],
 ['frog','弹跳青蛙','jump','蹲一蹲，和小青蛙一起弹到空中。'],
 ['bee','蜜蜂采花','fly','让小蜜蜂在花丛上空飞舞。'],
 ['elephant','摇摆小象','swing','骑上小象，随它卷着长鼻子摇摆。'],
 ['panda','熊猫竹筏','drive','轻轻划动竹筏，绕着竹林漂流。'],
 ['ladybird','瓢虫转转','spin','坐上圆滚滚的小瓢虫转圈圈。']
];
const list=rows.map(([id,name,control,hint],i)=>({id,name,zone:Math.floor(i/6),hint,control}));
const tau=Math.PI*2,{sin,cos,abs,pow}=Math;
const red=0xef515a,salmon=0xff8f6d,pink=0xf580ae,yellow=0xffca48,cream=0xfff4d5,
  teal=0x25a7a1,mint=0x89dbc2,green=0x8fc84c,sky=0x71ccf5,blue=0x427dd2,
  lilac=0x9f82df,ink=0x36435d,wood=0xa45d3e,gold=0xe99e38,white=0xfffdf2;
const rainbow=[red,yellow,teal,lilac,pink,sky];
const palettes=[[pink,red,sky],[sky,teal,salmon],[blue,sky,yellow],[salmon,red,teal],[red,blue,yellow],[green,teal,pink]];
function build(T,entry){
  const {id,zone,name}=entry,[primary,accent,trim]=palettes[zone];
  const root=new T.Group(),seats=[],steps=[],parts=new Map();
  root.name=name;
  const v=(...p)=>new T.Vector3(...p),up=v(0,1,0);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide});
  const cache=new Map(),colors=new Map();
  function shape(key,fn){if(!cache.has(key))cache.set(key,fn());return cache.get(key)}
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8);
  function group(p,x=0,y=0,z=0){
    const node=new T.Group();node.position.set(x,y,z);p.add(node);return node;
  }
  // Bake each moving assembly independently. No per-frame rebuilds.
  function mesh(p,geo,color,x,y,z,w,h,d){
    const m=new T.Object3D();m.position.set(x,y,z);m.scale.set(w,h,d);
    if(!parts.has(p))parts.set(p,[]);
    if(!colors.has(color))colors.set(color,new T.Color(color));
    parts.get(p).push([m,geo,colors.get(color)]);return m;
  }
  function bake(p,items){
    const pos=[],nrm=[],rgb=[],idx=[],normal=new T.Matrix3(),pt=v();
    for(const [m,g,c] of items){
      m.updateMatrix();normal.getNormalMatrix(m.matrix);
      const base=pos.length/3,a=g.attributes;
      for(let i=0;i<a.position.count;i++){
        pt.fromBufferAttribute(a.position,i).applyMatrix4(m.matrix);pos.push(pt.x,pt.y,pt.z);
        pt.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal);nrm.push(pt.x,pt.y,pt.z);
        rgb.push(c.r,c.g,c.b);
      }
      for(const j of g.index.array)idx.push(base+j);
    }
    const geo=new T.BufferGeometry();
    for(const [n,a] of [['position',pos],['normal',nrm],['color',rgb]])geo.setAttribute(n,new T.Float32BufferAttribute(a,3));
    geo.setIndex(idx);geo.computeBoundingSphere();
    const model=new T.Mesh(geo,material);model.castShadow=model.receiveShadow=true;p.add(model);
  }
  function box(p,c,x,y,z,w,h,d){return mesh(p,cube,c,x,y,z,w,h,d)}
  function oval(p,c,x,y,z,w,h=w,d=w){return mesh(p,ball,c,x,y,z,w,h,d)}
  function tube(p,c,x,y,z,r,h,top=r,n=16){
    return mesh(p,shape([top/r,n].join('/'),()=>new T.CylinderGeometry(top/r,1,1,n)),c,x,y,z,r,h,r);
  }
  // A passenger tub needs an open top and a floor below the shoes.
  function tub(p,c,bottom,top,base,rim){
    const wall=shape('tub'+rim/base,()=>new T.CylinderGeometry(rim/base,1,1,24,1,true));
    mesh(p,wall,c,0,(bottom+top)/2,0,base,top-bottom,base);
    tube(p,c,0,bottom,0,base,.046,base,24);
  }
  function ring(p,c,x,y,z,r,w=.045,vertical=false){
    const m=mesh(p,shape('r'+w/r,()=>new T.TorusGeometry(1,w/r,6,32)),c,x,y,z,r,r,r);
    if(!vertical)m.rotation.x=Math.PI/2;
    return m;
  }
  function bar(p,c,a,b,r=.052){
    const u=v(...a),d=v(...b).sub(u),m=u.addScaledVector(d,.5);
    const o=tube(p,c,m.x,m.y,m.z,r,d.length(),r,8);
    o.quaternion.setFromUnitVectors(up,d.normalize());return o;
  }
  const sides=[-1,1];
  function around(n,fn){for(let i=0;i<n;i++)fn(i*tau/n,rainbow[i%6],i)}
  function bulbs(p,y,r,n=16){
    around(n,(a,c,i)=>oval(p,i%2?yellow:cream,sin(a)*r,y,cos(a)*r,.085));
  }
  function face(p,x,y,z,s=1){
    for(const k of sides){
      oval(p,ink,x+k*s*.15,y,z,.036*s,.052*s,.029*s);
      oval(p,pink,x+k*s*.212,y-.085*s,z-.016,.064*s,.029*s,.021*s);
    }
    for(const k of sides)bar(p,ink,[x,y-.11*s,z+.035],[x+k*.055*s,y-.078*s,z+.024],.013*s);
  }
  function flower(p,x,y,z,s,c=pink){
    bar(p,teal,[x,0,z],[x,y,z],.03);
    around(6,a=>oval(p,c,x+sin(a)*s,y+cos(a)*s,z,s*.61));
    oval(p,yellow,x,y,z+s*.5,s*.78);
  }
  function crown(p,y,r,c){
    tube(p,c,0,y,0,r,.55,.19,24);
    const panel=shape('panel'+r,()=>new T.CylinderGeometry(.192,r+.005,.554,2,1,true,0,tau/12));
    around(6,a=>mesh(p,panel,cream,0,y+.006,0,1,1,1).rotation.y=a);
    ring(p,yellow,0,y-.25,0,r);bulbs(p,y-.305,r);
    oval(p,yellow,0,y+.34,0,.16);tube(p,cream,0,y-.36,0,r*.93,.15,r,24);
  }
  // An actual double bench. +Z is forward. The bar sits ahead of the lap.
  function bench(p,y=0,z=0,c=accent){
    box(p,c,0,y-.121,z-.073,1.08,.235,.354);
    box(p,c,0,y+.157,z-.235,1.11,.37,.11);
    if(!['swings','glider','pedal'].includes(id)){
      box(p,ink,0,y-.256,z+.201,.98,.034,.481);
      for(const k of sides)box(p,gold,k*.264,y-.237,z+.306,.397,.014,.181);
    }
    for(const k of sides){
      box(p,cream,k*.26,y-.024,z-.032,.48,.047,.275);
      bar(p,ink,[k*.519,y,z+.05],[k*.519,y+.18,z+.315],.024);
      const seat=group(p,k*.26,y,z);
      seat.name='seat-'+seats.length;seats.push(seat);
    }
    bar(p,yellow,[-.521,y+.18,z+.315],[.521,y+.18,z+.315],.036);
  }
  function gondola(p,c,roof=true){
    tub(p,c,-.373,.073,.627,.733);ring(p,cream,0,.073,0,.732,.04);
    bench(p,0,0,c);
    if(roof){
      for(const k of sides)bar(p,cream,[k*.652,0,0],[k*.652,1.065,0],.034);
      tube(p,c,0,1.181,0,.749,.266,.14);ring(p,cream,0,1.05,0,.75,.042);
      oval(p,yellow,0,1.332,0,.088);
    }
  }
  function axle(p,y,c=accent,r=.235){
    tube(p,c,0,y/2,0,r,y,r*.78);tube(p,cream,0,.28,0,r*2,.4,r*1.6);
    for(const h of [.62,y-.23])tube(p,yellow,0,h,0,r*1.18,.12);
  }
  const water=['splash','dolphin','swan','boats','panda','surf','pirate'].includes(id);
  tube(root,water?teal:accent,0,.09,0,4.3,.18,4.3,48);
  tube(root,water?sky:[0xffdfba,0xffe3a4,0xbbe4ed,0xffd893,0xbbc9d1,0xd7ee96][zone],0,.18,0,4.205,.066,4.205,48);
  ring(root,cream,0,.207,0,4.19,.065);
  if(water)around(11,(a,c,i)=>{
    const r=1.5+i%3;
    oval(root,cream,r*sin(a),.212,r*cos(a),.19,.016,.073);
    oval(root,white,r*sin(a)+.26,.213,r*cos(a)+.07,.063,.012,.041);
  });
  function spin(p,rate){
    steps.push((t,s,b)=>{p.rotation.y=t*rate+s*.46});
  }
  if(id==='wheel'){
    const wheel=group(root,0,3.93,0);
    for(const k of sides){
      for(const h of sides)bar(root,blue,[h*2.12,.23,k*1.36],[0,3.93,k*.87],.138);
      ring(wheel,red,0,0,k*.65,2.995,.094,true);
      ring(wheel,yellow,0,0,k*.65,2.56,.043,true);
    }
    tube(wheel,pink,0,0,0,.57,1.98).rotation.x=Math.PI/2;
    face(wheel,0,0,1,1.72);
    around(10,(a,c,i)=>{
      const x=sin(a)*3,y=cos(a)*3;
      for(const k of sides){
        bar(wheel,cream,[0,0,k*.61],[x,y,k*.65],.055);
        oval(wheel,yellow,x,y,k*.72,.103);
      }
      const pod=group(wheel,x,y,0);gondola(pod,c);
      steps.push((t,s,b)=>pod.rotation.z=-wheel.rotation.z+sin(t*1.4+i)*(.022+.033*b)+s*.045);
    });
    steps.unshift((t,s)=>wheel.rotation.z=t*.25+s*.33);
  }else if(['castle','rocket','drop','frog','balloon'].includes(id)){
    const pod=group(root),h={castle:4.5,rocket:5.5,drop:6.4,frog:2.3,balloon:3.7}[id];
    if(id==='balloon'){
      gondola(pod,wood,false);
      for(const k of sides)for(const j of sides)bar(pod,cream,[k*.43,0,j*.35],[k*.65,1.53,j*.59],.034);
      around(10,(a,c,i)=>oval(pod,[red,cream,yellow,teal,cream][i%5],sin(a)*.679,2.48,cos(a)*.679,.64,1.44,.64));
      tube(pod,gold,0,1.205,0,.41,.36,.693);
      ring(root,red,0,.25,0,1.6,.081);
      for(const k of sides)flower(root,k*2.21,.92,-.8,.25,red);
    }else if(id==='frog'){
      around(6,(a,c,i)=>oval(root,teal,2.7*sin(a),.23,2.7*cos(a),.69,.085,.54));
      oval(pod,green,0,-.31,0,1.17,.5,.79);bench(pod,.432,-.082,teal);
      for(const k of sides){
        oval(pod,green,k*.65,-.021,.514,.304);oval(pod,white,k*.65,.01,.707,.19);
        oval(pod,ink,k*.65,.013,.879,.098);
        oval(pod,teal,k*.95,-.62,.27,.46,.154,.39);
      }
      face(pod,0,-.28,.782,1.6);
    }else{
      for(const k of sides){
        const x=k*1.13;
        if(id==='castle'){
          tube(root,pink,x,2.5,-.22,.434,4.6,.434,10);
          tube(root,lilac,x,5.42,-.22,.649,1.42,.04);
          oval(root,yellow,x,6.153,-.22,.137);
          for(let j=1;j<5;j++)oval(root,blue,x,j,.179,.14,.29,.052);
        }else{
          box(root,accent,x,(h+1)/2,-.44,.21,h+1,.24);
          for(let j=1;j<h+.1;j++)bar(root,j%2?yellow:cream,[x,j,-.45],[-x,j+.94,-.45],.049);
        }
      }
      box(root,cream,0,h+.592,-.44,2.5,.262,.48);bulbs(root,.25,2,12);
      if(id==='rocket'){
        for(const k of sides){
          tube(pod,cream,k*.798,.29,0,.221,1.36);
          tube(pod,red,k*.798,1.236,0,.249,.59,.013);
          tube(pod,yellow,k*.798,-.612,0,.026,.497,.196);
        }
        box(pod,blue,0,-.269,0,1.85,.27,.75);
      }else{
        box(pod,accent,0,-.27,0,1.94,.24,.844);
        if(id==='castle')crown(pod,1.795,1.213,red);
        for(const k of sides)bar(pod,cream,[k*.882,-.245,0],[k*.882,id==='castle'?1.521:.23,0],.07);
      }
      bench(pod,.121);
    }
    steps.push((t,s,b)=>{
      const u=t*(id==='frog'?.44:.13)%1;
      const rise=id==='drop'?u<.62?u/.62:Math.max(0,1-pow((u-.62)/.198,2)):
        id==='frog'?abs(sin(t*2.45)): .5-.5*cos(t*(id==='rocket'?1.34:.75));
      pod.position.y=(id==='frog'?1.03:.97)+h*rise*(.67+.33*b);
      pod.rotation.y=s*(id==='balloon'?.74:.14);
      if(id==='balloon'){pod.position.x=sin(t*.68)+s*.65;pod.rotation.z=sin(t*.83)*.111;}
      if(id==='frog')pod.position.x=s*1.12;
    });
  }else if(id==='dolphin'){
    const school=group(root);
    spin(school,.932);
    around(3,(a,c,i)=>{
      const spinner=group(school);spinner.rotation.y=a;
      const pet=group(spinner,0,0,2.56);
      oval(pet,sky,0,-.25,0,.603,.467,.992);
      oval(pet,cream,0,-.389,.174,.549,.357,.925);
      oval(pet,sky,0,-.246,.954,.282,.124,.409);
      for(const k of sides){
        oval(pet,blue,.554*k,-.341,-.048,.451,.081,.187).rotation.z=k*.339;
        oval(pet,blue,.157*k,-.149,-.934,.351,.066,.2).rotation.y=-k*.463;
        oval(pet,ink,.278*k,-.167,.819,.061);
      }
      bench(pet,.47,-.036,c);
      steps.push((t,s,b)=>{
        const u=t*2.408+i*2.094;
        pet.position.y=.902+(.98+1.271*b)*pow(.5+.5*sin(u),2);
        pet.rotation.set(-.453*cos(u),Math.PI/2,s*.171,'YXZ');
      });
    });
    around(7,a=>{
      oval(root,white,1.152*sin(a),.313,1.152*cos(a),.255,.172,.206);
      oval(root,mint,.815*sin(a),.488,.815*cos(a),.167,.309,.146);
    });
  }else if(['pirate','hammer','elephant','surf'].includes(id)){
    if(id==='surf'){
      const board=group(root);
      oval(board,red,0,-.239,0,1.42,.191,.672);bench(board,.188,0,teal);
      for(const k of sides)oval(root,teal,k*2.56,.695,-.1,.999,.618,.684);
      steps.push((t,s,b)=>{
        const a=sin(t*1.59)*(.72+b*.28)+s*.13;
        board.position.set(2.46*a,.668+a*a*1.32,0);board.rotation.z=a*.63;
      });
    }else if(id==='elephant'){
      const pet=group(root,0,1.15,0);
      oval(pet,sky,0,0,0,1.19,.73,.87);oval(pet,sky,0,.264,.809,.71,.59,.41);
      for(const k of sides){
        oval(pet,blue,k*.708,.357,.811,.5,.54,.133);
        oval(pet,pink,k*.766,.35,.89,.301,.39,.079);
        for(const j of sides)tube(pet,sky,.572*k,-.526,.44*j,.205,.61);
      }
      face(pet,0,.357,1.21,1.86);
      bar(pet,sky,[0,.116,1.15],[0,-.28,1.58],.137);bar(pet,sky,[0,-.28,1.58],[0,.061,1.836],.124);
      bench(pet,.979,-.111,red);
      for(const k of sides)flower(root,k*1.98,1,.46,.3,yellow);
      steps.push((t,s,b)=>{pet.rotation.z=sin(t*1.89)*(.15+b*.136);pet.rotation.y=s*.58;pet.position.y=1.22+.08*cos(t*3.78)});
    }else{
      const pivot=group(root,0,4.57,0),pod=group(pivot,0,-3.25,0);
      for(const k of sides){
        for(const j of sides)bar(root,accent,[j*1.768,.2,k*1.233],[0,4.57,k*.924],.124);
        oval(root,yellow,0,4.57,k*.924,.25);
      }
      if(id==='pirate'){
        oval(pod,wood,0,-.298,0,1.669,.533,.669);
        for(const k of sides){
          bar(pivot,gold,[0,0,0],[k*1.409,-3.27,0],.061);
          oval(pod,red,k*1.317,-.007,0,.437,.293,.585);
        }
        for(let i=-2;i<=2;i++)oval(pod,yellow,i*.424,-.257,.665,.087);
        bench(pod,.45,0,wood);
      }else{
        bar(pivot,red,[0,0,-.334],[0,-3.22,-.334],.205);
        const disc=group(pod);
        tube(disc,blue,0,-.25,0,1.25,.314);bulbs(disc,-.107,1.22,12);bench(disc,.144,0,red);
        spin(disc,1.09);
      }
      steps.push((t,s,b)=>pivot.rotation.z=(.55+.44*b)*sin(t*1.322)+.07*s);
    }
  }else if(['carousel','teacups','musicbox','octopus','swings','plane','bee','ladybird','ufo','glider'].includes(id)){
    const hub=group(root),high=id==='swings'||id==='glider',aerial=['plane','bee','octopus'].includes(id);
    const base=high?4.67:aerial?1.51:.27;
    axle(root,base+.15,id==='octopus'?pink:accent,.294);
    spin(hub,id==='swings'?1.25:id==='carousel'?.64:.908);
    if(id==='ufo'){
      axle(root,3.81,lilac,.223);
      ring(root,blue,0,.32,0,2.888,.17);
      tube(hub,blue,0,-.31,0,2.381,.376,1.497,32);
      tube(hub,sky,0,-.51,0,1.37,.117,2.381,32);
      oval(hub,lilac,0,0,0,.818,.811,.818);
      around(16,(a,c)=>oval(hub,c,2.212*sin(a),-.281,2.212*cos(a),.126));
      around(4,(a,c)=>{const pod=group(hub,1.537*sin(a),-.057,1.537*cos(a));pod.rotation.y=a;bench(pod,.183,0,c)});
      steps.push((t,s,b)=>{hub.position.y=1.107+(.5+.5*sin(t*1.779))*(1.39+b*1.458);hub.rotation.z=s*.133});
    }else{
      if(high){
        crown(hub,5.03,2.387,accent);
        ring(hub,trim,0,4.57,0,2.117,.12);
      }else if(!aerial){
        tube(hub,trim,0,.39,0,3.669,.29,3.669,32);
        ring(hub,cream,0,.511,0,3.615,.067);bulbs(hub,.408,3.665,24);
        if(id==='carousel'){
          axle(hub,3.07,red,.482);crown(hub,3.47,3.693,red);
          around(12,(a,c)=>oval(hub,c,3.413*sin(a),3.084,3.413*cos(a),.343,.194,.338));
        }else if(id==='musicbox'){
          axle(hub,2.798,gold,.335);
          tube(hub,cream,0,1.14,0,1.153,1.27,.89);
          crown(hub,1.989,1.197,pink);
          for(const k of sides)ring(hub,gold,k*.356,3.021,0,.329,.066,true);
          around(7,(a,c,i)=>{
            const note=group(hub,1.013*sin(a),1.179,1.013*cos(a));note.rotation.y=a;
            oval(note,c,0,-.127,.036,.151,.107,.086);
            bar(note,c,[.111,-.138,.036],[.111,.259,.036],.026);
            bar(note,c,[.111,.259,.036],[.236,.193,.036],.032);
          });
        }else if(id==='teacups'){
          oval(hub,cream,0,1.177,0,.831,.664,.831);tube(hub,red,0,1.762,0,.536,.148,.316);
          oval(hub,yellow,0,1.897,0,.112);
          ring(hub,red,.763,1.28,0,.397,.081,true);bar(hub,cream,[-.52,1.171,0],[-1.048,1.651,0],.142);
        }else flower(hub,0,1.588,0,.53,yellow);
      }else if(id==='octopus'){
        oval(hub,pink,0,2.138,0,.84,.912,.84);face(hub,0,2.236,.83,2.12);
        tube(hub,yellow,0,3,0,.312,.263,.451,8);
      }else if(id==='bee'){
        flower(hub,0,2.088,0,.64,salmon);
        around(7,(a,c,i)=>flower(root,3.912*sin(a),.604,3.912*cos(a),.178,c));
      }else{
        tube(hub,red,0,1.497,0,.535,2.8,.273);
        oval(hub,cream,0,2.936,0,.456,.282,.456);
        oval(hub,yellow,0,3.259,0,.128);
      }
      const n=id==='carousel'?6:id==='plane'||id==='glider'?4:5;
      around(n,(angle,c,i)=>{
        const spoke=group(hub);spoke.rotation.y=angle;
        const arm=group(spoke,0,base,0);
        const length=high?2.873:2.481;
        const pod=group(arm,0,high?-length:0,high?2.028:length);
        const cabin=group(pod);
        if(high){
          for(const k of sides)bar(arm,ink,[k*.424,0,2.028],[k*.485,-length,2.028],.029);
          bench(cabin,0,0,c);
          if(id==='glider'){
            for(let j=-2;j<=2;j++){
              const x=j*.478;
              oval(cabin,j%2?cream:c,x,1.505-.05*j*j,0,.34,.192,.596);
            }
            for(const k of sides)bar(cabin,ink,[k*.45,.167,0],[k*1.012,1.207,0],.021);
          }
          // Chain tops stay on the rotating crown while the seat remains level.
          steps.push((t,s,b)=>{
            const a=.135+.237*b+.044*sin(t*1.6+i)+s*.04;
            arm.position.z=2.028*(1-cos(a));arm.position.y=base-2.028*sin(a);
            arm.rotation.x=-a;pod.rotation.x=a;
          });
        }else if(aerial){
          bar(arm,id==='octopus'?pink:cream,[0,0,0],[0,0,length],.112);
          if(id==='octopus'){
            for(let j=1;j<5;j++)oval(arm,cream,0,.096,j*.421,.089);
            gondola(cabin,c,false);
          }else{
            cabin.rotation.y=Math.PI/2;
            bench(cabin,id==='bee'?.473:.369,-.057,id==='bee'?ink:c);
            if(id==='plane'){
              oval(cabin,c,0,-.177,0,.57,.324,1.007);
              box(cabin,cream,0,-.189,-.091,2.149,.095,.542);
              box(cabin,c,0,.103,-.828,.069,.537,.415);
              box(cabin,c,0,.113,-.742,.88,.068,.273);
              const prop=group(cabin,0,-.151,1.084);
              oval(prop,ink,0,0,0,.073,.454,.033);oval(prop,yellow,0,0,.027,.135);
              steps.push(t=>prop.rotation.z=14*t);
            }else{
              oval(cabin,yellow,0,-.186,-.091,.591,.404,.802);
              for(const k of sides){
                oval(cabin,cream,k*.542,.16,-.361,.449,.11,.424).rotation.z=k*.481;
                bar(cabin,ink,[.135*k,.12,.633],[.238*k,.337,.657],.027);
                oval(cabin,ink,.238*k,.337,.657,.057);
              }
              for(const z of [-.479,-.163,.169])oval(cabin,ink,0,-.176,z,z<-.3?.539:.611,z<-.3?.345:.428,.099);
              oval(cabin,yellow,0,-.146,.615,.395);face(cabin,0,-.095,1.01,1.13);
            }
          }
          steps.push((t,s,b)=>{
            const a=.08+.352*b+.263*sin(t*1.612+i)+s*.103;
            arm.rotation.x=-a;pod.rotation.x=a;pod.rotation.z=s*.153;
          });
        }else if(id==='carousel'){
          bar(spoke,gold,[0,.513,length],[0,3.152,length],.038);
          cabin.rotation.y=Math.PI/2;
          // A pair of separately saddled ponies share one moving lift.
          for(const k of sides){
            const x=k*.318,col=i%2?cream:0xffcfa7;
            oval(cabin,col,x,-.128,0,.246,.197,.53);
            oval(cabin,col,x,.066,.367,.171,.349,.169).rotation.x=.31;
            oval(cabin,col,x,.307,.512,.178,.161,.251);
            oval(cabin,c,x,.109,.27,.149,.248,.117);
            for(const j of sides){
              oval(cabin,col,x+.084*j,.438,.469,.049,.134,.06);
              oval(cabin,ink,x+.153*j,.34,.543,.033);
              bar(cabin,col,[x,-.227,j*.253],[x,-.417,j*.364],.067);
              oval(cabin,wood,x,-.433,j*.372,.086);
            }
            oval(cabin,c,x,-.126,-.493,.126,.109,.202);
            box(cabin,c,x,.031,0,.311,.082,.287);seats.push(group(cabin,x,.072,0));
          }
          steps.push((t,s,b)=>pod.position.y=.995+(.143+.057*b)*sin(2.72*t+i));
        }else{
          pod.position.y=.748;
          if(id==='teacups'){
            tube(cabin,cream,0,-.398,0,.647,.097,.946);
            tub(cabin,c,-.385,.112,.591,.843);ring(cabin,cream,0,.112,0,.843);
            ring(cabin,c,.851,0,0,.243,.058,true);bench(cabin,.026,0,c);
            around(9,a=>oval(cabin,cream,sin(a)*.741,.033,cos(a)*.741,.07));
          }else if(id==='ladybird'){
            oval(cabin,red,0,-.231,0,.815,.425,.712);oval(cabin,ink,0,-.27,.539,.421);
            for(const k of sides){
              oval(cabin,white,k*.163,-.18,.911,.103);
              oval(cabin,ink,k*.163,-.17,.991,.055);
              for(const j of sides)oval(cabin,ink,k*.621,-.103,j*.357,.107);
            }
            bench(cabin,.431,-.102,ink);
          }else{
            tube(cabin,gold,0,-.344,0,.599,.177,.597);
            around(8,a=>oval(cabin,c,.589*sin(a),-.16,.589*cos(a),.221,.217,.227));
            bench(cabin,.123,0,c);
          }
          steps.push((t,s,b)=>pod.rotation.y=-1.56*t+s*1.959+b*.275*sin(2.621*t));
        }
      });
    }
  }else if(id==='firetruck'){
    const cab=group(root,0,0,-1.18);
    box(cab,red,0,.941,0,3.671,.82,1.417);
    box(cab,red,-1.18,1.786,0,1.179,1.067,1.378);
    box(cab,sky,-1.18,1.844,0,1.208,.614,1.41);
    box(cab,cream,-1.183,2.325,0,1.33,.111,1.5);
    for(const k of sides){
      oval(cab,red,-1.159,2.467,k*.425,.18);
      for(const j of sides){
        tube(cab,ink,1.179*k,.661,.713*j,.411,.188).rotation.x=Math.PI/2;
        tube(cab,cream,1.179*k,.661,.819*j,.215,.072).rotation.x=Math.PI/2;
      }
    }
    box(cab,cream,.518,.978,.728,1.677,.531,.049);
    for(const j of [-1,0,1])box(cab,ink,.519,.986+.128*j,.758,1.482,.039,.04);
    const yaw=group(cab,.485,1.472,0),ladder=group(yaw),pod=group(ladder,0,0,3.314);
    for(const k of sides)bar(ladder,ink,[k*.372,0,0],[k*.372,0,3.31],.075);
    for(let i=0;i<10;i++)bar(ladder,cream,[-.36,0,i*.339],[.36,0,i*.339],.039);
    gondola(pod,yellow,false);
    steps.push((t,s,b)=>{
      yaw.rotation.y=.607*s+.326*sin(t*.711);
      ladder.rotation.x=-(.088+.986*(.5+.5*sin(.959*t))*(.6+.4*b));pod.rotation.x=-ladder.rotation.x;
    });
  }else if(id==='cable'){
    for(const k of sides){
      tube(root,wood,k*3.255,.939,0,1.001,1.57,.581,7);
      tube(root,mint,k*3.255,1.848,0,.688,.841,.18,7);
      bar(root,teal,[k*3.255,1.956,0],[k*3.255,4.795+k*.39,0],.123);
      oval(root,yellow,k*3.255,4.795+k*.39,0,.24);
    }
    bar(root,ink,[-3.255,4.405,0],[3.255,5.185,0]);
    const pod=group(root);gondola(pod,red);
    bar(pod,ink,[0,1.112,0],[0,1.715,0],.061);
    steps.push((t,s,b)=>{
      const a=2.477*sin(t*.714+s*.33);
      pod.position.set(a,3.08+a*.1198,0);pod.rotation.y=s*.534;
    });
  }else{
    // The rail, sleepers, supports and each coach use the same centreline.
    // A local derivative gives the body its pitch on hills.
    const rail=['splash','mine','coaster','monorail','pedal','caterpillar'].includes(id);
    const road=['kart','jeep','pumpkin'].includes(id);
    const drive=['boats','swan','panda','bumper','kart','jeep','pumpkin'].includes(id);
    const r=rail?2.956:2.696;
    function height(a){
      if(id==='splash')return .352+2.35*pow(.5-.5*cos(a),2.75);
      if(id==='coaster')return 1.972+.944*sin(2*a)+.384*cos(3*a);
      if(id==='jeep')return .395+.149*cos(4*a);
      if(id==='mine')return .541+.129*sin(a*3);
      if(id==='monorail')return 2.145;
      if(id==='pedal')return 1.798+.179*sin(a*2);
      return .274;
    }
    if(rail||road){
      const n=40;
      const path=(a,d=0,h=0)=>[(r+d)*sin(a),height(a)+h,(r+d)*cos(a)];
      around(n,(a,c,i)=>{
        const next=a+tau/n;
        if(id==='splash'||road){
          const m=box(root,id==='splash'?sky:id==='jeep'?gold:id==='pumpkin'?cream:ink,0,0,0,(r+.93)*tau/n,.123,1.774);
          const x=v(...path(a)),y=v(...path(next)),d=y.clone().sub(x);
          m.position.copy(x).lerp(y,.5);m.rotation.order='YXZ';m.rotation.y=a+Math.PI/n;m.rotation.z=Math.asin(d.y/d.length());
          if(i%2===0&&id==='kart')bar(root,white,path(a,0,.074),path(next,0,.074),.029);
        }
        for(const k of sides){
          const dx=(road||id==='splash'?.899:.354)*k;
          const tint=road?i%2?white:red:id==='splash'?cream:accent;
          bar(root,tint,path(a,dx,.053),path(next,dx,.053),road?.066:.086);
        }
        if(rail){
          bar(root,id==='mine'?wood:yellow,path(a,-.56,-.079),path(a,.56,-.079),.058);
          if(i%4===0&&height(a)>.35){
            const [x,y,z]=path(a);
            bar(root,accent,[x,.2,z],[x,y-.044,z],.108);
            tube(root,cream,x,.318,z,.271,.21,.222);
          }
        }
      });
    }
    if(['panda','swan','boats'].includes(id)){
      if(id==='panda'){
        for(let j=-2;j<=2;j++){
          const h=1.246+cos(j*2)*.461;
          tube(root,green,j*.255,h/2,0,.084,h);
          for(const k of sides)oval(root,teal,j*.255+k*.131,h,.015,.259,.078,.097).rotation.z=k*.493;
        }
      }else{
        tube(root,teal,0,.77,0,.25,1.03,.139);
        tube(root,cream,0,1.18,0,.24,.327,.641);
        around(6,a=>bar(root,sky,[.158*sin(a),1.291,.158*cos(a)],[.612*sin(a),1.732,.612*cos(a)],.047));
      }
    }else if(['jeep','coaster','mine'].includes(id)){
      for(const k of sides){
        tube(root,wood,k*.53,.931,0,.972,1.441,.36,7);
        tube(root,green,k*.53,1.834,0,.488,.746,.104,7);
        for(const j of sides)oval(root,j<0?sky:lilac,k*.57,1.145,j*.559,.199,.422,.182);
      }
    }else if(id==='caterpillar'){
      for(const k of sides){
        tube(root,cream,k*.671,.617,0,.23,.891);
        oval(root,k<0?red:salmon,k*.671,1.14,0,.706,.419,.701);
        for(const j of sides)oval(root,white,k*.67+j*.269,1.372,.469,.118);
      }
    }else if(id==='pumpkin'){
      flower(root,0,1.393,0,.648,salmon);
    }else if(id==='kart'||id==='bumper'){
      ring(root,red,0,.346,0,4.074,.126);
      for(const k of sides){
        bar(root,ink,[k*.64,.218,-.499],[k*.64,1.918,-.499],.048);
        for(let j=0;j<3;j++)for(let l=0;l<3;l++)box(root,(j+l)%2?white:ink,k*.642+l*.181,1.815-j*.164,-.499,.18,.164,.036);
      }
    }else if(id==='monorail'||id==='pedal'){
      around(5,(a,c,i)=>{
        const h=1.62+sin(i)*.694,x=.85*sin(a),z=.85*cos(a);
        box(root,c,x,h*.5,z,.51,h,.51);
        for(let j=.6;j<h;j+=.402)box(root,cream,x,j,z,.339,.204,.523);
      });
    }else if(id==='splash'){
      for(const k of sides)for(let j=0;j<4;j++)oval(root,white,k*(j*.245+.333),.447,2.794,.179,.257+.142*sin(j),.155);
    }
    const train=['mine','coaster','caterpillar'].includes(id);
    const count=train?4:['bumper','boats','kart'].includes(id)?3:['monorail','swan','pedal'].includes(id)?2:1;
    for(let i=0;i<count;i++){
      const car=group(root),c=rainbow[i%6];
      if(id==='pumpkin'){
        around(9,a=>oval(car,salmon,.691*sin(a),-.058,.691*cos(a),.284,.437,.297));
        for(const k of sides)bar(car,gold,[k*.693,0,0],[k*.693,1.412,0],.04);
        tube(car,yellow,0,1.412,0,.891,.292,.428);
        bar(car,teal,[0,1.522,0],[.115,1.822,0],.08);
      }else if(id==='swan'){
        oval(car,white,0,-.239,0,.691,.398,.966);
        for(const k of sides)oval(car,cream,k*.568,.016,-.259,.187,.262,.655);
        bar(car,white,[0,-.111,.656],[0,.515,.852],.124);
        oval(car,white,0,.571,.867,.21);
        oval(car,salmon,0,.537,1.068,.145,.07,.168);
        for(const k of sides)oval(car,ink,k*.171,.599,.952,.039);
      }else if(id==='panda'){
        for(let j=-4;j<=4;j++)bar(car,gold,[j*.173,-.227,-.903],[j*.173,-.227,.903],.091);
        oval(car,white,0,-.083,.657,.477,.377,.252);
        for(const k of sides){
          oval(car,ink,k*.334,.182,.668,.151);
          oval(car,ink,k*.169,-.051,.881,.098,.138,.039).rotation.z=k*.427;
          oval(car,white,k*.172,-.041,.924,.025);
        }
        oval(car,ink,0,-.16,.923,.046);
      }else if(id==='boats'||id==='bumper'){
        tub(car,c,-.409,.038,.656,.753);ring(car,ink,0,-.231,0,.773,.133);
        if(id==='boats')ring(car,cream,0,-.017,0,.721,.052);
        else{
          bar(car,ink,[0,-.084,-.673],[0,1.399,-.673],.022);
          oval(car,yellow,0,1.399,-.673,.091);
          for(const k of sides)oval(car,yellow,k*.313,-.035,.674,.089);
        }
      }else if(id==='caterpillar'){
        oval(car,i%2?green:mint,0,-.183,0,.771,.357,.739);
        if(!i){
          oval(car,green,0,.028,.688,.489,.464,.312);face(car,0,.076,.982,1.493);
          for(const k of sides){
            bar(car,teal,[k*.137,.312,.68],[k*.284,.655,.68],.034);
            oval(car,yellow,k*.284,.655,.68,.097);
          }
        }
      }else if(id==='splash'){
        for(const k of sides){
          bar(car,wood,[k*.66,-.122,-.913],[k*.66,-.122,.913],.115);
          oval(car,gold,k*.66,-.122,.929,.093,.093,.028);
        }
        box(car,gold,0,-.244,0,1.256,.177,1.76);
        box(car,wood,0,-.076,.854,1.418,.349,.128);
      }else if(id==='pedal'){
        for(const k of sides)for(const j of sides){
          ring(car,ink,k*.348,-.36,j*.429,.311,.045,true).rotation.y=Math.PI/2;
          bar(car,gold,[k*.348,-.36,j*.429],[k*.348,0,0],.053);
        }
        for(const k of sides)bar(car,teal,[k*.611,.041,0],[k*.611,1.209,0],.027);
        oval(car,c,0,1.209,0,.759,.112,.625);
      }else{
        const body=id==='jeep'?green:id==='mine'?wood:id==='monorail'?cream:c;
        box(car,body,0,-.292,0,1.21,.101,1.436);
        box(car,body,0,-.061,.602,1.194,.359,.25);
        box(car,body,0,-.116,-.50,1.204,.32,.431);
        for(const k of sides){
          box(car,body,k*.561,-.139,0,.09,.274,1.157);
          oval(car,cream,k*.399,.019,.739,.098,.072,.036);
          if(id!=='monorail')for(const j of sides){
            tube(car,ink,k*.562,-.237,j*.485,.211,.175).rotation.z=Math.PI/2;
            tube(car,yellow,k*.661,-.237,j*.485,.111,.039).rotation.z=Math.PI/2;
          }
          if(id==='coaster')box(car,blue,k*.546,.01,0,.134,.316,1.313);
          if(id==='monorail'||id==='jeep'){
            for(const j of sides)bar(car,blue,[k*.592,-.109,j*.54],[k*.592,1.15,j*.54],.039);
            box(car,blue,k*.599,.017,0,.071,.248,1.448);
          }
        }
        if(id==='monorail'||id==='jeep')box(car,body,0,1.158,0,1.299,.144,1.563);
        if(id==='mine'&&!i){
          tube(car,red,0,.054,.585,.264,.671).rotation.x=Math.PI/2;
          tube(car,ink,0,.405,.64,.114,.411,.178);
          oval(car,cream,0,.657,.64,.13);
        }
        if(id==='kart')box(car,ink,0,.209,-.665,1.393,.067,.171);
      }
      const lift={splash:.086,swan:.386,panda:.173,caterpillar:.391,pumpkin:.143};
      bench(car,lift[id]||0,-.069,id==='caterpillar'?teal:c);
      const clearance=id==='pedal'?.787:id==='swan'?.513:water?.421:.544;
      steps.push((t,s,b)=>{
        const speed={kart:1.26,coaster:1.088,swan:.393,panda:.374,monorail:.611}[id]||.839;
        const a=t*speed-(train?i*.613:i*tau/count)+(!drive?s*.243:0);
        const drift=drive?(i===0?.366*s:.206*sin(t+i)):0;
        const slope=(height(a+.02)-height(a-.02))/(.04*r);
        car.position.set((r+drift)*sin(a),height(a)+clearance+(water?.027*sin(t*3.276+i):0),(r+drift)*cos(a));
        car.rotation.set(-Math.atan(slope),a+Math.PI/2+(drive?s*.149:0),water?.05*sin(2.124*t+i):-.051*b,'YXZ');
      });
    }
  }
  for(const [p,items] of parts)bake(p,items);
  parts.clear();cache.clear();
  function update(time,steer=0,power=0){
    for(const step of steps)step(time,steer,power);
  }
  update(0);
  return {root,seats,update};
}
window.ParkRides={list,build};
})();
