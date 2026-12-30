// Small things at home use the same clock, diary, inventory and hygiene as
// the kitchen. Only the day's unfinished jobs need to be saved.
(function(root){
  'use strict';
  const names={
    plant:'盆栽',read:'书架',drawer:'小柜子',tidy:'玩具箱',art:'画画桌',record:'留声机',photo:'全家福',
    clock:'时钟',artwork:'挂画',lamp:'台灯',trinket:'小摆件',rug:'地毯',tea:'茶几',sink:'洗手台',
    toilet:'马桶',fruit:'料理台',washer:'洗衣机',clothes:'晾衣绳',seed:'育苗桌',herbs:'屋顶花圃',
    jug:'浇花壶',barrel:'蓄雨桶',oven:'面包炉',bread:'面包台',gear:'齿轮',space:'星图桌',
    orbit:'行星仪',fish:'鱼缸',rocket:'火箭模型',flowers:'花房',timepiece:'钟楼',stars:'天文台'
  };
  const limits={dough:2,water:3,herbs:15,seed:1,fish:1,flowers:3,page:2,washed:1,art:2};
  const valid=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>
    Object.hasOwn(limits,k)&&Number.isInteger(n)&&n>=0&&n<=limits[k]);
  const clips={plant:'water',read:'collect',drawer:'collect',tidy:'collect',art:'prep',sink:'wash',
    toilet:'table',fruit:'wash',washer:'wash',clothes:'table',seed:'sow',herbs:'water',jug:'collect',
    barrel:'collect',oven:'serve',bread:'prep',fish:'sow',gear:'prep'};
  function act(s,key,{pass,record,time,ok,no,side}){
    if(!Object.hasOwn(names,key))return no('这里暂时不能用。');
    const l=s.life,t=l.homeCare||{},line=(message,minutes=5)=>{
      l.homeCare=t;pass(s,minutes);record(s,message);return ok(message);
    };
    switch(key){
      case 'sink': l.clean=100;return line('搓搓手心和指缝，冲净泡沫，关好水龙头。');
      case 'toilet': l.clean=Math.min(l.clean,52);return line('盖好盖子，按下冲水键。再去洗手台洗手吧。');
      case 'washer':
        if(l.line!=='basket'||t.washed)return no('衣服已经洗过了，去晾衣绳看看。');
        t.washed=1;return line('按颜色分好，衣服洗净了。去晾衣绳把它们晾起来吧。',15);
      case 'fruit':if(!s.bag.apple)return no('随身篮里没有苹果，去果园摘一个吧。');
        l.clean=100;return line('洗净双手和苹果。想尝一口就去餐桌吧。');
      case 'seed':
        if(t.seed)return no('种子已经埋好，等它慢慢发芽吧。');
        t.seed=1;return line('装土、撒种、盖薄土。拿起浇花壶，去照顾花圃吧。');
      case 'jug':case 'barrel':
        if(t.water===3)return no('壶里还有水，去浇屋顶的花吧。');
        t.water=3;return line('接了三份雨水。雨水能浇花，不能直接喝。');
      case 'herbs':{
        const plot=side??1;
        if(!Number.isInteger(plot)||plot<1||plot>4)return no('选一块花圃吧。');
        const bit=1<<(plot-1);
        if(t.herbs&bit)return no('这块土还是湿的，等明天再看看。');
        if(!t.water)return no('浇花壶空了，先去蓄雨桶接点水。');
        t.water--;t.herbs=(t.herbs||0)|bit;
        return line(t.herbs===15?'屋顶的四块花圃都浇好啦！':t.water?'浇好这块了，壶里还剩 '+t.water+' 份水。':'浇好这块了。水壶空了，去接水吧。');
      }
      case 'flowers':{
        if(side!==1&&side!==2)return no('点左边或右边的花苗吧。');
        const both=(t.flowers||0)|side;
        if(both===t.flowers)return no('这边的土已经湿了。');
        t.flowers=both;return line(both===3?'两边都开花了，今天的花房照顾好啦！':'这一边浇好了，再去看看另一边。');
      }
      case 'bread':
        if(s.time?.dough>s.time?.now)return no('面团在发酵，等计时器亮起来再去烤。');
        if(t.dough)return no(t.dough===1?'面团发好了，去点面包炉吧。':'今天的面包做好了，去餐桌尝尝吧。');
        if(l.clean<60)return no('揉面前，先洗干净双手。');
        t.dough=1;return line(s.time?'揉好啦。等 5 分钟发好面，再请大人帮忙烤。':'用工坊的面粉和水揉好面，等面团发起来了。请大人帮忙烤。',30);
      case 'oven':
        if(s.time?.dough>s.time?.now)return no('面团还在慢慢长大，还要 '+Math.ceil((s.time.dough-s.time.now)/60000)+' 分钟。');
        if(t.dough!==1)return no(t.dough?'今天已经做过面包了。':'先到面包台揉面团吧。');
        t.dough=2;s.bag.bread++;return line('大人帮忙烤好，晾凉了。随身篮里多了一份面包！',20);
      case 'fish':
        if(t.fish)return no('小鱼已经吃饱啦，明天再喂。');
        t.fish=1;return line('撒一点鱼食，三条小鱼游过来啦！');
      case 'read':{
        const page=t.page||0;t.page=(page+1)%3;
        return line(['小豆子睡进湿润的泥土，种皮慢慢裂开了。','小豆子先伸出根，再把嫩芽探出地面。','叶子舒展开来，接住阳光。小豆苗长高啦！'][page]);
      }
      case 'art':{
        const n=t.art||0;t.art=(n+1)%3;
        return line(['先画一个金黄的太阳。','再添一座红屋顶的小房子。','门前种满花，画好我的家啦！'][n]);
      }
      case 'rug':l.energy=Math.min(100,l.energy+2);return line('站在软垫上，伸伸胳膊，放松一下。');
      case 'plant':return line('摸摸盆土，只给干的地方补一点水。');
      case 'drawer':return line('把常用的东西放在最前面，轻轻关好柜子。');
      case 'tidy':return line('积木放一格，小车放一格，玩具收好啦。');
      case 'gear':return line('转一个齿轮，旁边咬合的齿轮就反着转。');
      case 'rocket':return line('三、二、一，点火！火箭把气体往下喷，自己往上飞。');
      case 'space':return line('把七颗星连起来，像一把长柄勺。去天文台找找看。');
      case 'orbit':return line('地球绕太阳转一圈，就是一年。');
      case 'record':return line('轻轻放下唱针，看看唱片怎样转动。');
      case 'photo':return line('这张全家福里，小满站在爸爸妈妈中间。');
      case 'artwork':return line('轻轻擦掉画框上的灰，把画挂正。');
      case 'trinket':return line('用软布擦一擦，摆件亮起来了。');
      case 'clock':return ok('现在是 '+time(l.minute)+'。短针看小时，长针看分钟。');
      case 'stars':return line('在天文台找到了新的观测目标。');
      case 'timepiece':return line('分针走一圈，时针走一大格。');
      default:return no('选一件想做的事吧。');
    }
  }
  const api={names,clips,valid,act};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.HomeActions=api;
})(globalThis);
