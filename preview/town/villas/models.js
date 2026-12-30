/* Three hand-built dollhouses. Metres, +z faces the garden. */
window.makePlanBuilder=function(kit){
  const {T,C,pi,tau,V,geom,part,group,piece,box,cyl,oval,twig,flower,leaf,rosette,bake}=kit;
  let seed=51;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const choose=a=>a[Math.floor(random()*a.length)];
  const white='#fff3da', butter='#ffdb84', brass='#d99742', brassDark='#a05b32',
    wood='#bf804b',oak='#93583a',dark='#583c39',sage='#639878',mint='#a3ceb0',
    terracotta='#cc6246',blush='#ed9489',blue='#779ccd',navy='#344574',lilac='#c0b4e5',
    glass='#a3d5dd',ink='#313851',tea='#dfa671',red='#dd4c48',lemon='#ffbd3b';
  const books=[terracotta,blue,butter,mint,white,sage,blush];
  const B=box,Y=cyl,O=oval,L=twig;
  const both=[-1,1], sin=Math.sin,cos=Math.cos;
  function ring(p,x,y,z,r,t,c,upright=false,arc=tau){
    const mesh=part(p,geom(['ring',t/r,arc].join('/'),()=>new T.TorusGeometry(1,t/r,8,48,arc)),c,x,y,z,r,r,r);
    if(!upright)mesh.rotation.x=pi/2;
    return mesh;
  }
  function star(p,x,y,z,r,c,vertical=false){
    const g=geom('star',()=>{
      const s=new T.Shape();
      for(let i=0;i<10;i++){
        const a=tau*i/10,d=i%2?.46:1;
        s[i?'lineTo':'moveTo'](sin(a)*d,cos(a)*d);
      }
      return new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false});
    });
    const mesh=part(p,g,c,x,y,z,r,r,r);
    if(!vertical)mesh.rotation.x=-pi/2;
  }
  function pot(p,x,y,z,s=1,flowers=false,color='#dd7954'){
    const g=group(p,x,y,z);g.scale.setScalar(s);
    Y(g,0,.23,0,.29,.19,.46,color,16);Y(g,0,.43,0,.315,.31,.09,color,16);
    Y(g,0,.48,0,.27,.27,.03,C.soil);rosette(g,0,.46,0,.66,sage,9);
    for(let i=0;i<6;i++){
      const a=i*tau/6,h=.92+.34*sin(i*4),x=.27*sin(a),z=.27*cos(a);
      if(flowers){
        L(g,[0,.46,0],[x,h,z],.015,.012,sage);
        flower(g,x,h,z,.18,[white,blush,lemon,terracotta][i%4]);
      }else leaf(g,0,.46,0,h,.45,a,.15+i*.12,i%2?C.leaf:C.deepLeaf);
    }
  }
  function bowl(g,x,h,z){
    Y(g,x,h+.085,z,.25,.13,.17,glass,20);
    for(let j=0;j<5;j++)O(g,x+.13*sin(j*1.257),h+.2,z+.13*cos(j*1.257),.1,.11,.1,[lemon,red,C.leaf][j%3],true);
    O(g,x,h+.32,z,.12,.11,.12,red);
  }
  function dial(p,x,y,z,r,angle=0,animated=false){
    const live=!animated&&!!window.townClimate;
    const g=animated||live?piece(p,x,y,z):group(p,x,y,z);g.rotation.y=angle;
    function disc(z,r,c){Y(g,0,0,z,r,r,.09,c,48).rotation.x=pi/2;}
    disc(0,r*1.12,dark);disc(.06,r*1.065,brass);disc(.12,r,white);
    ring(g,0,0,.17,r*.96,r*.02,brassDark,true);
    for(let i=0;i<60;i++){
      const a=tau*i/60,major=i%5===0;
      if(!major&&r<1)continue;
      B(g,sin(a)*r*.83,cos(a)*r*.83,.175,r*(major?.045:.018),r*(major?.147:.05),.023,major?dark:brass).rotation.z=-a;
    }
    if(animated){
      const sheet=document.createElement('canvas');sheet.width=sheet.height=512;
      const ctx=sheet.getContext('2d');
      ctx.font='bold 43px sans-serif';ctx.fillStyle=dark;ctx.textAlign='center';ctx.textBaseline='middle';
      for(let k=1;k<=12;k++)ctx.fillText(String(k),256+167*sin(k*pi/6),257-167*cos(k*pi/6));
      const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;
      const face=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:texture,alphaTest:.45}));
      face.position.z=.183;g.add(face);
    }
    function hand(length,thickness,c,z,rotation){
      const m=animated||live?piece(g,0,0,z):group(g,0,0,z);m.rotation.z=rotation;
      B(m,0,length*r*.41,0,thickness*r,length*r,.042,c,.02);
      return m;
    }
    const hr=hand(.62,.08,ink,.215,pi/3),min=hand(.84,.048,terracotta,.26,-pi/3);
    if(live){hr.userData.townHand=720;min.userData.townHand=60;}
    O(g,0,0,.31,r*.09,r*.09,.06,brass);
    return {hr,min};
  }
  function cog(p,x,y,z,r,n,c,spin=false){
    const g=spin?piece(p,x,y,z):group(p,x,y,z);
    ring(g,0,0,0,r*.86,r*.12,c,true);
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      B(g,r*sin(a),r*cos(a),0,2.65*r/n,r*.23,r*.19,c,.016).rotation.z=-a;
    }
    for(let i=0;i<3;i++)B(g,0,0,0,.14*r,1.65*r,.14*r,c,.02).rotation.z=i*pi/3;
    O(g,0,0,.01,r*.235,r*.235,r*.16,brassDark);O(g,0,0,r*.14,r*.12,r*.12,r*.06,white);
    return g;
  }
  function scope(p,x,z,s=1,active=false){
    const stand=group(p,x,0,z); stand.scale.setScalar(s);
    for(let i=0;i<3;i++){
      const a=i*tau/3;
      L(stand,[sin(a)*.75,.06,cos(a)*.75],[0,1.3,0],.061,.085,wood);
      Y(stand,.75*sin(a),.065,.75*cos(a),.09,.11,.13,ink);
    }
    Y(stand,0,1.27,0,.21,.18,.3,brass);
    const yaw=active?piece(p,x,1.43*s,z):group(p,x,1.43*s,z);yaw.scale.setScalar(s);
    const tube=active?piece(yaw,0,0,0):group(yaw);tube.rotation.x=-1;
    for(const [y,h,r,c] of [[0,1.65,.235,navy],[.86,.24,.28,brass],[.988,.02,.235,glass],[-.82,.14,.25,brass],[-1,.23,.11,dark],[.2,.1,.248,butter],[-.2,.1,.248,butter]])Y(tube,0,y,0,r,r,h,c,24);
    yaw.rotation.y=.99;
    return {tube,yaw};
  }
  function build(style,level,live=false){
    // In the town keep the original interactive furniture (cooking, posing,
    // dressing and storage) on its own pivots instead of baking replicas.
    const anchors={},fixtures=[];
    // A separate batch keeps the real surface selectable after baking.
    // Proxies are only needed for assemblies made from several root pieces.
    function fixture(g,kind,x,z,w,d,h,a=0){
      if(live){
        if(g)g.userData.batchRoot=true;
        fixtures.push({node:g,kind,x,z,w,d,h,a});
      }
      return g;
    }
    function use(id,x,z,yaw=0){
      if(!live||anchors[id])return false;
      anchors[id]={x,z,yaw};return true;
    }
    seed=51+level*167;
    const root=new T.Group(),zones=[],blocks=[],rooms=[],frames=[],entries=[];
    const A=style==='mint',D=style==='peach',N=level===4;
    const trim=A?'#397c68':D?'#b44c34':'#40588f', pale=A?'#badbc3':D?'#ffcfab':'#cbd6f0';
    const floorColor=A?'#e2ae77':D?'#d69460':'#e5bf92';
    let hydrate=null;
    let spawn=[0,3.3],center=[0,0],size=[12,10],feature=null,act=null;
    const room=(label,x,z,y=.65)=>rooms.push({label,x,z,y});
    const rect=(x,z,w,d)=>({x,z,w,d});
    const stop=(...args)=>blocks.push(rect(...args));
    const circle=(x,z,r)=>({x,z,r});
    const obstacle=(x,z,r)=>blocks.push(circle(x,z,r));
    function item(x,z,w,d,angle=0,kind,h=1){
      const g=group(root,x,0,z);g.rotation.y=angle;
      if(w)stop(x,z,Math.abs(cos(angle))*w+Math.abs(sin(angle))*d,Math.abs(cos(angle))*d+Math.abs(sin(angle))*w);
      return kind?fixture(g,kind,x,z,w,d,h,angle):g;
    }
    const stairs=N?null:window.VillaStairs.design(style,live);
    function planks(x,z,w,d,shade=floorColor){
      zones.push(rect(x,z,w,d));
      const bounds=[x-w/2,z-d/2,x+w/2,z+d/2];
      for(const [l,b,r,f] of (stairs&&level>1?stairs.split(bounds):[bounds]))
        boards((l+r)/2,(b+f)/2,r-l,f-b,shade);
    }
    function boards(x,z,w,d,shade){
      B(root,x,-.26,z,w,.46,d,oak,.07);
      B(root,x,-.27,z,w+.036,.075,d+.036,tea,.016);
      const rows=Math.ceil(d/.49);
      for(let i=0;i<rows;i++){
        let j=0;const pitch=d/rows;
        while(j<w-.001){
          const len=Math.min(w-j,j===0?1+(i%3)*.93:3.15);
          B(root,x-w/2+j+len/2,-.033,z-d/2+pitch*(i+.5),len-.013,.066,pitch-.014,
            [shade,shade,new T.Color(shade).multiplyScalar(.925).getHex(),new T.Color(shade).multiplyScalar(1.05).getHex()][(i+Math.floor(j))%4]);
          j+=len;
        }
      }
    }
    function tiles(x,z,w,d,c=pale){
      const nx=Math.round(w/.62),nz=Math.round(d/.62);
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
        B(root,x-w/2+(i+.5)*w/nx,.013,z-d/2+(j+.5)*d/nz,w/nx-.012,.026,d/nz-.012,(i+j)%2?white:c);
    }
    function roundFloor(x,z,r,shade=tea){
      zones.push(circle(x,z,r));Y(root,x,-.24,z,r,r,.46,oak,64);
      Y(root,x,-.27,z,r+.027,r+.027,.085,brass,64);
      Y(root,x,-.026,z,r-.005,r-.005,.066,shade,64);
      ring(root,x,.014,z,r-.19,.035,trim);
    }
    // Rotate the dollhouse without looking through a solid rear wall.
    // Glass, frames and wall art disappear together, leaving a low sill.
    const sides={};
    function facade(x,z){
      const key=N?null:z< -4.73?'rear':Math.abs(x)>5.68?x>0?'east':'west':null;
      if(!key)return root;
      if(!sides[key]){
        const layer=sides[key]=piece(root);
        layer.userData.side=key;
      }
      return sides[key];
    }
    function wall(x,z,length,side=false,h=2.58,c=white){
      const g=item(x,z,length,.15,side?pi/2:0);
      const layer=facade(x,z);
      if(layer!==root&&h>.76){
        layer.add(g);
        B(root,x,.096,z,side?.164:length,.191,side?length:.164,trim);
      }
      B(g,0,h/2,0,length,h,.155,c,.025);B(g,0,h,0,length+.042,.085,.193,trim,.028);
      if(h>.59){
        const low=Math.min(.73,h-.16);
        B(g,0,low/2,0,length,low,.18,pale);
        for(const y of [.078,low])B(g,0,y,0,length,.091,.207,trim,.017);
        for(let j=.18;j<length;j+=.36)B(g,j-length/2,low/2,0,.021,low,.19,white);
      }
    }
    function fence(x,z,len,side=false,h=.57,c=trim){
      const g=item(x,z,len,.08,side?pi/2:0);
      B(g,0,h,0,len,.071,.091,c,.02);
      for(let i=0,n=Math.ceil(len/.34);i<=n;i++){
        const post=i===0||i===n;
        B(g,len*(i/n-.5),h/2,0,post?.115:.05,h+.03,post?.115:.05,post?c:white);
        if(post)O(g,len*(i/n-.5),h+.074,0,.082,.087,.082,brass,true);
      }
    }
    function windowAt(x,z,w=2.18,h=1.55,side=0,base=.88){
      const g=group(facade(x,z),x,base+h/2,z);g.rotation.y=side;
      B(g,0,0,.105,w,h,.064,glass);
      for(const k of both){
        B(g,k*w*.5,0,.17,.083,h,.09,trim,.014);
        B(g,0,k*h*.5,.175,w+.22,.108,.14,trim,.018);
        B(g,k*w*.277,0,.148,.048,h,.04,white);
        B(g,k*(w*.5+.148),0,.18,.234,h,.16,pale,.042);
      }
      B(g,0,0,.15,.052,h,.055,white);B(g,0,.063,.15,w,.051,.054,white);
      B(g,0,-h/2,.202,w+.28,.075,.31,wood,.025);
      pot(g,w*.28,-h/2+.046,.215,.32,true);
    }
    function picture(x,z,y=1.56,c=trim,angle=0){
      const g=group(facade(x,z),x,y,z);g.rotation.y=angle;
      B(g,0,0,.12,1.11,.96,.07,oak,.034);B(g,0,0,.16,.99,.84,.036,white);
      B(g,0,0,.188,.84,.69,.025,pale);O(g,.18,.135,.215,.135,.135,.015,lemon);
      O(g,-.125,-.162,.21,.301,.15,.028,c);O(g,.16,-.245,.22,.233,.08,.028,sage);
    }
    function plant(x,z,s=1,f=false){obstacle(x,z,.245*s);
      const g=fixture(group(root,x,0,z),'plant',x,z,.44*s,.44*s,.75*s);
      pot(g,0,0,0,s,f);}
    function rug(x,z,w,d,c,edge=white){
      B(root,x,.034,z,w,.046,d,c,.021);
      for(const k of both){
        B(root,x+k*(w/2-.125),.061,z,.049,.009,d-.19,edge);
        B(root,x,.061,z+k*(d/2-.125),w-.19,.009,.05,edge);
        for(let i=.06;i<d;i+=.12)B(root,x+k*(w/2+.038),.023,z-d/2+i,.107,.021,.044,edge);
      }
    }
    function roundRug(x,z,r,c,stars=false){
      Y(root,x,.036,z,r,r,.044,c,56);
      for(const d of [.82,.94])ring(root,x,.059,z,r*d,.016,white);
      if(stars)for(let i=0;i<10;i++)star(root,x+r*.69*sin(.628*i),.065,z+r*.69*cos(.628*i),r*.085,butter);
    }
    function top(g,w,d,h,c=wood){
      for(const i of both)for(const j of both)B(g,i*(w/2-.132),h/2,j*(d/2-.135),.104,h,.104,oak,.018);
      B(g,0,h-.076,0,w,.152,d,c,.057);
    }
    function chair(x,z,angle=0,c=trim){
      const g=item(x,z,.6,.61,angle,'seat',.51);
      top(g,.62,.59,.51,c);
      for(const i of both)B(g,.226*i,.711,-.245,.079,.63,.079,oak,.022);
      B(g,0,.948,-.246,.625,.222,.1,c,.04);
    }
    function dining(x,z,round=false){
      if(use('table',x,z)){
        use('diningA',x-.596,z+1.01,pi);use('diningB',x+.596,z+1.01,pi);
        use('diningC',x,z-1.013);return;
      }
      const g=group(root,x,0,z);
      if(round){
        obstacle(x,z,1);Y(g,0,.45,0,.15,.29,.9,oak);Y(g,0,.868,0,1,1,.145,tea,36);
      }else{stop(x,z,2.64,1.42);top(g,2.64,1.42,.94,tea);B(g,0,.947,0,.64,.015,1.44,pale);}
      bowl(g,0,.947,0);
      for(const i of both)for(const j of both){
        const x1=round?.705*i:.794*i,z1=round?.705*j:1*j;
        chair(x+x1,z+z1,round?Math.atan2(-i,-j):j>0?pi:0);
        Y(g,x1*.75,.965,z1*.5,.209,.18,.042,white,24);
        Y(g,x1*.75,.998,z1*.5,.126,.13,.028,lemon);
      }
    }
    function sofa(x,z,w,a=0,c=trim){
      if(level===1&&use(w<2.2?'chair':'sofa',x,z,a))return;
      const g=item(x,z,w,1.13,a,'seat',.65);
      B(g,0,.29,0,w,.39,1.1,c,.13);B(g,0,.69,-.404,w,1,.31,c,.146);
      for(const i of both){
        B(g,w*.226*i,.533,.116,w*.411,.24,.82,pale,.097);
        B(g,w*.226*i,.903,-.274,w*.412,.55,.29,pale,.126).rotation.x=-.11;
        B(g,(w*.5-.162)*i,.513,0,.314,.698,1.136,c,.14);
        const pillow=B(g,(w*.5-.584)*i,.874,-.018,.524,.525,.226,i===-1?butter:white,.106);
        pillow.rotation.set(-.25,0,.17*i);
      }
    }
    function coffee(x,z){
      obstacle(x,z,.63);fixture(null,'tea',x,z,1.27,1.27,.72);
      Y(root,x,.292,z,.26,.34,.49,oak);
      Y(root,x,.573,z,.692,.692,.128,tea,36);
      pot(root,x+.204,.647,z,.442,true,white);
      B(root,x-.214,.666,z+.044,.32,.051,.404,trim,.018).rotation.y=.23;
    }
    function shelf(x,z,w=2,h=1.96,a=0,c=wood){
      const g=item(x,z,w,.472,a,'read',h);
      B(g,0,h/2,-.199,w,h,.084,oak);
      for(const i of both)B(g,(w/2-.038)*i,h/2,0,.082,h,.459,c);
      for(let j=0,n=Math.round(h/.475);j<=n;j++){
        const y=h/n*j+.04;
        B(g,0,y,0,w+.048,.081,.492,c,.018);
        if(j===n)break;
        let k=-w/2+.118;
        while(k<w/2-.2){
          const bw=.085+.13*random(),bh=(.44+random()*.31)*h/n;
          B(g,k+bw/2,y+.044+bh/2,0,bw-.014,bh,.32,choose(books),.008);
          if(bw>.16)B(g,k+bw/2,y+.121,.166,bw-.02,.024,.017,white);
          k+=bw;
        }
      }
      if(h<1.9)pot(g,w/2-.29,h+.088,0,.54,true);
    }
    function desk(x,z,w=2.2,a=0,type='art'){
      if((level===1||level===2&&D)&&use('study',x,z,a)){use('stool',x+.94*sin(a),z+.94*cos(a),a+pi);return;}
      const g=item(x,z,w,.92,a,type==='art'&&A&&level===3?'seed':type,1.08);top(g,w,.92,.86,tea);
      B(g,0,.871,.037,.85,.018,.58,white).rotation.y=-.093;
      if(type==='space'){
        B(g,0,.894,.037,.812,.019,.55,navy);
        for(let i=0;i<5;i++)star(g,.264*sin(i*1.26),.907,.15*cos(i*1.26),.062,butter);
      }else if(type==='gear'){
        for(const i of both)cog(g,i*.254,.927,0,.172,11,brass).rotation.x=-pi/2;
      }else{
        for(let i=0;i<4;i++)B(g,.12*i-.23,.892,.032,.027,.015,.39,books[i],.006).rotation.y=.42;
      }
      Y(g,-w*.34,1,-.14,.116,.086,.266,trim);
      for(let i=0;i<5;i++)B(g,-w*.34+.023*i-.04,1.185,-.14,.024,.32,.024,books[i]).rotation.z=.14*(2-i);
      Y(g,w*.36,.914,-.24,.166,.17,.083,oak);
      L(g,[w*.36,.96,-.24],[w*.36,1.51,-.24],.028,.028,brass);
      Y(g,w*.36,1.511,-.24,.122,.262,.29,trim,20);
      chair(x+.78*sin(a),z+.78*cos(a),a+pi);
    }
    function kitchen(x,z,w=4,a=0){
      if(use('kitchen',x-.58,z,a)){use('pantry',x+1.33,z,a);return;}
      const g=item(x,z,w,1.071,a);
      B(g,0,.535,0,w,1.016,.978,trim,.032);
      for(let i=0;i<5;i++){
        const k=(i-2)*w/5;
        B(g,k,.547,.49,w/5-.045,.84,.063,pale,.027);
        B(g,k,.81,.534,.25,.052,.042,brass,.016);
      }
      B(g,0,1.071,0,w+.092,.114,1.098,white,.028);
      const sx=-w*.282;
      B(g,sx,1.138,.054,1.04,.033,.658,C.metal,.016);
      B(g,sx,1.161,.054,.939,.023,.551,glass,.01);
      L(g,[sx,1.13,-.316],[sx,1.567,-.316],.042,.042,oak);
      L(g,[sx,1.567,-.316],[sx,1.567,-.057],.04,.04,oak);
      B(g,w*.294,1.151,.018,1.148,.068,.827,ink,.031);
      for(const k of both){
        Y(g,w*.294+.268*k,1.195,0,.237,.237,.031,C.metal,20);
        if(k===1){
          Y(g,w*.294+.268,1.318,0,.22,.21,.263,terracotta,20);
          Y(g,w*.294+.268,1.451,0,.229,.237,.056,white);
          O(g,w*.294+.268,1.52,0,.079,.065,.079,oak);
        }
      }
      bowl(g,0,1.13,0);
    }
    function fridge(x,z,a=0){
      if(use('fridge',x,z,a))return;
      const g=item(x,z,1.08,1.09,a);
      B(g,0,1.124,0,1.068,2.223,1.056,trim,.132);
      for(const [y,h] of [[.47,.8],[1.53,1.24]]){
        B(g,0,y,.48,1.052,h,.182,pale,.084);
        B(g,-.349,y,.586,.065,h*.48,.11,brass,.029);
      }
      B(g,.115,1.618,.578,.388,.426,.018,white).rotation.z=.163;
      O(g,.078,1.79,.612,.057,.057,.038,red);
    }
    function bed(x,z,w=2,a=0,c=blush){
      if(use('bedroom',x,z,a))return;
      const g=item(x,z,w+.16,3.06,a);
      B(g,0,.24,0,w+.15,.437,3,oak,.115);
      B(g,0,.768,-1.411,w+.166,1.43,.194,trim,.087);
      B(g,0,.587,0,w,.452,2.826,white,.153);
      B(g,0,.784,.434,w+.035,.276,2.049,c,.119);
      B(g,0,.915,-.439,w+.037,.13,.38,white,.064);
      for(let j=0;j<3;j++)for(let i=-1;i<2;i++){
        const dx=i*w*.31, dz=.076+j*.469;
        if(!D&&!A)star(g,dx,.926,dz,.135,butter);
        else if(A)flower(g,dx,.935,dz,.105,white);
        else B(g,dx,.928,dz,.212,.012,.212,butter).rotation.y=.785;
      }
      for(const k of both)B(g,k*w*.235,.918,-1,w*.444,.27,.56,white,.113).rotation.y=.09*k;
      const bunny=group(g,-.37,1,-.664);
      O(bunny,0,.06,0,.17,.197,.16,tea);O(bunny,0,.318,0,.198,.18,.173,white);
      for(const k of both){
        O(bunny,.088*k,.521,0,.055,.17,.057,white).rotation.z=-.22*k;
        O(bunny,.07*k,.346,.163,.019,.024,.016,ink);
      }
    }
    function wash(x,z,a=0){
      if(use('bath',x,z,a))return;
      const g=item(x,z,2.178,1.158,a);
      B(g,0,.39,0,2.184,.74,1.16,white,.31);
      B(g,0,.745,0,1.94,.078,.92,glass,.037);
      O(g,-.52,.88,.073,.147,.12,.134,lemon);O(g,-.415,1,.073,.096,.102,.091,lemon);
      O(g,-.328,1,.073,.065,.03,.06,terracotta);
      for(let i=0;i<8;i++)O(g,.5+.288*sin(i*3),.804+.08*random(),.237*cos(i*2),.117,.093,.115,white,true);
      B(g,.839,.875,-.329,.075,.4,.075,brass);B(g,.74,1.061,-.329,.27,.078,.079,brass);
    }
    function sink(x,z,a=0){
      if(use('washstand',x,z,a))return;
      const g=item(x,z,.987,.839,a);
      B(g,0,.508,0,.972,1,.804,trim,.059);
      B(g,0,.455,.411,.861,.721,.046,pale,.018);
      B(g,0,.967,0,1.035,.114,.903,white,.052);
      Y(g,0,1.051,0,.351,.311,.118,white,24);
      Y(g,0,1.109,0,.286,.286,.03,glass,24);
      B(g,0,1.151,-.324,.075,.327,.073,brass);
      ring(g,0,1.875,-.344,.453,.061,brass,true);
      Y(g,0,1.875,-.349,.455,.455,.077,glass,32).rotation.x=pi/2;
    }
    function toilet(x,z,a=0){
      const g=item(x,z,.73,.972,a,'toilet',.84);
      B(g,0,.562,-.362,.723,1.102,.265,white,.083);
      Y(g,0,1.122,-.371,.059,.059,.028,brass);
      O(g,0,.325,.093,.349,.314,.432,white);
      O(g,0,.592,.093,.36,.069,.453,pale);
    }
    function gardenBed(x,z,w,d,flowers=false,water=false,plot=0){
      // The two beds behind glass belong to the walk-in conservatory.
      const kind=plot?'herbs':A&&level===3?'portal':'plant';
      const g=item(x,z,w,d,0,kind,.71);
      if(plot)g.userData.plot=plot;
      B(g,0,.18,0,w,.36,d,wood,.04);B(g,0,.369,0,w-.097,.039,d-.097,C.soil);
      for(const i of both)B(g,0,.335,d/2*i,w+.063,.094,.088,oak);
      const count=Math.round(w/.49),rows=Math.round(d/.52);
      const heads=water?piece(root,x,.4,z):null;
      for(let i=0;i<count;i++)for(let j=0;j<rows;j++){
        const X=(i+.5)*w/count-w/2,Z=(j+.5)*d/rows-d/2;
        rosette(g,X,.396,Z,.385,i%2?C.leaf:sage);
        if(flowers){
          const p=heads||g, y=heads?0:.39,h=.39+random()*.32;
          L(p,[X,y,Z],[X,y+h,Z],.019,.019,sage);
          flower(p,X,y+h,Z,.234,[blush,white,lemon,red][(i+2*j)%4]);
        }
      }
      return heads;
    }
    function can(x,z,s=1,mobile=false){
      const g=mobile?piece(root,x,0,z):fixture(group(root,x,0,z),'jug',x,z,.55,.52,.62);g.scale.setScalar(s);
      Y(g,0,.339,0,.297,.344,.58,trim,20);
      ring(g,0,.623,0,.279,.039,brass);
      ring(g,-.268,.419,0,.26,.047,trim,true);
      L(g,[.2,.18,0],[.72,.727,0],.102,.054,trim);
      L(g,[.717,.723,0],[.804,.795,0],.076,.159,brass);
      obstacle(x,z,.345*s);return g;
    }
    // Curved rail or wall, with an open sector facing the landing.
    function curve(x,z,r,from,to,h,c=trim,railing=true){
      const n=Math.ceil((to-from)*r/.492);
      for(let i=0;i<n;i++){
        const a=from+(i+.5)*(to-from)/n,dx=x+sin(a)*r,dz=z+cos(a)*r,w=2*r*Math.tan((to-from)/n/2)+.012;
        const g=group(root,dx,0,dz);g.rotation.y=a;
        if(railing){
          B(g,0,h*.5,0,.064,h,.067,c);
          B(g,0,.098,0,w,.189,.147,c);
        }else B(g,0,h/2,0,w,h,.16,c);
        B(g,0,h,0,w,.081,.16,brass,.016);
        obstacle(dx,dz,.155);
      }
    }
    function arch(x,z,w,h,c=trim,angle=0){
      const g=group(root,x,0,z);g.rotation.y=angle;
      for(const i of both){
        B(g,w/2*i,h/2,0,.151,h,.178,c,.036);
        B(g,w/2*i,.22,0,.224,.44,.236,wood,.032);
        obstacle(x+cos(angle)*w/2*i,z-sin(angle)*w/2*i,.113);
      }
      ring(g,0,h,0,w/2,.092,c,true,pi);
      O(g,0,h+w/2,0,.14,.149,.119,brass);
    }
    function portal(x,z,y,approach,go){
      entries.push({x,z,y,approach,go});
    }
    function greenhouse(x,z,w,d){
      const g=group(root,x,0,z);
      for(const i of both){
        for(const k of both)B(g,w/2*i,1.04,d/2*k,.12,2.08,.135,trim,.02);
        for(const h of [.14,2.04]) B(g,0,h,i*d/2,w,.122,.118,trim);
        for(const h of [.17,1.043,2.04])B(g,w/2*i,h,0,.106,.12,d,trim);
        stop(x+w/2*i,z,.103,d);
      }
      stop(x,z-d/2,w,.09);
      for(let j=0;j<=3;j++){
        const Z=d*(j/3-.5);
        for(const i of both){
          L(g,[w/2*i,2.04,Z],[0,3.162,Z],.063,.063,trim);
          B(g,w/2*i,1,Z,.074,2,.071,trim);
        }
      }
      B(g,0,3.165,0,.113,.124,d+.253,trim);
      for(const i of both){
        stop(x+i*(w/4+.4),z+d/2,w/2-.8,.11);
        B(g,i*.805,1,d/2,.106,2.07,.113,trim);
      }
      B(g,0,1,-d/2,w,2,.059,glass);
      for(let i=-3;i<=3;i++)B(g,i*w/8,1,-d/2+.06,.042,2,.062,white);
      arch(x,z+d/2,1.608,1.569);
      // A glass roof that stays transparent when orbiting.
      const panes=new T.MeshStandardMaterial({color:0xb1e8e3,opacity:.19,transparent:true,side:T.DoubleSide,depthWrite:false});
      for(const k of both){
        const mesh=new T.Mesh(new T.PlaneGeometry(Math.hypot(w/2,1.12),d),panes);
        mesh.position.set(x+k*w/4,2.599,z);mesh.rotation.set(-pi/2,0,-k*Math.atan2(1.12,w/2),'ZXY');root.add(mesh);
      }
    }
    function mintHouse(){
      // Twin projecting bays frame a long recessed garden gallery.
      planks(0,-.68,12,8.64);
      for(const k of both)planks(k*3.95,4.32,4.1,1.36);
      planks(0,4.095,3.8,.91,'#cc965f');
      for(const i of both){
        wall(i*5.94,-2.63,4.74,true,2.12);wall(i*5.94,2.337,5.19,true,.45);
        wall(i*3.95,4.935,4.12,false,.36);wall(i*1.947,4.287,1.306,true,.36);
        if(level<3){
          windowAt(i*5.94,-2.42,2.56,1.17,-i*pi/2,.777);
          if(!live||level!==2||i===1)gardenBed(i*4,4.56,3.46,.56,true);
        }
      }
      wall(0,-4.94,12);
      if(level<3){
        windowAt(-3.37,-4.94,2.67);windowAt(.812,-4.94,2.169);
        picture(3.461,-4.94);
      }else windowAt(.423,-4.94,1.856);
      if(level===1){
        tiles(-3.28,-2.68,5.12,4.32);kitchen(-3.821,-4.199,3.732);fridge(-1.16,-4.148);
        const island=item(-3.486,-1.153,2.896,.895,0,'fruit',1.13);top(island,2.896,.895,.994);
        B(island,0,.48,0,2.67,.87,.754,mint,.038);
        for(let i=-1;i<=1;i++)B(island,.872*i,.527,.393,.812,.703,.079,white,.023);
        bowl(island,.609,1,0);pot(island,-.85,1,0,.57,true);
        wall(-.448,-3.69,2.48,true,1.238);
        rug(1.753,-2.395,3.79,3.683,mint);dining(1.733,-2.505,true);
        plant(3.615,-4.21,1.076);plant(-5.372,-1.096,1.3);
        rug(-3.406,2.245,4.412,3.487,'#df9564');
        sofa(-3.393,1.041,3.45);coffee(-3.36,2.783);sofa(-5.17,2.996,1.663,pi/2,mint);
        shelf(5.432,1.889,2.663,1.45,-pi/2);
        roundRug(3.24,2.669,1.4,pale);desk(3.264,3.714,2.579,pi);plant(2.019,.655,1.226,true);
        for(const i of both){fence(1.501*i,4.487,.831);plant(1.586*i,3.986,.82,true);}
        rug(0,3.935,1.83,.968,trim);spawn=[0,3.21];
        room('菜园厨房',-3.44,-2.377);room('圆桌餐厅',1.79,-2.213,1.25);room('花廊客厅',-3.195,2.858,1.07);room('窗边画室',3.364,2.769,1.01);
      }else if(level===2){
        wall(-.787,-3.061,3.739,true,2.21);wall(-4.443,.325,3.04,false,.99);wall(-1.274,.325,1.12,false,.99);
        rug(-3.757,-2.159,3.689,4.051,mint);bed(-4.011,-3.079,2.21);
        shelf(-1.757,-4.488,1.47,1.498);plant(-5.326,-.401,1.054);
        tiles(1.751,-2.639,4.839,4.377);wall(4.057,-2.587,4.7,true,1.18);wall(.204,-.359,2.038,false,.945);
        wall(3.508,-.359,1.154,false,.945);wash(.641,-4.061);sink(3.278,-4.24);toilet(3.296,-2.633,-pi/2);
        rug(1.273,-2.436,1.941,.783,trim);
        desk(-4.752,2.646,2.53,pi/2);if(!live)shelf(-2.602,3.898,1.835,1.034,pi);
        roundRug(-2.203,2.091,1.122,'#ecaf6e');plant(-5.495,3.784,.92,true);
        const w=item(5.103,1.356,1.164,1.152,-.4,'washer',1.18);
        B(w,0,.622,0,1.185,1.244,1.153,white,.068);ring(w,0,.61,.573,.416,.077,trim,true);
        Y(w,0,.628,.582,.358,.358,.075,glass,24).rotation.x=pi/2;
        B(w,0,1.086,.588,.884,.113,.04,mint);
        for(const i of both)B(root,3.448+i*1.46,.795,3.446,.068,1.59,.081,oak);
        L(root,[1.979,1.577,3.446],[4.912,1.577,3.446],.02,.02,oak);
        const linen=live?piece(root):root;
        for(let i=0;i<4;i++)B(linen,2.424+.677*i,1.279,3.446,.553,.687,.07,[white,blush,mint,butter][i],.034);
        if(live)linen.userData.linen=true;
        stop(3.448,3.446,2.92,.13);fixture(null,'clothes',3.448,3.446,2.92,.22,1.61);
        fence(0,4.492,3.739);plant(1.524,4.005,1.053);
        room('小满卧室',-3.9,-2.393,1.37);room('泡泡浴室',1.384,-2.436);room('手作书房',-3.648,2.386);room('晾衣花廊',3.786,2.673,1.318);
      }else{
        greenhouse(-3.19,-2.333,5.005,4.032);
        for(const i of both)gardenBed(-3.19+i*1.54,-2.496,1.262,3.188,true);
        fixture(null,'portal',-3.19,-2.333,4.8,3.58,2.6);
        portal(-3.19,-.277,1.712,[-3.19,.308],4);
        desk(1.715,-4.11,2.75);plant(3.411,-3.838,1.144);
        wall(4.027,-2.976,3.729,true,.83);
        for(let i=0;i<3;i++)gardenBed(3.33,1.002+1.54*i,3.945,.883,i===1,false,i+1);
        const tub=item(-5.015,3.41,1.27,1.27,0,'barrel',1.34);
        Y(tub,0,.685,0,.635,.56,1.37,wood,24);Y(tub,0,1.357,0,.565,.565,.068,glass,24);
        for(const h of [.206,1.161])ring(tub,0,h,0,.628,.049,trim);
        can(-3.606,3.362,1.187);gardenBed(-2.984,4.261,1.38,.677,true,false,4);
        fence(0,4.502,3.783);
        room('育苗桌',1.554,-3.767,1.126);room('蓄雨桶',-4.966,2.946,1.318);room('香草菜圃',3.3,3.325,.89);
      }
    }
    function bakery(x,z){
      const g=item(x,z,2.25,1.393,0,'oven',1.67);
      B(g,0,.477,0,2.239,.954,1.381,terracotta,.126);
      O(g,0,.975,0,1.12,1.245,.689,terracotta);
      B(g,0,1.834,-.318,.678,.986,.53,oak,.049);
      B(g,0,.825,.62,2.27,.135,.572,tea,.048);
      O(g,0,1.074,.577,.727,.641,.108,dark);
      for(let i=0;i<=8;i++){
        const a=i*pi/8;
        B(g,.782*cos(a),1.044+.747*sin(a),.59,.246,.217,.276,white,.047).rotation.z=a;
      }
      for(let i=-1;i<=1;i++)O(g,.233*i,1.125,.712,.137,.32-.104*Math.abs(i),.064,i===0?lemon:red);
    }
    function loaf(p,x,h,z){
      O(p,x,h+.137,z,.294,.17,.174,'#da8531');
      for(let j=-1;j<=1;j++)B(p,x+.117*j,h+.274-Math.abs(j)*.02,z,.041,.022,.156,butter,.009).rotation.y=-.31;
    }
    function piano(x,z,a){
      if(use('piano',x,z,a)){use('pianoBench',x+1.033*sin(a),z+1.033*cos(a),a);return;}
      const g=item(x,z,2.789,1.03,a);
      B(g,0,.891,-.211,2.789,1.776,.683,dark,.061);
      B(g,0,1.826,-.216,2.854,.117,.753,oak,.026);
      B(g,0,.852,.213,2.744,.167,.686,oak,.056);
      for(let i=0;i<23;i++){
        B(g,.107*(i-11),.969,.349,.101,.103,.432,white);
        if(![2,6].includes(i%7))B(g,.107*(i-10.5),1.036,.258,.06,.116,.274,ink);
      }
      for(const k of both){
        B(g,k*.263,1.392,.149,.5,.515,.043,white).rotation.y=.114*k;
        for(let j=-2;j<3;j++) B(g,k*.253,1.399+j*.05,.191,.391,.013,.011,dark);
      }
      const bench=item(x+1.068*sin(a),z+1.068*cos(a),1.233,.614,a);
      top(bench,1.233,.614,.578,terracotta);
    }
    function peachHouse(){
      center=[0,.53];size=[11.6,11.1];
      planks(0,-.787,11.6,8.426);
      const X=-3.448,Z=3.56;
      roundFloor(X,Z,2.28,'#f3c27b');
      curve(X,Z,2.19,-1.605,1.623,.693);
      wall(0,-4.924,11.598);wall(-5.721,-2.268,5.372,true,2.213);
      wall(-5.721,1.852,2.884,true,.756);wall(5.721,-2.496,4.886,true,1.7);wall(5.721,1.717,3.317,true,.524);
      if(level===1)wall(3.383,3.363,4.799,false,.414);
      else{wall(4.026,3.363,3.518,false,.414);wall(-.478,3.363,1.514,false,.414);}
      for(const i of both)wall(X+i*1.642,2.531,1.166,false,.884);
      arch(X,2.531,2.067,1.493,oak);
      windowAt(3.243,-4.924,2.438);windowAt(-5.721,-2.639,2.23,1.194,pi/2);
      if(level===1){
        fixture(null,'clock',.426,-4.713,1.29,.22,1.41);
        picture(-3.152,-4.924);dial(facade(0,-4.9),.426,1.657,-4.753,.646);
        tiles(2.78,-3.195,5.57,3.263);kitchen(2.383,-4.18,3.729);fridge(4.913,-4.149);
        bakery(-4.32,-4.015);
        const bar=item(-2.69,-1.244,3.747,1.112,0,'bread',1.29);
        B(bar,0,.499,0,3.657,.989,.962,trim,.041);
        for(let i=0;i<13;i++)B(bar,-1.68+.28*i,.575,.487,.221,.61,.043,pale,.022);
        B(bar,0,1.055,0,3.749,.143,1.154,wood,.049);
        for(let j=0;j<2;j++)for(let i=-2;i<=2;i++)loaf(bar,i*.641,1.132,.418*j-.225);
        rug(3.798,1.046,3.363,3.567,terracotta);dining(3.753,1.096);
        roundRug(X,4.122,1.457,trim);
        sofa(X-1.399,3.857,1.9,pi/2,terracotta);coffee(X,4.11);chair(X+1.29,4.053,-pi/2);
        plant(-4.357,5.086,.668,true);shelf(-4.921,.984,1.986,1.373,pi/2);
        spawn=[1.105,2.684];rug(1.074,2.87,1.88,.964,pale,trim);
        room('面包工坊',-3.042,-1.365,1.459);room('家庭厨房',3.052,-3.183,.915);room('长桌餐厅',3.843,1.204,1.364);room('圆塔茶座',X,4.296,1.21);
      }else if(level===2){
        tiles(-3.806,-2.596,3.645,4.36);wall(-1.91,-2.733,4.403,true,1.639);
        wall(-4.548,-.458,2.406,false,1.136);wall(-2.177,-.458,.6,false,1.136);
        wash(-4.356,-4.092);sink(-2.686,-4.245);toilet(-4.957,-1.385,pi/2);
        shelf(.19,-4.492,3.617,2.14);roundRug(.038,-2.936,.976,pale);
        wall(2.12,-2.82,4.262,true,2.021);wall(4.606,-.472,2.237,false,.981);
        bed(4.107,-3.176,2,0,terracotta);plant(2.717,-4.179,.765);
        piano(4.938,1.292,-pi/2);rug(3.761,1.298,3.059,3.291,'#c86149');
        desk(-5.015,1.052,2.124,pi/2);
        roundRug(X,4.067,1.56,'#8bbfab');
        for(const k of both){
          fixture(null,'seat',X+k*.853,4.159,1.13,1.17,.55);obstacle(X+k*.853,4.159,.52);
          O(root,X+k*.853,.26,4.159,.646,.303,.639,k===1?butter:blush);
          O(root,X+k*.853,.53,4.159,.111,.045,.111,white);
        }
        plant(X,5.126,.739,true);fence(1.044,3.375,2.468);spawn=[1.056,2.597];
        room('浴室',-3.856,-2.546);room('藏书墙',.04,-3.83,1.556);room('小满卧室',4.14,-2.549,1.229);room('音乐室',4.326,1.387,1.283);room('圆塔书窝',X,4.17,.813);
      }else{
        fence(1.044,3.375,2.468);spawn=[1.056,2.597];
        fixture(null,'gear',-3.074,-4.668,3.21,.22,1.967);
        for(let i=0;i<3;i++)cog(facade(0,-4.9),-4.219+1.145*i,1.458+i%2*.656,-4.735,.636,14,i===1?oak:brass);
        desk(-3.318,-3.68,3.66,0,'gear');shelf(-5.161,.172,2.833,1.465,pi/2);
        shelf(5.244,-2.609,3.127,1.887,-pi/2);
        roundRug(3.693,1.231,1.593,trim);
        desk(3.825,2.722,2.779,pi,'art');
        for(let i=0;i<3;i++){
          const g=item(1.27+i*1.125,-4.115,.85,.827,0,'clock',1.66);
          B(g,0,.475,0,.816,.942,.802,wood,.056);dial(g,0,1.386,0,.434);
        }
        roundRug(X,4.066,1.605,terracotta);
        for(const i of both)cog(root,X+i*.889,1.129,4.081,.653,14,brass);
        dial(root,X,1.635,4.781,.865);
        stop(X,4.331,3.082,1.24);
        fixture(null,'portal',X,4.26,3.03,1.35,2.3);
        portal(X,2.548,1.829,[X,1.886],4);
        room('修钟工作台',-3.232,-3.298,1.109);room('小钟收藏架',2.52,-3.952,1.571);room('绘图角',3.817,1.892,1.149);
      }
    }
    function orrery(x,z,h=0,s=1){
      const g=fixture(group(root,x,h,z),'orbit',x,z,2.39,2.39,1.18);g.scale.setScalar(s);
      Y(g,0,.453,0,.159,.318,.884,brass);
      Y(g,0,.137,0,.695,.753,.256,navy,32);
      O(g,0,.989,0,.419,.419,.419,lemon);
      for(let i=0;i<3;i++){
        const a=i*2.31,r=.68+i*.278;
        ring(g,0,.891,0,r,.021,brass);
        O(g,r*cos(a),.89,r*sin(a),.19,.19,.19,[blush,glass,blue][i]);
      }
    }
    function skyHouse(){
      // Split volumes with a two-storey light well. On the upper levels
      // two bridges span the central void between the east and west wings.
      size=[12.4,10.16];center=[0,.08];
      planks(-4.056,-.61,4.288,8.78);planks(4.056,.647,4.288,9.134);
      planks(0,-3.396,3.824,3.208);planks(0,2.746,3.824,2.068);
      if(level===1)planks(0,-.04,3.824,3.504);
      else{
        for(const i of both){
          fence(i*1.914,-.038,3.5,true,.708,navy);
          fence(0,i>0?1.726:-1.782,3.814,false,.706,navy);
        }
        // Recessed view of the orrery below the gallery.
        const atrium=group(root,0,-2.26,0);
        B(atrium,0,-.079,-.038,3.827,.154,3.509,navy);
        for(const i of both){
          B(atrium,1.902*i,1.055,0,.053,2.195,3.52,pale);
          B(atrium,0,1.055,1.76*i-.036,3.842,2.187,.063,blue);
        }
        O(atrium,0,1.201,0,.47,.47,.47,lemon);ring(atrium,0,1.201,0,1.183,.038,brass);
        O(atrium,.89,1.201,.783,.198,.198,.198,glass);
      }
      const X=4.01,Z=-2.833;
      roundFloor(X,Z,2.147,'#c6cded');curve(X,Z,2.082,pi/2,4.2,level===3?1.816:1.257,trim,false);
      wall(-2.135,-4.929,8.085);wall(-6.114,-2.685,4.535,true,2.138);
      wall(-6.114,1.666,4.16,true,.514);wall(6.103,1.6,7.154,true,.445);
      wall(-3.494,3.704,5.24,false,.419);wall(1.423,3.704,1.024,false,.419);
      wall(1.97,4.495,1.391,true,.565);wall(4.046,5.135,4.252,false,.423);
      windowAt(-3.79,-4.929,2.62);windowAt(.129,-4.929,1.84);
      if(level===1){
        tiles(-3.256,-2.712,5.561,4.189);kitchen(-3.886,-4.106,3.785);fridge(-1.118,-4.209);
        dining(-2.966,-1.74);plant(.994,-4.261,1.057);
        roundRug(0,-.069,1.721,navy,true);orrery(0,0);obstacle(0,0,1.18);
        roundRug(X,Z,1.814,blue,true);desk(4.263,-3.529,2.373);
        shelf(5.653,-1.496,1.762,1.266,-pi/2);
        arch(3.487,-.848,1.954,1.413,navy);
        rug(4.067,2.891,3.519,3.761,blue);
        sofa(5.403,2.85,3.164,-pi/2);sofa(3.17,4.369,2.129,pi);
        coffee(3.533,2.499);plant(5.4,.267,1.112,true);
        const aq=item(-4.734,3.338,1.963,.633,0,'fish',1.56);
        B(aq,0,.472,0,1.953,.89,.648,navy,.048);
        B(aq,0,1.262,0,1.887,.796,.612,glass,.042);
        for(const y of [.891,1.691])B(aq,0,y,0,1.947,.085,.696,brass);
        for(let i=-1;i<2;i++){
          O(aq,i*.48,1.244+.11*i,.319,.155,.085,.038,terracotta);
          O(aq,i*.48-.173,1.244+.11*i,.315,.049,.091,.026,lemon);
        }
        room('西厨餐厅',-2.466,-1.674,1.313);room('行星中厅',0,0,1.475);room('科学角',4.18,-2.322,1.167);room('星光客厅',3.902,2.689,1.098);
      }else if(level===2){
        wall(-1.931,-4.059,1.728,true,1.837);wall(-3.171,-.473,1.267,false,.914);
        bed(-4.649,-3.148,2.067,0,blue);plant(-2.578,-2.509,.83);
        shelf(-2.651,-3.799,1.194,1.198);
        tiles(4.039,3.313,3.988,3.366);wall(4.937,1.619,2.405,false,1.188);
        wash(5.331,3.634,pi/2);sink(2.779,4.607,pi);toilet(2.459,2.878,pi/2);
        roundRug(X,Z,1.816,navy,true);
        const rocket=item(X,Z,1.543,1.543,0,'rocket',2.21);
        Y(rocket,0,.362,0,.843,.915,.27,lilac,32);
        Y(rocket,0,1.257,0,.468,.538,1.637,white,24);Y(rocket,0,2.455,0,.01,.491,.82,terracotta,24);
        for(const i of both)O(rocket,i*.482,.881,0,.162,.596,.176,blue).rotation.z=.237*i;
        ring(rocket,0,1.626,.468,.239,.045,brass,true);
        O(rocket,0,1.635,.47,.204,.206,.058,blue);
        desk(5.334,-.136,2.55,-pi/2,'space');
        desk(.102,-4.276,2.653,0,'art');
        fence(0,3.674,1.871);spawn=[0,2.61];
        room('星星卧室',-4.548,-2.773,1.316);room('手工长桌',0,-3.617,1.271);room('火箭实验室',4.223,-2.342,1.44);room('泡泡浴室',4.071,3.367,.888);room('空中连廊',-1.212,2.255,.202);
      }else{
        desk(-3.645,-3.91,3.131,0,'space');shelf(-5.745,-2.794,2.993,1.637,pi/2);
        for(let i=0;i<5;i++)star(facade(0,-4.9),-1.774+.66*i,1.739+.361*sin(i*2),-4.811,.197,brass,true);
        roundRug(X,Z,1.868,navy,true);if(!live){scope(root,X,Z,1.038);obstacle(X,Z,.84);}
        for(let i=0;i<=4;i++){
          const a=pi/2+i*.662;
          L(root,[X+2.026*sin(a),1.805,Z+2.026*cos(a)],[X+.664*sin(a),3.211,Z+.664*cos(a)],.063,.063,brass);
        }
        ring(root,X,3.211,Z,.664,.066,brass);
        fixture(null,'portal',X,Z,3.25,3.3,2.6);
        arch(3.93,-.748,1.98,1.529);portal(3.932,-.745,1.768,[3.93,-.188],4);
        fence(0,3.679,1.882);spawn=[0,2.575];
        roundRug(4.042,3.235,1.709,trim,true);
        sofa(4,4.386,3.034,pi,lilac);coffee(3.967,2.718);
        plant(5.511,1.379,1.053);plant(2.559,1.147,.987,true);
        room('星图档案室',-3.879,-3.036,1.217);room('观星露台',4.224,3.424,1.17);room('天桥',-1.29,2.255,.202);
      }
    }
    function flowerRoom(){
      size=[8.9,7.4];spawn=[0,2.689];center=[0,-.29];planks(0,0,8.75,7.325);
      tiles(0,0,8.637,7.154);wall(0,-3.576,8.76,false,3.066,pale);
      for(let i=-1;i<=1;i++)windowAt(i*2.775,-3.574,2.192,2.17,0,.748);
      for(const i of both){
        wall(i*4.282,-1.981,3.192,true,2.748);windowAt(i*4.282,-1.981,2.377,1.879,-i*pi/2);
        fence(i*4.268,1.566,3.91,true);fence(i*2.644,3.524,3.245);
        for(const z of [-3.49,-.608]){
          B(root,i*4.219,1.586,z,.124,3.172,.147,trim);
          L(root,[i*4.219,3.131,z],[0,4.373,z],.066,.066,trim);
        }
        B(root,i*4.219,3.163,-2,.124,.121,3.094,trim);
        for(let k=0;k<3;k++){
          const x=i*(1.14+1.018*k),y=2.484-.362*(k%2);
          L(root,[x,4.3-.285*Math.abs(x),-2.656],[x,y,-2.656],.018,.018,oak);
          pot(root,x,y-.337,-2.656,.62,true,wood);
        }
      }
      desk(-2.058,-2.63,2.883);plant(3.226,-2.454,1.388,true);plant(1.866,-2.446,1.044);
      const heads=[gardenBed(-2.538,.116,2.781,1.604,true,true),gardenBed(2.506,.116,2.78,1.604,true,true)];
      gardenBed(-2.506,2.607,2.811,.972,true);gardenBed(2.892,2.607,1.99,.972);
      const jug=can(.975,1.68,.854,true);feature=[0,1.38,.978,1.68];
      const drops=Array.from({length:33},(_,i)=>{
        const g=piece(root,0,0,0);O(g,0,0,0,.049,.091,.049,'#4794e1');return g;
      });
      let start=-10,side=0;
      const bloom=[0,0];
      hydrate=mask=>{start=-10;side=-1;bloom[0]=mask&1?1:0;bloom[1]=mask&2?1:0;};
      // In the town the child chooses a bed. The standalone tour can
      // still demonstrate watering both sides in one sweep.
      act=(t,choice=0)=>{start=t;side=choice;};
      frames.push(t=>{
        const phase=t-start;
        const duration=side?2.22:4.3;
        heads.forEach((g,i)=>{
          if(phase<duration&&(side===0||side===i+1)){
            const delay=(side||i===1) ? .54 : 2.36;
            bloom[i]=Math.max(bloom[i],Math.min(1,phase-delay));
          }
          g.scale.setScalar(.075+.925*bloom[i]);
        });
        const lift=Math.max(0,Math.min(1,phase*3.5,(duration-phase)*3));
        const turn=side?(side===1?1:0):Math.min(1,Math.max(0,(phase-1.8)*1.6));
        const angle=lift*(.495+2.15*turn),tilt=lift*.502;
        jug.rotation.set(0,angle,-tilt,'YXZ');
        jug.position.set(.975*(1-lift)+.65*cos(angle)*lift,.66*lift,1.68-.554*sin(angle)*lift);
        const spout=V(.806,.797,0).multiplyScalar(.854).applyQuaternion(jug.quaternion).add(jug.position);
        drops.forEach((g,i)=>{
          const u=(phase*1.686+i*.328)%1;
          g.visible=phase>.27&&phase<duration-.3&&(turn===0||turn===1);
          const x=(turn===0?1:-1)*(1.66+(i%7)*.311);
          g.position.set(spout.x+(x-spout.x)*u,spout.y+sin(u*pi)*.44+(.65-spout.y)*u,spout.z+u*((i%5)*.259-.364-spout.z));
        });
      });
      room('育苗台',-2.027,-2.363,1.15);
    }
    function roundRoom(){
      size=[9,9];center=[0,-.17];spawn=[0,3.15];
      roundFloor(0,0,4.458,D?'#e6a468':'#97a3d6');
      curve(0,0,4.364,1.63,4.651,3.678,D?'#ae6241':navy,false);
      for(const i of both)curve(0,0,4.364,i>0?.254:-1.641,i>0?1.639:-.254,.742,D?wood:navy);
      for(let i=0;i<=8;i++){
        const a=1.666+.369*i,x=4.226*sin(a),z=4.226*cos(a);
        B(root,x,1.897,z,.139,3.826,.165,D?oak:blue,.038).rotation.y=a;
        O(root,x,3.838,z,.137,.143,.137,brass);
      }
      if(D){
        roundRug(0,.51,2.819,'#c45539');
        const hands=dial(root,0,2.952,-3.048,1.65,0,true);
        const pend=piece(root,0,1.877,-2.693);
        B(pend,0,-.689,0,.068,1.387,.073,brass);
        O(pend,0,-1.324,0,.307,.308,.113,brass);
        stop(0,-3.125,3.767,2.345);
        B(root,0,1.775,-3.656,2.301,3.44,.366,oak,.067);
        const wheels=[];
        for(const i of both){
          for(const [u,v,w] of [[2.601,2.305,-2.14],[2.036,.962,-1.892],[3.339,1.068,-1.696]]){
            const z=-Math.sqrt(4.27*4.27-u*u);
            L(root,[i*u,v,z],[i*u,v,w],.107,.104,brassDark);
            B(root,i*u,v*.5,w-.179,.187,v,.184,oak,.029);
          }
          wheels.push(cog(root,i*2.601,2.305,-2.14,.966,18,brass,true));
          wheels.push(cog(root,i*2.036,.962,-1.892,.61,12,butter,true));
          wheels.push(cog(root,i*3.339,1.068,-1.696,.603,12,brass,true));
          stop(i*2.703,-2.13,2.59,1.276);
          for(const z of [.001,1.193]){L(root,[i*3.477,.663,z],[i*3.477,3.538,z],.025,.025,oak);Y(root,i*3.477,.785+z*.479,z,.206,.207,.944,brass,16);}
          obstacle(i*3.477,.622,.594);
        }
        const drum=item(0,.326,1.289,.926);
        B(drum,0,.503,0,1.282,.951,.817,oak,.066);
        B(drum,0,.956,0,1.359,.18,.935,wood,.046);
        const crank=piece(root,0,.83,.856);
        ring(crank,0,0,0,.526,.068,brass,true);
        for(let i=0;i<3;i++)B(crank,0,0,0,.065,1.006,.058,butter).rotation.z=i*pi/3;
        L(crank,[0,.53,0],[0,.53,.236],.073,.086,red);
        O(crank,0,0,.03,.127,.127,.099,brassDark);
        feature=[-.42,1.59,0,.942];
        let goal=0,hours=0;
        act=()=>goal++;
        frames.push((t,dt)=>{
          hours=Math.min(goal,hours+dt*.768);
          hands.hr.rotation.z=pi/3-pi/36-hours*pi/6;hands.min.rotation.z=-pi/3-hours*tau;
          pend.rotation.z=.456*sin(t*3.65);
          wheels.forEach((g,i)=>g.rotation.z=(i%3===0?1:-1.5)*(t*.384+hours*4));
          crank.rotation.z=-hours*tau;
        });
      }else{
        roundRug(0,0,3.652,navy,true);
        for(let i=0;i<7;i++){
          const a=1.614+.509*i;
          const arch=group(root);arch.rotation.y=a;
          for(let j=0;j<9;j++){
            const p=j*.141,q=p+.141;
            L(arch,[0,3.691+2.205*sin(p),4.284*cos(p)],[0,3.691+2.205*sin(q),4.284*cos(q)],.053,.053,brass);
          }
        }
        ring(root,0,5.824,0,1.279,.067,brass);
        for(let i=0;i<68;i++){
          const a=1.721+2.846*random(),s=.037+.076*random();
          star(root,4.174*sin(a),.649+2.882*random(),4.174*cos(a),s,i%2?butter:white,true);
        }
        const moon=group(root,-2.353,2.846,-2.916);
        O(moon,0,0,0,.642,.641,.154,butter);
        for(const [x,y,r] of [[-.21,.19,.175],[.143,-.127,.098],[.273,.28,.111],[-.171,-.328,.088]])O(moon,x,y,.136,r,r,.039,tea);
        const points=[[-1.63,2.26],[-1.13,2.494],[-.612,2.467],[.02,2.219],[.841,2.43],[.733,1.648],[.024,1.55]];
        for(let i=0;i<points.length;i++){
          const [x,y]=points[i];
          star(root,x,y,-3.74,.137,white,true);
          if(i)L(root,[...points[i-1],-3.758],[x,y,-3.758],.022,.022,glass);
        }
        L(root,[.024,1.55,-3.758],[.02,2.219,-3.758],.021,.021,glass);
        O(root,2.429,2.509,-2.884,.45,.45,.45,'#ff9058');
        ring(root,2.429,2.509,-2.884,.733,.062,butter).rotation.z=.318;
        for(const i of both){plant(3.616*i,.897,1.002);obstacle(i*2.253,-3.149,.865);}
        Y(root,0,.132,0,1.396,1.438,.219,brass,48);
        Y(root,0,.213,0,1.345,1.345,.155,blue,48);
        const {yaw,tube}=scope(root,0,0,1.551,true);yaw.position.y+=.222;obstacle(0,0,1.39);
        const halo=piece(root,0,0,0);ring(halo,0,0,0,1,.028,butter,true);
        const targets=[[-2.353,2.846,-2.916,.791],[0,2.07,-3.74,1.066],[2.429,2.509,-2.884,.831]];
        feature=[1.26,1.516,0,0];
        let which=0,azimuth=.68;
        act=(t,index)=>which=index??(which+1)%3;
        frames.push((t,dt)=>{
          const [x,y,z,r]=targets[which],desired=Math.atan2(-x,-z);
          azimuth+=(desired-azimuth)*Math.min(1,dt*5.26);
          yaw.rotation.y=azimuth;tube.rotation.x=-pi/2+Math.atan2(y-yaw.position.y,Math.hypot(x,z));
          halo.position.set(x,y,z+.277);halo.scale.setScalar(r+.038*sin(3*t));
        });
      }
    }
    if(N){
      if(A)flowerRoom();else roundRoom();
      portal(0,A?3.475:4.096,.081,[0,A?3.044:3.666],3);
    }else if(A)mintHouse();else if(D)peachHouse();else skyHouse();
    if(stairs)window.VillaStairs.build(kit,root,style,level,live,stairs,entries,blocks);
    bake(root);
    return {root,stairs,sides,anchors,fixtures,zones,blocks,rooms,frames,entries,spawn,center,size,feature,act,hydrate};
  }
  return build;
};

  // Test the footprint of the child, allowing seamless transitions between
  // adjoining floor slabs. Build a graph only once per furnished plan.
  window.makePlanNavigation=function(data){
    const n=97,step=.15,total=n*n;
    const pt=i=>[((i%n)-48)*step,(Math.floor(i/n)-48)*step];
    const within=(a,x,z,r)=>a.r?Math.hypot(x-a.x,z-a.z)<a.r+r:
      Math.abs(x-a.x)<=a.w*.5+r+.0001&&Math.abs(z-a.z)<=a.d*.5+r+.0001;
    const floor=(x,z)=>data.zones.some(a=>within(a,x,z,.001));
    const open=(x,z)=>floor(x,z)&&floor(x-.195,z)&&floor(x+.195,z)&&floor(x,z-.195)&&floor(x,z+.195)
      &&!data.blocks.some(a=>within(a,x,z,.218));
    const grid=new Uint8Array(total);
    for(let i=0;i<total;i++)grid[i]=open(...pt(i))?1:0;
    function nearest(x,z,mask=grid){
      let min=Infinity,idx=-1;
      for(let i=0;i<total;i++)if(mask[i]){
        const [u,v]=pt(i),d=(u-x)**2+(v-z)**2;
        if(d<min){idx=i;min=d;}
      }
      return idx;
    }
    // A diagonal step needs both adjacent cells free.
    function search(start){
      const prev=new Int32Array(total),queue=[start];
      prev[start]=-1;
      for(let j=0;j<queue.length;j++){
        const cur=queue[j];
        for(const a of [0,n,-n])for(const b of [0,1,-1]){
          const next=cur+a+b;
          if(grid[next]&&!prev[next]&&grid[cur+a]&&grid[cur+b]){
            prev[next]=cur;queue.push(next);
          }
        }
      }
      return prev;
    }
    const spawn=nearest(...data.spawn),region=search(spawn);
    const locate=(x,z)=>pt(nearest(x,z,region));
    function route(x0,z0,x,z){
      const start=nearest(x0,z0,region),end=nearest(x,z,region),from=search(start);
      const raw=[];
      for(let v=end;v!==start;v=from[v])raw.push(pt(v));
      raw.reverse();
      // Drop intermediate steps only when the straight path clears furniture.
      const waypoints=[];
      let a=x0,b=z0;
      while(raw.length){
        let i=raw.length;
        while(--i>0){
          const [u,v]=raw[i],count=Math.ceil(Math.hypot(u-a,v-b)/.067);
          let clear=true;
          for(let j=1;j<count;j++)if(!open(a+(u-a)*j/count,b+(v-b)*j/count)){clear=false;break;}
          if(clear)break;
        }
        [a,b]=raw[i];waypoints.push([a,b]);raw.splice(0,i+1);
      }
      return waypoints;
    }
    return {locate,route,floor};
  };
