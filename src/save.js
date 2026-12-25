(function(g){'use strict';
/* Rock-solid saves: dual-slot A/B, checksum, schema, journal, quarantine,
   manual slots, export/import, migration. Storage injectable for tests. */
const SCHEMA=2,PREFIX='ninthbell.';
function checksum(str){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);
 h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
 h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
 return(4294967296*(2097151&h2)+(h1>>>0)).toString(16).padStart(14,'0');}
function envelope(state,undo){const payload=JSON.stringify({schema:SCHEMA,state,undo:undo||[]});
 return JSON.stringify({schema:SCHEMA,savedAt:new Date().toISOString(),checksum:checksum(payload),payload});}
function migrate(state,from){const s=JSON.parse(JSON.stringify(state));
 if(from<2){s.schema=2;s.journal=s.journal||[];s.hintsUsed=s.hintsUsed||{};s.discoveries=s.discoveries||{};
  s.letters=s.letters||{};s.kindness=s.kindness||{};s.trust=s.trust||0;s.objective=s.objective||'Find the nine treasures';
  s.lastAction=s.lastAction||'resumed an older save';}
 return s;}
function parseEnvelope(raw){if(!raw)return{ok:false,reason:'empty'};
 let env;try{env=JSON.parse(raw);}catch(e){return{ok:false,reason:'unparseable'};}
 if(!env||typeof env.payload!=='string'||!env.checksum)return{ok:false,reason:'malformed'};
 if(checksum(env.payload)!==env.checksum)return{ok:false,reason:'checksum'};
 let inner;try{inner=JSON.parse(env.payload);}catch(e){return{ok:false,reason:'payload-unparseable'};}
 if(!inner.state||!inner.state.room)return{ok:false,reason:'no-state'};
 return{ok:true,state:migrate(inner.state,inner.schema||1),undo:inner.undo||[],savedAt:env.savedAt,schema:inner.schema};}
function MemoryStorage(){this.m={};}
MemoryStorage.prototype.getItem=function(k){return k in this.m?this.m[k]:null;};
MemoryStorage.prototype.setItem=function(k,v){this.m[k]=String(v);};
MemoryStorage.prototype.removeItem=function(k){delete this.m[k];};
function SaveSystem(storage){this.s=storage||(typeof localStorage!=='undefined'?localStorage:new MemoryStorage());}
SaveSystem.prototype.key=function(slot){return PREFIX+'save.'+slot;};
SaveSystem.prototype.pointer=function(){return this.s.getItem(PREFIX+'pointer')==='B'?'B':'A';};
/* Write to INACTIVE slot, verify readback, only then flip pointer.
   A crash mid-write leaves the previous slot intact and pointed to. */
SaveSystem.prototype.autosave=function(state,undo){
 const cur=this.pointer(),next=cur==='A'?'B':'A';
 const raw=envelope(state,undo);
 this.s.setItem(this.key(next),raw);
 const back=parseEnvelope(this.s.getItem(this.key(next)));
 if(!back.ok)throw new Error('autosave verify failed: '+back.reason);
 this.s.setItem(PREFIX+'pointer',next);
 return{slot:next,savedAt:back.savedAt};};
SaveSystem.prototype.quarantine=function(slot,raw,reason){
 try{this.s.setItem(PREFIX+'quarantine.'+slot+'.'+Date.now(),JSON.stringify({reason,raw}));}catch(e){}
 this.s.removeItem(this.key(slot));};
/* Boot: try pointed slot; on corruption quarantine it (never overwrite the
   other) and fall back to the older slot. */
SaveSystem.prototype.load=function(){
 const cur=this.pointer(),other=cur==='A'?'B':'A';
 for(const slot of[cur,other]){const raw=this.s.getItem(this.key(slot));
  if(!raw)continue;const r=parseEnvelope(raw);
  if(r.ok)return{state:r.state,undo:r.undo,slot,recovered:slot!==cur,savedAt:r.savedAt};
  this.quarantine(slot,raw,r.reason);}
 return null;};
SaveSystem.prototype.saveManual=function(n,state,undo){
 const raw=envelope(state,undo);this.s.setItem(PREFIX+'manual.'+n,raw);
 const back=parseEnvelope(this.s.getItem(PREFIX+'manual.'+n));
 if(!back.ok)throw new Error('manual save verify failed');return{savedAt:back.savedAt};};
SaveSystem.prototype.loadManual=function(n){const raw=this.s.getItem(PREFIX+'manual.'+n);
 if(!raw)return null;const r=parseEnvelope(raw);
 if(!r.ok){this.quarantine('manual'+n,raw,r.reason);return null;}
 return{state:r.state,undo:r.undo,savedAt:r.savedAt};};
SaveSystem.prototype.manualInfo=function(n){const raw=this.s.getItem(PREFIX+'manual.'+n);
 if(!raw)return null;const r=parseEnvelope(raw);return r.ok?{savedAt:r.savedAt,room:r.state.room,turns:r.state.turns}:null;};
SaveSystem.prototype.exportSave=function(state,undo){return envelope(state,undo);};
SaveSystem.prototype.importSave=function(raw){const r=parseEnvelope(typeof raw==='string'?raw.trim():raw);
 if(!r.ok)throw new Error('import rejected: '+r.reason);return{state:r.state,undo:r.undo};};
g.NB_SAVE={SaveSystem,MemoryStorage,checksum,envelope,parseEnvelope,migrate,SCHEMA};
if(typeof module!=='undefined')module.exports=g.NB_SAVE;
})(typeof window!=='undefined'?window:globalThis);
