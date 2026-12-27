// Bound to Xiaoman's school rig in the same rest space as the outfit.
(function(){
'use strict';
const {sin,cos,PI,abs,min,max,pow}=Math,tau=PI*2,signs=[-1,1];
const samples=(n,point)=>Array.from({length:n+1},(_,i)=>point(i/n));
const shell=(kit,name,tone,point,nu,nv)=>{
  const xyz=[],idx=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    xyz.push(...point(i/nu,j/nv));
    if(!j||!i)continue;
    const d=j*(nu+1)+i,a=d-nu-2;
    idx.push(a,a+1,d,a,d,d-1);
  }
  const g=new kit.T.BufferGeometry();
  g.setAttribute('position',new kit.T.Float32BufferAttribute(xyz,3));g.setIndex(idx);
  return kit.part(g,tone,name);
};
const mix=(kit,a,b,f)=>new kit.T.Color(a).lerp(new kit.T.Color(b),f);
const gold='#ffb239',milk='#fff9e7';

window.sewSocks=function sewSocks(k,id){
  if(!id||id==='none')return;
  const {T,color,accent,thread,oval,blend}=k;
  const jeans=k.bottom==='jeans',pants=k.bottom==='bloomers',boots=k.shoes==='boots';
  const base=boots?.261:k.shoes==='sport'?.154:k.shoes==='mary'?.098:.119;
  const upper=jeans?.18:pants?.292:.368;
  const height=min(upper,max(base+(id==='frill'?.053:id==='diamond'?.102:.087),
    {frill:.215,stripe:.289,heart:.3,diamond:.361,bow:.25,star:.365}[id]));
  const pale=mix(k,color,milk,.29);
  const middle=mix(k,color,accent,.42);
  // The shin's outline follows the original skin rings, including the
  // slight forward curve just below the knee. The sock stays inside boots.
  const rows=[
    [.048,.045,.051,.009],[.08,.049,.053,.008],[.107,.051,.056,.003],
    [.133,.052,.056,0],[.179,.052,.056,0],[.23,.054,.059,0],
    [.289,.06,.064,-.002],[.335,.063,.066,.003],[.373,.062,.065,.011]
  ];
  function profile(y){
    let i=1;
    while(i<rows.length-1&&rows[i][0]<y)i++;
    const lo=rows[i-1],hi=rows[i],t=T.MathUtils.clamp((y-lo[0])/(hi[0]-lo[0]),0,1);
    return lo.slice(1).map((a,n)=>a+(hi[n+1]-a)*t);
  }
  for(const s of signs){
    const x=s*.113,f=s>0?'.L':'.R',foot='foot'+f,shin='shin'+f;
    const weights=p=>p.y<.145?blend(foot,shin,T.MathUtils.smoothstep(p.y,.065,.144)):
      blend(shin,'thigh'+f,T.MathUtils.smoothstep(p.y,.35,.48));
    function at(a,y,t=.001){
      const [w,d,z]=profile(y);
      return [x+(w+t)*sin(a),y,z+(d+t)*cos(a)];
    }
    function band(y1,y2,tone,p=.001){
      k.loft([y1,y2].map(y=>{const [w,d,z]=profile(y);return [x,y,z,w+p,d+p]}),tone,weights,32);
    }
    const levels=rows.map(a=>a[0]).filter(y=>y<height-.013);
    const stocking=levels.map(y=>[y,0]);
    stocking.push([height-.012,0],[height-.007,.002],[height-.002,.001],[height,-.003],[height,-.014]);
    k.loft(stocking.map(([y,p])=>{const [w,d,z]=profile(y);return [x,y,z,w+p,d+p]}),color,weights,32);
    if(k.display){
      // A soft rounded toe and a heel cup for the drawer's unworn pair.
      oval(x,.067,.051,.054,.042,.116,color,foot);
      oval(x,.063,-.014,.052,.049,.049,color,foot);
      oval(x,.061,.138,.054,.034,.056,accent,foot);
      oval(x,.058,.099,.056,.037,.063,color,foot);
    }else if(k.shoes==='mary')oval(x,.067,.061,.047,.033,.085,color,foot);
    if(jeans){band(.158,.17,accent);continue;}
    const cap=height-.011;
    const gap=cap-base;
    if(gap<.048){band(cap-.006,cap+.008,accent,.003);continue;}
    function patch(shape,xo,y,width,h,tone,rad=.003){
      // Embroidered shapes wrap around the stocking instead of lying on
      // a flat card, so they stay readable in a side or rear view.
      const g=new T.ShapeGeometry(shape,7),arr=g.attributes.position;
      for(let i=0;i<arr.count;i++){
        const Y=y+arr.getY(i)*h;
        arr.setXYZ(i,...at(xo+arr.getX(i)*width/profile(Y)[0],Y,rad));
      }
      g.computeVertexNormals();k.part(g,tone,weights);
    }
    function star(a,y,r,tone){
      const shape=new T.Shape();
      for(let j=0;j<10;j++){
        const reach=(j%2?.47:1),u=j*PI/5-.14;
        shape[j?'lineTo':'moveTo'](sin(u)*reach,cos(u)*reach);
      }
      patch(shape,a,y,r,r,tone,.0055);
    }
    if(id==='stripe'){
      band(cap-.006,cap+.008,accent,.003);
      band(cap-.031,cap-.019,accent,.002);
      band(cap-.041,cap-.036,middle,.0015);
      const y=cap-.057;
      if(y>base+.017)star(.52*s,y,.014,accent);
    }else if(id==='frill'){
      band(cap-.025,cap-.017,accent);
      const lace=(u,v)=>{
        const a=tau*u,w=cos(a*12);
        return at(a,cap+.006-(.026+.005*w)*v,.003+(.016+.007*w)*v);
      };
      shell(k,weights,pale,lace,96,6);
      thread(samples(96,u=>lace(u,1)).slice(0,-1),.0026,accent,weights,true);
      band(cap,cap+.007,accent,.003);
      for(const a of [-.58,.06,.68,1.32,1.92,2.55,3.18,3.8,4.44,5.07]){
        oval(...at(a,cap-.029,.002),.0035,.004,.0035,accent,weights);
      }
    }else if(id==='diamond'){
      const y0=base+.001,y1=cap-.017;
      const lines=max(1,Math.round((y1-y0)/.048)),heightStep=(y1-y0)/lines;
      const strip=tau/5;
      for(let j=0;j<lines;j++){
        for(let i=0;i<5;i++){
          const center=strip*(i+(j%2)*.5),mid=y0+heightStep*(j+.5);
          shell(k,weights,j%2?middle:accent,(u,v)=>{
            const t=2*v-1;
            return at(center+(u-.5)*strip*(1-abs(t)),mid+t*heightStep*.5,.0014);
          },6,4);
        }
      }
      for(const dir of signs)for(let j=0;j<5;j++){
        thread(samples(lines*5,t=>at(strip*(j+.5+dir*t*lines),y0+t*(y1-y0),.0028)),
          .00115,milk,weights);
      }
      band(y1,cap-.01,accent,.0025);
      band(cap-.005,cap+.006,accent,.003);
    }else if(id==='heart'){
      band(cap-.007,cap+.007,accent,.003);
      band(cap-.016,cap-.012,middle,.002);
      const heart=new T.Shape();
      heart.moveTo(0,-1);
      heart.bezierCurveTo(-.25,-.64,-1.1,-.22,-1,.45);
      heart.bezierCurveTo(-.94,1,-.21,1.17,0,.51);
      heart.bezierCurveTo(.21,1.17,.94,1,1,.45);
      heart.bezierCurveTo(1.1,-.22,.25,-.64,0,-1);
      const r=min(.024,(gap-.016)*.44),mid=cap-.021-r;
      for(const a of [s*.18,s*PI*.74,-s*PI*.64]){
        patch(heart,a,mid,r,r,accent,.006);
        oval(...at(a-.15,mid+.46*r,.0064),.004,.003,.0024,milk,weights,-.35);
      }
      if(gap>.09)band(base+.012,base+.018,middle,.0016);
    }else if(id==='bow'){
      band(cap-.017,cap+.005,accent,.003);
      band(cap-.009,cap-.004,milk,.0035);
      const a=s*.7,y=cap-.009;
      for(const q of signs){
        shell(k,weights,accent,(u,v)=>{
          const h=v*2-1;
          return at(a+q*(.047+u*(.54-.045*h*h)),y+u*.009+h*(.006+.013*sin(1.86*u)),.006+.009*sin(PI*u)+.004*cos(PI*h));
        },9,7);
        shell(k,weights,accent,(u,v)=>at(a+q*(.21*(1-v)+.054)+(u-.5)*(.31-.12*v),
          y-(1-v)*(.046-.01*sin(u*PI)),.004+.004*sin(PI*u)),7,7);
      }
      oval(...at(a,y,.012),.011,.011,.011,milk,weights);
      oval(...at(a,y,.02),.006,.006,.006,gold,weights);
    }else if(id==='star'){
      band(cap-.004,cap+.006,accent,.003);
      band(cap-.013,cap-.009,milk,.0017);
      for(const a of [s*.14,s*.74*PI,-s*.68*PI]){
        star(a,cap-.04,min(.023,gap*.29),accent);
        if(gap>.105)star(a+.76*s,cap-.082,.014,milk);
        if(gap>.152)star(a,cap-.13,.017,accent);
      }
      if(gap>.1)band(base+.012,base+.025,accent,.0017);
    }
  }
};

window.sewScarf=function sewScarf(k,id){
  if(!id||id==='none')return;
  const {T,color,accent,light,oval,thread}=k,spine='spine';
  const {smoothstep,lerp}=T.MathUtils;
  const tone=f=>mix(k,color,'#321626',f);
  const shade=tone(.31),edge=tone(.18),soft=mix(k,color,milk,.15);
  const extra=k.top==='hoodie'?.02:k.top==='cardigan'?.007:0;
  if(id==='pearl'||id==='pendant'){
    const chain=[];
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=Math.cos(a);
      const pt=[.144*Math.sin(a),1.298-.089*Math.max(0,b),(.14+extra)*b+.018];
      chain.push(pt);
      if(id==='pearl'||i%2===0){
        const r=id==='pearl'?.015:.008;
        oval(...pt,r,r,r,color,spine);
      }
    }
    thread(chain,.005,color,spine,true);
    oval(0,1.18,.176+extra,.042,.048,.02,color,spine);
    oval(0,1.18,.188+extra,.032,.039,.018,accent,spine);
    oval(-.009,1.195,.204+extra,.007,.009,.004,milk,spine);
    return;
  }
  const sailor=id==='sailor',bow=id==='bow',leaf=id==='leaf',fluff=id==='puff',check=id==='check';
  const panel=(col,f,n=12,m=8)=>shell(k,spine,col,f,n,m);
  const tape=(fn,width,dye,loop=false,N=20)=>{
    const coords=samples(N,fn);
    if(loop)coords.pop();
    thread(coords,width,dye,spine,loop);
  };
  // The lower edge drops down the chest. The upward return wraps around
  // the neck, so the fabric still meets at the back when the head turns.
  function neck(dye,width,depth,low,high,tilt,full=.02,style=0){
    const contour=(a,v,pad=0)=>{
      const front=.5+.5*cos(a),s=sin(a);
      const y=lerp(low+.048*(1-front),high,v)+tilt*s*(1-.5*v)+.004*sin(3*a+8*v);
      const radius=full*sin(v*PI)+.0035*sin(2*a+v*9)-.033*pow(v,9)+pad;
      const x=(width-.014*v+radius)*s;
      const z=(depth+radius+.013*(1-v))*cos(a)+.005;
      return [x,y,z];
    };
    panel(dye,(u,v)=>contour(tau*u,v),60,16);
    // Curve both edges back to the neck and join the underside.
    const lining=(a,v)=>{
      const [x,y,z]=contour(a,v),t=v*.73+.27;
      const r=.062+.021*(1-v);
      return [lerp(x,r*sin(a),t),lerp(y,low-.004,.33),lerp(z,r*cos(a),t)];
    };
    for(const edge of [0,1]){
      panel(edge?soft:shade,(u,v)=>{
        const a=tau*u,p=contour(a,edge),q=lining(a,edge);
        return p.map((a,i)=>lerp(a,q[i],v)+(i===1?.004*sin(PI*v)*(edge?1:-1):0));
      },60,5);
    }
    panel(shade,(u,v)=>lining(tau*u,v),60,4);
    const band=(a,b,col,pad=.0022)=>panel(col,(u,v)=>contour(tau*u,lerp(a,b,v),pad),60,4);
    if(style===1){
      const tint=mix(k,color,accent,.38);
      band(.22,.42,tint);band(.68,.73,accent);
      for(let i=0;i<14;i++){
        const a=i*tau/14;
        panel(accent,(u,v)=>contour(a+.046*u+.21*v,v,.0039),2,13);
        panel(tint,(u,v)=>contour(a+.14+.113*u+.21*v,v,.0039),3,13);
      }
    }
    if(style===0)tape(t=>contour(t*tau,.41,.0015),.0027,soft,true,60);
    if(style===2){
      band(.16,.31,accent);
      band(.39,.44,milk);
    }
    tape(t=>contour(t*tau,.009),.0045,edge,true,56);
    tape(t=>contour(t*tau,.93),.0048,soft,true,56);
  }
  const loose=[];
  function dangle(side,start,len,fn){
    const index=k.root.children.length;
    fn();
    for(const m of k.root.children.slice(index)){
      const p=m.geometry.attributes.position.setUsage(T.DynamicDrawUsage),rest=p.array.slice();
      const influence=Float32Array.from({length:p.count},(_,i)=>smoothstep(start-p.getY(i),0,len)*len);
      loose.push({p,rest,influence,side});
    }
  }
  if(bow){
    neck(color,.124+extra,.117+extra,1.242,1.327,.007,.009,2);
    oval(0,1.245,.135+extra,.037,.032,.028,shade,spine);
    for(const q of signs){
      const y0=1.232,z0=.154+extra;
      // The two loops are closed across their thickness, with a lining
      // peeking out at each rolled edge and a crease by the brooch.
      const loop=(u,a,pad=0)=>{
        const width=.017+.044*sin(1.82*u),rise=.027*u;
        const x=q*(.012+.13*u-.012*u*pow(sin(a),2));
        const y=y0+rise+width*sin(a);
        const z=z0+.009*sin(PI*u)+(.013+.016*sin(PI*u))*cos(a)-.035*u*u+pad;
        return [x,y,z];
      };
      panel(color,(u,v)=>loop(u,tau*v),14,24);
      tape(t=>loop(1,t*tau),.005,accent,true,24);
      tape(t=>loop(t,.81,.001),.0035,light);
      tape(t=>loop(t,-.74,.001),.0035,accent);
      dangle(q,y0,.168,()=>{
        const point=(u,t,pad=0)=>{
          const x=q*(.018+.076*t+.012*sin(PI*t)+(u-.5)*(.038+.041*t));
          const y=y0-t*(.169-.037*(1-abs(2*u-1)));
          const z=z0-.007+.016*sin(PI*t)+.009*sin(PI*u)+pad;
          return [x,y,z];
        };
        panel(color,(u,t)=>point(u,t),12,12);
        tape(u=>point(u,.87,.001),.0035,accent);
        for(const u of [0,1])tape(t=>point(u,t),.0025,soft);
      });
    }
    oval(0,1.23,.171+extra,.031,.03,.021,accent,spine);
    oval(0,1.23,.189+extra,.018,.018,.008,milk,spine);
    oval(-.003,1.236,.196+extra,.006,.005,.003,'#fff',spine);
  }else if(sailor||leaf){
    neck(color,.128+extra,.113+extra,1.247,1.322,.009,.013,2);
    const side=leaf?-.049:0,y0=leaf?1.211:1.162,z0=.151+extra;
    for(const q of signs){
      const fold=(u,t,pad=0)=>{
        const x=lerp(side,q*(.069+.112*u),t);
        const y=lerp(y0+.038-.065*u,1.301-.039*u,t)-.015*sin(PI*t);
        const z=lerp(z0,.079+extra-.047*u,t*t)+.013*sin(PI*u)+pad;
        return [x,y,z];
      };
      panel(color,(u,t)=>fold(u,t),14,15);
      for(const [u,w,dye] of [[.7,.0045,accent],[.89,.003,milk]])tape(t=>fold(u,t,.002),w,dye);
      const rear=(u,t)=>[q*(.069+.112*u),
        1.301-.039*u+.03*sin(t*PI)-.065*t*t,
        lerp(.079+extra-.047*u,-.106-extra+.031*u,t)];
      panel(color,rear);
      for(const [u,w,dye] of [[.7,.0045,accent],[.89,.003,milk]])tape(t=>rear(u,t),w,dye);
    }
    if(leaf){
      // Silk leaves and a six-petal flower are tied to one side.
      for(const q of signs){
        const blade=(u,t)=>{
          const x=side+q*(.005+.058*t+.035*(u*2-1)*sin(PI*t));
          const y=y0-t*(q>0?.109:.082)+.015*(u*2-1)*sin(PI*t);
          const z=z0+.009+.011*sin(PI*u)+.01*sin(PI*t);
          return [x,y,z];
        };
        panel(q===1?color:shade,blade);
        tape(t=>blade(.5,t),.0022,light);
      }
      for(let i=0;i<6;i++){
        const a=tau*i/6;
        oval(side+.033*sin(a),y0+.033*cos(a),z0+.034,.019,.032,.012,accent,spine,-a);
      }
      oval(side,y0,z0+.043,.023,.023,.014,gold,spine);
      oval(side-.007,y0+.007,z0+.056,.006,.006,.003,milk,spine);
    }else{
      for(const s of signs){
        dangle(s,y0,.15,()=>{
          const end=(u,t,pad=0)=>[
            s*(.013+.052*t+.009*sin(4*t)+(u-.5)*(.022+.037*t)),
            y0-t*((s>0?.135:.165)-.032*abs(u*2-1)),
            z0+.012+.009*sin(PI*u)+.009*sin(PI*t)-.024*t+pad];
          panel(color,(u,v)=>end(u,v),12,12);
          tape(t=>end(.13,t,.002),.0032,accent);
          tape(u=>end(u,.86,.002),.0032,accent);
          tape(u=>end(u,1),.003,shade);
        });
      }
      oval(0,y0,z0+.011,.037,.038,.021,accent,spine);
      oval(0,y0,z0+.03,.022,.022,.009,gold,spine);
      oval(-.006,y0+.007,z0+.039,.006,.006,.003,milk,spine);
    }
  }else if(fluff){
    neck(color,.157+extra,.142+extra,1.216,1.333,-.013,.023);
    for(let i=0;i<16;i++){
      const a=tau*i/16;
      oval((.149+extra)*sin(a),1.284+.008*cos(a)-.01*sin(a),(.131+extra)*cos(a),
        .046,.055,.047,i%3?color:soft,spine);
    }
    for(const s of signs){
      const cx=.056*s,cy=s>0?1.127:1.165,cz=.181+extra;
      dangle(s,1.252,1.252-cy,()=>{
        thread([[.02*s,1.267,cz-.029],[.038*s,1.217,cz-.008],[cx,cy,cz]],.009,shade,spine);
        oval(cx,cy,cz,.046,.046,.045,accent,spine);
        for(let i=0;i<10;i++){
          const a=tau*i/10;
          oval(cx+.035*sin(a),cy+.035*cos(a),cz+.008,.018,.018,.025,accent,spine);
        }
        oval(cx-.01,cy+.018,cz+.039,.012,.008,.004,milk,spine,.35);
      });
    }
  }else{
    neck(shade,.149+extra,.127+extra,1.196,1.289,.015,.021);
    neck(color,.162+extra,.14+extra,1.224,1.338,-.019,.021,check?1:0);
    // Straight-grain ends with piping, woven stripes and separate tassels.
    for(const s of signs){
      const length=(s===1?.282:.198)*(check?.83:1);
      const y0=1.249;
      const dye=s===1?color:edge;
      dangle(s,y0,length,()=>{
        const point=(u,t,pad=0)=>{
          const x=s*(.02+.055*t+.017*sin(t*PI)+(u-.5)*(.089+.021*t));
          const y=y0-length*t+.014*(u-.5)+.004*sin(PI*2*u);
          const z=.153+extra+(s>0?.009:-.005)+.009*sin(PI*u)+.014*sin(PI*t)-.011*t+pad;
          return [x,y,z];
        };
        const strip=(u1,u2,v1,v2,c,lift=.0015)=>panel(c,(u,v)=>point(lerp(u1,u2,u),lerp(v1,v2,v),lift),
          max(2,Math.round((u2-u1)*12)),max(2,Math.round((v2-v1)*18)));
        strip(0,1,0,1,dye,0);
        if(check){
          const threadColor=mix(k,color,accent,.53);
          for(const t of [.25,.48,.71,.94]){
            strip(0,1,t-.074,t,threadColor);strip(0,1,t-.132,t-.113,accent);
          }
          for(const u of [.12,.6]){
            strip(u,u+.144,0,1,edge,.0026);strip(u+.218,u+.273,0,1,accent,.0034);
          }
        }else{
          for(const [a,b,c] of [[.69,.713,light],[.753,.827,accent],[.859,.889,milk],[.911,.946,accent]])strip(0,1,a,b,c);
          for(const r of [.165,.5,.835])tape(t=>point(r,t*.665,.0014),.0017,soft);
        }
        for(const u of [0,1])tape(t=>point(u,t),.003,edge);
        tape(u=>point(u,1),.0034,shade);
        for(let i=0;i<9;i++){
          const [x,y,z]=point((i+.5)/9,1);
          thread([[x,y,z],[x+.001*s,y-.017,z+.003],[x+.003*s,y-.026-.006*sin(2*i),z+.001]],
            .0043,i%2?accent:dye,spine);
        }
      });
    }

  }
  if(!loose.length)return;
  let motion=0;
  return ({time=0,dt=0,action='idle'})=>{
    const target=action==='idle'||action==='seat'?0:action==='walk'||action==='wave'?.5:1;
    motion+=(target-motion)*(dt?1-Math.exp(-dt*9):1);
    const phase=time*7.8;
    for(const {p,rest,influence,side} of loose){
      const lateral=motion*.115*sin(phase+side*.24);
      const flutter=motion*.063*(1+cos(phase*2+side*.22));
      for(let i=0;i<p.count;i++){
        const j=3*i,w=influence[i];
        p.setXYZ(i,rest[j]+lateral*w,rest[j+1]+.5*flutter*w,rest[j+2]+flutter*w);
      }
      p.needsUpdate=true;
    }
  };
};
})();
