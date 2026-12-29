// The same landings, tread centres and slab openings drive the diorama,
// ray hits and the walk in both the village and the standalone model viewer.
(function(root){
  const tau=2*Math.PI, sin=Math.sin,cos=Math.cos;
  const decks=[0,.34,3.24,6.08];
  function design(style,live){
    const mint=style==='mint',helix=style==='peach';
    const cuts=mint?[[4.107,-4.667,5.812,-.894]]:
      helix?[[-.986,-.37-(live?1.2:1.516),2.046,-.37+(live?1.2:1.516)]]:
      [[-5.85,-.316,-4.53,2.24],[-4.53,1.05,-2.174,2.24]];
    const steps=[];
    let bottom,top;
    if(helix){
      bottom=[1.202,live?1.282:1.565];top=[-.142,bottom[1]];
      for(let i=0;i<16;i++){
        const a=.515+(tau-1.03)*(i+.5)/16;
        steps.push([.53+.965*sin(a),(i+1)/16,-.37+.965*cos(a)*(live?.91/1.15:1)]);
      }
    }else if(mint){
      bottom=[4.538,-.345];top=[5.384,-.345];
      for(let i=0;i<8;i++)steps.push([bottom[0],(i+1)/16,-.894-(i+.5)*.354]);
      steps.push([4.566,.5,-4.08],[4.96,.5,-4.187],[5.354,.5,-4.08]);
      for(let i=0;i<8;i++)steps.push([top[0],(9+i)/16,-.894-(7.5-i)*.354]);
    }else{
      bottom=[-1.81,2.42];top=[-5.064,-.813];
      for(let i=0;i<8;i++)steps.push([-2.174-(i+.5)*.2945,(i+1)/15,1.64]);
      steps.push([-4.89,8/15,1.62],[-5.146,8/15,1.48],[-5.19,8/15,1.184]);
      for(let i=0;i<7;i++)steps.push([-5.19,(9+i)/15,1.05-(i+.5)*1.366/7]);
    }
    // Split only the visible planks, not the room's walkable footprint.
    function split(bounds){
      let pieces=[bounds];
      for(const [l,b,r,f] of cuts)pieces=pieces.flatMap(([x,z,u,v])=>{
        const a=Math.max(l,x),c=Math.min(u,r),d=Math.max(b,z),e=Math.min(v,f);
        if(a>=c||d>=e)return [[x,z,u,v]];
        return [[x,z,a,v],[c,z,u,v],[a,z,c,d],[a,e,c,v]].filter(([x,z,u,v])=>u-x>.01&&v-z>.01);
      });
      return pieces;
    }
    return {cuts,steps,bottom,top,split};
  }
  function build(kit,parent,style,level,live,plan,entries,blocks){
    const {T,geom,part,piece,box:B,cyl:Y,twig:L,oval:O}=kit;
    const {cuts,steps,bottom,top}=plan;
    const oak='#975633',bread='#ebba7e',cream='#fff0cc',gold='#e1a748';
    const paint=({mint:'#397c68',peach:'#aa4b34',sky:'#415b91'})[style];
    const spiral=style==='peach',mint=style==='mint';
    const beam=(g,a,b,r,c=oak)=>L(g,a,b,r,r,c,10);
    const tip=(g,p,r=.067)=>O(g,...p,r,r,r,gold);
    const entry=(to,at,point,up)=>{
      const [x,z]=at;
      entries.push({go:to,x:point[0],y:up?.91:.45,z:point[2],approach:[x,z],
        flight:up?steps:[...steps].reverse(),up});
    };
    if(level<3)entry(level+1,bottom,steps[2],true);
    if(level>1)entry(level-1,top,steps.at(-1),false);
    for(const [l,b,r,f] of cuts)blocks.push({x:(l+r)/2,z:(b+f)/2,w:r-l,d:f-b});
    function rail(g,path,r=.041,c=paint){
      for(let i=0;i<path.length;i++){
        const [x,y,z]=path[i],p=[x,y+.721,z],end=!i||i===path.length-1;
        if(i){
          const [a,b,d]=path[i-1];
          beam(g,[a,b+.721,d],p,r,c);
          const posts=Math.ceil(Math.hypot(x-a,z-d)/.39);
          for(let j=1;j<posts;j++){
            const t=j/posts,u=a+t*(x-a),v=d+t*(z-d),base=b+t*(y-b);
            beam(g,[u,base,v],[u,base+.72,v],.027,cream);
          }
        }
        if(end){beam(g,[x,y-.045,z],p,.049,paint);tip(g,[x,p[1]+.044,z]);}
        else beam(g,[x,y-.034,z],p,.024,cream);
      }
    }
    function sector(g,a,b,r0,r1,y,h,c){
      const key=['tread',b-a,r0,r1,h].map(n=>typeof n==='number'?n.toFixed(5):n).join('/');
      const mesh=geom(key,()=>{
        const shape=new T.Shape(),arc=b-a;
        shape.absarc(0,0,r1,0,arc,false);
        shape.absarc(0,0,r0,arc,0,true);shape.closePath();
        return new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:9});
      });
      // Local +x rotated to +z at angle zero. Extrusion points down.
      const t=part(g,mesh,c,0,y,0);
      t.rotation.order='YXZ';t.rotation.set(Math.PI/2,b-Math.PI/2,0);
    }
    function helix(g,h,below){
      g.position.x=.53;g.position.z=-.37;g.scale.z=live?.91/1.15:1;
      const run=(tau-1.03)/16,post=below?.041:.81;
      Y(g,0,(h+post)/2,0,.135,.135,h+post,oak,32);
      for(const y of [.071,h-.065])Y(g,0,y,0,.209,.209,.114,gold,28);
      if(!below)tip(g,[0,h+.836,0],.151);
      function point(a,y,r){return [r*sin(a),y,r*cos(a)];}
      for(let i=0;i<16;i++){
        const a=.515+i*run,b=a+run,y=h*(i+1)/16;
        sector(g,a,b,.13,1.355,y-.049,.095,oak);
        sector(g,a-.007,b+.003,.135,1.383,y,.052,i%2?bread:'#e3a063');
        sector(g,a,b,.36,1.17,y+.005,.008,paint);
        for(const r of [.433,1.093])sector(g,a,b,r,r+.022,y+.011,.007,cream);
        for(const r of [.332,1.32]){
          const m=a+run/2;
          beam(g,point(m,y-.108,r),point(m,y+.695,r),.027,cream);
          if(r>1)Y(g,r*sin(m),y+.049,r*cos(m),.051,.051,.097,gold,12);
          for(let k=0;k<3;k++){
            const t=k/3,u=(k+1)/3;
            const p=(v,dy)=>point(a+v*run,y+(v-.5)*h/16+dy,r);
            beam(g,p(t,.71),p(u,.71),.046,oak);
            beam(g,p(t,-.093),p(u,-.093),.046,paint);
            if(r>1)beam(g,p(t,.405),p(u,.405),.018,gold);
          }
        }
      }
      // A landing bridges the front sector, with distinct left/right exits.
      sector(g,tau-.515,tau+.515,.133,1.457,h+.01,.137,bread);
      if(!below&&level===1)sector(g,tau-.515,tau+.515,.133,1.457,.01,.13,bread);
      for(const a of [.515,tau-.515]){
        const y=a<1?.145:h;
        beam(g,point(a,y-.11,1.32),point(a,y+.749,1.32),.055,paint);
        tip(g,point(a,y+.802,1.32),.079);
      }
    }
    function folded(g,h){
      const count=mint?16:15,dy=h/count;
      const w=mint?.828:1.164;
      const treads=steps.filter((_,i)=>i<8||i>=11);
      for(const [i,[x,v,z]] of treads.entries()){
        const y=h*v,along=!mint&&i<8,d=mint?.354:along?.2945:1.366/7;
        const xlen=along?d:w,zlen=along?w:d;
        B(g,x,y-dy/2-.034,z,xlen,dy+.058,zlen,i%2?oak:'#a86640');
        B(g,x,y-.031,z,xlen+.009,.062,zlen+.009,bread,.014);
        B(g,x,y+.002,z,along?d-.031:w*.59,.007,along?w*.58:d-.031,paint);
      }
      const y=8*dy;
      const platform=(x,z,w,d)=>{
        B(g,x,y-.114,z,w,.222,d,oak);
        B(g,x,y-.028,z,w+.004,.056,d+.004,bread);
        for(const dx of [-1,1])for(const dz of [-1,1])
          B(g,x+dx*(w/2-.1),(y-.16)*.5,z+dz*(d/2-.1),.118,y-.16,.118,paint);
      };
      const first=treads.slice(0,8).map(([x,v,z])=>[x,v*h,z]);
      const last=treads.slice(8).map(([x,v,z])=>[x,v*h,z]);
      function side(path,dx,dz,balusters=true){
        const points=path.map(([x,y,z])=>[x+dx,y,z+dz]);
        const ends=[points[0],points.at(-1)].map(([x,y,z])=>[x,y-.195,z]);
        beam(g,...ends,.073,oak);
        if(balusters)rail(g,points,.044,paint);
      }
      if(mint){
        platform(4.96,-4.196,1.694,.94);
        side(first,-.371,0);side(first,.389,0);side(last,.37,0);side(last,-.387,0);
        rail(g,[[4.16,y,-3.55],[4.16,y,-4.591],[5.756,y,-4.591],[5.756,y,-3.55]]);
      }else{
        platform(-5.19,1.645,1.318,1.19);
        side(first,0,.547);side(first,0,-.547);side(last,-.546,0);side(last,.546,0);
        rail(g,[[-4.374,y,2.187],[-5.738,y,2.187],[-5.738,y,.956]]);
      }
    }
    if(level>1){
      const [l,b,r,f]=cuts[0],rim=piece(parent);
      if(spiral){
        const plate=geom('well',()=>{
          const p=new T.Shape();
          p.moveTo(-1.516,-1.516);p.lineTo(1.516,-1.516);p.lineTo(1.516,1.516);p.lineTo(-1.516,1.516);p.closePath();
          const hole=new T.Path();hole.absarc(0,0,1.41,0,tau,true);p.holes.push(hole);
          return new T.ExtrudeGeometry(p,{depth:.195,bevelEnabled:false,curveSegments:40});
        });
        rim.position.set(.53,0,-.37);rim.scale.z=live?.91/1.15:1;
        part(rim,plate,bread,0,0,0).rotation.x=Math.PI/2;
        if(level===3){
          const pts=Array.from({length:27},(_,i)=>{const a=.586+i*(tau-1.172)/26;return [1.467*sin(a),0,1.467*cos(a)];});
          rail(rim,pts);Y(rim,0,.377,0,.136,.136,.755,oak);tip(rim,[0,.796,0],.144);
        }
      }else if(level===3){
        if(mint)rail(rim,[[l+.035,0,f],[l+.035,0,b],[r-.04,0,b],[r-.04,0,f]]);
        else rail(rim,[[l+.06,0,b],[l+.06,0,f],[-2.2,0,f]]);
      }
    }
    for(const below of [true,false]){
      if(below?level===1:level===3)continue;
      const flight=piece(parent),i=below?level-1:level,h=decks[i+1]-decks[i];
      flight.userData.place=below?'downstairs':level===1?'stairs':'attic';
      flight.userData.flight=below?-1:1;
      if(below)flight.position.y=-h;
      if(spiral)helix(flight,h,below);else folded(flight,h);
    }
  }
  // Horizontal movement is continuous. The foot height eases between the
  // flat tops of successive steps rather than sliding up an invisible ramp.
  function sample(points,t){
    const u=Math.max(0,Math.min(1,t))*(points.length-1),i=Math.min(points.length-2,Math.floor(u));
    const a=points[i],b=points[i+1],v=u-i;
    const d=Math.max(0,Math.min(1,(v-.09)/.82)),dy=d*d*(3-2*d);
    return [a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*dy,a[2]+(b[2]-a[2])*v];
  }
  function cutaway(sides,angle){
    if(sides.rear)sides.rear.visible=cos(angle)>-.12;
    if(sides.west)sides.west.visible=sin(angle)>-.36;
    if(sides.east)sides.east.visible=sin(angle)<.36;
  }
  root.VillaStairs={design,build,sample,cutaway};
})(globalThis);
