(function(){
  'use strict';
  // Keep familiar items together so a child can find them in the same spot tomorrow.
  const labels=Object.freeze({
    chinese:'语文书',math:'数学书',science:'科学书',exercise:'练习本',book:'绘本',
    pencil:'铅笔',eraser:'橡皮',ruler:'尺子',pens:'彩色笔',sketch:'画纸',
    paper:'彩色纸',scissors:'手工剪刀',glue:'胶棒',lens:'放大镜',rope:'跳绳',
    water:'水壶',lunch:'饭盒',firstaid:'医疗包',hat:'遮阳帽',umbrella:'雨伞'
  });
  const courses={
    chinese:'语文',math:'数学',ruler:'数学',exercise:'写字',pencil:'写字',eraser:'写字',
    pens:'美术',sketch:'美术',paper:'手工',scissors:'手工',glue:'手工',science:'科学',
    lens:'科学',rope:'体育',book:'阅读',water:'喝水',hat:'防晒',umbrella:'挡雨',
    firstaid:'急救',lunch:'午餐'
  };
  const timetable=[
    ['chinese','pens','paper','scissors'],['math','rope','lunch'],['chinese','book','lunch'],
    ['math','science','lens'],['book','pens','sketch'],['science','rope','lens','firstaid','lunch'],
    ['math','pens','sketch','paper'],['chinese','science','lens','firstaid'],['book','rope','firstaid'],
    ['math','book','lunch'],['chinese','rope','firstaid','lunch'],['science','pens','paper','scissors','glue']
  ];
  function info(day){
    const n=Number.isSafeInteger(day)&&day>0?(day-1)%timetable.length:0;
    const [first,second,...tools]=timetable[n];
    const sky=window.frameElement?.school?.weather?.();
    const weather=({sun:'晴',snow:'雪',rain:'雨',cloud:'多云',fog:'雾'})[sky]||([2,4,6,7,9,11].includes(n)?'雨':'晴');
    const required=[first,'exercise','pencil','eraser',second];
    if(first==='math')required.push('ruler');
    required.push(...tools,...(weather==='晴'?['hat']:['雨','雪'].includes(weather)?['umbrella']:[]),'water');
    const lessons=[courses[first],courses[second]];
    if(tools.includes('firstaid'))lessons.push(courses.firstaid);
    return {weather,lessons,required,labels:required.map(id=>labels[id])};
  }
  const svg=(html,box='0 0 100 100',cls='')=>`<svg class="${cls}" viewBox="${box}" aria-hidden="true" stroke="#613f32" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" fill="#fff7df">${html}</svg>`;
  const dot=(x,y,r,fill='#51352b')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`;
  const star='<path fill="#ffcf58" d="M51 10Q55 10 65 34Q110 37 76 60Q86 100 51 78Q13 99 25 60Q-8 37 36 34Q46 10 51 10Z"/>';
  const face=`${dot(39,53,3.5)}${dot(61,53,3.5)}${dot(30,60,5,'#ffb2a0')}${dot(70,60,5,'#ffb2a0')}<path d="M46 59q4 7 8 0" fill="none"/>`;
  const patches={
    bunny:'<path d="M27 35C1 -8 44 -12 45 31H55C57 -14 97 -5 73 35C106 65 73 82 50 81C27 82 -6 65 27 35Z"/><path d="m30 16 5 12m34-12-5 12" stroke="#f9ab99" stroke-width="6"/>',
    cat:'<path fill="#ffc079" d="M15 25Q15 13 36 32Q50 28 64 32Q87 12 85 25L88 57C88 91 12 91 12 57Z"/><path d="M44 33v7m10-7v7M6 53l13 3m62 0 13-3M7 65l12-3m62 0 12 3" fill="none"/>',
    bear:'<g fill="#dd985f"><circle cx="25" cy="32" r="14"/><circle cx="75" cy="32" r="14"/><ellipse cx="50" cy="54" rx="36" ry="29"/></g><ellipse cx="50" cy="63" rx="14" ry="10" stroke="none"/>',
    star,
    panda:`<g fill="#463733"><circle cx="26" cy="32" r="14"/><circle cx="74" cy="32" r="14"/></g><ellipse cx="50" cy="54" rx="37" ry="30"/>${dot(36,51,10)}${dot(64,51,10)}${dot(33,48,2,'white')}${dot(61,48,2,'white')}`,
    flower:`${Array.from({length:6},(_,i)=>`<circle cx="50" cy="25" r="15" transform="rotate(${i*60} 50 50)" fill="#ffada3"/>`).join('')}<circle cx="50" cy="50" r="24" fill="#ffda75"/>`
  };
  function textbook(title,cover,spine,landscape){
    return `<path d="M13 16Q13 6 22 6H81Q88 6 88 13V85Q88 94 80 94H24Q13 94 13 83Z" fill="${spine}"/>
      <path d="M84 78H23Q11 84 23 90H84Z"/><path d="M75 85H27" stroke="#beae8c" stroke-width="1.8"/>
      <path d="M24 6H82Q88 6 88 12V73Q88 80 82 80H24Z" fill="${cover}"/>
      <path d="M24 16H14M24 70H14" stroke="#ffebb1" stroke-width="3.6"/>
      <rect x="30" y="13" width="52" height="24" rx="7" fill="#fff9e4" stroke="none"/>
      <text x="56" y="32" font-size="20" font-family="PingFang SC,Microsoft YaHei,sans-serif" text-anchor="middle" font-weight="800" stroke="none" fill="#523429">${title}</text>
      ${landscape}`;
  }
  const drawings={
    chinese:textbook('语文','#ff9e87','#ce5749',`
      ${dot(68,49,8,'#ffdc67')}
      <path d="M27 67Q37 43 58 61L84 63V77H27Z" fill="#f6f5c7" stroke="none"/>
      <path d="M26 76Q53 73 67 62Q76 57 86 60V73Q86 78 80 78H26Z" fill="#74bf8f" stroke="none"/>
      <path d="M37 58V63Q39 67 44 64L50 60" stroke="#704435" stroke-width="2.3" fill="none"/>
      <g transform="translate(25 35) scale(.33)" stroke-width="5">${patches.bunny}${face}</g>
      <path d="M58 68q3-5 8-2m4 3q5-4 7-2" stroke="#f3db72" stroke-width="2.3" fill="none"/>
    `),
    math:textbook('数学','#87cbe2','#4a8bb8',`
      <rect x="32" y="45" width="17" height="17" rx="3" fill="#ffdb65" transform="rotate(-14 40 53)"/>
      <path d="M55 74L65 53L79 71Z" fill="#97d6ad"/>
      <circle cx="72" cy="48" r="9" fill="#fa8671"/>
      <path d="M38 71H46M42 67V75" stroke-width="4" stroke="#fff9dc"/>
    `),
    science:textbook('科学','#97d6b1','#368c74',`
      <ellipse cx="55" cy="58" rx="15" ry="15" fill="#86ccea"/>
      <path d="M42 56Q43 45 54 45L57 49L52 53L53 59L47 57ZM59 69L60 64L66 61L68 63Q66 70 56 71Z" fill="#77b16b" stroke="none"/>
      <path d="M37 57Q17 79 58 65Q93 50 72 50" fill="none" stroke="#653f32" stroke-width="5"/>
      <path d="M37 57Q17 79 58 65Q93 50 72 50" fill="none" stroke="#ffcf5b" stroke-width="2.5"/>
      <path d="M35 41V49M31 45H39M74 64V72M70 68H78" stroke="#fffbe0" stroke-width="3.5"/>
    `),
    sketch:`<g transform="rotate(11 50 50)">
      <rect x="9" y="16" width="80" height="73" rx="4" fill="#76aabe"/>
      <rect x="11" y="12" width="80" height="73" rx="4" fill="#ece5d0"/>
      <path d="M11 80V12Q11 8 16 8H88Q92 8 92 12V63L74 80Z" fill="#fffef4"/>
      <path d="M74 80V66Q74 63 78 63H92Z" fill="#ffd77f"/>
      <path d="M19 57L36 34L54 58L65 45L78 57M22 66H58" stroke="#63b48f" stroke-width="4.5" fill="none"/>
      <circle cx="63" cy="27" r="8" stroke="#ef9842" fill="#ffdf74"/>
      <path d="M23 27H33M78 36H84" stroke="#85cbe2" stroke-width="4"/>
    </g>`,
    glue:`<g transform="rotate(19 50 50)">
      <rect x="32" y="9" width="36" height="84" rx="8" fill="#fffcef"/>
      <rect x="31" y="5" width="38" height="29" rx="7" fill="#9e85d5"/>
      <path d="M39 11V25" stroke="#fff9" stroke-width="5"/>
      <path d="M32 41H68V75H32Z" fill="#ffcf76"/>
      <g transform="translate(35 43) scale(.3)" stroke-width="6">${patches.flower}</g>
      <rect x="31" y="80" width="38" height="14" rx="5" fill="#b49ee8"/>
      <path d="M39 85V90M46 85V90M54 85V90M61 85V90" stroke="#765895" stroke-width="2"/>
    </g>`,
    firstaid:`<path d="M33 30V19Q33 13 40 13H60Q67 13 67 19V30" fill="none" stroke-width="11"/>
      <path d="M33 30V19Q33 13 40 13H60Q67 13 67 19V30" fill="none" stroke="#76c5b2" stroke-width="5"/>
      <rect x="7" y="26" width="86" height="62" rx="13" fill="#519e92"/>
      <rect x="7" y="25" width="86" height="57" rx="13" fill="#fffaf0"/>
      <path d="M12 44H88" stroke-dasharray="4 5" stroke="#d6bd9d" stroke-width="2"/>
      <rect x="72" y="42" width="8" height="14" rx="3" fill="#ffc665" stroke-width="2.2"/>
      <circle cx="46" cy="54" r="19" fill="#64b99e" stroke-width="2.3"/>
      <path d="M46 44V64M36 54H56" stroke-width="7" stroke="white"/>`,
    lunch:`<rect x="6" y="23" width="88" height="65" rx="14" fill="#e98b45"/>
      <rect x="6" y="15" width="88" height="62" rx="14" fill="#ffc16d"/>
      <rect x="12" y="21" width="76" height="50" rx="10" fill="#fff7df"/>
      <path d="M56 21V71M56 46H88" stroke="#915d39" stroke-width="4"/>
      <path d="M19 53L27 35Q35 20 44 35L51 53Q55 64 44 64H25Q15 64 19 53Z" fill="#fffef5" stroke-width="2.4"/>
      <path d="M28 64V51Q28 49 30 49H40Q42 49 42 51V64Z" fill="#305b4d"/>
      ${dot(34,39,4,'#f58767')}
      <path d="M67 41Q54 35 63 30Q61 22 72 26Q82 22 81 31Q87 40 77 40Z" fill="#83c580" stroke-width="2"/>
      <rect x="61" y="51" width="22" height="15" rx="5" fill="#ffdb62" stroke-width="2"/>
      <path d="M69 52V65M76 52V65" stroke="#e6914b" stroke-width="2"/>
    `,
    exercise:`<rect x="15" y="7" width="70" height="87" rx="7" fill="#358d7c"/>
      <rect x="15" y="5" width="70" height="84" rx="7" fill="#fbf6e2"/>
      <path d="M15 18Q15 8 21 8H79Q85 8 85 18V72H15Z" fill="#96dbb5" stroke="none"/>
      <path d="M25 6V88" stroke="#327a70" stroke-width="2"/>
      <rect x="31" y="23" width="46" height="35" rx="5" fill="#fffdf1" stroke-width="2.1"/>
      <path d="M37 34H71M37 43H64M37 51H55" stroke-width="2.3" stroke="#70a9a2"/>
      <path d="M25 80H83" stroke-width="2.5" stroke="#65ad93"/>
      <g transform="translate(57 48) scale(.28)" stroke-width="6">${patches.flower}</g>
      ${[0,1,2,3,4].map(i=>`<rect x="9" y="${17+i*15}" width="13" height="6" rx="3" fill="#fbd26f" stroke-width="2.1"/>`).join('')}`,
    pencil:`<g transform="rotate(39 50 50)">
      <rect x="39" y="1" width="22" height="18" rx="6" fill="#fd8a88"/>
      <path d="M38 20H62V74L50 99L38 74Z" fill="#ffda9c"/>
      <path d="M38 18H62V75L56 71L50 75L44 71L38 75Z" fill="#ffca3e"/>
      <path d="M43 24V66" stroke="#fff0a1" stroke-width="4"/>
      <path d="M57 24V66" stroke="#f39534" stroke-width="5"/>
      <rect x="37" y="12" width="26" height="12" rx="3" fill="#9cc2c8"/>
      <path d="M44 17H54" stroke="#fcfff6"/>
      <path d="M45 89L50 99L55 89Z" fill="#584859"/>
      <text x="50" y="46" text-anchor="middle" fill="#5b3927" stroke="none" font-size="14" font-family="sans-serif" font-weight="900" transform="rotate(90 50 42)">HB</text>
    </g>`,
    eraser:`<g transform="rotate(-21 50 50)">
      <rect x="9" y="32" width="82" height="47" rx="9" fill="#ee908e"/>
      <rect x="9" y="24" width="82" height="44" rx="9" fill="#ffc7b4"/>
      <path d="M16 36Q16 30 27 31" fill="none" stroke="#fff5d1" stroke-width="5"/>
      <path d="M41 24H82V79H41Z" fill="#61abbc"/>
      <path d="M41 24H82V68H41Z" fill="#86d4d4"/>
      <path d="M35 24V68H41V79H35V68" fill="#fff3ca"/>
      <g transform="translate(38 22) scale(.47)" stroke-width="5">${star}${face}</g></g>`,
    ruler:`<g transform="rotate(-36 50 50)">
      <rect x="-1" y="32" width="102" height="36" rx="6" fill="#f9d576"/>
      <rect x="-1" y="29" width="102" height="34" rx="6" fill="#ffe9a7"/>
      <circle cx="12" cy="51" r="5" fill="#a9dac9"/>
      ${Array.from({length:15},(_,i)=>`<path d="M${8+i*6} 30v${i%3?6:12}" stroke-width="2.3"/>`).join('')}
      <path d="M25 54H90" stroke="#f3ab53" stroke-width="4"/></g>`,
    paper:`<g stroke-width="2.5">
      <path d="M22 5L88 21L71 88L5 71Z" fill="#72b7dc"/>
      <path d="M6 32L73 10L95 76L28 97Z" fill="#f38176"/>
      <path d="M17 20H82V86H17Z" fill="#ffda67"/>
      <path d="M17 86L82 20L82 86Z" fill="#ffed9b" stroke-width="1.7" stroke-dasharray="4 4"/>
      <path d="M24 24H58L68 34V68H24Z" fill="#79c996"/>
      <path d="M58 24L68 34H58Z" fill="#fff8dc"/>
      <path d="M23 73L42 55L58 54L83 37L76 60L87 67L72 66L58 78L45 65Z" fill="#fff9ee"/>
      <path d="M42 55L45 65L83 37L58 78" fill="#f5b6d7"/>
      <path d="M45 65L58 78L57 57Z" fill="#dd81a9"/></g>`,
    scissors:`<g transform="rotate(17 50 50)">
      <path d="M39 65L58 7C61-2 69 1 68 10C66 34 58 52 48 70Z" fill="#b2c9d0"/>
      <path d="M62 65L42 7C39-2 31 1 32 10C34 34 42 52 52 70Z" fill="#e3edf0"/>
      <path d="M38 11L46 36" stroke="white" stroke-width="4"/>
      <circle cx="50" cy="46" r="6.5" fill="#ffc657"/>
      <path d="M48 47L52 45" stroke-width="2"/>
      ${[-1,1].map((dir,i)=>`<g transform="translate(${50+dir*20} 75) rotate(${-dir*26})">
        <ellipse rx="17" ry="21" fill="${i?'#f88155':'#ffae4a'}"/>
        <ellipse rx="9" ry="12" fill="#fff4dc"/>
        <path d="M-10 -11Q-7 -15 -2 -16" stroke="#fff2af" fill="none" stroke-width="3"/>
      </g>`).join('')}</g>`,
    pens:`
      ${['#f9666d','#ffa253','#ffda52','#75c785','#60acd7','#b28dd4'].map((color,i)=>`
        <g transform="translate(${10+i*13.5} ${[18,10,4,8,12,18][i]})" stroke-width="2.1">
          <rect width="13" height="68" rx="4" fill="#fff3df"/>
          <rect width="13" height="26" rx="4" fill="${color}"/>
          <path d="M4 6v13" stroke="#fff9" stroke-width="3.5"/>
          <path d="M1 33H12M1 42H12" stroke="${color}" stroke-width="4"/>
        </g>`).join('')}
      <rect x="7" y="47" width="86" height="44" rx="10" fill="#6bc6b3"/>
      <path d="M14 55H86M15 83H85" stroke-dasharray="3 5" stroke-width="2.1" stroke="#fffde4"/>
      <g transform="translate(32 50) scale(.36)" stroke-width="6">${star}${face}</g>`,
    lens:`<path d="M56 65L81 89C89 98 102 85 92 76L66 53" fill="#f6935a"/><path d="M63 70L73 60M76 70L89 82" stroke="#fff6bf"/><circle cx="40" cy="39" r="34" fill="#ffe28c"/><circle cx="40" cy="39" r="26" fill="#afe0e8"/><path d="M22 37Q23 24 39 21M49 52l6-8" stroke="white" stroke-width="5" fill="none"/>`,
    water:`<path fill="none" d="M30 28C1 44 19 94 27 72L38 45" stroke-width="6"/><rect x="34" y="6" width="34" height="20" rx="8" fill="#ee8955"/><rect x="26" y="20" width="50" height="72" rx="16" fill="#79c9c2"/><rect x="26" y="19" width="50" height="14" rx="7" fill="#ffc25f"/><path d="M34 42v29" stroke="#fffa" stroke-width="5"/><ellipse cx="54" cy="60" rx="14" ry="16" stroke="none"/><path d="M54 49Q69 69 54 69Q39 69 54 49Z" fill="#6abddd" stroke-width="2"/>`,
    book:`<path d="M14 15Q14 7 23 7H78Q86 7 86 14V84Q86 92 79 92H23Q14 92 14 83Z" fill="#729ac6"/><path d="M82 78H22Q11 85 23 90H82Z"/><path d="M27 9V77"/><path d="M39 22H73M48 29H64" stroke="#fff9dc" stroke-width="4"/><path d="M58 85V99L66 94L73 99V85" fill="#fe9677" stroke-width="2"/><g transform="translate(31 30) scale(.5)" stroke-width="5">${star}${face}</g>`,
    rope:`${['#653d2e','#ed755b'].map((c,i)=>`<path d="M20 49C-11 -6 85 -7 81 34C77 73 25 51 32 30C42 -3 93 0 85 52" stroke="${c}" stroke-width="${i?5:10}" fill="none"/>`).join('')}${[0,1].map(i=>`<g transform="translate(${i?90:11} 46) rotate(${i?31:-26})"><rect x="-3" width="16" height="46" rx="7" fill="#ffca60"/><path d="M-2 9H12M-2 37H12"/><path d="M3 16v13" stroke="#fff7d2" stroke-width="4"/></g>`).join('')}`,
    hat:`<circle cx="47" cy="16" r="5" fill="#ef8262"/><path d="M11 59Q11 17 46 17Q83 17 85 57L59 74Z" fill="#f8c359"/><path d="M49 18Q26 25 33 63M50 18Q73 22 75 58" fill="none"/><path d="M11 55Q58 67 85 54Q111 86 72 84Q23 82 11 64Z" fill="#f68b5c"/><path d="M20 60Q52 83 90 77" fill="none" stroke="#ffedb6" stroke-dasharray="2 5"/><g transform="translate(39 26) scale(.32)" stroke-width="6">${patches.flower}</g>`,
    umbrella:`<path d="M51 8V79Q51 98 36 91Q30 88 32 80" fill="none" stroke-width="9"/><path d="M51 8V79Q51 98 36 91Q30 88 32 80" fill="none" stroke="#ffcc62" stroke-width="4"/><path d="M6 54C9 4 90 4 95 54Q82 44 73 56Q51 43 28 56Q16 44 6 54Z" fill="#ed856b"/><path d="M28 56Q30 23 50 16Q72 24 73 56Q51 43 28 56Z" fill="#ffd883"/>${dot(18,40,4,'white')}${dot(82,40,4,'white')}`,
    sunny:`<circle cx="50" cy="50" r="27" fill="#ffcc5d"/>${face}${Array.from({length:8},(_,i)=>`<path transform="rotate(${45*i} 50 50)" d="M50 5V14" stroke-width="6" stroke="#e58738"/>`).join('')}`,
    rain:'<path d="M20 64C-5 55 7 22 26 30C28 0 78 8 77 34C99 25 103 65 76 64Z" fill="#b4dfeb"/><path d="M30 74l-5 10m27-8-6 14m29-16-5 10" stroke="#5a9abc" stroke-width="7"/>'
  };
  const picture=id=>svg(drawings[id]);
  const check=svg('<path stroke="currentColor" stroke-width="13" fill="none" d="M16 47L42 74L87 24"/>');

  function patchArt(id){
    return (Object.hasOwn(patches,id)?patches[id]:patches.bunny)+face;
  }
  function charmArt(id){
    const charms=[
      `<path d="M0 0L-11 23M0 0L9 19M0 0Q-23 -6 -21 9Q-9 11 0 0" fill="#86c875"/>
      <circle cx="-10" cy="23" r="11" fill="#ed6659"/><circle cx="9" cy="21" r="11" fill="#fe7c79"/>${dot(-14,19,2.6,'#fff')}${dot(6,17,2.6,'#fff')}`,
      '<circle cx="0" cy="27" r="7" fill="#ed964f"/><path d="M-21 25C-10 15 -21 2 0 0C21 2 10 15 21 25Z" fill="#ffcb43"/><path d="M-6 9L-7 14" stroke="white"/>',
      `<g transform="translate(-24 -8) scale(.48)" stroke-width="5">${star}</g>`,
      `<g transform="translate(-24 -8) scale(.48)" stroke-width="5">${patches.flower}</g>`
    ];
    return Number.isInteger(id)&&charms[id]?`<g class="pk-charm"><path d="M242 130Q260 132 258 156" stroke-width="6" fill="none"/><path d="M242 130Q260 132 258 156" stroke="#f6c04d" stroke-width="3" fill="none"/><g transform="translate(258 152)">${charms[id]}</g></g>`:'';
  }
  function pockets(shape){
    const pocket=(x,y,w,h)=>`<g transform="translate(${x} ${y})">
      <rect y="4" width="${w}" height="${h}" rx="15" fill="#66311236" stroke="none"/>
      <rect width="${w}" height="${h}" rx="15" fill="var(--lining)"/>
      <path d="M6 16H${w-6}" stroke="var(--trim)" stroke-width="6"/>
      <rect x="${w-20}" y="15" width="8" height="13" rx="4" fill="#ffc45a" stroke-width="2"/></g>`;
    if(shape===2)return pocket(57,195,77,58)+pocket(146,195,77,58);
    if(shape===1)return `${pocket(63,213,154,41)}
      <path d="M43 126Q141 175 237 126V182Q237 201 215 201H65Q43 201 43 182Z" fill="var(--lining)"/>
      ${[66,198].map(x=>`<g transform="translate(${x} 167)"><rect width="16" height="45" rx="7" fill="var(--trim)"/><rect x="-3" y="20" width="22" height="11" rx="4" fill="#ffcd75"/></g>`).join('')}`;
    return pocket(59,191,162,62);
  }
  function badge(art,drawing){
    if(window.Doodle?.valid(drawing)){
      const c=document.createElement('canvas');
      c.width=c.height=256;
      Doodle.paint(c,drawing);
      return `<image x="105" y="140" width="70" height="70" href="${c.toDataURL()}"/>`;
    }
    return `<circle cx="140" cy="175" r="31" stroke="#89542a55"/><g transform="translate(109 144) scale(.62)" stroke-width="3.9">${patchArt(art)}</g>`;
  }
  function bagArt({art,shape,charm,drawing}){
    const back=`<path fill="none" stroke-width="16" d="M100 56C94 7 186 7 180 56"/><path fill="none" stroke="var(--trim)" stroke-width="9" d="M100 56C94 7 186 7 180 56"/>
      <rect x="25" y="76" width="230" height="182" rx="54" fill="var(--trim)"/><rect x="12" y="154" width="256" height="108" rx="25" fill="var(--fabric)"/>
      <path d="M12 176H267"/><rect x="32" y="43" width="216" height="225" rx="65" fill="var(--fabric)"/>
      <ellipse cx="140" cy="110" rx="104" ry="48" fill="#6e4940" stroke="var(--trim)" stroke-width="8"/>
      <ellipse cx="140" cy="110" rx="105" ry="50" fill="none" stroke-dasharray="2 6"/>
      <g class="pk-lid"><path d="M32 103C32 23 248 23 248 103V179H32Z" stroke="none" fill="var(--fabric)"/>
      <path d="M45 96Q52 60 103 55" stroke="#fff7" fill="none" stroke-width="6"/></g>`;
    const front=`<path d="M32 103C61 162 219 162 248 103V221C248 262 228 275 194 275H86C52 275 32 262 32 221Z" fill="var(--fabric)"/>
      <path d="M32 104C61 163 219 163 248 104M41 111V216Q41 263 85 263H196Q239 263 239 216V111" stroke="#fff9" stroke-width="3" fill="none" stroke-dasharray="4 6"/>
      <path d="M32 103C61 162 219 162 248 103" stroke-width="7" stroke="var(--trim)" fill="none"/>
      ${pockets(shape)}
      ${badge(art,drawing)}
      ${charmArt(charm)}`;
    return svg(back,'0 0 280 290','pk-back')+'<span class="pk-inside"></span>'+svg(front,'0 0 280 290','pk-front');
  }

  // A checklist can remember an empty container. Only the town knows whether
  // it holds food or water and whether it was packed at the table or stove.
  function carried(items,p){
    const ids=new Set(items);
    if(p.packedLunch)ids.add('lunch');
    else if(p.meals.length)ids.delete('lunch');
    if(p.packedWater)ids.add('water');
    else if(p.cups)ids.delete('water');
    return [...ids];
  }
  function contents(p){
    return {
      lunch:p.meals.length?'饭盒 '+p.meals.length+' 份 · '+p.meals.join('、'):'空饭盒',
      water:p.cups?'水壶 '+p.cups+' 杯水':'空水壶'
    };
  }
  function provisionsRow(p,items,interactive=false){
    const row=document.createElement('div'),text=contents(p);
    row.className='pk-provisions';
    for(const id of ['lunch','water']){
      const el=document.createElement(interactive?'button':'span'),title=document.createElement('span'),note=document.createElement('small');
      const has=items.includes(id),ready=id==='lunch'?p.meals.length:p.cups;
      el.dataset.provision=id;
      el.innerHTML=picture(id);
      let name=text[id],hint;
      if(id==='lunch'){
        if(ready)name='饭盒 '+p.meals.length+' 份';
        hint=ready?p.meals.join('、'):'回餐桌装饭';
      }else{
        if(ready)name='水壶';
        hint=ready?'剩 '+p.cups+' 杯水':p.packedWater?'最后一杯已倒好':'去灶台装水';
      }
      title.textContent=(interactive?'':has?'已带':ready?'未带':'')+name;
      note.textContent=hint;
      title.append(note);
      if(interactive){
        el.type='button';
        el.setAttribute('aria-pressed',String(has));
      }
      el.append(title);
      row.append(el);
    }
    return row;
  }

  let current;
  function open({bag={},day=1,packed=[],draft=null,provisions,onSeal,onDone,onClose}={}){
    if(current?.isConnected)return;
    day=Number.isSafeInteger(day)&&day>0?day:1;
    const {required,weather,lessons}=info(day);
    const supplies=Object.keys(labels);
    // A child may pack just one thing for free play, without completing a school day.
    const resuming=Array.isArray(draft);
    const saved=resuming?draft:Array.isArray(packed)?packed:[];
    const kept=saved.filter(id=>supplies.includes(id));
    const selected=new Set(resuming?kept:carried(kept,provisions));
    const dialog=current=document.createElement('dialog');
    dialog.className='pack-desk';
    dialog.setAttribute('aria-label','收拾书包');
    const color=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(value)?value:fallback;
    dialog.style.setProperty('--fabric',color(bag.color,'#ef9281'));
    dialog.style.setProperty('--trim',color(bag.accent,'#ffcd78'));
    dialog.style.setProperty('--lining',color(bag.trim,'#fff0c9'));
    dialog.style.setProperty('--pk-total',required.length);
    dialog.innerHTML=`
      <section class="pk-bar">
        <strong>收拾书包</strong>
        <span>第 ${day} 天 ${weather==='晴'?picture('sunny'):weather==='雨'?picture('rain'):''} ${weather==='多云'?weather:weather+'天'} <b>${lessons.join('、')}课</b></span>
        <button type="button" class="pk-exit" aria-label="返回">${svg('<path d="M84 51H15L46 20M15 51L46 82" stroke="currentColor" stroke-width="10" fill="none"/>')}返回</button>
      </section>
      <section class="pk-table">
        <section class="pk-list" aria-label="今天的清单">
          <b>今天带什么</b>
          ${required.map(id=>`<button type="button" data-pack-need="${id}" title="找一找${labels[id]}"><i>${check}</i><small>${courses[id]}</small><em>${labels[id]}</em></button>`).join('')}
        </section>
        <section class="pk-center">
          <span class="pk-fit"><span class="pk-bag">${bagArt(bag)}</span></span>
          <b><span class="pk-name"></span> <span class="pk-count"></span></b>
        </section>
        <section class="pk-mat" aria-label="桌上的用品">
          ${supplies.map(id=>`<button type="button" data-pack-item="${id}" aria-pressed="false">
            ${picture(id)}<b>${labels[id]}</b><i>${check}</i></button>`).join('')}
        </section>
      </section>
      <section class="pk-controls">
        <span role="status" aria-live="polite"></span>
        <div class="pk-save"><button class="pk-light" type="button">先带这些</button>
        <button class="pk-zip" type="button" aria-disabled="true" aria-label="拉上拉链">
          <i>${svg('<rect x="29" y="9" width="42" height="28" rx="9" fill="#ffda85" stroke-width="6"/><path fill="#ffba4e" stroke-width="6" d="M35 25H65L76 77Q75 90 63 90H37Q24 90 24 77Z"/><rect x="40" y="57" width="20" height="20" rx="6" fill="#fff9de" stroke-width="6"/>')}</i><b>拉上拉链</b><em>››</em>
        </button></div>
      </section>`;
    const find=s=>dialog.querySelector(s);
    const kit=provisionsRow(provisions,[...selected],true);
    find('.pk-bar').after(kit);
    const detail=contents(provisions);
    find('[data-pack-item=lunch] b').textContent=provisions.meals.length?'饭盒·'+provisions.meals.length+'份':'空饭盒';
    find('[data-pack-item=water] b').textContent=provisions.cups?'水壶·'+provisions.cups+'杯':'空水壶';
    find('.pk-name').textContent=bag.name||'我的书包';
    const status=find('[role="status"]'),zip=find('.pk-zip'),target=find('.pk-bag'),inside=find('.pk-inside');
    const itemButtons=[...dialog.querySelectorAll('[data-pack-item]')];
    let sealing=false,finished=false,active=null;
    const play=(el,frames,ms=320)=>el.animate?.(frames,{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:ms,easing:'ease-out'});
    function render(changed){
      const packedNow=selected.has(changed);
      const needed=required.filter(id=>!selected.has(id));
      const count=required.length-needed.length,extra=selected.size-count;
      const light=find('.pk-light');
      light.hidden=!needed.length||!selected.size&&!packed.length&&!provisions.packedLunch&&!provisions.packedWater;
      light.textContent=selected.size?'先带这些':'清空书包';
      zip.setAttribute('aria-disabled',String(!!needed.length));
      zip.querySelector('b').textContent=needed.length?`还差 ${needed.length} 件`:'拉上拉链';
      status.textContent=!needed.length?'带齐啦！点一下或向右拉就好':
        !selected.size?'照着清单装，还能多带喜欢的东西':
        packedNow?`${labels[changed]}装好了，接着找${labels[needed[0]]}吧`:`还差 ${needed.length} 件，找找${labels[needed[0]]}吧`;
      find('.pk-count').textContent=`${count} / ${required.length}`+(extra?` ＋${extra}`:'');
      for(const row of dialog.querySelectorAll('[data-pack-need]')){
        const id=row.dataset.packNeed,has=selected.has(id);
        row.classList.toggle('pk-got',has);
        row.setAttribute('aria-label',has?labels[id]+'已装好':'找一找'+labels[id]);
      }
      for(const btn of itemButtons){
        const id=btn.dataset.packItem,has=selected.has(id);
        btn.setAttribute('aria-pressed',String(has));
        btn.setAttribute('aria-label',(has?'拿出':'放入')+(detail[id]||labels[id]));
      }
      for(const btn of kit.children){
        const id=btn.dataset.provision,has=selected.has(id);
        btn.setAttribute('aria-pressed',String(has));
      }
      const columns=selected.size<=3?3:selected.size<=8?4:selected.size<=10?5:Math.max(5,Math.ceil(selected.size/3));
      inside.style.setProperty('--pk-columns',columns);
      inside.style.setProperty('--pk-rows',Math.ceil(selected.size/columns)||1);
      inside.innerHTML=Array.from(selected,id=>`<button type="button" data-pack-remove="${id}" aria-label="拿出${labels[id]}">${picture(id)}</button>`).join('');
    }
    function fly(icon,from,to){
      if(!icon.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const pos=rect=>[rect.x+rect.width/2,rect.y+rect.height/2,Math.min(rect.width,rect.height)];
      const [x,y,w]=pos(from),[tx,ty,tw]=pos(to);
      const flight=icon.cloneNode(true);
      flight.classList.add('pk-flight');
      Object.assign(flight.style,{left:x-w/2+'px',top:y-w/2+'px',width:w+'px',height:w+'px'});
      dialog.append(flight);
      const hop=flight.animate([
        {transform:'rotate(-6deg)'},
        {offset:.5,transform:`translate(${(tx-x)/2}px,${(ty-y)/2-Math.min(54,Math.min(y,ty)*.3)}px) rotate(9deg) scale(1.06)`},
        {transform:`translate(${tx-x}px,${ty-y}px) rotate(-4deg) scale(${tw/w})`,opacity:.5}
      ],{duration:300,easing:'ease-in-out'});
      hop.onfinish=hop.oncancel=()=>flight.remove();
    }
    function toggle(id,dragged=false){
      if(sealing)return;
      const source=find(`[data-pack-item="${id}"]`);
      const removing=selected.delete(id);
      const moving=removing?find(`[data-pack-remove="${id}"] svg`):source.querySelector('svg');
      const from=dragged?null:moving.getBoundingClientRect();
      if(!removing)selected.add(id);
      render(id);
      if(!removing&&required.includes(id)){
        play(find(`[data-pack-need="${id}"] i`),[{scale:'.6',rotate:'-30deg'},{scale:'1.25',rotate:'10deg'},{scale:'1',rotate:'0deg'}]);
      }
      const to=removing?source:find(`[data-pack-remove="${id}"]`);
      if(!dragged)fly(moving,from,to.querySelector('svg').getBoundingClientRect());
      play(to,[{transform:'translateY(-24%) rotate(-10deg) scale(.72)'},{offset:.6,transform:'translateY(4%) scale(1.1)'},{transform:'none'}]);
      if(!removing)play(target,[{transform:'none'},{transform:'translateY(2%) scale(1.04,.96)'},{transform:'none'}]);
    }
    function finish(done){
      if(finished)return;
      finished=true;
      dialog.close();
      dialog.remove();
      current=null;
      if(done)onDone?.([...selected]);
      else onClose?.([...selected]);
    }
    function seal(light=false){
      if(sealing||active)return;
      const missing=required.find(id=>!selected.has(id));
      if(missing&&!light){
        hint(missing);
        play(zip,[{translate:'0'},{translate:'-6px'},{translate:'5px'},{translate:'0'}]);
        return;
      }
      sealing=true;
      // Commit once, before the success animation. A refresh must not undo the zip.
      if(onSeal?.([...selected])===false){
        sealing=false;
        status.textContent='饭盒或水壶有变化，返回后再整理一次吧。';
        return;
      }
      dialog.classList.add('pk-sealing');
      status.textContent='背好书包，出发啦！';
      zip.querySelector('b').textContent='收好啦';
      for(let i=0;i<10;i++){
        const s=document.createElement('span');
        s.className='pk-spark';
        s.innerHTML=svg(star);
        target.append(s);
        const a=i*Math.PI/5;
        play(s,[{opacity:0},{offset:.3,opacity:1},{transform:`translate(${Math.sin(a)*540}%,${Math.cos(a)*500}%) rotate(160deg)`,opacity:0}],740);
      }
      setTimeout(()=>finish(true),730);
    }
    // Keep native mouse/keyboard clicks. Handle taps directly in case the browser cancels a click after finger drift.
    let suppressClick=false;
    function move(e){
      if(!active||active.pointer!==e.pointerId)return;
      const dx=e.clientX-active.x,dy=e.clientY-active.y;
      if(!active.dragging&&Math.hypot(dx,dy)<13)return;
      active.dragging=true;
      if(active.source===zip){
        if(zip.getAttribute('aria-disabled')==='true')return;
        const travel=zip.clientWidth-zip.querySelector('i').offsetWidth;
        const offset=e.clientX-zip.getBoundingClientRect().left-zip.querySelector('i').offsetWidth/2;
        zip.querySelector('i').style.left=Math.max(0,Math.min(travel,offset))+'px';
        return;
      }
      if(!active.ghost){
        const icon=active.source.querySelector('svg');
        const ghost=active.ghost=icon.cloneNode(true);
        ghost.classList.add('pk-ghost');
        ghost.style.width=`${Math.max(62,icon.getBoundingClientRect().height)}px`;
        dialog.append(ghost);
        active.source.classList.add('pk-moving');
      }
      active.ghost.style.left=e.clientX+'px';
      active.ghost.style.top=e.clientY+'px';
      const rect=target.getBoundingClientRect();
      active.inBag=e.clientX>=rect.left-12&&e.clientX<=rect.right+12&&e.clientY>=rect.top-12&&e.clientY<=rect.bottom+12;
      target.classList.toggle('pk-hover',active.inBag&&!active.removing);
    }
    function release(e){
      if(!active||active.pointer!==e.pointerId)return;
      if(e.type==='pointerup')move(e);
      const a=active;
      active=null;
      if(!a.dragging){
        if(e.type==='pointerup'&&e.pointerType!=='mouse'){
          suppressClick=true;
          if(a.source===zip)seal();
          else toggle(a.id);
        }
        return;
      }
      suppressClick=true;
      a.source.classList.remove('pk-moving');
      a.ghost?.remove();
      target.classList.remove('pk-hover');
      zip.querySelector('i').style.removeProperty('left');
      if(e.type!=='pointerup')return;
      if(a.source===zip){
        // Pull from anywhere on the track, but only a predominantly rightward drag closes it.
        const dx=e.clientX-a.x,dy=Math.abs(e.clientY-a.y);
        if(dx>=12&&dx>dy&&dy<zip.clientHeight*1.5)seal();
      }else if(a.inBag!==a.removing)toggle(a.id,true);
    }
    dialog.onpointerdown=e=>{
      if(sealing||active||e.button!==0||!e.isPrimary)return;
      suppressClick=false;
      const source=e.target.closest('[data-pack-item],[data-pack-remove],.pk-zip');
      if(!source||source.disabled)return;
      const id=source.dataset.packItem||source.dataset.packRemove;
      source.setPointerCapture(e.pointerId);
      active={source,pointer:e.pointerId,x:e.clientX,y:e.clientY,id,removing:selected.has(id)};
    };
    dialog.onpointermove=move;
    dialog.onpointerup=dialog.onpointercancel=dialog.onlostpointercapture=release;
    function hint(id){
      const has=selected.has(id);
      const matching=find(`[data-pack-${has?'remove':'item'}="${id}"]`);
      status.textContent=has?`${labels[id]}已经装好啦`:`还要带${labels[id]}，点一下闪亮的图案吧`;
      play(matching,[{backgroundColor:'#fffbd000',scale:'1'},{backgroundColor:'#ffffa4',scale:'1.08'},{backgroundColor:'#ffe38955',scale:'1'},{backgroundColor:'#ffffa4',scale:'1.08'},{backgroundColor:'#fffbd000',scale:'1'}],1160);
    }
    dialog.onclick=e=>{
      if(sealing||active||suppressClick&&e.detail)return;
      const el=e.target.closest('button');
      if(!el)return;
      if(el.dataset.packNeed)hint(el.dataset.packNeed);
      else if(el===zip)seal();
      else if(el.classList.contains('pk-light'))seal(true);
      else if(el.classList.contains('pk-exit'))finish(false);
      else toggle(el.dataset.packItem||el.dataset.packRemove||el.dataset.provision);
    };
    dialog.oncancel=e=>{e.preventDefault();if(!sealing)finish(false)};
    dialog.onclose=()=>{if(!sealing)finish(false)};
    dialog.onkeydown=dialog.onkeyup=e=>e.stopPropagation();
    document.body.append(dialog);
    render();
    dialog.showModal();
    dialog.focus({preventScroll:true});
  }
  window.Packing=Object.freeze({open,info,labels,picture,bagArt,carried,provisionsRow,patch:id=>svg(patchArt(id))});
})();
