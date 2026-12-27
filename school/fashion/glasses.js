// Curved miniature frames in the same bind space as the character's eyes.
(function(){
  'use strict';
  const {sin,cos,PI,pow,sign,abs}=Math;
  const turn=PI*2,head='head',cx=.109,cy=1.601;
  const sides=[-1,1];
  const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(turn*i/n));
  const power=(u,n)=>sign(u)*pow(abs(u),n);
  const profiles={
    round:()=>loop(54,t=>[.086*cos(t),.086*sin(t)]),
    square:()=>loop(56,t=>[.091*power(cos(t),.61),.078*power(sin(t),.61)]),
    sun:()=>loop(56,t=>[.094*power(cos(t),.77)*(1+.084*sin(t)),.082*power(sin(t),.73)+.002]),
    cat:()=>loop(56,t=>[.087*cos(t),.081*sin(t)+.006*cos(t)]),
    // A rounded notch stays above the long upper lashes.
    heart:()=>[
      [0,.074],[.026,.093],[.054,.092],[.083,.074],[.092,.043],[.086,.011],
      [.064,-.029],[.031,-.073],[0,-.097],[-.031,-.073],[-.064,-.029],
      [-.086,.011],[-.092,.043],[-.083,.074],[-.054,.092],[-.026,.093]
    ],
    flower:()=>loop(84,t=>{
      const r=.089-.008*cos(7*(t-PI/2));
      return [r*cos(t),r*sin(t)];
    })
  };
  // Wrap the frame around the cheeks. Lift the upper edge off the fringe.
  const depth=(x,y)=>.255-.90*x*x+.21*Math.max(0,y-1.625)+.08*Math.min(0,y-1.6);
  window.sewGlasses=function sewGlasses(k,id){
    if(!Object.hasOwn(profiles,id))return;
    const {T,part,thread,oval,color,accent,white}=k;
    const sun=id==='sun',cat=id==='cat',heart=id==='heart';
    const rim=({round:.0068,square:.008,flower:.0086,heart:.0093,cat:.0087,sun:.0104})[id];
    const coords=profiles[id](),gold='#ffcb70';
    const glass=[],index=[];
    let glassCount=0;
    for(const s of sides){
      function place(u,v,d=0){
        const x=s*(cx+u),y=cy+v;
        return [x,y,depth(x,y)+d];
      }
      const path=new T.CatmullRomCurve3(coords.map(([x,y])=>new T.Vector3(...place(x,y))),true);
      part(new T.TubeGeometry(path,112,rim,10,true),color,head);

      // Curve the hinged arms around her side locks and tuck behind the ears.
      const hinge=({round:.084,square:.091,cat:.086,sun:.095,heart:.084,flower:.085})[id];
      const end=place(hinge,.021);
      const arm=[end,[s*.226,1.62,.216],[s*.251,1.613,.196],
        [s*.266,1.602,.165],[s*.269,1.59,.126],[s*.265,1.579,.085],[s*.261,1.56,.037]];
      thread(arm.slice(0,4),sun?.009:.0075,color,head);
      thread(arm.slice(3),.008,accent,head);
      oval(...arm[3],.009,.009,.009,gold,head);
      oval(...place(hinge,.021,.003),.016,.013,.011,color,head);
      oval(...place(hinge+.004,.021,.012),.006,.006,.005,accent,head);
      if(cat){
        thread([[.013,.08],[.043,.098],[.083,.115],[.086,.072],[.083,.026]].map(p=>place(...p)),.0085,color,head);
        const tips=[[.022,.082],[.079,.109],[.081,.044]];
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(tips.flatMap(p=>place(...p,-.002)),3));
        g.setIndex([0,1,2]);
        part(g,accent,head);
        oval(...place(.082,.106,.006),.007,.007,.005,white,head);
      }
      if(heart||id==='flower'){
        // A contrasting two-tone daisy at the outside corners.
        const at=heart?[.081,.058]:[.075,.05];
        for(let j=0;j<5;j++){
          const a=j*turn/5+.24;
          oval(...place(at[0]+.012*cos(a),at[1]+.012*sin(a),.012),.01,.007,.006,accent,head,a*s);
        }
        oval(...place(...at,.018),.008,.008,.005,gold,head);
      }
      if(id==='square'||sun){
        thread([place(.06,.066,.007),place(.073,.061,.007),place(.082,.052,.007)],.0031,accent,head);
      }
      // Fine lacquer highlights remain clear of the pupils.
      if(!heart&&id!=='flower'){
        thread([place(-.072,.03,.003),place(-.069,.039,.003),place(-.063,.048,.003)],sun?.003:.0023,white,head);
        oval(...place(-.072,.018,.003),.0023,.0023,.0023,white,head);
      }
      if(sun){
        const count=72;
        glass.push(...place(0,0,-.003));
        for(let i=0;i<count;i++){
          const {x,y,z}=path.getPointAt(i/count);
          glass.push(x,y,z-.002);
          index.push(glassCount,glassCount+1+i,glassCount+1+(i+1)%count);
        }
        glassCount+=count+1;
      }
    }
    const dx=sun?.016:id==='round'?.024:.022;
    thread([[-dx,cy+.006,.256],[-.013,cy+.013,.259],[0,cy+.015,.26],
      [.013,cy+.013,.259],[dx,cy+.006,.256]],sun?.008:.006,cat||heart?color:accent,head);
    if(sun){
      thread([[-.038,cy+.053,.259],[0,cy+.058,.261],[.038,cy+.053,.259]],.004,accent,head);
    }
    // Bake the solid details before adding translucent lenses.
    if(!k.display)k.batch?.();
    if(sun){
      const g=new T.BufferGeometry();
      // Keep the lens material isolated even when the host rebatches the kit.
      g.setAttribute('position',new T.Float32BufferAttribute(glass,3).setUsage(T.StreamDrawUsage));
      g.setIndex(index);
      // Keep an identical custom rim dye from sharing the lens's opacity.
      const dye=['#303764','#303765','#303766'].find(t=>![color,accent].some(a=>a.toLowerCase()===t));
      const lens=part(g,dye,head);
      Object.assign(lens.material,{transparent:true,opacity:.39,depthWrite:false,roughness:.36,forceSinglePass:true});
      lens.castShadow=false;
    }
  };
})();
