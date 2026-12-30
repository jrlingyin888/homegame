(function () {
  'use strict';

  const ink = '#60392e';
  const light = '#fff9df';
  const art = Object.create(null);

  // Paint from back to front. Small, inset patches of colour keep the relief
  // independent of gradients, masks and document-wide SVG identifiers.
  const edge = width => width ? ` stroke="${ink}" stroke-width="${width}"` : '';
  const shape = (d, colour, width = 3.2) => `<path d="${d}" fill="${colour}"${edge(width)}/>`;
  const paint = (d, colour) => shape(d, colour, 0);
  const line = (d, colour = ink, width = 2.5) =>
    `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
  const oval = (x, y, rx, ry, colour, width = 0, angle = 0) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${colour}"${edge(width)}` +
    (angle ? ` transform="rotate(${angle} ${x} ${y})"` : '') + '/>';
  const dot = (x, y, r, colour, width) => oval(x, y, r, r, colour, width);
  const turn = (angle, x, y, drawing) => `<g transform="rotate(${angle} ${x} ${y})">${drawing}</g>`;
  const shadow = (rx, y = 58) => `<ellipse cx="32" cy="${y}" rx="${rx}" ry="3.2" fill="#934f28" opacity=".16"/>`;

  // Activities and timers in the daily journal.
  art.snowFriend=shadow(20)+line('M9 29L21 39M54 28L43 39',ink,4)+
    oval(32,44,16,14,'#edfaff',3)+dot(32,24,13,'#fffdf7',3)+
    shape('M16 17Q18 3 31 5Q43 6 46 18L46 21L16 20Z','#278277')+
    dot(32,5,4,'#ffc34c',2)+dot(26,25,1.9,ink)+dot(37,25,1.9,ink)+
    shape('M30 27L41 30L30 31Z','#f89a37',1.5)+
    shape('M20 33Q30 38 44 33L45 39L39 40L41 49H35L33 40L19 39Z','#ec6646',2.5);
  art.snowPath=shadow(21)+turn(28,31,29,
    shape('M29 38V6Q33 1 35 6V38Z','#ac6a3a')+
    shape('M22 31H42L49 54Q31 60 15 54Z','#ffcd56')+
    shape('M21 32L21 37H43V32Z','#df5746',2)+line('M29 44L27 54M36 44L37 54',ink,2));
  art.woolHat=shadow(22)+shape('M12 45C10 6 54 6 52 45Z','#ec5e55')+
    dot(32,11,7,'#fff4cb',3)+shape('M12 40H52Q59 46 53 53H11Q5 46 12 40Z','#ffe3a1')+
    line('M24 26Q21 31 21 37M32 23V37M40 26Q43 31 43 37','#a73c38',2.6);
  art.egg=shadow(20)+shape('M14 37C15 20 23 6 32 6C43 6 51 26 50 39C50 63 13 62 14 37Z','#ffe8c1')+
    oval(25,23,3,7,'#fffbea',0,30);

  // Ingredients
  art.bread = shadow(21, 54) +
    turn(-22, 32, 32,
      shape('M3 34C3 21 15 13 32 13C49 13 61 22 61 35C61 46 50 51 32 51C13 51 3 46 3 34Z', '#f6ac50') +
      paint('M5 34C10 43 20 45 33 44C49 43 57 38 58 29C64 45 48 50 32 49.5C17 49 6 47 5 34Z', '#d97937') +
      paint('M7 31C10 21 19 15 33 15C41 15 48 18 52 22C36 17 18 21 7 31Z', '#ffd678') +
      paint('M18 17Q27 18 28 29C27 33 23 32 22 29Q20 22 14 19ZM30 15Q41 17 42 28C42 32 37 32 36 28Q34 19 27 15ZM44 17Q53 20 54 28C53 32 50 31 49 28Q47 21 41 16Z', '#b8602c') +
      line('M17 20.5Q22 22 24 28M29 17Q36 19 38 27M43 18.5Q49 21 51 27', '#ffe5a1', 3.5) +
      line('M10 32Q11 28 15 26', light, 3) +
      line('M17 37l2 -1M31 34l1 1M42 38l2 -1', '#ffdc84', 2.4)
    );

  art.milk = shadow(18) +
    shape('M22 11H42V18C42 23 50 24 50 34V51Q50 59 42 59H22Q14 59 14 51V34C14 25 22 23 22 18Z', '#d5eef0') +
    paint('M23 21C21 26 16 27 16 35V50Q16 55 22 55H41Q46 55 46 50V33C46 27 40 24 40 21Q33 23 23 21Z', '#fffced') +
    paint('M37 15L40.5 15V19C41 24 48.5 26 48.5 34V51Q48 57.5 41 57.5H22Q18 57 17 54Q42 56 42 50V33C42 26 36 24 37 15Z', '#a1ccd2') +
    shape('M14.5 33Q32 35 49.5 33V49Q33 52 14.5 49Z', '#67bace', 2.4) +
    paint('M42 34.9L48.3 34.4V48L42 48.7Z', '#3c93ac') +
    paint('M32 36C30 39 27 41 27 44A5 4.5 0 0 0 37 44C37 41 34 38 32 36Z', '#fffdf1') +
    line('M20 38V44M21 30L24 27', '#ffffff', 3.2) +
    shape('M19.5 9Q19.5 5 24 5H40Q44.5 5 44.5 9V14Q33 16.5 19.5 14Z', '#ed6b55') +
    line('M24 9H32', '#ffba88', 2.8) +
    line('M39 9V12', '#bd4739', 2.5);

  art.rice = shadow(23) +
    shape('M16 21Q11 16 18 13Q19 8 25 9Q29 3 35 7Q42 5 45 12Q53 12 49 21Z', '#fffdf1', 3) +
    line('M22 15l2 -1M29 11l2 1M37 14l3 -1', '#dcbf96', 2.3) +
    shape('M18 21Q8 31 9 46L7 53Q6 58 13 57L18 56Q30 60 45 56L51 57Q57 58 55 52L53 46Q55 32 46 21Z', '#edb769') +
    paint('M16 30Q10 39 13 49Q24 55 38 49Q47 43 42 27Z', '#ffda91') +
    paint('M41 23Q50 35 45 45Q41 54 16 53Q30 60 45 54L54 55L51.5 46Q53 33 45 23Z', '#ca894a') +
    line('M13 52l4 -3M51 51l-4 -3M18 32l-2 5', '#af693f', 2.3) +
    shape('M14 17Q29 20 48 17C54 16 54 24 49 25Q32 28 14 25C9 24 9 16 14 17Z', '#ffdd99', 3) +
    line('M16 21L27 22', light, 2.8) +
    // A painted stalk on the burlap and two loose grains.
    line('M25 51Q29 45 35 35', '#935330', 2.4) +
    oval(25, 39, 2.7, 5, '#ad5e2e', 0, -26) +
    oval(31, 34, 2.4, 4.6, '#ad5e2e', 0, -18) +
    oval(34, 45, 2.6, 5, '#ad5e2e', 0, 67) +
    oval(39, 38, 2.6, 4.6, '#ad5e2e', 0, 57) +
    oval(48, 56, 5, 2.7, '#fffbee', 2, -24) +
    oval(57, 52, 2.5, 4.5, '#fffbee', 2, 16);

  art.apple = shadow(18) +
    shape('M32 19C20 12 7 19 7 33C7 45 17 64 29 57Q32 55 35 57C47 64 57 46 57 32C57 19 45 13 32 19Z', '#f36850') +
    paint('M11 42C18 53 23 53 29 51Q32 50 36 52C47 54 53 37 51 22C61 31 51 61 39 56Q32 52 26 56Q17 59 11 42Z', '#d4453e') +
    paint('M10 34C10 22 20 16 30 21C20 22 18 30 16 37Q12 43 10 34Z', '#ff9670') +
    line('M16 31Q17 26 22 25', '#fff4cb', 4) +
    dot(15.8, 37, 1.7, '#ffd4a3') +
    line('M26 22Q32 26 38 22', '#ad3931', 2.5) +
    line('M32 22Q33 12 26 7', ink, 4.2) +
    shape('M32 16Q35 3 51 5Q49 18 32 16Z', '#94c860', 3) +
    paint('M35 15Q42 14 48 8Q46 15 35 15Z', '#539960');

  art.fish = shadow(19, 54) +
    dot(9, 15, 3.6, '#c0eff4', 2.1) + dot(15, 7.5, 2.4, '#c0eff4', 1.8) +
    turn(9, 32, 32,
      shape('M18 23Q19 10 31 11Q36 11 39 23ZM20 42Q26 57 38 52L36 42Z', '#f39258', 3) +
      shape('M42 31Q50 22 58 20C64 19 57 30 57 33C58 38 63 46 58 46Q49 44 42 36Z', '#fa9665') +
      line('M51 31l4 -3M51 36l3 2', '#cd5942', 2.3) +
      shape('M4 33C4 24 14 17 25 17C37 17 42 26 49 33C43 39 37 48 24 48C13 48 4 42 4 33Z', '#63c4c1') +
      paint('M6 34Q23 42 46 33Q32 51 17 45Q8 42 6 34Z', '#ffefc2') +
      paint('M15 43Q33 47 46 33C36 45 27 50 15 43Z', '#efba79') +
      line('M11 27Q15 22 23 22', '#baffea', 3.4) +
      line('M24 26Q29 34 23 42', '#347579', 2.5) +
      line('M31 24l2 2M37 28l2 2', '#348e94', 2.4) +
      shape('M29 34Q34 31 39 34Q34 42 29 37Z', '#ffac69', 2.2) +
      dot(16, 32, 4.1, ink) + dot(15, 30.5, 1.5, '#ffffff') +
      line('M6 37Q10 40 13 37', ink, 2.1)
    );

  art.water = shadow(18) +
    shape('M10 13C10 5 53 5 54 13L49 52C48 61 16 61 15 52Z', '#e1f6f6') +
    paint('M12.8 23Q22 19 32 23T51 22L47.4 51C46 58 18 58 16.6 51Z', '#6bcced') +
    paint('M16.5 26Q25 30 34 26T50 26Q46 46 39 51Q30 56 17 51Z', '#96e5f1') +
    paint('M46 18L51.6 16L47.4 51Q46 56 28 56Q41 54 42 48Z', '#50abc9') +
    line('M14 23Q22 19 32 23T50 22', '#368ba9', 2.4) +
    line('M11 13C12 20 51 20 53 13', ink, 2.5) +
    line('M17 12Q23 10 34 11M19 27l1.8 14', '#ffffff', 3.5) +
    dot(21.6, 47, 1.8, '#ffffff') +
    dot(38, 33, 2.8, '#e7fffe') + dot(32, 40, 1.7, '#e7fffe');

  // Meals share a footed bowl, with different glazes, decoration and fillings.
  function bowl(glaze, shade, decoration, filling) {
    return shadow(20, 59) +
      shape('M20 50L21 58Q32 61 43 58L44 50Z', glaze, 2.6) +
      shape('M6 29C7 44 16 55 32 55C48 55 57 44 58 29Z', glaze) +
      paint('M10 38Q35 56 54 34L56 34Q51 53 32 53.5Q16 53 10 38Z', shade) +
      decoration +
      oval(32, 29, 26, 9.5, light, 3.1) + filling;
  }

  const steam = line('M19 15C14 10 23 9 19 4M30 14C26 10 33 9 31 5', '#ae7755', 3);
  art.porridge = steam + bowl('#81c5d9', '#478eae',
    line('M14 41Q18 46 24 47', '#d6faff', 3) +
    line('M31 45q4 6 8 0q3 4 7 -2', '#e7fbff', 2.5),
    oval(32, 29, 22, 6.4, '#edd0a2') +
    oval(31, 30.4, 20, 5.4, '#fffdf2') +
    shape('M35 28L50 8C54 3 61 9 56 14L41 29Q38 28 35 28Z', '#d98c4d', 2.9) +
    line('M46 18L53 10', '#ffd595', 2.3) +
    line('M32 29Q38 27 45 30M16 30q3 -3 8 -2M25 32l3 0', '#d6b98c', 2.2)
  );

  art.soup = steam + line('M41 15Q38 12 42 9', '#ae7755', 3) +
    bowl('#f47a55', '#c7483e',
      line('M15 42Q18 46 22 47', '#ffda9c', 3.3) +
      dot(31, 46, 1.8, '#ffcf88') + dot(39, 45, 1.8, '#ffcf88'),
      oval(32, 29, 22.5, 6.8, '#de7733') +
      oval(32, 30.2, 21, 5.8, '#ffc955') +
      shape('M17 29L20 23Q21 21 23 22L29 25L25 32Z', '#ff8042', 2.1) +
      shape('M36 28C28 28 26 22 26 18Q34 17 37 23Q40 16 48 17Q47 28 36 28Z', '#86c958', 2.5) +
      line('M37 23v4', '#4f803e', 2.3) +
      dot(45, 30, 3.2, '#8eb849', 1.9) +
      line('M32 32l3 -1M14 30h1', '#fff4ac', 2.7)
    );

  art.hunger = bowl('#80c9a3', '#429481',
    line('M17 42l4 5M26 44l2 5M37 44l-1 5M46 42l-3 5', '#e6ffd3', 2.9),
    shape('M10 29Q9 21 15 20Q15 13 23 13Q26 5 35 9Q43 7 46 15Q53 15 53 23Q57 25 54 30Q32 41 10 29Z', '#fffef1', 2.9) +
    paint('M13 29Q43 34 50 20Q51 24 53 26L53 29Q32 39 13 29Z', '#f1dab3') +
    line('M20 23l3 -2M29 16l2 1M37 23l2 -2M28 26l2 1M44 17h1', '#dabc8d', 2.4)
  );

  art.lemon=shadow(17)+turn(-30,32,32,
    shape('M9 27Q15 12 32 13Q50 12 55 27Q64 32 55 37Q49 52 32 51Q14 52 9 37Q0 32 9 27Z','#ffda48')+
    line('M16 28Q22 18 35 19',light,4)+dot(42,38,2,'#eba62d')+dot(47,33,1.6,'#eba62d'))+
    shape('M33 19Q32 6 17 7Q19 20 33 19Z','#70ac56',2.6);
  art.tomato=shadow(19)+oval(32,35,25,22,'#fa5946',3.2)+line('M15 32Q16 26 21 25',light,4)+
    shape('M31 15Q27 8 17 10L24 16L14 21Q24 23 30 20L36 26L37 20L50 19L40 14L46 7Q35 8 31 15Z','#70ac56',2.5);
  for(const [dish,[base,top]] of Object.entries({
    omelette:['#ffc22b','#ffea85'],warmTomato:['#ef543d','#ff9069'],braisedRadish:['#d69255','#ffdc9b'],
    carrotSlices:['#ed7127','#ffac42'],braisedEggplant:['#864378','#d79763'],panFish:['#db8c43','#ffe7b3']
  })){
    const pieces=[[20,27,-25],[33,24,8],[45,27,27],[26,31,15],[39,31,-16]];
    art[dish]=steam+bowl('#91d0ba','#58a797',line('M16 42l4 4M27 44l2 4M39 44l-2 4',light,2.7),
      oval(32,30,22,6,base)+pieces.map(([x,y,a])=>turn(a,x,y,
        oval(x,y,8,5.6,base,1.8)+oval(x,y-1,6,3.3,top))).join('')+
      oval(29,20,7,3,'#8ac65a',1.7,30)+oval(39,18,7,3,'#80b750',1.7,-40));
  }

  // Status and tools
  art.time =
    shape('M26 11Q32 -5 38 11Q40 13 44 11Q58 6 53 20Q51 24 53 26Q69 32 53 38Q51 40 53 44Q58 58 44 53Q40 51 38 53Q32 69 26 53Q24 51 20 53Q6 58 11 44Q13 40 11 38Q-5 32 11 26Q13 24 11 20Q6 6 20 11Q24 13 26 11Z', '#ffb83e', 3.1) +
    paint('M13 15L25 17L30 8Q32 4 34 9L40 18L48 14L42 30L15 38L7 32L17 26Z', '#ffdc68') +
    paint('M14 50L21 49L24 51L16 52ZM28 52Q32 55 36 52Q32 66 28 52ZM43 49L51 46Q54 54 43 49ZM53 36L52 33L59 31Q58 34 53 36Z', '#ef852e') +
    dot(32, 32, 18.8, '#ffe4a2', 3) +
    dot(32, 33.5, 16.1, '#fff9de') +
    line('M32 17v2M17 32h2M45 32h2M32 45v2', '#af7045', 2.9) +
    line('M32 32L25 26', ink, 3.8) +
    line('M32 32L39 22', '#eb6344', 3.5) +
    dot(32, 32, 3.3, ink);

  art.energy =
    shape('M29 7Q30 5 34 5H46Q51 5 49 10L40 26H51Q56 26 53 31L25 58Q20 62 21 56L26 37H13Q8 37 11 32Z', '#ffcf42', 3.5) +
    paint('M19 31L32 10H45L34 25Q33 29 38 29L49 29L28 47L33 33Q33 31 30 31Z', '#ffe775') +
    paint('M12 35L15 31H27Q30 31 28 35ZM23 57L25 50L48 28H52ZM38 26L45 8H48Z', '#f18b2e') +
    line('M24 24L33 11H38', '#fff9cf', 3.8) +
    dot(21, 28.6, 1.7, '#fff9cf') +
    line('M10 14l5 3M47 48l5 3M42 53l2 4', '#dd7a37', 3);

  function bubble(x, y, r) {
    return dot(x, y, r, '#91d3e5', 2.7) +
      dot(x - r * .15, y - r * .15, r * .68, '#d7f8f4') +
      dot(x - r * .3, y - r * .34, r * .23, '#fff');
  }

  art.clean = shadow(20) +
    bubble(19, 17, 6.3) + bubble(34, 8, 4.5) +
    turn(-16, 32, 40,
      shape('M6 36Q6 25 19 25H45Q58 25 58 36V44Q58 55 45 55H19Q6 55 6 44Z', '#ee8190') +
      paint('M8 42Q10 49 21 49H42Q54 49 56 40V45Q56 53.5 44 53.5H19Q8 53 8 44Z', '#d75d72') +
      shape('M7 35C7 27 14 24 22 24H42C50 24 57 27 57 35Q57 44 43 44H21Q7 44 7 35Z', '#ffb6ba', 2.6) +
      line('M13 34Q14 29 22 29H28', '#fff1d9', 3.2) +
      oval(33, 35, 8, 3.7, '#ef8a97') +
      line('M29 38Q33 40 38 38', '#ffded3', 2.1)
    ) +
    bubble(45, 19, 9) + bubble(34, 26, 5.5) +
    paint('M9 20Q10 25 14 26Q10 27 9 32Q8 27 4 26Q8 25 9 20Z', '#54aebe');

  const starPath = 'M29 7Q32 1 36 8L43 21L57 23Q63 24 59 29L48 40L50 54Q51 61 45 58L32 51L19 58Q13 61 14 54L16 40L5 29Q1 24 7 23L22 21Z';
  art.coin = shadow(19, 57) +
    turn(-23, 32, 32,
      shape('M7 30A25 24 0 0 1 57 30V36A25 23 0 0 1 7 36Z', '#da7b26') +
      line('M16 49v3M24 53v3M33 54v3M42 52v3M50 47v3', '#954822', 2.1) +
      oval(32, 29, 25, 23.5, '#ffcf47', 3.1) +
      oval(32, 29, 19, 17.8, '#e78a24') +
      oval(32, 30.6, 18.4, 16.4, '#ffb532') +
      line('M13 21Q18 10 32 9.5', light, 3.2) +
      line('M45 45l3 -3', '#ffef9a', 3)
    ) +
    '<g transform="translate(13.4 11) scale(.54)">' +
      shape(starPath, '#fff18a', 4.7) +
      line('M24 27l3 -1 5 -11', '#fffde5', 4) +
    '</g>';

  const handle = 'M12 33C12 -2 52 -2 52 33';
  art.bag = shadow(21) +
    oval(32, 31, 27, 8.5, '#af6438', 3) +
    line(handle, ink, 8.5) + line(handle, '#f2b75e', 3.6) +
    line('M16 16Q20 10 27 8', '#ffe39a', 2.5) +
    shape('M7 32L12 51Q14 57 21 57H43Q51 57 52 51L57 32Z', '#e59a49') +
    paint('M13 48Q35 56 52 42L50 51Q49 55.5 42 55.5H21Q15 55 13 48Z', '#bf7237') +
    line('M12 42Q32 46 52 42M15 49Q32 52 49 49', '#a45c35', 2.2) +
    line('M17 39l1 5M27 45l.5 5M37 40l-.5 5M47 44l-1 5', '#ffd37e', 5) +
    line('M19 48l.5 4M26 38l.5 4M36 49l-.5 4M48 37l-.5 4', '#ffbf62', 4) +
    shape('M5 31Q5 27 10 28Q32 32 54 28Q59 27 59 31Q60 35 55 36Q32 40 9 36Q5 36 5 31Z', '#ffc569', 3) +
    line('M32 34Q44 34 53 32', '#ffe79c', 2.4) +
    shape('M10 28Q19 23 31 29L23 41Q21 44 18 41Z', '#ed6d54', 2.4) +
    line('M15 30l11 1M18 35l5 .5M19 28l-1 7M24 28.5L22 38', '#ffcf9e', 1.8);

  art.diary = shadow(18, 59) +
    turn(-9, 32, 32,
      shape('M12 14Q12 7 20 7H48Q52 7 52 11V53Q52 56 48 56H20Q12 56 12 49Z', '#4d9587') +
      shape('M14 49Q14 44 21 44H50V54H21Q14 54 14 49Z', '#fff2cb', 2.6) +
      line('M22 50H45', '#d9ad77', 2) +
      shape('M34 46H43V59L38.5 56L34 59Z', '#f57654', 2.3) +
      shape('M12 49V12Q12 6 20 6H48Q52 6 52 10V42Q52 46 48 46H20Q14 46 12 49Z', '#70bfab') +
      paint('M21 44H47Q50.5 44 50.5 41V12Q47 37 21 44Z', '#4da28c') +
      paint('M13.6 45V12Q14 7 21 7.6V44Z', '#388679') +
      line('M21 8V44', ink, 2.4) +
      line('M26 11H40M16.5 14V23', '#bdf0ce', 2.6) +
      shape('M31 21C29 15 40 14 40 21C47 19 49 29 43 30C46 37 38 40 35 35C30 40 23 34 27 29C20 25 25 18 31 21Z', '#fff4c2', 2.3) +
      dot(35, 27, 4.5, '#ffb742', 2)
    );

  art.map =
    shape('M5 17Q5 15 8 14L23 8L41 15L56 9Q59 8 59 11V47Q59 49 57 50L41 56L23 50L8 56Q5 57 5 54Z', '#fff1bd') +
    paint('M23 10L41 16V54L23 49Z', '#edc987') +
    paint('M6.6 17L22 10V23Q10 22 7 32ZM42 45Q49 38 57.4 36V48L42 54Z', '#9cc868') +
    paint('M12 53Q14 36 25 35Q35 34 37 24L43 28Q41 38 28 40Q20 41 18 51Z', '#68bed1') +
    line('M23 11V48M41 17V53.5', '#a67845', 2.3) +
    line('M10 37l3 -2M18 32l3 -2M27 29l3 1M34 34l3 1', ink, 2.8) +
    dot(11, 37, 3.3, '#e36746', 2) +
    oval(43, 39, 6, 2, '#cd9762') +
    shape('M43 37C40 33 31 24 31 17C31 1 55 1 55 17C55 24 47 33 43 37Z', '#ef674e') +
    paint('M43 34Q51 18 49 10Q59 17 43 34Z', '#c7473c') +
    dot(43, 17, 4.8, '#fff4cd', 2.3) +
    line('M35 15l2 -3', '#ffca96', 2.3);

  // Places around town
  art.home = shadow(26, 57) +
    shape('M42 23V10H51V29Z', '#df9050', 3) +
    shape('M10 29L31 11L53 29V52Q53 56 49 56H14Q10 56 10 52Z', '#ffe1a0') +
    paint('M12 29L31 13L51.5 29V36L31 22L12 36ZM45 34L51.4 37V54H13Q11.6 54 11.6 50H45Z', '#edb571') +
    shape('M5 27L27 8Q31 4 36 8L59 27Q62 30 59 33Q56 36 52 33L31.5 16L11 33Q6 37 4 32Q3 29 5 27Z', '#ee7050') +
    line('M10 27L28 12', '#ffab70', 3.2) +
    dot(31.5, 27, 4.2, '#91d5d6', 2.6) +
    shape('M16 55V42C16 32 31 32 31 42V55Z', '#c77741', 2.9) +
    line('M20 42V50', '#f4a960', 2.4) +
    dot(26.5, 46, 1.8, '#ffed85') +
    shape('M37 36H47V46H37Z', '#98d7de', 2.6) +
    line('M36 47H48', ink, 2.9) +
    shape('M40 56Q37 49 45 49Q50 40 56 47Q62 47 60 55Q55 59 40 56Z', '#7dbc66', 2.8) +
    line('M48 49l3 -1', '#d8ed80', 2.8);

  art.yard = shadow(25) +
    shape('M10 55Q19 51 19 42V23L28 21Q25 34 38 26L42 30L28 38Q26 50 34 55Z', '#bf7941') +
    line('M23 35Q24 45 21 50', '#f7b66b', 2.8) +
    line('M39 29L38 47M52 27L53 47', ink, 2.9) +
    shape('M34 47Q46 46 57 47L56 52Q45 54 35 52Z', '#f09a54', 2.8) +
    shape('M13 34C2 34 1 19 10 17C9 10 16 6 23 8C29 0 43 4 45 12C55 10 63 21 56 28Q51 35 42 31Q34 37 26 32Q19 38 13 34Z', '#8ec45e') +
    paint('M6 25Q12 31 18 27Q23 31 29 26Q36 30 43 25Q53 28 57 20Q59 33 42 29Q35 35 26 30Q19 36 13 32Q7 31 6 25Z', '#52995c') +
    line('M14 17Q14 11 22 12M28 10l4 -2', '#d5e77f', 3.5) +
    dot(19, 23, 3.2, '#ff9b59', 1.7) + dot(40, 17, 3.2, '#ff9b59', 1.7) +
    shape('M6 56Q5 49 11 50Q12 46 16 48L20 53Q26 50 31 56Q18 60 6 56Z', '#9aca65', 2.6);

  art.fields = shadow(25) +
    shape('M5 44L13 25Q14 22 19 22H46Q50 22 52 26L60 45V50Q60 57 53 57H11Q4 57 4 50Z', '#b96f43') +
    shape('M5 43L13 25Q14 22 19 22H46Q50 22 52 26L59 43Q62 49 55 49H9Q2 49 5 43Z', '#e9a15d', 2.8) +
    line('M13 31Q28 27 51 30M10 41Q20 39 28 41M33 39Q44 36 54 38', '#a95e36', 3.2) +
    line('M12 45h4M49 43l3 1M32 32h1', '#ffcd85', 2.7) +
    turn(13, 44, 24,
      shape('M42 25C39 20 30 19 33 12Q35 9 40 13Q39 5 44 5Q50 5 48 14Q55 9 56 14Q58 20 46 25Z', '#82c85d', 2.9) +
      line('M44 14V21', '#43854c', 2.5) +
      shape('M39 37Q30 20 43 20Q58 19 48 37Z', '#ff8c3d', 3) +
      line('M38 26l4 -1', '#ffdf8a', 2.6) +
      line('M47 31l3 -1', '#b85a2a', 2.2)
    ) +
    shape('M34 40Q34 36 39 36Q44 32 48 37Q51 37 52 39', '#e9a15d', 2.6) +
    line('M21 41Q21 28 25 23', ink, 3.6) +
    shape('M22 30Q19 14 35 13Q38 28 22 30Z', '#6ebb60', 3) +
    shape('M21 34Q5 35 5 19Q22 18 21 34Z', '#abd660', 3) +
    line('M11 24l4 3M29 19l-2 3', '#e6ef88', 2.8);

  art.coop = shadow(20, 59) +
    line('M24 48v9l-6 1M39 48v9l6 1', ink, 5.5) +
    line('M24 52v5l-6 1M39 52v5l6 1', '#ff993c', 2.6) +
    shape('M12 32Q5 31 4 38Q4 45 16 43Z', '#ffb341', 2.8) +
    shape('M24 13C18 5 29 3 32 10C36 1 46 5 40 13C51 16 55 26 54 37C54 49 44 54 31 54C17 54 9 47 9 35Q8 19 24 13Z', '#ffdb55') +
    paint('M11 38Q16 48 29 48Q50 47 50 24C58 42 48 53 31 52.5Q14 53 11 38Z', '#f5a336') +
    oval(29, 45.5, 12, 6.4, '#ffed98') +
    line('M16 25Q18 20 24 19', '#fff6b3', 3.7) +
    shape('M45 38Q47 30 54 32Q61 34 59 41Q57 46 48 44', '#ffca43', 2.8) +
    line('M51 36l3 1', '#ffed88', 2.5) +
    oval(15.5, 36.5, 4.2, 2.8, '#ff9762') + oval(41.5, 36.5, 4.2, 2.8, '#ff9762') +
    dot(19, 30, 3.5, ink) + dot(38, 30, 3.5, ink) +
    dot(18, 29, 1.25, '#fff') + dot(37, 29, 1.25, '#fff') +
    shape('M23 35Q28 30 34 35Q29 43 23 35Z', '#ff8a32', 2.3);

  art.market = shadow(25, 58) +
    shape('M10 22H16V47H10ZM48 22H54V47H48Z', '#bd7742', 2.9) +
    shape('M9 42H55V53Q55 58 50 58H14Q9 58 9 53Z', '#e1964e') +
    paint('M11 46H53V51H11Z', '#c17640') +
    line('M19 49V56M32 49V56M45 49V56', '#a75e36', 2.6) +
    dot(22, 39, 6.1, '#ed6246', 2.2) +
    line('M22 34l-2 -2', '#477947', 2.6) +
    dot(33, 39, 5.4, '#ffca49', 2.2) +
    shape('M38 42C34 35 39 29 45 35C52 29 56 38 49 42Z', '#8ac557', 2.2) +
    shape('M8 41H56Q59 41 59 44V45Q59 48 56 48H8Q5 48 5 45V44Q5 41 8 41Z', '#ffc572', 2.9) +
    line('M11 44.5H30', '#ffe8a1', 2.3) +
    shape('M4 22L12 9Q13 7 17 7H47Q51 7 52 9L60 22V24C60 32 49 32 49 24C49 32 38 32 38 24C38 32 26 32 26 24C26 32 15 32 15 24C15 32 4 32 4 24Z', '#f47354') +
    paint('M20 8.6H28L26 22V24Q26 28.5 20.5 28.5Q15 28.5 15 24V22ZM36 8.6H44L49 22V24Q49 28.5 43.5 28.5Q38 28.5 38 24V22Z', '#fff3cd') +
    paint('M6 21H58V24H6Z', '#b846322e') +
    line('M15 21v4M26 21v4M38 21v4M49 21v4', ink, 2.6) +
    line('M10 19l5 -8M32 12v4', '#ffbb80', 2.9);

  art.school = shadow(26,58) +
    line('M31 18V4',ink,3) +
    shape('M32 4L48 7L43 10L48 14L32 12Z','#eb7151',2.6) +
    shape('M7 34H57V56H7Z','#ffd386') +
    shape('M4 35L9 25H55L60 35Z','#60b0a3') +
    shape('M19 30L32 18L45 30V56H19Z','#ffeeb6') +
    shape('M15 29L32 14L49 29Q50 35 44 34L32 23L20 34Q14 35 15 29Z','#4d9a90') +
    dot(32,33,6.5,light,2.2) + line('M32 29V33L35 34',ink,2) +
    shape('M26 56V47Q26 40 32 40Q38 40 38 47V56Z','#d37b50',2.7) +
    shape('M11 41H15V48H11ZM49 41H53V48H49Z','#a4dfeb',2.1);

  art.street = shadow(26, 57) +
    dot(24, 15, 9, '#ffd05a', 2.8) +
    line('M19 14l2 -3', '#fff3b5', 2.8) +
    shape('M5 43Q22 30 38 34Q54 37 60 46V53Q60 56 55 56H10Q4 56 4 52Z', '#91c367', 3) +
    shape('M29 36H35Q28 42 38 46Q48 50 45 58H17Q30 54 25 51Q18 43 29 36Z', '#ffda8d', 2.4) +
    line('M33 52l5 2', '#fff2b9', 3) +
    shape('M36 26L47 13L57 25V45H36Z', '#ffdc9c', 2.9) +
    paint('M37.5 29L47 17L55.5 29V34L47 25L37.5 34Z', '#eeba66') +
    shape('M33 24L44 11Q47 8 50 11L60 25Q62 30 56 30L47 20L37 29Q31 30 33 24Z', '#e97551', 3) +
    shape('M42 45V37Q42 32 46 32Q50 32 50 37V45Z', '#b46d43', 2.5) +
    shape('M7 32L15 21L24 31V48H7Z', '#fff0c6', 2.8) +
    shape('M4 30L13 19Q15 17 18 19L27 30Q28 35 23 34L15 27L8 35Q2 35 4 30Z', '#62b6ad', 2.9) +
    shape('M12 48V38H19V48Z', '#74b6c6', 2.4) +
    shape('M4 54Q2 46 9 46Q14 42 16 49Q21 50 18 55ZM47 54Q45 47 51 46Q52 39 57 42Q62 42 60 53Z', '#77b865', 2.6) +
    line('M8 50h3M53 47l2 -1', '#d6e881', 2.4);

  // Weather and small rewards
  art.moon =
    shape('M30 6C33 6 34 8 32 11C19 31 38 46 54 36Q59 33 58 39C54 51 44 58 32 58C17 58 6 47 6 32C6 18 17 7 30 6Z', '#ffdc63', 3.3) +
    paint('M10 41C24 55 42 52 55 38C46 61 19 62 10 41Z', '#f5a53a') +
    line('M13 25Q16 16 25 13', '#fff4b0', 4) +
    dot(12, 31, 1.7, '#fff4b0') +
    oval(17, 39, 4.5, 2.9, '#ff9e62', 0, 20) +
    line('M17 32Q21 37 25 32M26 41Q30 45 34 42', ink, 2.8) +
    shape('M46 9Q47 17 55 19Q47 21 46 29Q44 21 37 19Q44 17 46 9Z', '#ffbd42', 2.4) +
    dot(57, 9, 2.2, '#ec9650');

  function raindrop(x, y) {
    return `<g transform="translate(${x} ${y}) rotate(14)">` +
      shape('M0 -7C-2 -4 -5 0 -5 2A5 5 0 0 0 5 2C5 -1 2 -4 0 -7Z', '#68bfe0', 2.6) +
      line('M-1 -1l-1 3', '#ddffff', 2.2) + '</g>';
  }

  art.rain =
    shape('M15 38C1 38 0 18 14 17Q17 8 26 10C34 0 50 6 50 18C64 18 64 38 50 38Z', '#c0dfed') +
    paint('M6 29Q10 35 19 31Q25 36 34 32Q42 35 48 30Q56 31 58 25Q61 36 49 36.5H15Q8 36 6 29Z', '#86add3') +
    line('M11 26Q12 21 18 21Q19 14 26 15M31 12Q36 8 41 12', '#f7fcf5', 3.7) +
    raindrop(15, 49) + raindrop(31, 53) + raindrop(47, 49);

  art.mail = shadow(22, 55) +
    turn(-8, 32, 32,
      shape('M5 17Q5 12 11 12H53Q59 12 59 18V46Q59 52 53 52H11Q5 52 5 46Z', '#ffd596') +
      shape('M7 49L27 30Q32 26 37 30L57 49Q56 52 52 52H12Q8 52 7 49Z', '#ffe9b5', 2.6) +
      paint('M9 47H56Q56 50.5 52 50.5H12Q8 50.5 9 47Z', '#f3c17e') +
      shape('M6 16Q7 12 12 12H53Q58 12 58 17L36 34Q32 37 28 34Z', '#fff5d6', 2.9) +
      line('M14 17H29', '#fff', 3) +
      shape('M32 29C26 21 17 30 24 37L32 43L40 37C47 30 38 21 32 29Z', '#f47161', 2.6) +
      line('M26 32l1 -1', '#ffd4ae', 2.8)
    );

  art.star =
    shape(starPath, '#ffda52', 3.4) +
    paint('M16 54L18 40Q32 57 57 28L46 39L48 54Q49 58 45 56L32 49L18 56Q15 57 16 54Z', '#f6a13a') +
    line('M13 27L25 25L31 13', '#fff5ae', 3.8) +
    oval(19, 37, 3.7, 2.5, '#ff9860') + oval(45, 37, 3.7, 2.5, '#ff9860') +
    oval(23, 32, 2.6, 3.3, ink) + oval(41, 32, 2.6, 3.3, ink) +
    line('M28 37Q32 42 36 37', ink, 2.7);

  art.mall=shadow(25,59)+shape('M10 21H54V55Q54 59 50 59H14Q10 59 10 55Z','#ffcd7b')+
    shape('M16 30H29V58H16Z','#9ad6d5',2.4)+shape('M34 32H48V46H34Z','#93d7e2',2.5)+
    shape('M5 19L13 6H51L59 19V24Q54 32 48 24Q42 32 37 24Q32 32 27 24Q21 32 16 24Q10 32 5 24Z','#f07064')+
    paint('M22 8H28L27 22Q22 30 17 22L17 19ZM36 8H42L47 19V22Q42 30 37 22Z','#fffbdb')+dot(25,44,1.8,ink);
  art.park=shadow(25,59)+dot(32,27,21,'#ffedd2',3)+
    [0,45,90,135].map(a=>turn(a,32,27,line('M32 6V48','#bb6838',2))).join('')+
    [0,60,120,180,240,300].map((a,i)=>turn(a,32,27,dot(32,6.8,5.3,['#f9847a','#ffc149','#71c7c8'][i%3],2.2))).join('')+
    shape('M15 57L30 26H34L49 57H42L32 34L22 57Z','#eb775d',2.8)+dot(32,27,6,'#ffca4b',2.6)+
    shape('M11 55Q32 53 53 55V60H11Z','#7dd0b5',2.4);

  window.townArt = function townArt(name) {
    const drawing = typeof name === 'string' && art[name];
    if (!drawing) return '';
    return '<svg viewBox="0 0 64 64" class="town-art" aria-hidden="true" width="1em" height="1em" ' +
      'xmlns="http://www.w3.org/2000/svg" focusable="false" stroke-linecap="round" stroke-linejoin="round">' +
      drawing + '</svg>';
  };
})();
