// The open book shares its coordinate system and four-second cycle with ReadBook.
window.schoolBook=function(T,group){
 'use strict';
 const root=new T.Group();root.name='春芽小学 · 语文';group.add(root);
 const hinge=new T.Group();root.add(hinge);hinge.rotation.x=.365;
 const coral='#ff9e87',red='#ce5749',paper='#fff9e4',ink='#613e31';
 const width=.192,height=.274;
 function paint(side,inside){
  const canvas=document.createElement('canvas');canvas.width=560;canvas.height=800;
  const c=canvas.getContext('2d');
  c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  function ellipse(x,y,w,h,color,angle=0){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
  }
  function box(x,y,w,h,r,color){
   c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function path(data,color){
   c.fillStyle=color;c.fill(new Path2D(data));
  }
  function text(str,x,y,size,color){
   c.font='800 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';c.fillStyle=color;
   c.fillText(str,x,y);
  }
  function daisy(x,y,r){
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    ellipse(x+r*.6*Math.cos(a),y+r*.6*Math.sin(a),r*.5,r*.28,'#fff9da',a);
   }
   ellipse(x,y,r*.38,r*.38,'#f5aa3d');
  }
  function rabbit(){
   ellipse(250,562,79,99,'#fffbee');
   for(const d of [-1,1]){
    ellipse(250+41*d,371,28,88,'#fffbee',.21*d);
    ellipse(250+43*d,365,12,63,'#ffaca1',.21*d);
   }
   ellipse(250,463,118,90,'#fffbee');
   for(const d of [-1,1]){
    ellipse(250+d*39,461,10,14,ink);
    ellipse(250+d*73,479,17,11,'#ffaba5');
   }
   path('M232 478 Q250 489 268 478 Q250 516 232 478',ink);
   path('M165 546 Q250 585 335 546 L311 583 Q250 611 185 583Z','#e46448');
   ellipse(249,591,19,19,'#ffc358');
  }
  if(inside){
   box(0,0,560,800,0,paper);
   box(58,80,444,3,1,'#e7cd98');
   text('春 芽  ·  阅 读',280,50,28,'#8d6757');
   text(side>0?'花 开 了':'小 兔 上 学',280,168,56,ink);
   const lines=side>0?['小雨来，花儿笑。','小小春芽探出头，','白云也来瞧一瞧。']:['书包里，装着春天。','小兔走过小木桥，','带朵小花去学校。'];
   lines.forEach((s,i)=>text(s,280,275+i*82,40,'#614d3b'));
   if(side<0){
    c.save();c.translate(94,361);c.scale(.74,.54);rabbit();c.restore();
   }else{
    box(257,570,12,121,5,'#398960');ellipse(309,626,57,20,'#8bc78f',-.4);
    ellipse(226,655,46,18,'#8bc78f',.5);
    ellipse(265,559,76,76,'#f5c583');daisy(265,559,64);
   }
   text(side>0?'8':'9',280,754,31,'#95674e');
  }else{
   box(0,0,560,800,0,coral);
   const spineX=side<0?518:0;
   box(spineX,0,42,800,0,red);
   box(spineX,85,42,17,0,'#ffdf83');box(spineX,696,42,17,0,'#ffdf83');
   c.save();c.translate(side<0?0:42,0);
   path('M0 581 Q86 468 270 566 T520 511 V800 H0Z','#fff6c5');
   ellipse(412,397,63,63,'#ffde61');
   if(side<0){
    box(40,49,437,208,37,paper);text('语文',255,160,168,ink);
    rabbit();
   }else{
    box(79,97,355,93,23,paper);text('春芽小学',257,145,62,ink);
    daisy(163,350,70);daisy(286,445,48);
   }
   path('M0 690 Q158 650 265 609 T520 583 V800 H0Z','#67b18a');
   daisy(341,630,25);daisy(405,661,18);daisy(121,698,22);
   c.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map});
 }
 function add(parent,geometry,material,x,y,z){
  const mesh=new T.Mesh(geometry,material);parent.add(mesh);mesh.position.set(x,y,z);return mesh;
 }
 function sheet(parent,w,h,side,z,mat,back=false){
  const x=w/2,y=h/2,r=.009;
  const s=new T.Shape();
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
  s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  const geo=new T.ShapeGeometry(s,5),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)geo.attributes.uv.setXY(i,.5+pos.getX(i)/w,.5+pos.getY(i)/h);
  const m=add(parent,geo,mat,side*w/2,0,z);
  if(back)m.rotation.y=Math.PI;
 }
 const cover=new T.MeshStandardMaterial({color:coral});
 const pages=new T.MeshStandardMaterial({color:paper});
 const spine=new T.MeshStandardMaterial({color:red});
 for(const side of [-1,1]){
  const half=new T.Group();hinge.add(half);half.rotation.y=.32*side;
  add(half,new T.BoxGeometry(width-.004,height-.005,.0025),cover,side*(width-.004)/2,0,-.0015);
  sheet(half,width,height,side,0,paint(side,false));
  add(half,new T.BoxGeometry(width-.009,height-.009,.012),pages,side*(width-.009)/2,0,-.0088);
  sheet(half,width-.009,height-.009,side,-.015,paint(side,true),true);
 }
 add(hinge,new T.CylinderGeometry(.007,.007,height,16),spine,0,0,-.005);
 add(hinge,new T.BoxGeometry(.012,.047,.002),spine,.022,-height*.5,-.021).rotation.z=.14;
 function update(phase){root.position.set(0,1.106+.009*Math.sin(4*Math.PI*phase),.382)}
 update(0);
 return {root,update};
};
