import {garageSpecs} from './poster.js'
import {makeTuner,lightPanel,tuningPanel} from './tuning.js'
import {catalog,paint,paints,choices,fields,baseCar,blueprint,invoice} from './catalog.js'
import {current,owned,buildCar,buyCar} from './league.js'
import {icon,money,safe,btn,primary} from './ui.js'

const $=key=>document.querySelector(key)
const flag={miata:'jp',e30:'de',sti:'jp',mustang:'us',supra:'jp',c8:'us',gt3rs:'de',f40:'it',svj:'it'}
const cleanName=c=>c.name===baseCar(c.model)?.name?c.variant:c.name
export const dockName=c=>c.name===baseCar(c.model)?.name?({miata:'MX-5 Miata',e30:'M3 E30',sti:'WRX STI',mustang:'Mustang GT',supra:'GR Supra',c8:'Corvette C8',gt3rs:'911 GT3 RS',f40:'Ferrari F40',svj:'Aventador SVJ'})[c.model]:c.name
const tabs={style:'Style',lights:'Lights',wheels:'Wheels',power:'Engine',exhaust:'Exhaust',handling:'Setup'}
const tools={front:'Front',side:'Side',rear:'Rear',zoom:'Zoom'}
const cls=(yes)=>yes?'on':''
const shades=['stock','#f0efeb','#b5bec9','#c29b58','#824c2b','#292d38','#111316','#ec2630','#f7c631','#1f6be5']
const shadeNames=['Original','Pearl','Alloy','Gold','Bronze','Gunmetal','Black','Red','Yellow','Blue']
const styleNames={color:'Paint',accent:'Stripes',rimColor:'Wheel color',caliper:'Calipers'}
const presets={
 sprint:{tune:'sport',gearing:'short',tires:'sport',springs:'sport',brakeKit:'sport'},
 circuit:{tune:'race',tires:'race',springs:'race',brakeKit:'race',weight:'race',wing:'race'},
 speed:{tune:'boost',gearing:'long',weight:'sport',wing:'none',tires:'sport'}
}
function statBlock(car,ref,units){
 const km=units!=='mph'
 const list=[['Top speed','top',km?'km/h':'mph',km?1.609344:1,258],['0–60 mph','accel','s',1,10],['Grip','grip','',1,100],['Brakes','brakes','',1,100]]
 return list.map(([label,k,unit,f,max])=>{
  const inv=k==='accel'
  const val=n=>inv?n.toFixed(1):Math.round(n*f)
  const delta=ref?Number((val(car[k])-val(ref[k])).toFixed(1)):0
  const good=inv?delta<0:delta>0
  const width=(inv?1-car[k]/max:car[k]/max)*100
  return `<div><small>${label}</small><div class="measure"><b>${val(car[k])}</b> ${unit}${delta?`<em class="${good?'gain':'loss'}">${delta>0?'+':''}${delta}</em>`:''}</div><div class="bar" style="--n:${Math.max(4,width)}%"></div></div>`
 }).join('')
}
const carMaker=c=>c.make?`<i class="nation ${flag[c.model]}"></i>${c.make} <span>${c.year}</span>`:'Aftershift <span>Original build</span>'
const carDetails=c=>c.make?`<b>${c.hp} hp</b><span>${c.motor}</span><span>${c.drive}</span><span>${c.mass.toLocaleString('en-US')} kg</span>`:safe(c.body)
const stage=()=>`<section class="platform"><div class="plate"><div id="marque"></div><h2 id="variant"></h2><div id="facts"></div><div id="revReadout" hidden></div></div>
 <div class="turntable"><div class="disc"></div><div id="studio" aria-label="Drag to rotate the car"></div><div id="dyno"></div></div>
 <div id="tuneBar" hidden></div>
 <div class="cameraAngles">${Object.entries(tools).map(([k,l])=>btn('shop:angle:'+k,l,'angle',`aria-label="${l} view" aria-pressed="false"`)).join('')}${btn('shop:specs','Specs','dataSheet','aria-label="Stock specs"')}</div>
 <div class="meters"></div></section>`

export function workshop({p,main,modal,close,save,goPage,toast,testDrive,sound,signal}){
 const tuner=makeTuner(sound,toast)
 let selected='',fromGarage=false,restore=false,view,all=true,tab='style',source,editing,draft,active=false,run=0,queued=false,factoryMode=false
 const testButton=btn('shop:test',icon('flag')+'Test drive','testDrive')
 const getCars=()=>[...catalog.map(c=>p.edits?.[c.id]||c),...p.custom]
 const have=id=>p.garage.includes(id)||p.custom.some(o=>o.id===id)
 const viewed=()=>getCars().find(c=>c.id===selected)||current(p)
 const base=()=>baseCar(source.model)
 const original=()=>editing?source:null
 const validNumber=()=>Number.isInteger(draft.number)&&draft.number>=1&&draft.number<=99
 const bill=()=>invoice(validNumber()?draft:{...draft,number:source.number},original())
 function stop(){if(active)tuner.stop();active=false;run++;view?.stop();view=null}
 async function preview(car,ref=null,draw=true){
  $('#marque').innerHTML=carMaker(car)
  $('#variant').textContent=cleanName(car)
  $('#variant').title=car.name
  $('#facts').innerHTML=carDetails(car)
  $('.meters').innerHTML=statBlock(car,ref,p.options.units)
  const dataButton=$('.dataSheet')
  if(dataButton)dataButton.hidden=!car.model
  if(factoryMode)tuner.update(tab,car,view)
  if(!draw)return
  const spec={...car,driver:p.driver}
  if(view){view.change(spec);return}
  const token=++run
  try{
   const {showroom}=await import('./render.js')
   if(!active||token!==run||!$('#studio'))return
   view=showroom($('#studio'),spec,()=>setAngle(null))
   if(factoryMode){
    view.lighting(tab==='lights'&&tuner.dim,tab==='lights'||tab==='exhaust')
    if(tab==='exhaust')view.view('exhaust')
    if(tab==='lights')view.view('lights')
   }
   thumbnails()
  }catch(e){console.error(e);if($('#studio'))$('#studio').textContent='Enable WebGL 2 to view the 3D garage.'}
 }
 function thumbnails(){
  if(!view||factoryMode)return
  const items=getCars()
  view.thumbnails([...main.querySelectorAll('canvas[data-car]')].map(n=>[n,{...items.find(o=>o.id===n.dataset.car),driver:p.driver}]))
 }
 function vehicles(){
   const list=all?getCars():owned(p)
   if(!list.some(c=>c.id===selected))selected=p.car
   $('.carFilter').innerHTML=btn('shop:all','All cars',cls(all))+btn('shop:mine','Owned · '+owned(p).length,cls(!all))
   $('.stockroom').innerHTML=list.map(o=>btn('shop:view:'+o.id,`<span class="tileMake">${safe(o.name===baseCar(o.model)?.name?o.make:o.name)}</span><span class="tileName">${safe(o.name===baseCar(o.model)?.name?(o.model==='f40'?o.variant:dockName(o)):o.variant||o.body)}</span><canvas width="310" height="125" data-car="${o.id}" aria-hidden="true"></canvas><span class="tileCost">${o.id===p.car?'Driving':have(o.id)?'Owned':money(o.price)}</span>`,'vehicle',`aria-label="${safe(o.name)} · ${have(o.id)?'Owned':money(o.price)}" aria-pressed="${o.id===selected}"`)).join('')
   thumbnails()
   choose(selected)
   const n=$('.vehicle[aria-pressed=true]'),room=$('.stockroom')
   if(n)room.scrollTop=Math.max(0,n.offsetTop-room.clientHeight+n.offsetHeight)
 }
 function choose(id){
   selected=id
   const c=viewed(),mine=have(c.id)
   for(const n of main.querySelectorAll('.vehicle'))n.setAttribute('aria-pressed',String(n.dataset.act==='shop:view:'+id))
   $('#shopActions').innerHTML=(c.model?btn('shop:customize',icon('factory')+'Customize','secondary'):'')+(mine?primary('shop:use',c.id===p.car?'Race setup':'Drive car','flag'):primary('shop:buy',p.money>=c.price?'Buy · '+money(c.price):money(c.price-p.money)+' short','',p.money<c.price?'disabled':''))
   preview(c)
 }
 function garage(){
   active=true;factoryMode=false
   if(!restore){selected=p.car;all=true}
   restore=false
   main.innerHTML=`<div class="workshop"><section class="bench"><div class="benchHead"><h1><i class="slashes"></i>Garage</h1><div class="carFilter"></div>${testButton}</div><div class="stockroom"></div><div id="shopActions"></div></section>${stage()}</div>`
   vehicles()
 }
 function factory(){
   active=true;factoryMode=true
   const selectedCar=fromGarage?viewed():current(p)
   if(!source||(fromGarage&&source.id!==selectedCar.id)){
    source=selectedCar.model?selectedCar:catalog[0];editing=have(source.id);draft=blueprint(source);tab='style'
   }
   fromGarage=false
   main.innerHTML=`<div class="workshop"><section class="bench"><div class="benchHead"><h1><i class="slashes"></i>Factory</h1>${btn('shop:reset','Reset','reset')}${testButton}</div>
    <div class="baseRow"></div><div class="workTabs carTabs"></div><div class="buildFields"></div><div id="shopActions"></div></section>${stage()}</div>`
   sourcePicker();fieldsPanel();refresh()
 }
 function sourcePicker(){
   const items=getCars().filter(o=>o.model)
   $('.baseRow').innerHTML=`<div class="baseSelect"><span aria-hidden="true">${safe(dockName(source))}</span><select aria-label="Base car" data-base>${items.map(o=>`<option value="${o.id}" ${source.id===o.id?'selected':''}>${safe(o.name)}${have(o.id)?' · Owned':''}</option>`).join('')}</select></div>
    <select aria-label="Build type" data-job><option value="edit" ${editing?'selected':''} ${!have(source.id)?'disabled':''}>Modify</option><option value="new" ${!editing?'selected':''}>New car</option></select>`
 }
 function price(k,key,cost){
   return !cost?'':editing&&source?.paid?.includes(k+'-'+key)?' · Owned':' · '+money(cost)
 }
 function select(k){
  return `<label class="kit">${fields[k]}<select data-kit="${k}">${choices[k].map(([key,label,cost])=>`<option value="${key}" ${key===draft[k]?'selected':''}>${k==='engine'&&key==='stock'?base().motor:label}${price(k,key,cost)}</option>`).join('')}</select></label>`
 }
 function colors(k){
  const body=k==='color'||k==='accent'
  const list=body?paint:shades,names=body?paints:shadeNames
  const val=draft[k]
  const idx=list.indexOf(val)
  return `<div class="colors" data-colors="${k}"><div><b>${styleNames[k]}</b><span>${idx<0?val.toUpperCase():names[idx]}</span>
   <label class="colorPick">Custom<input type="color" data-color="${k}" value="${val==='stock'?'#969ca6':val}" aria-label="Custom ${styleNames[k]}"></label></div>
   <div class="colorGrid ${body?'':'metalGrid'}">${list.map((color,i)=>btn('shop:color:'+k+':'+i,val===color?icon('check'):'',color==='stock'?'originalShade':'',`style="--sw:${color}" aria-label="${styleNames[k]} ${names[i]}" aria-pressed="${color===val}"`)).join('')}</div></div>`
 }
 function fieldsPanel(){
  $('.workTabs').innerHTML=Object.entries(tabs).map(([key,label])=>btn('shop:tab:'+key,label,cls(tab===key),`aria-pressed="${key===tab}"`)).join('')
  const panel=$('.buildFields')
  if(tab==='style')panel.innerHTML=`<div class="nameRow"><label>Name<input id="buildName" type="text" maxlength="32" value="${safe(draft.name)}"></label><label>Number<input type="number" id="buildNumber" min="1" max="99" inputmode="numeric" value="${Number.isFinite(draft.number)?draft.number:''}"></label></div>
    ${colors('color')}${select('finish')}${select('tint')}${select('livery')}
    ${draft.livery==='plain'?'<small class="explain">Show your racing number by choosing a livery.</small>':draft.livery==='number'?'':colors('accent')}`
  if(tab==='wheels')panel.innerHTML=select('rims')+colors('rimColor')+colors('caliper')+select('tires')
  if(tab==='power'||tab==='exhaust')panel.innerHTML=tuningPanel(tab,draft,select,tuner.level)
  if(tab==='lights')panel.innerHTML=lightPanel(draft,tuner.dim)
  if(tab==='handling')panel.innerHTML=['wing','springs','brakeKit','tires'].map(select).join('')+
    '<small class="explain">A race wing helps cornering at the cost of top speed. Pick a preset to change the full setup.</small>'
  if(tab==='power'||tab==='handling')panel.insertAdjacentHTML('beforeend',`<div class="presets"><small>Setup presets</small><div>${['Sprint','Circuit','Speed','Stock'].map(t=>btn('shop:preset:'+t.toLowerCase(),t)).join('')}</div></div>`)
  panel.scrollTop=0
 }
 function refresh(draw=true){
   const {car,total}=bill()
   const ref=editing?source:base()
   $('#shopActions').innerHTML=`<div class="cost"><small>${editing?'Parts':'Car + parts'}</small><b>${money(total)}</b></div>`+primary('shop:review',editing?'Review changes':'Review build','factory')
   preview(car,ref,draw)
 }
 function review(){
  tuner.stop()
  if(!draft.name.trim()||!validNumber()){
   toast('Choose a name and a race number from 1 to 99.');tab='style';fieldsPanel();refresh(false);return
  }
  const {items,total,car}=bill()
  const affordable=total<=p.money
  const lines=items.length?items.map(([k,v])=>`<div><span>${safe(k)}</span><strong>${money(v)}</strong></div>`).join(''):'<div>Personalization and owned parts<strong>$0</strong></div>'
  modal(editing?'Review changes':'Review build',`<h3>${safe(car.name)}</h3><p>${editing?'Update this car and make it active. Previously purchased parts stay with it.':'Build a separate car with this setup. Your existing cars stay in the garage.'}</p>
   <div class="bill">${lines}<div><b>Total</b><b>${money(total)}</b></div></div>
   <p>${affordable?'Balance after purchase · '+money(p.money-total):'Earn '+money(total-p.money)+' more to afford this setup.'}</p>
   <div class="actions">${btn('close','Back','secondary')}${primary('shop:build',editing?'Apply changes':'Build car','',affordable?'':'disabled')}</div>`)
 }
 function setAngle(b){
    if(b)view?.view(b)
    if(b==='lights'||b==='exhaust')$('.angle[data-act="shop:angle:zoom"]').setAttribute('aria-pressed','false')
    if(b==='lights')b='front'
    if(b==='exhaust')b='rear'
    for(const c of main.querySelectorAll('.angle')){
     if((b==='zoom')!==(c.dataset.act==='shop:angle:zoom'))continue
     c.setAttribute('aria-pressed',String(b==='zoom'?c.getAttribute('aria-pressed')!=='true':c.dataset.act==='shop:angle:'+b))
    }
  }
 function action(a,b,v){
  if(a==='specs')modal('Stock specs',garageSpecs(factoryMode?bill().car:viewed(),p.options.units),'specs')
  if(a==='angle')setAngle(b)
  if(a==='rev')tuner.rev(b)
  if(a==='dyno')tuner.toggle()
  if(a==='illum'||a==='lamp'){
   const el=$('.buildFields'),offset=el.scrollTop
   if(a==='illum')tuner.dim=!!Number(b)
   else{
    draft[b]=v
    if(b==='headlights'&&v==='off')draft.beams='stock'
    setAngle(b==='tails'?'exhaust':b==='glow'?'side':'lights')
   }
   el.innerHTML=lightPanel(draft,tuner.dim);el.scrollTop=offset
   refresh(a==='lamp')
  }
  if(a==='test'){
   tuner.stop()
   if(factoryMode&&!validNumber()){toast('Choose a race number from 1 to 99.');tab='style';fieldsPanel();refresh(false);return}
   testDrive(factoryMode?bill().car:viewed())
  }
  if(a==='all'||a==='mine'){all=a==='all';vehicles()}
  if(a==='view')choose(b)
  if(a==='use'){p.car=selected;save();source=null;goPage('race')}
  if(a==='customize'){fromGarage=true;goPage('factory')}
  if(a==='buy'){
   const c=viewed()
   modal('Buy car',`<p>Buy the ${safe(c.name)} for ${money(c.price)}? Your balance will be ${money(p.money-c.price)}.</p><div class="actions">${btn('close','Cancel','secondary')}${primary('shop:confirm','Buy car')}</div>`)
  }
  if(a==='confirm'){
   const c=viewed()
   if(buyCar(p,c)){source=null;save();close();goPage('garage');toast(c.name+' is ready to race')}
  }
  if(a==='review')review()
  if(a==='build'&&buildCar(p,draft,editing?source.id:null)){
   const msg=editing?'Changes saved':'Car built'
   source=null;save();close();goPage('garage');toast(msg+' · '+current(p).name)
  }
  if(a==='tab'){
   tab=b;fieldsPanel();refresh(false)
   if(b==='lights')setAngle('lights')
   if(b==='exhaust')setAngle('exhaust')
   if(b==='wheels')setAngle('side')
   if(b==='style')setAngle('front')
  }
  if(a==='reset'){draft=blueprint(source);fieldsPanel();refresh()}
  if(a==='color'){
   draft[b]=(b==='color'||b==='accent'?paint:shades)[+v]
   main.querySelector('[data-colors="'+b+'"]').outerHTML=colors(b)
   refresh()
  }
  if(a==='preset'){
   for(const k of ['tune','gearing','tires','brakeKit','springs','weight','wing'])draft[k]='stock'
   if(b==='stock')for(const k of ['engine','intake','boost','cams','redline','exhaust','tone','overrun'])draft[k]=choices[k][0][0]
   Object.assign(draft,presets[b]||{})
   fieldsPanel();refresh()
  }
 }
 main.addEventListener('input',e=>{
   if(!active||!factoryMode)return
   const el=e.target
   if(el.id==='throttle'){tuner.setLevel(el);return}
   if(el.id==='buildName'){draft.name=el.value;$('#variant').textContent=draft.name||source.variant;return}
   if(el.id==='buildNumber'){draft.number=el.valueAsNumber;if(!el.value||!el.checkValidity())return}
   else if(el.dataset.color){
    draft[el.dataset.color]=el.value
    const group=el.closest('.colors')
    group.querySelector('span').textContent=el.value.toUpperCase()
    for(const n of group.querySelectorAll('button'))n.setAttribute('aria-pressed','false')
   }else return
   if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;if(active&&factoryMode)refresh()})}
 },{signal})
 main.addEventListener('change',e=>{
   if(!active||!factoryMode)return
   const el=e.target,k=el.dataset.kit
   if(k){
    draft[k]=el.value
    if(k==='livery'){const s=$('.buildFields').scrollTop;fieldsPanel();$('.buildFields').scrollTop=['plain','number'].includes(draft.livery)?s:$('.buildFields').scrollHeight;setAngle('side')}
    if(k==='wing')setAngle('rear')
    if(k==='rims'||k==='springs')setAngle('side')
   }
   else if(el.hasAttribute('data-base')){
    source=getCars().find(o=>o.id===el.value)
    editing=have(source.id)
    draft=blueprint(source)
    sourcePicker();fieldsPanel()
   }else if(el.hasAttribute('data-job')){editing=el.value==='edit';fieldsPanel()}
   else return
   refresh(!['tone','overrun','boost','intake','cams','redline','tune','engine','weight','gearing'].includes(k))
 },{signal})
 return {garage,factory,stop,action,selectForFactory(){fromGarage=true},restoreSelection(){restore=true},refreshUnits(){if(active){if(factoryMode)refresh(false);else preview(viewed(),null,false)}}}
}
