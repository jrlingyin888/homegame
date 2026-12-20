// Original 16-bar tune for the town. Render once so the loop keeps time on slow devices.
(function(){
  'use strict';
  const bars=[
    // bass, fifth, third, melody in eighth notes (0 lets the last note ring)
    [48,55,64, 67,0,72,0,76,74,72,0],
    [43,50,59, 71,0,0,67,0,0,64,0],
    [45,52,60, 64,0,69,0,72,71,69,0],
    [41,48,57, 67,0,0,0,0,64,65,0],
    [48,55,64, 67,0,72,0,76,0,79,0],
    [47,55,62, 74,0,0,71,0,67,0,0],
    [41,48,57, 69,0,72,0,69,67,65,0],
    [43,50,59, 62,0,0,0,0,0,64,65],
    [45,52,60, 69,0,0,72,0,76,0,0],
    [40,47,55, 79,0,76,0,74,0,71,0],
    [41,48,57, 72,0,0,69,0,65,0,0],
    [48,55,64, 64,0,0,0,0,67,72,0],
    [38,45,53, 74,0,77,0,76,74,72,0],
    [43,50,59, 71,0,0,67,0,69,71,0],
    [41,48,57, 72,0,0,69,0,67,64,0],
    [48,55,64, 60,0,0,0,0,0,0,0]
  ];
  async function render(){
    const rate=24000,beat=60/72,seconds=bars.length*4*beat;
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const mix=new Offline(1,Math.ceil(rate*seconds),rate);
    function note(key,at,volume,length){
      const end=Math.min(at+length,seconds-.01);
      const envelope=mix.createGain();
      envelope.gain.setValueAtTime(0,at);
      envelope.gain.linearRampToValueAtTime(volume,at+.035);
      envelope.gain.exponentialRampToValueAtTime(.00005,end);
      envelope.connect(mix.destination);
      const tone=mix.createOscillator();
      tone.frequency.value=440*2**((key-69)/12);
      tone.setPeriodicWave(timbre);
      tone.connect(envelope);
      tone.start(at);tone.stop(end);
    }
    const timbre=mix.createPeriodicWave(new Float32Array(5),new Float32Array([0,1,.22,.09,.036]));
    bars.forEach(([bass,fifth,third,...melody],i)=>{
      const at=i*4*beat;
      note(bass,at,.047,3.8);
      note(fifth,at+beat,.033,2.7);
      note(third,at+2*beat,.035,2.7);
      if(i!==bars.length-1)note(fifth,at+3*beat,.024,2.4);
      melody.forEach((key,j)=>{
        if(key)note(key,at+j*beat/2+.025,j%2?.046:.067,2.6);
      });
    });
    return mix.startRendering();
  }
  window.makeTownMusic=function(){
    // A separate context lets the player pause only the music, including mid-note.
    let context=null;
    return function play(enabled){
      if(!enabled&&!context)return;
      try{
        if(!context){
          const Audio=window.AudioContext||window.webkitAudioContext;
          context=new Audio();
          render().then(buffer=>{
            const loop=context.createBufferSource();
            loop.buffer=buffer;loop.loop=true;
            loop.connect(context.destination);loop.start();
          }).catch(()=>context.close());
        }
        if(enabled&&context.state!=='running')context.resume().catch(()=>{});
        if(!enabled&&context.state!=='suspended')context.suspend().catch(()=>{});
      }catch{} // Audio is optional on older browsers.
    };
  };
})();
