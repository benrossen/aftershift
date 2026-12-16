// Offline synthesis and Web Audio scheduling checks. Run with node tests/audio.mjs.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Sound} from '../docs/js/sound.js'
import {catalog, rpmLimit} from '../docs/js/catalog.js'

class Parameter {
  constructor() { this.events = [] }
  set value(x) { assert.ok(Number.isFinite(x)); this.last = x }
  get value() { return this.last }
  setTargetAtTime(x,t,tau) {
    assert.ok(Number.isFinite(t) && t >= 0 && (tau == null || tau > 0))
    this.value = x
    this.events.push([x,t])
  }
  setValueAtTime(x,t) { this.setTargetAtTime(x,t) }
  linearRampToValueAtTime(x,t) { this.setTargetAtTime(x,t) }
  exponentialRampToValueAtTime(x,t) { assert.ok(x > 0); this.setTargetAtTime(x,t) }
  cancelScheduledValues(t) { this.events = this.events.filter(([,time])=>time<t) }
}
class Node {
  gain = new Parameter()
  frequency = new Parameter()
  playbackRate = new Parameter()
  Q = new Parameter()
  connect(node) { this.destination = node; return node }
  disconnect() { this.destination = null }
  start(t=0) { this.startTime = t }
  stop(t) { this.endTime = t }
}
class Context {
  state = 'running'
  currentTime = 0
  destination = new Node()
  sampleRate = 44100
  createGain() { return new Node() }
  createDynamicsCompressor() {
    return Object.assign(new Node(),Object.fromEntries(['threshold','knee','ratio','attack','release'].map(k=>[k,new Parameter()])))
  }
  createBiquadFilter() { return new Node() }
  createBufferSource() { return new Node() }
  createOscillator() { return new Node() }
  createBuffer(channels, count, rate) {
    const data = new Float32Array(count)
    return {duration: count / rate, getChannelData: () => data}
  }
}
const sound = new Sound()
assert.equal(sound.preview(catalog[0]), false)
globalThis.AudioContext = Context
sound.enabled = false
assert.equal(sound.preview(catalog[0]), false)
assert.equal(sound.ctx,undefined)
sound.enabled = true
const cars = [
  ...catalog,
  ...['i6', 'v8', 'v12'].map(engine=>({...catalog[0], engine})),
  ...['coupe', 'muscle', 'gt', 'hyper'].map(body=>({body}))
]
const fingerprints = new Set()
for (const car of cars) {
  for (const exhaust of ['stock','sport','touring','race','titanium']) {
    const spec = {...car,exhaust,redline:'plus500'}
    assert.ok(sound.preview(spec,1))
    const m = sound.audition
    assert.ok(sound.previewing)
    assert.ok(m.sources.every(source=>source.endTime === m.startTime + 2.5))
    const pcm = m.sources[0].buffer.getChannelData(0)
    const rms = Math.sqrt(pcm.reduce((p,x)=>p+x*x,0)/pcm.length)
    assert.ok(Math.abs(rms-.36)<1e-4)
    fingerprints.add(createHash('sha256').update(pcm).digest('hex'))
    sound.ctx.currentTime = m.startTime + 1.25
    assert.equal(sound.previewRPM,rpmLimit(spec))
    assert.ok(Math.abs(m.engine.pitch.events[50][0] * 6000 - rpmLimit(spec)) < .0001)
    sound.ctx.currentTime = m.startTime + 2.51
    assert.ok(!sound.previewing)
    m.sources[0].onended()
    assert.ok(!m.bus.destination)
  }
}
assert.equal(fingerprints.size,cars.length*5)
assert.ok(sound.motors.size <= 10)

const tuned = {...catalog[0],exhaust:'sport',overrun:'crackle',intake:'race',cams:'race',tone:'bright'}
sound.preview(tuned,.55)
const old = sound.audition
assert.equal(old.bark.level.events.length,10)
assert.ok(old.induction.level.events.some(([gain])=>gain>.01))
sound.preview({...tuned,overrun:'off',tone:'deep'})
assert.ok(old.sources.every(s=>s.endTime < sound.ctx.currentTime + .07))
old.sources[0].onended()
assert.ok(sound.previewing)
assert.ok(!sound.audition.bark)
assert.ok(sound.audition.cutoff < old.cutoff)
sound.enabled = false
assert.ok(!sound.previewing)
assert.equal(sound.previewRPM,0)
sound.enabled = true

for (const boost of ['stock','turbo','twin','super']) {
  let shift=false, vent=false
  const car = {...tuned,boost}
  sound.preview(car)
  for(let i=0; i<240; i++){
    sound.ctx.currentTime += 1/60
    const gas = i<180, speed = gas ? i*.35 : 63-(i-180)*.55
    sound.drive({...car,speed,top:75,rpm:i<100 ? 1300+i*65 : 6350,gear:i<100?1:2,
      gas,braking:!gas,steer:.6,near:.3,offtrack:i===211,contact:i===217?.6:0},1/60)
    assert.ok(!sound.previewing)
    const m = sound.mix
    if (m.lastShift>0)shift = true
    if (m.vent>.04)vent = true
    assert.equal(!!m.blower,boost==='super')
  }
  assert.ok(shift)
  assert.equal(vent,boost==='turbo'||boost==='twin')
  assert.ok(sound.mix.bark.level.events.length >= 10)
  assert.ok(!sound.preview(car))
  sound.stop()
  assert.ok(!sound.mix)
}
console.log('Audio passed for '+fingerprints.size+' distinct firing loops, preview, limiters, induction, shifts, overrun, mute and teardown.')
