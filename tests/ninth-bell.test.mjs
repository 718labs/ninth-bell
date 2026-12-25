import test from 'node:test';import assert from 'node:assert';
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const E=require('../src/engine.js'),C=require('../src/content.js'),S=require('../src/save.js');
function goto(s,target){ // BFS respecting locks; wait out tide blocks
 for(let guard=0;guard<200&&s.room!==target;guard++){
  const prev={[s.room]:null},q=[s.room];let found=false;
  while(q.length){const cur=q.shift();if(cur===target){found=true;break;}
   for(const e of E.exitsFor(cur)){if(e.opts.lock&&!s.flags[e.opts.lock])continue;
    if(!(e.to in prev)){prev[e.to]=cur;q.push(e.to);}}}
  if(!found)throw new Error('no path '+s.room+' -> '+target);
  const path=[];let cur=target;while(cur&&cur!==s.room){path.unshift(cur);cur=prev[cur];}
  const before=s.room;s=E.act(s,{type:'move',to:path[0]}).state;
  if(s.room===before)s=E.act(s,{type:'wait'}).state;}
 assert.equal(s.room,target);return s;}
const doA=(s,type,id)=>E.act(s,{type,id}).state;
test('32 rooms, 9 treasures, all rooms reachable in graph',()=>{
 assert.equal(Object.keys(C.rooms).length,32);assert.equal(C.treasures.length,9);
 const seen=new Set(['jetty']),q=['jetty'];
 while(q.length){const cur=q.shift();for(const e of E.exitsFor(cur))if(!seen.has(e.to)){seen.add(e.to);q.push(e.to);}}
 assert.equal(seen.size,32);});
test('full walkthrough: nine treasures, nine letters, Tenth Bell ending',()=>{
 let s=E.newState();
 s=goto(s,'causeway');s=doA(s,'take','letter-1');
 s=goto(s,'boathouse');for(const i of['gauntlets','tar','rope','letter-2'])s=doA(s,'take',i);
 s=goto(s,'kitchen');s=doA(s,'talk','tomas');s=doA(s,'take','letter-3');s=doA(s,'take','kettle');
 s=goto(s,'tide-pools');s=doA(s,'use','anemones');s=doA(s,'take','glass-eel');
 s=goto(s,'kitchen');s=doA(s,'use','dumbwaiter');assert.equal(s.room,'ice-house');s=doA(s,'take','amber-heart');
 s=goto(s,'tide-pools');s=doA(s,'use','salt-garden');
 s=goto(s,'pantry');s=doA(s,'take','salt-sack');s=doA(s,'use','scale');
 s=goto(s,'vault');s=doA(s,'take','salt-crown');
 s=goto(s,'sluice');s=doA(s,'use','red-wheel');assert.ok(s.flags['pell-freed']);
 s=goto(s,'library');s=doA(s,'examine','tide-tables');s=doA(s,'examine','practice-sheet');
 s=doA(s,'use','tide-tables');s=doA(s,'take','astrolabe');s=doA(s,'take','letter-4');
 s=goto(s,'chapel');s=doA(s,'examine','inscription');s=doA(s,'use','inscription');s=doA(s,'take','candle-wax');
 s=goto(s,'crypt');s=doA(s,'take','widows-pearl');s=doA(s,'take','letter-7');
 s=goto(s,'bedchamber');s=doA(s,'take','copy-mirror');s=doA(s,'take','letter-6');
 s=goto(s,'solar');s=doA(s,'take','letter-5');
 s=goto(s,'chapel');s=doA(s,'use','candle-wax');s=doA(s,'take','mirror');
 s=goto(s,'gatehouse');s=doA(s,'take','workshop-key');
 s=goto(s,'workshop');s=doA(s,'take','wrench');
 s=goto(s,'roof');s=doA(s,'use','tar');s=doA(s,'take','iron-rose');
 s=goto(s,'gallery');s=doA(s,'examine','ancestors');assert.ok(s.flags['study-revealed']);
 s=goto(s,'study');s=doA(s,'take','singing-key');s=doA(s,'take','letter-8');
 s=goto(s,'kitchen');s=doA(s,'use','biscuit');
 assert.equal(E.treasuresHeld(s).length,8);
 s=goto(s,'belfry');s=doA(s,'talk','bell-ringer');s=doA(s,'take','ninth-tongue');s=doA(s,'take','letter-9');
 assert.equal(E.treasuresHeld(s).length,9);assert.equal(Object.keys(s.letters).length,9);
 assert.ok(s.trust>=3,'trust '+s.trust);
 const r=E.act(s,{type:'ending',id:'tenth'});assert.equal(r.state.ended,'The Tenth Bell');
 assert.ok(r.state.score>=111);});
test('alternate solutions exist for treasures',()=>{
 let s=E.newState(); // eel via cistern at high tide
 s.room='cistern';s.tide='high';s=doA(s,'take','glass-eel');assert.ok(s.inventory.includes('glass-eel'));
 s=E.newState();s.room='vault';s.flags['vault-flooded']=true;s=doA(s,'take','salt-crown');assert.ok(s.inventory.includes('salt-crown'));
 s=E.newState();s.trust=3;s.room='solar';s=doA(s,'talk','maud');assert.ok(s.flags['mirror-free']);
 s=E.newState();s.inventory=['scraps'];s.room='kitchen';s=doA(s,'use','biscuit');assert.ok(s.flags['grille-open']);
 s=E.newState();s.inventory=['tar','hacksaw'];s.room='roof';s=doA(s,'use','tar');s=doA(s,'take','iron-rose');assert.ok(s.inventory.includes('iron-rose'));
 s=E.newState();s.inventory=['kettle'];s.room='cellar';s=doA(s,'use','breathing-door');assert.ok(s.flags['ice-open']);
 s=E.newState();s.room='roof';s=doA(s,'move',undefined); // flue link exists
 assert.ok(E.exitsFor('roof').some(e=>e.to==='study'));});
test('endings: leave early, honest thief, guild, keeper',()=>{
 let s=E.newState();assert.equal(E.act(s,{type:'ending',id:'leave'}).state.ended,"The Ferryman's Price");
 s.kindness={a:1,b:1,c:1};assert.equal(E.act(s,{type:'ending',id:'leave'}).state.ended,'The Honest Thief');
 s=E.newState();s.inventory=[...C.treasures];
 assert.equal(E.act(s,{type:'ending',id:'leave'}).state.ended,'Guild');
 assert.equal(E.act(s,{type:'ending',id:'stay'}).state.ended,'Keeper');});
test('parser and hints',()=>{const s=E.newState();
 assert.deepEqual(E.parse(s,'north'),{type:'move',dir:'north'});
 assert.equal(E.parse(s,'take eel').id,'glass-eel');
 const r=E.act(s,{type:'hint'});assert.match(r.text,/tier 1/);});
test('save: dual-slot autosave, crash mid-write keeps previous',()=>{
 const store=new S.MemoryStorage(),sys=new S.SaveSystem(store);
 let s=E.newState();sys.autosave(s,[]);
 s=E.act(s,{type:'move',dir:'east'}).state;sys.autosave(s,[]);
 assert.equal(sys.load().state.room,'causeway');
 // simulate crash: corrupt the pointed (newest) slot
 const ptr=store.getItem('ninthbell.pointer');
 store.setItem('ninthbell.save.'+ptr,'{"torn write');
 const recovered=sys.load();
 assert.equal(recovered.state.room,'jetty');assert.equal(recovered.recovered,true);
 // corrupt copy quarantined, not overwritten; good slot intact
 assert.ok(Object.keys(store.m).some(k=>k.includes('quarantine')));
 assert.equal(sys.load().state.room,'jetty');});
test('save: checksum tamper rejected, export/import roundtrip',()=>{
 const sys=new S.SaveSystem(new S.MemoryStorage());
 let s=E.newState();s.room='library';s.inventory=['astrolabe'];
 const raw=sys.exportSave(s,[E.newState()]);
 const back=sys.importSave(raw);assert.equal(back.state.room,'library');assert.equal(back.undo.length,1);
 const tampered=raw.replace('library','vault!!');
 assert.throws(()=>sys.importSave(tampered),/checksum/);
 assert.throws(()=>sys.importSave('not json'),/rejected/);});
test('save: manual slots and v1 migration',()=>{
 const store=new S.MemoryStorage(),sys=new S.SaveSystem(store);
 let s=E.newState();s.room='roof';sys.saveManual(2,s,[]);
 assert.equal(sys.loadManual(2).state.room,'roof');
 assert.equal(sys.manualInfo(2).room,'roof');assert.equal(sys.loadManual(1),null);
 const v1={schema:1,state:{room:'chapel',inventory:[],flags:{},tide:'low',bell:2,turns:9,score:0},undo:[]};
 const payload=JSON.stringify(v1);
 const env=JSON.stringify({schema:1,savedAt:new Date().toISOString(),checksum:S.checksum(payload),payload});
 const migrated=sys.importSave(env);
 assert.equal(migrated.state.schema,2);assert.ok(Array.isArray(migrated.state.journal));
 assert.equal(migrated.state.room,'chapel');});
test('save: journal capped, recap generated',()=>{
 let s=E.newState();for(let i=0;i<60;i++)s=E.act(s,{type:'look'}).state;
 assert.ok(s.journal.length<=50);assert.match(E.recap(s),/Last time/);});
