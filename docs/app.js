'use strict';
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const forms={},secOf={};CONTENT.forEach(s=>s.b.forEach(b=>{if(b.t==='form'){forms[b.id]=b;secOf[b.id]=s}}));
const sec=id=>CONTENT.find(s=>s.id===id);

/* ---- storage: everything stays in this browser ---- */
const DB='pf-entries',DR='pf-drafts',ST='pf-settings';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let entries=read(DB,[]),drafts=read(DR,{}),set=read(ST,{time:'21:00'});
if(!Array.isArray(entries))entries=[];
const saveAll=()=>{const mine=write(DB,entries);if(!mine)toast('This browser refused to save. Copy your words before you leave.');return mine};
addEventListener('storage',e=>{if(e.key===DB){entries=read(DB,[]);if(['entries','review'].includes(route.name))show()}});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const newest=()=>[...entries].sort((a,b)=>b.ts-a.ts);
let tt;const toast=(t,undo)=>{clearTimeout(tt);const el=$('#toast');el.textContent=t;if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{undo();el.textContent=''};el.append(b)}tt=setTimeout(()=>el.textContent='',undo?8000:3500)};

/* ---- the Mood Meter ---- */
const QN={red:'Red',yellow:'Yellow',blue:'Blue',green:'Green',mid:'Neutral'};
const quad=(x,y)=>!x&&!y?'mid':y>=0?(x>=0?'yellow':'red'):(x>=0?'green':'blue');
const WORDS={};sec('labeling').b.find(b=>b.t==='ref'&&b.head[0]==='Quadrant').rows.forEach(r=>WORDS[r[0].replace(/<[^>]+>/g,'').toLowerCase()]=r[1].split(', '));
WORDS.mid=['at ease','calm','bored','uneasy','hopeful','pleased'];
const HINT={red:'High energy, unpleasant. Anger, anxiety and fear live here, and so does passion.',yellow:'High energy, pleasant. Worth asking what caused it, so you can have more of it.',blue:'Low energy, unpleasant. Sadness lives here, and so do empathy and concern.',green:'Low energy, pleasant. Calm, content, with little that needs fixing.',mid:'Zero on both: neutral.'};
const sign=n=>n>0?'+'+n:String(n).replace('-','−');
const plane=(dots,labels)=>`<div class="plane" ${labels?'id="plane"':''} role="img" aria-label="Mood Meter${labels?'. Use the sliders below to plot by keyboard':`, ${dots.length} check-ins plotted`}">${[['red','Unpleasant,<br>high energy'],['yellow','Pleasant,<br>high energy'],['blue','Unpleasant,<br>low energy'],['green','Pleasant,<br>low energy']].map(([c,t])=>`<div class="${c}">${labels?t:''}</div>`).join('')}${dots.map(d=>`<span class="dot${labels?'':' s'}" style="left:${50+d.x*9.4}%;top:${50-d.y*9.2}%"></span>`).join('')}</div>`;

/* ---- helpers ---- */
const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const when=t=>new Date(t).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const has=v=>Array.isArray(v)?v.length>0:v!==undefined&&v!==null&&v!=='';
const D=id=>drafts[id]??={v:{}};
const keep=()=>write(DR,drafts);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);

/* ---- screens ---- */
const S={};
S.today=()=>{const d=D('checkin').v,on=d.x!==undefined,q=on?quad(d.x,d.y):null,done=entries.some(e=>e.form==='checkin'&&day(e.ts)===day(Date.now())),ws=d.words||[];
return`<h1>How are you feeling?</h1><p>${done&&!D('checkin').id?'You’ve checked in today. The answer changes through the day, so check in again whenever you like.':'Stop, take a slow breath, and sense it before you explain it. Then tap where you are.'}</p>
${!set.reminded&&!set.hideRemind?`<div class="note"><p>Want a nudge every day? It takes a minute to set up.</p><a class="btn" href="#remind">Set a daily reminder</a><button data-act="hideRemind">Not now</button></div>`:''}
${plane(on?[d]:[],true)}
<label class="sl">Pleasantness<input type="range" id="sx" min="-5" max="5" value="${d.x??0}"><output>${on?sign(d.x):'–'}</output></label>
<label class="sl">Energy<input type="range" id="sy" min="-5" max="5" value="${d.y??0}"><output>${on?sign(d.y):'–'}</output></label>
<p>${on?`<b>${QN[q]}.</b> ${HINT[q]}`:'A rough guess is fine. You can move it.'}</p>
${on?`<fieldset class="f"><legend>Closest word</legend><span class="ask">Milder to stronger. Pick more than one if they’re all true.</span><div class="chips">${[...new Set([...WORDS[q],...ws])].map(w=>`<button data-word="${esc(w)}" aria-pressed="${ws.includes(w)}">${esc(w)}</button>`).join('')}</div></fieldset>`:''}
<label class="f"><b>A word of your own</b><input data-f="checkin" data-k="own" maxlength="80" value="${esc(d.own)}"></label>
<label class="f"><b>What was going on?</b><textarea data-f="checkin" data-k="note">${esc(d.note)}</textarea></label>
<div class="bar"><button class="go" data-save="checkin">${D('checkin').id?'Update check-in':'Save check-in'}</button>${D('checkin').id?'<button class="quiet" data-clear="checkin">Stop editing</button>':''}</div>
<h2>Need more than a line?</h2><ul class="list"><li><a href="#f-daily-ruler-entry"><h3>RULER entry</h3><small>All five skills, for one feeling</small></a></li><li><a href="#f-meta-moment-the-four-steps"><h3>Meta-Moment</h3><small>You’re about to say or do something you may regret</small></a></li><li><a href="#f-blueprint-the-blueprint"><h3>Blueprint</h3><small>You and someone else have collided</small></a></li></ul>`};

const SUB={ruler:'The five skills in one table',meter:'What the two scales and four colors mean',use:'A rhythm for daily, weekly and two-week use',scientist:'Judge less, ask more, and score yourself',daily:'For a feeling that deserves more than a line',recognizing:'Notice the shift and find the quadrant',understanding:'Why this feeling, and why now?',labeling:'Find the exact word',expressing:'Decide what to share, how and with whom',regulating:'Five strategies, and whether they really help','meta-moment':'Pause, see your best self, then act',blueprint:'Work out a conflict from both sides',home:'What you inherited, and a charter for now'};
S.journal=()=>`<h1>Journal</h1>${sec('intro').b.map(block).join('')}<ul class="list">${CONTENT.filter(s=>SUB[s.id]).map(s=>`<li><a href="#s-${s.id}"><h3>${esc(s.title)}</h3><small>${SUB[s.id]}</small></a></li>`).join('')}</ul>`;
const block=b=>b.t==='p'?`<p>${b.x}</p>`:b.t==='h'?`<h2>${esc(b.x)}</h2>`:b.t==='ul'?`<ul class="txt">${b.x.map(x=>`<li>${x}</li>`).join('')}</ul>`:b.t==='ref'?`<dl class="ref">${b.rows.map(r=>`<div><dt>${r[0]}</dt>${r.slice(1).map((c,i)=>`<dd>${r.length>2&&i?`<small>${esc(b.head[i+1])}:</small> `:''}${c}</dd>`).join('')}</div>`).join('')}</dl>`:`<ul class="list"><li><a href="#f-${b.id}"><h3>${esc(b.title)}</h3><small>${b.kind}${n(b.id)}</small></a></li></ul>`;
const n=id=>{const c=entries.filter(e=>e.form===id).length;return c?`, ${c} saved`:''};
S.section=id=>{const s=sec(id);return`<a class="btn quiet" href="#journal">Back to journal</a><h1>${esc(s.title)}</h1>${id==='meter'?plane([],true).replace('id="plane"',''):''}${s.b.map(block).join('')}`};

const best=()=>{const e=newest().find(e=>e.form==='meta-moment-describe-your-best-self');return e?[e.v.q0,e.v.q1].filter(Boolean).join('\n'):''};
const field=(f,x)=>{const v=D(f.id).v,ta=(k,l)=>`<textarea data-f="${f.id}" data-k="${k}" ${l||''}>${esc(v[k])}</textarea>`;
 if(x.t==='scale'||x.t==='pick')return`<fieldset class="f"><legend>${esc(x.l)}</legend><div class="chips">${(x.o||['1','2','3','4','5']).map(o=>`<button data-one="${f.id}" data-k="${x.k}" data-v="${o}" aria-pressed="${v[x.k]===o}">${o}</button>`).join('')}</div></fieldset>`;
 return`<label class="f"><b>${esc(x.l)}</b>${x.a?`<span class="ask">${x.a}</span>`:''}${ta(x.k,x.t==='long'?'class="long"':'')}</label>${f.id==='meta-moment-the-four-steps'&&x.k==='q2'?(best()?`<p class="best">${esc(best())}</p>`:'<p class="soft">Your own words will show here once you fill in <a href="#f-meta-moment-describe-your-best-self">Describe your best self</a>.</p>'):''}`};
S.form=id=>{const f=forms[id],s=secOf[id],d=D(id);
 if(f.living&&!Object.values(d.v).some(has)){const e=newest().find(e=>e.form===id);if(e){d.v=structuredClone(e.v);d.id=e.id}}
 let out='',i=0;while(i<f.f.length){const x=f.f[i];if(x.c){const g=f.f.filter(y=>y.l===x.l);out+=`<div class="f"><b>${esc(x.l)}</b>${g.map(y=>`<label class="col">${esc(y.c)}<textarea data-f="${id}" data-k="${y.k}">${esc(d.v[y.k])}</textarea></label>`).join('')}</div>`;i+=g.length}else{out+=field(f,x);i++}}
 const back=s.id==='review'?['review','review']:['s-'+s.id,s.title];
 return`<a class="btn quiet" href="#${back[0]}">Back to ${esc(back[1])}</a><h1>${esc(f.title)}</h1>${f.intro?`<p>${f.intro}</p>`:''}${id==='scientist-five-skill-score'?'<p>Score each from 1 (very unskilled) to 5 (very skilled). Repeat it in a month and compare.</p>':''}${f.living?'<p class="soft">This page keeps one version. Come back and change it whenever you like.</p>':''}${out}<div class="bar"><button class="go" data-save="${id}">${d.id?'Update':'Save entry'}</button>${d.id&&!f.living?`<button class="quiet" data-clear="${id}">Stop editing</button>`:''}</div>`};

const name=e=>e.form==='checkin'?[...(e.v.words||[]),e.v.own].filter(Boolean).join(', ')||QN[quad(e.v.x,e.v.y)]:forms[e.form]?.title||'Entry';
const lines=e=>{if(e.form==='checkin'){const o=[];if(e.v.x!==undefined)o.push(['Mood Meter',`${QN[quad(e.v.x,e.v.y)]}, pleasantness ${sign(e.v.x)}, energy ${sign(e.v.y)}`]);if(e.v.note)o.push(['What was going on',e.v.note]);return o}
 const f=forms[e.form];if(!f)return Object.entries(e.v);const o=f.f.filter(x=>has(e.v[x.k])).map(x=>[x.l+(x.c?` (${x.c})`:''),e.v[x.k]]);if(e.form==='scientist-five-skill-score')o.unshift(['Total',f.f.reduce((a,x)=>a+(+e.v[x.k]||0),0)+' out of 25']);return o};
let term='';
const found=()=>newest().filter(e=>!term||(name(e)+' '+lines(e).flat().join(' ')).toLowerCase().includes(term.toLowerCase()));
const items=()=>{const l=found();return l.length?l.map(e=>`<details><summary><b class="${e.form==='checkin'&&e.v.x!==undefined?quad(e.v.x,e.v.y):''}">${esc(name(e))}</b><span class="soft">${esc(when(e.ts))}</span></summary><dl class="out">${lines(e).map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl><button class="quiet" data-edit="${esc(e.id)}">Edit</button><button class="quiet" data-del="${esc(e.id)}">Delete</button></details>`).join(''):`<p class="soft">${entries.length?'Nothing matches that.':'Nothing here yet. Your first check-in takes under a minute.'}</p>`};
S.entries=()=>`<h1>Entries</h1><p class="soft">These live only on this device, in this app. Back them up now and then.</p><label class="f"><b>Search</b><input id="term" type="search" value="${esc(term)}"></label><div id="items" style="margin-top:20px">${items()}</div>
<h2>Backup</h2><p>${set.backup?'Last backup: '+esc(when(set.backup))+'.':'You haven’t made a backup yet.'} Keep the file somewhere private. It holds everything you’ve written.</p><div class="bar"><button class="go" data-act="backup">Save a backup file</button><label class="btn quiet">Restore from a file<input type="file" id="restore" accept=".json,application/json" hidden></label></div>`;

let span=14;
S.review=()=>{const s=sec('review'),c=entries.filter(e=>e.form==='checkin'&&Number.isFinite(e.v.x)&&e.ts>Date.now()-span*864e5);let st='<p>Nothing plotted in this stretch yet. Check in at different hours and your map will show here.</p>';
 if(c.length){const p=c.filter(e=>e.v.x>0).length,u=c.filter(e=>e.v.x<0).length,cnt={};c.forEach(e=>[...(e.v.words||[]),e.v.own].filter(Boolean).forEach(w=>{const k=w.trim().toLowerCase();cnt[k]=(cnt[k]||0)+1}));const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);
 const T=[['Morning',5,12],['Afternoon',12,17],['Evening',17,22],['Night',22,29]].map(([t,a,b])=>[t,c.filter(e=>{let h=new Date(e.ts).getHours();if(h<5)h+=24;return h>=a&&h<b})]),m=Math.max(...T.map(t=>t[1].length));
 st=plane(c.map(e=>e.v),false)+`<p class="big">${p} pleasant, ${u} unpleasant</p><h2>By time of day</h2><div class="tod">${T.map(([t,l])=>`<b>${t}</b><span>${['red','blue','mid','green','yellow'].map(q=>[q,l.filter(e=>quad(e.v.x,e.v.y)===q).length]).filter(z=>z[1]).map(([q,k])=>`<i class="${q}" style="width:${k/m*100}%">${k}</i>`).join('')}</span>`).join('')}</div><h2>${top.length===1?'1 word used':top.length+' different words'}</h2><p>${top.slice(0,10).map(([w,k])=>esc(w)+(k>1?' ×'+k:'')).join(', ')||'No words yet. A color is a start. A word tells you more.'}</p>`}
 return`<h1>${esc(s.title)}</h1>${block(s.b[0])}<div class="chips">${[7,14,30].map(d=>`<button data-span="${d}" aria-pressed="${d===span}">${d} days</button>`).join('')}</div>${st}<h2>Write about it</h2>${s.b.slice(1,-1).map(block).join('')}`};

S.remind=()=>`<h1>Daily reminder</h1><p>A website can’t wake your phone by itself, so your calendar does it. Pick a time, add the repeating event once, and your phone alerts you every day with a link back here.</p>
<label class="f"><b>Remind me at</b><select class="when" id="time">${Array.from({length:96},(_,i)=>p2(i/4|0)+':'+p2(i%4*15)).map(t=>`<option value="${t}"${t===set.time?' selected':''}>${clock(t)}</option>`).join('')}</select></label>
<div class="bar"><button class="go" data-act="${ios?'ics':'gcal'}">${ios?'Add to iPhone calendar':'Add to Google Calendar'}</button><button class="quiet" data-act="${ios?'gcal':'ics'}">${ios?'Use Google Calendar instead':'Use another calendar app'}</button></div>
<p class="soft">${ios?'Open the file if your phone asks, then tap Add. The event repeats every day.':'Tap Save on the event that opens. Google Calendar uses your default alert, so check that the event has a notification at the time you want.'} To change the time later, delete the old event and add a new one.</p>
${set.reminded?`<p>You added one for ${esc(set.reminded)}.</p>`:''}
<h2>Put it on your home screen</h2><p>${standalone()?'Done. You’re using the installed app, and it opens without internet.':`${ios?'Do this before you write anything, because the home screen app keeps its own separate entries.':'It opens like an app, even without internet.'}`}</p>
${standalone()?'':ios?'<ol class="txt"><li>Open this page in Safari.</li><li>Tap Share, then Add to Home Screen.</li><li>From now on, open it from that icon.</li></ol>':`${inst?'<div class="bar"><button class="go" data-act="install">Install the app</button></div>':'<ol class="txt"><li>Open this page in Chrome.</li><li>Tap the ⋮ menu, then Add to Home screen or Install app.</li></ol>'}`}
<h2>Your privacy</h2><p>Your entries are saved on this device only. Nothing you write is sent to GitHub or anywhere else. Clearing this site’s data in your browser deletes them, so make a backup from the Entries tab now and then.</p>
<h2>If it’s too much</h2><p>Brackett counts seeking professional help as courage. If you don’t feel safe, call or text 988 in Canada or the US at any hour.</p>
<p class="soft">${sec('review').b.at(-1).x}</p>`;

/* ---- routing ---- */
let route={name:'today'},inst=null;
const show=()=>{const h=location.hash.slice(1)||'today';let nm=h,arg;if(h.startsWith('f-')&&forms[h.slice(2)]){nm='form';arg=h.slice(2)}else if(h.startsWith('s-')&&sec(h.slice(2))){nm='section';arg=h.slice(2)}else if(!['today','journal','entries','review','remind'].includes(h))nm='today';
 route={name:nm,arg};app.innerHTML=S[nm](arg);const tab=nm==='form'?(secOf[arg].id==='review'?'review':'journal'):nm==='section'?'journal':nm;document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))};
addEventListener('hashchange',()=>{show();scrollTo(0,0)});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;if(route.name==='remind')show()});
// a phone may keep the app open overnight, so refresh Today when it comes back on another day
let seen=day(Date.now());document.addEventListener('visibilitychange',()=>{if(!document.hidden&&day(Date.now())!==seen){seen=day(Date.now());if(route.name==='today')show()}});

/* ---- actions ---- */
const plot=(x,y)=>{const v=D('checkin').v;v.x=x;v.y=y;keep();show()};
const save=id=>{const d=D(id);if(id==='checkin'?d.v.x===undefined:!Object.values(d.v).some(has)){toast(id==='checkin'?'Tap the Mood Meter first.':'There’s nothing on the page yet.');return}
 const old=entries.find(e=>e.id===d.id),before=entries;entries=old?entries.map(e=>e===old?{...e,v:structuredClone(d.v),edited:Date.now()}:e):[...entries,{id:uid(),form:id,ts:Date.now(),v:structuredClone(d.v)}];
 if(!saveAll()){entries=before;return}delete drafts[id];keep();navigator.storage?.persist?.();show();scrollTo(0,0);toast(old?'Updated.':'Saved on this device.')};
const url=()=>location.href.split('#')[0];
const p2=n=>String(n).padStart(2,'0');
const times=()=>{const[h,m]=set.time.split(':').map(Number),a=new Date();a.setHours(h,m,0,0);if(a<Date.now())a.setDate(a.getDate()+1);const b=new Date(+a+6e5),f=d=>`${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`;return[f(a),f(b)]};
const file=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
const clock=t=>{const[h,m]=t.split(':');return new Date(2000,0,1,h,m).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const marked=()=>{set.reminded=clock(set.time);write(ST,set)};
const ACT={
 hideRemind(){set.hideRemind=true;write(ST,set);show()},
 ics(){marked();show();location.href='reminders/'+set.time.replace(':','')+'.ics'},
 gcal(){const[a,b]=times(),q=new URLSearchParams({action:'TEMPLATE',text:'How are you feeling?',dates:a+'/'+b,recur:'RRULE:FREQ=DAILY',details:'Check in: '+url(),trp:'false'}),z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z)q.set('ctz',z);marked();open('https://calendar.google.com/calendar/render?'+q,'_blank','noopener');show()},
 async install(){if(!inst)return;inst.prompt();await inst.userChoice;inst=null;show()},
 async backup(){const t=JSON.stringify({app:'feelings-journal',version:1,saved:Date.now(),entries},null,1),nm=`feelings-backup-${day(Date.now())}.json`;const f=new File([t],nm,{type:'application/json'});try{if(ios&&navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else file(nm,t,'application/json')}catch(e){if(e.name==='AbortError')return;file(nm,t,'application/json')}set.backup=Date.now();write(ST,set);show()}};
document.addEventListener('click',e=>{const pl=e.target.closest('#plane');if(pl){const r=pl.getBoundingClientRect(),c=n=>Math.max(-5,Math.min(5,Math.round(n)))||0;plot(c(((e.clientX-r.left)/r.width-.5)*100/9.4),c((.5-(e.clientY-r.top)/r.height)*100/9.2));return}
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.act)ACT[d.act]();
 else if(d.word){const v=D('checkin').v,s=new Set(v.words||[]);s.has(d.word)?s.delete(d.word):s.add(d.word);v.words=[...s];keep();b.setAttribute('aria-pressed',s.has(d.word))}
 else if(d.one){const v=D(d.one).v;v[d.k]=v[d.k]===d.v?'':d.v;keep();b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v[d.k]))}
 else if(d.save)save(d.save);
 else if(d.clear){delete drafts[d.clear];keep();show()}
 else if(d.span){span=+d.span;show()}
 else if(d.edit){const en=entries.find(x=>x.id===d.edit);if(!en)return;const cur=drafts[en.form];if(cur&&!cur.id&&Object.values(cur.v).some(has)&&!d.sure){d.sure=1;b.textContent='Replace your unsaved draft?';return}drafts[en.form]={id:en.id,v:structuredClone(en.v)};keep();location.hash=en.form==='checkin'?'today':'f-'+en.form}
 else if(d.del){const en=entries.find(x=>x.id===d.del);if(!en)return;entries=entries.filter(x=>x!==en);if(drafts[en.form]?.id===en.id){delete drafts[en.form];keep()}saveAll();$('#items').innerHTML=items();toast('Deleted.',()=>{entries=[...entries,en];saveAll();if(route.name==='entries')show()})}});
document.addEventListener('input',e=>{const t=e.target,{f,k}=t.dataset;if(f&&k){D(f).v[k]=t.value;keep()}else if(t.id==='term'){term=t.value;$('#items').innerHTML=items()}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='sx'||t.id==='sy'){const id=t.id;plot(+$('#sx').value,+$('#sy').value);$('#'+id).focus()}
 else if(t.id==='time'&&t.value){set.time=t.value;write(ST,set)}
 else if(t.id==='restore'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text()),ok=(j.entries||[]).filter(x=>x&&typeof x.id==='string'&&(x.form==='checkin'||forms[x.form])&&Number.isFinite(x.ts)&&x.v&&typeof x.v==='object'),ids=new Set(entries.map(x=>x.id)),add=ok.filter(x=>!ids.has(x.id));entries=[...entries,...add];saveAll();show();toast(add.length?`Restored ${add.length} ${add.length===1?'entry':'entries'}.`:'Everything in that file is already here.')}catch{toast('That isn’t a backup file from this journal.')}t.value=''}});
show();
if('serviceWorker'in navigator&&location.protocol==='https:'||location.hostname==='localhost')navigator.serviceWorker?.register('sw.js');
