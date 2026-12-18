import {defaultSave,migrate} from './league.js'
import {driverProfile,outfits} from './profile.js'

const prefix='aftershift:player:'
const tabKey='aftershift:active'
const oldKey='apex-motorsport-v1'

function browserStore(name){
 try{return globalThis[name]}catch{return null}
}

function decode(raw){
 try{
  const saved=JSON.parse(raw)
  if(![1,2].includes(saved?.v)||!Number.isFinite(saved.money)||!Array.isArray(saved.garage))return
  const fresh=defaultSave()
  const data={...fresh,...migrate(saved),driver:driverProfile(saved.driver),options:{...fresh.options,...saved.options}}
  if(!Number.isInteger(data.track)||data.track<0||data.track>=5)data.track=0
  if(!data.best||typeof data.best!=='object')data.best={}
  for(const stat of ['races','wins','titles']){
   if(!Number.isSafeInteger(data[stat])||data[stat]<0)data[stat]=0
  }
  return data
 }catch{return undefined}
}

// Each save has its own key. A tab never writes a snapshot of the whole roster.
// The selection belongs to this tab, even when another tab changes players.
export function openPlayers(storage=browserStore('localStorage'),session=browserStore('sessionStorage')){
 const temporary=new Map()
 let current,choose=false
 function list(){
  const roster=new Map()
  try{
   for(let i=0;i<storage.length;i++){
    const key=storage.key(i)
    if(!key?.startsWith(prefix))continue
    const id=key.slice(prefix.length)
    if(!/^[a-z0-9-]+$/.test(id))continue
    const raw=storage.getItem(key)
    if(id===current?.id&&raw===current.raw){roster.set(id,current);continue}
    const player=decode(raw)
    if(player)roster.set(id,{id,player,raw})
   }
  }catch{/* Keep local play available when the browser denies storage. */}
  for(const [id,row] of temporary)roster.set(id,row)
  if(current&&!roster.has(current.id))roster.set(current.id,current)
  return [...roster.values()].sort((a,b)=>a.id.localeCompare(b.id))
 }
 function changed(){
  try{return storage.getItem(prefix+current.id)!==current.raw}catch{return false}
 }
 function save(){
  // Never replace a newer save written in another tab with this tab's older copy.
  if(changed())return false
  try{
   const raw=JSON.stringify(current.player)
   storage.setItem(prefix+current.id,raw)
   current.raw=raw
   temporary.delete(current.id)
   return true
  }catch{
   temporary.set(current.id,current)
   return false
  }
 }
 function activate(row){
  current=row
  choose=false
  try{session.setItem(tabKey,row.id)}catch{/* Select again on the next page load. */}
 }
 function select(id){
  const match=list().find(row=>row.id===id)
  if(!match)return false
  activate(match)
  return true
 }
 const normalize=name=>name.trim().normalize('NFKC').toLowerCase()
 function available(name,except){
  return typeof name==='string'&&!!name.trim()&&name.trim().length<=20&&
   !list().some(row=>row.id!==except&&normalize(row.player.driver.name)===normalize(name))
 }
 function create(name){
  if(!available(name))return false
  const player=defaultSave()
  const n=list().length
  player.driver={...player.driver,...outfits[n%outfits.length].kit,name:name.trim()}
  const id='p-'+Date.now().toString(36)+'-'+crypto.getRandomValues(new Uint32Array(2)).join('-')
  activate({id,player,raw:null})
  save()
  return true
 }
 const roster=list()
 let selected
 try{selected=session.getItem(tabKey)}catch{}
 if(roster.length){
  const match=roster.find(row=>row.id===selected)
  current=match||roster[0]
  choose=!match
 }else{
  // Keep the old single-player save unchanged as a backup.
  let legacy,id='first'
  try{
   legacy=decode(storage.getItem(oldKey))
   if(storage.getItem(prefix+id)!==null)id='recovery-'+Date.now().toString(36)
  }catch{}
  const player=legacy||defaultSave()
  if(!legacy)player.driver.name='Player 1'
  current={id,player,raw:null}
  if(legacy)choose=true
  else activate(current)
  save()
 }
 return {list,select,create,save,available,changed,
  get player(){return current.player},get id(){return current.id},
  get choose(){return choose},get persistent(){return !temporary.has(current.id)}
 }
}
