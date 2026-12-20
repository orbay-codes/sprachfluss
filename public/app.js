import {sentences,speechChunks,spokenGerman,voiceSelection} from './speech-text.js'
import {openStudy} from './recovery.js'
import {levels,tests,lengths,upgrade,setRank,assessStep,progression} from './placement.js'
import {steps,names,material,vocabulary,readLevel} from './course.js'
import {skills,goals,day,shift,empty,todayLog,results,plan,due,review,streak,norm,matching,hints} from './engine.js'
import {lessons} from './lessons.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id), view=$('view'), popup=$('popup')
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const pages=['Today','Practice','AI Tutor','Vocabulary','Mistakes','Progress','Settings','Skill levels']
const colors=['var(--listening)','var(--speaking)','var(--reading)','var(--writing)']

// Keep display preferences local to this browser, independent of study sync.
const themeKey='sprachfluss.appearance'
const themes={light:'sun',dark:'moon',system:'system'}
const systemDark=matchMedia('(prefers-color-scheme: dark)')
let preference='system'
try{preference=localStorage.getItem(themeKey)||'system'}catch{}
function applyTheme(mode){
 preference=Object.hasOwn(themes,mode)?mode:'system'
 const dark=preference==='system'?systemDark.matches:preference==='dark'
 document.documentElement.dataset.theme=dark?'dark':'light'
 const quick=$('themeSwitch')
 if(quick){
  quick.title=dark?'Switch to light mode':'Switch to dark mode'
  quick.setAttribute('aria-label',quick.title)
  quick.innerHTML=icon(dark?'sun':'moon',19)
 }
 for(const button of document.querySelectorAll('[data-act="theme"]')){
  button.setAttribute('aria-pressed',String(button.dataset.val===preference))
 }
}
applyTheme(preference)
systemDark.addEventListener('change',()=>{if(preference==='system')applyTheme('system')})
window.addEventListener('storage',e=>{
 if(e.key===themeKey||e.key===null)applyTheme(e.newValue||'system')
})
function setTheme(mode){
 applyTheme(mode)
 try{localStorage.setItem(themeKey,preference)}catch{toast('Theme changed for this tab only.')}
}
const usage='<a href="https://chatgpt.com/settings/usage" target="_blank" rel="noreferrer">Manage usage</a>'
const sum=a=>a.reduce((x,y)=>x+y,0),min=t=>Math.floor(t/60),time=t=>min(t)+':'+String(t%60).padStart(2,'0')
const btn=(a,t,c='secondary',v='')=>`<button class="${c}" data-act="${a}" data-val="${esc(v)}">${t}</button>`
const field=(label,content)=>`<label>${label}${content}</label>`
const opts=(arr,v)=>arr.map(x=>`<option value="${esc(x)}" ${String(v)===String(x)?'selected':''}>${esc(x)}</option>`).join('')
const area=(id,h,t='')=>`<textarea id="${id}" lang="de" maxlength="4000" placeholder="${esc(h)}">${esc(t)}</textarea>`
const badge=i=>`<span class="badge s${i}">${icon(skills[i],23)}</span>`
const title=(t,p='')=>`<div class="pagehead"><h1>${t}</h1>${p?'<p>'+p+'</p>':''}</div>`
const fmt=(d,o={day:'numeric',month:'short'})=>new Date(d+'T12:00').toLocaleDateString('en-GB',o)
const cleanWords=a=>Array.isArray(a)?a.filter(w=>typeof w==='string'&&w.includes('|')).slice(0,5):[]
let placementIndex=null,placementOrder=null,placementHeard=false
let s,connected,temporary,models=[],date=day(),d,targets,unit,page='Today',lesson=null,seq=0,toastTimer,selected=0,card,checking=false,lastActive=Date.now(),timer=0,quiz=null
const pool=()=>[...lessons,...s.custom]
const allWords=()=>[...new Set([...lessons.flatMap((_,i)=>vocabulary(i)),...s.custom.flatMap(l=>l.words)])]
const countDue=()=>due(s,date).length
const key=()=>lesson.i+'-'+lesson.index+'-'+(lesson.assessment?'test':'learn')+(lesson.k?'-'+lesson.k:'')
function toast(t,ms=3800){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,ms)}
function modal(t,html){popup.innerHTML=`<div class="row"><h2>${t}</h2><button class="square" aria-label="Close dialog" data-act="close">${icon('x')}</button></div>${html}`;if(!popup.open)popup.showModal()}
let journal,saving=false,changed=false,reconnecting=false,offline=false,retryTimer,saveTimer,delay=3000
async function api(path,body={},keepalive=false){
 const timed=path==='state'||path==='save'
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive,signal:timed?AbortSignal.timeout(8000):undefined})
 const j=await r.json()
 if(!r.ok)throw Object.assign(Error(j.error||'Unable to complete request.'),{status:r.status})
 return j
}
function syncStatus(error){
 let banner=$('warning')
 if(!error&&!journal.conflict){banner?.remove();return}
 if(!banner){
  banner=document.createElement('div');banner.id='warning';banner.setAttribute('role','status')
  document.body.append(banner)
 }
 const conflict=journal.conflict||error?.status===409
 banner.classList.toggle('offline',journal.safe&&!conflict)
 const label=journal.safe?'Saved in this browser.':'Keep this tab open. Changes are unsaved.'
 const detail=error?.status?'The local server could not save your progress.':'Run Start-Sprachfluss.cmd to sync automatically.'
 const message=conflict?'Progress changed in another tab or study folder. Export this copy before loading the latest save.':label+' '+detail
 const html='<span>'+message+'</span>'+btn('export','Export progress')+(conflict?btn('latest','Load latest'):btn('retry','Retry'))
 if(banner.innerHTML!==html)banner.innerHTML=html
}
function retryLater(){
 if(retryTimer||journal.conflict)return
 retryTimer=setTimeout(()=>{retryTimer=null;flush()},delay)
 delay=Math.min(delay*2,30000)
}
function remember(){
 journal.change(s);changed=true
 if(journal.conflict)syncStatus()
 else if(offline)syncStatus(true)
}
function schedule(){
 remember()
 clearTimeout(saveTimer)
 saveTimer=setTimeout(flush,400)
}
function save(leave=false){
 remember()
 return flush(leave)
}
function retry(){
 clearTimeout(retryTimer);retryTimer=null;delay=3000
 return flush()
}
function account(state){
 connected=state?.connected||false;temporary=state?.temporary||false;models=state?.models||[]
}
async function flush(leave=false){
 clearTimeout(saveTimer)
 if(saving||!s||journal.conflict||retryTimer||(!journal.pending&&!reconnecting))return
 saving=true
 try{
  if(reconnecting){
   const state=await api('state')
   journal.reconcile(state)
   if(journal.conflict)return syncStatus()
   account(state)
   reconnecting=false
  }
  while(journal.pending){
   changed=false
   const body=journal.begin()
   if(!body)return syncStatus()
   const x=await api('save',body,leave===true&&JSON.stringify(body).length<18000)
   journal.confirm(x.revision,changed)
   if(journal.conflict)return syncStatus()
  }
  syncStatus()
  if(offline)toast('Progress synced')
  offline=false;delay=3000
 }catch(e){
  reconnecting=offline=true
  syncStatus(e)
  retryLater()
 }finally{saving=false}
}
function setup(){
 upgrade(s)
 d=todayLog(s,date);targets=plan(s,date)
 unit=((Math.round((Date.parse(date)-Date.parse('2026-12-19'))/86400000)%lessons.length)+lessons.length)%lessons.length
}
const nextSkill=()=>[0,1,2,3].sort((a,b)=>(d.time[a]/targets[a]-d.time[b]/targets[b])||d.count[a]-d.count[b])[0]
function nextUnit(i){return (unit+d.count[i])%lessons.length}
function moduleKey(i,index){return i+'-'+index}
function activeModule(i,index){let m=s.modules[moduleKey(i,index)];return m?.rank===s.profile[i].rank?m:null}
function skillBlurb(i,index){
 let m=activeModule(i,index)
 return readLevel(s,i)+' · '+(m?.k?'Resume '+names[i].toLowerCase()+' '+(m.k+1)+' of '+steps[i]:['3 clips & dictation','6 speaking turns','2 texts & questions','2 writing tasks'][i])
}
function nav(){
 const link=(name,i)=>`<a href="#${i}" class="navlink ${page===name?'active':''}">${icon(name)}${name}${i===3&&countDue()?'<span class="counter">'+countDue()+'</span>':''}</a>`
 $('nav').innerHTML=`<div class="brandRow"><a class="brand" href="#0"><img src="/mark.svg" alt="" width="34">Sprachfluss</a>
 <button class="square" id="themeSwitch" data-act="switchTheme"></button></div>
 <button data-act="menu" class="square mobile" aria-label="Navigation">${icon('menu')}</button>
 <nav>${pages.slice(0,3).map(link).join('')}<div class="navlabel">MY LEARNING</div>${pages.slice(3,6).map((n,i)=>link(n,i+3)).join('')}${link('Skill levels',7)}<div class="push"></div>${link('Settings',6)}
 <a class="profile" href="#6"><span class="avatar">${esc((s.name||'L').slice(0,1).toUpperCase())}</span><div><b>${esc(s.name)}</b><small>German · 4 skills</small></div>${icon('chev',16)}</a></nav>`
 applyTheme(preference)
}
function clean(){
 seq++;placementIndex=null;cancelAudio();stopRec();quiz=null;lesson=null;card=null;checking=false
 if(recording?.state==='recording')recording.stop()
 if(soundURL)URL.revokeObjectURL(soundURL)
 soundURL=null;popup.close();$('nav').classList.remove('show');window.scrollTo(0,0)
}
function go(name){
 clean();page=name;nav()
 history.replaceState(null,'','#'+pages.indexOf(name))
 ;[today,practice,tutor,words,mistakes,progress,settings,levelsHome][pages.indexOf(name)]()
}
function route(){go(location.hash==='#settings'?'Settings':pages[Number(location.hash.slice(1))]||'Today')}
window.onhashchange=route
function week(){
 let monday=shift(date,-((new Date(date+'T12:00').getDay()+6)%7))
 return `<div class="week">${['M','T','W','T','F','S','S'].map((l,i)=>{
  let dt=shift(monday,i),v=s.days[dt],done=v&&(v.count.some(Boolean)||v.reviews||sum(v.time)>=60)
  return `<div class="${dt===date?'current':''}"><small>${l}</small><span class="${done?'studied':''}">${done?icon('check',14):Number(dt.slice(-2))}</span></div>`
 }).join('')}</div>`
}
function today(){
 let hours=new Date().getHours(),g=hours<5||hours>=18?'Guten Abend':hours<12?'Guten Morgen':'Guten Tag'
 let total=sum(d.time),pct=Math.min(100,Math.floor(total*100/(s.goal*60))),n=nextSkill(),l=pool()[nextUnit(n)]
 let dateText=fmt(date,{weekday:'long',month:'long',day:'numeric'})
 view.innerHTML=`<div class="row intro"><div><div class="dateline">${icon('calendar',16)}${dateText}</div><h1>${g}, ${esc(s.name)}!</h1></div>
 <div class="pill streak">${icon('fire')} ${streak(s,date)}-day streak</div></div>
 ${placementBanner()}
 <section class="hero"><div class="heroInner">
 <div class="eyebrow"><span class="dot"></span>DAILY SESSION <span class="sep">/</span> ${skills[n]} · ${readLevel(s,n)}</div>
 <h2>${esc(l.title)}</h2><p>${esc(l.sub)}</p>
 <div class="actions">${btn('start',(total||sum(d.count)?'Continue session':'Start session')+icon('arrow',18),'primary')}
 ${btn('goal',icon('clock',17)+s.goal+' min '+icon('down',15),'quiet')}</div></div></section>
 ${s.mistakes.some(m=>!m.done&&m.date<date)?'<div class="row wrap panel reminder"><div><b>From your last sessions</b><small>'+s.mistakes.filter(m=>!m.done&&m.date<date).length+' corrections ready to revisit</small></div>'+btn('go','Review mistakes '+icon('arrow',16),'link',4)+'</div>':''}
 <div class="homegrid"><section class="panel plan"><div class="row"><h2>Today’s plan</h2>${btn('go','All practice '+icon('chev',15),'link',1)}</div>
 ${skills.map((k,i)=>`<button class="skill" data-act="start" data-val="${i}">${badge(i)}<div class="grow"><div class="flex"><b>${k}</b>${d.time[i]>=targets[i]*60?'<span class="done">✓</span>':i===n?'<span class="next">Up next</span>':''}</div><small>${skillBlurb(i,nextUnit(i))}</small></div><div class="meter"><span>${d.time[i]>0&&d.time[i]<60?d.time[i]+'s':min(d.time[i])} / ${targets[i]} min</span><div><i style="width:${Math.min(100,d.time[i]*100/60/targets[i])}%;background:${colors[i]}"></i></div></div>${icon('chev',17)}</button>`).join('')}</section>
 <section class="panel goal"><div class="row"><h2>Daily goal</h2>${btn('goal','Edit','link')}</div>
 <div class="ring" style="--pct:${pct*3.6}deg"><div><strong>${pct}%</strong><small>${total>0&&total<60?total+'s':min(total)} of ${s.goal} min</small></div></div>
 <div class="row divider"><b>This week</b><small>${min(sum(Array.from({length:((new Date(date+'T12:00').getDay()+6)%7)+1},(_,i)=>sum(s.days[shift(date,-i)]?.time||[]))))} min</small></div>${week()}</section></div>
 <div class="twocol lower"><button class="panel flex" data-act="go" data-val="3">${badge(2)}<div class="grow"><b>Vocabulary review</b><small>${countDue()} cards due</small></div>${icon('chev')}</button>
 <button class="panel flex" data-act="assess">${badge(1)}<div class="grow"><b>Weekly check-in</b><small>${d.assessment?'Results saved · Try again':'One challenge per skill'}</small></div>${icon('chev')}</button></div>`
}
function goalPicker(){
 modal('Daily study time',`<p>You can change this anytime. Active practice counts toward your goal.</p>${Object.entries(goals).map(([m,a],i)=>btn('setgoal',`<b>${['Light','Standard','Intensive'][i]}</b><span>${m} min ${s.goal==m?'✓':''}</span>`,'choice '+(s.goal==m?'chosen':''),m)).join('')}`)
}
function practice(){
 view.innerHTML=title('Practice','Choose a skill and a topic, or follow today’s plan.')+`<div class="tabs">${skills.map((k,i)=>btn('select',icon(k,18)+k,selected===i?'primary':'secondary',i)).join('')}</div>
 <div class="row section"><h2>${skills[selected]} · ${readLevel(s,selected)}</h2>${btn('generate',icon('spark',17)+'New AI lesson','secondary')}</div>
 <div class="twocol">${pool().map((l,j)=>`<button class="panel flex" data-act="open" data-val="${j}">${badge(selected)}<div class="grow"><b>${esc(l.title)}</b><small>${esc(l.sub)}</small><small>${j<lessons.length?skillBlurb(selected,j):'AI lesson'}</small></div>${icon('chev',16)}</button>`).join('')}</div>
 ${selected===0?'<div class="panel section"><h2>Bring your own audio</h2><p>Use a German clip and paste the matching transcript for dictation. The recording stays on this device.</p><input type="file" id="clip" accept="audio/*,video/*">'+area('script','Transcript')+btn('import','Start dictation','primary')+'</div>':''}`
}
function start(i=nextSkill(),index=nextUnit(i),assessment=false,media=null){
 clean();setup();page='Practice';selected=i;nav()
 const built=!media&&index>=0&&index<lessons.length,rank=s.profile[i].rank
 const module=built&&!assessment?(activeModule(i,index)||{rank,k:0,scores:[],assisted:false}):null
 const k=module?.k??0
 let l=built?material(index,i,rank,k):media||pool()[index]
 lesson={i,index,l,assessment,rank,module,k,line:0,round:0,score:[],sentences:sentences(l.audio)}
 lastActive=Date.now()
 const id=key(), test=assessment?'Weekly check-in · '+(i+1)+'/4':''
 view.innerHTML=`<div class="row">${btn('go',icon('back',17)+'Back','quiet',0)}<span class="pill">${icon('clock',16)}<span id="timer">${time(d.time[i])} / ${targets[i]} min</span></span></div>
 <div class="section flex">${badge(i)}<div><div class="eyebrow">${test||skills[i]} · ${built?levels[rank]:'Custom'}</div><h1>${esc(l.title)}</h1></div></div>
 ${module?`<div class="modulebar"><div class="row"><b>${names[i]} ${k+1} of ${steps[i]}</b><span>${esc(l.focus)}</span></div><div class="parts">${Array.from({length:steps[i]},(_,j)=>'<i class="'+(j<k?'past':j===k?'now':'')+'"></i>').join('')}</div></div>`:''}
 <div class="lessonGrid"><section class="panel exercise" id="exercise"></section><div>
 <section class="panel"><h2>${assessment?'Check-in':'Your task'}</h2><p>${['Listen once for the gist. Answer the question, then type one sentence by ear.','Respond out loud. Record and replay your answer or use dictation to get feedback.','Read the passage and answer the question. Select any word to save it.','Write in German. Include a reason and a concrete next step.'][i]}</p>${!assessment&&l.words.length?'<hr><h3>Key phrases</h3>'+wordList(l.words):''}${connected&&i%2===1?connectedNote():''}<div id="reviewbox"></div></section>
 <div id="asideNote"></div></div></div>`
 const ex=$('exercise')
 if(i===0){
  if(media){soundURL=URL.createObjectURL(l.file);ex.innerHTML=`<h2>Your clip</h2><video controls src="${soundURL}"></video><p>Type the matching passage below.</p>`;lesson.sentences=[l.audio];dictate();return}
  ex.innerHTML=`<div class="row"><h2>Listen to the clip</h2><select id="rate" aria-label="Playback speed">${[0.65,0.8,0.9,1,1.1,1.2].map(n=>`<option value="${n}" ${s.rate===n?'selected':''}>${n}×</option>`).join('')}</select></div>
  <div id="voiceList" class="section"></div><small>Piper downloads on first play · about 93 MB</small>
  <div class="player">${btn('play',icon('play',22)+'<span>Play</span>','primary','all')}<div class="wave">${Array.from({length:52},(_,j)=>`<i style="height:${7+Math.abs(Math.sin(j*.83)*Math.cos(j*.29))*36}px"></i>`).join('')}</div></div>
  <div class="row wrap"><div class="flex">${btn('line','‹','secondary',-1)}${btn('play',icon('sound',16)+'<span id="lineno">1 / '+lesson.sentences.length+'</span>','secondary','one')}${btn('line','›','secondary',1)}</div>${btn('reveal','Show transcript','link')}</div>
  <div id="transcript" class="passage" hidden>${clickable(l.audio)}</div><div id="voiceNotice"></div><hr><div id="quiz"></div>`
  listVoices()
  ask(l.questions?.[0]||l.aq)
 }else if(i===2){
  ex.innerHTML=`<div class="row"><h2>Lesetext</h2>${btn('play',icon('sound',18)+'Read aloud','secondary','text')}</div><div class="passage">${clickable(l.text)}</div><div id="voiceNotice"></div><hr><div id="quiz"></div>`
  ask(l.questions?.[0]||l.rq)
 }else{
  ex.innerHTML=`<h2>${i===1?'Your role':'Writing prompt'}</h2><p lang="de" class="prompt">${esc(i===1?l.speak:l.write)}</p>
   ${i===1?'<div class="actions">'+btn('play',icon('sound',17)+'Play prompt','secondary','speak')+btn('record',icon('Speaking',17)+'Record','secondary')+'</div><div id="playback"></div><div id="voiceNotice"></div>':''}
   ${area('answer',i===1?'Dictate or type your answer…':'Schreibe hier …',s.drafts[id])}
   <div class="row wrap"><small id="wc"></small>${btn('mic',icon('Speaking',15)+'Dictate','link','answer')}</div>
   <div class="actions section">${btn('check','Review answer','primary')}${connected?btn('ai',icon('spark',17)+'Tutor feedback'):btn('sample','Show example')}</div>
   <div id="feedback"></div><div id="sample" hidden class="callout"><b>${i===1&&built?'Sentence starter':'Example'}</b><p lang="de">${esc(i===1?l.example:l.model)}</p></div>
   <div id="finish"></div>`
  wordCount()
 }
}
function wordCount(){let t=$('answer').value.trim();$('wc').textContent=(t?t.split(/\s+/).length:0)+' words · aim for '+(lesson.i===1?['10–25','20–40','35–55','45–70'][lesson.rank]:lengths[1][lesson.rank])}
function clickable(t){return t.split(/([\p{L}]+(?:-[\p{L}]+)*)/gu).map((w,i)=>i%2?`<button lang="de" class="token" data-act="word" data-val="${w}">${w}</button>`:esc(w)).join('')}
function wordList(words){return words.map(w=>`<button data-act="word" data-val="${esc(w)}" class="word"><span>${esc(w.split('|')[0])}</span>${icon(s.words.some(c=>c.de===w.split('|')[0])?'check':'plus',16)}</button>`).join('')}
function ask(q){
 const answers=q.slice(1).map((a,i)=>[a,i])
 for(let i=answers.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[answers[i],answers[j]]=[answers[j],answers[i]]}
 quiz={q,answers}
 $('quiz').innerHTML=`<h3 lang="de">${esc(q[0])}</h3>${answers.map(([a,i],j)=>btn('option',`<strong>${'ABC'[j]}</strong> ${esc(a)}`,'choice',j)).join('')}`
}
function choose(j){
 if(!quiz)return
 if(lesson.i===0&&lesson.module&&!lesson.heard)lesson.module.assisted=true
 let {q,answers}=quiz;quiz=null
 let right=answers[j][1]===0
 lesson.score.push(right?100:0)
 const box=$('quiz')
 box.querySelectorAll('button').forEach((el,k)=>{el.disabled=true;el.classList.toggle('correct',answers[k][1]===0);el.classList.toggle('wrong',k===j&&!right)})
 if(!right)addMistake(answers[j][0],q[1],q[0])
 box.insertAdjacentHTML('beforeend',`<p class="${right?'ok':''}">${right?'Richtig!':'Richtige Antwort: '+esc(q[1])}</p>`)
 box.id='past'+lesson.round++
 if(lesson.l.questions?.[lesson.round]){
  box.insertAdjacentHTML('afterend','<div id="quiz"></div>');ask(lesson.l.questions[lesson.round])
 }else if(lesson.i===0)dictate()
 else if(lesson.l.questions)finishBox()
 else if(lesson.round===1&&lesson.l.words.length>=3){
  let [a,b,c]=lesson.l.words
  box.insertAdjacentHTML('afterend','<div id="quiz"></div>')
  ask(['What does “'+a.split('|')[0]+'” mean?',...[a,b,c].map(x=>x.split('|')[1])])
 }else finishBox()
 $('exercise').lastElementChild.scrollIntoView({block:'nearest'})
}
function dictate(){
 lesson.line=lesson.module?lesson.sentences.length-1:Math.floor(Math.random()*lesson.sentences.length)
 if($('lineno'))$('lineno').textContent=(lesson.line+1)+' / '+lesson.sentences.length
 $('exercise').insertAdjacentHTML('beforeend',`<div id="dict"><hr><div class="row"><h3>Dictation</h3>${lesson.l.file?'':btn('play',icon('sound',17)+'Sentence '+(lesson.line+1),'secondary','dict')}</div>${area('typed','Type what you hear…')}${btn('dictCheck','Check dictation','primary')}</div>`)
 lesson.dictLine=lesson.line
}
function checkDict(){
 const t=$('typed').value.trim(),expected=lesson.sentences[lesson.dictLine]
 if(!t)return toast('Type the sentence first.')
 let score=matching(t,expected)
 if(score<100)addMistake(t,expected,'Dictation · '+lesson.l.title)
 lesson.score.push(score)
 $('dict').innerHTML=`<div class="callout"><b>${score}% word match</b><p>You wrote “${esc(t)}”</p><p>${clickable(expected)}</p></div>`
 finishBox()
}
function displayedScore({score,i}){
 if(i===0&&score.length>1)return Math.round(0.8*sum(score.slice(0,-1))/(score.length-1)+0.2*score.at(-1))
 return Math.round(sum(score)/score.length)
}
function finishBox(){
 if(!$('finish'))$('exercise').insertAdjacentHTML('beforeend','<div id="finish"></div>')
 let assessed=lesson.i%2===1
 $('finish').innerHTML=`<hr>${assessed?'<h3>Self-check</h3><p>'+criteria(lesson.i,lesson.rank)+'</p><div class="actions">'+[0,1,2,3].map(n=>btn('rate',n+' / 3','secondary',n)).join('')+'</div>':'<b>Exercise score · '+displayedScore(lesson)+'%</b>'}
 <div class="actions section">${btn('finish',lesson.assessment?'Continue check-in':lesson.module&&lesson.k+1<steps[lesson.i]?'Next '+names[lesson.i].toLowerCase()+' '+icon('arrow',16):'Finish exercise '+icon('check',16),'primary')}</div>`
 $('finish').scrollIntoView({block:'nearest'})
}
function finish(){
 let {i,index,assessment,l,score}=lesson
 if(!score.length)return toast('Select how many criteria you met first.')
 let mark=displayedScore(lesson)
 delete s.drafts[key()];stopRec();if(recording?.state==='recording')recording.stop()
 const m=lesson.module
 let advance=''
 if(m){
  m.scores.push(mark);m.k++
  if(m.k<steps[i]){
   s.modules[moduleKey(i,index)]=m;save();return start(i,index)
  }
  mark=Math.round(sum(m.scores)/m.scores.length)
  delete s.modules[moduleKey(i,index)]
  advance=progression(s,i,index,mark,date,lesson.rank,m.assisted)
 }
 s.history.push({date,i,index,score:mark,assessment,title:l.title,rank:lesson.rank,assisted:!!m?.assisted})
 if(!assessment&&m)d.count[i]++
 if(assessment){
  if(i<3){save();return start(i+1,index,true)}
  d.assessment=s.history.slice(-4).map(x=>x.score);save();return go('Progress')
 }
 save();cancelAudio()
 const n=nextSkill()
 modal('Exercise complete',`${advance?'<div class="callout">'+esc(advance)+'</div>':''}<p>${skills[i]} · ${mark}% ${i%2?'self-rating':'accuracy'}</p>${m?.assisted?'<small>Supported practice · saved without counting toward promotion.</small>':''}<p>${time(d.time[i])} of ${targets[i]} minutes practiced. Your time and results are saved separately.</p>
 <div class="actions">${btn('start','Continue '+skills[n].toLowerCase()+icon('arrow',16),'primary',n)}${btn('go','Today','secondary',0)}</div>`)
 $('finish').innerHTML=btn('go','Return to Today','primary',0)
 lesson=null;popup.addEventListener('close',()=>{if(!lesson&&$('finish'))go('Today')},{once:true})
}
function addMistake(bad,fix,why,i=lesson?.i??1){
 let m=s.mistakes.find(x=>x.bad===bad&&x.fix===fix)
 if(m){m.n++;m.done=false;m.date=date}else s.mistakes.unshift({bad,fix,why,date,i,n:1,done:false})
 schedule()
}


let utterance,recognizer,recording,soundURL,clipBusy=false
const voices=()=>window.speechSynthesis?.getVoices().filter(v=>v.lang.toLowerCase().startsWith('de'))||[]
function notice(msg){let n=$('voiceNotice');if(n)n.innerHTML=`<p class="note">${msg} ${btn('go','Voice settings','link',6)}</p>`;else toast(msg,6000)}
let voiceWorker,workerName,ctx,sound,voiceId=0,voiceTimeout
function localSpeech(t,b,speaker){
 const id=++voiceId,rate=Number($('rate')?.value||s.rate)
 const classic=speaker==='MMS'
 const parts=speechChunks(t)
 let next,waiting=false
 function fail(){
  if(voiceId!==id)return
  voiceWorker?.terminate();voiceWorker=null;cancelAudio()
  notice('Voice unavailable. Start Sprachfluss and connect to the internet for the first download, or select a different voice.')
 }
 function prepare(){
  if(!parts.length||waiting||next||id!==voiceId)return
  waiting=true
  voiceTimeout=setTimeout(fail,270000)
  const text=parts.shift()
  voiceWorker.postMessage({id,speaker,rate,text:classic?spokenGerman(text):text})
 }
 function play(){
  if(id!==voiceId||sound)return
  if(!next){if(!waiting)cancelAudio();return}
  sound=ctx.createBufferSource();sound.buffer=next;next=null
  if(classic)sound.playbackRate.value=rate
  sound.connect(ctx.destination)
  sound.onended=()=>{if(id===voiceId){sound=null;play()}}
  sound.start()
  markHeard(b)
  if(b)b.innerHTML=icon('pause',16)+'Stop'
  prepare()
 }
 try{
  ctx??=new AudioContext();ctx.resume().catch(fail)
  if(workerName!==speaker){voiceWorker?.terminate();voiceWorker=null;workerName=speaker}
  voiceWorker??=new Worker(classic?'/voice.js':'/piper.js',{type:'module'})
  utterance={}
  if(b){b.dataset.prev=b.innerHTML;b.classList.add('playing');b.innerHTML='Loading '+speaker+'…'}
  voiceWorker.onerror=fail
  voiceWorker.onmessage=({data})=>{
   if(id!==data.id||voiceId!==id)return
   clearTimeout(voiceTimeout);waiting=false
   if(data.error||!data.audio?.length)return fail()
   try{
    next=ctx.createBuffer(1,data.audio.length,data.rate)
    next.copyToChannel(data.audio,0)
    play()
   }catch{fail()}
  }
  prepare()
 }catch{fail()}
}
function markHeard(b){
 if(placementIndex===0)heardPassage()
 else if(lesson?.i===0&&b?.dataset.val==='all')lesson.heard=true
}
function cancelAudio(){
 clearTimeout(voiceTimeout);voiceId++
 if(voiceWorker&&workerName!=='MMS')voiceWorker.postMessage({id:voiceId})
 if(sound){sound.onended=null;sound.stop();sound=null}
 if(utterance){utterance.onend=null;utterance.onerror=null;window.speechSynthesis?.cancel();utterance=null}
 document.querySelectorAll('.playing').forEach(b=>{b.classList.remove('playing');b.innerHTML=b.dataset.prev})
}
function speak(t,b){
 const previous=b?.classList.contains('playing');cancelAudio()
 if(previous||!t?.trim())return
 if($('voiceNotice'))$('voiceNotice').innerHTML=''
 const selected=voiceSelection(s.voice)
 if(['Thorsten','Kerstin','MMS'].includes(selected))return localSpeech(t,b,selected)
 const chosen=voices().find(x=>x.name===selected)
 if(!chosen)return notice('That browser voice is unavailable. Select Thorsten or Kerstin.')
 let u=utterance=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=Number($('rate')?.value||s.rate)
 u.voice=chosen
 if(b){b.dataset.prev=b.innerHTML;b.classList.add('playing');b.innerHTML=icon('pause',16)+'Stop'}
 u.onend=()=>{if(u===utterance)cancelAudio()}
 u.onerror=()=>{if(u===utterance){cancelAudio();notice('Playback failed. Try another voice.')} }
 u.onstart=()=>{if(u===utterance)markHeard(b)};window.speechSynthesis.speak(u)
}
function stopRec(){
 if(recognizer){recognizer.onresult=null;recognizer.abort();recognizer=null}
}
function listen(target,b){
 if(recognizer){recognizer.stop();return}
 if(recording)return toast('Finish recording first.')
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!SR)return notice('Dictation unavailable. Try Chrome, or type your answer.')
 cancelAudio()
 let r=recognizer=new SR(),el=$(target),before=el.value,html=b.innerHTML
 r.lang='de-DE';r.continuous=true;r.interimResults=true
 r.onresult=e=>{
  el.value=(before+' '+Array.from(e.results,x=>x[0].transcript).join(' ')).trim()
  el.dispatchEvent(new Event('input',{bubbles:true}))
 }
 r.onerror=e=>notice('Dictation stopped ('+esc(e.error)+'). Check microphone access or type instead.')
 r.onend=()=>{if(r===recognizer)recognizer=null;b.innerHTML=html}
 try{r.start();b.innerHTML=icon('pause',15)+'Stop dictation'}catch{recognizer=null;notice('Unable to start dictation.')}
}
async function record(b){
 if(recording){recording.stop();return}
 if(clipBusy)return
 cancelAudio();stopRec();let stamp=seq,stream
 try{
  clipBusy=true
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(seq!==stamp){stream.getTracks().forEach(t=>t.stop());return}
  let chunks=[],r=recording=new MediaRecorder(stream)
  r.ondataavailable=e=>chunks.push(e.data)
  r.onstop=()=>{
   recording=null;stream.getTracks().forEach(t=>t.stop());if(seq!==stamp)return
   if(soundURL)URL.revokeObjectURL(soundURL)
   soundURL=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}))
   $('playback').innerHTML=`<audio src="${soundURL}" controls></audio><small>Listen back before reviewing. This recording is temporary.</small>`
   b.innerHTML=icon('Speaking',17)+'Record again'
  }
  r.start();b.innerHTML=icon('pause',15)+'Stop recording'
  setTimeout(()=>{if(recording===r&&r.state==='recording')r.stop()},180000)
 }catch{stream?.getTracks().forEach(t=>t.stop());recording=null;notice('Recording unavailable. Allow microphone access or type your answer.')}
 finally{clipBusy=false}
}
function renderCorrections(items,i){
 if(!Array.isArray(items))return ''
 return items.slice(0,6).filter(m=>m&&typeof m.bad==='string'&&typeof m.fix==='string'&&typeof m.why==='string').map(m=>{
  addMistake(m.bad,m.fix,m.why,i)
  return `<div class="correction"><s>${esc(m.bad)}</s> → <b>${esc(m.fix)}</b><p>${esc(m.why)}</p></div>`
 }).join('')
}
function checkAnswer(){
 let t=$('answer').value.trim()
 if(!t&&!$('playback')?.querySelector('audio'))return toast('Write, dictate or record an answer first.')
 if(lesson.checked===t&&$('finish').innerHTML)return
 lesson.checked=t;lesson.score=[]
 const fixes=renderCorrections(hints(t),lesson.i)
 $('feedback').innerHTML=fixes||`<p>${t?'No match in the basic grammar rules. Compare your phrasing with the example.':'Replay your recording and compare it with the example.'}</p>`
 $('sample').hidden=false;finishBox()
}
function words(){
 let queue=due(s,date)
 view.innerHTML=title('Vocabulary','Save a phrase in context, then recall it at increasing intervals.')+
 `<div class="panel row wrap"><div><h2>${queue.length} due today</h2><small>${s.words.length} saved · ${d.reviews} reviews today</small></div>
 <div class="actions">${btn('word',icon('plus',17)+'Add card')}${btn('review','Review cards '+icon('arrow',17),'primary')}</div></div>
 <div class="row section"><h2>Saved cards</h2><input id="search" class="search" placeholder="Find a word" aria-label="Find a word"></div>
 <section class="panel" id="wordTable"></section>
 <div class="section"><h2>From today’s lesson</h2><div class="panel section">${wordList(vocabulary(unit))}</div></div>`
 table()
}
function table(){
 let list=s.words.filter(w=>norm(w.de+' '+w.en).includes(norm($('search').value)))
 $('wordTable').innerHTML=list.map(w=>`<div class="row item"><div class="grow"><b>${esc(w.de)}</b><small>${esc(w.en)}</small>${w.skills?.length?'<small class="ok">'+w.skills.map(i=>['Heard','Spoken','Read','Written'][i]).join(' · ')+'</small>':''}</div><small>${w.next<=date?'Due now':fmt(w.next)}</small>${btn('word','Edit','link',w.de+'|'+w.en)}</div>`).join('')||'<p>No matching cards. Try adding a phrase below.</p>'
}
function word(v){
 let [de,en]=v.split('|'),w=s.words.find(x=>x.de.toLowerCase()===de.toLowerCase())
 if(!en&&de.length>=3)en=allWords().find(x=>norm(x.split('|')[0])===norm(de))?.split('|')[1]
 modal(w?'Edit card':'Save vocabulary',`<div class="form">${field('German',`<input id="de" maxlength="160" value="${esc(w?.de||de)}">`)}${field('Meaning or explanation',`<input id="en" maxlength="240" value="${esc(w?.en||en)}">`)}
 <div><b>I can recognize or use this phrase</b><div class="actions tags">${['By ear','Speaking','Reading','Writing'].map((t,i)=>`<label class="flex"><input type="checkbox" id="kn${i}" ${w?.skills?.includes(i)?'checked':''}>${t}</label>`).join('')}</div></div>
 <div class="actions">${btn('saveword','Save card','primary',s.words.indexOf(w))}${btn('listenword',icon('sound',16)+'Hear it')}${w?btn('removeWord','Delete','link',s.words.indexOf(w)):''}</div></div>`)
}
function reviewCard(any=false){
 let q=due(s,date);card=q[0]||(any?s.words.slice().sort((a,b)=>a.next.localeCompare(b.next))[0]:null)
 if(!card){
  if(!s.words.length){popup.close();return toast('Save your first card to start reviewing.')}
  return modal('All caught up',`<p>Next review on ${fmt(s.words.map(w=>w.next).sort()[0])}.</p>${btn('early','Practice early','secondary')}`)
 }
 modal('Recall the meaning',`<div class="flash"><h1>${esc(card.de)}</h1>${btn('play',icon('sound',17)+'Listen','quiet','card')}<div id="reveal">${btn('flip','Reveal answer','primary')}</div></div>`)
}
function mistakes(){
 const list=s.mistakes.map((m,i)=>[m,i]).filter(([m])=>!m.done)
 view.innerHTML=title('Mistakes','Review missed answers and corrections in your next practice session.')+
 `<section class="panel"><div class="row"><h2>${list.length} to revisit</h2><small>${s.mistakes.length-list.length} resolved</small></div>
 ${list.map(([m,i])=>`<div class="item"><div class="row"><small>${skills[m.i]} · ${fmt(m.date)} · ${m.n}×</small>${btn('drill','Practice again','link',i)}</div><p><s>${esc(m.bad)}</s> → <b>${esc(m.fix)}</b></p><p>${esc(m.why)}</p>${btn('resolve','Mark resolved','secondary',i)}</div>`).join('')||'<p>Your review queue is empty. Incorrect answers and tutor corrections will appear here.</p>'}</section>`
}
function progress(){
 let dates=Array.from({length:7},(_,i)=>shift(date,i-6)),mins=dates.map(k=>min(sum(s.days[k]?.time||[])))
 let tests=Object.keys(s.days).filter(k=>s.days[k].assessment).sort().reverse()
 view.innerHTML=title('Progress','Based on completed exercises and active study time.')+
 `<div class="row wrap panel reminder"><div><b>Practice levels</b><small>${skills.map((n,i)=>n+' '+readLevel(s,i)).join(' · ')}</small></div>${btn('go','View levels','link',7)}</div><div class="stats">${[[sum(mins)+' min','Last 7 days'],[s.history.length,'Exercises'],[streak(s,date),'Day streak'],[s.words.filter(w=>w.stage>=4).length,'Cards at 14+ days']].map(([n,k])=>`<div class="panel"><h2>${n}</h2><small>${k}</small></div>`).join('')}</div>
 <div class="twocol section"><section class="panel"><h2>Study time</h2><div class="chart">${dates.map((dt,i)=>`<div><small>${mins[i]}</small><i style="height:${3+125*mins[i]/Math.max(...mins,10)}px"></i><small>${fmt(dt,{weekday:'short'})}</small></div>`).join('')}</div></section>
 <section class="panel"><h2>Recent performance</h2>${skills.map((k,i)=>`<div class="row item"><b>${k}</b><small>${i%2?'Self-rated':'Accuracy'}</small><b>${results(s,i)===null?'—':results(s,i)+'%'}</b></div>`).join('')}<small>Up to 12 exercises per skill. These scores are not CEFR certifications.</small></section></div>
 <section class="panel section"><div class="row wrap"><h2>Weekly check-in</h2>${btn('assess','Start check-in','primary')}</div><p>Complete one task per skill. Rate your own speaking and writing. Compare your results week by week.</p>
 ${tests.slice(0,8).map(dt=>`<div class="item"><b>${fmt(dt)}</b><p>${s.days[dt].assessment.map((v,i)=>skills[i]+' '+v+'%').join(' · ')}</p></div>`).join('')}</section>
 <section class="panel section"><h2>Recent exercises</h2>${s.history.slice(-10).reverse().map(x=>`<div class="row item">${badge(x.i)}<div class="grow"><b>${esc(x.title)}</b><small>${skills[x.i]} · ${fmt(x.date)}</small></div><b>${x.score}%</b></div>`).join('')||'<p>Finish your first exercise to see it here.</p>'}</section>`
}
function connectedNote(){return `<small>Using ChatGPT plan · ${usage}${temporary?' · Session only. Sign in again after closing the server.':''}</small>`}
function tutor(){
 const roles=['Everyday conversation','Job interview','University oral exam','Debate']
 view.innerHTML=title('AI Tutor','Practice in German. Ask for a rephrasing whenever a sentence feels too fast.')+
 `<section class="panel"><div class="row wrap"><select id="role" aria-label="Conversation type">${opts(roles,s.role)}</select>${btn('reset','New conversation','link')}</div>
 ${connected?connectedNote():`<div class="callout"><b>Connect ChatGPT to start a conversation</b><p>Use your eligible plan for live replies, corrections and interview practice. You can still practice with the built-in prompts.</p><div class="actions">${btn('go','Connection settings','primary',6)}${btn('start','Speaking practice','secondary',1)}</div></div>`}
 <div id="messages">${s.chat.map((m,i)=>`<div class="bubble ${m.me?'self':''}"><small>${m.me?'You':'Tutor'}</small><div class="prose">${esc(m.t)}</div>${m.me?'':btn('play',icon('sound',15)+'Listen','link',i)+(m.fixes||[]).map(x=>'<div class="correction">'+esc(x.bad)+' → '+esc(x.fix)+'<p>'+esc(x.why)+'</p></div>').join('')+wordList(m.words||[])}</div>`).join('')}</div>
 ${connected?`<div id="voiceNotice"></div>${area('message','Schreib etwas oder starte mit einer Frage …',s.drafts.message)}<div class="row">${btn('mic',icon('Speaking',16)+'Dictate','secondary','message')}${btn('send','Send '+icon('arrow',17),'primary')}</div>`:''}</section>`
 if(s.chat.length&&connected)$('message').scrollIntoView({block:'nearest'})
}
function settings(){
 view.innerHTML=title('Settings')+`<section class="panel appearance">
 <div><h2 id="appearanceTitle">Appearance</h2><small>Saved automatically in this browser.</small></div>
 <div role="group" aria-labelledby="appearanceTitle" class="themeOptions">
 ${Object.entries(themes).map(([mode,symbol])=>`<button data-act="theme" data-val="${mode}" aria-pressed="${preference===mode}">${icon(symbol,17)}${mode[0].toUpperCase()+mode.slice(1)}</button>`).join('')}
 </div></section><div class="twocol">
 <section class="panel form"><h2>Learning plan</h2>
 ${field('First name',`<input id="name" maxlength="24" value="${esc(s.name)}">`)}
 ${btn('go','Manage skill levels '+icon('chev',16),'secondary',7)}
 ${field('Daily time',`<select id="goal">${Object.keys(goals).map(m=>`<option value="${m}" ${s.goal==m?'selected':''}>${m} min</option>`).join('')}</select>`)}
 <label class="flex"><input type="checkbox" id="adaptive" ${s.adaptive?'checked':''}>Adaptive study time</label>
 <small>When recent scores differ by at least 15 points, shift up to 5 minutes on standard days to your weaker skill.</small>${btn('prefs','Save settings','primary')}</section>
 <section class="panel form"><h2>ChatGPT</h2>
 ${connected?connectedNote():'<small>Disconnected</small>'}
 <p>AI lessons, conversations and feedback send the relevant text, level and recent mistakes to OpenAI. Usage counts toward your ChatGPT allowance. Sign-in requires plan permission.</p>
 ${connected?'<div id="models"></div>'+btn('models','Load available models')+btn('logout','Disconnect','quiet'):btn('login','Sign in with ChatGPT','dark')}
 <small>This is a personal local app. You can use the built-in exercises without signing in.</small></section>
 <section class="panel form"><h2>Audio & speech</h2>
 <div id="voiceList"></div>${field('Playback speed',`<select id="rate">${opts([0.65,0.8,0.9,1,1.1,1.2],s.rate)}</select>`)}
 <label class="flex"><input type="checkbox" id="auto" ${s.auto?'checked':''}>Read tutor replies aloud</label>
 ${btn('play',icon('sound',17)+'Test voice','secondary','test')}<div id="voiceNotice"></div><small>Piper runs locally. First play downloads about 93 MB, then 63 MB for the second voice. <a href="https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE" target="_blank" rel="noreferrer">German Piper voices</a> · The original <a target="_blank" rel="noreferrer" href="https://huggingface.co/facebook/mms-tts-deu">Meta MMS</a> voice is for non-commercial use (CC BY-NC 4.0).</small></section>
 <section class="panel form"><h2>Local data</h2><p>Progress is saved in this browser and synced to the userdata folder beside the launcher. Exports include study history and conversations. Credentials are excluded.</p>
 ${btn('export','Export progress') }<label>Restore from a JSON export<input id="restore" type="file" accept=".json"></label>${btn('restore','Restore progress')}${btn('quit','Stop local server','quiet')}</section></div>`
 listVoices();showModels()
}
function listVoices(){
 if(!$('voiceList'))return
 const selected=voiceSelection(s.voice)
 const options=[['Thorsten','Thorsten · Piper'],['Kerstin','Kerstin · Piper'],['MMS','Original · Meta MMS'],...voices().map(v=>[v.name,v.name])]
 if(!options.some(([value])=>value===selected))options.push([selected,selected+' (unavailable)'])
 $('voiceList').innerHTML=field('German voice',`<select id="voice">${options.map(([value,label])=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`).join('')}</select>`)
}
window.speechSynthesis?.addEventListener('voiceschanged',listVoices)
function showModels(){if($('models')&&models.length)$('models').innerHTML=field('Tutor model','<select id="model">'+models.map(m=>`<option value="${esc(m.id)}" ${s.model===m.id?'selected':''}>${esc(m.name)}</option>`).join('')+'</select>')}
async function tutorRequest(task,b){
 if(checking)return
 if(!connected)return go('Settings')
 let context={level:readLevel(s,task==='chat'?1:task==='lesson'?selected:lesson.i),levels:Object.fromEntries(skills.map((name,i)=>[name,readLevel(s,i)])),practice:s.mistakes.filter(m=>!m.done).slice(0,3).map(m=>m.fix)}
 if(task==='chat'){
  let t=$('message').value.trim();if(!t)return toast('Enter a message first.')
  Object.assign(context,{scenario:$('role').value,history:s.chat.slice(-10).map(m=>({role:m.me?'learner':'tutor',text:m.t})),learner:t})
 }else if(task==='feedback'){
  if(!$('answer').value.trim())return toast('Type or dictate an answer for feedback.')
  Object.assign(context,{prompt:lesson.i===1?lesson.l.speak:lesson.l.write,learner:$('answer').value})
 }else{context.topic=$('topic').value.trim()||'Student life in Duisburg';popup.close()}
 const token=seq,html=b.innerHTML
 checking=true;b.textContent='Working…';b.disabled=true
 try{
  let out=await api('tutor',{task,model:s.model,context})
  if(seq!==token)return
  let ws=cleanWords(out.words)
  if(task==='lesson'){
   if(!['title','sub','audio','text','speak','write','example','model'].every(k=>typeof out[k]==='string'&&out[k].trim())||!['aq','rq'].every(k=>Array.isArray(out[k])&&out[k].length===4&&out[k].every(v=>typeof v==='string'))||ws.length<3)throw Error('Lesson format was incomplete. Please retry.')
   s.custom.push({...out,words:ws});save();start(selected,pool().length-1);return
  }
  if(typeof out.reply!=='string')throw Error('Tutor did not return a reply.')
  let fixes=Array.isArray(out.corrections)?out.corrections.filter(x=>x&&typeof x.bad==='string'&&typeof x.fix==='string'&&typeof x.why==='string').slice(0,6):[]
  const markup=renderCorrections(fixes,task==='chat'?1:lesson.i)
  if(task==='chat'){
   s.chat.push({me:true,t:context.learner},{me:false,t:out.reply,fixes,words:ws});s.drafts.message='';tutor();if(s.auto)speak(out.reply)
  }else{
   $('feedback').innerHTML=`<div class="callout prose">${esc(out.reply)}</div>${markup}${wordList(ws)}`
   $('sample').hidden=false;finishBox()
  }
  save()
 }catch(e){modal('Tutor unavailable',`<p>${esc(e.message)}</p>${usage}`)}
 finally{if(seq===token)checking=false;b.disabled=false;b.innerHTML=html}
}


async function action(b){
 let a=b.dataset.act,v=b.dataset.val??'',n=Number(v)
 switch(a){
  case 'place':placementScreen(n);break
  case 'testPlay':speak(tests[0][s.placement[0].rank].text,b);break
  case 'placeScore':case 'tooHard':placeScore(a==='tooHard');break
  case 'manual':modal(skills[n]+' level','<p>Choose your practice difficulty. This resets the promotion streak and unfinished check for this skill only.</p>'+levels.map((l,j)=>btn('rank',l+(s.profile[n].rank===j?' ✓':''),'choice',n+','+j)).join(''));break
  case 'rank':{
   let [i,r]=v.split(',').map(Number);setRank(s,i,r,'Manual',date);save();go('Skill levels');break
  }
  case 'switchTheme':setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');break
  case 'theme':setTheme(v);break
  case 'menu':$('nav').classList.toggle('show');break
  case 'go':go(pages[n]);break
  case 'close':popup.close();break
  case 'goal':goalPicker();break
  case 'setgoal':s.goal=n;setup();save();popup.close();today();break
  case 'start':start(v===''?nextSkill():n);break
  case 'select':selected=n;practice();break
  case 'open':start(selected,n);break
  case 'assess':start(0,(unit+5)%lessons.length,true);break
  case 'import':{
   let file=$('clip').files[0],audio=$('script').value.trim()
   if(!file||!audio)return toast('Select a recording and add the matching transcript.')
   start(0,-1,false,{file,audio,words:[],title:'Personal dictation'});break
  }
  case 'option':choose(n);break
  case 'dictCheck':checkDict();break
  case 'line':{
   let len=lesson.sentences.length
   cancelAudio();lesson.line=(lesson.line+n+len)%len
   $('lineno').textContent=(lesson.line+1)+' / '+len;break
  }
  case 'play':{
   let t=v==='test'?'Hallo! Unser Zug nach Duisburg kommt heute leider erst um halb acht. Wollen wir uns direkt am Bahnhof treffen?':v==='card'?card.de:v==='one'?lesson.sentences[lesson.line]:v==='dict'?lesson.sentences[lesson.dictLine]:v==='all'?lesson.l.audio:v==='text'?lesson.l.text:v==='speak'?lesson.l.speak:s.chat[n].t
   speak(t,b);break
  }
  case 'mic':listen(v,b);break
  case 'record':await record(b);break
  case 'reveal':if(lesson.module&&!$('finish'))lesson.module.assisted=true;$('transcript').hidden=!$('transcript').hidden;b.textContent=$('transcript').hidden?'Show transcript':'Hide transcript';break
  case 'sample':if(lesson.module&&!$('answer').value.trim()&&!$('playback')?.querySelector('audio'))lesson.module.assisted=true;$('sample').hidden=!$('sample').hidden;b.textContent=$('sample').hidden?'Show example':'Hide example';break
  case 'check':checkAnswer();break
  case 'rate':lesson.score=[Math.round(n*100/3)];b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('chosen',b===x));break
  case 'finish':finish();break
  case 'word':word(v);break
  case 'listenword':speak($('de').value,b);break
  case 'saveword':{
   let de=$('de').value.trim(),en=$('en').value.trim()
   if(!de||!en||de.includes('|')||s.words.some((w,i)=>w.de.toLowerCase()===de.toLowerCase()&&i!==n)){ $('de').setCustomValidity('Enter a unique German term and a meaning.');$('de').reportValidity();$('de').setCustomValidity('');return}
   const known=[0,1,2,3].filter(i=>$('kn'+i).checked)
   if(n<0)s.words.unshift({de,en,next:date,stage:0,seen:0,skills:known});else Object.assign(s.words[n],{de,en,skills:known})
   save();popup.close();nav();if(page==='Vocabulary')words();toast('Card saved');break
  }
  case 'removeWord':if(confirm('Delete this vocabulary card?')){s.words.splice(n,1);save();popup.close();nav();if(page==='Vocabulary')words()}break
  case 'early':case 'review':reviewCard(a==='early');break
  case 'flip':$('reveal').innerHTML=`<h2>${esc(card.en)}</h2><p>How easily did you recall it?</p><div class="actions">${['Again','Good','Easy'].map((x,i)=>btn('grade',x,i===1?'primary':'secondary',i)).join('')}</div>`;break
  case 'grade':review(card,n,date);d.reviews++;if(!n)s.words.push(s.words.splice(s.words.indexOf(card),1)[0]);save();words();nav();if(!n&&countDue()===1){popup.close();toast('Still due. Review this card again after a break.')}else reviewCard();break
  case 'resolve':s.mistakes[n].done=true;save();popup.close();mistakes();break
  case 'drill':{
   let m=s.mistakes[n]
   modal('Recall the correction',`<p>${esc(m.why)}</p><p><s>${esc(m.bad)}</s></p>${area('rewrite','Write the corrected answer…')}<div id="result">${btn('compare','Compare','primary',n)}</div>`);break
  }
  case 'compare':$('result').innerHTML=`<p>${norm($('rewrite').value)===norm(s.mistakes[n].fix)?'Correct!':'Suggested answer'}</p><p>${esc(s.mistakes[n].fix)}</p>${btn('resolve','Mark resolved','primary',n)}`;break
  case 'prefs':s.name=$('name').value.trim()||'Orbay';s.goal=Number($('goal').value);s.adaptive=$('adaptive').checked;setup();save();nav();toast('Plan updated');break
  case 'login':location.assign((await api('login')).url);break
  case 'logout':{
   let result=await api('logout');connected=false;models=[];s.model='';save();settings()
   toast(result.revoked?'Disconnected':'Disconnected locally. Review access in ChatGPT settings.',6500);break
  }
  case 'models':models=await api('models');showModels();break
  case 'generate':if(!connected){modal('Create an AI lesson','<p>Connect ChatGPT in Settings for new lessons tailored to your recent mistakes.</p>'+btn('go','Open settings','primary',6));return}
   modal('New lesson',field('Topic','<input id="topic" maxlength="160" placeholder="A phone interview, housing, a lecture …">')+connectedNote()+'<div class="section">'+btn('make','Generate','primary')+'</div>');break
  case 'make':toast('Generating your lesson…');await tutorRequest('lesson',document.querySelector('[data-act=generate]'));break
  case 'ai':await tutorRequest('feedback',b);break
  case 'send':await tutorRequest('chat',b);break
  case 'reset':if(!s.chat.length||confirm('Clear this conversation? Saved vocabulary and mistakes will stay.')){s.chat=[];s.drafts.message='';save();tutor()}break
  case 'export':{
   let url=URL.createObjectURL(new Blob([JSON.stringify({app:'Sprachfluss',version:1,data:s},null,2)],{type:'application/json'}))
   let a=document.createElement('a');a.href=url;a.download='Sprachfluss-'+date+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);break
  }
  case 'restore':{
   let f=$('restore').files[0];if(!f||f.size>9000000)return toast('Choose a small Sprachfluss export.')
   let x=JSON.parse(await f.text()),z=x.data
   if(x.app!=='Sprachfluss'||x.version!==1||!z||!Object.hasOwn(goals,z.goal)||!['B1','B2','C1'].includes(z.level)||!['words','custom','chat','history','mistakes'].every(k=>Array.isArray(z[k]))||!Object.keys(z.days).every(t=>/^\d{4}-\d\d-\d\d$/.test(t)&&z.days[t].time.every(Number.isFinite)&&z.days[t].count.every(Number.isFinite)))return toast('Invalid study export.')
   if(confirm('Replace your current progress with this trusted backup?')){s={...empty(),...z};setup();await save();go('Today')}break
  }
  case 'retry':retry();break
  case 'reload':location.reload();break
  case 'latest':{
   if(!confirm('Discard this tab’s unsynced changes and load the latest local save? Export first if you need this copy.'))break
   try{await api('state')}catch{return toast('Open Start-Sprachfluss.cmd first.')}
   s=null;journal.abandon();location.reload();break
  }
  case 'quit':if(confirm('Stop the study app? Use the launcher to reopen it.')){await save();if(journal.pending||saving||journal.conflict||offline)return toast('Please wait for progress to save.');await api('quit');document.body.innerHTML='<main><h1>Bis bald!</h1><p>Use Start-Sprachfluss.cmd to study again.</p></main>';s=null}break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]')
 if(b&&!b.disabled)action(b).catch(e=>toast(e.message,6000))
 if(e.target.closest('.navlink,.brand,.profile')){e.preventDefault();go(pages[Number(e.target.closest('a').hash.slice(1))])}
})
document.addEventListener('input',e=>{
 if(e.target.id==='placeDraft'){s.placement[placementIndex].draft=e.target.value;$('pwc').textContent=wordTotal(e.target.value)+' words';schedule()}
 if(e.target.id==='search')table()
 if(e.target.id==='answer'&&lesson){s.drafts[key()]=e.target.value;wordCount();schedule()}
 if(e.target.id==='message'){s.drafts.message=e.target.value;schedule()}
})
document.addEventListener('change',e=>{
 let {id,value,checked}=e.target
 if(id==='autoLevel'){s.autoLevel=checked;save()}
 if(id==='none'&&checked)for(let j=0;j<3;j++)$('criterion'+j).checked=false
 if(id.startsWith('criterion')&&checked)$('none').checked=false
 if(placementIndex!==null&&e.target.closest('.test')&&['radio','checkbox'].includes(e.target.type)){
  const run=s.placement[placementIndex]
  run.choices=Object.fromEntries([...view.querySelectorAll('.test input:checked')].map(el=>[el.id||el.name,el.value]))
  schedule()
 }
 if(id==='voice'||id==='rate')cancelAudio()
 if(['role','model','rate','voice','auto'].includes(id)){
  if(id==='role'&&s.chat.length){if(!confirm('Start a new chat for this scenario?')){e.target.value=s.role||'Everyday conversation';return}s.chat=[];$('messages').innerHTML=''}
  s[id]=id==='auto'?checked:id==='rate'?Number(value):value;schedule()
 }
})
for(let k of ['pointerdown','keydown','input','wheel','touchstart'])document.addEventListener(k,()=>lastActive=Date.now(),{passive:true})
setInterval(()=>{
 if(!s)return
 if(date!==day()){date=day();setup();if(page==='Today')today()}
 if(document.hidden||popup.open||(!lesson&&!(page==='AI Tutor'&&connected))||Date.now()-lastActive>90000&&!utterance&&!recording&&!recognizer)return
 let i=lesson?.i??1
 d.time[i]++
 if($('timer'))$('timer').textContent=time(d.time[i])+' / '+targets[i]+' min'
 if(d.time[i]===targets[i]*60)toast('Daily '+skills[i].toLowerCase()+' goal reached!')
 if(++timer%10===0)save()
},1000)
function saveOnLeave(){
 if(!s||!journal)return
 if(lesson||page==='AI Tutor'&&connected)save(true)
 else if(journal.pending)flush(true)
}
function reconnect(){if(s&&reconnecting&&!saving)retry()}
window.addEventListener('pagehide',saveOnLeave)
window.addEventListener('online',reconnect)
window.addEventListener('focus',reconnect)
document.addEventListener('visibilitychange',()=>document.hidden?saveOnLeave():reconnect())
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
try{
 let storage,state
 try{storage=window.localStorage}catch{}
 try{state=await api('state')}catch{reconnecting=offline=true}
 journal=openStudy(state,storage)
 s=journal.data;account(state)
 setup();route()
 if(journal.conflict)syncStatus()
 else if(offline){syncStatus(true);retryLater()}
 else if(journal.pending)flush()
 if(location.search){toast(connected?'ChatGPT connected.':'Sign-in unsuccessful. Check your account and plan permission.',7000);history.replaceState(null,'','/#6')}
}catch(e){view.innerHTML='<div class="panel"><h2>Could not open your study plan</h2><p>'+esc(e.message)+'</p>'+btn('reload','Retry')+'</div>'}
function criteria(i,r){
  const wording=i===1?[
   'Did you answer in full sentences, give a relevant detail and make yourself understood?',
   'Did you explain your point, give a reason and speak in connected sentences without a script?',
   'Did you give a clear position, develop an example and speak fluently using varied connectors?',
   'Did you qualify a claim, respond to a different viewpoint and use precise language without disruptive pauses?'
  ]:[
   'Did you state your purpose, include one concrete detail and write clear sentences?',
   'Did you cover each request, connect your ideas and use appropriate forms of address?',
   'Did you develop your reasoning, consider an alternative and use varied sentence structures accurately?',
   'Did you qualify your claims, anticipate objections and sustain a precise register throughout?'
  ]
  return wording[r]
}
function placementBanner(){
 const n=s.profile.filter(p=>p.source!=='Starter').length
 if(n===4)return ''
 return `<section class="banner row"><div class="flex"><span class="badge s0">${icon('Progress',21)}</span><div><b>${n?'Finish your placement check':'Find your starting levels'}</b><small>${n} of 4 skills set · Test one at a time, or start with the suggested levels.</small></div></div>${btn('go',n?'Continue check':'Check levels','secondary',7)}</section>`
}
function levelsHome(){
 const first=s.profile.findIndex(p=>p.source==='Starter')
 view.innerHTML=title('Skill levels','Each skill has its own practice level. Take one check now and return for the others later.')+
 `<div class="panel row wrap guide"><div class="grow"><h2>${first<0?'All four levels set':'Start at B1 and adjust'}</h2><p>Each check takes two or three rounds. Listening and reading use scored questions. Speaking and writing use your own assessment after a sample. These estimates guide practice and do not certify a CEFR level.</p></div>${first<0?btn('go','Go to today '+icon('arrow',16),'primary',0):btn('place','Check '+skills[first].toLowerCase()+' '+icon('arrow',16),'primary',first)}</div>
 <div class="twocol section">${skills.map((name,i)=>{
  let p=s.profile[i],run=s.placement[i],last=s.levelLog.filter(x=>x.i===i).at(-1)
  return `<section class="panel"><div class="flex">${badge(i)}<div class="grow"><h2>${name}</h2><small>${p.source}${p.changes.length?' · '+fmt(p.changes.at(-1).date):''}</small></div><strong class="bigLevel">${levels[p.rank]}</strong></div>
  <div class="ladder">${levels.map((l,j)=>`<span class="${p.rank===j?'on':''}">${l}</span>`).join('')}</div>
  <small>${i%2?'Self-assessed · 3 criteria per task':'Scored · 3 questions per passage'}</small>
  ${last?'<p class="historyLine">Last check · '+last.steps.map(x=>levels[x.rank]+' '+x.score+'/3').join(' → ')+'</p>':''}
  ${p.trail.length?'<small>Recent independent practice · '+p.trail.map(x=>x.score+'%').join(' / ')+'</small>':''}
  <div class="actions section">${btn('place',run?'Resume '+levels[run.rank]:last?'Retake check':'Start check','secondary',i)}${btn('manual','Set manually','link',i)}</div></section>`
 }).join('')}</div>
 <section class="panel section"><h2>How placement works</h2><p>Start at B1. Score 2 out of 3 to try B2, then C1. A missed B1 check leads to A2. A missed higher check keeps your last passed level. A2 is the starting floor.</p>
 <div class="twocol"><div><h3>B1 · Familiar situations</h3><p>Follow clear everyday speech, identify key details and explain a familiar experience in linked sentences.</p></div><div><h3>B2 · Arguments and trade-offs</h3><p>Follow longer explanations, interpret a viewpoint, compare options and defend a position with examples.</p></div></div>
 <small>Based on the <a href="https://rm.coe.int/16802fc0b1#page=15" target="_blank" rel="noreferrer">Council of Europe self-assessment grid</a>. Scoring thresholds are specific to Sprachfluss. Short synthetic clips cannot assess every aspect of real conversation.</small><hr><label class="flex"><input type="checkbox" id="autoLevel" ${s.autoLevel?'checked':''}>Advance each skill independently</label><p>Move up after scoring at least 80% in each of three different full scenarios at this level, across at least two days. Opening a transcript before finishing dictation, answering without starting the full clip, or opening a sample before attempting a response excludes that scenario from promotion. Listening scores weight comprehension at 80% and dictation at 20%. Low scores suggest an easier level without changing it automatically.</p><small>These rules are separate from the daily time allocation.</small></section>`
}
function heardPassage(){
 const run=s.placement[0]
 if(!run||placementHeard)return
 placementHeard=run.heard=true
 schedule()
}
function placementScreen(i){
 clean();page='Skill levels';placementIndex=i;placementHeard=false;nav()
 history.replaceState(null,'','#7')
 const run=s.placement[i]??={rank:1,steps:[],draft:''},r=run.rank,x=tests[i][r]
 let receptive=i%2===0
 placementOrder=receptive?x.items.map(()=>{let a=[1,2,3];for(let j=2;j>0;j--){let k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a}):null
 view.innerHTML=`<div class="row">${btn('go',icon('back',16)+'Save & exit','quiet',7)}<span class="pill">Placement · Round ${run.steps.length+1}</span></div>
 <div class="flex section">${badge(i)}<h1>${skills[i]} · ${levels[r]}</h1></div>
 <div class="panel section test"><div class="eyebrow">${receptive?'Comprehension':'Self-assessment'}</div>
 ${i===0?`<h2>Listen before answering</h2><div id="voiceList" class="section"></div><small>Piper downloads on first play · about 93 MB</small><p>Listen without a transcript. Replay if you need to. If playback fails, you can exit and set a provisional level manually.</p>${btn('testPlay',icon('play',16)+'Play passage','primary')}<div id="voiceNotice"></div>`:i===2?`<p lang="de" class="passage">${esc(x.text)}</p>`:`<p class="prompt" lang="de">${esc(x.prompt)}</p>
 <small>${i===1?'Speak aloud for '+lengths[0][r]+'. You can record and replay your answer or speak without a microphone.':'Aim for '+lengths[1][r]+' words. Try without translation tools.'}</small>
 ${i===1?`<div class="actions section">${btn('record',icon('Speaking',16)+'Record')}${btn('mic','Dictate','secondary','placeDraft')}</div><div id="playback"></div><div id="voiceNotice"></div><label class="flex section"><input id="spoken" type="checkbox">I have answered aloud</label>`:''}
 ${area('placeDraft',i===1?'Optional notes or dictation…':'Schreibe hier …',run.draft)}<small id="pwc">${wordTotal(run.draft)} words</small>
 <h3 class="section">Which did you manage independently?</h3>
 ${x.checks.map((t,j)=>`<label class="pick"><input type="checkbox" id="criterion${j}">${esc(t)}</label>`).join('')}<label class="pick"><input id="none" type="checkbox">None yet</label>`}
 ${receptive?x.items.map((q,j)=>`<fieldset><legend>${j+1}. ${esc(q[0])}</legend>${placementOrder[j].map(k=>`<label class="pick"><input type="radio" name="p${j}" value="${k}">${esc(q[k])}</label>`).join('')}</fieldset>`).join(''):''}
 <div class="actions section">${btn('placeScore','Check this round '+icon('arrow',16),'primary')}${btn('tooHard','Too difficult','quiet')}</div></div>`
 if(i===0){listVoices();placementHeard=run.heard===true}
 for(const el of view.querySelectorAll('.test input'))el.checked=run.choices?.[el.id||el.name]===el.value
 schedule()
}
function wordTotal(str){return str?.trim()?str.trim().split(/\s+/).length:0}
function placeScore(skip){
 let i=placementIndex,run=s.placement[i],r=run.rank,x=tests[i][r],score=0,feedback=''
 if(skip){
  if(!confirm('Record this round as too difficult and use an easier level where possible?'))return
 }else if(i%2===0){
  if(i===0&&!placementHeard)return toast('Play the passage first, or choose Save & exit if you cannot hear it.')
  let choices=x.items.map((q,j)=>document.querySelector('input[name=p'+j+']:checked')?.value)
  if(choices.some(v=>!v))return toast('Answer all three questions first.')
  score=choices.filter(v=>v==='1').length
  feedback=x.items.map((q,j)=>`<div class="item"><b>${esc(q[0])}</b><p>${choices[j]==='1'?'✓':'Correct answer ·'} ${esc(q[1])}</p></div>`).join('')
  if(i===0)feedback+='<details><summary>Review transcript</summary><p lang="de">'+esc(x.text)+'</p></details>'
 }else{
  if(i===1&&!$('spoken').checked)return toast('Answer aloud, then tick the confirmation.')
  if(i===3&&wordTotal($('placeDraft').value)<[12,25,45,65][r])return toast('Write a little more for this round, or choose Too difficult.')
  score=x.checks.filter((_,j)=>$('criterion'+j).checked).length
  if(!score&&!$('none').checked)return toast('Select the criteria you met, or choose None yet.')
  feedback='<p>'+x.checks.map((t,j)=>($('criterion'+j).checked?'✓ ':'– ')+esc(t)).join('<br>')+'</p>'
 }
 cancelAudio();stopRec();if(recording?.state==='recording')recording.stop()
 const result=assessStep(run,score);run.draft='';delete run.choices;delete run.heard
 if(result!==null){
  s.levelLog.push({date,i,steps:run.steps,rank:result})
  setRank(s,i,result,i%2?'Self-assessed':'Placement check',date)
 }
 save()
 const next=s.profile.findIndex(p=>p.source==='Starter')
 view.innerHTML=`<div class="flex section">${badge(i)}<h1>${skills[i]} · ${result===null?'Round complete':levels[result]}</h1></div><section class="panel section">
 <div class="eyebrow">${i%2?'Self-assessment':'Comprehension'} · ${levels[r]} · ${score}/3</div>
 <h2 class="section">${result===null?'Next round · '+levels[run.rank]:'Practice level saved · '+levels[result]}</h2>
 <p>${result===null?(score>=2?'You met at least two criteria. Try the next level.':'Let’s try a simpler task.'):r===0&&score<2?'A2 is the easiest setting. Take your time and use the built-in support.':'Only your '+skills[i].toLowerCase()+' setting changed. You can adjust it at any time.'}</p>
 <div class="actions">${result===null?btn('place','Continue to '+levels[run.rank],'primary',i):next>=0?btn('place','Check '+skills[next].toLowerCase(),'primary',next):btn('go','Start studying','primary',0)}${btn('go','All skill levels','secondary',7)}</div>${feedback}</section>`
 window.scrollTo(0,0)
}

