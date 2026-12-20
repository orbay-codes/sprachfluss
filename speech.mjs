// Expose only fixed, integrity-checked voice assets. No learner text leaves the browser.
import {createHash} from 'node:crypto'

const cdn='https://cdn.jsdelivr.net/npm/'
const ort=cdn+'onnxruntime-web@1.22.0/dist/'
const phon=cdn+'@diffusionstudio/piper-wasm@1.0.0/build/'
const model=speaker=>'https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/'+speaker+'/medium/de_DE-'+speaker+'-medium.onnx'
export const assets={
 'ort.mjs':[ort+'ort.wasm.min.mjs','6EF726F355B791129F7DDF3F62E7877A16B9B777ABE87004B8AB306E6B9CF265'],
 'ort-wasm-simd-threaded.mjs':[ort+'ort-wasm-simd-threaded.mjs','30DD851D9C00622940500F71DDD2FF8820C5CB65270816080175B958705385A8'],
 'ort-wasm-simd-threaded.wasm':[ort+'ort-wasm-simd-threaded.wasm','71AEF04959C5C1B6DE461B6538E2058E306610034A85AAD2742D0C7FD4533FE4'],
 'piper.mjs':[cdn+'@mintplex-labs/piper-tts-web@1.0.4/dist/piper-o91UDS6e.js','B5AC96981729547606FD026B8E3829AAD81E9E3C22308869D50473259C563283'],
 'piper_phonemize.wasm':[phon+'piper_phonemize.wasm','B777CD107A91D2BCC6A1EA46F2C26A662A7407394FE84589198AEAA83DD7A9D6'],
 'piper_phonemize.data':[phon+'piper_phonemize.data','29F1025EB23A5B5C192CD14A6EFBCE4509402FF265405072EE6F7D1A09B78F8C'],
 'thorsten.onnx':[model('thorsten'),'FD270EB3D1EBF91D763F8A0F949B1B1BEBDFEFAEA18C3AAF8577DD34536E064F'],
 'kerstin.onnx':[model('kerstin'),'C56D70475FB99248A20E60DAFBCD107475E60D7E01DEEC18BA65201D288D015D']
}
const pending=new Map()
async function loadAsset(name){
 const [url,hash]=assets[name]
 const response=await fetch(url,{signal:AbortSignal.timeout(240000)})
 if(!response.ok)throw Error('Voice download unavailable')
 const bytes=Buffer.from(await response.arrayBuffer())
 if(createHash('sha256').update(bytes).digest('hex').toUpperCase()!==hash)throw Error('Voice file did not match')
 return bytes
}
export function getAsset(name){
 if(!Object.hasOwn(assets,name))return null
 if(!pending.has(name))pending.set(name,loadAsset(name).finally(()=>pending.delete(name)))
 return pending.get(name)
}
