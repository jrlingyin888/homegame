// These are the actual food portions in the town save. The lesson checklist
// also includes empty containers, so it cannot authorize consuming anything.
window.SchoolLunch=(()=>{
  'use strict';
  const rules=window.YardRules;
  const name=key=>rules.recipes[key].name;
  const code=(food,water)=>food?(water?'both':'lunch'):(water?'water':'none');
  const supplies=l=>({meals:l.lunchBox.map(name),cups:l.flask,packedLunch:l.packedLunch,packedWater:l.packedWater});
  const action=(id,label,disabled=false)=>`<button type="button" data-lunch-action="${id}" ${disabled?'disabled':''}>${label}</button>`;
  function tray(l,home,desk=false){
    const meals=l.lunchBox,hasLunch=meals.length>0;
    if(!home&&!desk&&!l.packedLunch&&!l.packedWater)return '';
    const available=Object.keys(l.portions).filter(k=>k!=='lemonade'&&l.portions[k]>0);
    const canAdd=home&&!l.packedLunch&&meals.length<2;
    const dishes=home||l.packedLunch?meals:[];
    const water=(home||l.packedWater)?l.flask:0;
    const slots=[0,1].map(i=>{
      const kind=dishes[i];
      if(!kind)return '<span class="bento-well empty">空格</span>';
      const icon=window.TownPlay.art(kind)||'<i class="meal-art" data-meal="'+kind+'"></i>';
      return '<span class="bento-well">'+icon+'<b>'+name(kind)+'</b></span>';
    }).join('');
    const items=[...new Set(dishes)];
    const controls=[];
    if(desk)controls.push('<button type="button" data-tool="desk">坐到我的课桌</button>');
    if(canAdd)for(const key of available)controls.push(action('packMeal:'+key,'＋ 装一份'+name(key)));
    if(home&&hasLunch&&!l.packedLunch)for(const key of items)controls.push(action('unpackMeal:'+key,'取出'+name(key)));
    if((!home&&l.packedLunch)||(home&&hasLunch)){
      if(!desk&&l.clean<=60)controls.push(action('wash','先洗手'));
      else for(const key of items)controls.push(action('eatBox:'+key,(desk?'去课桌吃':'吃一份')+name(key),l.full>=95));
    }
    if(home){
      const withWater=!!water||l.packedWater;
      if((hasLunch&&!l.packedLunch)||(water&&!l.packedWater)){
        const title=hasLunch&&withWater?'饭盒和水壶一起放进书包':hasLunch?'把饭盒放进书包':'把水壶放进书包';
        controls.push(action('schoolBag:'+code(hasLunch,withWater),title));
      }
      if(l.packedLunch||l.packedWater)controls.push(action('schoolBag:none','从书包取出'));
      if(!hasLunch&&!available.length)controls.push('<button data-tool="walk-kitchen">去灶台做饭</button>');
      if(window.makeSchoolPortal&&(l.packedLunch||l.packedWater))controls.push('<button data-tool="studio">去书包屋整理</button>');
    }else if(l.packedWater)controls.push('<button data-tool="flask">'+(desk?'去课桌喝水':'打开随身壶')+'</button>');
    const caption=home?(l.packedLunch?'饭盒已装包':'我的双格饭盒'):'书包里的午餐';
    const note=desk&&!l.packedLunch&&!l.packedWater?'没有带午餐和水壶，也可以坐到课桌前看看。':
      (home?hasLunch:l.packedLunch)&&l.full>=95?'吃饱啦，留到饿了再吃。':
      home&&!hasLunch&&!available.length?'在灶台做好饭菜，再从餐桌装进饭盒。':'';
    return `<section class="lunch-tray"><header><b>${caption}</b><small>${l.packedWater?'已带水壶':home?'随身壶':'没带水壶'} · ${water} 杯</small></header>
      <div class="bento">${slots}</div>${note?'<p>'+note+'</p>':''}<div class="bento-tools">${controls.join('')}</div></section>`;
  }
  return {code,supplies,tray};
})();
