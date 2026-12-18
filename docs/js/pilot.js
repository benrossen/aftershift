import {driverProfile,outfits,patterns,visors} from './profile.js'
import {current} from './league.js'
import {paint,paints} from './catalog.js'
import {btn,primary,icon,safe} from './ui.js'

const $=q=>document.querySelector(q)
const labels={helmet:'Shell',suit:'Race suit',accent:'Accent',gloves:'Gloves'}
const visColors={gold:'#e5ad39',ice:'#40c7ff',ruby:'#fa2848',smoke:'#434c5c',silver:'#cfdded'}
const colors=[...paint,'#fefefe'],colorNames=[...paints,'White']
const tabs={profile:'Profile',helmet:'Helmet',suit:'Suit'}
const cameras={face:'Portrait',body:'Full suit',seated:'In car'}
const pressed=on=>'aria-pressed="'+on+'"'
const fmt=n=>String(n).padStart(2,'0')
const valid=n=>Number.isInteger(n)&&n>0&&n<=99

export function badge(o,i){
 const {helmet,suit,accent,visor,pattern}=o
 const trim=pattern==='solid'?'':pattern==='bolt'?'<path d="M8 26 27 15l-6 8L36 20 16 34l7-9Z"/>':pattern==='check'?'<path d="M9 23h6v6H9zm6-6h6v6h-6zm6 6h6v6h-6zm-6 6h6v6h-6z"/>':'<path d="M6 22 33 9 14 27 33 15l-9 13-16 3Z"/>'
 return `<svg viewBox="0 0 60 48" aria-hidden="true">
 <defs><linearGradient id="v${i}" x1="0" y1="0" x2="0.4" y2="1"><stop stop-color="#f8ffff"/><stop offset=".32" stop-color="${visColors[visor]}"/><stop offset="1" stop-color="#141921"/></linearGradient></defs>
 <path d="M4 47 7 38l13-5 20 1 12 6 4 7" fill="${suit}"/>
 <path d="m11 42 7-4 6 9h-5zm39 0-6-3-6 8h5z" fill="${accent}"/>
 <path d="M9 31C4 9 20 2 32 4q17 2 18 20l3 11-15 5-19-2Z" fill="${helmet}" stroke="#ffffff59" stroke-width="1"/>
 <g fill="${accent}">${trim}</g>
 <path d="m26 19 24-2 1 10-17 1Z" stroke="#06090f" stroke-width="2" fill="url(#v${i})"/>
 <circle cx="26" cy="21" r="2.6" fill="#172332" stroke="#869299"/>
 <path d="m40 33 8-1m-8 4 8-1M13 16q6-11 20-9" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.7"/></svg>`
}

export function pilotEditor({p,main,goPage,save,toast,signal,canRename}){
 let draft,tab='profile',camera='face',view,token=0,drawId=0,active=false
 const profile=()=>driverProfile(draft)
 const car=()=>current(p)
 function stop(){
  active=false;token++;cancelAnimationFrame(drawId);view?.stop();view=null
 }
 function paintGroup(k){
  const color=draft[k]
  return `<section class="racerColors" data-paints="${k}"><div><strong>${labels[k]}</strong>
   <label>Custom<input type="color" value="${color}" aria-label="Custom ${labels[k]}" data-pilot-color="${k}"></label></div>
   <div class="colorGrid">${colors.map((c,i)=>btn('pilot:paint:'+k+':'+i,c===color?icon('check'):'','',`style="--sw:${c}" aria-label="${labels[k]} ${colorNames[i]}" ${pressed(c===color)}`)).join('')}</div></section>`
 }
 function redraw(){
  if(!active)return
  const o=profile()
  $('#raceName').textContent=o.name
  $('#raceBadge').textContent=fmt(o.number)
  $('#suitNo').textContent='#'+fmt(o.number)
  const page=$('.pilotStudio')
  page.style.setProperty('--suit-ink',o.accent)
  page.dataset.view=camera
  $('#sittingIn').textContent=camera==='seated'?car()?.name||'':p.team?.name||'Independent'
  for(const el of main.querySelectorAll('.driverViews button'))el.setAttribute('aria-pressed',String(el.dataset.act==='pilot:camera:'+camera))
  cancelAnimationFrame(drawId)
  drawId=requestAnimationFrame(()=>{if(active)view?.change(o,camera)})
 }
 function fields(){
  $('.profileTabs').innerHTML=Object.entries(tabs).map(([k,l])=>btn('pilot:tab:'+k,l,tab===k?'on':'',pressed(tab===k))).join('')
  const panel=$('.driverFields')
  const opts=(k,title,data)=>`<label class="kit">${title}<select data-profile="${k}">${Object.entries(data).map(([v,label])=>`<option value="${v}" ${v===draft[k]?'selected':''}>${label}</option>`).join('')}</select></label>`
  if(tab==='profile'){
   panel.innerHTML=`<div class="nameRow"><label>Driver name<input id="pilotName" type="text" maxlength="20" value="${safe(draft.name)}" autocomplete="off" placeholder="Your name"></label><label>Number<input type="number" id="pilotNumber" min="1" max="99" inputmode="numeric" value="${valid(draft.number)?draft.number:''}"></label></div>
   <div class="outfitLabel">Race outfits</div>
   <div class="outfits">${outfits.map(({title,kit},i)=>btn('pilot:kit:'+i,badge(kit,i)+`<span>${title}</span>`,'outfit',pressed(Object.keys(kit).every(k=>draft[k]===kit[k])))).join('')}</div>
   <small class="explain">Your driver races every car. Change the number on the doors separately in Factory.</small>`
  }else if(tab==='helmet'){
   panel.innerHTML=opts('pattern','Design',patterns)+`<div class="visorChoices"><strong>Visor</strong><div>${Object.entries(visors).map(([v,label])=>btn('pilot:visor:'+v,label,'visorColor',`style="--tone:${visColors[v]}" ${pressed(v===draft.visor)}`)).join('')}</div></div>`+paintGroup('helmet')+paintGroup('accent')
  }else panel.innerHTML=paintGroup('suit')+paintGroup('accent')+paintGroup('gloves')
  panel.scrollTop=0
 }
 async function open(){
  active=true
  if(!draft)draft=driverProfile(p.driver)
  main.innerHTML=`<div class="workshop driverShop"><section class="bench">
   <div class="benchHead"><h1><i class="slashes"></i>Driver</h1>${btn('pilot:undo','Reset','reset')}</div>
   <div class="workTabs profileTabs"></div><div class="buildFields driverFields"></div>
   <div id="shopActions">${btn('pilot:discard','Cancel','secondary')}${primary('pilot:save','Save driver','check')}</div>
   </section>
   <section class="pilotStudio"><span id="raceBadge" aria-hidden="true"></span>
    <div class="portraitPane" aria-label="Drag to rotate your driver"></div>
    <div class="tagline"><b id="suitNo"></b><h2 id="raceName"></h2><span id="sittingIn"></span></div>
    <div class="driverViews">${Object.entries(cameras).map(([k,t])=>btn('pilot:camera:'+k,t)).join('')}</div>
   </section></div>`
  fields();redraw()
  const stamp=++token
  try{
   const {driverStudio}=await import('./render.js')
   if(stamp!==token||!active)return
   view=driverStudio($('.portraitPane'),car(),profile(),camera)
  }catch(e){
   console.error(e)
   if(active)$('.portraitPane').textContent='Enable WebGL 2 to view your driver.'
  }
 }
 function action(a,b,c){
  if(!active)return
  if(a==='camera'){camera=b}
  if(a==='tab'){tab=b;camera=b==='suit'?'body':'face';fields()}
  if(a==='visor'){
   draft.visor=b
   for(const el of main.querySelectorAll('.visorColor'))el.setAttribute('aria-pressed',String(el.dataset.act==='pilot:visor:'+b))
  }
  if(a==='kit'){Object.assign(draft,outfits[+b].kit);fields()}
  if(a==='paint'){draft[b]=colors[+c];main.querySelector('[data-paints="'+b+'"]').outerHTML=paintGroup(b)}
  if(a==='undo'){draft=driverProfile(p.driver);fields()}
  if(a==='discard'){draft=null;tab='profile';camera='face';goPage('race');return}
  if(a==='save'){
    if(!draft.name.trim()||!valid(draft.number)){
      tab='profile';fields();toast('Enter a name and a driver number from 1 to 99.');return
    }
    if(!canRename(draft.name)){
      tab='profile';fields();$('#pilotName').focus();toast('That player name is taken. Choose another.');return
    }
    p.driver=profile()
    save()
    draft=null;tab='profile';camera='face'
    goPage('race');toast('Driver saved · '+p.driver.name);return
  }
  redraw()
 }
 main.addEventListener('input',e=>{
   if(!active)return
   const el=e.target,field=el.dataset.pilotColor
   if(el.id==='pilotName'){draft.name=el.value;$('#raceName').textContent=profile().name;return}
   if(el.id==='pilotNumber')draft.number=el.valueAsNumber
   else if(field){
    draft[field]=el.value
    for(const b of el.closest('.racerColors').querySelectorAll('button')){
     const on=b.style.getPropertyValue('--sw')===el.value
     b.setAttribute('aria-pressed',String(on));b.innerHTML=on?icon('check'):''
    }
   }else return
   redraw()
 },{signal})
 main.addEventListener('change',e=>{
  if(!active||!e.target.dataset.profile)return
  draft[e.target.dataset.profile]=e.target.value;redraw()
 },{signal})
 return {open,stop,action}
}
