import {Race} from './physics.js'
import {circuit} from './render.js'
import {icon,timer,short,mapData,safe} from './ui.js'
const heldKeys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',Space:'brake'}
const tick=1/60
// The 232-degree scale follows each car's limiter, including swaps.
// Minor divisions mark 200 rpm. The sweep is driven by the gearbox itself.
function tachometer(limit,units){
 const max=Math.ceil(limit/1000)*1000
 const pos=(a,r)=>{
  const t=a*Math.PI/180
  return [(110+r*Math.sin(t)).toFixed(2),(110-r*Math.cos(t)).toFixed(2)]
 }
 const angle=n=>-116+232*n/max
 const arc=(a,b,r)=>`M${pos(a,r)} A${r} ${r} 0 ${+(b-a>180)} 1 ${pos(b,r)}`
 let scale=''
 for(let n=0;n<=max;n+=200){
  const major=n%1000===0,a=angle(n)
  const [x,y]=pos(a,75)
  scale+=`<path d="M${pos(a,major?84:90)}L${pos(a,95)}" stroke="${n>=limit?'#ff633f':'currentColor'}" stroke-width="${major?2.4:1.1}" opacity="${major?1:.67}"/>`
  if(major)scale+=`<text x="${x}" y="${+y+4.6}" fill="${n>=limit?'#ff876e':'currentColor'}">${n/1000}</text>`
 }
 const track=arc(-116,116,100)
 const hot=arc(angle(limit*.935),116,100)
 return `<div class="tach" role="group" aria-label="Instruments">
   <svg viewBox="0 0 220 173" aria-hidden="true">
    <defs><radialGradient id="dialFace"><stop stop-color="#111211" stop-opacity=".89"/><stop offset=".68" stop-color="#131411" stop-opacity=".79"/><stop offset=".96" stop-color="#10100f" stop-opacity=".56"/><stop offset="1" stop-opacity="0"/></radialGradient></defs>
    <circle cx="110" cy="109" r="110" fill="url(#dialFace)"/>
    <g fill="none">
     <path d="${track}" stroke="#121314" stroke-width="7"/>
     <path d="${track}" stroke="#f4efdb" stroke-opacity=".34" stroke-width="5"/>
     <path class="sweep" d="${track}" stroke="currentColor" stroke-width="5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
     <path d="${hot}" stroke="var(--fire)" stroke-width="5.5"/>
    </g>
    ${scale}
    <g class="needle" transform="rotate(-116 110 110)">
     <path d="M110 2 114 42 106 42Z" fill="#61190c" stroke="#350c05" stroke-width="2"/>
     <path d="M110 1 113 41 107 41Z" fill="#ff582f"/>
     <path d="M110 1 110.9 41 109.1 41Z" fill="#ffe3aa"/>
    </g>
   </svg>
   <div class="tachCore">
    <b id="mph">0</b><span>${units}</span>
    <strong id="gear" aria-label="Gear">1</strong>
   </div>
   <div class="tachoCaption"><span id="engineRpm">0</span> rpm</div>
  </div>`
}

function raceMap(track,entries){
 const {view,points}=mapData(track)
 const big=Math.max(view[2],view[3])
 const start=track.sample(0)
 const cars=entries.map((e,i)=>{
   const teammate=e.team&&e.team===entries[0].team
   return i?`<circle data-car="${i}" r="${big*.022}" fill="${teammate?'#73ffde':'#faf6ed'}" stroke="#151614" stroke-width="${big*.008}"/>`:
   `<g data-car="0"><circle r="${big*.05}" fill="#ff4825" stroke="#151614" stroke-width="${big*.01}"/>
   <path d="M0 -35 25 21 0 11 -25 21Z" transform="scale(${big/1000})" fill="#fff"/></g>`
 }).reverse().join('')
 return `<svg class="mini" viewBox="${view.join(' ')}" role="img" aria-label="Live positions at ${short(track)}">
   <g fill="none" stroke-linejoin="round">
    <polygon points="${points}" stroke="#131310" stroke-width="${big*.046}"/>
    <polygon points="${points}" stroke="#f6f3e6" stroke-width="${big*.022}"/>
    <polygon class="lapTrace" points="${points}" stroke="#ff512c" stroke-width="${big*.022}" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
   </g>
   <path d="M${-big*.035} 0H${big*.035}" stroke="#f9f6ee" stroke-width="${big*.016}" transform="translate(${start.x} ${start.z}) rotate(${start.heading*180/Math.PI})"/>
   ${cars}
  </svg>`
}

export async function launch({drive,track,trial=false,entries,laps,difficulty,options,sound,save,onFinish,onExit,onRestart}){
 const race=new Race({track,entries,laps,difficulty,assist:options.assist})
 const controller=new AbortController()
 const listen=(o,k,fn)=>o.addEventListener(k,fn,{signal:controller.signal})
 const $=q=>drive.querySelector(q)
 let canvas=document.createElement('div');canvas.className='roadview';drive.prepend(canvas)
 const world=await circuit(canvas,race,options)
 world.frame(0,options.hood,0)
 const hud=document.createElement('div')
 const player=race.player
 const pad=(a,txt)=>`<button class="pedal ${a}" data-pad="${a}" aria-label="${a}">${txt}</button>`
 const control=(a,txt,sym)=>`<button class="toolSwitch" data-control="${a}" aria-label="${txt}">${icon(sym)}</button>`
 hud.className='hud'
 hud.innerHTML=`<div class="trackInfo">
   <div class="raceRank"><span>Pos</span><b id="rank">${player.rank}</b><span>/ ${entries.length}</span></div>
   <div class="raceLap"><span>${trial?'Test lap':'Lap'}</span><b id="lap">1</b><span>/ ${laps}</span></div>
   <div class="chronograph"><span>${short(track)}</span><b id="time">0:00.00</b></div>
  </div>
  <div class="raceTools">${control('camera','Change camera','camera')}${control('pause','Pause','pause')}</div>
  ${raceMap(track,entries)}
  ${tachometer(player.rpmMax,options.units)}
  <div class="proximity"><i hidden></i><i hidden></i></div>
  <div class="startFrame">
   <b class="startCount" role="status"></b>
  </div>
  <div class="startTips"></div>
  <div class="coach" role="status"></div>
  <div class="pads steering">${pad('left',icon('left'))}${pad('right',icon('right'))}</div>
  <div class="pads pedals">${pad('brake','Brake')}${pad('gas','Gas')}</div>`
 drive.append(hud)
 const pausePanel=document.createElement('div')
 pausePanel.className='paused'
 pausePanel.setAttribute('role','dialog')
 pausePanel.setAttribute('aria-labelledby','pauseTitle')
 pausePanel.hidden=true
 drive.append(pausePanel)
 const ui={speed:$('#mph'),rank:$('#rank'),lap:$('#lap'),time:$('#time'),advice:$('.coach'),
   count:$('.startCount'),start:$('.startFrame'),gear:$('#gear'),needle:$('.needle'),rpm:$('#engineRpm'),
   tips:$('.startTips'),gas:$('.gas'),sweep:$('.sweep'),tach:$('.tach'),trace:$('.lapTrace')}
 const max=Math.ceil(player.rpmMax/1000)*1000
 const dots=Array.from(hud.querySelectorAll('[data-car]')).reverse()
 const proximity=hud.querySelectorAll('.proximity i')
 const pads=Array.from(hud.querySelectorAll('[data-pad]'))
 const held=new Map()
 const pressed=k=>{for(const b of held.values())if(b===k)return true;return false}
 const sync=()=>{for(const b of pads)b.classList.toggle('down',pressed(b.dataset.pad))}
 const release=k=>{held.delete(k);sync()}
 let paused=false,finished=false,stopped=false,raf=0,last=0,acc=0,countdown=3,lastCue=4,lastHud=-1
 function tips(){
  ui.gas.hidden=options.auto
  ui.tips.innerHTML=`<span class="keys">A / D steer · S brake${options.auto?'':' · W gas'} · C camera</span><span class="touch">${options.auto?'Auto throttle':'Hold gas to accelerate'} · ${options.assist?'Steering assist':'Manual steering'}</span>`
 }
 tips()
 function toggleCamera(){options.hood=!options.hood;save();world.frame(0,options.hood,0)}
 function pauseMenu(keepFocus='resume'){
  const option=(key,title,value)=>`<button data-control="${key}"><span>${title}</span><strong>${value}</strong></button>`
  pausePanel.innerHTML=`<div class="pitStop">
   <div class="pauseTitle"><h1 id="pauseTitle">Paused</h1>
    <div class="sessionInfo">${short(track)} · ${trial?'Test lap':'Lap '+player.lap+' / '+laps}<br>${timer(race.time||.001)} · P${player.rank}</div>
   </div>
   <p class="nameplate">${icon('pilot')}${safe(player.entry.name)}<span>${safe(player.entry.car.name)}</span></p>
   <div class="switchBank">
    ${option('assist','Assist',options.assist?'On':'Off')}${option('auto','Auto gas',options.auto?'On':'Off')}
    ${option('audio','Sound',options.audio?'On':'Off')}${option('camera','View',options.hood?'Hood':'Chase')}
   </div>
   <p class="controlsGuide"><span class="touch">Steer with your left thumb. ${options.auto?'Tap or hold the brake on the right.':'Use your right thumb to brake or accelerate.'}</span>
    <span class="keys">Steer with A and D. Use S to brake${options.auto?'':', W for gas'}, C for camera and Esc to pause.</span></p>
   <div class="pitActions">
    <button data-control="resume">Resume</button>
    <button data-control="restart">Restart</button>
    <button data-control="quit">${trial?'End test':'Exit race'}</button>
   </div>
  </div>`
  pausePanel.querySelector('[data-control="'+keepFocus+'"]').focus({preventScroll:true})
 }
 function pause(){
  if(paused||finished||stopped)return
  paused=true;cancelAnimationFrame(raf);sound.stop();held.clear();sync()
  hud.inert=true;pausePanel.hidden=false;pauseMenu()
 }
 function resume(){
  if(!paused||stopped||finished)return
  paused=false;hud.inert=false;pausePanel.hidden=true;sound.unlock();last=0;acc=0;raf=requestAnimationFrame(loop)
 }
 function stop(){
  stopped=true;cancelAnimationFrame(raf);controller.abort();held.clear();sound.stop();world.stop();drive.replaceChildren()
 }
 listen(drive,'contextmenu',e=>e.preventDefault())
 listen(drive,'click',e=>{
  if(stopped||finished)return
  const a=e.target.closest('[data-control]')?.dataset.control
  if(!a)return
  if(a==='pause')pause()
  if(a==='resume')resume()
  if(a==='camera'){toggleCamera();if(paused)pauseMenu(a)}
  if(a==='quit')onExit()
  if(a==='restart')onRestart()
  if(['assist','auto','audio'].includes(a)){
   options[a]=!options[a]
   race.assist=options.assist;tips();sound.enabled=options.audio
   if(options.audio)sound.unlock()
   save();pauseMenu(a)
  }
 })
 for(const btn of pads){
   listen(btn,'pointerdown',e=>{
    if(paused||finished)return
    e.preventDefault();btn.setPointerCapture(e.pointerId);held.set(e.pointerId,btn.dataset.pad);sync()
   })
   listen(btn,'pointermove',e=>{
    if(!held.has(e.pointerId))return
    const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pad]')
    if(over&&over.parentNode===btn.parentNode){held.set(e.pointerId,over.dataset.pad);sync()}
   })
   for(const event of ['pointerup','lostpointercapture','pointercancel'])listen(btn,event,e=>release(e.pointerId))
 }
 listen(window,'keydown',e=>{
  if(finished||e.metaKey||e.altKey||e.ctrlKey)return
  if(!paused&&heldKeys[e.code]){e.preventDefault();held.set(e.code,heldKeys[e.code]);sync()}
  if(e.repeat)return
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();paused?resume():pause()}
  if(e.code==='KeyC'&&!paused)toggleCamera()
 })
 listen(window,'keyup',e=>release(e.code))
 listen(document,'visibilitychange',()=>{if(document.hidden)pause()})
 listen(window,'blur',pause)
 listen(window,'resize',()=>{if(paused)world.frame(0,options.hood,0)})
 function update(dt){
  const {speed,top,gear,rpm,rpmMax}=player
  let near=0
  for(let i=1;i<race.cars.length;i++)near=Math.max(near,1-Math.abs(race.cars[i].s-player.s)/18)
  if(countdown<=0)sound.drive({...player.entry.car,gas:Number(options.auto||pressed('gas')),speed,top,gear,rpm,steer:player.steer,braking:player.braking,offtrack:player.offtrack,contact:race.contact,near},dt)
  if(race.time-lastHud<.041&&!race.done)return
  lastHud=race.time
  const currentSpeed=String(Math.round(speed*(options.units==='mph'?2.236936:3.6)))
  if(ui.speed.textContent!==currentSpeed)ui.speed.textContent=currentSpeed
  if(+ui.gear.textContent!==gear)ui.gear.textContent=gear
  const fraction=Math.min(1,rpm/max)
  ui.needle.setAttribute('transform','rotate('+(-116+232*fraction).toFixed(2)+' 110 110)')
  ui.sweep.setAttribute('stroke-dashoffset',(100*(1-fraction)).toFixed(2))
  ui.tach.classList.toggle('redline',rpm>=rpmMax*.935)
  const rev=Math.round(rpm/10)*10
  if(+ui.rpm.textContent!==rev)ui.rpm.textContent=rev
  const distance=player.s-track.length*(player.lap-1)
  ui.trace.setAttribute('stroke-dashoffset',(100*(1-Math.max(0,distance/track.length))).toFixed(2))
  ui.time.textContent=timer(player.lapTime||.001)
  if(+ui.rank.textContent!==player.rank)ui.rank.textContent=player.rank
  if(+ui.lap.textContent!==player.lap)ui.lap.textContent=player.lap
  if(ui.advice.textContent!==race.advice){
    ui.advice.textContent=race.advice
    ui.advice.classList.toggle('urgent',race.advice==='Brake')
    ui.advice.classList.toggle('edge',player.offtrack)
  }
  let left=false,right=false
  race.cars.forEach((c,i)=>{
    if(i&&Math.abs(c.s-player.s)<4.7&&Math.abs(c.offset-player.offset)<4.6){
     if(c.offset<player.offset)left=true
     else right=true
    }
    const a=track.sample(c.s,c.offset)
    if(i){
      dots[i].setAttribute('cx',a.x);dots[i].setAttribute('cy',a.z)
    }else dots[i].setAttribute('transform','translate('+a.x+' '+a.z+') rotate('+a.heading*180/Math.PI+')')
  })
  proximity[0].hidden=!left;proximity[1].hidden=!right
 }
 function loop(now){
  if(stopped||paused||finished)return
  const elapsed=last?(now-last)*.001:0
  const dt=Math.min(.125,elapsed)
  last=now
  if(countdown>-.8){
   countdown-=dt
   const cue=Math.max(0,Math.ceil(countdown))
   if(cue!==lastCue){lastCue=cue;ui.start.dataset.cue=cue;ui.count.textContent=cue||'Go';sound.count(cue===0)}
   if(countdown>0)ui.count.style.setProperty('--cue',(100*(1-countdown/3)).toFixed(2)+'%')
   if(countdown<=-.8)ui.start.hidden=true
   ui.tips.hidden=countdown<=0
  }
  if(countdown<=0){
   acc+=dt
   const input={steer:Number(pressed('right'))-Number(pressed('left')),brake:Number(pressed('brake')),gas:Number(options.auto||pressed('gas'))}
   while(acc>=tick&&!race.done){race.step(tick,input);acc-=tick}
  }
  update(dt)
  world.frame(dt,options.hood,elapsed)
  if(race.done){finished=true;sound.stop();hud.hidden=true;onFinish(race,track);return}
  raf=requestAnimationFrame(loop)
 }
 $('.loading').remove()
 raf=requestAnimationFrame(loop)
 if(document.hidden)pause()
 return {stop,get finished(){return finished}}
}
