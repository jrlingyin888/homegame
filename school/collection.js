// Town snapshots and the standalone bag designer share the same collection.
// Only the portable envelope gets an extra field. Old town saves stay playable.
(function(root){
  'use strict';
  const Shelf=typeof module==='object'?require('./shelf.js'):root.Shelf;

  function decode(data,standalone=false){
    // Shelf.read is deliberately forgiving on startup. A file import must instead
    // reject invalid fields before either of the player's save slots is changed.
    if(standalone)data={day:1,selected:0,packed:[],...data};
    if(!data||data.version!==Shelf.version||!Array.isArray(data.custom)
      ||!Number.isSafeInteger(data.day)||data.day<1
      ||!Number.isInteger(data.selected)||data.selected<0||data.selected>=Shelf.fixed+data.custom.length
      ||!Array.isArray(data.packed)||data.packed.length>32
      ||!data.packed.every(id=>typeof id==='string'&&/^[a-z][a-zA-Z0-9_-]{0,31}$/.test(id)))
      throw Error('无法读取书包屋的存档');
    return Shelf.importFile(JSON.stringify(data));
  }

  function mergeStores(current,from){
    const bags=new Map(current.bags.map(bag=>[Shelf.key(bag),bag]));
    for(const bag of from.bags)bags.set(Shelf.key(bag),bag);
    if(bags.size>Shelf.fixed+5000)throw Error('书包款式太多');
    const merged={...current,bags:[...bags.values()]};
    Shelf.keep(merged,from.bags[from.selected]);
    if(from.day>=current.day){merged.day=from.day;merged.packed=from.packed}
    return merged;
  }

  function create({game=root.YardRules,key='xiaoman.courtyard.2d.v1',storage}={}){
    // Accessing the localStorage property itself can throw for some file URLs.
    const slots=()=>storage||root.localStorage;
    let saved=null,current=Shelf.read();
    function sync(){
      try{
        const value=slots().getItem(Shelf.version);
        if(value===saved)return false;
        const next=value===null?Shelf.read():decode(JSON.parse(value),true);
        current=next;saved=value;
        return true;
      }catch{return false}
    }
    sync();
    const raw=()=>Shelf.encode(current);
    const store=()=>Shelf.importFile(raw());
    const bag=()=>current.bags[current.selected];

    function write(value){
      try{
        // Studio edits remain exportable from memory even when storage is full.
        current=decode(JSON.parse(typeof value==='string'?value:Shelf.encode(value)));
        const next=raw();
        slots().setItem(Shelf.version,next);
        saved=next;
        return true;
      }catch{return false}
    }

    function exportSave(state){
      sync();
      return JSON.stringify({...JSON.parse(game.exportSave(state)),school:JSON.parse(raw())});
    }

    function parse(text){
      try{
        if(typeof text!=='string'||text.length>13*1024*1024)return null;
        const data=JSON.parse(text);
        if(data.version===Shelf.version&&!Object.hasOwn(data,'format')){
          return {state:null,school:decode(data,true)};
        }
        const state=game.importSave(text);
        if(!state)return null;
        const school=Object.hasOwn(data,'school')?decode(data.school):null;
        return {state,school};
      }catch{return null}
    }

    function apply(pending){
      try{
        const {state,school}=pending;
        if(!state&&!school)return false;
        if(state&&!game.importSave(game.exportSave(state),state.tick))return false;
        if(!state)sync();
        const updated=school&&!state?mergeStores(current,school):school;
        const next=updated&&decode(JSON.parse(Shelf.encode(updated)));
        const town=state&&JSON.stringify(state),encoded=next&&Shelf.encode(next);
        const cache=slots(),previous=next&&cache.getItem(Shelf.version);
        // A single setItem is atomic. If the second write fails, restore the
        // first slot, including the case where it did not yet exist.
        if(next)cache.setItem(Shelf.version,encoded);
        try{if(state)cache.setItem(key,town)}
        catch{
          if(next){
            if(previous===null)cache.removeItem(Shelf.version);
            else cache.setItem(Shelf.version,previous);
          }
          return false;
        }
        if(next){current=next;saved=encoded}
        return true;
      }catch{return false}
    }

    // Save both shelves together. An outfit can bring back a bag that was
    // removed from the rack; it must never reset the day or unpack anything.
    function fit(state,additions=[],selected){
      try{
        sync();
        const next=store(),index=next.selected;
        const known=new Set(next.bags.map(Shelf.key));
        for(const item of additions){
          const bag=Shelf.clean(item),id=Shelf.key(bag);
          if(!known.has(id)){known.add(id);next.bags.push(bag)}
        }
        if(selected)Shelf.keep(next,selected);
        else next.selected=index;
        if(next.bags.length>Shelf.fixed+5000)return false;
        const school=JSON.parse(Shelf.encode(next));
        const text=JSON.stringify({...JSON.parse(game.exportSave(state)),school});
        if(new TextEncoder().encode(text).byteLength>13*1024*1024)return false;
        return apply({state,school:next});
      }catch{return false}
    }

    function merge(text){
      const pending=parse(text);
      return !!pending&&!pending.state&&apply(pending);
    }
    return {store,bag,raw,write,sync,exportSave,parse,apply,fit,merge};
  }

  if(typeof module==='object')module.exports={create};
  else root.SchoolCollection={create};
})(globalThis);
