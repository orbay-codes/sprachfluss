import {getAsset} from './speech.mjs'
import {randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,mkdirSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {connection} from './auth.mjs'
import {empty} from './public/engine.js'

const root=dirname(fileURLToPath(import.meta.url))
const port=Number(process.env.SPRACH_PORT||8765), origin='http://127.0.0.1:'+port
const dir=process.env.SPRACH_DATA||join(root,'userdata')
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(join(dir,'study.sqlite'))
db.exec('PRAGMA busy_timeout=4000; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE IF NOT EXISTS progress(id INTEGER PRIMARY KEY, revision INTEGER, content TEXT)')
db.prepare('INSERT OR IGNORE INTO progress VALUES(1,0,?)').run(JSON.stringify(empty()))
db.prepare("INSERT OR IGNORE INTO meta(k,v) VALUES('database',?)").run(randomUUID())
const database=db.prepare("SELECT v FROM meta WHERE k='database'").get().v
const auth=connection(k=>db.prepare('SELECT v FROM meta WHERE k=?').get(k)?.v,(k,v)=>db.prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').run(k,v),origin)
const files={'/piper.js':'piper.js','/speech-text.js':'speech-text.js','/sw.js':'sw.js','/recovery.js':'recovery.js','/placement.js':'placement.js','/course.js':'course.js','/scenarios.js':'scenarios.js','/voice.js':'voice.js','/':'index.html','/app.js':'app.js','/engine.js':'engine.js','/lessons.js':'lessons.js','/style.css':'style.css','/hafen.svg':'hafen.svg','/icons.js':'icons.js','/favicon.ico':'mark.svg','/mark.svg':'mark.svg'}
const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'}
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'")
 const send=(v,code=200)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(v))}
 if(req.headers.host!=='127.0.0.1:'+port)return send({},403)
 let url=new URL(req.url,origin),path=url.pathname
 if(path==='/auth/callback'&&req.method==='GET'){
  let status='connected'
  try{await auth.finish(url.searchParams)}catch(e){status='failed'}
  res.writeHead(303,{location:'/?login='+status+'#settings'});return res.end()
 }
 if(req.method==='GET'&&path.startsWith('/speech-v1/')){
  if(req.headers['sec-fetch-site']!=='same-origin'||url.search)return send({},403)
  try{
   const bytes=await getAsset(path.slice('/speech-v1/'.length))
   if(!bytes)return send({},404)
   const mime=path.endsWith('.mjs')?'text/javascript':path.endsWith('.wasm')?'application/wasm':'application/octet-stream'
   res.writeHead(200,{'Content-Type':mime,'Content-Length':bytes.length,'Cache-Control':'private, max-age=31536000, immutable'})
   return res.end(bytes)
  }catch{return send({error:'Voice download unavailable or invalid.'},502)}
 }
 if(req.method==='GET'&&Object.hasOwn(files,path)){
  const file=files[path]
  if(file==='piper.js')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'")
  if(file==='voice.js') res.setHeader('Content-Security-Policy',"default-src 'none'; script-src https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/ 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co")
  try{
   let bytes=readFileSync(join(root,'public',file))
   res.writeHead(200,{'Content-Type':types[file.split('.').pop()]+'; charset=utf-8'})
   return res.end(bytes)
  }catch{return send({},404)}
 }
 if(req.method==='GET'&&path==='/health')return send({app:'Sprachfluss'})
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send({},403)
 try{
  let chunks=[],size=0
  for await(let b of req){size+=b.length;if(size>10000000)return send({},413);chunks.push(b)}
  const body=JSON.parse(Buffer.concat(chunks).toString())
  switch(path){
   case '/state':{const row=db.prepare('SELECT * FROM progress WHERE id=1').get();const data=JSON.parse(row.content),lastWrite=data._saveId;delete data._saveId;return send({database,lastWrite,revision:row.revision,data,...auth.status()})}
   case '/save':{
    if(!body.data?.days||!Array.isArray(body.data?.history)||!Number.isSafeInteger(body.revision))return send({},400)
    if(body.database!==undefined&&body.database!==database)return send({error:'This is a different study folder.'},409)
    // Keep the write receipt in the same atomic update as the data. A lost
    // response can then be distinguished from an edit made in another tab.
    delete body.data._saveId
    if(typeof body.writeId==='string'&&body.writeId.length===36)body.data._saveId=body.writeId
    const result=db.prepare('UPDATE progress SET content=?,revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(body.data),body.revision)
    return result.changes?send({revision:body.revision+1}):send({error:'Newer progress in another tab. Reload this page.'},409)
   }
   case '/login':return send(auth.start())
   case '/logout':return send(await auth.disconnect())
   case '/models':return send(await auth.list())
   case '/tutor':return send(await auth.reply(body))
   case '/quit':send({ok:true});server.close();return
   default:return send({},404)
  }
 }catch(e){send({error:e instanceof SyntaxError?'Invalid response. Please retry.':e.message||'Request failed.'},400)}
})
function openBrowser(){
 if(!process.argv.includes('--open')||process.env.SPRACH_NO_OPEN==='1')return
 const command=process.env.SPRACH_BROWSER||(process.platform==='win32'
  ? (process.env.SystemRoot?join(process.env.SystemRoot,'explorer.exe'):'explorer.exe')
  : process.platform==='darwin'?'open':'xdg-open')
 const child=spawn(command,[origin],{windowsHide:true,stdio:'ignore'})
 child.once('error',()=>console.warn('Could not open a browser. Open '+origin+' manually.'))
 child.unref()
}
server.on('error',async e=>{
 if(e.code==='EADDRINUSE'){
  try{if((await (await fetch(origin+'/health',{redirect:'error',signal:AbortSignal.timeout(2000)})).json()).app==='Sprachfluss'){openBrowser();return}}catch{}
 }
 console.error('Could not open '+origin+'. '+e.code);process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>{console.log('Sprachfluss is running at '+origin);openBrowser()})
