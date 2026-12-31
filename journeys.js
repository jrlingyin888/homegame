// Each choice is generated from the current save. The rules run the same
// builder again on a clone, so stale buttons cannot spend or grant items twice.
(function(root){
  'use strict';
  const titles={
    shoes:'今天穿哪双鞋',pack:'自己收拾书包',savings:'我的第一笔零花钱',bedtime:'睡前的五分钟',
    visit:'朵朵不在家',potluck:'一人做一道菜',dog:'小狗今天谁来陪',party:'悄悄准备生日会',
    kite:'河岸公园放风筝',swap:'旧物交换小集市',post:'骑车去社区邮局',movie:'夏夜的露天电影',
    umbrella:'小黄伞书签',duty:'今天轮到我值日',locker:'我的小柜子',music:'雨滴变成歌',art:'窗边的小画展',
    beans:'豆子先长根还是叶',garden:'谁的番茄先变红',canteen:'食堂小帮手',tree:'相册里的香樟树',
    sports:'两个人的接力赛',library:'借一本带回家',bridge:'小桥上的朋友',find:'图书馆里的朵朵'
  };
  const ideas=Object.keys(titles).slice(0,12);
  const dailyLimits={
    shoes:4,bag:15,borrow:2,saved:1,bed:4,guest:1,visit:2,meal:3,dog:3,party:3,
    kite:3,swap:3,post:4,firstStop:3,secondStop:3,movie:3,duty:1,harvested:1,music:1,art:2,canteen:2,tree:2,sports:3,library:1,bridge:1
  };
  const limits={
    bank:999,sticker:1,kite:1,lamp:2,book:2,page:2,box:7,ball:2,photo:2,
    umbrella:4,ending:2,locker:2,artwork:3,film:2,beans:3,garden:3,lunch:1,
    note:Infinity,giftDay:Infinity,beanDay:Infinity,watered:Infinity,dutyDay:Infinity
  };
  const blank=spec=>Object.fromEntries(Object.keys(spec).map(k=>[k,0]));
  const fresh=()=>({...blank(limits),tune:'',notes:'',daily:blank(dailyLimits)});
  const exact=(o,spec,day,extra=0)=>o&&typeof o==='object'&&!Array.isArray(o)&&
    Object.keys(o).length===Object.keys(spec).length+extra&&Object.entries(spec).every(([k,max])=>
      Object.hasOwn(o,k)&&Number.isSafeInteger(o[k])&&o[k]>=0&&o[k]<=(max===Infinity?day:max));
  const addresses=['neighborHome','duoduoHome','library'];
  function deliveryRoute(d){
    return [d.firstStop,d.secondStop,6-d.firstStop-d.secondStop].map(n=>addresses[n-1]);
  }
  function validRoute(d){
    return d.post?!!(d.firstStop&&d.secondStop&&d.firstStop!==d.secondStop):!d.secondStop;
  }
  function valid(j,day){
    return !!(exact(j,limits,day,3)&&exact(j.daily,dailyLimits,day)&&validRoute(j.daily)&&
      typeof j.tune==='string'&&/^(?:[123]{3})?$/.test(j.tune)&&typeof j.notes==='string'&&/^[123]{0,2}$/.test(j.notes)&&
      (j.umbrella===4?j.ending>0&&j.giftDay>0:!j.ending&&!j.giftDay)&&
      (j.book>0||!j.page));
  }
  function morning(s){
    const j=s.journal;
    if(j.watered===s.day-1&&j.garden>0&&j.garden<3)j.garden++;
    j.daily=blank(dailyLimits);
    j.notes='';
  }
  const books=['','小狐狸和雨伞','月亮面包店'];
  const story=[
    '小满背好书包，带上了小黄伞。朵朵推开绿屋顶小屋的门，笑着问，“太阳这么亮，还会下雨吗？”',
    '图书馆里，小狐狸撑着伞，站在开花的树下。朵朵翻了好几页，“它到底在等谁呀？”',
    '放学时，桥上飘起一阵太阳雨。小满把伞往朵朵那边挪了挪。朵朵笑了，“我知道小狐狸在等谁啦！”',
    '书的最后一页，小狐狸身边多了一只小兔。她们一起画了小黄伞书签，系上橙色的线。明天让它陪谁呢？'
  ];
  const away=s=>s.day%2===0&&!s.journal.daily.guest&&!s.journal.daily.visit;
  function build(s,id){
    if(!Object.hasOwn(titles,id))return null;
    const j=s.journal,d=j.daily,rain=s.time?['rain','snow'].includes(s.time.kind):s.day%4===3,l=s.life;
    const out={id,title:titles[id],choices:[],done:false};
    function show(place,hint,done=false,progress=''){
      Object.assign(out,{place,hint,done,progress});
    }
    function offer(n,label,apply,minutes=5){
      out.choices.push({n,label,apply,minutes});
    }
    const goal=(k,n,label,stage,message,minutes)=>offer(n,label,()=>{d[k]=stage;return message;},minutes);
    const count=(key,max)=>Math.min(d[key],max)+' / '+max;
    switch(id){
      case 'shoes':{
        const weather=s.time?.kind==='snow'?'外面在下雪，路上湿滑。':rain?'窗上有雨点，门前有个小水洼。':'太阳出来了，今天很适合去跳绳。';
        show('home',weather+['出门穿哪一双？','运动鞋穿好啦。','雨靴扣好啦。','雨靴湿了，进屋前要做什么？','小雨靴在门廊排排坐，等风吹干。'][d.shoes],d.shoes===4||!rain&&d.shoes===1);
        if(d.shoes<3){
          if(d.shoes!==1)goal(id,1,'👟 运动鞋',1,rain?'别踩水，换双靴子试试。':'运动鞋轻轻的，去操场跳绳吧。');
          if(d.shoes!==2)goal(id,2,'🥾 小雨靴',2,rain?'不怕水啦！':'天气晴朗，试试轻便的运动鞋吧。');
          if(rain&&d.shoes===2)goal(id,3,'踩一踩水洼',3,'啪嗒！水珠跳到了靴尖上。');
        }
        if(d.shoes===3)goal(id,4,'放在门廊晾干',4,'靴筒撑开了，明天又能穿。');
        break;
      }
      case 'pack':{
        const supplies=['水壶','画本',j.book?'借来的绘本':'阅读课本','蜡笔'];
        const packed=supplies.filter((_,i)=>d.bag&(1<<i));
        show((d.bag&7)===7?'locker':'home',d.borrow===1?'同桌借你一盒蜡笔。用完了记得还哦。':
          (d.bag&7)!==7?'今天有美术和阅读课，别忘了喝水。书包里有'+(packed.join('、')||'一张课表')+'。':
          d.bag===15||d.borrow===2?'东西齐了。放好书包，去上课吧。':'到学校才发现少了蜡笔！可以自己补上，或向同桌借。',
          d.bag===15||d.borrow===2,packed.length+' / 4');
        if(!d.borrow){
          supplies.forEach((item,i)=>{if(!(d.bag&(1<<i)))offer(i+1,'＋ '+item,()=>{d.bag|=1<<i;return item+'放进书包啦。';},1);});
          if(d.bag===7)offer(5,'借一盒蜡笔',()=>{d.borrow=1;return '谢谢同桌！画好了一只小兔。';});
        }else if(d.borrow===1)offer(6,'还蜡笔，说谢谢',()=>{d.borrow=2;return '蜡笔一支不少，还给同桌了。';});
        break;
      }
      case 'savings':
        show('home','储蓄罐里有 '+j.bank+' 元，荷包里有 '+s.coins+' 元。'+(j.kite?'风筝买到了！去河岸公园试飞吧。':'攒够 3 元能买风筝，也可以花 1 元买贴纸。')+(j.sticker?' 小熊贴纸贴在了书包上。':''),!!d.saved,j.bank+' 元');
        if(j.bank<999&&s.coins)offer(1,'存 1 元',()=>{s.coins--;j.bank++;d.saved=1;return '叮！又存下了一枚硬币。';},1);
        if(j.bank&&Number.isSafeInteger(s.coins+1))offer(2,'取 1 元',()=>{s.coins++;j.bank--;return '从储蓄罐取回 1 元。';},1);
        if(!j.sticker&&s.coins)offer(3,'贴纸 · 1 元',()=>{s.coins--;d.saved=j.sticker=1;return '买了张小熊贴纸。';});
        if(!j.kite&&j.bank>=3)offer(4,'买风筝 · 3 元',()=>{j.bank-=3;d.saved=j.kite=1;return '用攒下的钱买了燕子风筝。';});
        break;
      case 'bedtime':{
        const page=j.book===1?'小狐狸把伞往小兔那边挪了挪，一起走回了家。':j.book===2?'月亮把最后一块面包分给了守夜的猫头鹰。':'月光照在窗台，一颗会发光的种子悄悄发芽了。';
        show('bedroom',['把牙刷挤上豆子大小的牙膏。','看看明天的天气，把衣服放在床头。',j.book?'翻开《'+books[j.book]+'》，从书签接着读。':'挑一本床头的小故事。',page,'床头亮起了'+(j.lamp===1?'星星':'小兔')+'灯。今天的准备都做好啦。'][d.bed],d.bed===4,count('bed',4));
        if(!d.bed)goal('bed',1,'刷牙漱口',1,'把小牙刷放回杯子。',1);
        if(d.bed===1)goal('bed',2,s.time?'准备明天的衣服':(s.day+1)%4===3?'备好雨衣':'叠好明天的衣服',2,'明天的衣服准备好了。',1);
        if(d.bed===2)offer(3,'读睡前故事',()=>{if(j.book)j.page=2;d.bed=3;return '读完了最后一页。';},2);
        if(d.bed===3)for(const n of [4,5])offer(n,n===4?'⭐ 星星灯':'🐰 小兔灯',()=>{j.lamp=n-3;d.bed=4;return '晚安，'+(root.TownPlayer?.name||'小满')+'。';},1);
        break;
      }
      case 'find':
        show('library',away(s)?'窗边的女孩合上了绘本。是朵朵！':'已经见到朵朵啦。',!away(s));
        if(away(s))offer(1,'一起看绘本',()=>{d.visit=2;j.note=0;return '跟着门上的小画，在图书馆找到了朵朵。';});
        break;
      case 'visit':{
        if(!away(s))out.title='朵朵的饼干盒';
        if(j.note&&j.note<s.day){
          out.title='朵朵来做客';
          show('home','叮咚！朵朵拿着你上次留的纸条，带着积木来敲门了。');
          offer(5,'开门，请朵朵进来',()=>{j.note=0;d.guest=1;return '朵朵到我家，一起搭了两座小屋。';});
        }else if(away(s)){
          show('duoduoHome',j.note?'纸条夹好了，明天在自己家等一等。':'门上画着一本摊开的书。猜猜朵朵去哪儿了？',!!j.note);
          if(!j.note)offer(4,'留纸条，约明天见',()=>{j.note=s.day;return '写好纸条，夹在绿门上。';});
          out.link='find';
        }else{
          const keepsakes=['积木小屋','小狗名牌','小黄伞书签'].filter((_,i)=>j.box&(1<<i));
          show('duoduoHome',(d.guest?'朵朵来过家里啦。':'')+(d.visit?'朵朵掀开了饼干盒。':'绿屋顶下传来了脚步声，敲敲门吧。')+
            (keepsakes.length?' 收藏了'+keepsakes.join('、')+'。':''),d.visit===2||!!d.guest);
          if(!d.visit)goal(id,1,'咚咚，敲门',1,'朵朵跑来开门了！',1);
          if(d.visit===1)for(const n of [2,3])offer(n,n===2?'拼小镇积木':'画小狗名牌',()=>{j.box|=1<<(n-2);d.visit=2;return '这件作品留在朵朵的饼干盒里了。';});
        }
        break;
      }
      case 'potluck':{
        const carrot=[s.stores.pantry,s.stores.fridge,s.bag].find(o=>o.carrot);
        show('table',['林奶奶带豆腐，朵朵带鸡蛋。我来准备胡萝卜吧。','家人帮忙切好菜了，来摆长桌。','三家人都到齐了，一家分一份！','留了一份田园菜粥，洗干净手就能尝。'][d.meal],d.meal===3,count('meal',3));
        if(!d.meal){
          if(carrot)offer(1,'带上胡萝卜 × 1',()=>{carrot.carrot--;d.meal=1;return '我带来了自家的胡萝卜。';});
          else goal('meal',4,'帮奶奶洗菜换胡萝卜',1,'帮忙洗了满满一篮菜，奶奶分给我一根胡萝卜。',15);
        }
        if(d.meal===1)goal('meal',2,'摆好三副碗筷',2,'长桌摆好了。');
        if(d.meal===2&&Number.isSafeInteger(l.portions.soup+1))offer(3,'分给三家人',()=>{l.portions.soup++;d.meal=3;return '邻里聚餐，大家各带了一份粥回家。';});
        break;
      }
      case 'dog':
        show('puppy','今天和'+(s.day%2?'朵朵':'林奶奶')+'轮班。'+(j.ball?'小狗叼来了你选的'+(j.ball===1?'红球':'蓝球')+'。':'')+
          (!l.helped?'先给小狗添一碗清水。':['顺着毛轻轻梳。','把小垫子洗干净。','选一个球送给它吧。','小狗抱着球睡着了。'][d.dog]),d.dog===3,count('dog',3));
        if(l.helped&&!d.dog)goal(id,1,'轻轻梳毛',1,'小狗摇了摇尾巴。');
        if(d.dog===1)goal(id,2,'洗垫子',2,'把垫子晾在绳子上。');
        if(d.dog===2)for(const n of [3,4])offer(n,n===3?'红球':'蓝球',()=>{j.ball=n-2;d.dog=3;return '小狗记住了它最喜欢的球。';});
        break;
      case 'party':
        show('neighborHome',['朵朵出门遛小狗了，先请林奶奶来帮忙。','把彩旗挂好，躲到沙发后面。','叮咚！朵朵回来了，快唱生日歌。想把哪张照片挂上墙？','朵朵笑得眼睛弯弯的，照片挂好了。'][d.party]+(j.photo?' 墙上有'+(j.photo===1?'彩旗下的合影':'小狗抢镜的合影')+'。':''),d.party===3,count('party',3));
        if(!d.party)goal(id,1,'写邀请信',1,'林奶奶带着蛋糕来啦。');
        if(d.party===1)goal(id,2,'挂彩旗，躲起来',2,'嘘，听见门铃了！');
        if(d.party===2)for(const n of [3,4])offer(n,n===3?'🎂 彩旗合照':'🐕 小狗合照',()=>{d.party=3;j.photo=n-2;return '生日快乐，朵朵！合照收进手记啦。';});
        break;
      case 'kite':{
        const wind=s.day%2?2:1;
        show('kitePark',[(j.kite?'拿出自己的燕子风筝。':'可以借朵朵的风筝，也能在家攒钱买一只。'),
          '飘带正往'+(wind===2?'左 ←':'右 →')+'飘，朝相反方向迎风跑。','朵朵松手了！慢慢放线，让风筝飞高。','风筝飞过了香樟树，尾巴在云下画了一个圈。'][d.kite],d.kite===3,count('kite',3));
        if(!d.kite)goal(id,3,j.kite?'请朵朵托住风筝':'借朵朵的风筝',1,'朵朵托起风筝，先看看飘带。');
        if(d.kite===1)for(const n of [1,2])goal(id,n,n===1?'← 向左跑':'向右跑 →',wind===n?2:1,wind===n?'风筝鼓起来了！':'线松了，试试迎着风跑。',1);
        if(d.kite===2)goal(id,4,'慢慢放线',3,'和朵朵一起把风筝送上天空。',10);
        break;
      }
      case 'swap':
        show(d.swap===1?'repair':'swapMeet',['把自己读完的旧绘本放在小布摊上。借来的图书要还给学校哦。','拼图少了一角。去修理铺找一块三角形。','小木片补好了，还差最后一步。','拼图里藏着一座小木桥，桥上有两把伞。'][d.swap],d.swap===3,count('swap',3));
        if(!d.swap)goal(id,1,'拿旧绘本换拼图',1,'摊主换给我一盒小镇拼图。');
        if(d.swap===1){goal(id,2,'● 圆形',1,'圆片滚走了，缺口有三个角。',1);goal(id,3,'▲ 三角形',2,'木工爷爷帮忙磨圆了木片的边。');}
        if(d.swap===2)goal(id,4,'把木片拼回去',3,'修好一盒旧拼图，又能和大家玩啦。');
        break;
      case 'post':{
        const labels=['林奶奶家','朵朵家','图书馆'];
        if(!d.post){
          const first=d.firstStop;
          show('postOffice',first?'第一站是'+labels[first-1]+'，再点一下第二站。剩下的信最后送。':'三封信，先送哪一封？在地图上点出第一站。',false,'选路线');
          labels.forEach((label,i)=>{
            if(i+1===first)return;
            offer((first?4:1)+i,label,()=>{
              if(!first){d.firstStop=i+1;return '第一站去'+label+'。';}
              d.secondStop=i+1;d.post=1;
              return '戴好头盔，和家人一起骑车送信啦！';
            },1);
          });
          break;
        }
        const route=deliveryRoute(d);
        const stop=route[d.post-1];
        const notes={
          neighborHome:['信封上画着老相册，是红屋顶那一户。','交给林奶奶','奶奶收到老朋友的信。'],
          duoduoHome:['这封信贴着绿屋顶和小花狗。','投进朵朵的信箱','邮筒里躺着朵朵的新明信片。'],
          library:['这封信有一枚蓝色的借阅章。','交给图书老师','图书老师收到了新书清单。']
        };
        show(stop||'postOffice',stop?notes[stop][0]:'三枚签收章集齐了，车子停回邮局。',!stop,(d.post-1)+' / 3');
        if(stop)goal(id,d.post+6,notes[stop][1],d.post+1,notes[stop][2]);
        break;
      }
      case 'movie':
        show('cinema',['把白床单展开，请家人帮忙夹牢。','给邻居们摆好矮凳，分一盘水果。','放映开始了！小兔点亮一盏灯，想去哪儿？','电影散场了，和大家把广场收干净。'][d.movie],d.movie===3,count('movie',3));
        if(!d.movie)goal(id,1,'挂好白幕布',1,'幕布在晚风里轻轻晃动。');
        if(d.movie===1)goal(id,2,'摆凳子，分水果',2,'灯光暗了下来。');
        if(d.movie===2)for(const n of [3,4])offer(n,n===3?'去河边':'穿过森林',()=>{
          d.movie=3;j.film=n-2;
          return n===3?'小兔的灯映在水里，河底亮起了第二个月亮。':'萤火虫跟着小兔回家，森林里亮起一条星星路。';
        },15);
        break;
      case 'umbrella':{
        const step=j.umbrella;
        const tomorrow=j.giftDay===s.day?'明天再来看看书签去了哪里。':j.ending===1?
          '朵朵摊开新画，小黄伞下多了两双沾泥的小鞋子。':'新同学乐乐在书签背面画了一只躲雨的小蜗牛，约你一起过桥。';
        show(['duoduoHome','library','bridge','duoduoHome',j.ending===1?'duoduoHome':'library'][step],(root.TownPlayer?.text(story[step]||tomorrow)??(story[step]||tomorrow)),step===4,Math.min(4,step+1)+' / 4');
        if(step<3)offer(step+1,['带伞，约朵朵出发','读到开花的树下','一起撑伞过桥'][step],()=>{j.umbrella++;return ['朵朵背起了书包。','放学再一起读完吧。','两个人肩并肩，走完了后半座桥。'][step];});
        if(step===3)for(const n of [4,5])offer(n,n===4?'留给朵朵':'夹回图书馆的书',()=>{j.umbrella=4;j.giftDay=s.day;j.ending=n-3;if(n===4)j.box|=4;return n===4?'朵朵把小黄伞书签放进了饼干盒。':'这把伞还会陪伴下一位小读者。';});
        break;
      }
      case 'duty':
        show('school',d.duty?'缺席同学的材料贴上了名字，放进了柜子。':(j.dutyDay?'桌上有同学留下的谢谢卡！':'')+'六盒蜡笔，五个同学来上课，要留几盒？',!!d.duty);
        if(!d.duty){goal(id,1,'两盒',0,'六减五，再数一数。',1);offer(2,'一盒',()=>{d.duty=1;j.dutyDay=s.day;return '值日时为没来的同学留了一盒蜡笔。';});}
        break;
      case 'locker':
        show('locker',j.locker?'认准'+(j.locker===1?'小鸭':'小熊')+'贴纸，水壶放右边。'+(j.book?'提醒我带上借来的书。':''):'给小柜子贴一只喜欢的小动物。',!!j.locker);
        for(const n of [1,2])if(j.locker!==n)offer(n,n===1?'🐥 小鸭':'🐻 小熊',()=>{j.locker=n;return '记住柜门上的贴纸啦。';},1);
        break;
      case 'music':
        show('musicRoom',d.music?'把这段旋律带回家，试试在二楼钢琴上弹出来。':'敲三个音，给窗上的雨点编一小节歌。',!!d.music,d.music?j.tune:(j.notes+'···').slice(0,3));
        for(const n of [1,2,3])offer(n,['','1 哆','2 来','3 咪'][n],()=>{
          d.music=0;j.notes+=n;
          if(j.notes.length===3){j.tune=j.notes;j.notes='';d.music=1;return '雨滴小曲写好了，旋律是 '+j.tune+'。';}
          return '再敲一个音试试。';
        },1);
        break;
      case 'art':{
        const gallery=['','叶子拓印','小黄伞','春日花田'];
        show('artRoom',(j.artwork?'晾画绳上挂着《'+gallery[j.artwork]+'》。':'')+['想画什么呢？','把小黄伞装饰一下。','今天的画完成啦。'][d.art],d.art===2);
        const paint=(n,name,k)=>offer(n,name,()=>{j.artwork=k;d.art=2;return '《'+gallery[k]+'》挂上了晾画绳。';});
        if(!d.art){goal(id,1,'画一把伞',1,'先画了弯弯的伞柄。');paint(2,'树叶拓印',1);paint(3,'画一片花田',3);}
        if(d.art===1){paint(4,'添三滴雨，挂起来',2);offer(5,'做成书签',()=>{j.box|=4;d.art=2;return '把小黄伞书签带到了朵朵家。';});}
        break;
      }
      case 'beans':{
        const sprout=j.beanDay<s.day;
        show(j.beans===2?'greenhouse':'natureRoom',['在透明杯里放一层湿棉花，种两颗豆子。',sprout?'豆皮裂开了，白尾巴是什么？':'豆子喝饱了水，明天再来看。','小根扎进土里了，去温室移栽。','豆苗在温室安家啦。'][j.beans],j.beans===3);
        if(!j.beans)offer(1,'把豆子放进杯里',()=>{j.beanDay=s.day;j.beans=1;return '把今天的豆子画了下来。';});
        if(j.beans===1&&sprout)offer(2,'描下白色的小根',()=>{j.beans=2;return '原来先长出的是根。';});
        if(j.beans===2)offer(3,'移到温室',()=>{j.beans=3;return '豆苗搬进了温室。';});
        break;
      }
      case 'garden':{
        const wet=j.watered===s.day;
        show('greenhouse',['插好名牌，领养一棵班级番茄。','小苗站直了。','青番茄挂满枝头。','番茄红了！想把收获送到哪里？'][j.garden]+
          (j.garden>0&&j.garden<3?(wet?'土湿了，明早再来。':'土干了，要浇水。'):''),!!d.harvested||wet);
        if(!j.garden)offer(1,'给番茄插名牌',()=>{j.garden=1;j.watered=0;return '小苗有了名字。';});
        if(j.garden>0&&j.garden<3&&!wet)offer(2,'摸摸土，浇水',()=>{j.watered=s.day;return '和朵朵一起把土浇透啦。';});
        if(j.garden===3){
          offer(3,'送去食堂',()=>{j.garden=0;d.harvested=j.lunch=1;return '今天的番茄来自班级菜圃。';});
          if(Number.isSafeInteger(s.bag.tomatoSeed+1))offer(4,'留种带回家',()=>{j.garden=0;d.harvested=1;s.bag.tomatoSeed++;return '随身篮里多了一包番茄种子。';});
        }
        break;
      }
      case 'canteen':
        show('canteen',(j.lunch?'今天有班级菜圃的番茄炒蛋！':'把温室里成熟的番茄送来，就能尝一份班级午餐。')+['给四个同学摆好碗。','用餐后把碗筷送到哪儿？','餐具整齐回到了回收台。'][d.canteen],d.canteen===2);
        if(!d.canteen){goal(id,1,'摆四只碗',1,'一人一只，刚刚好。');goal(id,3,'摆三只碗',0,'还少了一只碗。',1);}
        if(d.canteen===1)goal(id,2,'送回回收台',2,'我当了一回食堂小帮手。');
        break;
      case 'tree':
        show(d.tree===1?'neighborHome':'camphor',['奶奶的老照片里有一棵小树。树干上也有这个小树洞！','画好今天的大树，带给林奶奶。','老照片和新画放在相册的同一页。'][d.tree],d.tree===2);
        if(!d.tree)goal(id,1,'对照树洞，画下大树',1,'画下了长大的香樟树。');
        if(d.tree===1)goal(id,2,'和奶奶贴进相册',2,'奶奶说，她小时候伸手就能摸到树叶。');
        break;
      case 'sports':
        show('track',['站到白线后，和朵朵一人一段。','朵朵喊你的名字了，伸出手！','握住接力棒，沿着跑道向前。','跑完啦！口渴就从随身壶倒一杯水喝吧。'][d.sports]+(d.shoes===1?' 运动鞋正合脚。':''),d.sports===3,count('sports',3));
        if(d.sports<3)goal(id,d.sports+1,['准备','接棒','跑到终点'][d.sports],d.sports+1,['等朵朵跑过来。','接稳啦！','两个人跑完了一场接力赛。'][d.sports]);
        offer(4,'跳绳十下',()=>{d.sports=3;return '跳绳十下，一次也没绊脚。';},10);
        offer(5,'传球给同学',()=>{d.sports=3;return '和同学传了一圈球。';},10);
        break;
      case 'library':
        show('library',j.book?'《'+books[j.book]+'》'+(j.page===2?'读完了，把书还给下一位小读者。':'读到一半啦。回家点小床，睡前接着读。'):'挑一本绘本，盖上借阅章，带回家继续读。',!!d.library);
        if(!j.book)for(const n of [1,2])offer(n,books[n],()=>{j.book=n;j.page=d.library=1;return '借了《'+books[n]+'》，在第一页夹上书签。';});
        else offer(3,'盖章还书',()=>{j.book=j.page=0;d.library=1;return '留下一张便签，祝你读得开心。';});
        break;
      case 'bridge':
        show('bridge',rain?'雨滴打在伞面上，朵朵在桥头等你。':'两只小鸭排在前面，后面又游来一只。一共几只？',!!d.bridge);
        if(!d.bridge){
          if(!rain)goal(id,1,'两只',0,'再看看石头后面。',1);
          goal(id,2,rain?'和朵朵共撑一把伞':'三只',1,rain?'两个人躲在同一把伞下。':'数到了三只小鸭子。');
        }
        break;
    }
    return out;
  }
  function card(s,id){
    const c=build(s,id);
    if(c)c.choices=c.choices.map(({n,label})=>({n,label}));
    return c;
  }
  function act(s,id,n,{pass,record,memory}){
    const c=build(s,id),choice=c?.choices.find(item=>item.n===n);
    if(!choice)return {ok:false,message:'这一步已经变了，看看现在可以做什么吧。'};
    const message=choice.apply();
    pass(s,choice.minutes);
    const next=build(s,id);
    record(s,c.title+' · '+choice.label);
    if(next.done||id==='garden'&&n>=3||id==='visit'&&n===4)memory(s,c.title+' · '+message);
    return {ok:true,message};
  }
  const api={fresh,valid,morning,ideas,titles,books,card,act,away,deliveryRoute};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TownJourneys=api;
})(globalThis);
