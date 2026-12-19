// Optional, on-device fallback. The parent sends a single sentence at a time.
let voice
self.onmessage=async({data})=>{
 try{
  if(!voice){
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js')
   env.allowLocalModels=false
   env.backends.onnx.wasm.numThreads=1
   env.backends.onnx.wasm.proxy=false
   env.backends.onnx.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/'
   voice=await pipeline('text-to-speech','Xenova/mms-tts-deu',{quantized:true})
  }
  const {audio,sampling_rate}=await voice(data.text)
  self.postMessage({id:data.id,audio,rate:sampling_rate})
 }catch(err){
  self.postMessage({id:data.id,error:true})
 }
}
