import {engineCurve,rpmLimit,idleRpm,baseCar} from './catalog.js'

// Longitudinal distance and lateral position are measured in the moving frame
// of the circuit. This also keeps the two levels of Suzuka's bridge separate.
const { min, max, abs, sign, sqrt, sin, cos, floor, atan2 } = Math
const mph = .44704
const G = 9.81
const clamp = (v, a, b) => max(a,min(b,v))
const positive = (v, fallback) => Number.isFinite(v) && v>0 ? v : fallback
const wrap = (s,L) => s - L * floor(s/L)
const gap = (a,b,L) => wrap(b.s-a.s+.5*L,L)-.5*L
const gripTable = new WeakMap()
// The automatic driver shifts at full throttle. Preserve all road ratios,
// including overdrive gears that may never be reached on a racing lap.
// Nominal tire circumference is reduced slightly for deflection under load.
function transmission(spec){
  const stock=baseCar(spec.model), rpmMax=rpmLimit(spec), idle=idleRpm(spec)
  if(!stock){
    // V1 custom builds have neither a fixed wheel size nor real gear ratios.
    const shifts=[.27,.44,.60,.75,.89,1.04].map(f=>spec.top*mph*f)
    return {shifts,rpmMax,idle}
  }
  const {ratios,finalDrive,rearTire,transfer=1}=stock
  const [width,aspect,rim]=rearTire
  const circumference=Math.PI*(.0254*rim+.00002*width*aspect)*.97
  const gearing=spec.gearing==='short'?.922:spec.gearing==='long'?1.047:1
  const scale=circumference*rpmMax*gearing/(60*finalDrive*transfer)
  // A swap or a large tune can exceed the stock box's mechanical limit.
  // Lengthen the final drive just enough to support the new advertised speed.
  const atLimit=max(scale,spec.top*mph*ratios.at(-1))
  return {shifts:ratios.map(r=>atLimit/r),rpmMax,idle}
}
function updateTransmission(c) {
  const {shifts,speed,rpmMax,idle}=c
  let index=c.gear-1
  while(index<shifts.length-1&&speed>=shifts[index]*.989)index++
  // Shift back at a lower speed to avoid hunting in sustained bends.
  while(index>0&&speed<shifts[index-1]*.925)index--
  c.gear=index+1
  c.rpm=clamp(speed/shifts[index]*rpmMax,idle,rpmMax)
}

// Ratings already include the peak power and weight of the build. Apply only
// changes to the shape of the power band when the owner retunes an engine.
// Sampling at setup lets the race loop interpolate cheaply on small phones.
function powerBand(spec,box,launchDrag) {
  if(![spec.intake,spec.boost,spec.cams].some(v=>v&&v!=='stock'))return null
  const stock={...spec,intake:'stock',boost:'stock',cams:'stock'}
  const {rpmMax,shifts,idle}=box,samples=new Float32Array(101)
  for(let i=0;i<=100;i++){
    const rpm=max(idle,rpmMax*i/100)
    const ref=engineCurve(stock,rpm)
    samples[i]=ref?clamp(engineCurve(spec,rpm)/ref,.78,1.22):1
  }
  const single=spec.boost==='turbo',twin=spec.boost==='twin'
  const delay=single?.38:twin?.18:0,boost=single?.15:twin?.2:0
  // Normalize the time spent in each part of the launch. Keep distinct
  // torque delivery while matching the advertised 0–60 and its grip cap.
  let seconds=0,index=0
  for(let i=0;i<240;i++){
    const phase=(i+.5)/240,pace=phase*60/spec.top,speed=phase*60*mph
    while(index<shifts.length-1&&speed>=shifts[index]*.989)index++
    const traction=spec.drive==='AWD'?1+.095*(1-phase)*(1-3*phase):1
    seconds+=(1+.65*pace*pace)/((1-pace*pace)*traction*atRpm(samples,max(idle/rpmMax,speed/shifts[index])))
  }
  const launch=seconds/(240*launchDrag*(1-boost*delay/spec.accel))
  return {samples,spool:0,delay,boost,launch}
}
function atRpm(samples,rev) {
  const position=clamp(rev,0,1)*100
  const i=min(floor(position),99)
  return samples[i]+(position-i)*(samples[i+1]-samples[i])
}
function torqueFactor(band,rev,speed,gas,dt) {
  const correction=1+(band.launch-1)*clamp(2-speed/(60*mph),0,1)
  let power=atRpm(band.samples,rev)*correction
  if(band.delay){
    // Brake or lift to vent the compressor. The supercharger does not lag.
    band.spool+=(gas-band.spool)*(1-Math.exp(-dt/(gas>band.spool?band.delay:.12)))
    power*=1-(1-band.spool)*band.boost
  }
  return power
}

// Sample once per layout. The racing line enters wide, clips the inside
// through the corner, then uses the far side of the road on the way out.
function survey(track) {
  if (gripTable.has(track)) return gripTable.get(track)
  const n = Math.ceil(track.length/2), dx = track.length/n
  const k = new Float32Array(n), bank = new Float32Array(n)
  const line = new Float32Array(n), slope = new Float32Array(n)
  for(let i=0;i<n;i++) {
    const p = track.sample(i*dx)
    k[i] = p.curvature
    bank[i] = p.bank
    slope[i] = p.slope
  }
  for(let i=0;i<n;i++) {
    const near = Math.tanh((k[i]+k[(i+5)%n]+k[wrap(i-5,n)])*44)
    const approach = Math.tanh(k[(i+27)%n]*150)
    const exit = Math.tanh(k[wrap(i-23,n)]*150)
    line[i] = (track.width*.5-2)*(.84*near - (.45*approach+.32*exit)*(1-abs(near)))
  }
  const data = {n, dx, k, bank, line, slope, oval:track.id==='oval'}
  gripTable.set(track,data)
  return data
}

// Compute a braking curve backwards from each apex. Two passes handle
// corners with braking zones that span the timing line.
function envelope(road, car) {
  const {n,dx,k,bank} = road
  const limit = new Float32Array(n), target = new Float32Array(n)
  for (let i=0;i<n;i++) {
    const crossfall = -sign(k[i])*Math.tan(bank[i])
    const support = G*(car.mu+crossfall)/max(.35,1-car.mu*crossfall)
    limit[i] = sqrt(max(3,support)/max(.0001,abs(k[i])))
  }
  let speed = 160
  const stopping = 2*car.brakePower*.92*dx
  for(let j=2*n-1;j>=0;j--) {
    const i = j%n
    speed = min(limit[i]*car.pace, sqrt(speed*speed + stopping))
    target[i] = speed
  }
  car.limit = limit
  car.target = target
}

function setup(entry,i,difficulty,road) {
  const spec = entry.car
  const grid = i===0 ? 4 : i<=4 ? i-1 : i
  const skill = clamp((entry.skill??75)/100,0,1)
  const scale = difficulty==='easy' ? .825
    : difficulty==='hard' ? (road.oval ? .991 : .958)
    : (road.oval ? .954 : .925)
  const pace = !i ? 1 : scale + (skill-.77)*.25
  const top = spec.top*mph
  // Acceleration and braking ratings already describe the complete car.
  // Use mass for inertia and impact response, without counting weight twice.
  const mass=positive(spec.mass,1500)
  const inertia=clamp(sqrt(1500/mass),.82,1.22)
  const response=clamp(positive(spec.handling,1)*(.4+.6*inertia),.7,1.35)
  const stability=clamp(positive(spec.stability,1),.7,1.35)
  const awd=spec.drive==='AWD'
  const box=transmission(spec)
  // Integrate dt/dv over the 0–60 run to cancel the drag term exactly
  // (on level ground with full traction), including slower historic cars.
  const fraction=clamp(60/spec.top,.001,.98)
  const launchDrag=1.65*Math.atanh(fraction)/fraction-.65
  const car = {
    ...box,gear:1,rpm:box.idle,
    mass, response, stability, awd, band:powerBand(spec,box,launchDrag),
    length:positive(spec.length,4.6), width:positive(spec.width,2.02),
    entry, grid, pace, skill, top, mu:.96+.017*(spec.grip-60),
    brakePower:G*(1.03+.015*(spec.brakes-60)),
    launch:60*mph/spec.accel*launchDrag,
    s:-6*(grid+1), offset:grid%2 ? 2.6 : -2.6,
    yaw:0, speed:0, lateral:0, steer:0, slip:0, draft:0, braking:false, offtrack:false,
    rank:grid+1, lap:1, bestLap:0, lapTime:0, lastLap:0, lapStart:0,
    finished:false, finishTime:0, passSide:0, passTime:0, impactTime:0,
    lane:.96*sin((i+1)*7.63), goal:0, blocked:Infinity
  }
  envelope(road,car)
  return car
}

export class Race {
  constructor({track, entries, laps=1, difficulty='normal', assist=true}) {
    this.track = track
    this.laps = laps
    this.assist = assist
    this.difficulty = difficulty
    this.time = 0
    this.done = false
    this.contact = 0
    this.advice = ''
    this.cueEnd = 0
    this.road = survey(track)
    this.cars = entries.map((e,i)=>setup(e,i,difficulty,this.road))
    this.player = this.cars[0]
    this.order = this.cars.slice().sort((a,b)=>a.rank-b.rank)
  }

  // Inspect everyone before integrating, so grid order cannot change how
  // quickly drivers react to each other.
  traffic(c,dt) {
    const ai = c!==this.player, road=this.road
    const edge = (this.track.width-c.width)*.5-.29
    const approach = wrap(floor((c.s+c.speed*.43)/road.dx),road.n)
    let low=-edge, high=edge, leader=null, ahead=Infinity
    c.blocked = Infinity
    c.draft = 0
    c.passTime -= dt
    for(const b of this.cars) {
      if(c===b || b.finished) continue
      const ds = gap(c,b,this.track.length)
      const length = (b.length+c.length)*.5, width=(b.width+c.width)*.5
      if(ds < -length-1.4 || ds>65) continue
      const across = b.offset-c.offset
      if(ds>length-.6 && abs(across)<width+.58) {
        const tow = clamp((65-ds)/48,0,1)*(1-abs(across)/(width+.58))
        c.draft = max(c.draft,tow*clamp((c.speed-16)/25,0,1))
      }
      if(!ai) continue
      if(abs(ds)<length+1.4) {
        if(across>0) high=min(high,b.offset-width-.21)
        else low=max(low,b.offset+width+.21)
      }
      if(ds>1 && ds<ahead && abs(across)<width+.26) {
        leader=b
        ahead=ds
      }
    }
    if(!ai) return
    let aim = road.line[approach]+c.lane*1.35
    if(leader && ahead < 12+max(0,c.speed-leader.speed)*1.6) {
      const length=(c.length+leader.length)*.5, width=(c.width+leader.width)*.5
      // Hold a chosen side through the pass. Reconsider if that lane closes.
      if(c.passTime<=0 || abs(leader.offset+c.passSide*(width+.38))>edge) {
        const left = leader.offset-low, right = high-leader.offset
        c.passSide = abs(left-right)<.65 ? sign(c.lane) : right>left ? 1 : -1
      }
      c.passTime=.72
      c.passLane=leader.offset+c.passSide*(width+.7)
      if(abs(c.offset-leader.offset)<width+.04) {
        c.blocked=max(0,leader.speed+1.4*(ahead-length-.8))
      }
    }
    if(c.passTime>0) aim=c.passLane
    if(c.s<0) aim = aim*(1+c.s/55)-c.offset*c.s/55
    c.goal = clamp(low<=high ? clamp(aim,low,high) : (low+high)*.5,-edge,edge)
  }

  integrate(c,dt,input) {
    const road = this.road, ai = c!==this.player
    const i = wrap(floor(c.s/road.dx+.5),road.n)
    const k = road.k[i], bank = road.bank[i]
    const edge = this.track.width*.5
    const speed = c.speed, limit=c.limit[i]
    let gas=1, brake=0
    const stretch = c.draft*.075
    const maxSpeed = c.top*(c.pace+stretch)
    let target = Infinity
    if(ai) {
      target = min(maxSpeed,c.target[(i+1)%road.n],c.blocked)
      if(speed>target+.07) {
        brake=1
        gas=0
      }
    } else {
      brake=clamp(input.brake??0,0,1)
      gas=clamp(input.gas??1,0,1)*(1-brake)
      // Ease the throttle at the grip limit. Braking into the bend is manual.
      if(this.assist) gas*=clamp((limit*1.021-speed)*1.15,.04,1)
    }
    const ratio = speed/maxSpeed
    // AWD puts more torque down immediately, then tapers back toward the
    // rated 0–60 time. Both drivetrains retain their specified top speed.
    const launchPhase = min(1,speed/(60*mph))
    const traction = c.awd ? 1+.095*(1-launchPhase)*(1-3*launchPhase) : 1
    const torque=c.band?torqueFactor(c.band,c.rpm/c.rpmMax,speed,gas,dt):1
    const drive = c.launch*c.pace*traction*torque*(1-ratio*ratio)/(1+.65*ratio*ratio)
    const slope = G*sin(road.slope[i])
    let accel = gas*drive + c.draft*1.15 - brake*c.brakePower - slope
    if (!gas && !brake) accel -= .45+ratio*ratio*1.9
    if(ai) {
      if(accel>0) accel=min(accel,max(0,(target-speed)/dt))
      else if(brake) accel=max(accel,(target-speed)/dt)
    }
    c.braking = ai ? accel < -2 : brake>.05
    // Steering help supplies the turn needed to follow the circuit. The
    // driver still chooses a line, and exceeding tire grip causes understeer.
    const excess = max(0,speed-limit*1.015)
    // Overloaded tires keep sliding briefly as grip returns. Entering too
    // fast costs speed at the exit, even if steering help keeps the car in.
    const easy = this.difficulty==='easy' && !ai
    const recovery=(.4+.6*c.stability)*(c.awd ? 1.03 : 1)
    c.slip=clamp(c.slip+(max(0,excess-1.5)*.27-.4*recovery)*dt,0,1)
    const push = clamp(k*250,-1,1)*min(13,excess*.7+c.slip*7/recovery)
    const agility=.5+.5*c.response
    const sideCap = min(7.8,speed*.34)*agility
    const maxLat = G*c.mu
    const steeringRate = min(1,dt*10*c.response)
    if(ai || this.assist) {
      let goal
      if(ai) {
        goal=clamp(2.65*(c.goal-c.offset),-sideCap*.82,sideCap*.82)
      } else {
        const turn = clamp(input.steer??0,-1,1)
        const edgeForce = max(0,abs(c.offset)-edge+1.54+c.width*.5)
        const restore = c.offset*.25*(1-abs(turn))+sign(c.offset)*edgeForce*3.85*agility
        goal=sideCap*turn-restore
      }
      goal -= push * (easy ? .56 : 1)
      const delta = (goal-c.lateral)*7.2*c.response
      const force = maxLat*1.95*c.response
      c.lateral += clamp(delta,-force,force)*dt
      const steering=(k*speed*speed+G*sin(bank))/maxLat + delta*.025
      c.steer += (clamp(steering,-1,1)-c.steer)*steeringRate
    } else {
      // Unassisted steering commands lateral acceleration directly. The
      // return spring damps steering inputs without steering through bends.
      c.steer += (clamp(input.steer??0,-1,1)-c.steer)*steeringRate
      const requirement = k*speed*speed*cos(bank)+G*sin(bank)
      const lateralForce = c.steer*maxLat*1.43
      c.lateral += (lateralForce-requirement-1.65*c.lateral*c.stability)*dt
    }
    c.lateral = clamp(c.lateral,-sideCap*1.36,sideCap*1.36)
    c.offset += c.lateral*dt
    c.offtrack = abs(c.offset)+c.width*.5>edge+.61
    if(c.offtrack) accel-=min(24,max(0,speed-10)*.82)
    const scrub = min(3.5*c.brakePower,max(0,speed-10)*3.5,excess*1.7+c.slip*max(4.5,c.launch)*(easy ? 1 : 3.32))
    c.speed = max(0,speed+(accel-scrub)*dt)
    c.yaw = atan2(c.lateral,max(8,c.speed))
    // Inside lanes are shorter. Sideways travel consumes some forward speed.
    const stride = max(.68,1-c.offset*k*cos(bank))
    c.prev = c.s
    c.s += (c.speed+speed)*.5*cos(c.yaw)*dt/stride
    c.impactTime -= dt
    this.fence(c)
  }

  fence(c) {
    const wall=(this.track.width-c.width)*.5+3.69
    if(abs(c.offset)<=wall) return
    const impact=abs(c.lateral)
    c.offset=sign(c.offset)*wall
    c.lateral=-sign(c.offset)*max(2,impact*.44)
    if(c.impactTime>0) return
    c.speed*=1-min(.33,.045+impact*.025)
    c.impactTime=.38
    if(c===this.player) this.contact=max(this.contact,min(1,.25+.08*impact))
  }

  collide(a,b) {
    if(a.finished || b.finished) return
    const ds = gap(a,b,this.track.length), dx = b.offset-a.offset
    const overlap = (a.length+b.length)*.5-abs(ds)
    const side = (a.width+b.width)*.5-abs(dx)
    if(overlap<=0 || side<=0) return
    // Resolve both penetration and impulse in proportion to inverse mass.
    const shareA=b.mass/(a.mass+b.mass), shareB=1-shareA
    let impact=0
    if(overlap<side) {
      const dir=ds>=0 ? 1 : -1
      a.s-=dir*overlap*shareA
      b.s+=dir*overlap*shareB
      impact=max(0,(a.speed-b.speed)*dir)
      const impulse=impact*1.18*dir
      a.speed=max(0,a.speed-impulse*shareA)
      b.speed=max(0,b.speed+impulse*shareB)
    } else {
      const dir=dx>=0 ? 1 : -1
      a.offset-=dir*side*shareA
      b.offset+=dir*side*shareB
      impact=max(0,(a.lateral-b.lateral)*dir)
      const impulse=impact*1.30*dir
      a.lateral-=impulse*shareA
      b.lateral+=impulse*shareB
      a.speed=max(0,a.speed-impact*.09)
      b.speed=max(0,b.speed-impact*.09)
      this.fence(a)
      this.fence(b)
    }
    if(a===this.player || b===this.player) this.contact=max(this.contact,min(1,impact*.11))
  }

  updateClock(c,dt) {
    const line = c.lap*this.track.length
    c.lapTime = this.time-c.lapStart
    if(c.s<line) return
    const crossing = this.time-dt*clamp((c.s-line)/max(.001,c.s-c.prev),0,1)
    c.lastLap = crossing-c.lapStart
    c.bestLap = c.bestLap ? min(c.bestLap,c.lastLap) : c.lastLap
    if(c.lap>=this.laps) {
      c.finished=true
      c.finishTime=crossing
      c.lapTime=c.lastLap
    } else {
      c.lap++
      c.lapStart=crossing
      c.lapTime=this.time-crossing
    }
  }

  coach() {
    const p=this.player, road=this.road
    const ahead=wrap(floor((p.s+p.speed*.29+1)/road.dx),road.n)
    if(this.done) return ''
    if(p.offtrack) return p.offset>0 ? 'Steer left' : 'Steer right'
    // Keep the cue visible through a braking zone instead of flashing at
    // every small speed correction.
    const target=p.target[ahead]
    const slowing=p.speed>target*.93 && p.speed>p.target[(ahead+12)%road.n]*.995
    if(this.advice==='Brake' && (this.time<this.cueEnd || slowing)) return 'Brake'
    if(p.speed>target+1.55) {
      this.cueEnd=this.time+.2
      return 'Brake'
    }
    if(p.draft>.24) return 'Slipstream'
    return ''
  }

  step(dt,input={}) {
    if(this.done || !Number.isFinite(dt) || dt<=0) return
    if(dt>1/60+.000001) {
      const steps=Math.ceil(dt*60)
      for(let i=0;i<steps && !this.done;i++) this.step(dt/steps,input)
      return
    }
    this.time+=dt
    this.contact=max(0,this.contact-dt*4)
    const cars=this.cars
    for(const c of cars) if(!c.finished) this.traffic(c,dt)
    for(const c of cars) {
      if(!c.finished) this.integrate(c,dt,input)
      else {
        // Keep finishers moving clear of the line while the field comes in.
        c.speed += (29-c.speed)*dt*.6
        c.s += c.speed*dt
        c.offset *= (1-dt)
        c.yaw=0
        c.braking=false
      }
    }
    for(let i=0;i<cars.length;i++)
      for(let j=i+1;j<cars.length;j++) this.collide(cars[i],cars[j])
    for(const c of cars){
      updateTransmission(c)
      if(!c.finished)this.updateClock(c,dt)
    }
    this.order.sort((a,b)=>a.finished===b.finished
      ? a.finished ? a.finishTime-b.finishTime : b.s-a.s
      : a.finished ? -1 : 1)
    this.order.forEach((c,i)=>c.rank=i+1)
    this.done=this.player.finished
    this.advice=this.coach()
  }
}
