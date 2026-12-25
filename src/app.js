(function(){'use strict';
const E=window.NB_ENGINE,C=window.NB_CONTENT,saves=new window.NB_SAVE.SaveSystem();
let state,undoStack=[],selected=null,soundOn=false,audio=null,lastRoomShown=null;
const $=id=>document.getElementById(id);
const ART={shore:['#16283f','#e8b64c','🌊'],castle:['#232038','#e8b64c','🏰'],tower:['#1c2340','#f2d38a','🔔'],under:['#0e1a24','#7fd4c1','⚙️']};
function art(zone){const[bg,ac,icon]=ART[zone]||ART.castle;
 return `<svg viewBox="0 0 640 150" preserveAspectRatio="xMidYMid slice" role="img"><rect width="640" height="150" fill="${bg}"/>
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
function persist(){try{saves.autosave(state,undoStack.slice(-30));}catch(e){}}
/* Boot narration is composed exactly once: a new game gets the opening
   plus the jetty description (which no longer retells the opening), a
   returning game gets the recap alone — never recap plus room text. */
const OPENING='The ferryman rows the way other men keep secrets: steadily, and without looking at you.\n\n"Guild?" he says, halfway across.\n\n"Candidate," you say.\n\n"Ah." The island grows. The castle does not look defended. It looks kept — windows lit, chimneys smoking, laundry on the garden wall. Above the roof, a bell hangs in a tower, and the bell, you would swear, is listening.\n\n"Nine treasures," the ferryman says. "Before the ninth bell. I\'ll be here at dawn. Mind the tide. Mind the keeper. Mind—" he considers, "—the cat."';
function openingText(){return OPENING+'\n\n'+C.rooms.jetty.desc;}
function resumeText(){return state.turns?E.recap(state):openingText();}
/* Transcript: results append as entries and the newest is always scrolled
   into view. The command bar never moves, so reading and acting no longer
   fight over the same scroll position. */
function scrollToLatest(){const t=$('text');
 const go=()=>{t.scrollTop=t.scrollHeight;};
 requestAnimationFrame(go);setTimeout(go,60);}
function appendEntry(text){
 const t=$('text');
 t.querySelectorAll('.entry.latest').forEach(el=>el.classList.remove('latest'));
 const div=document.createElement('div');div.className='entry latest';
 if(state.room!==lastRoomShown){lastRoomShown=state.room;
  const h=document.createElement('span');h.className='roomhead';
  h.textContent=C.rooms[state.room].name;div.appendChild(h);}
 div.appendChild(document.createTextNode(text));
 t.appendChild(div);
 while(t.children.length>120)t.removeChild(t.firstChild);
 scrollToLatest();}
function render(text){
 const room=C.rooms[state.room];$('art').innerHTML=art(room.zone);
 $('status').textContent=room.name+' · 🔔 '+state.bell+' · ✦ '+E.treasuresHeld(state).length+'/9';
 if(text)appendEntry(text);
 const here=Object.values(C.objects).filter(o=>o.room===state.room&&!state.inventory.includes(o.id));
 $('objects').innerHTML=here.map(o=>`<button data-obj="${o.id}"${o.id===selected?' class="selected"':''}>${o.treasure?'✦ ':''}${o.name}</button>`).join('')||'<span class="none">No loose objects here.</span>';
 document.querySelectorAll('[data-obj]').forEach(b=>b.onclick=()=>{selected=b.dataset.obj;render();});
 renderVerbs();
 $('exits').innerHTML=E.exitsFor(state.room).map(e=>`<button data-dir="${e.dir}">Go ${e.dir} to ${C.rooms[e.to].name}${e.opts.tide?' 🌊':''}</button>`).join('')||'<span class="none">No exits.</span>';
 document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>doAction({type:'move',dir:b.dataset.dir}));
 measureBar();
 if(text)scrollToLatest();
}
const PEOPLE=new Set(['tomas','biscuit','maud','bell-ringer','pell','gardener']);
function renderVerbs(){const box=$('verbs');let html='';
 if(selected&&C.objects[selected]){const o=C.objects[selected];
  box.classList.add('active');
  const actions=[['examine','Examine '+o.name]];
  if(o.portable)actions.push(['take','Take '+o.name]);
  if(PEOPLE.has(o.id))actions.push(['talk','Talk to '+o.name]);
  else actions.push(['use','Use '+o.name]);
  html=actions.map(x=>`<button data-verb="${x[0]}">${x[1]}</button>`).join('')+
   '<button data-clear="1" aria-label="Deselect">✕</button>';
  $('coachHint').textContent='Now tap an action for '+o.name+' — or type it below.';
 }else{box.classList.remove('active');
  html='';
  const anyHere=Object.values(C.objects).some(o=>o.room===state.room&&!state.inventory.includes(o.id));
  $('coachHint').textContent=anyHere
   ?'Tap a thing to see what you can do with it. Tap Go to move. Or type below.'
   :'Tap a Go button to move — or type a command below.';}
 if(state.room==='belfry'&&state.inventory.includes('ninth-tongue'))
  html+='<button data-end="leave">Leave with the nine</button><button data-end="stay">Stay as Keeper</button><button data-end="tenth">Ring the Tenth Bell</button>';
 if(state.room==='jetty')html+='<button data-end="leave">Ring jetty bell &amp; leave</button>';
 box.innerHTML=html;
 document.querySelectorAll('[data-verb]').forEach(b=>b.onclick=()=>doAction({type:b.dataset.verb,id:selected}));
 document.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>{selected=null;render();});
 document.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>doAction({type:'ending',id:b.dataset.end}));}
function doAction(action){undoStack.push(JSON.parse(JSON.stringify(state)));if(undoStack.length>30)undoStack.shift();
 const before=state.room;
 const r=E.act(state,action);state=r.state;
 if(state.room!==before)selected=null;
 persist();render(r.text);beep(action.type==='move'?520:660);
 if(state.ended)showPanel('Ending: '+state.ended+'\nScore '+state.score+' — '+E.rank(state.score)+'\nTreasures '+E.treasuresHeld(state).length+'/9 · Letters '+Object.keys(state.letters).length+'/9 · Discoveries '+Object.keys(state.discoveries).length+'\nUndo to try another ending, or restart.');}
function showPanel(t){$('panelText').textContent=t;$('panel').hidden=false;measureBar();}
function hidePanel(){$('panel').hidden=true;measureBar();scrollToLatest();}
function renderManual(){$('manualBar').innerHTML=[1,2,3].map(n=>{const info=saves.manualInfo(n);
 return `<button data-save="${n}">Save ${n}</button><button data-load="${n}" ${info?'':'disabled'}>Load ${n}${info?' ('+C.rooms[info.room].name+')':''}</button>`;}).join('');
 document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{saves.saveManual(+b.dataset.save,state,undoStack);renderManual();});
 document.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{const r=saves.loadManual(+b.dataset.load);
  if(r){state=r.state;undoStack=r.undo||[];selected=null;lastRoomShown=null;persist();closeMenu();
   render(resumeText());}});}
/* Keep the shell exactly the visible height, keyboard included: when the
   on-screen keyboard opens, visualViewport shrinks and the command bar
   rides up with it instead of hiding behind the keyboard. */
function measureBar(){const bar=$('commandbar');
 if(bar)document.documentElement.style.setProperty('--bar-height',bar.offsetHeight+'px');}
function fitViewport(){const vv=window.visualViewport;
 const h=vv?vv.height:window.innerHeight;
 document.documentElement.style.setProperty('--app-height',h+'px');
 measureBar();}
if(window.visualViewport){window.visualViewport.addEventListener('resize',()=>{fitViewport();scrollToLatest();});
 window.visualViewport.addEventListener('scroll',fitViewport);}
window.addEventListener('resize',fitViewport);
window.addEventListener('orientationchange',()=>setTimeout(()=>{fitViewport();scrollToLatest();},120));
fitViewport();
if(window.matchMedia('(min-width:760px)').matches)$('artWrap').open=true;
/* boot with crash recovery */
const loaded=saves.load();
if(loaded){state=loaded.state;undoStack=loaded.undo||[];
 render(resumeText());
}else{state=E.newState();persist();
 render(openingText());}
/* First-run coach: three steps, shown once, then never again. */
const COACH=[
 ['Tap a thing','The pills under “Tap a thing:” are what is in this room — a person, a treasure, a locked door. Tap one and you will see exactly what you can do with it.'],
 ['Choose an action','Actions are full sentences, like “Examine wreckage” or “Talk to Tomas the cook”. Tap one and the story answers above. The “Go:” pills move you — “Go east to The Shingle Beach”.'],
 ['Or just type','Typing works too: try “take eel”, “talk to maud”, or “go east” in the box below. Tap or type — whichever feels natural.']];
let coachAt=0;
function showCoachStep(){$('coachStep').textContent='Step '+(coachAt+1)+' of 3';
 $('coachTitle').textContent=COACH[coachAt][0];
 $('coachText').textContent=COACH[coachAt][1];
 $('coachNext').textContent=coachAt===2?'Start playing':'Next';}
function closeCoach(){$('coach').hidden=true;
 try{localStorage.setItem('ninth-bell-coach-seen','1');}catch(e){}
 scrollToLatest();}
$('coachNext').onclick=()=>{if(coachAt<2){coachAt++;showCoachStep();}else closeCoach();};
$('coachSkip').onclick=closeCoach;
try{if(!localStorage.getItem('ninth-bell-coach-seen')){showCoachStep();$('coach').hidden=false;}}catch(e){}
$('cmdForm').onsubmit=e=>{e.preventDefault();const v=$('cmd').value;$('cmd').value='';if(v.trim())doAction(E.parse(state,v));};
$('cmd').addEventListener('focus',()=>setTimeout(()=>{fitViewport();scrollToLatest();},80));
$('hintBtn').onclick=()=>doAction({type:'hint'});
$('invBtn').onclick=()=>doAction({type:'inventory'});
$('waitBtn').onclick=()=>doAction({type:'wait'});
$('undoBtn').onclick=()=>{if(!undoStack.length){showPanel('Nothing to undo.');return;}
 state=undoStack.pop();selected=null;persist();render('Undone. '+resumeText());};
$('mapBtn').onclick=()=>{const lines=Object.values(C.rooms).map(r=>(state.visited[r.id]?(r.id===state.room?'▶ ':'✓ ')+r.name:'· ???'));
 showPanel('Map — places you have been ('+Object.keys(state.visited).length+'/32):\n'+lines.join('\n'));};
$('journalBtn').onclick=()=>{const letters=Object.keys(state.letters).map(id=>C.objects[id].examine).join('\n');
 showPanel('Journal\nScore '+state.score+' — '+E.rank(state.score)+'\nObjective: '+state.objective+'\nTrust '+state.trust+' · Kindnesses '+Object.keys(state.kindness).length+' · Discoveries '+Object.keys(state.discoveries).length+'\n\nLetters:\n'+(letters||'None yet. They are where the treasures are.')+'\n\nRecent actions:\n'+(state.journal||[]).slice(-8).map(j=>'· '+j.action.type+' in '+C.rooms[j.room].name).join('\n'));};
$('panelClose').onclick=hidePanel;
$('soundBtn').onclick=()=>{soundOn=!soundOn;$('soundBtn').textContent='Sound: '+(soundOn?'on':'off');beep(880);};
$('themeBtn').onclick=()=>document.body.classList.toggle('light');
function openMenu(){renderManual();$('importError').textContent='';$('menuSheet').hidden=false;}
function closeMenu(){$('menuSheet').hidden=true;scrollToLatest();}
$('menuBtn').onclick=openMenu;
$('menuClose').onclick=closeMenu;
$('menuSheet').addEventListener('click',e=>{if(e.target===$('menuSheet'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('coach').hidden)closeCoach();closeMenu();hidePanel();}});
$('exportBtn').onclick=()=>{const raw=saves.exportSave(state,undoStack);$('saveCode').value=raw;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
 a.download='ninth-bell-save.json';a.click();};
$('copyBtn').onclick=async()=>{const raw=saves.exportSave(state,undoStack);$('saveCode').value=raw;
 try{await navigator.clipboard.writeText(raw);}catch(e){$('saveCode').select();}};
function importRaw(raw){try{const r=saves.importSave(raw);state=r.state;undoStack=r.undo||[];
 selected=null;lastRoomShown=null;persist();closeMenu();
 render(resumeText());}
 catch(e){$('importError').textContent='Import rejected: '+e.message+'.';}}
$('pasteBtn').onclick=()=>importRaw($('saveCode').value);
$('importFile').onchange=e=>{const f=e.target.files[0];if(f)f.text().then(importRaw);};
$('restartBtn').onclick=()=>{if(confirm('Restart the story?')){
 undoStack.push(JSON.parse(JSON.stringify(state)));state=E.newState();selected=null;lastRoomShown=null;
 persist();closeMenu();render(openingText());}};
window.addEventListener('beforeunload',()=>{try{saves.autosave(state,undoStack.slice(-30));}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)try{saves.autosave(state,undoStack.slice(-30));}catch(e){}});
})();
