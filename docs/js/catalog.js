// US references and test protocols are recorded in SPECS.md. Body dimensions
// and wheelbase are in metres, mass is kg, tire sizes [mm, %, inches].
// Prices, grip/brake ratings and performance upgrades are game parameters.
const models=[
 // id, marque, model, year, engine, drive, body, price, hp, kg, mph, 0–60, grip, brakes, response, stability, paint, number
 ['miata','Mazda','MX-5 Miata',1994,'1.8L inline-four','RWD','coupe',14500,128,1057,118,8.8,66,61,1.19,.99,'#ef3028',5],
 ['e30','BMW','M3 E30',1990,'2.3L inline-four','RWD','coupe',38200,192,1300,145,6.9,69,65,1.10,.90,'#efece2',30],
 ['sti','Subaru','Impreza WRX STI',2004,'2.5L turbo flat-four','AWD','coupe',41900,300,1480,145,4.6,75,71,.95,1.15,'#1353d9',55],
 ['mustang','Ford','Mustang GT',2024,'5.0L V8','RWD','muscle',48300,486,1790,155,4.2,71,73,.86,.88,'#31645e',45],
 ['supra','Toyota','GR Supra 3.0',2021,'3.0L turbo inline-six','RWD','coupe',56400,382,1542,155,3.9,79,77,1.06,1.02,'#f86f1c',8],
 ['c8','Chevrolet','Corvette Stingray',2023,'6.2L V8','RWD','gt',76400,495,1654,184,2.9,84,82,1.01,1.03,'#ffbf10',27],
 ['gt3rs','Porsche','911 GT3 RS',2023,'4.0L flat-six','RWD','gt',248000,518,1482,184,3,96,97,1.18,1.13,'#e3e6e8',92],
 ['f40','Ferrari','F40',1990,'2.9L twin-turbo V8','RWD','hyper',399000,478,1369,197,4.2,85,81,1.12,.84,'#ec1516',40],
 ['svj','Lamborghini','Aventador SVJ',2019,'6.5L V12','AWD','hyper',575000,759,1770,218,2.5,93,92,.96,1.16,'#8acc15',63]
]

function spec(trim,length,width,height,wheelbase,cylinders,cc,peakRpm,torque,torqueRpm,rpmMax,transmission,ratios,finalDrive,frontTire,rearTire=frontTire){
 return {market:'US',trim,length,width,height,wheelbase,cylinders,cc,peakRpm,torque,torqueRpm,rpmMax,transmission,
   gears:ratios.length,ratios,finalDrive,frontTire,rearTire}
}
const factory={
 miata:spec('NA Roadster',3.947,1.674,1.224,2.266,4,1839,6500,110,5000,7000,
   'Manual',[3.136,1.888,1.330,1,.814],4.1,[185,60,14]),
 e30:spec('S14 Coupé',4.346,1.679,1.369,2.563,4,2302,6750,169,4750,7300,
   'Manual',[3.83,2.20,1.40,1,.81],4.1,[205,55,15]),
 sti:spec('GDB Sedan',4.415,1.740,1.430,2.540,4,2457,6000,300,4000,7000,
   'Manual',[3.636,2.375,1.761,1.346,.971,.756],3.9,[225,45,17]),
 mustang:spec('GT Premium · Performance Pack',4.811,1.915,1.397,2.718,8,5038,7250,418,4900,7500,
   'Manual',[3.237,2.104,1.422,1,.814,.622],3.73,[255,40,19],[275,40,19]),
 supra:{...spec('A90 3.0',4.382,1.854,1.293,2.469,6,2998,5800,368,1800,7000,
   'Automatic',[5.25,3.36,2.172,1.72,1.316,1,.822,.640],3.154,[255,35,19],[275,35,19]),
   peakEnd:6500,torqueEnd:5000},
 c8:spec('C8 Z51 Coupé',4.630,1.934,1.234,2.722,8,6162,6450,470,5150,6600,
   'DCT',[2.905,1.759,1.220,.878,.653,.508,.397,.329],5.17,[245,35,19],[305,30,20]),
 gt3rs:spec('992.1 Coupé',4.572,1.900,1.322,2.457,6,3996,8500,342,6300,9000,
   'PDK',[3.75,2.38,1.72,1.34,1.11,.96,.84],4.27,[275,35,20],[335,30,21]),
 f40:{...spec('F40 Coupé',4.359,1.971,1.125,2.451,8,2936,7000,424,4500,7750,
   'Manual',[2.77,1.71,1.23,.96,.77],2.90,[245,40,17],[335,35,17]),
   transfer:1.33},
 svj:{...spec('LP 770-4 Coupé',4.943,2.098,1.136,2.700,12,6498,8500,531,6750,8700,
   'ISR',[3.909,2.438,1.81,1.458,1.185,.967,.844],2.867,[255,30,20],[355,25,21]),
   transfer:47/38}
}

export const catalog=models.map(([model,make,variant,year,motor,drive,body,price,hp,mass,top,accel,grip,brakes,handling,stability,color,number])=>({
 id:model,model,make,variant,year,motor,drive,body,price,hp,mass,top,accel,grip,brakes,handling,stability,color,number,...factory[model],
 name:make+' '+variant,accent:model==='gt3rs'?'#da1928':'#14171f',livery:model==='c8'?'twin':'plain',finish:'gloss',tint:'stock',rims:'stock',wing:'stock',rimColor:'stock',caliper:'stock',engine:'stock',tire:0,
 intake:'stock',boost:'stock',cams:'stock',redline:'stock',exhaust:'stock',tone:'stock',overrun:'off',
 headlights:'stock',tails:'stock',beams:'stock',glow:'off'
}))
export const baseCar=model=>catalog.find(c=>c.model===model)
const legacyIds={sora:'miata',vega:'c8',torq:'mustang',kaze:'sti',vela:'supra',corso:'e30',nova:'gt3rs',astra:'f40',zenith:'svj'}
// Read pre-update builds back through their parts list. Only derived values
// change, so purchased parts, liveries, car IDs and all balances stay intact.
function refreshBuild(car){
 if(!baseCar(car?.model))return car
 try {
  return {...car,...manufacture(car),id:car.id}
 }catch{return car}
}
export function migrate(p){
 if(p.v===1){
  const replacements=p.garage.map(id=>legacyIds[id]||id)
  // Keep every old custom build intact and selectable, including its body and performance.
  return {...p,v:2,garage:replacements,car:legacyIds[p.car]||p.car,edits:{}}
 }
 if(p.v!==2)return p
 return {...p,edits:Object.fromEntries(Object.entries(p.edits||{}).map(([id,c])=>[id,refreshBuild(c)])),
   custom:(p.custom||[]).map(refreshBuild)}
}
export const paint=['#fbca09','#ff671e','#df2025','#bf214f','#c343ce','#6631e2','#1e65df','#46bcec','#16b9ac','#196c55','#83d625','#f4f1e7','#c3cad1','#616b7a','#13171d']
export const paints=['Sun yellow','Tangerine','Rosso','Cherry','Magenta','Iris','Cobalt','Sky','Turquoise','Racing green','Lime','Ivory','Silver','Graphite','Onyx']
export const choices={
 finish:[['gloss','Gloss'],['metallic','Metallic'],['satin','Satin'],['matte','Matte']],
 tint:[['stock','Original'],['smoke','Smoke'],['ice','Ice blue'],['bronze','Bronze']],
 livery:[['plain','Clean'],['number','Number only'],['twin','Twin stripes'],['center','Wide stripe'],['offset','Offset stripe'],['sides','Side stripes']],
 rims:[['stock','Original'],['five','Five spoke',1350],['mesh','Mesh',2400],['turbine','Turbine',1850],['split','Split spoke',2100]],
 wing:[['stock','Original'],['none','Delete',300],['lip','Lip',800],['race','Race wing',2900]],
 engine:[['stock','Original'],['i6','3.0L turbo I6',14800],['v8','6.2L V8',21500],['v12','6.5L V12',89500]],
 tune:[['stock','Stock'],['sport','Stage 1',1800],['race','Stage 2',6500],['boost','Stage 3',15900]],
 intake:[['stock','Stock'],['cold','Cold air',550],['race','Race intake',1600]],
 boost:[['stock','Original'],['turbo','Single turbo',7200],['twin','Twin turbo',13800],['super','Supercharger',9200]],
 cams:[['stock','Stock'],['sport','Street cams',1600],['race','Race cams',3900]],
 redline:[['stock','Stock'],['plus500','+500 rpm',1200],['plus1000','+1,000 rpm',3800]],
 exhaust:[['stock','Stock'],['touring','Touring',750],['sport','Sport',1600],['race','Race',2800],['titanium','Titanium',5100]],
 tone:[['stock','Natural'],['deep','Deep'],['bright','Bright']],
 overrun:[['off','Off'],['subtle','Subtle'],['crackle','Crackle']],
 headlights:[['stock','Original'],['warm','Warm white'],['ice','Ice blue'],['yellow','Yellow'],['aqua','Aqua'],['purple','Purple'],['pink','Pink'],['off','Off']],
 tails:[['stock','Original'],['smoke','Smoked'],['cherry','Cherry'],['amber','Amber'],['ice','Ice blue']],
 beams:[['stock','Original'],['low','Low beam'],['high','High beam']],
 glow:[['off','Off'],['white','White'],['ice','Ice blue'],['aqua','Aqua'],['purple','Purple'],['pink','Pink'],['red','Red'],['lime','Lime'],['yellow','Yellow']],
 weight:[['stock','Stock'],['sport','Strip interior',1200],['race','Carbon panels',10500]],
 tires:[['stock','Road'],['sport','Semi-slick',1750],['race','Slick',3900]],
 brakeKit:[['stock','Original'],['sport','Big brake',3100],['race','Ceramic',8500]],
 springs:[['stock','Original'],['sport','Coilovers',2200],['race','Race setup',4900]],
 gearing:[['stock','Standard'],['short','Short ratio',1600],['long','Long ratio',1800]]
}
export const fields={
 engine:'Engine swap',tune:'Engine tune',weight:'Weight reduction',tires:'Tires',brakeKit:'Brakes',springs:'Suspension',gearing:'Gearing',wing:'Rear spoiler',rims:'Wheels',finish:'Finish',tint:'Glass tint',livery:'Livery',
 intake:'Intake',boost:'Induction',cams:'Camshafts',redline:'Rev limit',exhaust:'Exhaust',tone:'Tone',overrun:'Overrun',
 headlights:'Headlights',tails:'Taillights',beams:'Beam',glow:'Underglow'
}
export function blueprint(c){
 const base=baseCar(c.model)
 if(!base)throw Error('Unknown model')
 const config=Object.fromEntries(Object.keys(choices).map(k=>[k,c[k]??choices[k][0][0]]))
 return {...config,model:base.model,name:c.name,number:c.number,color:c.color,accent:c.accent,rimColor:c.rimColor,caliper:c.caliper}
}
const clamp=(a,l,h)=>Math.max(l,Math.min(a,h))

// Limiter and idle speeds are shared by the race tach, dyno and audio.
const swapLimits={i6:7850,v8:7600,v12:9200}
const idle={miata:850,e30:980,sti:780,mustang:775,supra:710,c8:675,gt3rs:980,f40:970,svj:900,i6:820,v8:870,v12:990}
export function idleRpm(car){
 const base=idle[car.engine]||idle[car.model]||900
 return base+(car.cams==='race'?140:car.cams==='sport'?70:0)
}
export function rpmLimit(car){
 const limit=swapLimits[car.engine]||factory[car.model]?.rpmMax||8100
 return limit+(car.redline==='plus1000'?1000:car.redline==='plus500'?500:0)
}
function smooth(x){
 const t=clamp(x,0,1)
 return t*t*(3-2*t)
}

// The stock full-throttle curves interpolate rated torque and horsepower.
// Below peak torque, torque ramps up more slowly for turbo motors. Between
// anchors a monotone power curve starts at peak torque and ends at
// constant power. Preserve the Supra's published plateaus at both peaks.
function stockPower(spec,rpm,turbo){
 const {torque,torqueRpm,torqueEnd=torqueRpm,peakRpm,peakEnd=peakRpm,rpmMax}=spec
 if(rpm>=peakRpm)return 1-.055*smooth((rpm-peakEnd)/(rpmMax-peakEnd))
 const slope=torque/(5252*spec.hp)
 if(rpm<=torqueEnd){
  const floor=turbo?.38:.62
  return rpm*slope*(floor+(1-floor)*smooth(rpm/torqueRpm))
 }
 const width=peakRpm-torqueEnd, u=(rpm-torqueEnd)/width
 // Taper from the torque-limited line to rated power with zero slope at
 // the top. The exponent is > 1 for every stock engine.
 const excess=peakRpm*slope-1
 return rpm*slope-excess*u**(width*slope/excess)
}
export function engineCurve(car,rpm){
 const rev=clamp(rpm/rpmLimit(car),0,1)
 const swapped=!!swapLimits[car.engine]
 const native=swapped?null:baseCar(car.model)
 const motor=swapped?car.engine:car.model
 const turbo=['f40','i6','sti','supra'].includes(motor)
 const pressure=car.boost&&car.boost!=='stock'?car.boost:
   motor==='f40'?'twin':turbo?'turbo':'stock'
 const cams=car.cams==='race'?1:car.cams==='sport'?.4:0
 const intake=car.intake==='race'?1:car.intake==='cold'?.34:0
 const hp=car.hp||native?.hp||0
 if(native){
   // Map changes in valve timing and induction onto the native band.
   // A positive shift delays the onset of torque without moving the limiter.
   const shift=({super:-.13,twin:.028,turbo:.10})[car.boost]||0
   const delay=shift+cams*.085+intake*.036
   const mapped=rev*(1-delay*(1-rev))
   return hp*stockPower(native,mapped*native.rpmMax,turbo)
 }
 // Upgrades reshape the band according to the parts fitted. All modified
 // curves are gameplay estimates rather than measured dyno runs.
 const peak=clamp((pressure==='super'?.896:motor==='v12'?.944:.914)
   +cams*.024+intake*.012,.85,.98)
 if(rev>=peak)return hp*(1-.055*smooth((rev-peak)/(1-peak)))
 const low=pressure==='super'?.39:pressure==='turbo'?.57:pressure==='twin'?.52:.49
 const rise=pressure==='super'?.49:pressure==='turbo'?.68:.596
 const torque=1-(low+.076*cams+.032*intake)*(1-smooth(rev/(rise+.06*cams+.03*intake)))
 const x=rev/peak
 return hp*torque*x*(2-x)
}

export function manufacture(config){
 const base=baseCar(config.model)
 const d=blueprint({...base,...config})
 for(const [key,values] of Object.entries(choices)){
   if(!values.find(([id])=>id===d[key]))throw Error('Invalid '+key)
 }
 const index=k=>choices[k].findIndex(([v])=>v===d[k])
 const [peak,extra,originalMotor]=({i6:[445,35,'3.0L turbo inline-six'],v8:[535,65,'6.2L V8'],v12:[795,123,'6.5L V12']})[d.engine]||[base.hp,0,base.motor]
 const induction=['','turbo','twin-turbo','supercharged'][index('boost')]
 const motor=induction?originalMotor.replace(/ (?:twin-)?turbo /,' ').replace(' ',' '+induction+' '):originalMotor
 // Add gains relative to the original engine so stacking parts does not
 // multiply a stage tune or an earlier turbo's power a second time.
 const boost=index('boost'),exhaust=index('exhaust'),cams=index('cams')
 const gain=[0,.022,.046][index('intake')]+[0,.18,.267,.148][boost]+[0,.036,.081][cams]
   +[0,.013,.029][index('redline')]+[0,.008,.023,.041,.047][exhaust]
 const hp=Math.round(peak*([1,1.09,1.21,1.39][index('tune')]+gain))
 const tire=index('tires'),springs=index('springs'),brake=index('brakeKit'),weight=index('weight')
 const mass=Math.round((base.mass+extra)*[1,.955,.886][weight])+[0,17,25,22][boost]-[0,1,4,8,15][exhaust]
 const ratio=(hp/base.hp)*(base.mass/mass)
 const launch=d.gearing==='short'?.95:d.gearing==='long'?1.061:1
 const aero=({stock:0,none:-1,lip:.5,race:1.5})[d.wing]
 const top=Math.round(clamp(base.top*(hp/base.hp)**.296*(d.gearing==='long'?1.047:d.gearing==='short'?.922:1)-aero*2.8,96,258))
 const accel=+clamp(Math.max(base.accel*launch/(ratio**.68)*(1-.026*tire-.012*springs),base.drive==='AWD'?2.02:2.16),2.02,14).toFixed(1)
 const grip=Math.round(clamp(base.grip+3.2*tire+2.4*springs+weight+aero*2.2,52,100))
 const brakes=Math.round(clamp(base.brakes+6.9*brake+2*tire+weight*1.9,52,100))
 const handling=+(base.handling*(1+springs*.036+weight*.024)).toFixed(3)
 const stability=+clamp(base.stability+springs*.035+aero*.036-.026*index('tune')-[0,.028,.037,.021][boost],.78,1.2).toFixed(3)
 const upgrades=Object.entries(choices).reduce((cost,[k,list])=>cost+(list[index(k)][2]||0),0)
 const cylinders=({i6:6,v8:8,v12:12})[d.engine]||base.cylinders
 return {...base,...d,name:d.name.trim()||base.name,custom:true,price:base.price+upgrades,top,accel,grip,brakes,hp,mass,motor,tire,handling,stability,cylinders,rpmMax:rpmLimit(d)}
}
// Each paid part is tied to its own chassis. Stock parts stay available after upgrades.
export function invoice(config,existing=null){
 const car=manufacture(config)
 if(existing&&existing.model!==config.model)throw Error('Different chassis')
 const paid=new Set(existing?.paid||[])
 const items=[]
 if(!existing)items.push([baseCar(config.model).name,baseCar(config.model).price])
 for(const [k,list] of Object.entries(choices)){
   const [code,label,cost=0]=list.find(([id])=>id===car[k])
   const part=k+'-'+code
   if(cost&&!paid.has(part)){
     items.push([fields[k]+' · '+label,cost]);paid.add(part)
   }
 }
 return {car:{...car,paid:[...paid]},items,total:items.reduce((a,i)=>a+i[1],0)}
}
