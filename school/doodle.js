(function(root){
  'use strict';
  // Strokes are [crayon, tool, x, y, ...] on a 256-unit square. Keep saves portable.
  const inks=['#4b3632','#d63946','#fb8540','#fbc340','#66ad46','#148777','#388bc9','#554db4','#a059c7','#ee6296'];
  const names=['可可棕','草莓红','蜜橘橙','向日葵黄','草地绿','湖水绿','晴空蓝','海洋蓝','葡萄紫','桃花粉'];
  const tools=['细笔','中笔','粗笔','星星印章','爱心印章','橡皮擦'];
  const widths=[4,9,19,0,0,25],ERASE=5,MAX_STROKES=160,MAX_POINTS=3500;
  const stamp=id=>id===3||id===4;
  function valid(d){
    if(!Array.isArray(d)||!d.length||d.length>MAX_STROKES)return false;
    let points=0,marked=false;
    for(const s of d){
      if(!Array.isArray(s)||s.length<4||s.length%2||(points+=s.length/2-1)>MAX_POINTS)return false;
      for(const n of s)if(!Number.isInteger(n)||n<0||n>255)return false;
      if(s[0]>=inks.length||s[1]>=tools.length||stamp(s[1])&&s.length!==4)return false;
      if(s[1]!==ERASE)marked=true;
    }
    return marked;
  }
  const cream='#fff9e4';
  const heartPath='M0 17C-5 10 -22 2 -19 -10C-16 -21 -5 -21 0 -12C5 -21 16 -21 19 -10C22 2 5 10 0 17Z';
  const starPath='M0 -21L6 -7L21 -6L10 4L13 19L0 12L-13 19L-10 4L-21 -6L-6 -7Z';
  function circle(ctx,x,y,r){
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
  }
  function drawStroke(ctx,s){
    const [color,tool,x,y]=s;
    ctx.fillStyle=ctx.strokeStyle=tool===ERASE?cream:inks[color];
    if(stamp(tool)){
      ctx.save();
      ctx.translate(x,y);
      const shape=new Path2D(tool===3?starPath:heartPath);
      ctx.lineWidth=1.8;ctx.fill(shape);ctx.stroke(shape);
      ctx.restore();
      return;
    }
    ctx.lineWidth=widths[tool];
    if(s.length===4){
      circle(ctx,x,y,ctx.lineWidth/2);ctx.fill();
      return;
    }
    ctx.beginPath();ctx.moveTo(x,y);
    for(let i=4;i+3<s.length;i+=2){
      ctx.quadraticCurveTo(s[i],s[i+1],(s[i]+s[i+2])/2,(s[i+1]+s[i+3])/2);
    }
    ctx.lineTo(s[s.length-2],s[s.length-1]);ctx.stroke();
  }
  function render(canvas,drawing){
    const ctx=canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.scale(canvas.width/256,canvas.height/256);
    ctx.lineCap='round';ctx.lineJoin='round';
    circle(ctx,128,128,125);ctx.fillStyle=cream;ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#af784a';ctx.stroke();
    ctx.save();
    circle(ctx,128,128,111);ctx.clip();
    for(const stroke of drawing)drawStroke(ctx,stroke);
    ctx.restore();
    // A light weave on the fabric and running stitch around the raw edge.
    ctx.save();circle(ctx,128,128,123);ctx.clip();ctx.beginPath();
    for(let k=0;k<256;k+=3){
      ctx.moveTo(0,k);ctx.lineTo(256,k);
      ctx.moveTo(k,0);ctx.lineTo(k,256);
    }
    ctx.strokeStyle='rgba(162,96,52,.055)';ctx.lineWidth=.55;ctx.stroke();ctx.restore();
    circle(ctx,128,128,117);
    ctx.setLineDash([4,5.19]);ctx.lineWidth=2;ctx.strokeStyle='#d3a078';ctx.stroke();
    ctx.restore();
  }
  function paint(canvas,drawing){
    render(canvas,valid(drawing)?drawing:[]);
    return canvas;
  }
  const icon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  function crayon(color){
    return `<svg viewBox="0 0 36 90" fill="${color}" stroke="#594034" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 85V25L9 19L15 5Q18 1 21 5L27 19L31 25V85Q31 88 28 88H8Q5 88 5 85Z"/>
      <path d="M6 29H30V76H6Z" fill="#fff4c7" fill-opacity=".66" stroke="none"/>
      <path d="M5 29H31M5 76H31M9 19H27"/><path d="M6 38H30M6 67H30" stroke="${color}" stroke-width="4"/>
      <ellipse cx="18" cy="53" rx="7" ry="10" stroke-width="1.2"/>
      <path d="M9 26V83" stroke="#fff5" stroke-width="4"/></svg>`;
  }
  let openStudio=false;
  function open({drawing,onDone,onClose}={}){
    if(openStudio)return;
    openStudio=true;
    const dialog=document.createElement('dialog');
    dialog.className='dd-studio';dialog.setAttribute('aria-label','画一枚布贴');
    dialog.innerHTML=`
      <section class="dd-top"><strong>画一枚布贴</strong>
        <button type="button" data-draw="close">${icon('M6 6L18 18M18 6L6 18')}返回</button>
      </section>
      <section class="dd-layout">
        <section class="dd-hoop">
          <canvas width="768" height="768" aria-label="布贴画布"></canvas>
          <span class="dd-hint">用手指或鼠标画一画</span>
        </section>
        <section class="dd-kit">
          <b>选一支蜡笔</b>
          <section class="dd-crayons">${inks.map((color,i)=>`<button type="button" data-ink="${i}" style="--dd-ink:${color}" aria-label="${names[i]}" title="${names[i]}">${crayon(color)}</button>`).join('')}</section>
          <section class="dd-tools">${tools.map((name,i)=>`<button type="button" data-brush="${i}" title="${name}" aria-label="${name}">
            ${i<3?`<i style="width:${[.34,.68,1.1][i]}em"></i>`:stamp(i)?`<svg viewBox="-24 -24 48 48" aria-hidden="true"><path fill="currentColor" d="${i===3?starPath:heartPath}"/></svg>`:icon('M3 14L14 3L22 11L12 21H10L3 14ZM8 9L16 17M12 21H22')}
          </button>`).join('')}</section>
          <section class="dd-actions">
            <button type="button" data-draw="undo">${icon('M8 4L2 10L8 16M2 10H15Q25 10 20 20')}撤销</button>
            <button type="button" data-draw="redo">${icon('M16 4L22 10L16 16M22 10H9Q-1 10 4 20')}重做</button>
            <button type="button" data-draw="clear">${icon('M4 6H20M10 3H14M6 6L7 21H17L18 6M10 10V17M14 10V17')}清空</button>
          </section>
          <button type="button" data-draw="save">${icon('M3 12L9 18L21 6')}缝到书包上</button>
          <span class="dd-warning" role="status"></span>
        </section>
      </section>`;
    const find=s=>dialog.querySelector(s);
    const canvas=find('canvas'),hint=find('.dd-hint'),warning=find('.dd-warning');
    const button=id=>find(`[data-draw="${id}"]`);
    const past=[],future=[];
    let lines=valid(drawing)?drawing.map(line=>line.slice()):[];
    let color=1,brush=1,pointer=null,pending=null,remaining=0,frame=0,closed=false;
    function select(){
      dialog.style.setProperty('--dd-selected',inks[color]);
      for(const b of dialog.querySelectorAll('[data-ink]'))b.setAttribute('aria-pressed',String(+b.dataset.ink===color&&brush!==ERASE));
      for(const b of dialog.querySelectorAll('[data-brush]'))b.setAttribute('aria-pressed',String(+b.dataset.brush===brush));
    }
    function refresh(){
      cancelAnimationFrame(frame);frame=0;
      render(canvas,pending?[...lines,pending]:lines);
      hint.hidden=!!lines.length||!!pending;
    }
    function controls(){
      remaining=MAX_POINTS-lines.reduce((count,line)=>count+line.length/2-1,0);
      find('[data-brush="5"]').disabled=!lines.length;
      if(!lines.length&&brush===ERASE){brush=1;select()}
      button('undo').disabled=!past.length;
      button('redo').disabled=!future.length;
      button('save').disabled=!lines.length;
      button('clear').disabled=!lines.length;
      warning.textContent=!remaining||lines.length===MAX_STROKES?'画满啦，可以撤销或缝到书包上':'';
      refresh();
    }
    function remember(next){
      past.push(lines);if(past.length>MAX_STROKES)past.shift();
      future.length=0;lines=next;controls();
    }
    function finish(save){
      if(closed)return;
      closed=true;openStudio=false;
      cancelAnimationFrame(frame);
      dialog.close();dialog.remove();
      if(save)onDone?.(lines);
      else onClose?.();
    }
    function history(from,to){
      if(!from.length)return;
      to.push(lines);lines=from.pop();controls();
    }
    function point(e){
      const box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)/box.width*256-128;
      const y=(e.clientY-box.top)/box.height*256-128;
      const distance=Math.hypot(x,y);
      if(!pending&&distance>112)return;
      const factor=Math.min(1,110/Math.max(1,distance));
      return [Math.round(128+x*factor),Math.round(128+y*factor)];
    }
    function track(e){
      if(pointer!==e.pointerId)return;
      if(stamp(brush)){
        const [x,y]=point(e);
        pending[2]=x;pending[3]=y;
        if(!frame)frame=requestAnimationFrame(refresh);
        return;
      }
      if(pending.length/2-1>=remaining)return;
      const [x,y]=point(e),n=pending.length;
      if(Math.hypot(pending[n-2]-x,pending[n-1]-y)<1.4)return;
      pending.push(x,y);
      if(!frame)frame=requestAnimationFrame(refresh);
    }
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||pointer!==null||e.button!==0||!remaining||lines.length===MAX_STROKES||!lines.length&&brush===ERASE)return;
      const xy=point(e);
      if(!xy)return;
      pointer=e.pointerId;canvas.setPointerCapture(pointer);
      pending=[color,brush,...xy];refresh();
    };
    canvas.onpointermove=track;
    canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
      if(pointer!==e.pointerId)return;
      if(e.type==='pointerup')track(e);
      const stroke=pending;
      pointer=pending=null;
      if(e.type!=='pointercancel')remember([...lines,stroke]);
      else controls();
    };
    dialog.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||pointer!==null)return;
      if(b.dataset.ink!=null){
        color=+b.dataset.ink;if(brush===ERASE)brush=1;select();
      }else if(b.dataset.brush!=null){
        brush=+b.dataset.brush;select();
      }else switch(b.dataset.draw){
        case 'undo':history(past,future);break;
        case 'redo':history(future,past);break;
        case 'clear':if(lines.length)remember([]);break;
        case 'save':if(valid(lines))finish(true);break;
        case 'close':finish(false);break;
      }
    };
    dialog.onkeydown=e=>{
      e.stopPropagation();
      if(pointer===null&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault();
        if(e.shiftKey)history(future,past);else history(past,future);
      }
    };
    dialog.onkeyup=e=>e.stopPropagation();
    dialog.oncancel=e=>{e.preventDefault();finish(false)};
    dialog.onclose=()=>finish(false);
    select();controls();document.body.append(dialog);dialog.showModal();dialog.focus({preventScroll:true});
  }
  const api=Object.freeze({open,valid,paint});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Doodle=api;
})(globalThis);
