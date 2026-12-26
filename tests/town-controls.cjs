// Kitchen, lunch and water actions in the WebGL town finish only while the
// player is holding a control. Let the dialog close before reading the save.
module.exports=function townControls(page,picture){
  const routine=page.locator('#routine[open]');
  return async function click(target){
    const button=typeof target==='string'?page.locator(target).first():target;
    if(picture)return button.tap();
    await button.click();
    if(!await routine.isVisible())return;
    await page.keyboard.down('Enter');
    try{
      await routine.waitFor({state:'hidden',timeout:15000});
    }finally{
      await page.keyboard.up('Enter');
    }
  };
};
