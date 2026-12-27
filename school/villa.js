/* The family's home. Static pieces join the yard's vertex-colour batches.
 * Keep only a few pivots for the moving parts of the two residents. */
(() => {
  'use strict';
  window.makeFamilyVilla=function({
    C,home,backWall,bed,furniture,detail,musicRoom,musicBack,loft,loftBack,facade,arcade,roofCover,low,floorY,
    piece,group,box,cyl,oval,twig,lathe,leaf,flower,rug,star,potPlant,pitchedRoof
  }){
    const tau=Math.PI*2, half=Math.PI/2;
    const jade='#31766e',mint='#a5d8c9',honey='#e3ad64',cream='#fff1d6',rose='#d96f70',
      berry='#b5474a',plum='#62384b',teal='#285864',indigo='#364376',sky='#80b4ce',gold='#ffce66';
    const sin=Math.sin,cos=Math.cos;
    function ring(p,x,y,z,r,wire,color,segments=18,arc=tau,start=0){
      const at=u=>[x+r*cos(u),y+r*sin(u),z];
      for(let i=0;i<segments;i++)twig(p,at(start+arc*i/segments),at(start+arc*(i+1)/segments),wire,wire,color,6);
    }
    function daisy(p,x,y,z,r,c){
      const face=group(p,x,y,z);
      face.rotation.x=half;
      flower(face,0,0,0,r,c);
    }
    function flowerBox(p,x,y,z,w){
      box(p,x,y,z,w,.21,.34,cream,.043);
      box(p,x,y+.108,z,w+.05,.051,.39,honey,.014);
      const count=Math.ceil(w/.265);
      for(let i=0;i<count;i++){
        const xx=x+(i-(count-1)/2)*(w-.15)/count, yy=y+.19+.073*sin(i*4.63);
        leaf(p,xx,y+.10,z,.31,.185,i*2.14,.70,C.leaf);
        leaf(p,xx,y+.10,z,.33,.14,i*2.14+2.8,.64,jade);
        daisy(p,xx,yy+.047,z+.114,.144,[rose,gold,cream,berry][i%4]);
      }
    }
    function relative(p,mother,x,y,z,angle){
      const name=mother?'mom':'dad',skin=mother?'#ffc397':'#f1b886';
      const clothes=mother?rose:teal, hair=mother?'#542e2a':'#39282a', ink='#382128';
      const body=piece(p,x,y,z,name);
      body.rotation.y=angle;
      body.scale.setScalar(mother?1:1.067);
      const head=piece(body,0,1.65,.018);
      // The eyes use one shared scale pivot to blink, leaving the glasses still.
      const eyes=piece(head,0,.112,.358);
      oval(head,0,.140,0,.402,.421,.391,skin);
      oval(head,0,.24,-.075,.435,.451,.423,hair);
      oval(head,0,.067,.386,.032,.025,.02,'#ee9b76',true);
      ring(head,0,.079,.378,.087,.011,ink,8,1.59,Math.PI*1.246);
      const wave=piece(body,-.257,1.327,0);
      for(const s of [-1,1]){
        oval(head,s*.389,.084,.01,.072,.086,.064,skin);
        oval(head,s*.204,.049,.324,.070,.033,.022,'#f08c7b').rotation.y=s*.52;
        oval(eyes,s*.146,0,0,.041,.061,.023,ink);
        oval(eyes,s*.137,.021,.021,.014,.014,.006,cream,true);
        oval(head,s*.148,.225,.349,.058,.013,.018,hair,true).rotation.z=-s*.13;
        oval(head,s*.357,.296,.083,.073,.202,.179,hair).rotation.z=.18*s;
        if(mother){
          oval(head,s*.407,.01,.063,.033,.041,.033,gold,true);
          twig(eyes,[s*.173,.025,.008],[s*.212,.047,.004],.014,.005,ink);
        }else{
          ring(head,s*.157,.115,.397,.116,.012,ink,16);
          twig(head,[s*.27,.126,.397],[s*.393,.16,.048],.012,.012,ink);
        }
        // Chinos, folded hems and two-tone leather shoes.
        const xx=s*.122, foot=group(body,xx,0,s*.04);
        foot.rotation.y=s*.101;
        cyl(foot,0,.444,0,mother?.106:.135,.088,.657,mother?'#ffe8c9':indigo);
        cyl(foot,0,.201,0,.1,.094,.066,mother?cream:'#4f6890');
        oval(foot,0,.101,.037,.111,.094,.169,mother?berry:'#694130');
        oval(foot,0,.043,.041,.116,.043,.174,C.linen);
        oval(foot,0,.149,.117,.075,.032,.021,mother?gold:C.oak,true);
        // Two sleeves, bent elbows and relaxed hands. One arm can greet Xiaoman.
        const arm=s===-1?wave:group(body,.257,1.327,0);
        const elbow=[s*.088,-.24,.03],wrist=[s*.079,-.467,.145];
        oval(arm,0,-.046,0,.126,.147,.143,clothes);
        twig(arm,[0,-.022,0],elbow,.114,.091,clothes,12);
        oval(arm,...elbow,.091,.09,.092,clothes);
        twig(arm,elbow,wrist,.09,.068,skin,10);
        twig(arm,elbow,[s*.085,-.307,.064],.099,.093,mother?cream:mint);
        oval(arm,...wrist,.08,.109,.094,skin);
        oval(arm,s*.014,-.452,.186,.044,.062,.047,skin,true);
      }
      lathe(body,0,0,0,[[0,.68],[.288,.68],[.294,.82],[.262,1.01],[.32,1.28],[.25,1.397],[.123,1.435],[0,1.435]],clothes).scale.z*=.76;
      cyl(body,0,1.468,0,.109,.126,.161,skin);
      for(const s of [-1,1])oval(body,s*.088,1.383,.153,.103,.042,.083,cream).rotation.z=.385*s;
      if(mother){
        oval(head,-.19,.625,-.145,.236,.231,.238,hair);
        oval(head,-.19,.547,-.093,.258,.073,.244,rose);
        for(const s of [-1,1])oval(head,s*.163,.436,.238,s===-1?.247:.196,.141,.125,hair).rotation.z=s===-1?.58:-.69;
        daisy(head,-.309,.540,.176,.121,cream);
        cyl(body,0,.798,0,.269,.425,.524,'#ab4c4e',24).scale.z*=.786;
        cyl(body,0,.555,0,.42,.435,.062,cream,24).scale.z*=.79;
        // Linen apron, pocket and embroidered flower.
        cyl(body,0,1.048,0,.283,.291,.076,honey).scale.z*=.815;
        box(body,0,.791,.283,.40,.461,.041,'#f9d797',.023).rotation.x=-.236;
        box(body,0,.795,.319,.226,.178,.033,cream,.021).rotation.x=-.236;
        daisy(body,0,.815,.348,.079,rose);
      }else{
        box(head,0,.138,.397,.087,.025,.023,ink);
        for(let i=0;i<4;i++)oval(head,-.235+i*.131,.468+.055*sin(i),.185,.201,.123,.184,hair).rotation.z=.59;
        for(let i=0;i<4;i++)oval(body,0,1.26-.117*i,.248-.011*i,.021,.023,.02,gold,true);
        box(body,.153,1.187,.195,.123,.129,.038,jade,.014).rotation.y=.427;
        box(body,.153,1.263,.199,.134,.024,.04,mint,.009).rotation.y=.427;
        cyl(body,0,.768,0,.286,.292,.079,'#785340').scale.z*=.822;
        box(body,0,.766,.245,.126,.077,.023,gold,.015);
      }
      return function(time,player){
        const t=time+(mother?0:2.67);
        const distance=Math.hypot(player.x-x,player.z-z);
        const near=Math.max(0,Math.min(1,(3.1-distance)/1.55));
        const yaw=Math.atan2(player.x-x,player.z-z)-angle;
        head.rotation.y=.11*sin(t*.94)+near*Math.max(-.47,Math.min(.47,Math.atan2(sin(yaw),cos(yaw))));
        head.rotation.z=.052*sin(t*1.7);
        head.rotation.x=-.198+near*.203;
        head.position.y=1.65+.013*sin(t*2.4);
        eyes.scale.y=.07+.93*Math.min(1,Math.abs((t%4.34)-2.44)*9);
        const greeting=Math.max(.5+.5*cos(t*.81),near)**5;
        wave.rotation.z=-.027-.03*sin(t*2)-greeting*(1.96+.259*sin(t*8.37));
        wave.rotation.x=-.092-.41*greeting;
      };
    }
    const mom=relative(home,true,-8.14,low,1.53,.54);
    const dad=relative(musicRoom,false,-1.6,0,-8.05,.09);

    // Ground floor: rose arch, scalloped linen curtains and a quilt.
    const arch=group(backWall,-10.60,2.03,-3.545);
    box(arch,0,.035,0,2.58,.44,.136,'#e5b9a2');
    for(const [r,w,c] of [[1.18,.078,cream],[1.055,.065,rose],[.924,.054,honey],[.82,.042,mint]])
      ring(arch,0,.051,.031,r,w,c,24,Math.PI);
    for(const s of [-1,1]){
      oval(arch,s*.95,.102,.065,.245,.192,.072,cream);
      oval(arch,s*.75,.056,.079,.194,.141,.082,cream);
      daisy(arch,s*1.112,-.342,.157,.131,gold);
    }
    for(const x of [-7.09,-3.98]){
      for(let i=-1;i<=1;i++){
        const xx=x+.106*i;
        cyl(backWall,xx,2.625,-3.304,.108,.081,2.03,i===0?jade:mint);
        oval(backWall,xx,2.07,-3.303,.109,.12,.113,gold,true);
      }
      oval(backWall,x,3.702,-3.31,.152,.134,.131,gold);
    }
    twig(backWall,[-7.29,3.72,-3.33],[-3.76,3.72,-3.33],.044,.044,C.oak);
    for(let i=0;i<11;i++){
      const x=-6.89+i*.283;
      oval(backWall,x,3.526,-3.261,.169,.182,.116,i%2?mint:cream,true);
    }
    for(let i=0;i<7;i++){
      const x=-6.682+i*.383,y=3.206-.256*sin(i*Math.PI/6);
      twig(backWall,[x,3.57,-3.232],[x,y,-3.232],.009,.009,honey);
      if(i%2)star(backWall,x,y,-3.232,.121,gold);
      else daisy(backWall,x,y,-3.232,.134,i===2?gold:rose);
    }
    const quilt=detail(bed);
    for(let i=0;i<9;i++){
      const x=-11.20+.205*i;
      box(quilt,x,low+.934,-.221,.121,.015,.054,cream,.006);
    }
    for(const x of [-10.73,-10.05])flower(quilt,x,low+.934,-.79,.158,cream);
    box(quilt,-10.37,low+.933,-.352,1.985,.024,.081,mint,.008);
    box(quilt,-10.36,low+.887,-2.685,1.891,.96,.167,'#be7779',.088);
    for(let i=0;i<5;i++)oval(quilt,-11.037+i*.337,low+1.201,-2.598,.049,.049,.017,gold,true);
    // A shallow wood ledge along the partition and a bedside display.
    const plantShelf=detail(furniture('plantShelf',piece(home,-7.68,1.625,-1.665),.497,3.592,{top:.04,wall:true}));
    box(plantShelf,-7.68,1.625,-1.665,.497,.078,3.592,C.lightWood,.023);
    potPlant(plantShelf,-7.69,1.668,-3.102,.694,rose);
    for(let i=0;i<5;i++)box(plantShelf,-7.682,1.864,-2.566+i*.087,.301,.40+(i%2)*.059,.078,[jade,rose,honey,cream,sky][i],.013);
    const bedShelf=detail(furniture('bedShelf',piece(home,-11.489,1.77,-1.389),.55,2.257,{top:.048,wall:true}));
    box(bedShelf,-11.489,1.77,-1.389,.55,.094,2.257,C.oak,.024);
    for(let i=0;i<2;i++)box(bedShelf,-11.495,1.851+i*.084,-1.903,.368,.077,.488,i?mint:gold,.018);
    flowerBox(home,-6.47,.312,2.599,1.536);
    flowerBox(home,-10.26,.312,2.599,2.702);
    // Ceramics repeat the blue of the roof and the coral red of the bedding.
    for(let i=0;i<6;i++){
      box(backWall,-3.045+i*.365,1.563,-3.521,.347,.32,.034,i%2?mint:cream,.014);
      box(backWall,-3.045+i*.365,1.563,-3.499,.138,.138,.026,i%2?cream:jade,.01).rotation.z=Math.PI/4;
    }

    // Extend the two wings towards the street without changing the old stairs.
    // The center bay is open on 2F; on 3F it connects the two terraces.
    const west=-11.78,east=-.80,front=-4.53,inner=-6.70;
    function extension(p,left,right,sunDeck){
      const length=right-left,mid=(left+right)/2;
      box(p,mid,-.128,-5.615,length,.218,2.17,C.edge,.024);
      for(let i=0;i<6;i++){
        const colors=sunDeck?['#c68a64','#d59570','#e0a77a']:['#dfb58a','#e8c297','#e7be8e'];
        box(p,mid,-.028,inner+(i+.5)*2.17/6,length,.056,2.16/6,colors[i%3],.011);
      }
      box(p,mid,-.096,front,length+.028,.12,.068,cream,.014);
      for(const side of [-1,1]){
        const x=mid+side*(length/2-.086);
        box(p,x,.216,-5.615,.128,.431,2.17,sunDeck?mint:C.plaster,.023);
        box(p,x,.463,-5.615,.167,.079,2.223,sunDeck?jade:honey,.023);
      }
    }
    extension(musicRoom,west,-8.53,false);
    extension(musicRoom,-4.49,east,false);
    extension(loft,west,east,true);

    // Family bedroom and a reading nook with a miniature record player.
    const double=furniture('double',group(musicRoom,-10.497,0,-5.716),2.25,2.08);
    box(double,0,.20,0,2.12,.362,1.941,C.oak,.087);
    box(double,0,.419,0,2.15,.241,2.008,cream,.116);
    box(double,-1.059,.526,0,.134,1.016,2.06,jade,.065);
    for(const s of [-1,1]){
      box(double,-.648,.602,s*.467,.508,.215,.787,'#fff3de',.105).rotation.z=-.163;
      for(const sign of [-1,1])oval(double,-.674,.701,s*.467+sign*.211,.037,.022,.035,honey,true);
    }
    box(double,.338,.573,0,1.463,.179,2.081,jade,.082);
    box(double,-.256,.652,0,.292,.11,2.09,mint,.051);
    for(let i=0;i<4;i++)for(let j=0;j<7;j++){
      if((i+j)%2===0)box(double,.086+i*.259,.666,-.807+j*.269,.112,.009,.112,honey).rotation.y=Math.PI/4;
      else flower(double,.086+i*.259,.667,-.807+j*.269,.086,mint);
    }
    box(double,1.089,.468,0,.067,.341,2.055,jade,.025);
    box(double,1.122,.412,0,.012,.051,2.055,mint);
    function cabinet(p,x,z,w,height){
      box(p,x,height/2,z,w,height,.612,C.honey,.048);
      box(p,x,height-.044,z,w+.065,.088,.681,C.lightWood,.034);
      for(let j=0;j<2;j++){
        box(p,x,.17+j*.237,z+.315,w-.084,.218,.052,j?mint:cream,.022);
        oval(p,x,.17+j*.237,z+.362,.042,.041,.031,C.oak,true);
      }
    }
    cabinet(furniture('cabinet',piece(musicRoom,-8.969,0,-5.022),.667,.68,{top:.613}),0,0,.631,.613);
    const recordCabinet=furniture('player',piece(musicRoom,-1.879,0,-9.846),1.6,.68,{top:.613});
    cabinet(recordCabinet,0,0,1.544,.613);
    const player=group(recordCabinet,-.152,.615,.016);
    box(player,0,.078,0,1.047,.156,.551,berry,.033);
    cyl(player,-.13,.167,0,.231,.232,.037,plum,24);
    cyl(player,-.13,.19,0,.085,.086,.014,gold);
    twig(player,[.326,.20,-.151],[.038,.213,.061],.023,.021,cream);
    oval(player,.034,.213,.062,.049,.032,.051,teal,true);
    const horn=group(player,.31,.151,-.12);
    horn.rotation.z=.554;
    horn.rotation.x=.793;
    lathe(horn,0,0,0,[[0,0],[.063,0],[.053,.22],[.078,.335],[.16,.454],[.277,.53],[.283,.553],[.26,.569],[.149,.495],[.064,.388]],gold);
    cyl(horn,0,.427,0,.089,.079,.015,C.edge);
    rug(furniture('readingRug',piece(musicRoom,-2.644,.005,-5.484),2.877,1.672,{flat:true}),0,0,0,2.877,1.672,'#6c9391',cream);
    const couch=detail(furniture('couch',piece(musicRoom,-2.551,0,-5.068),2.37,.81,{seat:.65,front:.175}));
    box(couch,-2.551,.291,-5.068,2.332,.488,.766,jade,.127);
    box(couch,-2.551,.725,-5.385,2.371,.721,.245,jade,.093);
    for(const s of [-1,1]){
      box(couch,-2.551+.558*s,.568,-5.116,1.051,.167,.714,mint,.074);
      box(couch,-2.551+.978*s,.71,-5.04,.302,.424,.749,honey,.106);
      box(couch,-2.551+.544*s,.818,-5.175,.477,.448,.173,s===1?rose:cream,.085).rotation.z=.14*s;
      oval(couch,-2.551+.544*s,.818,-5.077,.041,.039,.02,gold,true);
    }
    // A fluted panel behind the piano and a small family portrait.
    for(const x of [-11.197,-7.75,-4.707,-1.237]){
      box(musicBack,x,1.332,-10.475,.473,2.403,.173,'#6eada3',.026);
      for(let i=-1;i<=1;i++)box(musicBack,x+.133*i,1.327,-10.366,.057,2.14,.044,jade,.015);
    }
    for(const x of [-9.468,-6.338]){
      box(musicBack,x,2.616,-10.44,2.786,.173,.215,cream,.037);
      box(musicBack,x,2.625,-10.318,2.503,.053,.06,honey);
    }
    const portrait=furniture('portrait',group(musicBack,-7.82,1.952,-10.243),.984,.15,{wall:true});
    box(portrait,0,0,0,.984,.932,.086,C.oak,.035);
    box(portrait,0,0,.053,.876,.819,.052,cream);
    box(portrait,0,0,.082,.788,.731,.026,sky);
    for(const [x,y,tint] of [[-.201,.09,rose],[.201,.11,jade],[0,-.063,gold]]){
      oval(portrait,x,y-.19,.129,.137,.158,.042,tint,true);
      oval(portrait,x,y+.053,.129,.148,.147,.041,plum,true);
      oval(portrait,x,y+.024,.17,.114,.108,.031,C.skin,true);
      for(const s of [-1,1])oval(portrait,x+s*.039,y+.022,.201,.011,.015,.011,plum,true);
    }
    box(musicBack,-4.991,1.932,-10.285,1.107,1.193,.097,cream,.031);
    for(let i=0;i<4;i++){
      const x=-8.55+i*.57,y=2.061+.253*sin(i*3.8),z=-9.977;
      const tint=[rose,gold,jade,sky][i];
      oval(musicBack,x,y,z,.119,.071,.051,tint,true).rotation.z=.408;
      box(musicBack,x+.091,y+.124,z,.042,.285,.043,tint);
      box(musicBack,x+.158,y+.263,z,.151,.052,.044,tint).rotation.z=-.288;
    }
    flowerBox(musicRoom,-2.51,.244,-4.446,2.428);

    // Skylight: a circular, recessed planetarium window with a small crescent
    // and layered mountains. Keep it in the same cutaway as the roof slope.
    const skylight=group(loftBack,-6.353,1.902,-9.921);
    for(const [r,z,c] of [[1.379,0,C.oak],[1.29,.049,cream],[1.19,.099,teal],[1.124,.151,indigo]]){
      cyl(skylight,0,0,z,r,r,.066,c,48).rotation.x=half;
    }
    for(let i=0;i<32;i++){
      const a=i*2.399,r=.347+.607*(i/32);
      star(skylight,r*cos(a),r*sin(a),.193,.023+(i%3)*.014,i%4?cream:gold);
    }
    for(const [x,y,z,r,c] of [[.266,.421,.218,.316,gold],[.389,.502,.247,.275,indigo]]){
      cyl(skylight,x,y,z,r,r,.026,c,36).rotation.x=half;
    }
    for(let i=0;i<7;i++){
      const x=(i-3)*.221,base=-.587+.517*x*x;
      cyl(skylight,x,base,.219+i*.009,.001,.299,.502+.224*cos(i*4),i%2?sky:'#7479aa',4).scale.z*=.062;
    }
    ring(skylight,0,0,.298,1.162,.036,gold,40);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      oval(skylight,1.247*cos(a),1.247*sin(a),.156,.037,.037,.023,honey,true);
    }
    // Sun, ringed planet and small planets hang above the reading sofa.
    for(const [i,r] of [.21,.11,.319,.159].entries()){
      const x=-11.017+i*.673,y=2.434+.168*sin(i*2.346);
      twig(loftBack,[x,y,-9.828],[x,2.916,-9.85],.011,.011,C.straw);
      oval(loftBack,x,y,-9.828,r,r,r,[gold,mint,rose,sky][i]);
      if(i===2){
        const orbit=group(loftBack,x,y,-9.828);
        orbit.rotation.x=1.316;
        orbit.rotation.y=.45;
        ring(orbit,0,0,0,.503,.045,gold,24);
      }
      box(loftBack,x,2.915,-9.85,.762,.084,.107,honey);
    }
    cabinet(furniture('cabinet3',piece(loft,-8.619,0,-9.891),.78,.68,{top:.618}),0,0,.712,.618);
    // The terrace is walkable. The low open rail leaves sight lines clear.
    for(let i=0;i<=20;i++){
      const x=-11.674+i*.539,post=i%5===0;
      const w=post?.114:.048;
      box(loft,x,.287,-4.589,w,.596,w,cream);
      if(post){
        box(loft,x,.63,-4.589,.134,.13,.134,jade,.018);
        oval(loft,x,.74,-4.589,.071,.087,.071,gold,true);
      }
    }
    for(const y of [.128,.56])box(loft,-6.284,y,-4.589,10.90,.089,.109,jade,.017);
    for(const x of [-10.274,-2.373])flowerBox(loft,x,.444,-4.433,2.521);
    const rocketCabinet=furniture('rocket',piece(loft,-1.423,0,-5.729),.9,.68,{top:.613});
    cabinet(rocketCabinet,0,0,.837,.613);
    rug(furniture('skyRug',piece(loft,-3.124,.004,-5.697),2.035,1.374,{flat:true}),0,0,0,2.035,1.374,indigo,mint);
    // A model rocket by the terrace rail.
    const rocket=group(rocketCabinet,.123,.614,.019);
    cyl(rocket,0,.319,0,.135,.151,.465,cream,20);
    cyl(rocket,0,.675,0,.012,.137,.251,rose,20);
    for(const s of [-1,1])box(rocket,s*.137,.147,0,.092,.291,.093,rose,.017).rotation.z=.31*s;
    for(const [r,z,c] of [[.088,.118,honey],[.061,.144,teal]])cyl(rocket,0,.386,z,r,r,.052,c,20).rotation.x=half;

    // Cypress trees line the outermost edge, clear of the rear footpath.
    // Their crowns lift from view with the cutaway when using that path.
    const trees=piece(home);
    for(const [i,x] of [-15.42,-14.09,-12.94,-11.59,-8.36,-5.98,-2.43,-.81,.41,1.56,3.31,4.59].entries()){
      const h=2.447+1.227*(1+sin(i*2.741));
      const z=-12.359;
      cyl(trees,x,h*.414,z,.059,.139,h*.81,C.oak);
      for(let j=0;j<3;j++){
        const y=h*(.395+j*.203), r=.731-.134*j;
        oval(trees,x,y,z,r,h*(.269-j*.017),r*.921,['#679475','#76a578','#8eb672'][j],true);
        for(const k of [-1,1])oval(trees,x+k*r*.399,y+.123,z+.163,.182,.227,.237,'#a5bf75',true);
      }
      oval(trees,x,.321,z,.729,.391,.389,C.leaf,true);
    }
    for(let i=0;i<37;i++){
      const x=-15.586+i*.57;
      box(trees,x,.436,-12.283,.370,.795,.085,cream,.027);
      cyl(trees,x,.875,-12.283,.026,.259,.16,cream,4).rotation.y=Math.PI/4;
    }
    for(const y of [.193,.644])box(trees,-5.296,y,-12.226,20.811,.074,.063,honey);
    // Four braces carry the two cantilevered rooms over the covered walkway.
    for(const x of [-5.42,-2.337,1.914,5.398]){
      box(arcade,x,1.586,4.084,.159,2.891,.169,C.lightWood,.022);
      for(const y of [.373,2.61])box(arcade,x,y,4.084,.234,.244,.235,cream,.024);
      twig(arcade,[x,2.134,4.085],[x,2.897,3.417],.085,.085,jade);
    }
    const eveningWindows=piece(facade);
    // Two projecting bays give the house its silhouette. On the top floor the
    // bay roofs lift with the main roof and the player can step outside.
    function dormerWindow(p,x,y,z,r){
      for(const [scale,d,c] of [[1.12,0,cream],[1,.06,jade],[.87,.123,'#8bcdd5']])
        cyl(p,x,y,z+d,r*scale,r*scale,.095,c,32).rotation.x=half;
      for(const a of [0,half])box(p,x,y,z+.191,.065,r*1.81,.075,cream).rotation.z=a;
      box(p,x+.301*r,y+.357*r,z+.178,.073,.373*r,.014,'#d3f8ec').rotation.z=-.46;
    }
    for(const x of [-3.878,3.644]){
      const left=x<0,w=left?3.245:3.688,base=group(facade,x,3.24,3.131);
      box(base,0,-.143,0,w+.072,.278,2.269,C.edge,.045);
      for(const s of [-1,1]){
        box(base,s*(w/2-.067),1.266,0,.169,2.602,2.172,'#f2d3ac',.023);
        box(base,s*(w/2-.067),1.287,1.136,.17,2.613,.156,cream,.024);
        for(const z of [-.69,.09,.757])box(base,s*(w/2+.034),1.301,z,.114,1.655,.465,jade,.028);
        box(base,s*(w/2+.070),1.301,.015,.133,.091,2.117,cream);
        twig(base,[s*(w/2-.086),-.936,-1.098],[s*(w/2-.086),-.282,.746],.091,.094,C.honey);
      }
      box(base,0,1.299,1.055,w-.162,2.601,.143,left?'#88c4ba':'#efbb93',.019);
      for(const y of [.084,2.543])box(base,0,y,1.136,w,.157,.136,cream,.017);
      for(let i=-1;i<=1;i++){
        const xx=i*.769;
        box(base,xx,1.403,1.179,.793,1.635,.094,cream,.027);
        box(base,xx,1.403,1.232,.678,1.513,.043,jade);
        box(base,xx,1.403,1.261,.575,1.391,.034,'#89c0ce');
        box(eveningWindows,x+xx,4.643,4.41,.575,1.391,.008,'#ffca70');
        box(eveningWindows,x+xx,4.929,4.416,.451,.475,.008,'#ffeaa2');
        box(base,xx,1.679,1.294,.607,.061,.048,cream);
        box(base,xx-.066,1.508,1.290,.041,.516,.019,'#c1e8e0').rotation.z=-.375;
      }
      for(let i=-4;i<=4;i++){
        const xx=i*.297, tint=i%2?cream:left?rose:jade;
        box(base,xx,2.226,1.443,.302,.087,.734,tint,.016).rotation.x=.29;
        oval(base,xx,2.069,1.781,.153,.139,.046,tint,true);
      }
      flowerBox(base,0,.55,1.317,2.507);
      const turret=group(roofCover,x,6.026,2.744);
      box(turret,0,.702,0,w,1.497,3.105,cream,.027);
      for(const s of [-1,1])box(turret,s*(w/2-.075),.697,1.572,.149,1.494,.14,C.honey);
      box(turret,0,.015,1.578,w+.142,.185,.204,C.lightWood,.024);
      const peak=group(turret,0,1.413,0);
      pitchedRoof(peak,w/2,1.353,3.102,5);
      dormerWindow(turret,0,1.134,1.593,.732);
      flowerBox(turret,0,.198,1.689,2.376);
      for(const s of [-1,1])star(turret,s*1.096,1.053,1.643,.172,gold);
      // A brass roof finial and tiny swallowtail pennant.
      if(left){
        twig(turret,[0,2.844,.104],[0,3.883,.104],.024,.023,C.oak);
        oval(turret,0,3.915,.104,.082,.086,.082,gold);
        for(let i=0;i<6;i++)box(turret,.083+.117*i,3.654-.058*sin(i),.104+.067*cos(i),.133,.282-.024*i,.053,rose);
      }
    }
    box(roofCover,0,6.108,3.39,3.927,.221,1.936,C.lightWood,.044);
    for(let i=-6;i<=6;i++){
      const x=i*.275;
      box(roofCover,x,6.48,4.259,.059,.665,.061,cream);
      if(i%2===0)oval(roofCover,x,6.819,4.259,.072,.072,.072,gold,true);
    }
    box(roofCover,0,6.772,4.259,3.577,.086,.099,jade);
    flowerBox(roofCover,0,6.481,4.339,2.99);
    for(const [i,x] of [-1.89,1.89].entries()){
      const lamp=group(facade,x+(i?-.414:.392),4.619,2.171);
      box(lamp,0,.215,.146,.071,.091,.48,C.oak);
      cyl(lamp,0,.113,.345,.117,.197,.157,jade);
      cyl(lamp,0,-.061,.345,.146,.103,.228,gold);
      cyl(lamp,0,-.212,.345,.131,.137,.064,jade);
    }

    // Each socket sits on a physical surface. Empty large slots have usable
    // silhouettes even before the first visit to the department store.
    const sockets=[];
    const clock=piece(musicBack,-4.991,1.932,-10.174);
    furniture('art2',clock,.86,.14,{wall:true});
    for(const [r,z,c] of [[.413,0,C.oak],[.378,.024,honey],[.325,.043,cream]]){
      cyl(clock,0,0,z,r,r,.071,c,28).rotation.x=half;
    }
    for(let i=0;i<12;i++)oval(clock,.277*cos(i*tau/12),.277*sin(i*tau/12),.084,.021,.021,.011,plum,true);
    for(const [a,d] of [[.959,.201],[2.703,.166]])twig(clock,[0,0,.086],[d*cos(a),d*sin(a),.086],.023,.012,teal);
    oval(clock,0,0,.098,.047,.047,.027,rose,true);
    const sunrise=piece(backWall,-10.589,2.208,-3.371);
    furniture('art1',sunrise,.96,.14,{wall:true});
    oval(sunrise,0,0,0,.313,.313,.051,gold);
    for(let i=0;i<12;i++)twig(sunrise,[.354*cos(i*tau/12),.354*sin(i*tau/12),0],[.473*cos(i*tau/12),.473*sin(i*tau/12),0],.025,.021,gold);
    for(const x of [-.101,.101])oval(sunrise,x,.038,.052,.031,.046,.017,plum,true);
    ring(sunrise,0,.027,.058,.109,.018,berry,9,1.775,3.827);
    function socket(id,parent,x,y,z,width,angle=0){
      sockets.push({id,parent,x,y,z,angle,width});
      if(!/^(seat|table)/.test(id))return;
      const model=piece(parent,x,y,z);

      model.rotation.y=angle;
      const seat=id.startsWith('seat');
      furniture(id,model,seat?.76:.89,seat?.68:.89,seat?{seat:.52}:{top:.493});
      for(const i of [-1,1])for(const j of [-1,1]){
        twig(model,[i*.264,.037,j*.221],[i*.202,.384,j*.185],.043,.057,C.oak);
      }
      if(seat){
        box(model,0,.384,0,.754,.158,.678,jade,.076);
        box(model,0,.464,0,.754,.109,.681,mint,.052);
        box(model,0,.682,-.281,.753,.459,.165,jade,.078);
        oval(model,0,.752,-.184,.059,.059,.021,gold,true);
      }else{
        cyl(model,0,.392,0,.434,.427,.084,C.oak,24);
        cyl(model,0,.461,0,.446,.438,.064,honey,24);
        lathe(model,0,.503,.027,[[0,0],[.096,0],[.132,.047],[.169,.13],[.164,.146],[.111,.086],[0,.055]],cream);
        for(let i=0;i<3;i++)oval(model,.074*cos(i*tau/3),.622,.028+.071*sin(i*tau/3),.071,.067,.066,[gold,rose,mint][i],true);
      }
    }
    socket('seat1',home,-11.084,low+.043,1.532,.91,1.079);
    socket('table1',home,-9.876,low+.043,1.509,.91);
    socket('rug1',home,-10.304,low+.005,1.443,1.975);
    socket('plant1',home,-7.68,1.665,-1.395,.526);
    socket('art1',backWall,-10.548,2.174,-3.379,1.029);
    socket('doll1',home,-11.435,1.818,-.895,.57,1.064);
    socket('little1',home,-7.68,1.665,-.405,.437);
    socket('lamp2',musicRoom,-8.968,.615,-5.023,.489);
    socket('plant2',musicRoom,-1.161,0,-4.971,.585);
    socket('art2',musicBack,-4.99,1.945,-10.221,.968);
    socket('doll2',musicRoom,-5.861,1.129,-10.098,.527);
    socket('little2',musicRoom,-10.565,1.717,-9.96,.497);
    socket('seat3',loft,-10.868,.033,-5.657,.947,1.139);
    socket('table3',loft,-9.592,.033,-5.656,.963);
    socket('rug3',loft,-10.187,.006,-5.687,1.92);
    socket('lamp3',loft,-9.794,1.129,-9.848,.494);
    socket('plant3',loft,-11.258,0,-7.343,.617);
    socket('doll3',loft,-8.619,.62,-9.891,.554);
    socket('little3',loft,-1.671,.615,-5.684,.378);
    return {
      sockets,trees,
      spots:{
        mom:{floor:1,stand:[-7.091,1.956],yaw:-1.964,anchor:[-8.14,low+1.548,1.53]},
        dad:{floor:2,stand:[-2.679,-7.728],yaw:1.856,anchor:[-1.6,floorY[2]+1.608,-8.05]}
      },
      // Collision rectangles include the player's clearance on the upper floors.
      ground:[[-8.14,1.53,.524,.382]],
      upperBounds:[null,null,[-11.43,-10.30,-1.14,-4.868],[-11.43,-10.03,-1.14,-4.868]],
      // Stairwell, gap between the wings, and Dad. Furniture is dynamic.
      upperBlocks:[null,null,[
        [-8.839,-6.982,-4.181,-4.424],[-2.079,-8.553,-1.109,-7.569],[-4.87,-10.8,-.80,-8.69]
      ],[[-4.92,-10.8,-.80,-8.59]]],
      surface(level,x,z){
        return x>=west&&x<=east&&z>=-10.8&&z<=front&&(level===3||z<=inner||x<=-8.53||x>=-4.49);
      },
      update(state){
        eveningWindows.visible=(state.life?.minute??450)>=1080;
      },
      animate(t,level,player){
        if(level===1)mom(t,player);
        if(level===2)dad(t,player);
      }
    };
  };
})();
