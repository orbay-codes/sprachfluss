// Only study data is mirrored. Sign-in state, credentials and model lists stay out.
const prefix='sprachfluss.study.v1.'
export function openStudy(server,storage){
 let local,available=false
 const database=server?.database || read('last')
 const key=prefix+database
 function read(name){
  try{return storage.getItem(prefix+name)}catch{return null}
 }
 if(database)try{local=JSON.parse(read(database))}catch{}
 if(local?.database!==database||!local.data?.days||!Array.isArray(local.data.history)||!Number.isSafeInteger(local.revision))local=null
 if(!database||(!server&&!local))throw Error('Run Start-Sprachfluss.cmd and try again.')
 let tag=local?.tag
 available=!!local
 const entry=(local?.pending||!server)?local:fromServer(server)
 let conflict=false
 function fromServer(state){
  return {database,revision:state.revision,data:state.data,pending:false,writeId:null}
 }
 function persist(){
  try{
   let current
   try{current=JSON.parse(storage.getItem(key))}catch{}
   // A stale tab must never overwrite a new tab's pending edits.
   if(current&&!entry.pending&&!current.pending&&current.revision===entry.revision){
    tag=current.tag
    available=true
    storage.setItem(prefix+'last',database)
    return
   }
   if(current?.tag&&current.tag!==tag){
    available=false
    if(entry.pending)conflict=true
    return
   }
   const next=crypto.randomUUID()
   storage.setItem(key,JSON.stringify({...entry,tag:next}))
   tag=next
   storage.setItem(prefix+'last',database)
   available=true
  }catch{available=false}
 }
 function reconcile(state){
  if(state.database!==database)return conflict=true
  if(!entry.pending){
   if(entry.revision!==state.revision)return conflict=true
  }else if(entry.revision!==state.revision){
   const identical=JSON.stringify(entry.data)===JSON.stringify(state.data)
   if(!identical&&(!entry.writeId||state.lastWrite!==entry.writeId||state.revision!==entry.revision+1))return conflict=true
   // The previous request succeeded. Edits made while waiting may still need sending.
   entry.revision=state.revision
   entry.pending=!identical
  }
  entry.writeId=null
  persist()
 }
 if(server&&entry.pending)reconcile(server)
 else if(server)persist()
 return {
  get data(){return entry.data},
  get pending(){return entry.pending},
  get safe(){return available},
  get conflict(){return conflict},
  change(data){
   entry.data=data
   entry.pending=true
   persist()
  },
  begin(){
   if(conflict||!entry.pending)return null
   entry.writeId=crypto.randomUUID()
   persist()
   if(conflict)return null
   const {revision,data,writeId}=entry
   return {database,revision,data,writeId}
  },
  confirm(revision,more){
   entry.revision=revision
   entry.pending=more
   entry.writeId=null
   persist()
  },
  reconcile,
  abandon(){
   // Called only after explicit confirmation. Preserve any newer tab's copy.
   try{if(JSON.parse(storage.getItem(key))?.tag===tag)storage.removeItem(key)}catch{}
  }
 }
}
