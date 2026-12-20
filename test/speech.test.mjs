import test from 'node:test'
import assert from 'node:assert/strict'
import {speechChunks,sentences,spokenGerman,germanIds,voiceSelection} from '../public/speech-text.js'
import {material} from '../public/course.js'
import {lessons} from '../public/lessons.js'
import {tests} from '../public/placement.js'
import {getAsset,assets} from '../speech.mjs'
test('Listening defaults upgrade the previous local selection and retain explicit voices',()=>{
 for(const old of ['Local German model','',undefined])assert.equal(voiceSelection(old),'Thorsten')
 for(const choice of ['MMS','Kerstin','Thorsten','Deutsch (de-DE)'])assert.equal(voiceSelection(choice),choice)
})
test('German times stay together for replay and dictation',()=>{
 assert.deepEqual(sentences('Abfahrt um 19.30 Uhr. Kommst du mit?'),['Abfahrt um 19.30 Uhr.','Kommst du mit?'])
 assert.equal(spokenGerman("Ich bin's. Ab 09:00 bis 19.30 Uhr."),'Ich bin es. Ab 9 Uhr bis 19 Uhr 30.')
 assert.equal(spokenGerman('Am 12.05. geht es los.'),'Am 12.05. geht es los.')
})
test('Correct unknown short ur while retaining a question mark',()=>{
 assert.deepEqual(germanIds([1,0,23,0,120,0,13,0,13,0,32,0,13,0,2]),[1,0,23,0,120,0,100,0,92,0,32,0,13,0,2])
})
test('Every built-in listening passage can be chunked without losing words',()=>{
 const texts=tests[0].map(t=>t.text)
 for(let i=0;i<lessons.length;i++)for(let r=0;r<4;r++)for(let k=0;k<3;k++)texts.push(material(i,0,r,k).audio)
 texts.push('Guten Morgen, '.repeat(40)+'wie geht es dir?')
 for(const text of texts){
  let parts=speechChunks(text)
  assert.ok(parts.length&&parts.every(x=>x.length>0&&x.length<=235))
  assert.equal(parts.join('').replace(/\s/g,''),text.replace(/\s/g,''))
 }
})
test('Voice routes are restricted to pinned dependencies and reject invalid content',async t=>{
 for(const name of ['../auth.mjs','constructor','__proto__','https://example.com'])assert.equal(getAsset(name),null)
 for(const [url,hash] of Object.values(assets)){
  assert.ok(['cdn.jsdelivr.net','huggingface.co'].includes(new URL(url).hostname))
  assert.match(hash,/^[A-F0-9]{64}$/)
 }
 t.mock.method(globalThis,'fetch',async()=>new Response('wrong file'))
 const request=getAsset('thorsten.onnx')
 assert.equal(request,getAsset('thorsten.onnx'))
 await assert.rejects(request,/did not match/)
 await assert.rejects(getAsset('thorsten.onnx'),/did not match/)
})
