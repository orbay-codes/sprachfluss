import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync,sign} from 'node:crypto'
import {connection} from '../auth.mjs'
// Simulate a provider using ephemeral test-only identity data. No external traffic.
test('Local mock provider exercises signed login, Windows credential storage, model selection, streaming and sign-out',{skip:process.platform!=='win32'},async t=>{
 let store=new Map(),local=()=>connection(k=>store.get(k),(k,v)=>store.set(k,v),'http://127.0.0.1:8765')
 let a=local(),q=new URL(a.start().url).searchParams
 const issuer='https://auth.openai.com',id='test_client',json=x=>Response.json(x)
 let {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048})
 let b64=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url')
 let msg=b64({alg:'RS256',kid:'demo'})+'.'+b64({iss:issuer,aud:id,exp:Math.floor(Date.now()/1000)+120,sub:'qa',nonce:q.get('nonce')})
 const fakeJWT=msg+'.'+sign('RSA-SHA256',Buffer.from(msg),privateKey).toString('base64url')
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  if(url.endsWith('/oauth/token'))return json({access_token:'test_access_only',refresh_token:'test_refresh_only',scope:q.get('scope'),id_token:fakeJWT,expires_in:3600})
  if(url.endsWith('openid-configuration'))return json({issuer,jwks_uri:issuer+'/jwks',revocation_endpoint:issuer+'/revoke'})
  if(url.endsWith('/jwks'))return json({keys:[{...publicKey.export({format:'jwk'}),kid:'demo'}]})
  if(url.endsWith('/revoke'))return new Response('')
  assert.equal(options.headers.authorization,'Bearer test_access_only')
  if(url.endsWith('/models'))return json({models:[{slug:'mock',display_name:'Test',visibility:'list'}]})
  if(url.endsWith('/responses')){
   let body=JSON.parse(options.body);assert.equal(body.store,false);assert.equal(body.stream,true)
   return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:'{"reply":"Guten Tag!"}'})+'\n\ndata: {"type":"response.completed"}\n\n')
  }
  throw Error('Unexpected request')
 })
 q.set('code','sample');q.set('client_id',id)
 await a.finish(q)
 assert.equal(a.status().connected,true)
 assert.ok(!store.get('auth').includes('test_access_only'))
 if(a.status().temporary){assert.equal(store.get('auth'),'');t.diagnostic('DPAPI unavailable. Verified in-memory credentials only.')}
 let restored=a.status().temporary?a:local()
 assert.equal((await restored.reply({task:'chat',context:{learner:'Hallo'}})).reply,'Guten Tag!')
 assert.ok((await restored.disconnect()).revoked)
 assert.equal(restored.status().connected,false)
})

