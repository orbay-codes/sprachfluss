export function sentences(text){
 const raw=String(text).trim()
 if(!raw)return []
 const segments=new Intl.Segmenter('de',{granularity:'sentence'}).segment(raw)
 return Array.from(segments,x=>x.segment.trim()).filter(Boolean)
}

// Split unusually long text at a word boundary before phonemizing it.
export function speechChunks(text){
 const chunks=[]
 for(let part of sentences(text)){
  while(part.length>235){
   const start=part.slice(0,235)
   const clause=Math.max(start.lastIndexOf(', '),start.lastIndexOf('; '))
   const cut=clause>=105?clause+1:start.lastIndexOf(' ')>0?start.lastIndexOf(' '):235
   chunks.push(part.slice(0,cut))
   part=part.slice(cut).trim()
  }
  if(part)chunks.push(part)
 }
 return chunks
}
export function spokenGerman(text){
 return text.normalize('NFC').replace(/\bbin['’]s\b/gi,'bin es')
  .replace(/\b([01]?\d|2[0-3])([:.])([0-5]\d)\b(\s*Uhr\b)?/gi,(original,h,sep,m,uhr)=>{
   if(sep==='.'&&!uhr)return original
   return Number(h)+' Uhr'+(Number(m)?' '+Number(m):'')
  })
  .replace(/\?{2,}/g,'?')
}
export function germanIds(phonemeIds){
 // This eSpeak build emits two unknown phones for short German "ur"
 // (kurz, durch, Duisburg). Both de_DE voices use 100 and 92 for ʊ and ɾ.
 const ids=phonemeIds.slice()
 for(let i=0;i+3<ids.length;i++){
  if(ids[i]===13&&ids[i+1]===0&&ids[i+2]===13&&ids[i+3]===0){
   ids[i]=100;ids[i+2]=92;i+=3
  }
 }
 return ids
}
export function voiceSelection(value){
 return !value||value==='Local German model'?'Thorsten':value
}
