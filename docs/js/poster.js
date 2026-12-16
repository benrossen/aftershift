import {safe,nation,mapData,btn,icon,timer} from './ui.js'
import {baseCar} from './catalog.js'

const venues={
 oval:['Daytona','Florida','daytona'],
 daytona:['Daytona','Florida','daytona'],
 silverstone:['Silverstone','England','silverstone'],
 brands:['Brands Hatch','England','brands'],
 suzuka:['Suzuka','Japan','suzuka']
}
const down='<svg viewBox="0 0 16 10" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" class="notch"><path d="M2 2l6 6 6-6"/></svg>'
const marker='<i class="checks" aria-hidden="true"></i>'
export const distance=(t,units)=>units==='mph'?(t.length/1609.344).toFixed(2)+' mi':(t.length/1000).toFixed(2)+' km'

export function panorama(t){
 return 'assets/'+venues[t.id][2]+'.webp'
}

function trace(t){
 const {view,points}=mapData(t),b=Math.max(view[2],view[3])
 const [x,y]=t.map[0]
 return `<svg viewBox="${view.join(' ')}" fill="none" aria-hidden="true" class="trace">
 <polygon points="${points}" stroke="currentColor" stroke-width="${b*.028}" stroke-linejoin="round"/>
 <circle cx="${x}" cy="${y}" r="${b*.046}" fill="var(--flare)" stroke="#191413" stroke-width="${b*.012}"/>
 </svg>`
}
export function trackList(tracks,units,index,best){
 return '<div class="routeList">'+tracks.map((t,i)=>btn('track:'+i,`<img alt="" src="${panorama(t)}">${trace(t)}
 <span><b>${venues[t.id][0]}</b><small>${t.layout} · ${distance(t,units)} · ${t.turns} turns</small></span>${best[t.id]?'<time>'+timer(best[t.id])+'</time>':''}${i===index?icon('check'):''}`,'routePick',`aria-pressed="${index===i}"`)).join('')+'</div>'
}
export function poster({t,car,units,fixed,mode,labels,laps,level,text,record}){
 const [name,location,scene]=venues[t.id]
 const action=fixed?'page:cup':'courses'
 const stock=baseCar(car.model)
 const brand=stock?stock.make+' &nbsp;/&nbsp; '+stock.year:'Aftershift'
 const model=car.name===stock?.name?stock.variant:car.name
 const kicker=`${nation(t)} ${location} <i></i> ${t.layout} ${down}`
 const rotate=dir=>fixed?'':btn('rotate:'+dir,icon(dir),'turn '+dir,`aria-label="${dir==='left'?'Previous':'Next'} circuit"`)
 const raceOption=(evt,value,title)=>btn(fixed?'page:cup':evt,`${value} ${fixed?'':down}`,'rulePick',`aria-label="${fixed?'Calendar':title}, ${value}"`)
 const modeButtons=Object.entries(labels).map(([k,v])=>btn('mode:'+k,(mode===k?marker:'')+v,'discipline',`aria-pressed="${mode===k}"`)).join('')
 const launch=btn('go',text+'<i class="startPattern" aria-hidden="true"></i>','fire')
 const title=`<svg class="typeplate" viewBox="0 0 1000 250" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="letterpress" x2="0" y2="1"><stop stop-color="#fffbeb"/><stop offset=".58" stop-color="#fff2d8"/><stop offset="1" stop-color="#ffe0b6" stop-opacity=".7"/></linearGradient></defs>
 <text x="500" y="222" text-anchor="middle" font-size="239" textLength="972" lengthAdjust="spacingAndGlyphs" fill="url(#letterpress)">${name.toUpperCase()}</text></svg>`
 return `<div class="fold" data-venue="${scene}" data-track="${t.id}">
 <div class="landscape" aria-hidden="true"><img alt="" src="${panorama(t)}" fetchpriority="high"></div>
 ${btn(action,'<span class="address">'+kicker+'</span>'+title,'placeName',`aria-label="${fixed?'Calendar':'Course'}, ${t.name} ${t.layout}"`)}
 ${rotate('left')}${rotate('right')}
 <div class="keyart" aria-hidden="true"></div>
 <div class="entry">
 ${btn('page:garage',`<span class="caption">${brand}</span><b>${safe(model)} ${down}</b><small>${car.hp?car.hp+' hp &nbsp; / &nbsp; '+safe(car.motor):safe(car.body)}</small>`,'selection',`aria-label="Car, ${safe(car.name)}"`)}
 ${btn(action,trace(t)+`<span class="record${record?'':' layout'}"><span class="caption">${distance(t,units)} &nbsp; / &nbsp; ${t.turns} turns</span><b>${record?timer(record):t.layout}</b><small>${record?'Best lap':fixed?'Calendar':'Choose circuit'}</small></span>`,'recordPick',`aria-label="Track details, ${t.layout}, ${distance(t,units)}, ${t.turns} turns"`)}
 </div>
 <div class="paddock">
 <section class="disciplines" aria-label="Race mode">${modeButtons}</section>
 <section class="rules" aria-label="Race options">
 ${raceOption('laps',laps+(laps===1?' lap':' laps'),'Laps')}
 ${raceOption('difficulty',level,'Difficulty')}
 </section>${launch}
 </div></div>`
}

// Keep a single full-resolution hero for the selected build. WebGL runs only
// when equipment changes. Switching circuit or race mode reuses the canvas.
let memo
export function mountCar(parent,car,driver){
 const img=document.createElement('img')
 img.alt=''
 img.draggable=false
 if(car.model==='c8'&&!car.custom){
  img.src='assets/z51.webp'
  parent.append(img)
  return
 }
 const spec={...car,driver}
 const key=JSON.stringify(spec)
 parent.classList.add('rendered')
 if(key===memo?.key){parent.append(memo.canvas);return}
 import('./render.js').then(async ({raceway,coverArt})=>{
  const env=await raceway()
  if(!parent.isConnected||parent.closest('[hidden]'))return
  const canvas=coverArt(spec,env)
  memo={key,canvas}
  parent.append(canvas)
 }).catch(error=>{
  console.error(error)
  if(parent.isConnected)parent.textContent='Car preview unavailable. Reload to try again.'
 })
}

export function garageSpecs(c,units){
 const original=baseCar(c.model)
 if(!original)return ''
 const n=v=>v.toLocaleString('en-US')
 const speed=v=>units==='mph'?v+' mph':Math.round(v*1.609344)+' km/h'
 const rubber=([w,ratio,rim])=>w+'/'+ratio+' R'+rim
 const rpm=(v,end)=>n(v)+(end?'–'+n(end):'')+' rpm'
 const rows=items=>items.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')
 const mm=v=>n(Math.round(v*1000))+' mm'
 const s=original
 return `<div class="technical">
 <small>${s.year} &nbsp; / &nbsp; ${s.make}</small><h3>${s.variant}</h3>
 <p>${s.trim} · ${s.market} specification</p>
 ${c.custom?`<div class="fit"><b>Current build</b> ${c.hp} hp &nbsp; / &nbsp; ${speed(c.top)} &nbsp; / &nbsp; ${n(c.mass)} kg</div>`:''}
 <h4>Stock powertrain</h4>
 <dl>${rows([['Engine',s.motor],['Displacement',n(s.cc)+' cc'],['Power',s.hp+' hp @ '+rpm(s.peakRpm,s.peakEnd)],['Torque',s.torque+' lb-ft @ '+rpm(s.torqueRpm,s.torqueEnd)],['Rev limit',rpm(s.rpmMax)],['Gearbox',s.gears+'-speed '+s.transmission+' · '+s.drive],['Final drive',s.finalDrive+' : 1'],['0–60 mph',s.accel.toFixed(1)+' s'],['Top speed',speed(s.top)]])}</dl>
 <h4>Stock chassis</h4>
 <dl>${rows([['Weight',n(s.mass)+' kg'],['Wheelbase',mm(s.wheelbase)],['Length',mm(s.length)],['Width',mm(s.width)],['Height',mm(s.height)],['Front tires',rubber(s.frontTire)],['Rear tires',rubber(s.rearTire)]])}</dl>
 <p>Stock figures combine manufacturer data and road tests. Performance varies with trim and conditions. Tuning results and prices are simulated.</p></div>`
}
