// Build one vertex-coloured mesh per occupied position. Furniture stays on its
// own floor when the villa cuts away the storeys above the camera.
(function(root){
 'use strict';
 const cream='#fff7dc',ink='#4c3242',oak='#985833',gold='#ffba43';
 function model(T,p){
   const positions=[],normals=[],colours=[];
   const {form:f,kind:k,color:c,accent:a}=p;
   function part(shape,color,x,y,z,rx=0,ry=0,rz=0){
     const geo=shape.index?shape.toNonIndexed():shape;
     if(geo!==shape)shape.dispose();
     geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
     const {r,g,b}=new T.Color(color);
     positions.push(...geo.attributes.position.array);
     normals.push(...geo.attributes.normal.array);
     for(let i=0;i<geo.attributes.position.count;i++)colours.push(r,g,b);
     geo.dispose();
   }
   const box=(col,x,y,z,w,h,d,rz=0)=>part(new T.BoxGeometry(w,h,d),col,x,y,z,0,0,rz);
   const oval=(col,x,y,z,w,h=w,d=w,rz=0)=>part(new T.SphereGeometry(1,14,10).scale(w,h,d),col,x,y,z,0,0,rz);
   const cyl=(col,x,y,z,r,h,base=r,rx=0,n=24)=>part(new T.CylinderGeometry(r,base,h,n),col,x,y,z,rx);
   const pair=fn=>{fn(-1);fn(1)};
   const circle=(count,r,fn)=>{for(let i=0;i<count;i++){const a=i*2*Math.PI/count;fn(r*Math.cos(a),r*Math.sin(a),a)}};
   if(k==='seat'||k==='table'){
     const top=k==='seat'?.44:.54;
     pair(q=>pair(j=>cyl(k==='seat'?oak:a,q*.31,top/2,j*.28,.052,top,.039)));
     if(f==='round'){
       cyl(a,0,top,0,.46,.11);cyl(c,0,top+.06,0,.5,.06);
     }else{
       box(k==='seat'?a:c,0,top,0,.95,.12,.78);
       if(k==='table')box(a,0,top-.075,0,.87,.065,.7);
     }
     if(k==='seat'){
       box(c,0,.79,-.296,.88,.66,.17);
       oval(a,0,.843,-.19,.37,.235,.094);
       oval(c,0,.53,.047,.47,.087,.366);
       pair(q=>{
         oval(c,q*.14,.84,-.104,.029);
         if(f==='arm')oval(c,q*.413,.664,.032,.097,.146,.36);
       });
     }
   }
   if(k==='rug'){
     if(f==='round'){
       cyl(c,0,.002,0,.5,.004,.5,0,40);
       cyl(a,0,.004,0,.449,.003,.449,0,40);
       cyl(c,0,.006,0,.408,.003,.408,0,40);
       circle(12,.34,(x,z)=>cyl(a,x,.008,z,.031,.002));
       circle(6,.112,(x,z)=>oval(a,x,.009,z,.077,.003,.077));
       cyl(gold,0,.011,0,.068,.003);
     }else{
       box(c,0,.002,0,1,.004,.82);
       for(let i=-3;i<=3;i++)box(a,0,.005,i*.113,1,.002,.033);
       pair(q=>{for(let i=-7;i<=7;i++)box(cream,q*.512,.002,i*.054,.025,.004,.03)});
     }
   }
   if(k==='art'){
     box(oak,0,0,0,1,.8,.06);box(cream,0,0,.035,.939,.739,.025);
     box(c,0,0,.05,.86,.661,.01);oval(cream,.185,.105,.059,.119,.119,.012);
     oval(a,-.119,-.121,.066,.275,.121,.012,.23);
     oval('#32877e',.166,-.176,.076,.228,.112,.012,-.167);
     box(a,0,-.258,.089,.86,.145,.016);
     for(let i=0;i<6;i++)oval(cream,(i*37%7-3)*.102,.083+(i%3)*.083,.079,.015,.015,.007);
   }
   if(k==='lamp'){
     cyl(a,0,.079,0,.276,.121,.36);cyl(oak,0,.39,0,.058,.62);
     oval('#fff1b4',0,.62,0,.218);
     if(f==='globe')oval(c,0,.822,0,.429);
     if(f==='cap'){
       oval(c,0,.74,0,.5,.34,.5);
       circle(8,.433,(x,z)=>oval(a,x,.89,z,.072));
     }
     if(f==='shade')cyl(c,0,.827,0,.266,.49,.5);
     if(f==='crystal'){
       cyl(c,0,.709,0,.496,.366,.216,0,7);
       cyl(c,0,1.057,0,.046,.33,.496,0,7);
     }
   }
   if(k==='doll'){
     const dark=f==='panda'?a:c;
     oval(c,0,.378,0,.354,.368,.298);oval(cream,0,.357,.239,.248,.252,.083);
     oval(c,0,.84,0,.454,.386,.355);cyl(a,0,.56,0,.337,.092);oval(gold,0,.52,.327,.061);
     pair(q=>{
       if(f==='bunny'){
         oval(c,q*.226,1.324,0,.126,.309,.109,-.18*q);
         oval('#ffa0a5',q*.226,1.324,.056,.074,.233,.068,-.18*q);
       }else if(f==='cat')cyl(c,q*.252,1.159,0,.014,.339,.175,0,4);
       else oval(dark,q*.317,1.102,0,.163,.163,.144);
       oval(dark,q*.271,.15,.183,.16,.151,.185);
       oval(dark,q*.326,.394,.077,.142,.189,.14,.442*q);
       if(f==='panda')oval(a,q*.175,.846,.298,.11,.13,.049,-q*.257);
       oval(ink,q*.175,.865,.34,.045,.058,.038);oval(cream,q*.168,.883,.373,.014);
       oval('#ff9598',q*.244,.754,.285,.066,.035,.032);
     });
     oval(cream,0,.738,.331,.136,.093,.046);oval(ink,0,.776,.38,.049,.034,.029);
   }
   if(k==='plant'){
     cyl(a,0,.283,0,.406,.541,.289);cyl(a,0,.506,0,.44,.11);cyl(oak,0,.566,0,.367,.02);
     for(let i=-1;i<2;i++){
       const x=i*.262,y=i?.988:1.341,z=i*.087;
       cyl('#3f9158',x,(y+.55)/2,z,.026,y-.55);
       oval('#60b26d',x+.061,y-.174,z+.019,.086,.163,.046,-.76);
       if(f==='leaf')oval(c,x,y,z,.157,.273,.082,-i*.358);
       else{
         circle(7,.137,(u,v,t)=>oval(c,x+u,y+v,z,.084,.116,.071,t));
         oval(f==='sun'?oak:gold,x,y,z+.041,.12,.12,.106);
       }
     }
   }
   if(k==='little'){
     if(f==='clock'){
       cyl(c,0,.47,0,.435,.266,.435,Math.PI/2);cyl(cream,0,.47,.14,.365,.039,.365,Math.PI/2);
       pair(q=>{oval(a,.302*q,.795,0,.151);oval(a,.26*q,.092,0,.094)});
       box(ink,0,.577,.171,.052,.217,.031);box(ink,.091,.43,.171,.223,.05,.031,-.411);
     }
     if(f==='heart'){
       box(c,0,.494,0,.984,.988,.127);box(a,0,.494,.069,.826,.819,.067);
       pair(q=>oval(c,q*.111,.505,.098,.172,.302,.069,-q*.662));
     }
     if(f==='house'){
       box(c,0,.327,0,.788,.634,.574);pair(q=>box(a,q*.221,.773,0,.631,.082,.671,-q*.603));
       box(a,-.117,.18,.289,.209,.358,.041);oval(cream,.189,.351,.297,.091,.098,.027);
     }
     if(f==='vase'){
       oval(c,0,.391,0,.4,.403,.4);cyl(c,0,.843,0,.153,.465,.189);
       cyl(a,0,1.079,0,.211,.101);cyl(a,0,.382,0,.408,.126);
     }
   }
   const geo=new T.BufferGeometry();
   for(const [name,array] of [['position',positions],['normal',normals],['color',colours]])
     geo.setAttribute(name,new T.Float32BufferAttribute(array,3));
   return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,emissive:k==='lamp'?0x31200c:0}));
 }
 // Legacy saves refer to surfaces by name. Keep their exact transforms until
 // the player moves them. All newly arranged objects use independent pivots.
 function mount({T,spots,originals=new Map(),parents=[],floorY=[0,0,0,0]}){
   const items=new Map(),goods=root.TownGoods;
   let live=null;
   const sizes={seat:1,table:1,rug:2,lamp:.6,plant:.64,doll:.62,art:1.18,little:.51};
   for(const [id,data] of originals){
     const {node}=data;
     const v=node.getWorldPosition(new T.Vector3());
     const floor=v.y>=floorY[3]?3:v.y>=floorY[2]?2:1;
     const origin={floor,x:v.x,z:v.z,y:v.y-floorY[floor],yaw:node.rotation.y};
     items.set(id,{...data,id,name:root.HomeLayout.originals[id],origin,parent:node.parent});
   }
   function product(p){
     const node=model(T,p),scale=sizes[p.kind],seat=p.kind==='seat',table=p.kind==='table';
     node.name=p.id;node.castShadow=p.kind!=='rug';node.receiveShadow=true;
     const item={id:p.id,name:p.name,node,product:p,scale,w:scale,d:p.kind==='art'?.14:seat?.82:table&&p.form==='square'?.78:scale,
       flat:p.kind==='rug',wall:p.kind==='art',small:['plant','lamp','doll','little'].includes(p.kind),
       doll:p.kind==='doll',seat:seat?.61:0,top:table?(p.form==='square'?.60:.63):0};
     items.set(p.id,item);
     return item;
   }
   function remove(item){
     const {node}=item;
     node.removeFromParent();node.geometry.dispose();node.material.dispose();items.delete(item.id);
   }
   function move(item,p,parent,width){
     const {node}=item;
     if(live)parent=live.floors[p.floor];
     else if(p.floor===1&&p.z<-5&&parents[0])parent=parents[0];
     if(node.parent!==parent)parent.add(node);
     node.position.set(p.x,p.y+(p.floor===1?floorY[1]:0),p.z);
     node.rotation.y=p.yaw;
     if(item.product){
       node.scale.setScalar(width);
       item.w=width;item.d=item.wall?.14:item.seat?width*.82:width;
     }
     item.pos=p;
     node.visible=true;
   }
   function update(state){
     const {placed={},layout={},removed=[]}=state.life?.estate||{},active=new Set();
     for(const item of items.values()){
       if(item.product)continue;
       const {id,origin}=item,p=layout[id],start=live?live.origins[id]:origin;
       move(item,p||start||origin,p?parents[p.floor]:item.parent);
       item.node.visible=!removed.includes(id)&&(!!p||!!start&&!placed[id]);
     }
     for(const slot of spots){
       const id=placed[slot.id];
       if(!id)continue;
       const floor=+slot.id.slice(-1),item=items.get(id)||product(goods.get(id));
       move(item,{floor,x:slot.x,y:slot.y-(floor===1?floorY[1]:0),z:slot.z,yaw:slot.angle},slot.parent,slot.width);
       active.add(id);
     }
     for(const [id,p] of Object.entries(layout)){
       if(originals.has(id))continue;
       const item=items.get(id)||product(goods.get(id));
       move(item,p,parents[p.floor],item.scale);
       active.add(id);
     }
     for(const item of items.values())if(item.product&&!active.has(item.id))remove(item);
   }
   return {items,update,usePlan(next){live=next;},dispose(){
     for(const item of items.values())if(item.product)remove(item);
     items.clear();
   }};
 }
 root.XiaomanDecor={model,mount};
})(globalThis);
