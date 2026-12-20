import {germanIds,spokenGerman} from './speech-text.js'
const base=new URL('/speech-v1/',self.location.origin).href
let voice,activeId
const recent=new Map()
async function binary(name){
 const response=await fetch(base+name)
 if(!response.ok)throw Error('Missing '+name)
 return response.arrayBuffer()
}
async function load(speaker){
 const [ort,{createPiperPhonemize},wasmBinary,dictionary,runtime,model]=await Promise.all([
  import(base+'ort.mjs'),import(base+'piper.mjs'),
  binary('piper_phonemize.wasm'),binary('piper_phonemize.data'),
  binary('ort-wasm-simd-threaded.wasm'),binary(speaker.toLowerCase()+'.onnx')
 ])
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmPaths=base
 ort.env.wasm.wasmBinary=runtime
 const session=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']})
 return async (text,rate)=>{
  let ids
  // Each CLI invocation needs fresh state. Reuse the downloaded bytes.
  const instance=await createPiperPhonemize({
   noInitialRun:true,wasmBinary:new Uint8Array(wasmBinary),
   getPreloadedPackage:()=>dictionary,
   print:line=>{ids=germanIds(JSON.parse(line).phoneme_ids)}
  })
  instance.callMain(['-l','de','--input',JSON.stringify([{text:spokenGerman(text)}]),'--espeak_data','/espeak-ng-data'])
  if(!ids?.length)throw Error('No phonemes')
  const duration=1/Math.min(1.25,Math.max(0.6,rate||1))
  const scales=speaker==='Kerstin'?[0.54,duration,0.4]:[0.63,duration,0.68]
  const {output}=await session.run({
   input:new ort.Tensor('int64',ids,[1,ids.length]),
   input_lengths:new ort.Tensor('int64',[ids.length]),
   scales:new ort.Tensor('float32',scales)
  })
  return output.data.slice()
 }
}
let queue=Promise.resolve()
self.onmessage=({data})=>{
 const {id,speaker,text,rate}=data
 activeId=id
 if(!text)return
 queue=queue.then(async()=>{
  if(activeId!==id)return
  const key=JSON.stringify([speaker,rate,text])
  let audio=recent.get(key)
  if(!audio){
   voice??=load(speaker)
   const synth=await voice
   if(activeId!==id)return
   audio=await synth(text,rate)
   if(recent.size>=24)recent.delete(recent.keys().next().value)
   recent.set(key,audio)
  }
  if(activeId===id)self.postMessage({id,audio,rate:22050})
 }).catch(()=>{voice=null;if(activeId===id)self.postMessage({id,error:true})})
}
