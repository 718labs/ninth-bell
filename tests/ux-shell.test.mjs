import test from 'node:test';import assert from 'node:assert';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');
const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');

test('ux: 100dvh flex shell, transcript is the only scroll region',()=>{
 assert.match(css,/--app-height:100dvh/);
 assert.match(css,/body\{[^}]*height:var\(--app-height,100dvh\);overflow:hidden/);
 assert.match(css,/\.app\{height:100%;[^}]*display:flex;flex-direction:column/);
 assert.match(css,/\.text\{flex:1;min-height:0;overflow-y:auto/);
 // no other full-page scroll containers besides transcript/panel/sheet
 assert.doesNotMatch(css,/^\.wrap\{/m);});

test('ux: sticky compact top status and sticky bottom command bar with safe-area',()=>{
 assert.match(css,/\.topbar\{flex:none;position:sticky;top:0/);
 assert.match(css,/\.commandbar\{flex:none;position:sticky;bottom:0/);
 assert.match(css,/env\(safe-area-inset-bottom\)/);
 assert.match(css,/env\(safe-area-inset-top\)/);
 // DOM order: status, transcript, panel, then command bar last in shell
 const order=['id="status"','id="text"','id="panel"','id="commandbar"']
  .map(s=>html.indexOf(s));
 assert.ok(order.every((v,i)=>v>=0&&(i===0||v>order[i-1])),JSON.stringify(order));
 // verbs, objects, exits, input and tools all live inside the command bar
 const bar=html.slice(html.indexOf('id="commandbar"'),html.indexOf('</section>',html.indexOf('id="commandbar"')));
 for(const id of ['id="verbs"','id="objects"','id="exits"','id="cmdForm"','id="cmd"','id="hintBtn"'])
  assert.ok(bar.includes(id),id+' in command bar');});

test('ux: transcript appends entries and auto-scrolls to newest result',()=>{
 assert.match(app,/appendChild\(div\)/);
 assert.match(app,/t\.scrollTop=t\.scrollHeight/);
 assert.match(app,/requestAnimationFrame\(go\)/);
 assert.match(app,/entry latest/);
 assert.match(app,/roomhead/); // room name heads the newest entry
 assert.doesNotMatch(app,/\$\('text'\)\.textContent=/); // never replaces transcript
 assert.match(css,/\.entry\.latest\{/);});

test('ux: keyboard cannot hide the input (visualViewport + resizes-content + 16px)',()=>{
 assert.match(html,/interactive-widget=resizes-content/);
 assert.match(app,/window\.visualViewport\.addEventListener\('resize'/);
 assert.match(app,/--app-height/);
 assert.match(app,/\$\('cmd'\)\.addEventListener\('focus'/);
 assert.match(css,/#cmd\{[^}]*font-size:16px/);});

test('ux: illustration collapsible/small, verb sheet above bar, saves in sheet',()=>{
 assert.match(html,/<details id="artWrap"/);
 assert.match(css,/#art svg\{width:100%;height:84px/);
 assert.match(app,/min-width:760px/); // open on desktop, closed on phones
 assert.match(css,/\.verbsheet\.active\{/);
 assert.ok(html.indexOf('id="verbs"')<html.indexOf('id="objects"'));
 assert.match(html,/id="menuSheet"/);
 assert.ok(!html.includes('id="saveStatus"'));
 // no save text anywhere in normal play: shell before the sheet is save-free
 const shell=html.slice(0,html.indexOf('id="menuSheet"'));
 assert.doesNotMatch(shell,/save/i);
 // export/import/manual live only deep in the sheet
 for(const id of ['id="manualBar"','id="exportBtn"','id="importFile"','id="saveCode"'])
  assert.ok(html.indexOf(id)>html.indexOf('id="menuSheet"'),id+' in sheet');
 // autosave is silent: no status writes, no recovery/import notices in transcript
 assert.doesNotMatch(app,/saveStatus|Autosaved|Recovered from|Save imported|Saved to slot/);
 assert.match(app,/function persist\(\)\{try\{saves\.autosave/);
 // compact status: room, bell, treasures only
 assert.match(app,/room\.name\+' · 🔔 '\+state\.bell\+' · ✦ '/);
 assert.doesNotMatch(app,/status.*Tide:|status.*Score|status.*Letters/);
 // phone chrome: title + illustration hidden, short command bar
 assert.match(css,/@media\(max-width:520px\)\{\.title\{display:none\}\.artWrap\{display:none\}/);
 assert.doesNotMatch(html,/Wait for tide|Saves &amp; help/);
 assert.match(css,/\.menuSheet\{position:fixed;inset:0/);
 assert.match(css,/\.panel\{flex:none;[^}]*max-height:38dvh;overflow-y:auto/);});

test('ux: phone-width rows scroll sideways instead of wrapping tall',()=>{
 assert.match(css,/\.chips\{display:flex;flex-wrap:nowrap;[^}]*overflow-x:auto/);
 assert.match(css,/\.toolbar\{display:flex;flex-wrap:nowrap;[^}]*overflow-x:auto/);
 assert.match(css,/button,[^{]*\{[^}]*white-space:nowrap;flex:none/);});

test('ux: version bumped consistently for cache busting',()=>{
 const versions=new Set([...(html+sw).matchAll(/20261224-nb\d+/g)].map(m=>m[0]));
 assert.deepEqual([...versions],['20261224-nb00005']);});

test('ux: pills explain themselves (labels, full-sentence actions, coach)',()=>{
 // tiny row labels say what the pills are
 assert.match(html,/<span class="rowlabel">Tap a thing:<\/span>/);
 assert.match(html,/<span class="rowlabel">Go:<\/span>/);
 assert.match(css,/\.rowlabel\{/);
 // tapping a thing only selects it; actions are full sentences
 assert.match(app,/selected=b\.dataset\.obj;render\(\);/);
 assert.doesNotMatch(app,/selected=b\.dataset\.obj;doAction/);
 assert.match(app,/'Examine '\+o\.name/);
 assert.match(app,/'Take '\+o\.name/);
 assert.match(app,/'Talk to '\+o\.name/);
 assert.match(app,/PEOPLE\.has\(o\.id\)/); // Talk only for people/cat
 assert.match(app,/if\(o\.portable\)actions\.push/); // Take only if portable
 // exits are full sentences too
 assert.match(app,/Go \$\{e\.dir\} to \$\{C\.rooms\[e\.to\]\.name\}/);
 // contextual hint line above the pills
 assert.match(html,/id="coachHint"/);
 assert.match(app,/Now tap an action for/);
 assert.match(app,/Tap a thing to see what you can do with it/);
 // typing is explained in the placeholder
 assert.match(html,/placeholder="Or type a command — e\.g\. take eel"/);
 // first-run 3-step coach, shown once, skippable
 assert.match(html,/id="coach"/);
 assert.match(html,/id="coachNext"/);
 assert.match(html,/id="coachSkip"/);
 assert.match(app,/Step '\+\(coachAt\+1\)\+' of 3'/);
 assert.match(app,/ninth-bell-coach-seen/);
 assert.match(app,/Tap a thing/);
 assert.match(app,/Choose an action/);
 assert.match(app,/Or just type/);
 assert.match(css,/\.coach\{position:fixed/);
 // coach lives in the play shell and stays save-free like the rest of it
 const shell=html.slice(0,html.indexOf('id="menuSheet"'));
 assert.ok(shell.includes('id="coach"'));
 assert.doesNotMatch(shell,/save/i);});

test('ux: opening narration is not retold (dedupe regression)',()=>{
 const content=readFileSync(new URL('../src/content.js',import.meta.url),'utf8');
 const count=(hay,needle)=>hay.split(needle).length-1;
 // the ferryman dialogue lives in the opening only, not the jetty room text
 assert.equal(count(app+content,'rows the way other men keep secrets'),1);
 assert.equal(count(app+content,'Nine treasures'),1);
 assert.equal(count(app+content,'Mind the tide. Mind the keeper'),1);
 // boot: new/fresh -> opening once; returning -> recap alone, no room text
 assert.match(app,/function openingText\(\)\{return OPENING\+'\\n\\n'\+C\.rooms\.jetty\.desc;\}/);
 assert.match(app,/function resumeText\(\)\{return state\.turns\?E\.recap\(state\):openingText\(\);\}/);
 assert.match(app,/render\(resumeText\(\)\);\n\}else\{state=E\.newState\(\);persist\(\);\n render\(openingText\(\)\);/);
 // no render path concatenates recap with a room description anymore
 assert.doesNotMatch(app,/E\.recap\(state\)\+/);
 assert.equal(count(app,'render(openingText())'),2); // first boot + restart
 assert.equal(count(app,'render(resumeText())'),3); // boot, manual load, import
});
