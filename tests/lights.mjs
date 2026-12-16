import assert from 'node:assert/strict'
import {catalog} from '../docs/js/catalog.js'
import {createCar} from '../docs/js/car.js'

function readCar(spec,hd){
 const car=createCar(spec,hd)
 const lamps=car.children.filter(m=>m.material?.isMeshBasicMaterial&&m.material.vertexColors&&!m.material.transparent)
 const [stop,head]=lamps
 assert.ok(stop&&head,spec.model+' missing lamp meshes')
 const headlights=[],markers=[]
 const {color,position}=head.geometry.attributes
 for(let i=0;i<position.count;i++){
  const rgb=Array.from(color.array.subarray(3*i,3*i+3))
  if(position.getZ(i)>-1)markers.push(rgb)
  else headlights.push(rgb)
 }
 const spill=car.getObjectByName('Light spill')
 const flare=car.getObjectByName('Lamp glints')
 for(const part of [spill,flare])if(part){
  assert.ok(part.material.transparent&&!part.material.depthWrite)
  for(const a of Object.values(part.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
 }
 const step=on=>{
   car.userData.update(21,.13,on,1/60)
   if(flare)assert.equal(flare.material.uniforms.braking.value,+on)
   return stop.material.color.toArray().map((v,i)=>v*stop.geometry.attributes.color.array[i])
 }
 const rest=step(false),stopColor=step(true)
 assert.ok(stopColor[0]>rest[0]&&stopColor[0]>stopColor[2])
 assert.deepEqual(step(false),rest)
 const result={headlights,markers,rest,stopColor,spill:spill?.material.uniforms,flare:flare?.material.uniforms}
 car.traverse(mesh=>{mesh.geometry?.dispose(); mesh.material?.map?.dispose();mesh.material?.dispose()})
 return result
}

const heads=['warm','ice','yellow','aqua','purple','pink','off']
const tails=['smoke','cherry','amber','ice']
const neon=['white','ice','aqua','purple','pink','red','lime','yellow']
let count=0
for(const spec of catalog)for(const hd of [false,true]){
 const base=readCar(spec,hd)
 assert.ok(base.headlights.length)
 assert.equal(base.spill,undefined)
 const colors=new Set(),tints=new Set(),hues=new Set()
 for(let i=0;i<neon.length;i++){
  const headlights=heads[i%heads.length],tailsKey=tails[i%tails.length]
  const trial=readCar({...spec,headlights,tails:tailsKey,glow:neon[i],beams:i%2?'high':'low',springs:'race'},hd)
  assert.notDeepEqual(trial.headlights,base.headlights)
  // All rear white and reverse lamps must retain their existing colors.
  assert.deepEqual(trial.markers,base.markers)
  for(const [i,rgb] of base.headlights.entries()){
   if(rgb[2]<.1)assert.deepEqual(trial.headlights[i],rgb,spec.model+" preserve amber indicators")
   else if(headlights==="off")assert.ok(Math.max(...trial.headlights[i])<.06)
  }
  const first=trial.headlights.findIndex((c,n)=>c.some((v,k)=>v!==base.headlights[n][k]))
  assert.ok(first>=0)
  colors.add(trial.headlights[first].map(v=>v.toFixed(4)).join())
  tints.add(trial.rest.join())
  assert.ok(trial.spill)
  hues.add(trial.spill.neonHue.value.toArray().join())
  assert.equal(trial.spill.beamPower.value>0,headlights!=='off')
  if(hd)assert.equal(trial.flare.brightness.value>0,headlights!=='off')
  count++
 }
 assert.equal(hues.size,neon.length)
 assert.equal(tints.size,tails.length)
 assert.ok(colors.size>=heads.length)
 const low=readCar({...spec,beams:'low'},hd),high=readCar({...spec,beams:'high'},hd)
 assert.ok(high.spill.reach.value>low.spill.reach.value)
 assert.ok(high.spill.beamPower.value>low.spill.beamPower.value)
}
console.log('Verified',count,'custom lighting configurations, both beam ranges, braking and reverse lamps.')
