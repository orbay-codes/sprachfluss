import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,goals,plan,todayLog,review,due,streak,matching,hints,shift} from '../public/engine.js'
import {lessons} from '../public/lessons.js'
import {connection,completion} from '../auth.mjs'
const now='2026-12-19'
test('Every workload preserves total study time and four distinct skills',()=>{
 for(let goal of [30,90,180]){
  let s={...empty(),goal}
  assert.deepEqual(plan(s,now),goals[goal])
  s.history=[{date:now,i:2,score:100},{date:now,i:0,score:35}]
  assert.deepEqual(plan(s,now),goals[goal])
  let a=plan(s,shift(now,1))
  assert.ok(a[0]>goals[goal][0]&&a[2]<goals[goal][2])
  assert.equal(a.reduce((n,x)=>n+x),goal)
  assert.ok(a.every(x=>x>0))
 }
})
test('Study streak and review intervals cross calendar boundaries',()=>{
 let s=empty(),w={stage:0}
 s.words.push(w)
 review(w,1,'2026-12-31')
 assert.equal(due(s,'2026-12-31').length,0)
 assert.equal(due(s,'2027-01-01').length,1)
 review(w,2,w.next);assert.equal(w.next,'2027-01-08')
 review(w,0,w.next);assert.equal(w.stage,0)
 todayLog(s,'2026-12-31').reviews=1
 todayLog(s,'2027-01-01').count[0]++
 assert.equal(streak(s,'2027-01-02'),2)
 assert.equal(streak(s,'2027-01-03'),0)
})
test('Dictation ignores punctuation and case but detects missed words',()=>{
 assert.equal(matching('Wäre das schön?','wäre das schön'),100)
 assert.equal(matching('Das ist sehr gut.','Das ist gut'),75)
 assert.equal(matching('Hallo','Hallo Welt'),50)
 assert.ok(hints('Ich bin interessiert für KI.').length)
 assert.equal(hints('Ich interessiere mich für KI.').length,0)
})
test('Every topic has four tasks and unique answer choices',()=>{
 assert.ok(lessons.length>=12)
 for(let l of lessons){
  for(let k of ['audio','text','speak','write','example','model'])assert.ok(l[k].length>20)
  for(let q of [l.aq,l.rq])assert.equal(new Set(q).size,4)
  assert.equal(l.words.length,3)
  for(let w of l.words)assert.equal(w.split('|').length,2)
 }
})
test('Login uses state, a stable host, loopback and fresh PKCE. Invalid callbacks do not connect.',async()=>{
 let m=new Map(),a=connection(k=>m.get(k),(k,v)=>m.set(k,v),'http://127.0.0.1:8765')
 let q=new URL(a.start().url).searchParams,b=new URL(a.start().url).searchParams
 assert.equal(q.get('ext_agent_host_id'),b.get('ext_agent_host_id'))
 assert.equal(q.get('redirect_uri'),'http://127.0.0.1:8765/auth/callback')
 assert.notEqual(q.get('state'),b.get('state'))
 assert.notEqual(q.get('code_challenge'),b.get('code_challenge'))
 assert.equal(q.get('code_challenge_method'),'S256')
 await assert.rejects(a.finish(q),/Invalid/)
 b.set('error','access_denied');await assert.rejects(a.finish(b),/cancelled/)
 assert.ok(!a.status().connected)
})
test('Stream accepts completed replies and rejects partial text',async()=>{
 let event='data: {"type":"response.output_text.delta","delta":"Grüße!"}\n\n'
 assert.equal(await completion(new Response(event+'data: {"type":"response.completed"}\n\n')),'Grüße!')
 await assert.rejects(completion(new Response(event)),/complete/)
})

