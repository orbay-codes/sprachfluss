import test from 'node:test'
import assert from 'node:assert/strict'
import {openStudy} from '../public/recovery.js'
import {empty} from '../public/engine.js'

function storage(){
 const cache=new Map()
 return {getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k),cache}
}
const initial=()=>({database:'first',revision:7,data:empty(),connected:true,models:['excluded-model']})

test('placement choices survive a failed request, offline reload and sync',()=>{
 const db=storage(),state=initial(),a=openStudy(structuredClone(state),db)
 a.data.placement={0:{choices:{p0:'2'}}}
 a.change(a.data)
 a.begin()
 const b=openStudy(undefined,db)
 assert.equal(b.pending,true)
 assert.equal(b.data.placement[0].choices.p0,'2')
 b.data.placement[0].choices.p1='1'
 b.change(b.data)
 b.reconcile(state)
 assert.equal(b.begin().revision,7)
 b.confirm(8,false)
 const c=openStudy(undefined,db)
 assert.equal(c.pending,false)
 assert.equal(c.data.placement[0].choices.p1,'1')
 assert.doesNotMatch([...db.cache.values()].join(''),/connected|excluded-model/)
})

test('a committed save with a lost response does not trigger a duplicate save',()=>{
 const db=storage(),a=openStudy(initial(),db)
 a.data.goal=30
 a.change(a.data)
 const {data,writeId}=a.begin()
 const b=openStudy({database:'first',revision:8,data,lastWrite:writeId},db)
 assert.equal(b.pending,false)
 assert.equal(b.conflict,false)
 assert.equal(b.begin(),null)
})

test('new edits made during an interrupted save retain the right base revision',()=>{
 const db=storage(),a=openStudy(initial(),db)
 a.data.drafts.message='Guten'
 a.change(a.data)
 const {data,writeId}=structuredClone(a.begin())
 a.data.drafts.message='Guten Tag'
 a.change(a.data)
 const b=openStudy({database:'first',revision:8,data,lastWrite:writeId},db)
 assert.equal(b.begin().revision,8)
 assert.equal(b.data.drafts.message,'Guten Tag')
})

test('a different server save requires a choice and never overwrites the local draft',()=>{
 const db=storage(),a=openStudy(initial(),db)
 a.data.goal=30
 a.change(a.data)
 a.begin()
 const b=openStudy({...initial(),revision:8,lastWrite:'another'},db)
 assert.equal(b.conflict,true)
 assert.equal(b.begin(),null)
 assert.equal(openStudy(undefined,db).data.goal,30)
 b.abandon()
 assert.equal(openStudy({...initial(),revision:8},db).data.goal,90)
})

test('stale tab cannot replace pending work and reopening the same save is harmless',()=>{
 const db=storage(),a=openStudy(initial(),db),b=openStudy(initial(),db)
 a.data.goal=180
 a.change(a.data)
 assert.equal(a.conflict,false)
 b.data.goal=30
 b.change(b.data)
 assert.equal(b.conflict,true)
 assert.equal(b.begin(),null)
 b.abandon()
 assert.equal(openStudy(undefined,db).data.goal,180)
})

test('different folders on the same port keep separate recovery copies',()=>{
 const db=storage(),a=openStudy(initial(),db)
 a.data.goal=30
 a.change(a.data)
 const other={...initial(),database:'second'}
 a.reconcile(other)
 assert.equal(a.conflict,true)
 assert.equal(openStudy(other,db).data.goal,90)
 assert.equal(openStudy(initial(),db).data.goal,30)
})

test('blocked storage never claims a backup or prevents online saving',()=>{
 const db=storage()
 db.setItem=()=>{throw Error('Storage full')}
 const a=openStudy(initial(),db)
 a.change(a.data)
 assert.equal(a.safe,false)
 assert.equal(a.begin().revision,7)
 assert.throws(()=>openStudy(null,db),/Start-Sprachfluss/)
})
