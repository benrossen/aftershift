import assert from 'node:assert/strict'
import {Race} from '../docs/js/physics.js'
import {defaultSave,manufacture,buyCar,buildCar,recruit,entries,current,catalog,newCup,complete,standings,migrate,owned} from '../docs/js/league.js'
import {baseCar,blueprint,invoice} from '../docs/js/catalog.js'
import {tracks} from '../docs/js/tracks.js'
import {driverProfile,outfits} from '../docs/js/profile.js'
const copy=value=>JSON.parse(JSON.stringify(value))
const saveAndLoad=p=>migrate(copy(p))
const originalCatalog=copy(catalog)

// A saved driver follows every car, including a preview, independently of the livery.
{
 const p=defaultSave()
 delete p.driver
 assert.deepEqual(entries(p,'quick')[0].car.driver,driverProfile())
 assert.deepEqual(driverProfile({helmet:'yellow',visor:'other',pattern:['bolt'],name:' ',number:100}),driverProfile())
 p.driver=driverProfile({...outfits[2].kit,visor:'ruby',name:'Max Storm',number:18})
 const restored=saveAndLoad(p)
 assert.deepEqual(restored.driver,p.driver)
 for(const car of catalog){
   const player=entries(restored,'quick',car)[0]
   assert.equal(player.name,p.driver.name)
   assert.deepEqual(player.car.driver,p.driver)
   assert.equal(player.car.number,car.number)
   assert.equal(car.driver,undefined)
 }
 newCup(restored,'series')
 assert.equal(standings(restored,'series').find(row=>row.me).name,p.driver.name)
}

// V1 garages used fictional ids. Existing custom builds and season progress
// survive even when an old custom car was the one in use.
{
 const oldIds=['sora','vega','torq','kaze','vela','corso','nova','astra','zenith']
 const legacyCar={id:'c1',name:'Rally',custom:true,number:7,body:'coupe',color:'#926921',
   part:[0,1,0,1,1,0],price:61100,top:174,grip:65,brakes:70,accel:4.7}
 const old={...defaultSave(),v:1,garage:oldIds,car:'vega',custom:[legacyCar],money:11900,
   races:23,wins:8,best:{oval:65},team:{name:'Pilot',starts:5,titles:1,roster:['d0'],active:'d0'}}
 delete old.driver
 delete old.edits
 newCup(old,'series')
 old.series.round=1
 old.series.scores[0]=18
 const snapshot=copy(old)
 const fresh=saveAndLoad(old)
 assert.equal(fresh.v,2)
 assert.deepEqual(fresh.garage,['miata','c8','mustang','sti','supra','e30','gt3rs','f40','svj'])
 assert.deepEqual(fresh.edits,{})
 assert.equal(current(fresh).id,'c8')
 for(const key of ['money','wins','races','best','custom','team','series','options'])assert.deepEqual(fresh[key],old[key])
 assert.deepEqual(saveAndLoad(fresh),fresh)
 const legacy=migrate({...old,car:'c1'})
 assert.deepEqual(current(legacy),legacyCar)
 const race=new Race({track:tracks[0],entries:entries(legacy,'quick')})
 race.step(1)
 assert.ok(race.player.speed>0)
 assert.deepEqual(old,snapshot)
}

// A factory build from an original specification should reproduce its price
// and performance. An unchanged owned setup should cost nothing to apply.
assert.equal(catalog.length,9)
for(const stock of catalog){
 const draft=Object.freeze(blueprint(stock))
 const built=manufacture(draft)
 for(const k of ['name','model','number','top','accel','drive','mass','hp','grip','brakes','handling','stability','price'])
   assert.equal(built[k],stock[k],stock.id+' '+k)
 const fresh=invoice(draft)
 assert.equal(fresh.total,stock.price)
 assert.deepEqual(fresh.items,[[stock.name,stock.price]])
 const same=invoice(draft,stock)
 assert.equal(same.total,0)
 assert.deepEqual(same.items,[])
 assert.deepEqual(blueprint(same.car),draft)
}

// An owned car keeps its id and all parts purchased for that chassis.
{
 let save=defaultSave()
 const stock=current(save)
 const initial=Object.freeze(blueprint(stock))
 assert.equal(stock.id,'c8')
 const unchanged=copy(save)
 buildCar(unchanged,initial,stock.id)
 assert.deepEqual(unchanged,save)
 assert.equal(unchanged.money,save.money)
 assert.equal(unchanged.car,save.car)
 assert.equal(owned(unchanged).length,1)
 assert.deepEqual(blueprint(current(unchanged)),initial)
 const custom=Object.freeze({...initial,color:'#285ba4',accent:'#f9e875',number:16,
   finish:'satin',livery:'offset',rimColor:'#f0efeb',caliper:'#ec2630',
   engine:'v8',tires:'race',springs:'sport',weight:'race',rims:'five'})
 const bill=invoice(custom,stock)
 const price=21500+3900+2200+10500+1350
 assert.equal(bill.total,price)
 assert.equal(bill.car.price,stock.price+price)
 assert.ok(bill.car.hp>stock.hp && bill.car.grip>stock.grip && bill.car.mass<stock.mass)
 assert.ok(bill.car.handling>stock.handling && bill.car.accel<stock.accel)
 assert.deepEqual(save,defaultSave())
 assert.ok(buildCar(save,custom,stock.id))
 assert.deepEqual(save.garage,['c8'])
 assert.equal(save.custom.length,0)
 assert.equal(save.money,85000-price)
 assert.deepEqual(blueprint(current(save)),custom)
 assert.deepEqual([...current(save).paid].sort(),['engine-v8','rims-five','springs-sport','tires-race','weight-race'])
 assert.deepEqual(baseCar('c8'),originalCatalog.find(c=>c.id==='c8'))
 save=saveAndLoad(save)
 const balance=save.money
 const noChange=copy(save)
 buildCar(save,custom,stock.id)
 assert.deepEqual(save,noChange)
 assert.ok(buildCar(save,initial,stock.id))
 assert.equal(current(save).hp,stock.hp)
 assert.equal(save.money,balance)
 save=saveAndLoad(save)
 assert.equal(invoice(custom,current(save)).total,0)
 assert.ok(buildCar(save,custom,stock.id))
 assert.equal(save.money,balance)
 const different={...custom,rims:'mesh'}
 assert.equal(invoice(different,current(save)).total,2400)
 assert.ok(buildCar(save,different,stock.id))
 assert.equal(save.money,balance-2400)
 assert.ok(buildCar(save,custom,stock.id))
 assert.equal(save.money,balance-2400)
 const repaint={...custom,color:'#111111',number:28}
 assert.ok(buildCar(save,repaint,stock.id))
 assert.equal(save.money,balance-2400)
 assert.deepEqual(blueprint(current(save)),repaint)

 // A second chassis with the same equipment requires its own purchase.
 const priceNew=stock.price+price
 assert.equal(invoice(custom).total,priceNew)
 const before=copy(save)
 assert.ok(!buildCar(save,custom))
 assert.ok(!buildCar(save,{...custom,engine:'v12'},stock.id))
 assert.ok(!buildCar(save,blueprint(baseCar('miata')),stock.id))
 assert.ok(!buildCar(save,custom,'missing'))
 for(const change of [{name:'  '},{number:0},{number:100},{number:3.5}]){
   assert.ok(!buildCar(save,{...custom,...change},stock.id))
 }
 assert.throws(()=>invoice({...custom,engine:'invalid'}),/Invalid engine/)
 assert.deepEqual(save,before)
 save.money=priceNew
 assert.ok(buildCar(save,custom))
 assert.equal(save.money,0)
 assert.equal(owned(save).length,2)
 assert.notEqual(save.car,stock.id)
 assert.deepEqual(save.edits,before.edits)
 assert.deepEqual(blueprint(current(save)),custom)
}

// Test drives use the proposed car, leaving the player's roster and season alone.
{
 const save=defaultSave()
 newCup(save,'series')
 const before=copy(save)
 for(const stock of catalog){
  const tuned=manufacture({...blueprint(stock),tune:'boost',livery:'number',springs:'race'})
  const field=entries(save,'quick',tuned)
  const {driver,...spec}=field[0].car
  assert.deepEqual(spec,tuned)
  assert.deepEqual(driver,save.driver)
  assert.equal(new Set(field.map(e=>e.car.model)).size,8)
 }
 assert.deepEqual(save,before)
}

// A named new build can itself be modified, saved and raced.
let p=defaultSave()
const draft=Object.freeze({...blueprint(baseCar('sti')),name:'Rally',color:'#926921',number:7,
  rims:'mesh',tune:'race',gearing:'long',brakeKit:'race'})
const quote=invoice(draft)
assert.equal(quote.total,41900+2400+6500+1800+8500)
assert.equal(quote.car.price,61100)
assert.ok(!buyCar(p,baseCar('svj')))
assert.ok(!buyCar(p,baseCar('c8')))
assert.ok(buildCar(p,draft))
const customId=p.car
assert.ok(!buyCar(p,current(p)))
assert.equal(current(p).number,7)
assert.equal(p.money,23900)
assert.ok(buildCar(p,blueprint(baseCar('sti')),customId))
p=saveAndLoad(p)
assert.ok(buildCar(p,draft,customId))
assert.equal(p.car,customId)
assert.deepEqual(blueprint(current(p)),draft)
assert.equal(p.custom.length,1)
assert.equal(p.money,23900)
assert.deepEqual(catalog,originalCatalog)
console.log('Migration, factory builds, changes, per-car part ownership and pricing passed')
p.driver=driverProfile({...outfits[1].kit,name:'Redline',number:43})
p.team={name:'Pilot',roster:[],starts:0,titles:0,color:'#53531a'}
assert.ok(recruit(p,'d0'))
assert.ok(!recruit(p,'d4'))
assert.ok(!recruit(p,'d0'))
assert.equal(p.money,11900)
p.track=2
for(const mode of ['quick','series','franchise']){
 if(mode!=='quick')newCup(p,mode)
 const schedule=mode==='quick'?[0]:p[mode].schedule
 assert.equal(new Set(schedule).size,schedule.length)
 if(mode!=='quick')assert.deepEqual(schedule,[2,3,4,0,1])
 for(const [i,idx] of schedule.entries()){
   const track=tracks[idx]
   const race=new Race({track,entries:entries(p,mode),laps:1,assist:true,difficulty:'normal'})
   assert.equal(race.player.entry.car.id,customId)
   assert.deepEqual(race.player.entry.car.driver,p.driver)
   assert.equal(race.player.entry.name,'Redline')
   if(mode==='franchise'){
     assert.equal(race.cars[1].entry.name,'Aki Mori')
     assert.equal(race.cars[1].entry.team,p.team.name)
     assert.notEqual(race.cars[1].entry.car.number,race.player.entry.car.number)
   }
   const before=p.money
   for(let k=0;!race.done&&k<240*60;k++)race.step(1/60,{steer:0,brake:race.advice==='Brake'?1:0,gas:1})
   assert.ok(race.done)
   const r=complete(p,mode,race,track)
   assert.ok(r.prize>0&&p.money===before+r.cash)
   assert.equal(r.prize,[18500,12000,8400,5500,3800,2600,1800,1200][race.player.rank-1])
   assert.equal(r.cash,r.prize+r.teamPrize+r.bonus)
   assert.equal(!!r.teamPrize,mode==='franchise')
   assert.equal(!!r.bonus,i===4)
   assert.ok(p.best[track.id]>0)
   if(mode!=='quick'){
    assert.equal(p[mode].round,i+1)
    assert.equal(standings(p,mode).reduce((s,r)=>s+r.pts,0),(i+1)*98)
   }
   p=saveAndLoad(p)
 }
 console.log(mode,p.money,'races',p.races,'wins',p.wins,'titles',p.titles)
}
assert.equal(p.team.starts,5)
assert.equal(p.races,11)
assert.ok(buyCar(p,baseCar('mustang')))
assert.equal(current(p).id,'mustang')
assert.ok(!buyCar(p,baseCar('mustang')))
assert.ok(recruit(p,'d3'))
assert.equal(entries(p,'franchise')[1].name,'Lewis Webb')
console.log('Purchase, build, recruitment, payouts, championship and save/load passed')

