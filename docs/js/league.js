import {driverProfile,outfits} from './profile.js'
import {catalog,invoice,blueprint} from './catalog.js'
export {catalog,paint,manufacture,migrate} from './catalog.js'
export const drivers=[
 ['Aki Mori',68,12000,'#fe6f22'],['Ines Silva',75,25000,'#ffcf5b'],['Jules Park',80,39000,'#bd8aff'],
 ['Lewis Webb',85,58000,'#28a5ff'],['Noa Bell',91,87000,'#36eeaf'],['Rio Sato',97,150000,'#ff4354']
].map(([name,skill,price,color],i)=>({name,skill,price,color,id:'d'+i}))
export const points=[25,18,15,12,10,8,6,4]
export const defaultSave=()=>({
 v:2,driver:driverProfile(),money:85000,garage:['c8'],edits:{},custom:[],car:'c8',team:null,series:null,franchise:null,
 track:0,laps:1,difficulty:'normal',wins:0,races:0,best:{},titles:0,
 options:{auto:true,assist:true,audio:true,hood:false,detail:'auto',units:'mph'}
})
export function owned(p){return [...catalog.filter(c=>p.garage.includes(c.id)).map(c=>p.edits?.[c.id]||c),...p.custom]}
export function current(p){return owned(p).find(c=>c.id===p.car)||catalog[5]}
export function buyCar(p,c) {
 if(!c||c.price>p.money||owned(p).some(o=>o.id===c.id))return false
 p.money-=c.price
 if(c.custom)p.custom.push(c)
 else p.garage.push(c.id)
 p.car=c.id
 return true
}
export function buildCar(p,draft,targetId=null){
 const old=targetId?owned(p).find(o=>o.id===targetId):null
 if(targetId&&(!old||old.model!==draft.model))return false
 if(!draft.name.trim()||!Number.isInteger(draft.number)||draft.number<1||draft.number>99)return false
 const {total,car}=invoice(draft,old)
 if(!Number.isFinite(total)||total>p.money)return false
 if(old){
  if(total===0&&JSON.stringify(blueprint(old))===JSON.stringify(blueprint(car))){
   p.car=old.id
   return true
  }
  car.id=old.id
  if(p.garage.includes(old.id))p.edits[car.id]=car
  else p.custom[p.custom.indexOf(old)]=car
 }else{
  car.id='car'+Date.now()+'-'+p.custom.length
  p.custom.push(car)
 }
 p.car=car.id
 p.money-=total
 return true
}
export function recruit(p,id) {
 const d=drivers.find(d=>d.id===id)
 if(!p.team||!d||p.team.roster.includes(id)||p.money<d.price) return false
 p.money-=d.price
 p.team.roster.push(id)
 p.team.active=id
 return true
}
const grid=['S. Ellis','M. Tran','C. Costa','H. Vega','N. Brooks','L. Arai','D. Lyon']
const teamNames=['Volt Motorsport','Noble Racing','Altus Works']
const opponentColors=['#d73117','#0081dd','#f3f3ee','#71cc23','#7e39ec','#fb5230','#009982']
export function entries(p,mode,car=current(p)){
 const team=mode==='franchise'?p.team:null
 const partner=drivers.find(d=>d.id===team?.active)
 const profile=driverProfile(p.driver)
 const driver={id:'you',name:profile.name,skill:90,car:{...car,driver:profile},team:team?.name}
 const palette=opponentColors.filter(c=>c!==car.color)
 const rivalsByTeam=['#2084e6','#dc3c23','#7941df']
 // Distinct opponent silhouettes, matched to the player's performance class.
 const available=catalog.filter(o=>o.model!==car.model)
 const order=[3,6,1,4,0,5,2,7,8]
 const offset=(p.races||0)%available.length
 const rivals=grid.map((name,i)=>{
   const friend=partner&&i===0
   const tune=[.976,1.037,.955,1.012,.992,1.022,.961][i]
   const rival={...available[(order[i]+offset)%available.length],livery:['sides','twin','plain','center','plain','offset','plain'][i],color:team&&i>0?rivalsByTeam[(i-1)>>1]:palette[i%palette.length],number:[19,44,63,22,11,89,6][i],top:Math.round(car.top*tune),accel:car.accel/tune,grip:Math.min(99,Math.round(car.grip*tune)),brakes:Math.min(99,Math.round(car.brakes*tune))}
   const outfit={...outfits[(i+1)%outfits.length].kit,number:rival.number}
   rival.driver=outfit
   return {id:'r'+i,name:friend?partner.name:name,skill:friend?partner.skill:[73,87,66,80,72,85,69][i],car:friend?{...car,driver:{...outfit,suit:team.color,helmet:partner.color,number:car.number===28?29:28},color:team.color,number:car.number===28?29:28,accent:team.color===car.color?(car.accent==='#16181c'?'#f8f5ea':'#16181c'):car.accent}:rival,team:team?(friend?team.name:teamNames[(i-1)>>1]):null}
 })
 return [driver,...rivals]
}
export function newCup(p,mode){
 const start=p.track
 const cup={round:0,schedule:Array.from({length:5},(_,i)=>(start+i)%5),scores:Array(8).fill(0),wins:Array(8).fill(0),placings:[],laps:p.laps,difficulty:p.difficulty}
 p[mode]=cup
 return cup
}
export function standings(p,mode){
 const cup=p[mode],list=entries(p,mode)
 const rows=mode==='franchise'?Array.from({length:4},(_,i)=>({me:i===0,name:list[i*2].team,pts:cup.scores[i*2]+cup.scores[i*2+1],wins:cup.wins[i*2]+cup.wins[i*2+1]})):
 list.map((e,i)=>({me:i===0,name:e.name,pts:cup.scores[i],wins:cup.wins[i]}))
 return rows.sort((a,b)=>b.pts-a.pts||b.wins-a.wins)
}
export function complete(p,mode,race,track){
 const rank=race.player.rank,win=rank===1
 const cup=mode==='quick'?null:p[mode]
 const multiplier=({easy:.8,normal:1,hard:1.5}[cup?.difficulty||p.difficulty])*(1+((cup?.laps||p.laps)-1)*.7)
 const placeCash=[18500,12000,8400,5500,3800,2600,1800,1200]
 const prize=Math.round(multiplier*placeCash[rank-1])
 let teamPrize=0,bonus=0,final=false,champ=false,place=0
 p.races++;if(win)p.wins++
 const pb=race.player.bestLap||race.player.finishTime
 const record=pb>0&&(!p.best[track.id]||pb<p.best[track.id])
 if(record)p.best[track.id]=pb
 if(cup){
   race.cars.forEach((c,i)=>{cup.scores[i]+=points[c.rank-1];if(c.rank===1)cup.wins[i]++})
   cup.placings.push(rank)
   cup.round++
   if(mode==='franchise'){teamPrize=Math.round(multiplier*.55*placeCash[race.cars[1].rank-1]);p.team.starts++}
   place=standings(p,mode).findIndex(s=>s.me)+1
   if(cup.round===cup.schedule.length){
    final=true
    champ=place===1
    bonus=(mode==='franchise'?2:1)*[62000,30000,15000,6000,4500,3000,2000,1500][place-1]
    if(champ){p.titles++;if(mode==='franchise')p.team.titles++}
   }
 }
 const cash=prize+bonus+teamPrize
 p.money+=cash
 return {cash,prize,bonus,teamPrize,champ,place,record,final}
}
