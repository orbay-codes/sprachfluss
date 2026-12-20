// Static app files only. Never intercept API calls, sign-in or model downloads.
const version='sprachfluss-shell-v4'
const files=new Set(['/','/app.js','/recovery.js','/icons.js','/style.css','/mark.svg',
 '/course.js','/lessons.js','/engine.js','/placement.js','/scenarios.js','/hafen.svg','/voice.js','/piper.js','/speech-text.js'])
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll([...files])
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('sprachfluss-shell-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==self.location.origin||url.search)return
 if(url.pathname.startsWith('/speech-v1/')){
  event.respondWith((async()=>{
   const cache=await caches.open('sprachfluss-voices-v1').catch(()=>null)
   const saved=await cache?.match(request)
   if(saved)return saved
   const response=await fetch(request)
   if(response.ok&&cache)try{await cache.put(request,response.clone())}catch{}
   return response
  })())
  return
 }
 if(!files.has(url.pathname))return
 event.respondWith((async()=>{
  try{
   const response=await fetch(request)
   if(response.ok){
    const copy=response.clone()
    try{await (await caches.open(version)).put(url.pathname,copy)}catch{}
   }
   return response
  }catch(error){
   const cached=await (await caches.open(version)).match(url.pathname)
   if(cached)return cached
   throw error
  }
 })())
})
