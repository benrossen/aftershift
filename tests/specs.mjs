import assert from 'node:assert/strict'
import {catalog,baseCar,engineCurve,idleRpm,rpmLimit,blueprint,manufacture,migrate} from '../docs/js/catalog.js'
import {defaultSave,buildCar} from '../docs/js/league.js'
import {Race} from '../docs/js/physics.js'

// US reference snapshots, with sources and trim choices in SPECS.md.
// hp, lb-ft, kg, mph, 0–60 s, max rpm, gear count, wheelbase in mm.
const reference={
 miata:[128,110,1057,118,8.8,7000,5,2266],
 e30:[192,169,1300,145,6.9,7300,5,2563],
 sti:[300,300,1480,145,4.6,7000,6,2540],
 mustang:[486,418,1790,155,4.2,7500,6,2718],
 supra:[382,368,1542,155,3.9,7000,8,2469],
 c8:[495,470,1654,184,2.9,6600,8,2722],
 gt3rs:[518,342,1482,184,3,9000,7,2457],
 f40:[478,424,1369,197,4.2,7750,5,2451],
 svj:[759,531,1770,218,2.5,8700,7,2700]
}
const straight={id:'runway',width:15,length:6000,sample:()=>({curvature:0,slope:0,bank:0})}
const solo=car=>new Race({track:straight,entries:[{car}]})
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
assert.equal(catalog.length,Object.keys(reference).length)
for(const c of catalog){
 const {model,hp,mass,top,accel,torque,peakRpm,torqueRpm,rpmMax,gears,wheelbase}=c
 assert.deepEqual([hp,torque,mass,top,accel,rpmMax,gears,Math.round(wheelbase*1000)],reference[model])
 assert.equal(gears,c.ratios.length)
 assert.equal(rpmMax,rpmLimit(c))
 assert.ok(c.trim&&c.cc>1800&&c.cylinders>=4&&c.frontTire.length===3&&c.rearTire.length===3)
 assert.ok(c.width>c.height&&c.length>c.wheelbase&&c.wheelbase>c.width)
 near(engineCurve(c,peakRpm),hp)
 near(engineCurve(c,torqueRpm)*5252/torqueRpm,torque)
 if(c.peakEnd)near(engineCurve(c,c.peakEnd),hp)
 if(c.torqueEnd)near(engineCurve(c,c.torqueEnd)*5252/c.torqueEnd,torque)
 for(let rpm=10;rpm<=rpmMax;rpm+=10){
   const power=engineCurve(c,rpm)
   assert.ok(power>0&&power<=hp+.0001)
   assert.ok(power*5252/rpm<=torque+.0001)
 }
 const race=solo(c),p=race.player
 assert.equal(p.gear,1)
 assert.equal(p.rpm,idleRpm(c))
 assert.equal(p.rpmMax,rpmMax)
 while(p.speed<60*.44704&&race.time<12)race.step(1/60)
 near(race.time,accel,.035)
 for(let i=1;i<gears;i++){
   assert.ok(p.shifts[i]>p.shifts[i-1])
   near(p.shifts[i]/p.shifts[i-1],c.ratios[i-1]/c.ratios[i])
   p.speed=p.shifts[i-1]
   race.step(.001,{gas:0})
   assert.equal(p.gear,i+1)
   assert.ok(p.rpm<rpmMax&&p.rpm>idleRpm(c))
   near(p.rpm,p.speed/p.shifts[i]*rpmMax)
   p.speed=p.shifts[i-1]*.97
   race.step(.001,{gas:0})
   assert.equal(p.gear,i+1)
   p.speed=p.shifts[i-1]*.91
   race.step(.001,{gas:0})
   assert.equal(p.gear,i)
 }
 p.speed=0
 race.step(.001,{gas:0})
 assert.equal(p.gear,1)
 assert.equal(p.rpm,idleRpm(c))
 const short=solo(manufacture({...blueprint(c),gearing:'short'})).player
 const long=solo(manufacture({...blueprint(c),gearing:'long'})).player
 assert.ok(short.shifts[0]<p.shifts[0]&&p.shifts[0]<long.shifts[0])
}
const p=defaultSave()
const tuned={...blueprint(baseCar('c8')),exhaust:'titanium',glow:'ice',boost:'twin',number:88}
assert.ok(buildCar(p,tuned,'c8'))
assert.ok(buildCar(p,{...blueprint(baseCar('miata')),name:'Night Run',cams:'sport'}))
const money=p.money,id=p.custom[0].id
for(const c of [p.edits.c8,p.custom[0]]){
 c.mass=1
 c.top=999
 delete c.ratios
 delete c.wheelbase
}
const restored=migrate(p)
assert.equal(restored.money,money)
assert.equal(restored.car,id)
assert.equal(restored.custom[0].id,id)
assert.equal(restored.custom[0].name,'Night Run')
assert.equal(restored.custom[0].mass,baseCar('miata').mass)
assert.equal(restored.edits.c8.mass,manufacture(tuned).mass)
assert.deepEqual(restored.edits.c8.paid,p.edits.c8.paid)
assert.deepEqual(blueprint(restored.edits.c8),tuned)
assert.deepEqual(restored.edits.c8.ratios,baseCar('c8').ratios)
assert.deepEqual(migrate(restored),restored)
assert.equal(p.edits.c8.mass,1)
console.log('All nine reference cars passed torque, power, gears, 0–60, dimensions and saved parts checks.')
