// Positions use the same x/z axes as the town. Height is measured from the
// floor, so moving something between floors never stores a world-space y.
(function(root){
  'use strict';
  const originals={
    bedroom:'小满的床',nightstand:'床头柜',sofa:'奶油沙发',chair:'木椅',table:'餐桌',
    diningA:'餐椅一',diningB:'餐椅二',diningC:'餐椅三',pantry:'厨房菜篮',kitchen:'灶台',fridge:'冰箱',
    bath:'浴缸',washstand:'洗手台',study:'书桌',stool:'书桌凳',shelf:'小书架',toys:'火车桌',toyChest:'玩具箱',
    livingRug:'客厅地毯',bathRug:'浴室地垫',toyRug:'积木地垫',fern:'大盆栽',succulent:'小盆栽',
    piano:'钢琴',pianoBench:'琴凳',books2:'书柜',poufA:'圆凳一',poufB:'圆凳二',musicRug:'琴房地毯',
    double:'双人床',cabinet:'床边矮柜',player:'留声机柜',couch:'青绿沙发',readingRug:'阅读毯',
    books3:'阁楼书柜',windowSeat:'窗边沙发',telescope:'望远镜',starRug:'星星地毯',
    cabinet3:'小矮柜',rocket:'火箭展示柜',skyRug:'露台毯',
    seat1:'卧室单椅',table1:'卧室茶几',rug1:'床边地毯',art1:'太阳挂饰',art2:'挂钟',seat3:'露台单椅',table3:'露台茶几',
    playMat:'手工地毯',craftTable:'画画桌',craftA:'薄荷凳',craftB:'蛋黄凳',
    portrait:'全家福',plantShelf:'绿植书架',bedShelf:'床边搁板'
  };
  const rooms=[
    {name:'一楼客厅',floor:1,box:[-11.76,-3.55,-.83,2.5]},
    {name:'一楼书房区',floor:1,box:[-11.69,-10.6,-.9,-6.73]},
    {name:'二楼',floor:2,box:[-11.68,-10.44,-.9,2.42]},
    {name:'三楼',floor:3,box:[-11.68,-10.44,-.9,-4.68]}
  ];
  function roomOf({floor,z}){
    return floor===1?+(z<-5):floor;
  }
  // Only the actual stair openings interrupt the second-storey floor.
  // Share their edges between the editor, saved positions and walking.
  const stairs=[[],[],[[-8.26,-6.70,-6.99,-4.64],[-4.69,-10.24,-1.18,-8.86]],
    [[-4.69,-10.24,-1.18,-8.86]]];
  const styles={mint:'薄荷花廊',peach:'杏桃钟楼',sky:'星月阁楼'};
  const gallery={x:-6.29,z:-10.23,y:1.94};
  const plans={};
  function layout(style){
    if(!style||style==='start')return {rooms,roomOf,stairs,gallery};
    if(plans[style])return plans[style];
    const sky=style==='sky',clock=style==='peach';
    const bounds=clock?[-11.55,-9.94,-1.04,-.29]:sky?[-11.86,-9.94,-.79,.14]:[-11.72,-9.94,-.86,1.12];
    const zones=['一楼 · 前厅','一楼 · 后厅','二楼','三楼'].map((name,i)=>({name,floor:i<2?1:i,
      box:[bounds[0],i===0?-4.25:bounds[1],bounds[2],i===1?-4.25:bounds[3]]}));
    const limits=clock?[[-7.15,-6.52,-4.51,-3.003]]:sky?[[-11.83,-5.32,-10.2,-1.55],[-10.21,-3.34,-8.26,-1.58]]:[[-2.45,-9.77,-1.07,-5.21]];
    const gaps=sky?[[-8.12,-6.24,-4.47,-2.22]]:[];
    return plans[style]={rooms:zones,roomOf:p=>p.floor===1?+(p.z< -4.25):p.floor,
      stairs:[[],limits,[...limits,...gaps],[...limits,...gaps]],gallery:{x:-6.29,z:-9.647,y:1.982}};
  }
  function within(p,style){
    if(!p||![1,2,3].includes(p.floor)||![p.x,p.y,p.z,p.yaw].every(Number.isFinite)||
      p.y<0||p.y>2.8||Math.abs(p.yaw)>Math.PI*2+.001||Object.keys(p).length!==5)return false;
    const {floor,x,z}=p;
    const {rooms,roomOf,stairs}=layout(style);
    const [l,b,r,f]=rooms[roomOf(p)].box;
    if(x<l||x>r||z<b||z>f)return false;
    return !stairs[floor].some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d);
  }
  // World coordinates. Facade, steps, cutaway, editor and both walking
  // graphs use the same opening even when a floor has a recessed porch.
  const entry={x:-6.344,z:2.714,half:1.18,edge:{start:2.6,mint:1.0325,peach:-.2601,sky:.147}};
  function perimeter(key){
    const {x,z,half,edge}=entry,left=-12.01,right=-.674,back=-10.826;
    const p=.18,lo=x-half+p,hi=x+half-p;
    const rectangles=[
      [left-p,back-p,right+p,back+p],[left-p,back,left+p,z+p],[right-p,back,right+p,z+p],
      [left-p,z-p,lo,z+p],[hi,z-p,right+p,z+p],
      // Keep people off the sides of the stairs as well as the planters.
      [lo-.24,z,lo,3.82],[hi,z,hi+.24,3.82]
    ];
    if(key!=='start'){
      // The tower lounge projects into the garden. Its inside must stay
      // usable, but the space outside its curved railing isn't a passage.
      const front=edge[key];
      const rightBay={mint:1.55,peach:front,sky:1.79};
      rectangles.push([hi,rightBay[key],right,z]);
      if(key==='sky')rectangles.push([hi,front,-4.48,1.8]);
      if(key==='peach'){
        rectangles.push([-12.19,front,-11.46,z],[-7.51,front,lo,z],[-11.58,2.51,-7.45,4.63]);
        for(let i=0;i<6;i++){
          const u=Math.sqrt(2.23**2-(i*.38)**2)*.91;
          const t=-.106+.437*i;
          rectangles.push([left,t,-9.428-u,t+.44],[-9.428+u,t,lo,t+.44]);
        }
      }else rectangles.push([left,key==='mint'?1.55:front,lo,z]);
      for(const sign of [-1,1]){
        const a=sign===1?hi:lo-.18;
        rectangles.push([a,front,a+.18,z]);
      }
    }
    return rectangles;
  }
  const api={entry,perimeter,layout,originals,rooms,roomOf,within,styles,stairs,gallery};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.HomeLayout=api;
})(globalThis);

// Rebuild only on loading or saving a different layout, never while dragging.
// A seat, its touch target and its collision box share one transform.
(function(root){
  'use strict';
  const kinds={
    washstand:'sink',shelf:'read',books2:'read',books3:'read',bedShelf:'read',plantShelf:'plant',
    nightstand:'drawer',cabinet:'drawer',cabinet3:'drawer',toyChest:'tidy',craftTable:'art',
    player:'record',portrait:'photo',art1:'artwork',art2:'clock',rocket:'rocket',fern:'plant',
    succulent:'plant',table1:'tea',table3:'tea'
  };
  const products={table:'tea',lamp:'lamp',plant:'plant',art:'artwork',little:'trinket'};
  root.homeNavigation=function({items,spots,floorY,floorBlocks,walkableOn,invalidated}){
    let baseCounts=floorBlocks.map(a=>a?.length),defaults=new Map(),dynamic=new Set();
    for(const id of [...items.keys(),'mom','dad','home','stairs','attic','frontDoor']){
      if(spots[id])defaults.set(id,spots[id]);
    }
    function nearby([x,z],floor){
      if(walkableOn([x,z],floor))return [x,z];
      for(let i=1;i<=36;i++)for(let j=0;j<16;j++){
        const t=j*Math.PI/8,point=[x+i*.15*Math.sin(t),z+i*.15*Math.cos(t)];
        if(walkableOn(point,floor))return point;
      }
      return floor===1?[-6,3.5]:[-6.9,-7.48];
    }
    function sync(fixed,active){
      for(const id of dynamic)delete spots[id];
      dynamic.clear();
      for(const floor of [1,2,3])floorBlocks[floor].length=baseCounts[floor];
      floorBlocks[1].push(...root.HomeLayout.perimeter(active?.key||'start'));
      if(fixed)for(const floor of [1,2,3])floorBlocks[floor].push(...fixed[floor]);
      for(const item of items.values()){
        const {node,pos,w,d,small,wall,flat,id}=item;
        if(!node.visible||flat||wall||small)continue;
        const {floor,x,z,yaw}=pos,s=Math.abs(Math.sin(yaw)),c=Math.abs(Math.cos(yaw));
        const pad=item.seat?.14:.19;
        const dx=(w*c+d*s)/2+pad,dz=(w*s+d*c)/2+pad;
        const bias=id==='piano'?.21:0;
        floorBlocks[floor].push([x-dx+bias*Math.sin(yaw),z-dz+bias*Math.cos(yaw),
          x+dx+bias*Math.sin(yaw),z+dz+bias*Math.cos(yaw)]);
      }
      invalidated();
      for(const [id,spot] of defaults){
        if(id==='mom'||id==='dad'||active&&['stairs','attic','frontDoor'].includes(id))continue;
        spots[id]={...spot,stand:nearby(spot.stand,spot.floor||1)};
      }
      for(const item of [...items.values(),...(active?.fixtures||[])]){
        const {id,seat,bed,doll,node,pos,origin,w,d}=item,base=defaults.get(id);
        const kind=item.kind||kinds[id]||products[item.product?.kind]||(item.flat?'rug':null);
        if(!node.visible||!(seat||bed||doll||base||kind))continue;
        const {floor,x,z,yaw}=pos,y=pos.y+floorY[floor],sin=Math.sin(yaw),cos=Math.cos(yaw);
        const offset=(a,b)=>[x+cos*a+sin*b,z-sin*a+cos*b];
        const candidates=[];
        if(item.flat)candidates.push([x,z]);
        if(!active&&base&&pos===origin&&!seat)candidates.push(base.stand);
        for(const [a,b] of [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
          candidates.push(offset(a*(w/2+.35),b*(d/2+.35)));
        }
        // Do not offer an outside point behind a bed or a shelf on an
        // exterior wall. Sitting and lying must start inside the house.
        const indoors=([u,v])=>floor!==1||(u> -11.86&&u<-.822&&v> -10.71&&v<2.51);
        const choices=candidates.filter(p=>indoors(p)&&walkableOn(p,floor));
        const stand=choices.shift()||nearby([x,z],floor);
        const height=item.height||seat||bed||item.top||(item.flat?.025:item.wall?.18:doll?.44:item.small?.28:1);
        const spot={floor,stand,sides:choices,yaw,furniture:true,anchor:[x,y+height*.89,z]};
        if(kind&&!seat)spot.thing={kind,node,name:item.name,x,z,y:y+height,yaw};
        if(!active&&base&&pos===origin&&!seat)spot.anchor=base.anchor;
        if(seat){
          const [u,v]=offset(0,item.front??.104);
          spot.seat={x:u,y:y+seat*(item.product?node.scale.x:1),z:v,yaw};
        }
        if(bed){
          const angle=yaw+(item.bedYaw||0);
          const shift=item.bedYaw ? .35 : 0;
          spot.bed={x:x+shift*Math.sin(angle),y:y+bed,z:z+shift*Math.cos(angle),yaw:angle};
        }
        if(doll)spot.doll=id;
        node.userData.place=id;
        spots[id]=spot;
        dynamic.add(id);
      }
    }
    return {sync,nearby,rebase(){baseCounts=floorBlocks.map(a=>a?.length);}};
  };
})(globalThis);
