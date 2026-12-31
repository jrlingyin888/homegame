// The town owns the save slots, music and avatar. Only mount the workshop while in use.
window.makeSchoolPortal=function({collection,getScene,onBagChange,goSchool,track,music,setMusic,canPlay,openKit,weather,provisions,packProvisions}){
  const panel=document.createElement('dialog');
  panel.id='school-panel';
  panel.setAttribute('aria-label','我的上学日');
  document.body.append(panel);
  let frame,routeState=null,context;
  function ring(delivered=false){
    try{
      context??=new (window.AudioContext||window.webkitAudioContext)();
      if(context.state==='suspended')context.resume().catch(()=>{});
      (delivered?[523,659,784,1046]:[1568,1976]).forEach((frequency,i)=>{
        const at=context.currentTime+.11*i;
        const oscillator=context.createOscillator(),gain=context.createGain();
        oscillator.frequency.value=frequency;
        gain.gain.setValueAtTime(.0001,at);
        gain.gain.exponentialRampToValueAtTime(.09,at+.009);
        gain.gain.exponentialRampToValueAtTime(.0001,at+.7);
        oscillator.connect(gain);gain.connect(context.destination);
        oscillator.start(at);oscillator.stop(at+.75);
      });
    }catch{}
  }
  let lastBag=window.Shelf.key(collection.bag());
  function refresh(){
    const bag=collection.bag(),id=window.Shelf.key(bag);
    onBagChange?.(bag,id!==lastBag);lastBag=id;
    getScene()?.wearBag?.(bag);
  }
  function reset(){
    routeState=null;lastBag=window.Shelf.key(collection.bag());
    getScene()?.stopTrip?.();
    refresh();
  }
  function leave({school,spot}={}){
    if(!frame)return;
    const child=frame.contentWindow;
    routeState=child?.saveRide?.()||routeState;
    panel.close();
    try{child?.releaseSchool?.()}finally{frame.remove();frame=null;}
    refresh();
    if(school)goSchool();
    else if(spot)getScene()?.parkBike(spot);
  }
  function open(mode){
    if(frame||!canPlay(mode))return;
    collection.sync();
    const source=document.getElementById('workshop-source');
    frame=document.createElement('iframe');
    frame.id='school-frame';
    frame.title=`${TownPlayer.name}的上学日`;
    const ridingOnCampus=()=>frame?.contentWindow?.ridingOnCampus?.()===true;
    frame.school={mode,routeState,collection,music:music(),setMusic,ring,leave,flat:document.body.classList.contains('picture-school'),
      canDepart:to=>canPlay(to,leave),openKit,weather,
      provisions:()=>provisions(ridingOnCampus()),
      packProvisions:(lunch,water,items)=>packProvisions(lunch,water,ridingOnCampus(),items)};
    if(source)frame.srcdoc=JSON.parse(source.textContent);
    else frame.src='school/frame.html';
    panel.showModal();
    panel.append(frame);
    frame.focus();
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();leave()});
  document.getElementById('town-studio').onclick=()=>open('studio');
  document.getElementById('town-gallery').onclick=()=>open('gallery');
  return {bag:collection.bag,open,track,ring,refresh,reset};
};
