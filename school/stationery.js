// A stroke is [page, ink, x, y, ...]. Both axes use 0..1000 notebook units.
// A whole subject stays below 125 kB, independent of screen resolution.
(function(root){
  'use strict';
  const subjects={
    chinese:{name:'语文',book:'chinese',title:'山水之间',pages:[
      ['山','三座小山，肩并肩。最高的山峰站中间。','照着浅色的字，写一写「山」。','山','山顶上有什么？','云朵','小鱼',0],
      ['水','小溪弯弯绕过山，遇到石头转个弯。','先写竖钩，再写横撇、撇和捺。','水','哪一个字可以组词「河水」？','禾','河',1],
      ['日','太阳跳出青山，照亮了小满的窗。','写一个「日」，再画一道阳光。','日','古人用哪个字表示太阳？','日','月',0]
    ]},
    math:{name:'数学',book:'math',title:'果园里的算术',pages:[
      ['一起数','红苹果和黄苹果，一共有几个？','圈一圈，再把答案写在空白处。','2 + 3 =','一共有几个苹果？','5 个','6 个',0],
      ['摘苹果','树上有六个苹果，小满摘走两个。','划掉两个，写出剩下的个数。','6 − 2 =','树上还剩几个？','3 个','4 个',1],
      ['分一分','把八个苹果平分给小满和朵朵。','画一条线，把苹果分成相等的两组。','8 ÷ 2 =','每人能分几个？','4 个','5 个',0]
    ]},
    nature:{name:'自然',book:'science',title:'豆子的旅行',pages:[
      ['醒来','小小的种子吸足了水，种皮裂开一条缝。','画一条向下伸展的白根。','','先钻出种皮的是什么？','花朵','根',1],
      ['发芽','两片小叶子展开了，朝着明亮的窗户。','给幼苗添上阳光和泥土。','','叶子需要什么？','阳光','石头',0],
      ['结果','花儿谢了，长出了鼓鼓的豆荚。','猜一猜，画出豆荚里的种子。','','豆荚里面藏着什么？','小虫','种子',1]
    ]},
    art:{name:'美术',book:'sketch',title:'给春天寄张画',pages:[
      ['花园','给花心添上你喜欢的花瓣。','用不同的颜色画出春天。','','红色和黄色颜料调在一起像什么？','橙子','蓝莓',0],
      ['天空','一朵云飘过来，它会变成什么？','顺着云朵的轮廓添上耳朵或尾巴。','','晴天的天空常是什么颜色？','紫色','蓝色',1],
      ['自由画','把今天最想记住的事画下来。','可以切换彩笔，橡皮只擦掉自己的笔迹。','','给画选一个画框。','暖橙','湖蓝',-1]
    ]},
    music:{name:'音乐',book:'exercise',title:'小小节奏家',pages:[
      ['雨滴','轻轻敲响下方的小音条。','听一听音高，画出声音往哪儿走。','','敲出两个上行的音。','1','2',-1],
      ['回声','我敲一下，你来回应。','换两种颜色，记下自己的节奏。','','先打两个短拍，再敲一个长拍。','1','2',-1],
      ['我的乐句','试试敲出自己喜欢的声音。','用点和线给你的音乐做一幅画。','','任选四个音，编一段小乐句。','1','2',-1]
    ]},
    library:{name:'图书馆',book:'book',title:'一封寄给春天的信',pages:[
      ['一封信','小满在山坡上捡到一只信封。信封上写着「春天收」。','在信封上画一枚小邮票。','','信是寄给谁的？','小满','春天',1],
      ['问小河','「春天住在哪儿？」小河笑了，推来一只小纸船。','给纸船画一条通往春天的路。','','谁送来了纸船？','小河','小鸟',0],
      ['答案','船停在一株嫩芽旁。小满打开信，里面是一粒种子。','接着画下去，明年这里会有什么？','','你愿意把种子种在哪儿？','窗台','山坡',-1]
    ]}
  };
  const palette=['#364555','#e65a53','#efaa26','#299b77','#3985d4','#9968c9'];
  const fresh=()=>({page:0,stars:0,strokes:[]});
  const within=(n,hi)=>Number.isInteger(n)&&n>=0&&n<=hi;
  function valid(d){
    if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==3||
      !within(d.page,2)||!within(d.stars,7)||!Array.isArray(d.strokes)||d.strokes.length>320)return false;
    let size=0;
    for(const line of d.strokes){
      if(!Array.isArray(line)||line.length<4||line.length%2||(size+=line.length)>24000||
         !within(line[0],2)||!within(line[1],6)||!line.every(x=>within(x,1000)))return false;
    }
    return true;
  }
  function line(c,points){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  }
  function dot(c,x,y,r,color,w=1){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,r*w,r,0,0,Math.PI*2);c.fill();
  }
  function landscape(c,i){
    c.fillStyle='#c7e7e5';c.fillRect(0,0,900,520);
    dot(c,673,90,55,'#ffcd64');
    for(const [x,y,r] of [[130,98,19],[161,81,31],[193,94,21],[501,70,20],[531,63,27]])dot(c,x,y,r,'#fffef7',1.52);
    for(const [x,y,w,color] of [[375,49,318,'#73af97'],[90,133,283,'#438979'],[752,158,287,'#4d9570']]){
      c.fillStyle=color;c.beginPath();c.moveTo(x-w,330);c.quadraticCurveTo(x-38,y-65,x+21,y);
      c.lineTo(x+w,330);c.fill();
    }
    dot(c,444,465,245,'#a3c976',3.2);
    if(i===1){
      c.fillStyle='#78c4dc';c.beginPath();c.moveTo(430,220);c.bezierCurveTo(787,300,70,366,55,520);
      c.lineTo(588,520);c.bezierCurveTo(230,411,844,311,471,220);c.fill();
    }
  }
  function sprout(c,i,x=450,y=340){
    dot(c,x,y,54,'#b88152',2.3);
    c.lineWidth=12;c.strokeStyle='#8cbe63';line(c,[[x,y-23],[x-18,y-99],[x,y-186]]);
    if(!i){dot(c,x,y-25,64,'#d89c66',1.4);return;}
    for(const dir of [-1,1]){
      c.save();c.translate(x+dir*51,y-170);c.rotate(dir*-.5);dot(c,0,0,31,dir>0?'#77b956':'#459267',2);c.restore();
    }
    if(i===2){
      dot(c,x+66,y-94,30,'#528f41',2.5);
      for(const offset of [22,66,110])dot(c,x+offset,y-94,17,'#bfdb70');
    }
  }
  function page(canvas,subject,i){
    const c=canvas.getContext('2d'),guide=subjects[subject].pages[i][3];
    c.fillStyle='#fffdf3';c.fillRect(0,0,900,640);
    c.save();c.beginPath();c.roundRect(15,14,870,subject==='chinese'?275:493,19);c.clip();
    if(subject==='math'){
      c.fillStyle='#edf3d7';c.fillRect(0,0,900,520);
      const n=[5,6,8][i];
      for(let j=0;j<n;j++){
        const x=n===5?128+j*161:450+(j%(n/2)-(n/2-1)/2)*189,y=n===5?219:138+Math.floor(j/(n/2))*173;
        c.strokeStyle='#885535';c.lineWidth=7;line(c,[[x,y],[x+7,y-65]]);
        dot(c,x+24,y-58,10,'#649544',2.1);
        const color=i===0&&j>1?'#f7ba42':'#e86152';
        dot(c,x-15,y,49,color,.88);dot(c,x+15,y,49,color,.88);dot(c,x-31,y-20,7,'#fff1b4');
      }
    }else if(subject==='nature')sprout(c,i);
    else if(subject==='art'){
      if(i===0)dot(c,450,298,41,'#ffcc51');
      if(i===1)for(const p of [[360,231,52],[428,208,70],[506,222,64]])dot(c,...p,'#dcedf5',1.4);
    }else if(subject==='music'){
      c.strokeStyle='#b9c9d0';c.lineWidth=3;
      for(let j=0;j<5;j++)line(c,[[54,185+j*49],[845,185+j*49]]);
      c.fillStyle='#385f71';c.font='142px serif';c.fillText('♪',61,337);
    }else{
      landscape(c,i);
      if(subject==='library'){
        if(i===0){
          c.fillStyle='#ffe6aa';c.fillRect(266,222,355,217);c.lineWidth=6;c.strokeStyle='#d49b62';
          line(c,[[266,222],[440,348],[621,222]]);
        }else if(i===1){
          c.fillStyle='#fff9e1';c.beginPath();c.moveTo(427,300);c.lineTo(570,300);c.lineTo(533,345);c.lineTo(461,345);c.fill();
          c.beginPath();c.moveTo(498,297);c.lineTo(498,217);c.lineTo(550,297);c.fill();
        }else sprout(c,1,458,383);
      }
    }
    c.restore();
    if(subject==='chinese'){
      for(let j=0;j<3;j++){
        c.save();c.translate(180+270*j,458);c.lineWidth=3;c.strokeStyle='#e6ad9c';c.strokeRect(-117,-117,234,234);
        c.setLineDash([6,7]);line(c,[[-117,0],[117,0]]);line(c,[[0,-117],[0,117]]);
        c.fillStyle=['#355152','#c7d8cf','#fffdf3'][j];c.textAlign='center';c.textBaseline='middle';
        c.font='190px "Kaiti SC","KaiTi",serif';if(j<2)c.fillText(guide,0,-12);c.restore();
      }
    }else if(subject==='math'){
      c.fillStyle='#316454';c.font='bold 76px sans-serif';c.fillText(guide,254,582);
      c.strokeStyle='#b4d7bc';c.lineWidth=4;line(c,[[556,595],[681,595]]);
    }else{
      c.fillStyle='#89a5a3';c.font='25px sans-serif';c.fillText((root.TownPlayer?.name||'小满')+'的手记',26,590,285);
      c.strokeStyle='#dfe9df';c.lineWidth=3;line(c,[[170,599],[857,599]]);
    }
  }
  function draw(c,stroke){
    c.save();
    const ink=stroke[1];
    c.lineCap=c.lineJoin='round';c.lineWidth=ink===6?39:ink===0?5:10;
    c.strokeStyle=palette[ink]||'#000';
    if(ink===6)c.globalCompositeOperation='destination-out';
    c.beginPath();c.moveTo(stroke[2]*.9,stroke[3]*.64);
    c.lineTo(stroke[2]*.9+.1,stroke[3]*.64);
    for(let j=4;j<stroke.length;j+=2)c.lineTo(stroke[j]*.9,stroke[j+1]*.64);
    c.stroke();c.restore();
  }
  const api={subjects,palette,fresh,valid,page,draw};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.Stationery=api;
})(globalThis);
