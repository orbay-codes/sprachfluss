import test from 'node:test'
import assert from 'node:assert/strict'
import {empty} from '../public/engine.js'
import {levels,tests,upgrade,setRank,assessStep,progression} from '../public/placement.js'
import {steps,material} from '../public/course.js'
import {lessons} from '../public/lessons.js'

test('A legacy profile gains independent starter levels without overwriting existing activity',()=>{
 const old=empty()
 old.history.push({date:'2026-12-01',score:85,i:0})
 old.words.push({de:'die Frist'})
 const copy=structuredClone(old)
 let s=upgrade(old)
 assert.deepEqual(s.profile.map(p=>levels[p.rank]),['B1','B1','B2','B1'])
 setRank(s,0,0,'Manual','2026-12-19')
 upgrade(s)
 assert.deepEqual(s.profile.map(p=>p.rank),[0,1,2,1])
 for(let [k,v] of Object.entries(copy))assert.deepEqual(s[k],v)
})
test('Every skill has a scored or rubric-based placement round for all four levels',()=>{
 for(let i=0;i<4;i++){
  assert.equal(tests[i].length,4)
  for(const x of tests[i]){
   if(i%2){assert.ok(x.prompt);assert.equal(x.checks.length,3)}
   else {assert.ok(x.text);assert.equal(x.items.length,3)
    for(let item of x.items)assert.equal(new Set(item).size,4)}
  }
 }
})
test('Two passes unlock C1, a miss retains the last pass, and A2 is the floor',()=>{
 for(let [scores,expected] of [[[2,2,2],3],[[3,3,1],2],[[2,1],1],[[1,3],0],[[0,0],0]]){
  let x={rank:1,steps:[]}
  for(let n=0;n<scores.length;n++)assert.equal(assessStep(x,scores[n]),n===scores.length-1?expected:null)
 }
})
test('Promotion checks 80% in each of 3 distinct topics over at least two days',()=>{
 const s=upgrade(empty())
 let tryIt=(index,n,date='2026-12-01',assist=false)=>progression(s,0,index,n,date,1,assist)
 tryIt(0,100);tryIt(0,100);tryIt(1,100);tryIt(2,100)
 assert.equal(s.profile[0].rank,1)
 tryIt(3,79,'2026-12-02');tryIt(4,100,'2026-12-02',true);tryIt(5,80)
 assert.equal(s.profile[0].rank,1)
 tryIt(6,80);assert.equal(s.profile[0].rank,1)
 tryIt(7,80,'2026-12-03')
 assert.deepEqual(s.profile.map(p=>p.rank),[2,1,2,1])
 assert.equal(s.profile[0].trail.length,0)
})
test('Repeated low scores suggest lowering only. Evidence from a different level is ignored.',()=>{
 let s=upgrade(empty()),msg
 for(let j=0;j<3;j++)msg=progression(s,2,j,54,'2026-12-0'+(j+1),2)
 assert.match(msg,/B1/);assert.equal(s.profile[2].rank,2)
 setRank(s,2,1,'Manual','2026-12-05')
 for(let j=0;j<3;j++)progression(s,2,j,100,'2026-12-0'+(j+1),2)
 assert.equal(s.profile[2].rank,1)
})
test('All 624 topic, skill, step and level combinations load with valid choices and longer texts at each level',()=>{
 let count=0
 for(let j=0;j<lessons.length;j++)for(let i=0;i<4;i++)for(let k=0;k<steps[i];k++){
  let previous=0
  for(let r=0;r<4;r++){
   const l=material(j,i,r,k)
   assert.equal(new Set(l.words).size,10)
   assert.ok(l.words.every(w=>w.split('|').length===2))
   let text=l[['audio','speak','text','write'][i]]
   assert.ok(text&&!text.includes('@')&&!text.includes('undefined'))
   if(i%2===0){
    assert.ok(l.questions.length>=(r===0?1:2));assert.ok(text.length>previous);previous=text.length
    for(let q of l.questions){assert.equal(q.length,4);assert.equal(new Set(q).size,4);assert.ok(q.every(x=>x.trim()))}
   }
   count++
  }
 }
 assert.equal(count,624)
})

