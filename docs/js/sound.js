import {rpmLimit,idleRpm} from './catalog.js'

// Each pattern spans two crank revolutions. L and R designate the two
// exhaust paths. A single collector gets evenly spaced pulses throughout.
const LEGACY = {
  coupe:  { banks: 'LRLRLR',   delay: .16, rasp: .20, cutoff: 3150 },
  muscle: { banks: 'LRRLRLLR', delay: .38, rasp: .13, cutoff: 2250 },
  gt:     { banks: 'LRLRLRLR', delay: .21, rasp: .25, cutoff: 3750 },
  hyper:  { banks: 'LRLRLRLRLR', delay: .13, rasp: .28, cutoff: 4800 }
}

// These are sound design parameters rather than recorded samples or engine
// specifications. Delay is a fraction of the firing interval. The intake
// formant is in Hz and the last parameter controls compressor lag in seconds.
function voice(banks, delay, rasp, cutoff, formant, intake, lag = 0) {
  return { banks, delay, rasp, cutoff, formant, intake, lag }
}

const STOCK = {
  miata:   voice('LLLL',         0,   .17, 2700,   880, .090),
  e30:     voice('LLLL',         0,   .45, 4450,  1490, .164),
  sti:     voice('LLRR',         .51, .17, 2050,   460, .076, .28),
  supra:   voice('LLLLLL',       0,   .10, 2250,   660, .085, .14),
  mustang: voice('LRRLRLLR',     .33, .32, 3540,  1020, .118),
  c8:      voice('RLLRLRRL',     .49, .13, 2130,   510, .094),
  gt3rs:   voice('LRLRLR',       .19, .41, 5160,  2160, .160),
  f40:     voice('LRLRLRLR',     .07, .33, 3960,  1330, .112, .50),
  svj:     voice('LRLRLRLRLRLR', .09, .24, 5600,  2540, .145)
}

const SWAP = {
  i6:  voice('LLLLLL',       0,   .27, 3550,  1240, .127, .32),
  v8:  voice('LRRLRLLR',     .42, .35, 3260,   790, .135),
  v12: voice('LRLRLRLRLRLR', .17, .35, 5250,  1890, .156)
}

function selectMotor(model, engine, body) {
  const owns = Object.prototype.hasOwnProperty
  if (owns.call(SWAP, engine)) return SWAP[engine]
  if (owns.call(STOCK, model)) return STOCK[model]
  return owns.call(LEGACY, body) ? LEGACY[body] : LEGACY.gt
}

const SOUND_KEYS = ['exhaust','tone','cams','redline','intake','boost','overrun']
const clamp = n => Math.max(0, Math.min(1, n || 0))
const tau = Math.PI * 2
const target = (param, value, time, lag = .035) => param.setTargetAtTime(value, time, lag)

// Pulse shaping works independently of the engine's firing order. Resonator
// decay and reflections from a second collector give each system a different
// note even on a phone speaker without much low-frequency response.
const PIPES = {
  stock:    {rasp:1,   decay:1.13, cutoff:1,   ring:0,    echo:0,    throat:1,   gain:1},
  touring:  {rasp:.33, decay:.76,  cutoff:.50, ring:-.07, echo:.41,  throat:1.7, gain:.80},
  sport:    {rasp:1.4, decay:1.36, cutoff:1.2, ring:.06,  echo:-.39, throat:1.9, gain:1.04},
  race:     {rasp:2.2, decay:1.86, cutoff:1.7, ring:.17,  echo:-.74, throat:2.7, gain:1.08},
  titanium: {rasp:1.6, decay:.93,  cutoff:1.8, ring:.33,  echo:.84,  throat:.65, gain:.98}
}
const TONES = {
  deep:   {frequency:225, gain:6.8, cutoff:.68, volume:.84},
  stock:  {frequency:870, gain:0, cutoff:1, volume:1},
  bright: {frequency:1850,gain:6.4, cutoff:1.6, volume:.90}
}
function select(set, key) {
  return Object.prototype.hasOwnProperty.call(set, key) ? set[key] : set.stock
}

function setup(motor, spec) {
  const pipe = select(PIPES, spec.exhaust)
  const tone = select(TONES, spec.tone)
  const intake = spec.intake === 'cold' ? 1 : spec.intake === 'race' ? 2 : 0
  const cams = spec.cams === 'sport' ? 1 : spec.cams === 'race' ? 2 : 0
  const lag = spec.boost === 'turbo' ? .40 : spec.boost === 'twin' ? .16
    : spec.boost === 'super' ? 0 : motor.lag || 0
  const pops = spec.overrun === 'subtle' ? 1 : spec.overrun === 'crackle' ? 2 : 0
  const limit = spec.redline >= 4000 && spec.redline <= 12000 ? +spec.redline : rpmLimit(spec)
  return {pipe, tone, lag, pops, cams, limit, motor, boostType:spec.boost,
    intakeKit:intake, idle:idleRpm(spec),
    formant:(motor.formant || 850) * (1 + intake * .22 + cams * .08),
    cutoff:motor.cutoff * tone.cutoff * pipe.cutoff,
    volume:tone.volume * pipe.gain}
}

// Generate a seamless sample at 6,000 rpm. Re-pitch the whole firing train
// in hardware. The resonances of the exhaust and cockpit stay fixed in Hz.
function makeMotor(ctx, motor, pipe) {
  const cycles = 32, rate = 48000, period = 960
  const exhaust = ctx.createBuffer(1, cycles * period, rate)
  const intake = motor.intake ? ctx.createBuffer(1, cycles * period, rate) : null
  const data = exhaust.getChannelData(0), air = intake?.getChannelData(0)
  const { banks, delay, rasp } = motor
  const edge = rasp * pipe.rasp
  const step = period / banks.length
  const ring = 1 + (motor.formant || 0) / (banks.length * 50)
  const variation = air ? .08 + rasp * .14 : .044
  // Repeatable cycle-to-cycle variation so the same car keeps its voice.
  let seed = motor.cutoff
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  // Small differences between cylinders give even-firing engines audible
  // lower harmonics instead of a single, fatiguing pitch near the limiter.
  const balance = Array.from(banks, () => air ? .77 + random() * .46 : 1)
  for (let i = 0; i < cycles * banks.length; ++i) {
    const cylinder = i % banks.length
    const second = banks[cylinder] === 'R'
    const phase = second ? delay : 0
    const opening = Math.round((i + variation * random()) * step)
    const start = opening + Math.round(phase * step)
    const strength = (.76 + .43 * random()) * (second ? .74 : 1) * balance[cylinder]
    const resonance = .37 + .05 * random() + pipe.ring
    let hiss = 0
    for (let j = 0; j < step * 5; ++j) {
      const age = j / step
      const env = strength * (1 - Math.exp(-age * 32)) * Math.exp(-age * pipe.decay)
      hiss += .42 * (random() * 2 - 1 - hiss)
      const pulse = .96 * Math.cos(tau * resonance * age) +
        .34 * Math.cos(tau * .95 * age) + edge * (Math.cos(2.07 * tau * age) + hiss * 1.24) +
        pipe.echo * Math.sin(tau * (pipe === PIPES.titanium ? 3.96 : 1.43) * age)
      data[(start + j) % data.length] += env * pulse
      // Intake pulses precede the collector delays. The separate layer
      // opens up under load, particularly on high-revving naturally aspirated cars.
      if (air) {
        const induction = Math.sin(tau * ring * age) + .63 * Math.sin(tau * 2 * age) + hiss * .75
        air[(opening + j) % air.length] += env * induction
      }
    }
  }
  for (let i = 0; i < data.length; ++i) {
    const phase = tau * i / period
    data[i] = Math.tanh(1.7 * (data[i] + pipe.throat * (.11 * Math.sin(2 * phase) + .07 * Math.sin(3 * phase))))
  }
  for (const samples of [data, air]) {
    if (!samples) continue
    let power = 0, sum = 0
    for (let i = 0; i < samples.length; ++i) {
      sum += samples[i]
      power += samples[i] * samples[i]
    }
    const mean = sum / samples.length
    const norm = .36 / Math.sqrt(power / samples.length - mean * mean)
    for (let i = 0; i < samples.length; ++i) samples[i] = (samples[i] - mean) * norm
  }
  return { exhaust, intake }
}

function filter(ctx, type, frequency, q) {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.Q.value = q
  return node
}

export class Sound {
  constructor() {
    this._enabled = true
    this.motors = new Map()
  }

  get enabled() { return this._enabled }
  set enabled(value) {
    this._enabled = Boolean(value)
    if (!this.enabled) this.stop()
    if (this.master) target(this.master.gain, this.enabled ? .83 : 0, this.ctx.currentTime, .009)
  }

  // Run synchronously inside a tap/key handler. Audio is optional even when
  // a browser advertises Web Audio but denies creation or resumption.
  unlock() {
    if (!this.enabled || this.unsupported) return
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext
        if (!Context) return
        const ctx = new Context()
        const master = ctx.createGain()
        master.gain.value = .83
        const highpass = filter(ctx, 'highpass', 42, 0)
        master.connect(highpass)
        // Keep occasional overlapping shifts, pops and track impacts in
        // headroom without levelling out the difference between exhausts.
        if (ctx.createDynamicsCompressor) {
          const limiter = ctx.createDynamicsCompressor()
          limiter.threshold.value = -5
          limiter.knee.value = 5
          limiter.ratio.value = 14
          limiter.attack.value = .002
          limiter.release.value = .09
          highpass.connect(limiter)
          limiter.connect(ctx.destination)
        } else highpass.connect(ctx.destination)
        const noise = ctx.createBuffer(1, 96000, 48000)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        this.ctx = ctx
        this.master = master
        this.noise = noise
        this.mix = this.audition = null
        this.motors.clear()
        const silent = ctx.createBufferSource()
        silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
        silent.connect(master)
        silent.start()
      }
      if (this.ctx.state !== 'running') this.ctx.resume()?.catch(() => {
        if (this.ctx.state !== 'running') this.stopPreview()
      })
    } catch { this.unsupported = true }
  }

  // Short cues share a soft attack and exponential decay, preventing clicks.
  _cue(hz, endHz, duration, volume, delay = 0, type = 'sine') {
    if (!this.enabled || !this.ctx || this.unsupported || this.ctx.state === 'closed') return
    const ctx = this.ctx, when = ctx.currentTime + delay
    const gain = ctx.createGain(), source = ctx.createOscillator()
    source.type = type
    source.frequency.setValueAtTime(hz, when)
    source.frequency.exponentialRampToValueAtTime(endHz, when + duration)
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(volume, when + .005)
    gain.gain.exponentialRampToValueAtTime(.0001, when + duration)
    source.connect(gain)
    gain.connect(this.master)
    source.start(when)
    source.stop(when + duration + .005)
  }

  click() {
    this._cue(895, 400, .055, .10, 0, 'triangle')
    this._cue(160, 70, .075, .09)
  }

  count(go) {
    const note = go ? 1046 : 523
    this._cue(note, note, go ? .78 : .38, .21, 0, 'triangle')
    this._cue(note * 2, note * 2, go ? .38 : .16, .055)
  }

  finish(win) {
    const notes = win ? [392, 523.25, 659.25, 784, 1046.5] : [392, 330, 523.25]
    notes.forEach((hz, i) => {
      const last = i === notes.length - 1
      this._cue(hz, hz, last ? 1.2 : .5, .15, i * .115, 'triangle')
      this._cue(hz * .5, hz * .5, last ? 1.1 : .38, .1, i * .115)
    })
  }

  _start(motor, spec, preview = false) {
    const ctx = this.ctx
    const tuning = setup(motor, spec)
    const {tone, pipe, idle, lag, formant, pops, intakeKit} = tuning
    const key = [motor.banks,motor.cutoff,motor.delay,spec.exhaust || 'stock'].join('/')
    if (!this.motors.has(key)) {
      this.motors.set(key, makeMotor(ctx, motor, pipe))
      if (this.motors.size > 10) this.motors.delete(this.motors.keys().next().value)
    }
    const { exhaust, intake } = this.motors.get(key)
    const noise = this.noise
    const bus = ctx.createGain(), sources = []
    const startTime = ctx.currentTime + .005
    bus.gain.value = 0
    bus.connect(this.master)
    target(bus.gain, preview ? .88 : 1, startTime, .024)
    const offset = Math.random() * exhaust.duration
    function layer(sample, shape, freq, q, rate, position, colour) {
      const gain = ctx.createGain()
      gain.gain.value = 0
      const src = sample ? ctx.createBufferSource() : ctx.createOscillator()
      if (sample) {
        src.buffer = sample
        src.loop = true
        src.playbackRate.value = rate
      } else {
        src.frequency.value = freq
      }
      const eq = shape ? filter(ctx, shape, freq, q) : null
      if (eq) {
        if (shape === 'peaking') eq.gain.value = 5 + intakeKit
        src.connect(eq)
      }
      const path = eq || src
      if (colour?.gain) {
        const peak = filter(ctx, 'peaking', colour.frequency, .81)
        peak.gain.value = colour.gain
        path.connect(peak)
        peak.connect(gain)
      } else path.connect(gain)
      gain.connect(bus)
      if (sample) src.start(startTime, position ?? Math.random() * sample.duration)
      else src.start(startTime)
      sources.push(src)
      return { level: gain.gain, pitch: sample ? src.playbackRate : src.frequency, freq: eq?.frequency, q: eq?.Q }
    }
    // Engine and intake stay phase locked. The extra layers are silent or
    // absent unless requested, so a stock motor costs as little as before.
    const mix = {
      ...tuning, spec:{...spec}, bus, sources, startTime, previousSpeed:null, lastHit:-1, lastShift:-1, gear:null,
      lastUpdate:-1, throttle:0, boost:0, vent:0, lastBurst:-1,
      engine: layer(exhaust, 'lowpass', 2000, -2, idle / 6000, offset, tone),
      intake: intake && layer(intake, 'peaking', formant, 1.25, idle / 6000, offset),
      induction: intakeKit && layer(noise, 'bandpass', 1100, 1.9, 1),
      turbo: lag && layer(noise, 'bandpass', 2200, 8, .91),
      blower: spec.boost === 'super' && layer(null, null, 330),
      whine: layer(null, null, 550),
      bark: pops && layer(noise, 'lowpass', 1200, 0, .88),
      thump: pops && layer(null, null, 110)
    }
    if (!preview) {
      mix.rival = layer(exhaust, 'lowpass', 1650, -3, idle / 7000)
      mix.wind = layer(noise, 'lowpass', 800, -4, 1)
      mix.road = layer(noise, 'bandpass', 180, 1.2, .73)
      mix.tire = layer(noise, 'bandpass', 1250, 14, 1)
      mix.impact = layer(noise, 'lowpass', 570, 1, .83)
    }
    sources[0].onended = () => {
      bus.disconnect()
      if (this.audition === mix) this.audition = null
    }
    return mix
  }

  _afterfire(m, time, energy, shift) {
    if (!m.pops || energy < .15 || time - m.lastBurst < .32) return
    m.lastBurst = time
    // Short bursts of filtered noise and a falling resonant pitch. The
    // asymmetry lets individual pops come through over the coasting engine.
    const delays = m.pops === 1 ? [0] : shift ? [0, .071] : [0, .053, .146, .182, .29]
    for (const [i, delay] of delays.entries()) {
      const t = time + .027 + delay
      const punch = (.24 + .76 * energy) * [1,.45,.72,.29,.52][i] * (m.pops === 1 ? .39 : 1)
      target(m.bark.freq, 820 + 2450 * punch, t, .002)
      target(m.bark.level, punch * .66, t, .0013)
      target(m.bark.level, 0, t + .005, .011)
      target(m.thump.pitch, 178 + 94 * punch, t, .001)
      target(m.thump.pitch, 76, t + .003, .012)
      target(m.thump.level, punch * .21, t, .0016)
      target(m.thump.level, 0, t + .006, .016)
    }
  }

  _rev(m, t, elapsed, rpm, demand, lift, speed) {
    const {motor, limit, cams, intakeKit, boostType} = m
    const rev = rpm / limit
    const shift = lift < 1
    if ((demand < .15 || shift) && m.throttle > .31) {
      this._afterfire(m, t, rev * m.throttle, shift)
    }
    m.throttle += (demand - m.throttle) * (1 - Math.exp(-elapsed * 12))
    const load = m.throttle * lift
    const flutter = Math.sin(15 * t) + .44 * Math.sin(23.7 * t)
    const lope = 1 - clamp((rpm - m.idle) / 1150)
    const pitch = rpm / 6000 + lope * ((.003 + motor.delay * .012) * Math.sin(13 * t) + cams * .008 * flutter)
    const cut = rev > .986 && Math.sin(54 * (t - m.startTime)) < 0 ? .48 : 1
    target(m.engine.pitch, pitch, t, .026)
    target(m.engine.freq, 650 + m.cutoff * (.34 + load * .66 + cams * rev * .10) * rev, t)
    const power = (.17 + load * .21 + .065 * rev) * lift
    target(m.engine.level, power * m.volume * (1 + lope * cams * .11 * flutter) * cut, t, cut < 1 ? .008 : .019)
    if (m.intake) {
      const growl = motor.intake * (1 + intakeKit * .34 + cams * .18)
      target(m.intake.pitch, pitch, t, .026)
      target(m.intake.level, growl * (.06 + load * .94) * (.22 + .78 * rev ** 2) * cut, t)
    }
    if (m.induction) {
      target(m.induction.freq, 530 + rev * (1100 + intakeKit * 430), t)
      target(m.induction.level, .103 * intakeKit * load * rev, t)
    }
    if (m.turbo) {
      // Compressor inertia and pressure release follow the throttle.
      if ((demand < .15 || shift) && m.boost > .14) {
        m.vent = m.boost
        m.boost *= .12
      }
      const spool = demand < .15 || shift ? 0 : load * clamp((rev - .18 - m.lag * .42) * 2.5)
      m.boost += (spool - m.boost) * (1 - Math.exp(-elapsed / m.lag))
      m.vent *= Math.exp(-elapsed / .135)
      const twin = boostType === 'twin'
      target(m.turbo.freq, 950 + m.boost * (twin ? 3250 : 2360) + m.vent * 2000, t, .03)
      target(m.turbo.q, (twin ? 7 : 9) / (1 + m.vent * 16), t, .016)
      target(m.turbo.level, (twin ? .30 : .24) * m.boost + .51 * m.vent, t, .018)
    }
    if (m.blower) {
      target(m.blower.pitch, 120 + .249 * rpm, t, .026)
      target(m.blower.level, .049 * (.28 + .72 * load) * rev, t)
    }
    target(m.whine.pitch, 158 + rpm * .151 + speed * 2, t, .035)
    target(m.whine.level, .012 * rev * (demand < .15 ? .72 : load), t)
  }

  get previewing() {
    return !!this.audition && this.ctx.currentTime < this.audition.startTime + 2.5
  }

  get previewRPM() {
    if (!this.previewing) return 0
    return Math.round(this.audition.rpmAt(this.ctx.currentTime - this.audition.startTime))
  }

  // The Web Audio clock runs the entire sweep, including lift-off, fade and
  // disposal, so background tabs never leave a motor looping indefinitely.
  preview(spec = {}, throttle = .7) {
    if (!this.enabled || this.mix) return false
    this.unlock()
    if (!this.ctx || this.unsupported || this.ctx.state === 'closed') return false
    this.stopPreview()
    const motor = selectMotor(spec.model, spec.engine, spec.body)
    const m = this.audition = this._start(motor, spec, true)
    throttle = clamp(throttle)
    m.rpmAt = seconds => {
      const ramp = clamp((seconds - .14) / .98)
      const falling = Math.max(0, seconds - 1.42)
      const rev = throttle * ramp * (2 - ramp) * Math.exp(-3.8 * falling)
      return m.idle + (m.limit - m.idle) * rev
    }
    for (let i = 0; i < 98; i++) {
      const secs = i / 40
      const pedal = secs < .14 || secs >= 1.42 ? .02 : throttle
      this._rev(m, m.startTime + secs, .025, m.rpmAt(secs), pedal, 1, 0)
    }
    target(m.bus.gain, 0, m.startTime + 2.26, .033)
    for (const source of m.sources) source.stop(m.startTime + 2.5)
    return true
  }

  drive(spec, dt = 1 / 60) {
    if (!this.enabled || !this.ctx || this.unsupported || this.ctx.state !== 'running') return
    if (this.audition) this.stopPreview()
    const {speed = 0, top = 70, gear = 1, steer = 0, braking, offtrack, contact, near, gas} = spec
    const motor = selectMotor(spec.model, spec.engine, spec.body)
    if (this.mix && (this.mix.motor !== motor || SOUND_KEYS.some(k => this.mix.spec[k] !== spec[k]))) this.stop()
    const m = this.mix ||= this._start(motor, spec)
    const t = this.ctx.currentTime
    const rpm = Math.max(m.idle, Math.min(m.limit, spec.rpm ?? m.idle))
    const hit = clamp(contact)
    if (hit > .09 && t - m.lastHit > .23) {
      m.lastHit = t
      m.impact.level.cancelScheduledValues(t)
      m.impact.level.setValueAtTime(.8 * hit, t)
      target(m.impact.level, 0, t + .009, .061)
      this._cue(148, 48, .28, .36 * hit, 0, 'triangle')
    }
    if (m.gear != null && m.gear !== gear && speed > 5 && t - m.lastShift > .145) {
      this._cue(140, 60, .14, .15, 0, 'triangle')
      m.lastShift = t
    }
    m.gear = gear
    // Schedule controls at most 45 times per second, independent of refresh rate.
    if (t - m.lastUpdate < .022) return
    const elapsed = m.previousSpeed === null ? dt : t - m.lastUpdate
    const accel = (speed - (m.previousSpeed ?? speed)) / Math.max(elapsed, .008)
    m.lastUpdate = t
    m.previousSpeed = speed
    const pace = clamp(speed / top)
    const demand = braking || gas === 0 || gas === false ? .02 : clamp(.38 + accel * .13 + pace * .35)
    const lift = t - m.lastShift < .074 ? .48 : 1
    this._rev(m, t, elapsed, rpm, demand, lift, speed)
    target(m.rival.pitch, rpm / 6800 + .073 * Math.sin(t * 2.1) + .034, t, .16)
    target(m.rival.level, clamp(near) * .16, t, .08)
    target(m.wind.level, .56 * pace ** 1.6, t)
    target(m.wind.freq, 500 + pace * 800, t)
    target(m.road.level, clamp(speed / 10) * (offtrack ? .87 : .115 + pace * .095), t)
    target(m.road.freq, offtrack ? 380 : 105 + pace * 220, t)
    target(m.road.pitch, .43 + .85 * pace, t)
    const slip = clamp((Math.abs(steer) * 1.22 + (braking ? 1.1 : 0)) * clamp(speed / 35) - .63)
    target(m.tire.level, offtrack ? 0 : .65 * slip, t, .06)
    target(m.tire.freq, 840 + 480 * pace + 130 * slip + Math.sin(43 * t) * 41, t)
  }

  _release(m) {
    if (!m || this.ctx.state === 'closed') return
    const t = this.ctx.currentTime
    m.bus.gain.cancelScheduledValues(t)
    target(m.bus.gain, 0, t, .009)
    for (const source of m.sources) source.stop(t + .065)
  }

  stopPreview() {
    this._release(this.audition)
    this.audition = null
  }

  stop() {
    this.stopPreview()
    this._release(this.mix)
    this.mix = null
  }
}
