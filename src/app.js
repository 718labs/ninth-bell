(function(){'use strict';
const E=window.NB_ENGINE,C=window.NB_CONTENT,saves=new window.NB_SAVE.SaveSystem();
let state,undoStack=[],selected=null,soundOn=false,audio=null;
const $=id=>document.getElementById(id);
const ART={shore:['#16283f','#e8b64c','🌊'],castle:['#232038','#e8b64c','🏰'],tower:['#1c2340','#f2d38a','🔔'],under:['#0e1a24','#7fd4c1','⚙️']};
function art(zone){const[bg,ac,icon]=ART[zone]||ART.castle;
 return `<svg viewBox="0 0 640 150" role="img"><rect width="640" height="150" fill="${bg}"/>
 <circle cx="540" cy="38" r="22" fill="${ac}" opacity=".85"/>
 ${[60,150,250,360,470].map((x,i)=>`<rect x="${x}" y="${70-i*6}" width="54" height="${80+i*6}" fill="#000" opacity=".35"/>
 <polygon points="${x-6},${70-i*6} ${x+27},${38-i*6} ${x+60},${70-i*6}" fill="#000" opacity=".5"/>
 <rect x="${x+20}" y="${92-i*6}" width="12" height="16" fill="${ac}" opacity=".9"/>`).join('')}
 <path d="M0 132 Q80 118 160 132 T320 132 T480 132 T640 132 V150 H0 Z" fill="${ac}" opacity=".25"/>
 <text x="24" y="46" font-size="34">${icon}</text></svg>`;}
function beep(f){if(!soundOn)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();
 const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f||660;o.type='sine';
 g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.6);
 o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.65);}catch(e){}}
function persist(){try{const r=saves.autosave(state,undoStack.slice(-30));
 $('saveStatus').textContent='Autosaved '+new Date(r.savedAt).toLocaleTimeString()+' (slot '+r.slot+', checksum verified). Crash-safe: the other slot still holds your previous step.';
 }catch(e){$('saveStatus').textContent='Autosave failed: '+e.message+' — export a save code below to be safe.';}}
function render(text){
 const room=C.rooms[state.room];$('art').innerHTML=art(room.zone);
 $('status').textContent=room.name+' · Tide: '+state.tide+' · Bell '+state.bell+' · Treasures '+E.treasuresHeld(state).length+'/9 · Letters '+Object.keys(state.letters).length+'/9 · Score '+state.score;
 if(text)$('text').textContent=text;
 const here=Object.values(C.objects).filter(o=>o.room===state.room&&!state.inventory.includes(o.id));
 $('objects').innerHTML=here.map(o=>`<button data-obj="${o.id}">${o.treasure?'✦ ':''}${o.name}</button>`).join('')||'<span>No loose objects here.</span>';
 document.querySelectorAll('[data-obj]').forEach(b=>b.onclick=()=>{selected=b.dataset.obj;renderVerbs();doAction({type:'examine',id:selected});});
 renderVerbs();
 $('exits').innerHTML=E.exitsFor(state.room).map(e=>`<button data-dir="${e.dir}">${e.dir} → ${C.rooms[e.to].name}${e.opts.tide?' 🌊':''}</button>`).join('');
 document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>doAction({type:'move',dir:b.dataset.dir}));
 renderManual();
}
function renderVerbs(){const v=[];
 if(selected&&C.objects[selected]){const o=C.objects[selected];
  v.push(['examine','Examine'],['take','Take'],['talk','Talk'],['use','Use']);
  $('verbs').innerHTML='<span>'+o.name+':</span>'+v.map(x=>`<button data-verb="${x[0]}">${x[1]}</button>`).join('');
  document.querySelectorAll('[data-verb]').forEach(b=>b.onclick=()=>doAction({type:b.dataset.verb,id:selected}));
 }else $('verbs').innerHTML='<span>Tap a thing above, or an exit below.</span>';
 if(state.room==='belfry'&&state.inventory.includes('ninth-tongue'))
  $('verbs').innerHTML+='<button data-end="leave">Leave with the nine</button><button data-end="stay">Stay as Keeper</button><button data-end="tenth">Ring the Tenth Bell</button>';
 if(state.room==='jetty')$('verbs').innerHTML+='<button data-end="leave">Ring jetty bell &amp; leave</button>';
 document.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>doAction({type:'ending',id:b.dataset.end}));}
function doAction(action){undoStack.push(JSON.parse(JSON.stringify(state)));if(undoStack.length>30)undoStack.shift();
 const r=E.act(state,action);state=r.state;persist();render(r.text);beep(action.type==='move'?520:660);
 if(state.ended)showPanel('Ending: '+state.ended+'\nScore '+state.score+' — '+E.rank(state.score)+'\nTreasures '+E.treasuresHeld(state).length+'/9 · Letters '+Object.keys(state.letters).length+'/9 · Discoveries '+Object.keys(state.discoveries).length+'\nUndo to try another ending, or restart.');}
function showPanel(t){const p=$('panel');p.hidden=false;p.textContent=t;}
function renderManual(){$('manualBar').innerHTML=[1,2,3].map(n=>{const info=saves.manualInfo(n);
 return `<button data-save="${n}">Save ${n}</button><button data-load="${n}" ${info?'':'disabled'}>Load ${n}${info?' ('+C.rooms[info.room].name+')':''}</button>`;}).join('');
 document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{saves.saveManual(+b.dataset.save,state,undoStack);render();showPanel('Saved to slot '+b.dataset.save+'.');});
 document.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{const r=saves.loadManual(+b.dataset.load);
  if(r){state=r.state;undoStack=r.undo||[];persist();render(E.recap(state)+'\n\n'+C.rooms[state.room].desc);}});}
// boot with crash recovery
const loaded=saves.load();
if(loaded){state=loaded.state;undoStack=loaded.undo||[];
 render((loaded.recovered?'Recovered from the backup save slot — the newest copy was damaged and has been quarantined, not overwritten.\n\n':'')+E.recap(state)+'\n\n'+C.rooms[state.room].name+'\n'+C.rooms[state.room].desc);
 $('recap').hidden=false;$('recap').textContent=E.recap(state);
}else{state=E.newState();persist();
 render('The ferryman rows the way other men keep secrets: steadily, and without looking at you.\n\n"Guild?" he says, halfway across.\n\n"Candidate," you say.\n\n"Ah." The island grows. The castle does not look defended. It looks kept — windows lit, chimneys smoking, laundry on the garden wall. Above the roof, a bell hangs in a tower, and the bell, you would swear, is listening.\n\n"Nine treasures," the ferryman says. "Before the ninth bell. I\'ll be here at dawn. Mind the tide. Mind the keeper. Mind—" he considers, "—the cat."\n\n'+C.rooms.jetty.desc);}
$('cmdForm').onsubmit=e=>{e.preventDefault();const v=$('cmd').value;$('cmd').value='';if(v.trim())doAction(E.parse(state,v));};
$('hintBtn').onclick=()=>doAction({type:'hint'});
$('invBtn').onclick=()=>doAction({type:'inventory'});
$('waitBtn').onclick=()=>doAction({type:'wait'});
$('undoBtn').onclick=()=>{if(!undoStack.length){showPanel('Nothing to undo.');return;}
 state=undoStack.pop();persist();render('Undone. '+E.recap(state)+'\n\n'+C.rooms[state.room].desc);};
$('mapBtn').onclick=()=>{const lines=Object.values(C.rooms).map(r=>(state.visited[r.id]?(r.id===state.room?'▶ ':'✓ ')+r.name:'· ???'));
 showPanel('Map — places you have been ('+Object.keys(state.visited).length+'/32):\n'+lines.join('\n'));};
$('journalBtn').onclick=()=>{const letters=Object.keys(state.letters).map(id=>C.objects[id].examine).join('\n');
 showPanel('Journal\nScore '+state.score+' — '+E.rank(state.score)+'\nObjective: '+state.objective+'\nTrust '+state.trust+' · Kindnesses '+Object.keys(state.kindness).length+' · Discoveries '+Object.keys(state.discoveries).length+'\n\nLetters:\n'+(letters||'None yet. They are where the treasures are.')+'\n\nRecent actions:\n'+(state.journal||[]).slice(-8).map(j=>'· '+j.action.type+' in '+C.rooms[j.room].name).join('\n'));};
$('soundBtn').onclick=()=>{soundOn=!soundOn;$('soundBtn').textContent='Sound: '+(soundOn?'on':'off');beep(880);};
$('themeBtn').onclick=()=>document.body.classList.toggle('light');
$('exportBtn').onclick=()=>{const raw=saves.exportSave(state,undoStack);$('saveCode').value=raw;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
 a.download='ninth-bell-save.json';a.click();};
$('copyBtn').onclick=async()=>{const raw=saves.exportSave(state,undoStack);$('saveCode').value=raw;
 try{await navigator.clipboard.writeText(raw);showPanel('Save code copied.');}catch(e){$('saveCode').select();}};
function importRaw(raw){try{const r=saves.importSave(raw);state=r.state;undoStack=r.undo||[];persist();
 render('Save imported and checksum-verified.\n\n'+E.recap(state)+'\n\n'+C.rooms[state.room].desc);}
 catch(e){showPanel('Import rejected: '+e.message+'. Your current game was not touched.');}}
$('pasteBtn').onclick=()=>importRaw($('saveCode').value);
$('importFile').onchange=e=>{const f=e.target.files[0];if(f)f.text().then(importRaw);};
$('restartBtn').onclick=()=>{if(confirm('Restart the story? Manual saves and exported codes still work.')){
 undoStack.push(JSON.parse(JSON.stringify(state)));state=E.newState();persist();render(C.rooms.jetty.desc);}};
window.addEventListener('beforeunload',()=>{try{saves.autosave(state,undoStack.slice(-30));}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)try{saves.autosave(state,undoStack.slice(-30));}catch(e){}});
})();
