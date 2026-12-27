// Tiny catalogue illustrations share the colours and silhouettes of the room models.
(function(root){
 'use strict';
 const cream='#fff7dc',ink='#553849',oak='#a36249',gold='#ffba43';
 const wrap=s=>`<svg class="boutique-art" viewBox="0 0 120 100" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
 const path=(d,c,s='none',w=2)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
 const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
 const dot=(x,y,r,c,v=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${v}" fill="${c}"/>`;
 const pair=draw=>draw(-1)+draw(1);
 const heart=c=>path('M60 70C12 34 48 18 60 38C76 15 105 40 60 70',c);
 const pose=(s,x=60,y=50,z=1,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z}) translate(-60 -50)">${s}</g>`;
 function toy(f,c,a){
   const dark=f==='panda'?a:c;
   return pair(q=>f==='cat'?path(`M${60+q*26} 43l${-q*2} -28l${-q*21} 14Z`,c):
     dot(60+q*17,23,9,dark,f==='bunny'?20:10)+dot(60+q*17,23,5,f==='panda'?ink:'#fca799',f==='bunny'?15:6))+
     dot(60,68,20,c)+dot(60,69,13,cream)+pair(q=>dot(60+q*19,79,10,dark)+dot(60+q*20,62,8,dark,11))+
     dot(60,43,28,c,23)+pair(q=>(f==='panda'?dot(60+q*11,40,7,a,9):'')+
       dot(60+q*11,40,3,ink,4)+dot(59+q*11,38,1.1,'white')+dot(60+q*17,49,4,'#ffa7a5',2.6))+
     dot(60,50,8,cream,6)+dot(60,48,3.2,ink,2.6)+path('M55 51q5 5 10 0','none',ink,1.5)+
     rect(46,62,28,6,3,a)+dot(60,66,4,gold);
 }
 function flower(c,a,n=6){
   return Array.from({length:n},(_,i)=>pose(dot(60,32,10,c,17),60,50,1,i*360/n)).join('')+dot(60,50,12,a)+dot(56,46,4,'#ffffff82');
 }
 root.shopPicture=p=>{
   const {form:f,kind:k,color:c,accent:a}=p;
   if(p.food){
     const list=Object.keys(p.food);
     return '<div class="shop-food">'+list.map(t=>root.townArt(t)||root.townArt('hunger')).join('')+'</div>';
   }
   let s='';
   if(k==='doll')s=toy(f,c,a);
   if(k==='bag')s=rect(43,8,34,23,10,a)+rect(50,13,20,12,7,cream)+rect(19,43,82,38,10,a)+rect(25,20,70,68,14,c)+
     rect(31,56,58,27,7,a)+rect(36,60,48,3,1,cream)+pose(toy(f,f==='panda'?cream:gold,f==='panda'?ink:a),60,41,.47);
   if(k==='top')s=(f==='hoodie'?dot(60,24,24,a,19):'')+path('M44 18L24 24 10 50 29 60 36 47 31 84H89L84 47 92 60 110 50 96 24 76 18Q60 37 44 18Z',c)+
     path('M43 18Q60 43 77 18M36 78H84','none',a,5)+(f==='cardigan'?path('M60 32V77','none',a,4)+[44,55,66].map(y=>dot(65,y,2.6,cream)).join(''):pose(heart(a),60,49,.58));
   if(k==='bottom')s=path(f==='jeans'?'M34 17H86L91 85H66L60 48 54 85H29Z':'M38 20H82L102 76Q60 94 18 76Z',c)+rect(36,16,48,9,3,a)+
     (f==='jeans'?path('M35 36L47 44M85 36L73 44','none',a,3):pair(q=>path(`M${60+q*11} 30l${q*8} 45`,'none',a,3))+pose(flower(a,gold),60,54,.33));
   if(k==='shoes')s=pair(q=>pose(path(f==='boots'?'M38 6H79V52Q110 51 111 81H36Z':'M29 38Q45 54 70 32Q84 52 100 56Q111 60 111 82H25Z',c)+rect(f==='boots'?36:25,77,f==='boots'?76:87,10,4,a)+dot(66,60,8,a)+dot(66,60,4,cream),54+q*22,42+q*11,.76,-9*q));
   if(k==='scarf'){
     s=path('M21 16Q60 119 99 16','none',gold,3);
     for(let i=0;i<=14;i++)s+=dot(21+78*i/14,16+206*i/14*(1-i/14),f==='pearl'?5:3.4,c)+dot(20+78*i/14,15+206*i/14*(1-i/14),1.5,'white');
     s+=dot(60,76,15,gold)+dot(60,76,12,a)+dot(56,71,4,'white');
   }
   if(k==='clip')s=rect(19,45,82,14,7,gold)+(f==='daisy'?flower(c,a):pair(q=>dot(60+q*19,36,17,c,21)+dot(60+q*16,66,13,c)+dot(60+q*24,32,8,a))+dot(60,49,7,gold,20));
   if(k==='seat')s=pair(q=>rect(57+q*24,57,7,32,3,oak))+rect(29,12,62,49,14,c)+rect(36,19,48,32,10,a)+rect(24,50,72,22,8,c)+
     (f==='arm'?pair(q=>rect(19+(q+1)*33,36,16,35,8,c)+dot(27+(q+1)*33,41,6,a)):rect(30,54,60,9,4,a));
   if(k==='table')s=pair(q=>rect(55+q*24,46,10,37,4,a))+(f==='round'?dot(60,46,44,a,18)+dot(60,39,44,c,18):rect(15,30,90,27,7,a)+rect(15,24,90,25,7,c))+dot(45,32,15,'#ffffff73',4);
   if(k==='plant')s=pair(q=>pose(dot(60,50,11,'#349471',22),60+q*17,46,1,q*46))+rect(56,30,8,42,4,'#529661')+
     (f==='leaf'?dot(59,28,16,c,23):pose(flower(c,f==='sun'?oak:gold),60,29,.76))+path('M35 60H85L77 88H43Z',a)+rect(31,55,58,9,4,a)+dot(60,70,6,cream);
   if(k==='rug')s=f==='round'?dot(60,55,52,c,32)+dot(60,55,46,a,26)+dot(60,55,41,c,22)+pose(flower(a,gold),60,55,.53):rect(11,23,98,59,5,c)+[31,45,59,73].map(y=>rect(11,y,98,5,1,a)).join('');
   if(k==='art')s=rect(12,13,96,75,4,oak)+rect(17,18,86,65,1,cream)+rect(20,21,80,59,1,c)+dot(72,41,12,cream)+path('M20 58L44 37 71 62 88 53 100 69V80H20Z',a)+path('M20 77L55 55 80 69 100 60V80H20Z','#244e5977')+pair(q=>dot(60+q*30,30,2,cream));
   if(k==='lamp')s=dot(60,47,43,'#ffe18c6b')+rect(55,47,10,34,3,a)+dot(60,82,25,a,7)+dot(60,55,10,gold)+
     (f==='globe'?dot(60,37,27,c):f==='cap'?path('M21 52C21 0 99 0 99 52Z',c)+pair(q=>dot(60+q*16,36,6,a)):path(f==='shade'?'M38 15H82L98 57H22Z':'M60 9L94 37 78 65H42L26 37Z',c))+dot(54,23,6,'#ffffffab',4);
   if(f==='clock')s=pair(q=>dot(60+q*24,24,13,a)+dot(60+q*17,81,7,a))+dot(60,50,37,c)+dot(60,50,29,cream)+path('M60 33V51L74 59','none',ink,5);
   if(f==='house')s=rect(29,38,62,49,4,c)+path('M16 44L60 10 104 44Z',a)+rect(42,60,17,27,3,a)+dot(74,58,8,cream);
   if(f==='vase')s=rect(47,14,26,40,6,c)+dot(60,60,30,c,31)+rect(32,55,56,11,4,a)+rect(44,10,32,7,3,a);
   if(f==='heart')s=rect(22,11,76,75,6,c)+rect(28,17,64,63,3,a)+pose(heart(c),60,50,.84);
   return wrap(dot(60,87,40,'#85533820',6)+s);
 };
})(globalThis);
