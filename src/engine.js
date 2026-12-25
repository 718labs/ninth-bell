(function(g){'use strict';
const C=(typeof module!=='undefined'&&typeof require!=='undefined')?require('./content.js'):g.NB_CONTENT;
const OPP={north:'south',south:'north',east:'west',west:'east',up:'down',down:'up'};
function exitsFor(roomId){const out=[];for(const l of C.links){const[a,b,dir,opts]=l;
 if(a===roomId)out.push({dir,to:b,opts:opts||{}});else if(b===roomId)out.push({dir:OPP[dir],to:a,opts:opts||{}});}return out;}
function newState(){return{schema:2,room:'jetty',inventory:[],flags:{},taken:{},visited:{jetty:true},tide:'low',bell:0,turns:0,
 trust:0,kindness:{},discoveries:{},letters:{},hintsUsed:{},score:0,transcript:[],journal:[],ended:null,lastAction:'arrived at the jetty',objective:'Find a way into the castle'};}
function treasuresHeld(s){return C.treasures.filter(t=>s.inventory.includes(t));}
function computeScore(s){let n=treasuresHeld(s).length*10+Object.keys(s.letters).length*2+Object.keys(s.discoveries).length
 +Object.keys(s.kindness).length*2;for(const k in s.hintsUsed)if(s.hintsUsed[k]>=3)n-=1;return Math.max(0,n);}
function rank(score){return score>=136?'The Tenth Bell':score>=111?'Keeper':score>=71?'Guild':score>=31?'Candidate':'Person of General Interest';}
const TIDE_NEXT={low:'turning',turning:'high',high:'turning'};
function say(s,arr,text){arr.push(text);}
function discover(s,id,text,arr){if(!s.discoveries[id]){s.discoveries[id]=true;say(s,arr,'Discovery: '+text);}}
function kind(s,id,arr,text){if(!s.kindness[id]){s.kindness[id]=true;s.trust+=1;say(s,arr,text);}}
function takeTreasure(s,id,arr,text){if(!s.inventory.includes(id)){s.inventory.push(id);s.taken[id]=true;
 const n=treasuresHeld(s).length;s.bell=Math.min(8,n);s.tide=n%3===0?'low':n%3===1?'turning':'high';
 say(s,arr,text+' ('+n+' of 9 treasures. Bell '+s.bell+' rings somewhere above; the tide is now '+s.tide+'.)');
 s.objective=n>=8?'Climb to the Belfry. The bell-ringer is waiting.':'Find the remaining treasures ('+(9-n)+' to go)';
 if(n===8)say(s,arr,'The eighth bell. Above you, a rope moves. The belfry is open to you now.');}}
function has(s,id){return s.inventory.includes(id);}
function act(s0,action){
 const s=JSON.parse(JSON.stringify(s0));const out=[];s.turns++;
 const room=C.rooms[s.room];
 const done=()=>{s.score=computeScore(s);s.journal=(s.journal||[]).concat([{turn:s.turns,action,room:s.room,at:Date.now()}]).slice(-50);
   s.transcript=(s.transcript||[]).concat(out).slice(-200);return{state:s,text:out.join('\n\n')};};
 if(s.ended&&action.type!=='restart'){out.push('The story has ended ('+s.ended+'). Restart, or load a save, to walk the island again.');return done();}
 switch(action.type){
 case 'look':out.push(room.name+'\n'+room.desc);break;
 case 'move':{const ex=exitsFor(s.room).find(e=>e.dir===action.dir||e.to===action.to);
   if(!ex){out.push('No way '+ (action.dir||'there') +' from here. The castle declines to invent one.');break;}
   if(ex.opts.lock&&!s.flags[ex.opts.lock]){out.push(ex.opts.lockMsg);break;}
   if(ex.opts.tide&&!ex.opts.tide.includes(s.tide)&&ex.to==='sea-cave'){out.push('The sea has sealed the cave mouth. Wait for the tide to turn. (You can always WAIT.)');break;}
   if(ex.to==='causeway'&&s.tide==='high'){out.push('The causeway is drowned. The water is at the posts and rising with intent. Wait for the tide.');break;}
   s.room=ex.to;s.visited[ex.to]=true;s.lastAction='entered '+C.rooms[ex.to].name;
   out.push(C.rooms[ex.to].name+'\n'+C.rooms[ex.to].desc);
   if(ex.to==='sluice'&&!s.flags['pell-freed'])out.push('Pell, from the gate: "The red wheel. Slowly. Please."');
   break;}
 case 'wait':s.tide=s.tide==='high'?'turning':TIDE_NEXT[s.tide]==='turning'&&s.flags['tide-was-high']?'low':TIDE_NEXT[s.tide];
   if(s.tide==='high')s.flags['tide-was-high']=true;if(s.tide==='low')s.flags['tide-was-high']=false;
   out.push('You wait. Water negotiates with stone. The tide is now '+s.tide+'.');s.lastAction='waited for the tide';break;
 case 'examine':{const o=C.objects[action.id];if(!o){out.push('Nothing like that here.');break;}
   out.push(o.name+': '+o.examine);
   if(action.id==='widows-pearl'&&has(s,'widows-pearl'))out.push('Pearl memory — '+room.name+': '+room.pearl);
   if(action.id==='tide-tables')s.flags['seen-tables']=true;
   if(action.id==='practice-sheet')s.flags['seen-crib']=true;
   if(action.id==='inscription')s.flags['seen-verse']=true;
   if(action.id==='pedestal-gauge')s.flags['seen-gauge']=true;
   if(action.id==='signal-mirror')discover(s,'gull-ring','the gull\'s ring bears the guild mark.',out);
   if(action.id==='carved-names')discover(s,'carved-names','Pell carved his name, then scratched it out.',out);
   if(action.id==='portrait-veyr')discover(s,'portrait-back','"He asked us to. That is the worst part."',out);
   if(action.id==='ancestors'&&has(s,'mirror')){s.flags['study-revealed']=true;out.push('In the Mirror, the gallery shows a door that is not in the wall. Now it is. The study is north.');}
   break;}
 case 'take':{const o=C.objects[action.id];if(!o){out.push('Take what?');break;}
   if(has(s,action.id)){out.push('You already hold '+o.name+'.');break;}
   const altRoom=action.id==='glass-eel'&&s.room==='cistern';
   if(o.room!==s.room&&!altRoom&&!s.flags['obj-'+action.id+'-here']){out.push(o.name+' is not here.');break;}
   if(o.letter){s.inventory.push(action.id);s.letters[action.id]=true;out.push('Taken. '+o.examine);break;}
   if(o.treasure){out.push(treasureGate(s,action.id,out));break;}
   if(action.id==='workshop-key'){s.inventory.push(action.id);s.flags['workshop-open']=true;out.push('Taken. Maud will notice at the next bell. The workshop is open to you.');break;}
   if(!o.portable){out.push(o.name+' stays. It has seniority.');break;}
   s.inventory.push(action.id);out.push('Taken: '+o.name+'.');s.lastAction='took '+o.name;break;}
 case 'talk':{out.push(talk(s,action.id,out));break;}
 case 'use':{out.push(use(s,action.id,out));break;}
 case 'hint':{const target=C.treasures.find(t=>!has(s,t));if(!target){out.push('You hold all nine. The bell is the hint now.');break;}
   const tier=Math.min(3,(s.hintsUsed[target]||0)+1);s.hintsUsed[target]=tier;
   out.push('Hint ('+C.objects[target].name+', tier '+tier+'/3): '+C.hints[target][tier-1]);break;}
 case 'inventory':out.push(s.inventory.length?'You carry: '+s.inventory.map(i=>C.objects[i].name).join(', '):'Empty pockets, full intentions.');break;
 case 'ending':{out.push(ending(s,action.id,out));break;}
 default:out.push('The castle considers your request. The castle declines to understand it.');
 }
 return done();
}
function treasureGate(s,id,out){
 const need=(cond,msg)=>cond?null:msg;let m;
 switch(id){
 case 'glass-eel':
   if(s.room==='cistern'&&(s.tide==='high'||s.tide==='turning')){takeTreasure(s,id,out,'The eel rides the inflow, bold as Tomas promised. You catch it gently. It bends toward the sea, approving.');return '';}
   m=need(s.flags['anemones-fed']&&has(s,'gauntlets'),'The anemones object, in writing, on your skin. Feed them scraps and wear the boathouse gauntlets — or catch the eel in the cistern at high water.');if(m)return m;
   takeTreasure(s,id,out,'Fed anemones sigh shut. Gauntleted, you lift the Glass Eel from its pool.');return '';
 case 'salt-crown':
   m=need(s.flags['sack-weighed']||s.flags['vault-flooded'],'The pedestal notices. So does the portcullis, which drops — and Maud, eventually, lets you out with commentary. Weigh a salt sack to match, or flood the vault.');if(m)return m;
   takeTreasure(s,id,out,s.flags['vault-flooded']?'Buoyancy fools the plates. You wade in and lift the Salt Crown. Maud will notice the wet.':'Swap. Salt for salt. The pedestal, satisfied, keeps its counsel. The Salt Crown is yours.');return '';
 case 'astrolabe':
   m=need(s.flags['case-open'],'Glass, a lock, and a thread-and-bell alarm. Solve the cipher, or earn Maud\'s key.');if(m)return m;
   takeTreasure(s,id,out,'The Astrolabe settles in your hand and, politely, tells you the tide is '+s.tide+'.');return '';
 case 'widows-pearl':
   m=need(s.flags['grille-open'],'The grille holds. Ring the chapel pattern above — long, short, long — or come from behind via the crawl.');if(m)return m;
   takeTreasure(s,id,out,'The Widow\'s Pearl is cool and heavy and full of rooms. Examine it anywhere.');return '';
 case 'iron-rose':
   m=need(s.flags['gulls-gone']&&(has(s,'wrench')||has(s,'hacksaw')),'Gulls in committee, bolts in earnest. Tar smoke for the gulls; wrench or hacksaw for the stem.');if(m)return m;
   takeTreasure(s,id,out,has(s,'wrench')?'Unbolted cleanly, the Iron Rose opens in your hand toward coming weather.':'The hacksaw sings; a petal falls. The engine notices. The Iron Rose is yours, slightly less.');return '';
 case 'amber-heart':
   takeTreasure(s,id,out,'Warm as stored summer. The Amber Heart beats once, approvingly.');return '';
 case 'mirror':
   m=need(s.flags['mirror-free'],'The chain\'s bells would sing you into Maud\'s attention. Wax them and leave a copy — or ask her, if she trusts you.');if(m)return m;
   takeTreasure(s,id,out,'The Mirror of Low Water shows the chapel as it was when the engine was new. Maud, in it, is younger and already unimpressed.');return '';
 case 'singing-key':
   takeTreasure(s,id,out,'The Singing Key hums the study lock\'s note, then, lower, the engine room\'s.');s.flags['engine-open']=true;return '';
 case 'ninth-tongue':
   m=need(treasuresHeld(s).length>=8,'The bell-ringer shakes his head. "Eight first. That is the order of things."');if(m)return m;
   takeTreasure(s,id,out,'He helps you lift it. He has been waiting to help someone lift it for three hundred years.');return '';
 }
 return 'Not yet.';
}
function talk(s,id,out){
 if(id==='maud'){
   if(s.trust>=3&&!has(s,'mirror')&&!s.flags['mirror-free']){s.flags['mirror-free']=true;s.flags['case-open']=true;return 'Maud unchains the Mirror herself and lends the case key besides. "He\'d want it used, not worshipped." Take the Mirror from the Chapel.';}
   if(s.trust>=2&&!has(s,'astrolabe')&&!s.flags['case-open']){s.flags['case-open']=true;return 'Maud studies you. "For the evening, candidate." She lends the case key. She knows. She always knows. The library case is open to you.';}
   return '"Candidate." Maud pours tea she does not offer. "Help Tomas. Free that boy in the sluice. Feed the cat. Then we shall see what you are." (Trust: '+s.trust+')';}
 if(id==='tomas'){kind(s,'help-tomas',out,'You wash, chop, and are gossiped at. "That eel comes up the cistern pipe when the tide\'s in, bold as you like. Crown weighs same as a good ham. Gulls hate tar."');
   if(!has(s,'scraps')){s.inventory.push('scraps');out.push('Tomas presses scraps on you. "For the cat. Or the anemones. Same diplomacy."');}
   return 'Tomas trusts you a little more. The kitchen is a clue with steam.';}
 if(id==='pell'){
   if(!s.flags['pell-freed'])return '"Red wheel," Pell says, with dignity. "Slowly. Use it."';
   return 'Pell, damp and grateful: "Library case nearly had me. Thread alarm. And the tone lock hums like this—" he hums the chapel pattern, reversed.';}
 if(id==='bell-ringer'){
   if(treasuresHeld(s).length>=8&&!has(s,'ninth-tongue'))return '"You have eight," he says, in a recording of a voice. "He said someone would have eight, one night, and then we would see. Shall we see?" Take the Tongue.';
   return 'He answers in Lord Veyr\'s phrases, out of order: "—mind the cat—" "—decide awake—" "—long, short, long—"';}
 if(id==='biscuit')return 'Biscuit accepts your attention as tribute. Feed her scraps and she may show you the crawl.';
 if(id==='gardener')return 'The gardener does not speak. The salt garden shivers. Warmth — say, an Amber Heart — would be noticed.';
 return 'No reply worth the name.';
}
function use(s,id,out){
 const inRoom=(r)=>s.room===r;
 switch(id){
 case 'red-wheel':
   if(!inRoom('sluice'))return 'The red wheel is in the Sluice Chamber.';
   if(!s.flags['pell-freed']){s.flags['pell-freed']=true;kind(s,'free-pell',out,'Slowly, the gate opens. Pell emerges like a cork with lockpicks. "I owe you. I hate owing. Ask me things."');s.flags['vault-flooded']=true;return 'The sluice settles. (The vault, somewhere, is now ankle-deep: buoyancy fools pressure plates.)';}
   s.flags['vault-flooded']=true;return 'Water reroutes with intent. The vault floods ankle-deep.'; 
 case 'dumbwaiter':
   if(inRoom('kitchen')){s.room='ice-house';s.visited['ice-house']=true;return 'You ride the dumbwaiter down, cold past the ice house, stop it at the vent, and crawl through. Numb fingers. The Amber Heart glows here.';}
   if(inRoom('ice-house')){s.room='kitchen';return 'Up you ride, into steam and Tomas pretending not to notice.';}
   return 'The dumbwaiter is in the Kitchen.';
 case 'breathing-door':
   if(has(s,'kettle')){s.flags['ice-open']=true;return 'Kettle steam, patience, and a seal surrendering. The ice house door opens. Tomas will know. That opens a conversation.';}
   return 'Frozen shut. Steam would melt the seal — a kettle, say.';
 case 'tide-tables':
   if(s.flags['seen-tables']&&s.flags['seen-crib']){s.flags['case-open']=true;return 'Cipher solved: the combination is a date — the last candidate\'s. Wax the alarm thread, and the case is yours to open.';}
   return 'Examine the tables and the practice sheet first. Clues before locks.';
 case 'astrolabe-case':case 'inscription':
   if(id==='inscription'){s.flags['grille-open']=true;return 'Long, short, long. Below, in the crypt, a grille sighs open. The pattern, reversed, is a tone lock — remember that.';}
   return '';
 case 'mirror-chain':case 'candle-wax':
   if(inRoom('chapel')&&has(s,'candle-wax')){if(has(s,'copy-mirror')){s.flags['mirror-free']=true;return 'Wax on every bell. The shaving mirror takes the Mirror\'s place. It will buy you the night.';}
     return 'Wax muffles the bells, but Maud would see the empty chain at once. Leave a copy — the bedchamber shaving mirror.';}
   if(inRoom('library')&&has(s,'candle-wax'))return 'Wax on the alarm thread. Steady hands, second try, narration approves.';
   return 'Wax muffles bells and threads, in the Chapel or Library.';
 case 'anemones':
   if(has(s,'scraps')){s.flags['anemones-fed']=true;return 'Scraps descend. Anemones close around them, content. The pool is reachable — with gauntlets.';}
   return 'They want feeding. Tomas has scraps.';
 case 'biscuit':
   if(has(s,'scraps')){kind(s,'feed-cat',out,'Biscuit eats, then walks, tail high, toward the crawl route behind the crypt niche. Followed, she opens the way.');
     s.flags['grille-open']=true;return 'The grille can be reached from behind now. The pearl is takeable in the Crypt.';}
   return 'Scraps first. Diplomacy.';
 case 'scale':case 'salt-sack':
   if(inRoom('pantry')&&has(s,'salt-sack')){s.flags['sack-weighed']=true;return 'Salt in, salt out, gauge matched. The sack now weighs what a crown weighs. It does not care what it is made of.';}
   return 'In the Pantry, with a salt sack, the scale does the rest.';
 case 'gulls':case 'tar':
   if(inRoom('roof')&&has(s,'tar')){s.flags['gulls-gone']=true;return 'Tar smoke rises. The gull parliament adjourns, furious and elsewhere.';}
   return 'Tar, on the Roof, adjourns gulls.';
 case 'tubes':case 'speaking-tube':
   discover(s,'eavesdrop','Maud, through the tube: "He\'s learning the house. Good. That is the point."',out);
   return 'Routines, gossip, truth. Maud checks the gatehouse at bells; Tomas naps after the fifth; the cat sits outside the study at the fourth.';
 case 'salt-garden':
   if(has(s,'amber-heart')){kind(s,'warm-garden',out,'The Amber Heart warms the seedlings. The gardener, silently, gives you a salt bloom. It is the oldest thanks on the island.');discover(s,'salt-bloom','a salt bloom, given without a word.',out);return 'The garden blooms, briefly, for you.';}
   return 'Seedlings shiver. Stored summer would help.';
 case 'jetty-bell':return ending(s,'leave',out);
 }
 return 'That does nothing here, but the castle notes the attempt.';
}
function ending(s,id,out){
 const n=treasuresHeld(s).length,letters=Object.keys(s.letters).length;
 if(id==='leave'){
   if(n===0&&Object.keys(s.kindness).length>=3){s.ended='The Honest Thief';return 'Dawn. Empty-handed, you board. The guild rejects you by form letter. Maud, on the jetty, hires you instead. Biscuit approves. THE HONEST THIEF — score '+computeScore(s)+', rank '+rank(computeScore(s))+'.';}
   if(n<9){s.ended='The Ferryman\'s Price';return 'The ferryman rows you home with '+n+' of 9. The guild declines your application, with a form letter. "Island looked smaller?" he asks. It did. THE FERRYMAN\'S PRICE — score '+computeScore(s)+'.';}
   s.ended='Guild';return 'Nine treasures in the boat. Over the following year the engine winds down; the island settles into an ordinary tide. The guild accepts you. "Looked smaller?" the ferryman asks. It did. GUILD — score '+computeScore(s)+', rank '+rank(computeScore(s))+'.';}
 if(id==='stay'){
   if(n<9)return 'The bell-ringer shakes his head. "Nine, or the choice is not yours yet."';
   s.ended='Keeper';return 'You reinstall the nine, ring the ninth bell by hand, and take the post. The household sets a place for you at breakfast. The guild writes: "Congratulations. You pass. Do not contact us again; we will contact you in a generation." KEEPER — score '+computeScore(s)+', rank '+rank(computeScore(s))+'.';}
 if(id==='tenth'){
   if(!(letters>=9&&s.trust>=3))return 'A tenth bell was never cast. To ring it you would need all nine letters and the household\'s trust ('+letters+'/9 letters, trust '+s.trust+'/3).';
   if(n<9)return 'Nine treasures first. Then decide awake.';
   s.ended='The Tenth Bell';return 'You ring a bell that was never cast, and the engine, after a long negotiation, agrees: the island stays, the household retires in rotation, the trial becomes a real job with holidays. Biscuit comes with you. THE TENTH BELL — score '+computeScore(s)+', rank '+rank(computeScore(s))+'.';}
 return 'Choose: leave, stay, or — with every letter and the household\'s trust — ring the tenth.';
}
function recap(s){const n=treasuresHeld(s).length;
 return 'Last time: you '+s.lastAction+'. The tide is '+s.tide+', bell '+s.bell+' has rung, and you hold '+n+' of 9 treasures and '+Object.keys(s.letters).length+' letters. Next: '+s.objective+'.';}
function parse(s,text){const t=text.toLowerCase().trim();
 const dirs=['north','south','east','west','up','down'];
 if(dirs.includes(t))return{type:'move',dir:t};
 if(t==='wait'||t==='wait for tide')return{type:'wait'};
 if(t==='look'||t==='l')return{type:'look'};
 if(t==='inventory'||t==='i')return{type:'inventory'};
 if(t==='hint')return{type:'hint'};
 const m=t.match(/^(examine|x|look at|take|get|talk to|talk|use|ring|feed|open)\s+(.+)$/);
 if(m){const verb=m[1],noun=m[2].replace(/^the\s+/,'');
  const id=Object.keys(C.objects).find(k=>C.objects[k].name.toLowerCase().includes(noun)||k.replace(/-/g,' ')===noun||k.includes(noun.replace(/\s/g,'-')));
  if(id){if(['examine','x','look at'].includes(verb))return{type:'examine',id};
   if(['take','get'].includes(verb))return{type:'take',id};
   if(verb.startsWith('talk'))return{type:'talk',id};
   return{type:'use',id};}}
 if(t==='leave'||t==='ring bell')return{type:'ending',id:'leave'};
 return{type:'unknown'};}
g.NB_ENGINE={newState,act,exitsFor,treasuresHeld,computeScore,rank,recap,parse};
if(typeof module!=='undefined')module.exports=g.NB_ENGINE;
})(typeof window!=='undefined'?window:globalThis);
