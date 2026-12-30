// Advance browser time, keeping all real save, timer and wake-up checks active.
module.exports=async function townClock(page){
  await page.clock.setFixedTime(new Date(2026,11,29,8,0));
  async function advance(delta){
    const now=await page.evaluate(()=>Date.now());
    await page.clock.setFixedTime(new Date(now+delta));
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  }
  return {
    minutes:n=>advance(n*60000),
    tomorrow:()=>advance(86400000),
    cooked:async()=>{
      const remaining=await page.evaluate(()=>{
        const save=JSON.parse(localStorage.getItem('xiaoman.courtyard.2d.v1'));
        return (save.time?.kitchen||0)-Date.now();
      });
      if(remaining>0)await advance(remaining);
    }
  };
};
