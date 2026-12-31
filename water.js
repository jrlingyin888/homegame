// A cup and flask travel with Xiaoman. Only the kitchen has a tap and a kettle.
window.TownWater=(()=>{
  'use strict';
  const drawing=(w,art)=>`<svg aria-hidden="true" viewBox="0 0 ${w} 126" fill="none" stroke="#65462c" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
  const shadow=(x,r)=>`<ellipse cx="${x}" cy="115" rx="${r}" ry="6" fill="#9d653027" stroke="none"/>`;
  const water='#7ccde0';
  function kettle(stage){
    return drawing(132,shadow(64,50)+`
      <path d="M92 44Q140 41 113 88L98 97" stroke-width="15"/>
      <path d="M92 44Q140 41 113 88L98 97" stroke="#517e71" stroke-width="9"/>
      <rect x="22" y="103" width="83" height="12" rx="6" fill="#598a76"/>
      <path d="M26 45L6 42L23 76Q9 108 39 108H90Q111 107 102 78L92 38H34Z" fill="#ffcf61"/>
      <path d="M21 91Q62 111 104 90Q106 108 89 108H39Q22 107 21 91" fill="#ef9d47" stroke="none"/>
      <path d="M25 42Q29 23 60 23T96 42Z" fill="#ffdf82"/>
      <rect x="49" y="14" width="21" height="12" rx="6" fill="#598a76"/>
      <path d="M37 33L44 31M27 82L30 68" stroke="#fff1ab" stroke-width="5"/>
      <rect x="79" y="53" width="12" height="39" rx="6" fill="#fff9e1"/>
      ${stage?'<rect x="81" y="59" width="8" height="31" rx="4" fill="'+water+'" stroke="none"/>':''}
      <path d="M86 69H90M86 80H90" stroke-width="2"/>
      <circle cx="39" cy="65" r="3.3" fill="#513e34" stroke="none"/><circle cx="65" cy="65" r="3.3" fill="#513e34" stroke="none"/>
      <path d="M43 73Q52 64 61 73Q52 85 43 73Z" fill="#f18b47" stroke-width="2.5"/>
      <circle cx="62" cy="109" r="3.5" fill="${stage===2?'#87ff96':'#fff1c4'}" stroke-width="1.7"/>
      ${stage===2?'<g class="steam" stroke="#94968a"><path d="M9 32Q2 27 8 21T8 11M19 27Q14 23 18 17"/></g>':''}`);
  }
  function flask(n){
    const ticks=Array.from({length:4},(_,i)=>`<rect x="29" y="${86-i*12}" width="20" height="8" rx="3" fill="${i<n?water:'#e6e2ca'}" stroke="none"/>`).join('');
    return drawing(82,shadow(40,34)+`
      <path d="M23 39C-3 50 -1 9 19 17" stroke="#975834" stroke-width="5"/>
      <rect x="15" y="29" width="49" height="85" rx="15" fill="#69bd9e"/>
      <path d="M16 95Q39 103 63 95V102Q61 114 48 114H29Q15 113 16 95" fill="#439681" stroke="none"/>
      <path d="M21 53V77" stroke="#b7eed2" stroke-width="4"/>
      <rect x="17" y="12" width="45" height="26" rx="10" fill="#559584"/>
      <rect x="14" y="28" width="51" height="12" rx="6" fill="#ffdd86"/>
      <path d="M25 19H40" stroke="#a7e9c8" stroke-width="4"/>
      <rect x="26" y="47" width="26" height="50" rx="6" fill="#fffae5" stroke-width="2"/>${ticks}`);
  }
  function cup(filled){
    return drawing(96,shadow(44,39)+`
      <path d="M63 66C97 54 94 96 66 96" stroke-width="15"/>
      <path d="M63 66C97 54 94 96 66 96" stroke-width="9" stroke="#ffb1a3"/>
      <path d="M9 56H71L68 99Q67 115 40 115T12 99Z" fill="#ffa99c"/>
      <ellipse cx="40" cy="56" rx="31" ry="10" fill="#ffe6d2"/>
      ${filled?'<ellipse cx="40" cy="59" rx="26" ry="5.7" fill="'+water+'" stroke="none"/><path d="M31 59L42 58" stroke="white" stroke-width="2"/>':''}
      <path d="M17 71L18 87" stroke="#ffdbbf" stroke-width="4"/>
      <path d="M35 80C34 70 47 70 46 80C57 77 58 90 50 90C56 101 44 104 40 97C36 105 23 100 30 91C20 88 26 77 35 80Z" fill="#fffbea" stroke-width="1.6"/>
      <circle cx="40" cy="87" r="4.3" fill="#ffe38a" stroke-width="1.6"/>`);
  }
  const labels=['空壶','已接水','已晾温'];
  function control(l,atStove){
    const button=(code,label,disabled=false)=>`<button class="primary" data-water-step="${code}" ${disabled?'disabled':''}>${label}</button>`;
    if(l.cup)return button('drink',l.water===100?'已经喝够啦':'端起杯子喝水',l.water===100);
    if(l.flask)return button('pour','倒一杯水');
    if(!atStove)return '<button class="primary" data-tool="goBoil">回家去灶台</button>';
    return [button('fillKettle','给烧水壶接水'),button('boil','和大人一起烧开，晾温'),button('fillFlask','装满随身壶')][l.kettle];
  }
  function panel(l,atStove,note,step){
    const hint=l.cup&&l.water===100?'已经喝够啦，这杯水留到口渴时再喝。':l.cup?'水已经倒好了，端起小花杯吧。':l.flask?'小花杯空着呢，倒一杯随身壶里的水吧。':
      atStove?['先接一壶水，再请大人帮忙烧开。','烧开再晾温，需要 15 分钟。','水温刚好，可以装进随身壶了。'][l.kettle]:'随身壶空了，回家点灶台上的小鸭壶吧。';
    const item=(svg,name,state,active)=>`<figure class="${active?'next-vessel':''}">${svg}<figcaption>${name}<small>${state}</small></figcaption></figure>`;
    return `<section class="water-tray" data-step="${step}" aria-label="饮水用具">
      ${item(kettle(l.kettle),'小鸭烧水壶',labels[l.kettle],!l.flask&&!l.cup)}
      ${item(flask(l.flask),'随身壶',l.flask+' / 4 杯',l.flask&&!l.cup)}
      ${item(cup(l.cup),'小花杯',l.cup?'一杯温水':'空杯',l.cup)}
      </section><p class="water-note" role="status">${note||hint}</p>
      <div class="water-row"><label>饮水 <meter min="0" max="100" value="${l.water}"></meter> ${l.water}%</label>${control(l,atStove)}</div>`;
  }
  function link(l,atStove,forgot=false){
    if(forgot)return '<button type="button" class="water-open" data-tool="flask">'+flask(0)+'<b>书包里没有水</b><small>回家准备</small> ›</button>';
    const text=!atStove?'打开随身壶':l.cup?'端杯喝水':l.flask?'倒一杯水':['接水烧水','烧开晾温','装入随身壶'][l.kettle];
    return `<button type="button" class="water-open" data-tool="${atStove?'boilWater':'flask'}">${atStove?kettle(l.kettle):flask(l.flask)}<b>${atStove?'小鸭壶 · ':''}${text}</b><small>${l.cup?'杯中有水':'还剩 '+l.flask+' 杯'}</small> ›</button>`;
  }
  return {panel,link};
})();
