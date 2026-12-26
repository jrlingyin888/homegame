// Props share the town's vertex-colour batches. The water vessels are scaled
// copies of the three models on the kitchen shelf, including their water gauges.
window.makeKitchenTools=function({T,figure,piece,oval,cyl,box,twig,lathe,bake,shelf}){
  const root=piece(figure,0,0,0);
  root.name='Kitchen utensils';
  const group=()=>piece(root,0,0,0);
  const cream='#fff3ce',jade='#348977',green='#69b872',ink='#70442e',pink='#f28466',gold='#ffbf41';
  const pan=group(),lid=group(),tub=group(),burner=group(),spoon=group(),plate=group(),boxMeal=group();
  const fire=group(),tap=group(),table=group(),runner=group(),light=group();
  // Working surface and a striped cloth. Behind them the normal room stays visible.
  box(table,0,-.056,.70,2.13,.11,.98,'#c4915c',.038);
  box(table,0,-.35,.70,2.02,.57,.87,'#bb804d',.04);
  box(table,0,-.017,.70,2.14,.055,.99,'#f8dfab',.018);
  box(runner,0,0,.432,1.18,.016,.436,'#ffd894',.008);
  for(const x of [-.53,-.50,.50,.53])box(runner,x,.009,.432,.012,.004,.42,cream);
  box(tap,0,.008,.13,.63,.035,.45,'#8eaca4',.022);
  cyl(tap,0,.025,0,.196,.19,.022,'#72b6be',24);
  twig(tap,[-.27,0,.22],[-.27,.50,.22],.028,.027,'#819f9e');
  twig(tap,[-.27,.5,.22],[0,.5,.09],.027,.027,'#a8c6bf');
  twig(tap,[0,.5,.09],[0,.445,.09],.029,.028,'#78938b');
  oval(tap,-.27,.50,.22,.034,.035,.033,'#a8c6bf');
  box(tap,-.27,.28,.139,.128,.032,.068,jade,.015);
  box(burner,0,-.012,.042,.585,.055,.507,'#334f4c',.028);
  cyl(burner,0,.02,0,.217,.22,.032,'#5c6d65',24);
  cyl(fire,0,0,0,.197,.20,.015,'#ff8f43',24);
  oval(light,0,0,0,.022,.013,.022,'#93ed98');
  lathe(pan,0,0,0,[[0,0],[.14,0],[.187,.033],[.193,.14],[.17,.14],[.161,.045],[0,.045]],jade);
  cyl(pan,0,.145,0,.198,.195,.014,cream,28);
  cyl(pan,0,.155,0,.173,.175,.016,'#8c5b33',28);
  for(const s of [-1,1])box(pan,.22*s,.102,0,.097,.047,.073,'#d79556',.02);
  lathe(lid,0,0,0,[[0,0],[.187,0],[.196,.014],[.152,.047],[.096,.062],[0,.065]],'#9fd5b1');
  cyl(lid,0,.085,0,.041,.035,.046,ink);
  lathe(tub,0,0,0,[[0,0],[.116,0],[.156,.048],[.171,.123],[.165,.132],[.145,.132],[.123,.06],[0,.06]],'#fff7e4');
  cyl(tub,0,.097,0,.168,.163,.022,'#80b1be',24);
  cyl(tub,0,.133,0,.15,.145,.007,'#90d1d6',24);
  lathe(plate,0,0,0,[[0,0],[.13,0],[.169,.018],[.19,.041],[.188,.052],[.18,.052],[.155,.035],[0,.024]],cream);
  cyl(plate,0,.029,0,.153,.148,.01,'#f4c66e',24);
  // The spoon's origin is its bowl. Its local +Y axis leads to the handle.
  oval(spoon,0,0,0,.048,.016,.061,'#ffdaa0');
  twig(spoon,[0,0,0],[0,.28,-.015],.013,.017,'#c78243');
  oval(spoon,0,.28,-.015,.018,.019,.021,ink);
  box(boxMeal,0,.051,0,.446,.102,.252,pink,.042);
  box(boxMeal,0,.085,0,.456,.031,.261,'#e76c57',.015);
  for(const s of [-1,1]){
    box(boxMeal,s*.108,.097,0,.201,.036,.226,cream,.017);
    box(boxMeal,s*.108,.112,0,.181,.01,.199,'#ebd4ae',.005);
    box(boxMeal,s*.225,.069,0,.034,.054,.068,gold,.01);
  }
  // Different colours and silhouettes for the actual dish, the second
  // compartment and the bite carried by the spoon.
  const ingredients={};
  for(const [kind,tint,w,h] of [
    ['tomatoEgg','#ff5139',.086,.073],['stew','#fff5dc',.058,.10],
    ['gardenRice','#8654a6',.054,.115],['lemonade','#ffdb3f',.065,.081],
    ['carrotSlices','#ff923d',.048,.112]
  ]){
    const fruit=ingredients[kind]=group();
    oval(fruit,0,0,0,w,h,w,tint);
    if(kind==='stew')oval(fruit,0,.051,0,.058,.061,.058,'#f39087');
    if(kind==='gardenRice')oval(fruit,-.006,-.048,0,.062,.076,.062,tint);
    oval(fruit,-w*.28,h*.12,w*.90,.01,.024,.006,'#fff7ce');
    if(kind==='lemonade')continue;
    twig(fruit,[0,h*.93,0],[.011,h+.042,.012],.014,.009,jade);
    for(let i=0;i<4;i++){
      const angle=i*Math.PI*.5;
      const leaf=oval(fruit,Math.sin(angle)*.024,h,.024*Math.cos(angle),.017,.01,.048,green);
      leaf.rotation.set(kind==='stew'?-.78:.22,angle,0,'YXZ');
    }
  }
  ingredients.warmTomato=ingredients.tomatoEgg;
  ingredients.braisedEggplant=ingredients.gardenRice;
  ingredients.braisedRadish=ingredients.stew;
  const eggMix=group(),seasoning=group();
  cyl(eggMix,0,0,0,.147,.145,.012,'#f5af1e',24);
  for(let i=0;i<8;i++){
    const a=i*2.4,r=.12*Math.sqrt(i/8);
    oval(eggMix,r*Math.sin(a),.006,r*Math.cos(a),.015,.007,.033,'#ffdc5b').rotation.y=a+1.57;
    oval(seasoning,r*Math.sin(a),.01,r*Math.cos(a),.024,.015,.017,i%2?'#bc6d31':cream,true);
  }
  cyl(seasoning,0,0,0,.15,.15,.012,'#a45128',24);
  const spatula=group(),boxLid=group(),waterLevel=group(),pourLevel=group();
  // The blade is the pivot. Lift a bite onto the leading edge as the spatula turns.
  box(spatula,0,0,0,.097,.023,.133,'#ffd895',.011);
  for(const x of [-.024,0,.024])box(spatula,x,.012,0,.007,.003,.064,'#bc7743');
  twig(spatula,[0,0,0],[0,.31,-.015],.014,.022,'#be692c');
  twig(spatula,[0,.17,-.01],[0,.31,-.015],.024,.024,jade);
  box(boxLid,0,.137,0,.459,.046,.266,'#ec7958',.022);
  box(boxLid,0,.161,0,.394,.008,.214,'#ffb584',.004);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    oval(boxLid,.039*Math.sin(a),.166,.039*Math.cos(a),.031,.007,.031,cream,true);
  }
  oval(boxLid,0,.172,0,.029,.007,.029,gold);
  cyl(waterLevel,0,0,0,.071,.068,.009,'#58d8ee',24);
  cyl(pourLevel,0,0,0,.064,.057,.008,'#64daeb',24);
  const chunks=Array.from({length:16},(_,i)=>{
    const chunk=group();
    const color=['#e93929','#ffcd37','#ff8543','#ffea76'][i%4];
    oval(chunk,0,0,0,.044,.024,.032,color,true);
    oval(chunk,.016,.013,0,.027,.013,.021,i%2?'#fff4a7':'#ff7248',true);
    return chunk;
  });
  const dishes={};
  const palettes={
    plainRice:['#fffaed','#fffcf4'],tomatoEgg:['#e5482c','#ffd33d','#f57f3a'],colaWing:['#ae572a','#db8b39'],
    saltChicken:['#efc668','#ffdd90'],soup:['#fff9d2','#f5843d',green],stew:['#fff5ce','#ee9a56',green],
    gardenRice:['#7c4879',green,'#fff7e0'],lemonade:[gold,'#fff8bc'],apple:['#e94634','#fff1c7'],bread:['#cd8346','#fdc379'],
    milk:['#fff7dc'],lunch:['#fff7d5','#e94d35',green,gold],lemon:[gold,'#fff2aa'],tomato:['#f54c35','#ff8571'],
    omelette:['#f3a92b','#ffe066','#ffcb3d'],carrotSlices:['#eb6828','#ffab36'],warmTomato:['#dc4737','#f76e42'],
    braisedRadish:['#daa26a','#ffdf9a'],braisedEggplant:['#744178','#c38761','#9c5483'],panFish:['#ce8446','#fff1ca','#eab765']
  };
  for(const [food,colours] of Object.entries(palettes)){
    const bowl=group();
    const rice=['plainRice','soup','gardenRice','lunch'].includes(food);
    oval(bowl,0,0,0,.126,.045,.122,colours[0]);
    for(let i=0;i<(rice?31:15);i++){
      const phi=2.39996*i,r=.112*Math.sqrt(i/(rice?31:15));
      const p=oval(bowl,r*Math.sin(phi),.047-.027*(r/.114)**2,r*Math.cos(phi),
        rice?.022:.036,rice?.013:.027,rice?.035:.049,colours[i%colours.length],true);
      p.rotation.y=phi;
    }
    if(!['milk','lemonade','apple','tomato','lemon','bread','plainRice'].includes(food)){
      for(const s of [-1,1])oval(bowl,s*.022,.075,0,.035,.007,.014,green).rotation.z=s*.31;
    }
    dishes[food]=bowl;
  }
  bake(root);
  for(const [key,g] of Object.entries(dishes)){
    // One shared mesh can appear on the plate, in two slots and on the spoon.
    const pieces=[g];
    for(let i=1;i<4;i++){const copy=g.clone();root.add(copy);pieces.push(copy)}
    dishes[key]=pieces;
  }
  function vessel(id,scale){
    const item=shelf.getObjectByName(id).clone();
    item.position.set(0,0,0);item.scale.setScalar(scale);
    root.add(item);return item;
  }
  const kettle=vessel('electricKettle',.54),cup=vessel('waterCup',.59),flask=vessel('schoolFlask',.56);
  const spout=group();
  // A short parabolic ribbon falls from the moving spout to the vessel.
  const stream=[];
  const water=new T.MeshStandardMaterial({color:0x6fd9f4,roughness:.25,transparent:true,opacity:.84});
  const foam=new T.MeshStandardMaterial({color:0xfffef4,transparent:true,opacity:.48,depthWrite:false});
  const segment=new T.CylinderGeometry(1,1,1,10),puff=new T.SphereGeometry(1,10,8);
  for(let i=0;i<10;i++){const drop=new T.Mesh(segment,water);spout.add(drop);stream.push(drop)}
  const steam=group(),clouds=[];
  for(let i=0;i<9;i++){const cloud=new T.Mesh(puff,foam);steam.add(cloud);clouds.push(cloud)}
  const up=new T.Vector3(0,1,0);
  function flow(start,end,width){
    spout.visible=true;
    let prev=start;
    stream.forEach((mesh,i)=>{
      const t=(i+1)/stream.length;
      const point=start.clone().lerp(end,t);
      point.y=start.y+(end.y-start.y)*t*t;
      const line=point.clone().sub(prev);
      mesh.position.lerpVectors(prev,point,.5);
      mesh.scale.set(width,line.length()+.003,width);
      mesh.quaternion.setFromUnitVectors(up,line.normalize());
      prev=point;
    });
  }
  function vapour(center,t,power){
    steam.visible=true;steam.position.copy(center);
    clouds.forEach((m,i)=>{
      const u=(t*2.6+i*.37)%1;
      m.position.set(.062*Math.sin(i*1.4+u*3),u*.256,.034*Math.cos(i*4));
      m.scale.setScalar(.032*Math.sin(u*Math.PI)*power);
    });
  }
  function clear(){for(const o of root.children)o.visible=false}
  root.visible=false;
  return {root,clear,flow,vapour,spatula,boxLid,waterLevel,pourLevel,chunks,ingredients,eggMix,seasoning,kettle,flask,cup,pan,lid,tub,burner,fire,light,tap,plate,spoon,boxMeal,table,runner,dishes};
};
