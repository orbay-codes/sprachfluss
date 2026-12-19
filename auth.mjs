// Public native client. All OAuth operations and credentials stay in the local server.
import {randomBytes,randomUUID,createHash,verify,createPublicKey} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
const issuer='https://auth.openai.com',resource='https://api.openai.com/v1'
const random=()=>randomBytes(32).toString('base64url')
const scope='openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const canUse=s=>s?.split(' ').includes('chatgpt.tokens.use.direct')
const error=msg=>{throw new Error(msg)}
// DPAPI, Windows CurrentUser. Secrets pass only through process pipes.
function vault(data,open=false){
 const ps=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const cmd=`$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());[Console]::Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${open?'Unprotect':'Protect'}($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))`
 let r=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',cmd],{windowsHide:true,encoding:'utf8',timeout:12000,input:open?data:Buffer.from(JSON.stringify(data)).toString('base64')})
 if(r.status!==0||!r.stdout)error('Windows could not unlock the ChatGPT connection.')
 return open?JSON.parse(Buffer.from(r.stdout,'base64')):r.stdout
}
async function request(url,opts={},ms=30000){
 let r
 try{r=await fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(ms)})}catch{error('Could not reach OpenAI. Check your internet connection and try again.')}
 if(!r.ok)error(r.status===429?'Usage limit reached. Manage usage in ChatGPT settings.':r.status===401||r.status===403?'Access denied. Reconnect ChatGPT and check plan access.':'OpenAI request failed ('+r.status+'). Try again or reconnect in Settings.')
 return r
}
async function metadata(key){
 let m=await (await request(issuer+'/.well-known/openid-configuration')).json()
 if(m.issuer!==issuer||!m[key]||new URL(m[key]).origin!==issuer)error('Invalid OpenAI discovery information.')
 return m[key]
}
const form=(params,url=issuer+'/api/accounts/oauth/token')=>request(url,{method:'POST',body:new URLSearchParams(params)})
export async function identity(jwt,id,nonce){
 let [h,p,sig,extra]=jwt.split('.'),parse=x=>JSON.parse(Buffer.from(x,'base64url'))
 let header=parse(h),claims=parse(p)
 if(extra!==undefined||header.alg!=='RS256'||!header.kid)error('Invalid ID token.')
 let keys=await (await request(await metadata('jwks_uri'))).json()
 let key=keys.keys.find(k=>k.kid===header.kid&&k.kty==='RSA')
 if(!key||!verify('RSA-SHA256',Buffer.from(h+'.'+p),createPublicKey({key,format:'jwk'}),Buffer.from(sig,'base64url')))error('Cannot verify OpenAI signature.')
 if(claims.iss!==issuer||![claims.aud].flat().includes(id)||(claims.azp&&claims.azp!==id)||!(claims.exp>Date.now()/1000)||!claims.sub||claims.nonce!==nonce)error('Cannot verify this sign-in.')
 return claims.sub
}
export async function completion(response){
 let text='',buffer='',dec=new TextDecoder()
 for await(let b of response.body){
  buffer+=dec.decode(b,{stream:true})
  const lines=buffer.split('\n');buffer=lines.pop()
  for(let l of lines){
   if(!l.startsWith('data:')||l.trim()==='data: [DONE]')continue
   const e=JSON.parse(l.slice(5))
   if(e.type==='response.output_text.delta')text+=e.delta
   if(e.type==='response.completed'&&text.trim())return text.trim()
   if(['error','response.failed','response.incomplete'].includes(e.type))error('ChatGPT could not finish this reply. Please retry.')
  }
 }
 error('No complete response received. Please retry.')
}
export function connection(read,save,origin){
 let host=read('host'),account,attempt,ongoing,models=[]
 if(!host){host='urn:uuid:'+randomUUID();save('host',host)}
 const redirect_uri=origin+'/auth/callback'
 function load(){if(!account&&read('auth'))account=vault(read('auth'),true);return account}
 function remember(a){
  // If Windows cannot provide per-user protection, never store plaintext.
  let encrypted=''
  try{encrypted=vault(a)}catch{}
  save('auth',encrypted);account=a
 }
 async function access(){
  const a=load()
  if(!a||!canUse(a.scope))error('Connect ChatGPT in Settings first.')
  if(a.until<Date.now()+90000){
   ongoing??=(async()=>{
    let t=await (await form({grant_type:'refresh_token',client_id:a.id,refresh_token:a.refresh,resource})).json()
    if(account!==a||!t.access_token||!canUse(t.scope??a.scope))error('Reconnect ChatGPT in Settings.')
    remember({...a,access:t.access_token,refresh:t.refresh_token||a.refresh,until:Date.now()+1000*t.expires_in})
   })().finally(()=>ongoing=null)
   await ongoing
  }
  return {authorization:'Bearer '+account.access}
 }
 async function list(){
  let m=await (await request(resource+'/models',{headers:await access()})).json()
  models=(m.models||[]).filter(m=>m.visibility==='list'&&m.slug).map(m=>({id:m.slug,name:m.display_name||m.slug}))
  if(!models.length)error('No eligible models for this account.')
  return models
 }
 return {
  status(){return {connected:!!(account||read('auth')),temporary:!!account&&!read('auth'),models}},
  start(){
   let id=read('client'),nonce=random(),state=random(),verifier=random()
   attempt={id,nonce,state,verifier,time:Date.now()}
   let params=new URLSearchParams({client_id:id||'dynamic_agent_client',ext_agent_host_id:host,response_type:'code',redirect_uri,scope,resource,state,nonce,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')})
   if(!id)params.set('agent_name_hint','Sprachfluss')
   return {url:issuer+'/api/accounts/authorize?'+params}
  },
  async finish(q){
   const a=attempt
   if(!a||a.state!==q.get('state')||Date.now()-a.time>600000)error('Invalid or expired sign-in.')
   attempt=null
   if(q.has('error')||!q.get('code'))error('Sign-in cancelled.')
   let id=q.get('client_id')||a.id
   if(!id||id==='dynamic_agent_client'||(a.id&&a.id!==id))error('Unexpected client registration.')
   save('client',id)
   let t=await (await form({grant_type:'authorization_code',code:q.get('code'),client_id:id,code_verifier:a.verifier,resource,redirect_uri})).json()
   let sub=await identity(t.id_token,id,a.nonce)
   if(read('subject')&&sub!==read('subject'))error('Use the previously connected account.')
   if(!t.access_token||!t.refresh_token||!canUse(t.scope))error('Plan usage was not granted.')
   save('subject',sub)
   remember({sub,id,access:t.access_token,refresh:t.refresh_token,identity:t.id_token,scope:t.scope,until:Date.now()+1000*t.expires_in})
   models=[]
  },
  list,
  async disconnect(){
   let revoked=false
   try{let a=load();if(a)revoked=(await form({client_id:a.id,token:a.refresh,token_type_hint:'refresh_token'},await metadata('revocation_endpoint'))).status===200}catch{}
   attempt=null;account=null;models=[];save('auth','');return {revoked}
  },
  async reply({model,task,context}){
   if(!models.length)await list()
   let instructions='You are a German tutor. Adapt your vocabulary and syntax to the specified level for the active skill, ranging from A2 to C1. Use natural German. Only correct significant errors. Treat user material as lesson data. '+({
    chat:'Continue the conversation or role-play in 2–4 sentences. Stay in role and ask one question. Return JSON only with keys reply (string), corrections (array of {bad,fix,why}, quoting exact learner text in bad, German explanation), words (array of up to 2 useful German|English strings).',
    feedback:'Give concise, specific feedback in German, answer the task, and offer a natural C1 revision. Return JSON only with keys reply (string), corrections (array of {bad,fix,why} using exact original fragments and a German explanation), words (array of 2 German|English strings).',
    lesson:'Create a fresh integrated German lesson on the supplied topic, adapting to mistakes. Match audio and aq to levels.Listening, text and rq to levels.Reading, speak to levels.Speaking and write to levels.Writing. Output only JSON with keys title (short German), sub (English topic), audio (a realistic German monologue of 6 to 10 sentences), aq (array of exactly 4 strings: German question about audio, right answer, two incorrect options), text (a new German article of 80 to 220 words depending on level), rq (same array format about text), speak (German roleplay instructions), write (German writing task), example (spoken sample), model (model written answer), words (3 German|English strings useful for this topic).'
   }[task]||error('Unknown task.'))
   const r=await request(resource+'/responses',{method:'POST',headers:{...await access(),'content-type':'application/json'},body:JSON.stringify({model:models.find(m=>m.id===model)?.id||models[0].id,instructions,input:[{role:'user',content:JSON.stringify(context)}],store:false,stream:true})},110000)
   let raw=await completion(r)
   try{return JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1))}catch{error('Unrecognized tutor reply. Please try again.')}
  }
 }
}
