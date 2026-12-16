import assert from 'node:assert/strict'
import {baseCar,blueprint,catalog,choices,engineCurve,fields,invoice,manufacture,migrate,rpmLimit} from '../docs/js/catalog.js'
import {buildCar,current,defaultSave,entries} from '../docs/js/league.js'
import {Race} from '../docs/js/physics.js'
import {tracks} from '../docs/js/tracks.js'

const cosmetics=['headlights','beams','tails','glow','tone','overrun']
const equipment=['intake','boost','cams','redline','exhaust']
const performance=['hp','mass','top','accel','handling','stability','grip','brakes']
const c8=baseCar('c8'),starter=blueprint(c8)
const equalStats=(a,b)=>performance.forEach(k=>assert.equal(a[k],b[k],k))
const straight={id:'test',width:15,length:4000,sample:()=>({curvature:0,slope:0,bank:0})}
const solo=car=>new Race({track:straight,entries:[{car}]})
const copy=value=>JSON.parse(JSON.stringify(value))

// A v2 car from before these parts existed opens on its old settings.
const old=defaultSave()
assert.ok(buildCar(old,{...starter,tune:'race',engine:'i6',tires:'sport'},c8.id))
for(const field of [...cosmetics,...equipment])delete current(old)[field]
const migrated=current(migrate(copy(old)))
const restored=invoice(blueprint(migrated),migrated)
assert.equal(restored.total,0)
assert.deepEqual(restored.car.paid,migrated.paid)
equalStats(restored.car,migrated)
assert.equal(rpmLimit(migrated),7850)
assert.equal(rpmLimit({body:'coupe'}),8100)

for(const field of [...cosmetics,...equipment]){
 assert.ok(fields[field])
 assert.throws(()=>manufacture({...starter,[field]:'missing'}),/Invalid/)
 for(const [id,label,cost=0] of choices[field]){
  const {car,total}=invoice({...starter,[field]:id},c8)
  assert.ok(label)
  assert.equal(total,cost)
  assert.equal(car[field],id)
  if(cosmetics.includes(field)||id==='stock'){
   assert.equal(total,0)
   equalStats(car,c8)
  }else {
   assert.ok(total>0&&car.hp>c8.hp)
   assert.equal(invoice({...starter,[field]:id},car).total,0)
  }
 }
}

// Each physical part stays with the chassis through a save/load and removal.
const original=defaultSave()
const setup={...starter,boost:'twin',cams:'sport',intake:'cold',redline:'plus500',
 exhaust:'titanium',tone:'deep',overrun:'crackle',headlights:'yellow',beams:'high',tails:'cherry',glow:'aqua'}
const cost=invoice(setup,c8).total
assert.equal(cost,13800+1600+550+1200+5100)
assert.ok(buildCar(original,setup,c8.id))
const save=copy(original)
assert.ok(buildCar(save,starter,c8.id))
assert.ok(buildCar(save,setup,c8.id))
assert.equal(save.money,85000-cost)
assert.deepEqual(blueprint(entries(save,'quick')[0].car),setup)
assert.equal(invoice(setup).total,c8.price+cost)

// Dyno reaches the displayed peak. The launch uses a different torque band
// per build, while remaining close to the player's displayed 0–60 time.
let launches=0
for(const base of catalog){
 const stock=blueprint(base)
 assert.equal(rpmLimit({...stock,redline:'plus500'}),rpmLimit(base)+500)
 for(const [engine] of choices.engine){
  for(const [boost] of choices.boost){
   const car=manufacture({...stock,engine,boost,redline:'plus1000',intake:'race',cams:'race',exhaust:'titanium'})
   const limit=rpmLimit(car)
   assert.equal(limit,rpmLimit({...stock,engine})+1000)
   assert.equal(engineCurve(car,0),0)
   const curve=Array.from({length:101},(_,i)=>engineCurve(car,limit*i/100))
   assert.ok(curve.every(v=>v>=0&&v<=car.hp))
   assert.ok(Math.max(...curve)>.999*car.hp&&curve.at(-1)<car.hp)
   const race=solo(car)
   while(race.player.speed<60*.44704&&race.time<16)race.step(1/60)
   assert.ok(Math.abs(race.time-car.accel)<.05,car.motor+' in '+car.variant)
   launches++
  }
 }
}
const supercharged=manufacture({...starter,boost:'super'})
const turbo=manufacture({...starter,boost:'turbo'})
const twins=manufacture({...starter,boost:'twin'})
const jump=car=>{const race=solo(car);race.step(.4);return race.player.speed}
assert.ok(jump(supercharged)>jump(twins)&&jump(twins)>jump(turbo))
assert.ok(engineCurve(supercharged,2000)>engineCurve(turbo,2000))
assert.ok(engineCurve(turbo,6000)>engineCurve(supercharged,6000))
const race=solo(turbo)
race.step(2)
assert.ok(race.player.band.spool>.98)
race.step(.45,{brake:1})
assert.ok(race.player.band.spool<.04)

// Exercise the quickest combined setup in traffic around every layout.
for(const track of tracks){
 const car=manufacture({...setup,engine:'v12',tune:'boost',redline:'plus1000',weight:'race',tires:'race',gearing:'long'})
 const race=new Race({track,entries:entries(save,'quick',car)})
 while(!race.done&&race.time<240)race.step(1/60,{brake:race.advice==='Brake'?1:0})
 assert.ok(race.done&&Number.isFinite(race.player.finishTime),track.id)
}
console.log('Tuning checks passed for '+launches+' engine combinations, all cosmetics, old saves, parts and five full test laps')
