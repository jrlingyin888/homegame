// Use the same drawings and the same inventory as the packing desk.
window.SchoolKit=(()=>{
  'use strict';
  const {picture,labels}=window.Packing;
  const lessons={chinese:'chinese',math:'math',science:'nature',book:'library',exercise:'music',
    pencil:'chinese',eraser:'art',pens:'art',sketch:'art'};
  const uses={chinese:'描一描字',math:'数苹果',science:'看种子发芽',book:'读故事',exercise:'记节奏',
    pencil:'写汉字',eraser:'擦掉笔迹',pens:'涂颜色',sketch:'画一张画',ruler:'量铅笔',
    paper:'做贺卡',scissors:'剪图案',glue:'贴贺卡',lens:'找瓢虫',rope:'跳五下',firstaid:'操场演练 · 急救课',
    umbrella:'撑伞',hat:'戴帽子'};
  const places={nurse:['firstaid','操场演练'],track:['rope','跳绳'],artRoom:['paper','做贺卡'],
    greenhouse:['lens','找瓢虫'],natureRoom:['lens','找瓢虫'],locker:['kit','打开书包']};
  function at(room){
    if(!Object.hasOwn(places,room))return '';
    const [id,label]=places[room];
    const extra=room==='track'?at('nurse'):'';
    return extra+'<button class="kit-at" data-kit-at="'+id+'">'+picture(id==='kit'?'exercise':id)+label+'<b>›</b></button>';
  }
  const svg=(inside,box='0 0 360 166')=>'<svg viewBox="'+box+'" aria-hidden="true" stroke="#654532" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+inside+'</svg>';
  const field='<rect width="360" height="166" fill="#c6eaf1" stroke="none"/>'+
    '<path d="M24 32q0-10 13-10q7-21 25-4q16-1 17 14zm215 15q0-9 11-9q10-22 28-5q15 0 15 14z" fill="#fffdf1" stroke="none"/>'+
    '<path fill="#96c582" stroke="none" d="M0 86Q30 48 59 75Q102 49 132 80Q240 58 271 78Q334 49 360 75V166H0Z"/>'+
    '<path fill="#f1b085" stroke="none" d="M0 99Q180 85 360 99V166H0Z"/>'+
    '<path d="M0 118Q180 100 360 118M0 157Q180 135 360 157" fill="none" stroke="#fff3d1" stroke-width="3"/>';
  function pupil(x,y,size,shirt,pose=''){
    const sad=pose==='sad',teacher=pose==='teacher',arms=pose==='rope';
    return `<g transform="translate(${x} ${y}) scale(${size})">
      <ellipse cx="0" cy="0" rx="31" ry="5" fill="#673c3624" stroke="none"/>
      <g class="kit-body">
      <path d="${sad?'M-6 -18L-22 -13L-33 -5M7 -17L19 -12L30 -5':'M-8 -24L-9 -5M8 -24L9 -5'}" stroke="#674733" stroke-width="11" fill="none"/>
      <path d="${sad?'M-6 -18L-22 -13L-33 -5M7 -17L19 -12L30 -5':'M-8 -24L-9 -5M8 -24L9 -5'}" stroke="#fff4db" stroke-width="7" fill="none"/>
      <g fill="${shirt}"><rect x="${sad?-42:-19}" y="-8" width="17" height="9" rx="4"/><rect x="${sad?24:2}" y="-8" width="17" height="9" rx="4"/></g>
      <g transform="translate(0 ${sad?12:0})">
      <path d="M-11 -50Q-4 -57 11 -50L20 -21Q0 -15 -20 -21Z" fill="${shirt}"/>
      <path d="M-12 -46L${arms?'-33 -32':'-22 -28'}M12 -46L${arms?'33 -32':teacher?'27 -65':'22 -28'}" stroke="#654532" stroke-width="12"/>
      <path d="M-12 -46L${arms?'-33 -32':'-22 -28'}M12 -46L${arms?'33 -32':teacher?'27 -65':'22 -28'}" stroke="#ffcca2" stroke-width="8"/>
      <path d="M-7 -50L0 -40 7 -50" fill="#fff8ee"/>
      <circle cx="0" cy="-75" r="31" fill="#49312c"/>
      ${teacher?'':'<circle cx="-17" cy="-103" r="13" fill="#50332e"/><path d="M-28 -97L-10 -103" stroke="#f4988d" stroke-width="5"/>'}
      <path d="M-27 -75Q-10 -74 -4 -92Q8 -76 26 -78Q34 -46 0 -46Q-32 -46 -27 -75" fill="#ffdaa9"/>
      <g stroke="none" fill="#483029"><ellipse cx="-11" cy="-66" rx="3.2" ry="4.7"/><ellipse cx="11" cy="-66" rx="3.2" ry="4.7"/></g>
      <path d="M-21 -60h5M16 -60h5" stroke="#ef9d84" stroke-width="4"/>
      <path d="${sad?'M-4 -54q4 -6 8 0':'M-4 -57q4 5 8 0'}" fill="none"/>
      ${teacher?'<g fill="none"><circle cx="-11" cy="-66" r="9"/><circle cx="11" cy="-66" r="9"/><path d="M-2 -66h4"/></g>':''}
      </g></g></g>`;
  }
  const coaching='我在操场看见朵朵摔倒了。我请老师来帮忙，陪她一起等。';
  const item=(id,x,y,w)=>'<g transform="translate('+x+' '+y+') scale('+w/100+')">'+picture(id).replace('<svg ','<svg width="100" height="100" ')+'</g>';
  function playground(step,packed){
    const ready=step>=3;
    return svg(field+pupil(245,138,.84,'#ffb95f',ready?'':'sad')+
      pupil(step?166:120,140,.9,'#ff9380')+pupil(step?75:318,step?136:94,step?1.13:.66,'#53b29f','teacher')+
      (step===2&&packed?item('firstaid',128,84,44):ready?item('firstaid',80,85,47):'')+
      (ready?'<path d="M208 40c-24-14 0-26 0-15c4-12 23 1 0 15" fill="#ef7568"/>':''));
  }
  const action=(id,text,icon='',main=false)=>'<button data-kit-do="'+id+'"'+(main?' class="kit-main"':'')+'>'+icon+'<span>'+text+'</span></button>';
  const chip=(id,text)=>action(id,text,picture(id));
  function open(api){
    const {items,supplies:p}=api;
    const dialog=document.createElement('dialog');
    dialog.id='school-kit';dialog.setAttribute('aria-labelledby','kit-title');
    dialog.innerHTML=`<header><button data-kit-do="back">‹ 书包</button><b>${TownPlayer.name}的书包</b><button data-kit-do="close" aria-label="合上书包">✕</button></header><section></section>`;
    const panel=dialog.querySelector('section'),back=dialog.querySelector('header button');
    document.body.append(dialog);
    dialog.onclose=()=>dialog.remove();
    let answer,voice='',listY=0;
    const has=id=>items.includes(id);
    function show(title,desc,art,buttons,onPick,tag='',home=false){
      back.hidden=home;
      dialog.querySelector('header b').textContent=tag||`${TownPlayer.name}的书包`;
      panel.innerHTML='<h2 tabindex="-1" id="kit-title">'+title+'</h2>'+
        (art?'<div class="kit-scene">'+art+'</div>':'')+
        '<p role="status">'+desc+'</p><div class="kit-actions">'+buttons+'</div>'+
        '<button class="kit-speak" data-kit-do="hear">听一听 ♪</button>';
      voice=title+'。'+desc;
      answer=onPick;
      if(!dialog.open)dialog.showModal();
      panel.querySelector('h2').focus({preventScroll:true});
      dialog.scrollTop=home?listY:0;
      api.say(voice);
    }
    function hint(text){
      voice=text;
      const msg=panel.querySelector('p');
      msg.textContent=text;msg.classList.add('kit-prompt');api.say(text);
    }
    function done(title,text,art,replay,entry){
      if(entry)api.remember(entry);
      show(title,text,art,action('back','收好')+action('again','再试一次','',true),replay,'做到了！');
    }
    function index(){
      const cards=items.map(id=>{
        const help=id==='water'?p.packedWater?(p.cups?'喝水 · '+p.cups+' 杯':'喝倒好的水'):'去装水':
          id==='lunch'?p.packedLunch?'吃饭 · '+p.meals.length+' 份':'去装饭':uses[id];
        return '<button data-kit-pick="'+id+'">'+picture(id)+'<b>'+labels[id]+'</b><small>'+help+'</small></button>';
      }).join('');
      const desc=api.draft?'还有东西没拉上拉链。这里是上次带好的。':items.length?'点一样东西，试试怎么用。':'先挑一样喜欢的东西，点「先带这些」。';
      show(items.length?'今天带了 '+items.length+' 件':'书包还是空的',desc,'',
        (cards?'<div class="kit-grid">'+cards+'</div>':'')+
        action('pack',api.draft?'继续整理':'整理书包','',true)+(!has('firstaid')?action('help','操场演练 · 找老师',picture('firstaid')):''),
        id=>{if(id==='help')aid();},'',true);
    }
    // This is a role play. Finding an adult never depends on owning a kit.
    function aid(step=0){
      // Keep the illustrated alternative for devices without the 3D renderer.
      if(step===0&&api.practice())return;
      const packed=has('firstaid'),scene=playground(step,packed);
      const page=(title,copy,buttons,pick)=>show(title,copy,scene,buttons,pick,'操场小剧场　'+(step+1)+' / 4');
      if(step===0)return page('朵朵摔倒了','朵朵坐在跑道上，说膝盖疼。找谁来帮忙？',
        action('teacher','叫老师来','',true)+action('wait','在旁边等'),
        id=>id==='teacher'?aid(1):hint('陪着她很好。老师就在旁边，大声叫老师来吧。'));
      if(step===1)return page('老师，快来帮忙！','告诉老师，朵朵在哪里摔倒了？',
        action('class','在教室')+action('track','在操场'),id=>id==='track'?aid(2):hint('看看脚下的跑道，咱们在哪儿？'));
      if(step===2){
        if(!packed)return page('老师赶来了','我没带医疗包。老师说，保健室里有一只。',action('teacher','请老师拿医疗包',picture('firstaid'),true),()=>aid(3));
        const choices=[...items.filter(id=>id!=='firstaid').slice(0,2),'firstaid'];
        return page('老师来照顾朵朵','老师说：“请把书包里的医疗包递给我。”',
          choices.map(id=>chip(id,labels[id])).join(''),id=>id==='firstaid'?aid(3):hint('这是'+labels[id]+'。找一找有绿色圆圈的白色小包。'));
      }
      page('陪陪朵朵','老师在照顾朵朵。你想对她说什么？',
        action('here','我在这里陪你')+action('stay','慢慢来，别着急'),
        ()=>done(`谢谢你，${TownPlayer.name}！`,'朵朵笑了。你说清了地点，也请来了老师。',scene,()=>aid(),coaching));
    }
    function rope(){
      if(!api.canStart('跳绳'))return;
      let n=0;
      const art=svg(field+pupil(180,140,1,'#f79583','rope')+
        '<path class="kit-string" d="M147 108C94 155 266 155 213 108" fill="none" stroke="#147c76" stroke-width="5"/>');
      show('一起跳五下',`点一下跳一次，跟着${TownPlayer.name}一起数。`,
        art+'<div class="kit-count"></div>',action('hop','跳一下','',true),()=>{
          const girl=panel.querySelector('.kit-body'),line=panel.querySelector('.kit-string');
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
            girl.animate([{translate:'0'},{translate:'0 -17px'},{translate:'0'}],380);
            line.animate([{transform:'scaleY(-2.3)'},{transform:'scaleY(1.25)'},{transform:'scaleY(-2.3)'}],380);
          }
          n++;count();
          if(n===5){
            const result=api.jump();
            if(!result.ok){dialog.close();return;}
            done('一口气跳了五下！','运动后可以看看水壶里还有多少水。',art,rope);
          }
        },'操场 · 跳绳');
      function count(){panel.querySelector('.kit-count').innerHTML=[1,2,3,4,5].map(i=>'<b class="'+(i<=n?'on':'')+'">'+i+'</b>').join('');}
      count();
    }
    function ruler(){
      const length=3+Math.floor(Math.random()*4),w=length*37;
      const ticks=Array.from({length:71},(_,i)=>'<path d="M'+(44+i*3.7)+' 85v'+(i%10===0?22:i%5===0?14:8)+'"/>').join('');
      const nums=Array.from({length:8},(_,i)=>'<text x="'+(44+37*i)+'" y="127">'+i+'</text>').join('');
      const art=svg(`<rect x="24" y="85" width="310" height="53" rx="6" fill="#ffdc84"/>
        <g stroke-width="1.1">${ticks}</g><g fill="#593822" stroke="none" text-anchor="middle" font-size="16">${nums}<text x="322" y="103" font-size="11">cm</text></g>
        <path transform="translate(44 42)" d="M0 0h${w-24}l24 13 -24 13H0Z" fill="#f5bc5d"/>
        <path d="M44 42h${w-24}v26H44z" fill="#69c1b0"/><path d="M44 55h${w-24}" stroke="#308976"/>
        <path d="M44 36V87M${44+w} 36V87" stroke="#db6746" stroke-dasharray="4 4"/>`);
      show('铅笔有多长？','左边对准 0，看看笔尖指向几。',art,
        [length-1,length,length+1].sort((a,b)=>a%3-b%3).map(n=>action(n,n+' 厘米')).join(''),
        id=>+id===length?done('量对啦！','从 0 到 '+length+'，这支铅笔长 '+length+' 厘米。',art,ruler,'我会把尺子的 0 对准铅笔的一头，量出它有多长。'):hint('顺着笔尖下方的虚线，再看一看。'),'数学角 · 尺子');
    }
    function lens(){
      const bugs=1+Math.floor(Math.random()*5);
      const leaf='<path d="M15 100Q68 -16 184 50Q129 166 15 100Z" fill="#7ebc72"/><path d="M12 102L167 55M58 88l7-30M101 76l22 21M124 69l2-24" fill="none" stroke="#478b50" stroke-width="4"/>';
      const dots=[[69,74],[132,60],[105,96],[93,53],[44,95]].slice(0,bugs).map(([x,y])=>
        '<g transform="translate('+x+' '+y+')" fill="#46342c" stroke-width="1.3"><circle cy="-6" r="4"/><circle r="7" fill="#ff7450"/><path d="M0 -6V7"/><circle cx="-3.5" r="1"/><circle cx="3.5" cy="-2" r="1"/></g>').join('');
      const normal=svg('<g transform="translate(46 42) scale(.58)">'+leaf+dots+'</g>'+item('lens',187,24,125));
      const big=svg('<path d="M241 128l50 33" stroke="#6f472e" stroke-width="22"/><path d="M241 128l50 33" stroke="#ffb14f" stroke-width="15"/><ellipse cx="171" cy="79" rx="119" ry="76" fill="#cff2ed" stroke="#569ea0" stroke-width="6"/><g transform="translate(70 7)">'+leaf+dots+'</g>');
      show('叶子上藏着谁？','把放大镜移到叶子上看一看。',normal,action('zoom','放大看看',picture('lens'),true),
        ()=>show('数数小瓢虫','叶子上有几只红色的小瓢虫？',big,[1,2,3,4,5].map(n=>action(n,n+' 只')).join(''),
          id=>+id===bugs?done('找到了！','绿叶上住着 '+bugs+' 只小瓢虫。',big,lens,'我用放大镜观察了叶子上的瓢虫。'):hint('从左往右，一只一只数。'),'自然角 · 放大镜'),'自然角 · 放大镜');
    }
    function craft(){
      const colors={pink:['桃粉','#fa9489'],gold:['金黄','#ffc950'],blue:['湖蓝','#7bcce3']};
      const shapes={heart:['爱心','M0 41C-103 -20 -27 -69 0 -29C27 -69 103 -20 0 41Z'],
        star:['星星','M0 -52L14 -16L51 -14L23 10L32 45L0 26L-32 45L-23 10L-51 -14L-14 -16Z']};
      const sheet='<rect x="113" y="19" width="134" height="128" rx="8" fill="';
      const stage=tool=>'手工桌 · '+(has(tool)?'我的':'借用')+labels[tool];
      const selectColor=key=>{
        const [color,fill]=colors[key];
        show('剪个什么形状？','选一个图案，沿虚线剪下来。',svg(sheet+fill+'"/>'+item('scissors',228,64,94)+
          '<path d="'+shapes.star[1]+'" transform="translate(180 85)" fill="none" stroke-dasharray="4 5"/>'),
          Object.entries(shapes).map(([id,[name,path]])=>action(id,name,svg('<path d="'+path+'" fill="'+fill+'"/>','-55 -55 110 110'))).join(''),
          id=>{
            const [name,path]=shapes[id];
            const shape='<path d="'+path+'" fill="'+fill+'"/>';
            const paper='<rect x="82" y="14" rx="6" width="196" height="138" fill="#fffcf0"/><rect x="89" y="21" width="182" height="124" rx="4" fill="none" stroke="#de9a6a" stroke-dasharray="3 6"/>';
            show('送一张小贺卡','用胶棒把'+name+'贴在卡片上。',svg(paper+'<g transform="translate(85 80) rotate(-16)">'+shape+'</g>'+item('glue',240,56,97)),
              action('paste','涂胶，贴好',picture('glue'),true),()=>done('送给朵朵的'+name+'卡','朵朵说：“我喜欢这个颜色！”',
                svg(paper+'<g transform="translate(180 74)">'+shape+'</g><text x="180" y="134" text-anchor="middle" font-size="15" fill="#9e5340" stroke="none">给朵朵 ♥ '+TownPlayer.name+'</text>'),
                craft,'我剪了一颗'+color+'色的'+name+'，做成贺卡送给朵朵。'),stage('glue'));
          },stage('scissors'));
      };
      show('挑一张彩色纸','给朵朵做张贺卡。没带的工具可以向老师借。',svg(item('paper',44,22,122)+item('scissors',142,40,95)+item('glue',220,34,93)),
        Object.entries(colors).map(([id,[name,c]])=>action(id,name,'<i style="background:'+c+'"></i>')).join(''),selectColor,stage('paper'));
    }
    function weather(id){
      const wet=['rain','snow'].includes(api.weather),sun=api.weather==='sun';
      const sky=window.TownTime.names[api.weather],rain=api.weather==='rain';
      const air=sun?'<circle cx="291" cy="34" r="23" fill="#ffdb51" stroke="#d79937"/>':
        (wet?Array.from({length:52},(_,i)=>{
          const x=(i*67)%360,y=(i*23)%150;
          return rain?'<path d="M'+x+' '+y+'l-3 8" stroke="#599bbb"/>':'<circle cx="'+x+'" cy="'+y+'" r="3" stroke="none" fill="#fff"/>';
        }).join(''):'');
      const draw=wear=>svg(field+air+pupil(168,149,.86,'#ff9881')+
        (wear==='hat'?'<path d="M130 76Q134 28 171 38Q200 39 205 76Z" fill="#fac85e"/><ellipse cx="168" cy="74" rx="52" ry="7" fill="#ffc756"/>':
          wear==='umbrella'?'<path d="M191 40V119q0 12 -9 6" stroke="#735441" fill="none" stroke-width="5"/><path d="M104 49Q191 -36 276 49q-24 -10 -43 0q-21 -10 -42 0q-21 -10 -43 0q-21 -10 -44 0Z" fill="#e98972"/><path d="M148 49Q160 15 191 7Q224 15 233 49M191 7V49" fill="none"/>':''));
      const name=id==='umbrella'?'撑开雨伞':'戴上遮阳帽';
      const text=wet?'今天有'+sky+'，出门可以撑伞。':sun?'阳光亮亮的，帽檐可以遮住太阳。':'天上没有下雨，试一试出门的装备。';
      show('小镇今天 · '+sky,text,draw(),action('wear',name,picture(id),true),()=>{
        const match=wet?id==='umbrella':true;
        const active=api.gear===id;
        show(name,match?'试好啦！进屋记得收好。':'帽子挡不住雨雪，试试雨伞吧。',draw(id),
          (api.bring?action('bring',active?'放回书包':'出门时用',picture(id),true):action('back','收起来'))+
          (!match&&has('umbrella')?action('switch','换雨伞',picture('umbrella')):!match?action('pack','去装雨伞'):''),
          cmd=>{if(cmd==='bring'){dialog.close();api.bring(active?null:id);}else weather('umbrella');},'出门前 · 试一试');
      },'出门前 · 试一试');
    }
    function use(id){
      if(id==='firstaid')return aid();
      if(!has(id)&&!['paper','scissors','glue'].includes(id)){
        return show('还没带'+labels[id],'在书包屋找到'+labels[id]+'，装好再来试试吧。',picture(id),action('pack','去整理书包','',true),null);
      }
      if(id==='rope')return rope();
      if(id==='ruler')return ruler();
      if(id==='lens')return lens();
      if(['paper','scissors','glue'].includes(id))return craft();
      if(id==='hat'||id==='umbrella')return weather(id);
      if(id==='lunch'||id==='water'){
        const lunch=id==='lunch',ready=lunch?p.packedLunch:p.packedWater;
        const desc=lunch?(ready?p.meals.join('、'):'到餐桌装一份做好的饭菜。'):(ready?p.cups?'壶里还有 '+p.cups+' 杯水。':'最后一杯已经倒好了。':'到厨房把水烧好，晾温再装。');
        return show((ready?'':'空')+labels[id],desc,picture(id),
          action('go',lunch?(ready?'去吃饭':'去餐桌装饭'):(ready?'喝水':'去厨房装水'),'',true),()=>{dialog.close();api.use(id);});
      }
      const subject=lessons[id];
      if(subject&&api.canStart(uses[id])){dialog.close();api.use(id,subject);}
    }
    dialog.onclick=e=>{
      const btn=e.target.closest('button');if(!btn)return;
      const {kitPick:id,kitDo:cmd}=btn.dataset;
      if(cmd==='close')dialog.close();
      else if(cmd==='hear')api.say(voice+'。'+Array.from(panel.querySelectorAll('.kit-actions button'),b=>b.innerText).join('。'),true);
      else if(cmd==='back')index();
      else if(cmd==='pack'){dialog.close();api.pack();}
      else if(id){listY=dialog.scrollTop;use(id);}
      else answer?.(cmd);
    };
    if(!api.first||api.first==='kit')index();else use(api.first);
    if(!dialog.open)dialog.remove();
  }
  return {open,at};
})();
