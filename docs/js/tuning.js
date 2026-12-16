import {choices,fields,baseCar,rpmLimit,engineCurve} from './catalog.js'
import {icon,btn} from './ui.js'
const $=s=>document.querySelector(s)
const ink={stock:'#f5f4e7',warm:'#ffb65c',ice:'#58b6ff',aqua:'#17f5dc',purple:'#9955ff',pink:'#ff3c94',yellow:'#ffe819',red:'#ff2123',smoke:'#864353',cherry:'#fa1746',amber:'#ff7a17',lime:'#affc19',white:'#ffffff'}
const exhaustText={
 stock:'Original muffler and tailpipes.',
 touring:'A softer, quieter exhaust for a smooth low note.',
 sport:'A stronger midrange growl with a sharper edge under load.',
 race:'A louder, more open exhaust with a raspy high end.',
 titanium:'Lightweight tips, a bright metallic note and a crisp top end.'
}
const inductionText={
 stock:'The engine’s original induction system.',
 turbo:'A single turbo builds boost as revs rise. Expect a stronger pull at high rpm.',
 twin:'Two turbos build boost more quickly, with a strong midrange.',
 super:'The supercharger delivers power right off the line and a rising whine.'
}
function lampOptions(k,d){
 const items=choices[k],v=d[k]
 return `<section class="lampPicker"><div><b>${fields[k]}</b><span>${items.find(a=>a[0]===v)[1]}</span></div><div class="lampSwatches" style="--count:${items.length}">${items.map(([key,n])=>btn('shop:lamp:'+k+':'+key,key==='off'?icon('close'):icon('check'),'lampOption',`aria-label="${fields[k]} ${n}" title="${n}" aria-pressed="${key===v}" style="--ink:${ink[key]||'#394552'}"`)).join('')}</div></section>`
}
export function lightPanel(d,dim){
 return `<div class="lightMode"><b>Preview</b><div>${['Bright','Dim'].map((s,i)=>btn('shop:illum:'+i,s,'',`aria-pressed="${!!i===dim}"`)).join('')}</div></div>
 ${lampOptions('headlights',d)}
 <div class="beamOptions">${choices.beams.map(([k,label])=>btn('shop:lamp:beams:'+k,label,'',`aria-pressed="${d.beams===k}" ${d.headlights==='off'?'disabled':''}`)).join('')}</div>
 ${lampOptions('tails',d)}${lampOptions('glow',d)}
 <small class="explain">Brake lights turn red under braking. The preview lighting only changes the garage.</small>`
}
export function tuningPanel(tab,d,select,level){
 const pedal=`<div class="throttle"><label for="throttle">Rev preview</label><input id="throttle" type="range" min="20" max="100" step="5" value="${level}"><output for="throttle">${level}%</output></div>`
 return tab==='power'?
   ['engine','boost'].map(select).join('')+'<small class="explain" id="inductionTip">'+inductionText[d.boost]+'</small>'+
   ['tune','intake','cams','redline','gearing','weight'].map(select).join('')+pedal+
   '<small class="explain">Race cams shift power toward high rpm. Short gears favor acceleration, long gears favor top speed.</small>'
   :select('exhaust')+'<small class="explain" id="pipeTip">'+exhaustText[d.exhaust]+'</small>'+select('tone')+select('overrun')+pedal+
   '<small class="explain">Overrun controls the pops you hear when you lift off the gas or shift up.</small>'
}
const format=n=>Math.round(n).toLocaleString('en-US')
function graph(car,base){
 const max=Math.max(rpmLimit(car),rpmLimit(base)),hp=Math.max(car.hp,base.hp)
 const path=o=>Array.from({length:81},(_,i)=>{
   const rpm=rpmLimit(o)*i/80
   return (i?'L':'M')+(500*rpm/max).toFixed(2)+' '+(123-engineCurve(o,rpm)*116/hp).toFixed(2)
 }).join(' ')
 return `<div class="curveHeader"><b>Power · hp</b><span>Stock ${base.hp}</span><strong>Build ${car.hp}</strong></div>
 <div class="readCurve">
 <svg viewBox="0 0 500 125" preserveAspectRatio="none" role="img" aria-label="Engine power by rpm. Stock ${base.hp} horsepower, build ${car.hp} horsepower.">
 <defs><linearGradient id="underCurve" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff572b" stop-opacity=".22"/><stop offset="1" stop-color="#ff7044" stop-opacity="0"/></linearGradient></defs>
 <path d="${path(car)}V125H0Z" fill="url(#underCurve)"/>
 <path d="${path(base)}" stroke="#6c6159" stroke-width="2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke" fill="none"/>
 <path d="${path(car)}" stroke="#c53612" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/>
 </svg><div class="cursor" hidden></div>
 </div><div class="curveTicks">${[0,.25,.5,.75,1].map((x,i)=>'<span>'+format(x*max)+(i===4?' rpm':'')+'</span>').join('')}</div>`
}
export function makeTuner(sound,toast){
 let car,tab,chart=true,level=85,dim=true,raf,playing
 const isEngine=()=>tab==='power'||tab==='exhaust'
 function stop(){
  cancelAnimationFrame(raf)
  if(playing)sound.stopPreview()
  playing=null
  if(!$('#tuneBar'))return
  $('#revReadout').hidden=true
  $('.platform').classList.remove('revving')
  for(const el of document.querySelectorAll('.revButton'))el.setAttribute('aria-pressed','false')
  if($('.cursor'))$('.cursor').hidden=true
 }
 function stage(){
  const active=isEngine(),power=active&&chart
  $('.platform').classList.toggle('powered',active)
  $('.platform').classList.toggle('showDyno',power)
  $('#tuneBar').hidden=!active
  if(!active)return
  $('#tuneBar').innerHTML=btn('shop:rev:build',icon('rev')+'Rev build','revButton','aria-pressed="false"')+
   btn('shop:rev:stock','Rev stock','revButton','aria-pressed="false"')+
   btn('shop:dyno',icon(power?'garage':'dyno')+(power?'Car':'Dyno'),'switchDyno')
  $('#dyno').innerHTML=power?graph(car,baseCar(car.model)):''
  $('#facts').innerHTML=`<b>${car.hp} hp</b><span>${car.motor}</span><span>${format(rpmLimit(car))} rpm</span>`
  if($('#inductionTip'))$('#inductionTip').textContent=inductionText[car.boost]
  if($('#pipeTip'))$('#pipeTip').textContent=exhaustText[car.exhaust]
 }
 function update(nextTab,nextCar,view){
  stop()
  if(tab!==nextTab)chart=nextTab==='power'
  tab=nextTab;car=nextCar
  const low=tab==='lights'&&dim
  $('.platform').classList.toggle('dim',low)
  view?.lighting(low,tab==='lights'||tab==='exhaust')
  stage()
 }
 function rev(which){
  const repeat=playing===which
  stop()
  if(repeat)return
  if(!sound.enabled){toast('Tap the speaker above to turn on sound.');return}
  const stock=baseCar(car.model),test=which==='stock'?stock:car
  if(!sound.preview(test,level/100)){toast('Audio preview unavailable on this browser.');return}
  playing=which
  $('[data-act="shop:rev:'+which+'"]').setAttribute('aria-pressed','true')
  $('.platform').classList.add('revving')
  const output=$('#revReadout'),needle=$('.cursor')
  output.hidden=false
  function tick(){
   if(!sound.previewing||!output.isConnected){stop();return}
   const rpm=sound.previewRPM||0
   output.textContent=(which==='stock'?'Stock':'Build')+' · '+format(rpm)+' rpm'
   output.style.setProperty('--rev',Math.round(rpm/rpmLimit(test)*100)+'%')
   if(needle){needle.hidden=false;needle.style.left=100*rpm/Math.max(rpmLimit(stock),rpmLimit(car))+'%'}
   raf=requestAnimationFrame(tick)
  }
  tick()
 }
 function setLevel(el){stop();level=+el.value;el.nextElementSibling.textContent=level+'%'}
 function toggle(){stop();chart=!chart;stage()}
 return {stop,update,rev,setLevel,toggle,get level(){return level},get dim(){return dim},set dim(v){dim=v}}
}
