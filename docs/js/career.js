import {defaultSave,migrate} from './league.js'
import {driverProfile} from './profile.js'

// The browser isolates this save by site and browser profile. Keep the
// original key so existing teams and garages resume without an import.
const key='apex-motorsport-v1'

function restore(raw){
 const data=JSON.parse(raw)
 if(![1,2].includes(data?.v)||!Number.isFinite(data.money)||!Array.isArray(data.garage))throw Error('Invalid save')
 const fresh=defaultSave()
 const player={...fresh,...migrate(data),options:{...fresh.options,...data.options},driver:driverProfile(data.driver)}
 if(!Number.isInteger(player.track)||player.track<0||player.track>=5)throw Error('Invalid track')
 if(player.team&&!Array.isArray(player.team.roster))throw Error('Invalid team')
 if(player.franchise&&!player.team?.active)throw Error('Missing teammate')
 for(const cup of [player.franchise,player.series]){
  if(!cup)continue
  if(!Number.isInteger(cup.round)||cup.round<0||cup.round>5||
     !Array.isArray(cup.schedule)||cup.schedule.length!==5||
     !cup.schedule.every(i=>Number.isInteger(i)&&i>=0&&i<5)||
     ![cup.scores,cup.wins,cup.placings].every(Array.isArray))throw Error('Invalid season')
 }
 return player
}

function resumeMode(p){
 if(['franchise','series','quick'].includes(p.lastMode))return p.lastMode
 if(p.franchise?.round<5)return 'franchise'
 if(p.series?.round<5)return 'series'
 return p.team?'franchise':'quick'
}

export function openCareer(storage){
 let raw,player=defaultSave(),status='new'
 try{
  storage??=globalThis.localStorage
  raw=storage.getItem(key)
 }catch{status='unavailable'}
 if(raw!=null){
  try{player=restore(raw);status='saved'}
  catch{status='invalid'}
 }

 // Check before committing, including when a background tab is restored.
 // Never replace unreadable data or a newer checkpoint from another tab.
 function changed(){
  if(raw===undefined)return false
  if(status==='stale')return true
  try{if(storage.getItem(key)!==raw)status='stale'}
  catch{status='unavailable';return null}
  return status==='stale'
 }
 function save(mode){
  if(raw===undefined||status==='invalid'||changed()!==false)return false
  try{
   const next=JSON.stringify({...player,lastMode:mode})
   storage.setItem(key,next)
   raw=next
   status='saved'
   return true
  }catch{status='unavailable';return false}
 }
 return {player,mode:resumeMode(player),save,changed,get status(){return status}}
}
