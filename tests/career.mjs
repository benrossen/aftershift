import assert from 'node:assert/strict'
import {openCareer} from '../docs/js/career.js'
import {defaultSave,recruit,newCup,complete,standings,current} from '../docs/js/league.js'
import {tracks} from '../docs/js/tracks.js'

const key='apex-motorsport-v1'
function browser(){
 const data=new Map()
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))}
}
const team=()=>({name:'Falcon',color:'#df2025',roster:[],active:null,starts:0,titles:0})

// A return visit can pick up at recruitment, on the grid or after a finish.
{
 const home=browser(),away=browser()
 let career=openCareer(home)
 assert.equal(career.status,'new')
 career.player.team=team()
 assert.ok(career.save('franchise'))
 career=openCareer(home)
 assert.equal(career.mode,'franchise')
 assert.deepEqual(career.player.team,team())
 assert.ok(recruit(career.player,'d0'))
 assert.ok(career.save('franchise'))

 career=openCareer(home)
 assert.equal(career.player.team.active,'d0')
 assert.deepEqual(career.player.team.roster,['d0'])
 assert.equal(career.player.money,73000)
 career.player.track=2
 newCup(career.player,'franchise')
 assert.ok(career.save('franchise'))
 const grid=openCareer(home),p=grid.player
 assert.equal(p.money,73000)
 assert.equal(p.franchise.round,0)
 assert.deepEqual(p.franchise.schedule,[2,3,4,0,1])

 const cars=Array.from({length:8},(_,i)=>({rank:i+1,finishTime:90+i}))
 const result=complete(p,'franchise',{player:cars[0],cars},tracks[2])
 assert.ok(grid.save('franchise'))
 const next=openCareer(home)
 assert.equal(next.status,'saved')
 assert.equal(next.player.money,73000+result.prize+result.teamPrize)
 assert.equal(next.player.franchise.round,1)
 assert.equal(next.player.team.starts,1)
 assert.equal(standings(next.player,'franchise')[0].pts,43)
 assert.equal(next.player.best[tracks[2].id],90)

 // A second tab with the pre-race balance cannot erase the payout.
 assert.equal(career.save('franchise'),false)
 assert.equal(career.status,'stale')
 assert.equal(openCareer(home).player.money,next.player.money)
 assert.ok(next.save('quick'))
 const back=openCareer(home)
 assert.equal(back.mode,'quick')
 assert.deepEqual(back.player.franchise,p.franchise)

 // Another browser can spend its own purse without touching the first one.
 const other=openCareer(away)
 assert.equal(other.player.team,null)
 assert.equal(other.player.franchise,null)
 assert.equal(other.player.money,85000)
 other.player.team=team()
 assert.ok(recruit(other.player,'d1'))
 assert.ok(other.save('franchise'))
 assert.equal(openCareer(away).player.money,60000)
 assert.equal(openCareer(home).player.money,next.player.money)
}

// A team saved before mode tracking resumes even before its first race.
{
 const storage=browser()
 storage.setItem(key,JSON.stringify({...defaultSave(),team:team(),money:54000}))
 const career=openCareer(storage)
 assert.equal(career.mode,'franchise')
 assert.deepEqual(career.player.team,team())
 assert.equal(career.player.money,54000)
}

// Legacy garage and driver data follow a returning franchise into the next round.
{
 const storage=browser(),legacy=defaultSave()
 legacy.team=team()
 recruit(legacy,'d0')
 legacy.driver.name='Jo'
 legacy.garage=['vega','sora']
 legacy.car='sora'
 legacy.v=1
 newCup(legacy,'franchise')
 storage.setItem(key,JSON.stringify(legacy))
 const career=openCareer(storage)
 assert.equal(career.mode,'franchise')
 assert.equal(current(career.player).id,'miata')
 assert.ok(career.save(career.mode))
 const {player}=openCareer(storage)
 assert.deepEqual(player.garage,['c8','miata'])
 assert.equal(player.driver.name,'Jo')
 assert.deepEqual(player.franchise,legacy.franchise)
 assert.equal(player.money,73000)
}

// Failed reads and writes must not claim a successful checkpoint.
{
 const fail=()=>{throw new Error('Storage unavailable')}
 for(const storage of [{getItem:fail,setItem:fail},{...browser(),setItem:fail}]){
  const career=openCareer(storage)
  assert.equal(career.save('franchise'),false)
  assert.equal(career.status,'unavailable')
 }
 const storage=browser()
 storage.setItem(key,'{"v":2,')
 const broken=openCareer(storage)
 assert.equal(broken.status,'invalid')
 assert.equal(broken.save('quick'),false)
 assert.equal(storage.getItem(key),'{"v":2,')

 const valid=JSON.stringify({...defaultSave(),money:50000})
 storage.setItem(key,valid)
 const career=openCareer(storage)
 const read=storage.getItem
 storage.getItem=fail
 career.player.money=20000
 assert.equal(career.save('franchise'),false)
 assert.equal(career.status,'unavailable')
 assert.equal(read(key),valid)
 storage.getItem=read
 assert.ok(career.save('franchise'))
 assert.equal(openCareer(storage).player.money,20000)
}
console.log('Franchise checkpoints, independent browsers and save safeguards passed')
