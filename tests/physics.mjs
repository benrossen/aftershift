import assert from 'node:assert/strict'
import { Race } from '../docs/js/physics.js'
import { tracks } from '../docs/js/tracks.js'
import { entries, defaultSave, catalog, current, manufacture } from '../docs/js/league.js'

const dt=1/60
const [oval,road]=tracks
const byId=id=>catalog.find(car=>car.id===id)
const starter=current(defaultSave())
assert.equal(starter.id,'c8')
const field=(car=starter)=>{
  const profile=defaultSave()
  if(car.custom) profile.custom=[car]
  else profile.garage=[car.id]
  profile.car=car.id
  return entries(profile,'quick')
}
const create=opts=>new Race({track:oval,entries:field(),...opts})

// The staggered grid lines up with the painted boxes, and brake takes
// priority over the automatic throttle.
{
  const race=create()
  assert.equal(race.player.rank,5)
  assert.deepEqual(race.order.map(c=>c.s),[-6,-12,-18,-24,-30,-36,-42,-48])
  assert.deepEqual(race.order.map(c=>c.offset),[-2.6,2.6,-2.6,2.6,-2.6,2.6,-2.6,2.6])
  race.step(.6,{gas:0})
  assert.equal(race.player.speed,0)
  race.step(2,{gas:1,steer:1})
  assert.ok(race.player.speed>9)
  assert.ok(race.player.offset>0)
  const solo=create({entries:field().slice(0,1)})
  solo.step(2,{gas:1})
  solo.step(1.8,{gas:1,brake:1})
  assert.ok(solo.player.braking)
  assert.equal(solo.player.speed,0)
}

// Isolate each vehicle property on a flat straight, without other traffic.
const straight={id:'test',width:14,length:2000,sample:()=>({curvature:0,bank:0,slope:0})}
const solo=overrides=>create({track:straight,entries:[{car:{...starter,...overrides}}]})
{
  const run=spec=>{
    const r=solo(spec)
    r.step(.5)
    return r.player.speed
  }
  assert.ok(run({drive:'AWD'})>run({drive:'RWD'}))
  const turn=spec=>{
    const r=solo(spec)
    Object.assign(r.player,{speed:35,offset:0})
    r.step(.25,{steer:1})
    return r.player.offset
  }
  assert.ok(turn({handling:1.2})>turn({handling:.8}))
  assert.ok(turn({mass:1000})>turn({mass:1800}))
  const recover=spec=>{
    const r=solo(spec)
    Object.assign(r.player,{speed:35,slip:.9})
    r.step(.5)
    return r.player.slip
  }
  assert.ok(recover({stability:1.2})<recover({stability:.8}))
  assert.ok(recover({drive:'AWD'})<recover({drive:'RWD'}))
  // Existing custom cars retain the original neutral setup.
  const legacy=solo({mass:null,drive:undefined,handling:0,stability:undefined,width:null,length:0})
  const p=legacy.player
  assert.deepEqual([p.mass,p.awd,p.response,p.stability,p.width,p.length],[1500,false,1,1,2.02,4.6])
  legacy.step(1)
  assert.ok(p.speed>0)
}

// Acceleration remains consistent with the in-game 0–60 figures despite
// the distinct traction curves. Both traffic and player use model dimensions.
for(const spec of catalog) {
  const r=solo(spec)
  while(r.player.speed<60*.44704 && r.time<15) r.step(dt)
  assert.ok(Math.abs(r.time/spec.accel-1)<.08,spec.id+' launch')
  for(const c of create({entries:field(spec)}).cars) {
    assert.equal(c.width,c.entry.car.width)
    assert.equal(c.length,c.entry.car.length)
    assert.equal(c.mass,c.entry.car.mass)
  }
}

// Physical overlap depends on both cars. The lighter car changes speed more.
{
  const pair=[{car:{...starter,mass:1000,width:1.7,length:4}},
              {car:{...starter,mass:1800,width:2,length:5}}]
  const race=create({track:straight,entries:pair})
  const [a,b]=race.cars
  Object.assign(a,{s:0,offset:0,speed:30})
  Object.assign(b,{s:4.52,offset:0,speed:15})
  race.collide(a,b)
  assert.equal(a.speed,30)
  b.s=4.4
  race.collide(a,b)
  assert.ok(30-a.speed>b.speed-15)
  assert.ok(Math.abs(a.speed*a.mass+b.speed*b.mass-57000)<1e-8)
  assert.ok(Math.abs(b.s-a.s-4.5)<1e-8)
  b.s=a.s
  b.offset=1.88
  race.collide(a,b)
  assert.equal(a.offset,0)
  b.offset=1.80
  race.collide(a,b)
  assert.ok(Math.abs(b.offset-a.offset-1.85)<1e-8)
}

// Side impacts, rear-end contact, lapped traffic and the outer barrier.
{
  const race=create({track:road,laps:3,entries:field().slice(0,2)})
  const [a,b]=race.cars
  Object.assign(a,{s:200,offset:0,speed:45})
  Object.assign(b,{s:210+road.length,offset:0,speed:45})
  race.step(dt)
  assert.ok(a.draft>.95)
  assert.equal(race.advice,'Slipstream')
  const separation=(a.length+b.length)/2
  const clearance=(a.width+b.width)/2
  Object.assign(b,{s:a.s+separation+.1,offset:a.offset,speed:23})
  race.step(dt)
  assert.ok(race.contact>.9)
  assert.ok(a.speed<b.speed && b.s-a.s>=separation-.001)
  Object.assign(b,{s:a.s-.2,offset:a.offset+clearance-.1,lateral:-5})
  race.step(dt)
  assert.ok(b.offset-a.offset>=clearance-.001)
  race.assist=false
  Object.assign(a,{offset:(road.width-a.width)*.5+3.68,lateral:5,speed:40})
  race.step(dt,{steer:1})
  assert.ok(a.offtrack && a.lateral<0 && a.speed<35)
  assert.equal(race.advice,'Steer left')
  race.assist=true
  race.step(1,{steer:-1})
  assert.ok(!a.offtrack)
}

// Fractional crossings arbitrate near ties even at 60 Hz.
{
  const race=create({entries:field().slice(0,2)})
  Object.assign(race.cars[0],{s:oval.length-.5,speed:55,offset:-1.8})
  Object.assign(race.cars[1],{s:oval.length-.1,speed:45,offset:1.8})
  race.step(dt)
  assert.ok(race.done)
  assert.equal(race.player.rank,2)
  assert.ok(race.order[0].finishTime<race.player.finishTime)
  assert.ok(race.player.finishTime<dt)
}

// Run full races with realistic input cadence and the game's actual fields.
function simulate(track,difficulty,drive,car=starter,laps=1) {
  const race=create({track,difficulty,laps,entries:field(car),assist:drive!=='manual'})
  const p=race.player
  let brake=false,steer=0,lastLap=1,brakeCues=0,lastCue='',tow=0
  const splits=[]
  for(let frame=0;!race.done && frame<60*320*laps;frame++) {
    if(frame%12===0) {
      brake=drive!=='coast' && race.advice==='Brake'
      // An inside pass on the final stretch of the oval.
      if(drive==='pass' && p.s>track.length-220) steer=-1
    }
    if(drive==='manual') {
      const at=track.sample(p.s)
      const demand=at.curvature*p.speed*p.speed*Math.cos(at.bank)+9.81*Math.sin(at.bank)
      steer=(demand-1.3*p.offset-p.lateral)/(p.mu*9.81*1.43)
    }
    race.step(dt,{gas:1,brake,steer})
    if(race.advice==='Brake' && lastCue!=='Brake') brakeCues++
    lastCue=race.advice
    tow=Math.max(p.draft,tow)
    if(lastLap!==p.lap || race.done) {
      assert.ok(p.lastLap>0)
      splits.push(p.lastLap)
      lastLap=p.lap
    }
    if(frame%60===0) {
      assert.deepEqual(race.order.map(c=>c.rank),[1,2,3,4,5,6,7,8])
      for(const c of race.cars) {
        assert.ok(Number.isFinite(c.speed+c.s+c.offset+c.yaw))
        assert.ok(c.speed>=0 && Math.abs(c.offset)<=(track.width-c.width)/2+3.7)
        assert.ok(c.steer>=-1 && c.steer<=1)
      }
    }
  }
  assert.ok(race.done && p.finished)
  assert.equal(p.lap,laps)
  assert.equal(splits.length,laps)
  assert.equal(p.bestLap,Math.min(...splits))
  assert.ok(Math.abs(splits.reduce((a,b)=>a+b,0)-p.finishTime)<.001)
  const finish=race.time
  race.step(.5)
  assert.equal(race.time,finish)
  return {rank:p.rank,time:p.finishTime,brakeCues,tow}
}

let assistsWon=0, noInputWon=0
for(const track of tracks) {
  const easy=simulate(track,'easy','coast')
  const flat=simulate(track,'normal','coast')
  const guided=simulate(track,'normal',track===oval?'pass':'brake')
  const fast=simulate(track,'normal','brake',byId('svj'))
  const hard=simulate(track,'hard','brake')
  const manual=simulate(track,'normal','manual')
  assert.ok(easy.rank<=3)
  assert.ok(guided.rank<=3)
  assert.ok(fast.time<guided.time)
  assert.ok(hard.rank>=guided.rank)
  assert.ok(manual.time<guided.time*1.3)
  if(guided.rank===1) assistsWon++
  if(flat.rank===1) noInputWon++
  if(track!==oval) {
    assert.ok(guided.time<flat.time)
    assert.ok(guided.brakeCues>0 && guided.brakeCues<track.turns*3)
  } else assert.ok(guided.tow>.5)
  console.log(track.id,'assisted',guided.time.toFixed(2),'s, P'+guided.rank,
    'no input P'+flat.rank,'hard P'+hard.rank,'hypercar',fast.time.toFixed(2)+'s')
}
assert.ok(assistsWon>=3 && assistsWon>noInputWon)
simulate(oval,'normal','brake',starter,3)
simulate(road,'easy','brake',byId('miata'),2)

const tuned={...manufacture({model:'miata',engine:'v8',weight:'race',springs:'race',tires:'race'}),id:'build-1'}
for(const track of tracks) {
  const upgraded=simulate(track,'normal','brake',tuned)
  for(const car of catalog) {
    if(car===starter || car.id==='svj') continue
    const original=simulate(track,'normal','brake',car)
    if(car.id==='miata') assert.ok(upgraded.time<original.time)
  }
}
console.log('Physics and race balance checks passed')
