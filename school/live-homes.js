// Convert the showroom's local coordinates into the existing town graph.
// The built-in fixtures are static. Each original or bought item keeps its
// own pivot, so sitting, cooking, collecting and dragging share one location.
window.makeLiveHomes=function(kit,{world,floorY,makePorch,spots,floorBlocks,floorBounds,legacy,exits,items,canvas}){
  const {T}=kit,build=window.makePlanBuilder(kit);
  const X=x=>-6.29+x*.91,Z=z=>-4.2+z*1.15;
  const previews=new Map(),houses=new Map();
  const oldFloors=floorBlocks.map(f=>f?.slice()),oldBounds=floorBounds.slice();
  const base={...spots},oldExits=exits.slice();
  const oldSize=Object.fromEntries([...items].map(([id,a])=>[id,[a.w,a.d]]));
  let current=null;
  function preview(key,level){
    const id=key+level;
    if(!previews.has(id))previews.set(id,build(key,level));
    return previews.get(id);
  }
  function make(key){
    const fixtures=[];
    const linen=[];
    const floors=[],sides=[],openings=[],fixed=[[],[],[],[]],entries={},origins={},landing={},down=[];
    function origin(id,f,x,z,yaw=0){
      origins[id]={floor:f,x:X(x),y:.033,z:Z(z),yaw};
    }
    // Continue each footprint down to the garden. In a floor cutaway the
    // upper storey sits on matching windowed walls, including the turret.
    const supports=[];
    function base(data,f){
      const {box,cyl,group,bake}=kit;
      const g=supports[f]=group(world,X(0),0,Z(0));g.scale.set(.91,1,1.15);g.visible=false;
      const h=floorY[f]-.46,trim=({mint:'#36765d',peach:'#bb5638',sky:'#4b6093'})[key];
      const cream='#f7dec0',honey='#c0915b';
      function windowAt(x,y,z,angle=0){
        const q=group(g,x,y,z);q.rotation.y=angle;
        box(q,0,0,0,1.371,1.434,.116,trim,.028);
        box(q,0,0,.063,1.171,1.234,.055,'#90b9c3');
        box(q,0,0,.094,.06,1.237,.042,cream);
        box(q,0,0,.094,1.19,.067,.042,cream);
        box(q,0,-.7,.104,1.551,.126,.213,honey,.02);
      }
      for(const {x,z,w,d,r} of data.zones){
        if(r){
          cyl(g,x,h/2,z,r-.04,r-.04,h+.035,cream,48);
          for(let j=0;j<f-1;j++){
            cyl(g,x,j*2.84+.39,z,r,r,.184,honey,48);
            for(const a of (key==='peach'?[-.95,0,.95]:[1.991,2.903,3.814]))
              windowAt(x+Math.sin(a)*r,1.565+j*2.84,z+Math.cos(a)*r,a);
          }
        }else{
          // Let the descending flight be seen through the floor cutout.
          const sections=data.stairs.split([x-w/2,z-d/2,x+w/2,z+d/2]);
          for(const [l,b,r,t] of sections)box(g,(l+r)/2,h/2,(b+t)/2,r-l-.012,h+.032,t-b-.012,cream);
          for(let j=0;j<f-1;j++){
            for(const [l,b,r,t] of sections)box(g,(l+r)/2,j*2.84+.39,(b+t)/2,r-l-.004,.172,t-b-.005,honey);
            if(z+d/2>2.8&&d>.75){
              for(let i=0,n=Math.max(1,Math.round(w/3.3));i<n;i++){
                const xx=x+w*((i+.5)/n-.5);
                if(key==='peach'&&xx<-1.25)continue;
                if(j||Math.abs(xx)>2.37)windowAt(xx,1.565+j*2.84,z+d/2);
              }
            }
            if(d>3.1&&x+w/2>5)for(let i=0;i<3;i++)windowAt(x+w/2,1.565+j*2.84,z+d*(i-1)/3,Math.PI/2);
          }
        }
      }
      const back=HomeLayout.entry.edge[key];
      const porch=group(g,-X(0)/.91,0,-Z(0)/1.15);
      porch.scale.set(1/.91,1,1/1.15);
      makePorch(porch,key,back);
      bake(g);
    }
    for(let f=1;f<=3;f++){
      const data=build(key,f,true),g=floors[f]=new T.Group();
      g.visible=false;world.add(g);
      if(f>1)base(data,f);
      else{
        const porch=new T.Group();g.add(porch);
        const {x,z,edge,half}=HomeLayout.entry,back=edge[key],depth=z-back;
        entries.frontDoor={stand:[x,back-.49],floor:1,yaw:Math.PI,anchor:[x,1.73,z]};
        kit.box(porch,x,.158,back+depth/2,half*2,.32,depth,'#a56844');
        const n=Math.ceil(depth/.35);
        for(let j=0;j<n;j++)kit.box(porch,x,.322,back+depth*(j+.5)/n,
          half*2,.044,depth/n-.016,j%2?'#e1ac77':'#ecbe8a');
        for(const side of [-1,1]){
          kit.box(porch,x+side*(half-.06),.51,back+depth/2,.12,.42,depth,'#fff1d7');
          kit.box(porch,x+side*(half-.06),.74,back+depth/2,.16,.07,depth,'#b77b48',.02);
        }
        kit.bake(porch);
      }
      sides[f]=data.sides;
      g.traverse(o=>{if(o.userData.linen)linen.push(o);});
      openings[f]=data.stairs.cuts.map(([l,b,r,t])=>[X(l),Z(b),X(r),Z(t)]);
      const floor=data.root;
      floor.position.set(X(0),floorY[f],Z(0));floor.scale.set(.91,1,1.15);
      if(f>1)g.position.y=floorY[f],floor.position.y=0;
      g.add(floor);
      for(const [id,a] of Object.entries(data.anchors))origin(id,f,a.x,a.z,a.yaw);
      const block=(x,z,w,d,p=.14)=>fixed[f].push([X(x-w/2)-p,Z(z-d/2)-p,X(x+w/2)+p,Z(z+d/2)+p]);
      for(const {x,z,w,d,r} of data.blocks){
        if(r)block(x,z,r*1.7,r*1.7,r<.18?.075:.115);
        else block(x,z,w,d);
      }
      if(key==='sky'&&f>1)block(0,0,3.85,3.55);
      if(key==='sky'&&f>1)block(-4.1,4.5,8,1.32,0);
      if(key==='peach'&&f>1){
        block(2.12,4.59,6.641,2.31,0);
        for(const s of [-1,1])for(let j=0;j<5;j++){
          const edge=Math.sqrt(2.28**2-(j*.45)**2);
          block(-3.448+s*(edge+2.3)/2,3.785+j*.45,2.3-edge,.45,.02);
        }
      }
      for(const part of data.fixtures){
        const {x,z,w,d,h,a,kind}=part;
        let node=part.node;
        if(!node){
          node=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));
          node.position.set(x,h/2,z);node.rotation.y=a;floor.add(node);
        }
        if(kind==='portal'){
          node.userData.place='secretRoom';node.userData.portalShell=true;
          continue;
        }
        const id='fixture-'+key+'-'+f+'-'+kind+'-'+fixtures.length;
        const pos={floor:f,x:X(x),z:Z(z),yaw:a,y:.033};
        fixtures.push({node,id,pos,w:w*.91,d:d*1.15,kind,height:h,seat:kind==='seat'?h:0});
      }
      for(const p of data.entries){
        const id=p.go===4?'secretRoom':p.go<f?'downstairs':f===1?'stairs':'attic';
        const spot={floor:f,stand:[X(p.approach[0]),Z(p.approach[1])],yaw:Math.PI,anchor:[X(p.x),floorY[f]+p.y,Z(p.z)]};
        if(p.go!==4){
          spot.to=p.go;
          const from=floorY[Math.min(f,p.go)],rise=Math.abs(floorY[f]-floorY[p.go]);
          spot.flight=p.flight.map(([x,y,z])=>[X(x),from+rise*y,Z(z)]);
          const step=spot.flight[0];
          spot.yaw=Math.atan2(step[0]-spot.stand[0],step[2]-spot.stand[1]);
          if(p.go<f)down[f]=spot;else entries[id]=spot;
          if(f===1||p.go<f)landing[f]=spot.stand;
          continue;
        }
        entries[id]=spot;
        const hit=new T.Mesh(new T.BoxGeometry(1.8,2.25,1.4),new T.MeshBasicMaterial({visible:false}));
        hit.position.set(p.x,Math.max(p.y,.72),p.z);hit.userData.place=id;floor.add(hit);
      }
    }
    // Keep all daily routines possible, including in the attic workshops.
    if(key==='mint'){
      origin('toys',2,-2.06,1.91);origin('piano',2,-3.2,3.919,Math.PI);
      origin('telescope',3,1.21,-1.43);origin('chair',1,-1.286,2.93,-Math.PI/2);
    }else if(key==='peach'){
      origin('toys',3,-2.813,.08);origin('sofa',2,.136,-3.056);
      origin('telescope',3,3.601,-1.499);
    }else{
      origin('toys',2,.196,-2.231);origin('piano',3,.116,-4.15);
      origin('telescope',3,3.85,-2.825);origin('chair',1,2.68,1.609);
    }
    const bin=key==='mint'?[-1.26,1.17]:key==='peach'?[-1.143,2.756]:[1.192,2.923];
    entries.homeBin={floor:1,stand:[X(bin[0]),Z(bin[1]+.64)],yaw:Math.PI,anchor:[X(bin[0]),.99,Z(bin[1])]};
    fixed[1].push([X(bin[0])-.451,Z(bin[1])-.451,X(bin[0])+.451,Z(bin[1])+.451]);
    return {floors,fixtures,linen,sides,openings,supports,origins,fixed,entries,landing,down,key};
  }
  function switchTo(key){
    if(key===(current?.key||'start'))return;
    if(current)for(const g of [...current.floors,...current.supports])if(g)g.visible=false;
    if(key!=='start'&&!houses.has(key))houses.set(key,make(key));
    current=houses.get(key)||null;
    for(const id of ['stairs','attic','frontDoor','homeBin','secretRoom']){
      const spot=current?.entries[id]||base[id];
      if(spot)spots[id]=spot;else delete spots[id];
    }
    for(let f=1;f<=3;f++){
      if(f>1){
        exits[f]=current?.down[f]||oldExits[f];
        floorBounds[f]=current?[-11.74,-9.94,-.85,key==='peach'?2.327:key==='sky'?1.637:1.438]:oldBounds[f];
      }
      floorBlocks[f]=!current?oldFloors[f].slice():f===1?oldFloors[1].filter(r=>!legacy.has(r)):[];
    }
    for(const [id,[w,d]] of Object.entries(oldSize)){
      const it=items.get(id);
      if(it){it.w=w;it.d=d;}
    }
    canvas.dataset.house=key;
  }
  function reveal(f,open,angle){
    if(!current)return;
    window.VillaStairs.cutaway(current.sides[f],angle);
    for(let i=1;i<=3;i++){
      current.floors[i].visible=f===i&&open;
      if(i>1)current.supports[i].visible=f===i&&open;
    }
  }
  return {switchTo,reveal,preview,get active(){return current;}};
};
