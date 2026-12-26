// Seamless printed fabric. A hand drawing stores strokes, never an uploaded image.
(function(){
  'use strict';
  const patterns={plain:'纯色',check:'格纹',stripe:'条纹',dot:'波点',daisy:'雏菊',cherry:'樱桃',heart:'爱心',star:'星星',paint:'自己画'};
  function canvas(n){
    const el=document.createElement('canvas');el.width=el.height=n;return el;
  }
  function ink(ctx,strokes){
    for(const {pen,weight,points} of strokes||[]){
      if(!points.length)continue;
      ctx.save();ctx.strokeStyle=pen||'#000';ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=weight;
      if(pen==='eraser')ctx.globalCompositeOperation='destination-out';
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
      if(points.length===1)ctx.lineTo(points[0][0]+.01,points[0][1]);
      ctx.stroke();ctx.restore();
    }
  }
  function fabric(c,a,kind,strokes){
    const el=canvas(256),ctx=el.getContext('2d');
    ctx.fillStyle=c;ctx.fillRect(0,0,256,256);
    const brightness=s=>[1,3,5].reduce((n,i,j)=>n+Number.parseInt(s.slice(i,i+2),16)*[.25,.6,.15][j],0);
    const pale=brightness(c)>216;
    const white=pale?(brightness(a)<180?a:'#c7806b'):'#fff9e8';
    if(Math.abs(brightness(a)-brightness(c))<16)a=pale?'#7d6689':'#fff0ce';
    function disc(x,y,r,fill){
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
    }
    function motif(x,y,r,angle,which){
      ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.rotate(angle);
      if(kind==='star'){
        ctx.beginPath();
        for(let i=0;i<10;i++){
          const t=i*Math.PI/5,l=i%2?.49:1;
          ctx.lineTo(l*Math.sin(t),-l*Math.cos(t));
        }
        ctx.fillStyle=which?white:'#ffcb5b';ctx.fill();
      }
      if(kind==='heart'){
        ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(-2,-.44,-.62,-1.45,0,-.45);
        ctx.bezierCurveTo(.62,-1.45,2,-.44,0,1);ctx.fillStyle=which?white:a;ctx.fill();
      }
      if(kind==='daisy'){
        for(let i=0;i<6;i++)disc(.61*Math.cos(i*Math.PI/3),.61*Math.sin(i*Math.PI/3),.39,which?white:'#fff3cd');
        disc(0,0,.36,which?'#ffac33':a);
      }
      if(kind==='cherry'){
        ctx.strokeStyle='#538450';ctx.lineWidth=.11;ctx.beginPath();
        ctx.moveTo(-.54,.41);ctx.quadraticCurveTo(-.04,.04,0,-.92);
        ctx.quadraticCurveTo(.07,-.34,.47,.23);ctx.stroke();
        ctx.fillStyle='#609753';ctx.beginPath();ctx.ellipse(.39,-.73,.51,.19,.45,0,Math.PI*2);ctx.fill();
        disc(-.5,.38,.45,'#e34656');disc(.49,.42,.45,'#ca2541');disc(-.66,.24,.1,white);disc(.33,.28,.1,white);
      }
      ctx.restore();
    }
    if(kind==='paint'){
      const mark=canvas(256);ink(mark.getContext('2d'),strokes||[]);
      ctx.drawImage(mark,6,6,244,244);
    }else if(kind==='stripe'||kind==='check'){
      for(let j=0;j<(kind==='stripe'?1:2);j++){
        ctx.fillStyle=kind==='stripe'?a:white;
        ctx.globalAlpha=kind==='stripe'?.52:.41;
        for(let i=0;i<2;i++)ctx.fillRect(0,i*128,256,kind==='stripe'?42:60);
        ctx.fillStyle=kind==='stripe'?white:a;ctx.globalAlpha=.47;
        for(let i=0;i<2;i++)ctx.fillRect(0,i*128+75,256,8);
        ctx.translate(256,0);ctx.rotate(Math.PI/2);
      }
    }else if(kind==='dot'){
      for(const [x,y] of [[32,32],[160,32],[96,96],[224,96],[32,160],[160,160],[96,224],[224,224]])disc(x,y,16,white);
    }else if(kind!=='plain'){
      motif(60,60,43,-.31,true);motif(190,190,45,.24,false);
      disc(70,193,9,white);disc(193,66,9,white);
    }
    return el;
  }
  window.AtelierPrint={fabric,ink,patterns};
})();
