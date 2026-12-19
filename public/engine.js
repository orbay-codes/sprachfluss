export const skills=['Listening','Speaking','Reading','Writing']
export const goals={30:[10,8,5,7],90:[30,25,15,20],180:[60,50,30,40]}
export function day(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function shift(date,n){let d=new Date(date+'T12:00:00'); d.setDate(d.getDate()+n); return day(d)}
export function empty(){
 return {name:'Learner',goal:90,level:'B2',rate:1,voice:'',auto:false,adaptive:true,days:{},history:[],mistakes:[],words:[],chat:[],drafts:{},custom:[],model:''}
}
export const todayLog=(s,date)=>s.days[date]??={time:[0,0,0,0],count:[0,0,0,0],reviews:0}
export function results(s,i,from=''){
 let h=s.history.filter(x=>x.i===i&&x.date>=from&&Number.isFinite(x.score)).slice(-12)
 return h.length?Math.round(h.reduce((n,x)=>n+x.score,0)/h.length):null
}
export function plan(s,date){
 let d=todayLog(s,date)
 if(!d.targets||d.goal!==s.goal||d.adaptive!==s.adaptive){
 let a=goals[s.goal].slice(),r=skills.map((_,i)=>results({...s,history:s.history.filter(h=>h.date<date)},i,shift(date,-14)))
 let order=r.map((v,i)=>[v,i]).filter(([v])=>v!==null).sort((a,b)=>a[0]-b[0])
 if(s.adaptive && order.length>=2 && order.at(-1)[0]-order[0][0]>=15){
 let give=order.at(-1)[1], n=Math.min(s.goal===30?2:s.goal===90?5:10,Math.floor(a[give]/3))
 a[order[0][1]]+=n;a[give]-=n
 }
 Object.assign(d,{targets:a,goal:s.goal,adaptive:s.adaptive})
 }
 return d.targets
}
export function due(s,date){return s.words.filter(w=>w.next<=date).sort((a,b)=>a.next.localeCompare(b.next))}
export function review(w,rating,date){
 w.stage=rating===0?0:Math.min(7,(w.stage||0)+rating)
 w.next=shift(date,[0,1,3,7,14,30,60,120][w.stage]);w.seen=(w.seen||0)+1
}
export function streak(s,date){
 let active=d=>s.days[d]&&(s.days[d].count.some(Boolean)||s.days[d].reviews||s.days[d].time.some(t=>t>=60))
 if(!active(date))date=shift(date,-1)
 let n=0;while(active(date)){n++;date=shift(date,-1)}return n
}
export const norm=t=>t.toLocaleLowerCase('de').replace(/[^\p{L}\d]+/gu,' ').trim()
export function matching(a,b){
 let x=norm(a).split(' '),y=norm(b).split(' '),d=Array.from({length:y.length+1},(_,i)=>i)
 for(let i=1;i<=x.length;i++){let p=d;d=[i];for(let j=1;j<=y.length;j++)d[j]=Math.min(p[j]+1,d[j-1]+1,p[j-1]+Number(x[i-1]!==y[j-1]))}
 return Math.round(100*(1-d.at(-1)/Math.max(x.length,y.length)))
}
export function hints(t){
 let rules=[
 [/\bich bin (?:sehr )?interessiert für\b/i,'Ich interessiere mich für …','sich interessieren für + Akkusativ oder interessiert sein an + Dativ'],
 [/\bich interessiere (?!mich\b)für\b/i,'Ich interessiere mich für …','Das Verb ist reflexiv.'],
 [/\bich warte (?:für|an) /i,'Ich warte auf …','warten auf + Akkusativ'],
 [/\bmit (?:ein|einen) /i,'mit einem … / mit einer …','Nach „mit“ steht der Dativ.'],
 [/\bich (?:habe|hab) (?:nach |zur |zum )?[^.,!?\n]{0,36}\b(?:gegangen|gekommen)\b/i,'Ich bin … gegangen / gekommen.','Bei einem Ortswechsel steht hier „sein“.'],
 [/\b(?:ich denke|ich glaube|ich hoffe),? das (?=ich |du |er |sie |wir |es )/i,'…, dass …','Der Nebensatz beginnt hier mit „dass“.'],
 [/\bich würde gerne zu (?=\w+en\b)/i,'Ich würde gerne …','Nach „würde“ steht der Infinitiv ohne „zu“.']
 ]
 return rules.filter(([r])=>r.test(t)).map(([r,fix,why])=>({bad:t.match(r)[0].trim(),fix,why}))
}

