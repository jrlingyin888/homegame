// Portable wardrobe data contains only sewing instructions and vector strokes.
// Rendered thumbnails belong to the current browser, never to a town backup.
(function(root){
  'use strict';
  const node=typeof module==='object'&&module.exports;
  const {groups}=node?require('./catalog.js'):root.Catalog;
  const limits=Object.freeze({pieces:60,sets:36,name:12,strokes:128,points:4096,totalPoints:65536});
  const slots=['hair','top','bottom','shoes'];
  const ids=Object.fromEntries(slots.map(slot=>[slot,new Set(
    (slot==='bottom'?['pants','skirt']:[slot]).flatMap(k=>Object.keys(groups[k][1]))
  )]));
  const patterns=new Set(['plain','check','stripe','dot','daisy','cherry','heart','star','paint']);
  const empty=()=>({pieces:[],sets:[]});
  const has=(o,key)=>Object.hasOwn(o,key);
  const color=s=>typeof s==='string'&&s.length===7&&/^#[0-9a-f]{6}$/i.test(s);
  const coord=n=>Number.isInteger(n)&&n>=0&&n<=256;
  function validName(name){
    return typeof name==='string'&&name.length>0&&name.length<=2*limits.name&&name.trim()===name
      &&Array.from(name).length<=limits.name&&!/[<>\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(name);
  }
  // Only accept ordinary JSON data, including when the editor passes a
  // live object. Reject inherited fields, accessors and sparse arrays.
  function field(o,key){
    const d=Object.getOwnPropertyDescriptor(o,key);
    return d?.enumerable&&has(d,'value');
  }
  function record(o,required,optional=[]){
    return !!o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype
      &&required.every(k=>has(o,k))
      &&Reflect.ownKeys(o).every(k=>(required.includes(k)||optional.includes(k))&&field(o,k));
  }
  function list(a,max){
    if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||a.length>max
      ||Reflect.ownKeys(a).length!==a.length+1)return false;
    for(let i=0;i<a.length;i++)if(!field(a,i))return false;
    return true;
  }
  function checkPiece(slot,p,budget){
    if(!slots.includes(slot)||!record(p,['id','color','accent','pattern','size'],['paint'])
      ||!ids[slot].has(p.id)||!patterns.has(p.pattern)||!color(p.color)||!color(p.accent)
      ||typeof p.size!=='number'||p.size<.60||p.size>1.65||!Number.isInteger(p.size*20))return false;
    // An alternate pattern can still have a previous drawing saved for editing.
    if(!has(p,'paint'))return p.pattern!=='paint';
    if(!list(p.paint,limits.strokes)||(!p.paint.length&&p.pattern==='paint'))return false;
    let points=0;
    for(const stroke of p.paint){
      if(!record(stroke,['pen','weight','points'])||!(stroke.pen==='eraser'||color(stroke.pen))
        ||![6,15].includes(stroke.weight)||!list(stroke.points,limits.points-points)
        ||!stroke.points.length)return false;
      points+=stroke.points.length;
      if(points>budget.left)return false;
      for(const point of stroke.points){
        if(!list(point,2)||point.length!==2||!coord(point[0])||!coord(point[1]))return false;
      }
    }
    budget.left-=points;
    return true;
  }
  const validPiece=(slot,p)=>checkPiece(slot,p,{left:limits.points});
  function checkDesign(data,budget){
    return record(data,slots)&&slots.every(k=>checkPiece(k,data[k],budget));
  }
  const validDesign=data=>checkDesign(data,{left:4*limits.points});
  function copyDesign(raw,budget){
    // Catalog entries carry display metadata such as title and tint. Copy
    // only the four slots, with no shared nested arrays or preview images.
    if(!raw||typeof raw!=='object'||Object.getPrototypeOf(raw)!==Object.prototype
      ||['__proto__','prototype','constructor'].some(k=>has(raw,k))
      ||!slots.every(k=>field(raw,k)&&checkPiece(k,raw[k],budget)))return null;
    const out={};
    for(const slot of slots){
      const {id,color,accent,pattern,size}=raw[slot];
      out[slot]={id,color,accent,pattern,size};
      if(has(raw[slot],'paint'))out[slot].paint=raw[slot].paint.map(({pen,weight,points})=>({
        pen,weight,points:points.map(([x,y])=>[x,y])
      }));
    }
    return out;
  }
  const design=raw=>copyDesign(raw,{left:4*limits.points});
  function valid(data){
    if(!record(data,['pieces','sets'])||!list(data.pieces,limits.pieces)||!list(data.sets,limits.sets))return false;
    const budget={left:limits.totalPoints};
    return data.pieces.every(p=>record(p,['name','slot','piece'])&&validName(p.name)&&checkPiece(p.slot,p.piece,budget))
      &&data.sets.every(s=>record(s,['name','design'])&&validName(s.name)&&checkDesign(s.design,budget));
  }
  function fromPreview(raw){
    if(typeof raw!=='string'||raw.length>6*1024*1024)return null;
    try{
      const entries=JSON.parse(raw),closet=empty(),budget={left:limits.totalPoints};
      if(!list(entries,limits.sets))return null;
      for(const entry of entries){
        if(!record(entry,['title','look'],['pic'])||!validName(entry.title)
          ||(has(entry,'pic')&&typeof entry.pic!=='string'))return null;
        const look=copyDesign(entry.look,budget);
        if(!look)return null;
        closet.sets.push({name:entry.title,design:look});
      }
      return closet;
    }catch{return null}
  }
  const api={limits,empty,validName,validPiece,validDesign,design,valid,fromPreview};
  if(node)module.exports=api;
  else root.XiaomanCloset=api;
})(globalThis);
