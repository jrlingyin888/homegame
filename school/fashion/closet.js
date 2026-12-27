// Portable wardrobe data contains only sewing instructions and vector strokes.
// Rendered thumbnails belong to the current browser, never to a town backup.
(function(root){
  'use strict';
  const node=typeof module==='object'&&module.exports;
  const {groups,accessory,extraKeys}=node?require('./catalog.js'):root.Catalog;
  const limits=Object.freeze({pieces:60,sets:72,name:12,strokes:128,points:4096,totalPoints:65536,
    previewBags:500,previewBytes:13*1024*1024});
  const slots=['hair','top','bottom','shoes'];
  const parts=slots.concat(extraKeys),optional=extraKeys.concat('bag');
  const ids=Object.fromEntries(parts.map(slot=>[slot,new Set(
    (slot==='bottom'?['pants','skirt']:[slot]).flatMap(k=>Object.keys((accessory[k]||groups[k])[1]))
  )]));
  ids.scarf.add('pearl').add('pendant');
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
    if(!parts.includes(slot)||!record(p,['id','color','accent','pattern','size'],['paint'])
      ||!ids[slot].has(p.id)||!patterns.has(p.pattern)||!color(p.color)||!color(p.accent)
      ||typeof p.size!=='number'||p.size<.60||p.size>1.65||!Number.isInteger(p.size*20))return false;
    if(extraKeys.includes(slot))return p.pattern==='plain'&&p.size===1&&!has(p,'paint');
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
  const bagKeys=['name','art','palette','shape','charm','color','accent','trim'];
  function checkBag(b){
    // The original schoolbag studio accepted names such as "<3". Use its
    // own canonical spelling instead of changing names on an existing bag.
    if(!record(b,bagKeys,['drawing'])||typeof b.name!=='string'||b.name.length>20
      ||typeof b.art!=='string')return false;
    // Reject accessors and sparse arrays before asking the bag editor to
    // validate its own crayon, stamp, stroke and point limits.
    if(has(b,'drawing')){
      if(!list(b.drawing,160))return false;
      let remaining=3500;
      for(const stroke of b.drawing){
        if(!list(stroke,2+2*remaining)||stroke.length<4||stroke.length%2!==0)return false;
        remaining-=stroke.length/2-1;
      }
    }
    try{
      const shelf=node?require('../shelf.js'):root.Shelf;
      const canonical=shelf.clean(b);
      return bagKeys.every(k=>b[k]===canonical[k]);
    }catch{return false}
  }
  function copyBag(b){
    const out=Object.fromEntries(bagKeys.map(k=>[k,b[k]]));
    if(has(b,'drawing'))out.drawing=b.drawing.map(stroke=>stroke.slice());
    return out;
  }
  function checkDesign(data,budget,metadata=[]){
    if(!record(data,slots,optional.concat(metadata)))return false;
    for(const slot of parts){
      if(extraKeys.includes(slot)&&(!has(data,slot)||data[slot]===null))continue;
      if(!checkPiece(slot,data[slot],budget))return false;
    }
    return !has(data,'bag')||data.bag===null||checkBag(data.bag);
  }
  const validDesign=data=>checkDesign(data,{left:4*limits.points});
  function copyPiece({id,color,accent,pattern,size,paint}){
    const out={id,color,accent,pattern,size};
    if(paint)out.paint=paint.map(({pen,weight,points})=>({pen,weight,points:points.map(([x,y])=>[x,y])}));
    return out;
  }
  function copyDesign(raw,budget,metadata=[]){
    if(!checkDesign(raw,budget,metadata))return null;
    const out={};
    for(const slot of parts)if(has(raw,slot)&&raw[slot])out[slot]=copyPiece(raw[slot]);
    // An absent bag follows the school collection. A saved null deliberately
    // leaves it at home. Named bags own a snapshot independent of that shelf.
    if(has(raw,'bag'))out.bag=raw.bag===null?null:copyBag(raw.bag);
    return out;
  }
  const labels=['title','tint','ink','pic'];
  const design=raw=>copyDesign(raw,{left:4*limits.points},labels);
  function valid(data){
    if(!record(data,['pieces','sets'])||!list(data.pieces,limits.pieces)||!list(data.sets,limits.sets))return false;
    const budget={left:limits.totalPoints};
    return data.pieces.every(p=>record(p,['name','slot','piece'])&&validName(p.name)&&checkPiece(p.slot,p.piece,budget))
      &&data.sets.every(s=>record(s,['name','design'])&&validName(s.name)&&checkDesign(s.design,budget));
  }
  function preview(raw){
    if(typeof raw!=='string'||raw.length>limits.previewBytes)return null;
    try{
      const bytes=raw.trimStart().startsWith('[')?6*1024*1024:limits.previewBytes;
      if(raw.length>bytes||raw.length>bytes/3&&new TextEncoder().encode(raw).length>bytes)return null;
      const payload=JSON.parse(raw),closet=empty(),bags=[],budget={left:limits.totalPoints};
      const legacy=Array.isArray(payload);
      if(!legacy){
        if(!record(payload,['format','data'])||payload.format!=='xiaoman.preview.accessories.v1'
          ||!record(payload.data,['bags','pieces','sets'])||!list(payload.data.bags,limits.previewBags)
          ||!list(payload.data.pieces,limits.pieces))return null;
        for(const bag of payload.data.bags){
          if(!checkBag(bag))return null;
          bags.push(copyBag(bag));
        }
        for(const row of payload.data.pieces){
          if(!record(row,['name','slot','piece'])||!validName(row.name)||!checkPiece(row.slot,row.piece,budget))return null;
          closet.pieces.push({name:row.name,slot:row.slot,piece:copyPiece(row.piece)});
        }
      }
      const entries=legacy?payload:payload.data.sets,key=legacy?'title':'name';
      if(!list(entries,limits.sets))return null;
      for(const entry of entries){
        if(!record(entry,[key,'look'],legacy?['pic']:[])||!validName(entry[key])
          ||(has(entry,'pic')&&typeof entry.pic!=='string'))return null;
        const look=copyDesign(entry.look,budget,legacy?labels:[]);
        if(!look)return null;
        closet.sets.push({name:entry[key],design:look});
      }
      return {closet,bags};
    }catch{return null}
  }
  const fromPreview=raw=>preview(raw)?.closet??null;
  const api={limits,empty,validName,validPiece,validDesign,design,valid,fromPreview,preview};
  if(node)module.exports=api;
  else root.XiaomanCloset=api;
})(globalThis);
