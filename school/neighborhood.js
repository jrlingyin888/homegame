// Housing and disposal confirmations share a small local panel. Transactions
// go through the same durable commit as the mall, never through the gallery.
window.makeNeighborhood=function({read,commit,go,tour,move,work}){
  const H=Household,G=TownGoods,dlg=document.createElement('dialog');
  dlg.id='household';document.body.append(dlg);
  const desc={
    mint:['薄荷花廊','花廊厨房 · 屋顶菜圃','玻璃花房'],
    peach:['杏桃钟楼','中央旋梯 · 圆塔书窝','钟楼内室'],
    sky:['星月阁楼','挑空中厅 · 空中连廊','圆顶天文台']
  };
  const button=(action,label,cls='',disabled=false)=>'<button data-hh="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  const art=id=>document.getElementById('home-pictures').content.querySelector('[data-id='+id+']').getAttribute('src');
  const label=id=>id==='scrap'?'厨余和包装':H.supply.includes(id)?YardRules.names[id]:G.get(id)?.name||HomeLayout.originals[id];
  const groups=list=>Array.from(new Set(list),id=>[id,label(id)+(list.indexOf(id)===list.lastIndexOf(id)?'':' × '+list.filter(v=>v===id).length)]);
  const nameList=list=>groups(list).map(([,name])=>name).join('、');
  const cap=(a,b)=>'<span class="hh-count">'+a+' / '+b+'</span>';
  const text=(message='')=>message?'<p role="status" class="hh-notice">'+message+'</p>':'';
  let ticket='',selected='mine';
  function panel(title,sub,body,wide=false){
    dlg.classList.toggle('hh-wide',wide);
    dlg.innerHTML='<header><div><small>'+sub+'</small><h2>'+title+'</h2></div>'+button('close','关闭')+'</header>'+body;
    if(!dlg.open)dlg.showModal();
    dlg.scrollTop=0;
  }
  function shop(message=''){
    const s=read(),e=G.read(s),now=H.key(e),coins=G.available(s);
    const cards=Object.entries(desc).map(([id,[name,rooms,feature]])=>{
      const owns=H.has(e,id),price=H.prices[id],short=Math.max(0,price-coins);
      return '<article class="'+id+'"><img src="'+art(id)+'" alt="'+name+'"><h3>'+name+'</h3><p>'+rooms+'</p><p>三楼通往'+feature+'</p>'+
        '<strong>'+price+' 元</strong><small>'+(owns?now===id?'正在住':'已买下':short?'还差 '+short+' 元':'够钱啦')+'</small><div class="hh-row">'+
        button('look:'+id,'看房')+button('ask:'+id,owns?now===id?'回家':'搬回':'买下','hh-main',!owns&&!!short)+'</div></article>';
    }).join('');
    panel('挑一栋自己的房子','劳动零钱　'+coins+' 元　·　现在住在'+H.names[now],
      text(message)+'<div class="hh-houses">'+cards+'</div><p>买一次就能一直住。新家的家具自己摆，搬回旧家会记得上次的布置。</p><div class="hh-row">'+
      (now!=='start'?button('ask:start','搬回最初的家'):'')+button('work','去赚零钱','hh-main')+'</div>',true);
  }
  function ask(id){
    const s=read(),e=G.read(s),owns=H.has(e,id);
    if(id===H.key(e)){dlg.close();move(1);return;}
    if(!owns&&G.available(s)<H.prices[id])return shop('还差 '+(H.prices[id]-G.available(s))+' 元，一起去赚零钱吧。');
    panel((owns?'搬回':'买下')+H.names[id]+'？',owns?'已经拥有 · 搬家免费':'付完还剩 '+(G.available(s)-H.prices[id])+' 元劳动零钱',
      (desc[id]?'<img class="hh-cover" src="'+art(id)+'" alt="">':'')+
      '<p>'+(owns?'上次摆好的家具会回到原位。':'买过的家具和玩具都装进布置箱，等你亲手布置。')+'衣服、书包、食材和其他物品都会跟着你。</p>'+
      '<div class="hh-row">'+button('shop','再想想')+button((owns?'move:':'buy:')+id,owns?'确认搬家':'付 '+H.prices[id]+' 元搬家','hh-main')+'</div>');
  }
  const hint='每天早上 8 点、傍晚 6 点，环卫员会来清运和打扫。';
  const ledger=()=>read().life.estate?.waste||H.empty(read());
  function bagRows(list,inBag){
    return groups(list).map(([id,name])=>'<div class="hh-line"><b>'+name+'</b>'+(id==='scrap'?'':button((inBag?'untie:':'restore:')+id,'取回'))+'</div>').join('');
  }
  function bin(message=''){
    const s=read(),e=G.read(s),w=ledger(),full=w.bin.length>=H.capacity;
    const available=selected==='mine'?e.owned.filter(id=>G.types[G.get(id).kind]):
      selected==='original'?H.loose.filter(id=>!e.removed?.includes(id)):H.supply.filter(id=>s.bag[id]>0);
    panel('家里的垃圾桶　'+cap(w.bin.length,H.capacity),'先整理，再带去回收点',
      text(message)+(w.bin.length?bagRows(w.bin,false):'<p>桶是空的。做完饭的厨余也会放在这里。</p>')+
      '<div class="hh-row">'+(w.bag.length?button('points','看看手里的袋子','hh-main'):button('tie','扎好袋子出门','hh-main',!w.bin.length))+'</div>'+
      (full?'<p>桶满啦，带去回收点吧。</p>':'<h3>想清理什么？</h3><div class="hh-row">'+
        [['mine','我买的'],['original','原家具'],['supplies','随身篮']].map(([k,n])=>button('tab:'+k,n,k===selected?'hh-tab':'')).join('')+'</div><div class="hh-things">'+
        (available.map(id=>button('check:'+id,(selected==='mine'?window.shopPicture(G.get(id)):'')+'<span>'+label(id)+(s.bag[id]?' × '+s.bag[id]:'')+'</span>')).join('')||'<p>这里还没有东西。</p>')+'</div>'));
  }
  function points(message=''){
    const w=ledger();
    panel('小镇回收点','手上有 '+w.bag.length+' 件　·　累计清运 '+w.cleared+' 件',
      text(message)+(w.bag.length?bagRows(w.bag,true):'<p>手里还没有垃圾袋。</p>')+
      '<h3>走到哪里去？</h3>'+H.stations.map(({id,name},i)=>'<div class="hh-line"><b>'+name+'</b><small>待清运 '+w.loads[i]+' 件</small>'+button('walk:'+id,'走过去','hh-main')+'</div>').join('')+
      '<p>'+hint+'</p>'+button('walk:homeBin','去家里的垃圾桶'));
  }
  function depot(id,message=''){
    const w=ledger(),i=H.stations.findIndex(a=>a.id===id);
    ticket=JSON.stringify(w.bag);
    panel(H.stations[i].name+'回收点','待清运 '+w.loads[i]+' 件　·　已清运 '+w.cleared+' 件',
      text(message)+(w.bag.length?'<p>袋子里有'+nameList(w.bag)+'。</p><b>投放后不能再取回。</b>':'<p>现在手里没有垃圾袋。</p>')+
      '<p>'+hint+'</p><div class="hh-row">'+button('points','查看回收点')+
      (w.bag.length?button('drop:'+id,'确认投放 '+w.bag.length+' 件','hh-main'):button('close','知道了','hh-main'))+'</div>');
  }
  dlg.addEventListener('click',e=>{
    const b=e.target.closest('[data-hh]');if(!b)return;
    const [cmd,id]=b.dataset.hh.split(':');
    if(cmd==='close'){dlg.close();return;}
    if(cmd==='shop')return shop();
    if(cmd==='look'){dlg.close();tour(id,0);return;}
    if(cmd==='ask')return ask(id);
    if(cmd==='work'){dlg.close();work();return;}
    if(cmd==='buy'||cmd==='move'){
      const r=commit(cmd==='buy'?'buyHouse':'houseStyle',id);
      if(!r.ok)return shop(r.message);
      dlg.close();move(1,r.message);return;
    }
    if(cmd==='walk'){dlg.close();go(id);return;}
    if(cmd==='points')return points();
    if(cmd==='tab'){selected=id;return bin();}
    if(cmd==='bin')return bin();
    if(cmd==='check')return panel('把'+label(id)+'放进桶里？','只放一件',
      '<p>会从原来的位置收走。送到回收点投放之前，还可以取回来。</p><div class="hh-row">'+button('bin','留下')+button('discard:'+id,'放进垃圾桶','hh-main')+'</div>');
    if(cmd==='tie'){
      const r=commit('tieBag');return r.ok?points(r.message):bin(r.message);
    }
    if(cmd==='discard')return bin(commit('discard',id).message);
    if(cmd==='restore')return bin(commit('rescue',id,'bin').message);
    if(cmd==='untie')return points(commit('rescue',id,'bag').message);
    if(cmd==='drop')return depot(id,commit('dropBag',id,ticket).message);
  });
  return {shop,ask,points,bin,depot};
};
