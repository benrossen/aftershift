// All dimensions in metres. The standing figure rests on the floor, the
// seated figure pivots around the hip point. Group the geometry by finish.
import * as T from './three.module.js'
import {Surface,loft,range,mix,clamp,sides,pi,tau,raceNumber,motif,jet,steel,alloy,white} from './modelKit.js'

const {sin,cos,abs,pow,sign}=Math
const V=(...xyz)=>new T.Vector3(...xyz)
const tint=(col,k)=>new T.Color(col).multiplyScalar(k).getHex()
const dark=0x0b1017,grey=0x394151,ice=0xd6deed,black=0x030508
const material=(roughness,metalness=0)=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness,roughness})
const sq=(t,p)=>sign(t)*pow(abs(t),p)
function ball(s,c,[x,y,z],rx,ry,rz,n=12,m=7){
 s.grid(c,range(n,0,tau),range(m,-pi*.5,pi*.5),(a,t)=>[x+sin(a)*rx*cos(t),y+ry*sin(t),z-cos(a)*rz*cos(t)])
}
// Sweep a sequence of garment cross sections along a limb. Angle zero
// is the front seam, increasing toward the driver's right.
function garment(s,c,A,B,rows,n=16,ref=[0,0,-1]){
 const start=V(...A),axis=V(...B).sub(start),d=axis.clone().normalize()
 let side=V(...ref).cross(d).normalize()
 if(side.lengthSq()<.001)side=V(1,0,0)
 const front=d.clone().cross(side).normalize()
 const shape=loft(rows)
 const at=(a,t,off=0)=>{
  const [,w,h=w]=shape(t)
  return start.clone().addScaledVector(axis,t).addScaledVector(side,(w+off)*sin(a)).addScaledVector(front,(h+off)*cos(a)).toArray()
 }
 s.grid(c,range(n,0,tau),rows.map(r=>r[0]),at)
 return at
}
function tube(s,col,a,b,r,n=8){
 return garment(s,col,a,b,[[0,r],[1,r]],n,abs(a[2]-b[2])>.6*V(...b).distanceTo(V(...a))?[0,1,0]:[0,0,-1])
}
function patch(s,c,at,a,b,y0,y1,h=.001,n=8){
 s.grid(c,range(n,a,b),[y0,y1],(u,v)=>at(u,v,h))
}
function visorColors(code){
 return ({
  gold:[0xfff8c6,0xffbd34,0xe76d12,0x6c1503],
  smoke:[0x8795a7,0x25384c,0x101924,0x02050a],
  ruby:[0xffc9ba,0xee3240,0x84112e,0x240929],
  silver:[0xffffff,0xbbcad8,0x6a829d,0x222d47],
  ice:[0xbbfaff,0x20bddf,0x174999,0x121f54]
 })[code]||[0xfff8c6,0xffbd34,0xe76d12,0x6c1503]
}

function makeHelmet(group,profile,hd,number){
 const coat=new Surface(),shield=new Surface()
 const shell=profile.helmet||'#ffca12',accent=profile.accent||'#ffca12',pattern=profile.pattern||'stripe'
 const ink=new T.Color(shell).g>.28?dark:white
 const band=new T.Color(shell).g>.28?dark:ice
 const curve=loft([
  [-.149,.091,.105,.082],[-.14,.119,.158,.096],[-.122,.13,.171,.112],
  [-.084,.137,.17,.14],[-.052,.139,.156,.153],[-.021,.143,.15,.16],
  [.018,.144,.151,.16],[.061,.138,.143,.15],[.096,.121,.126,.132],
  [.122,.097,.103,.111],[.14,.069,.076,.081],[.151,.037,.04,.043],[.155,0,0,0]
 ])
 const at=(a,y,k=0)=>{
  const [,w,front,back]=curve(y),p=1-.15*clamp((-y-.018)*11)
  return [(w+k)*sq(sin(a),p),y,-((cos(a)>0?front:back)+k)*sq(cos(a),p)]
 }
 const arc=range(hd?44:14,0,tau)
 const ys=hd?[-.149,-.14,-.122,-.10,-.084,-.065,-.052,-.021,.018,.061,.081,.096,.122,.14,.151,.155]:[-.149,-.122,-.055,.018,.075,.122,.151,.155]
 coat.grid(shell,arc,ys,at)
 coat.grid(black,arc,[-.15,-.143,-.134],(a,y)=>at(a,y,.0025))
 coat.grid(dark,arc,[.02,.101],(a,r)=>[sin(a)*r,-.149,-cos(a)*r])
 const angles=range(hd?30:10,-1,1)
 // Taper the eye opening around the sides of the head.
 const mask=(u,v,k=0)=>{
  const y=mix(-.039+.033*u**4,.056-.016*u*u,v)
  return at(u*(1.44-.06*(v-.56)**2),y,.0035+k+.004*(1-u*u)*(1-(v-.48)**2))
 }
 coat.grid(black,angles,[-.095,.06,.8,1.06],mask)
 coat.grid(dark,angles,[.82,1.025],(u,v)=>mask(u,v,.002))
 const colors=visorColors(profile.visor)
 const sections=hd?[.018,.15,.34,.475,.55,.68,.82]:[.018,.45,.82]
 shield.grid(white,angles,sections,(u,v)=>mask(u,v,.002))
 for(let j=0;j<sections.length;j++)for(let i=0;i<angles.length;i++){
  const color=new T.Color(colors[(hd?[2,1,0,1,3,2,3]:[2,0,3])[j]])
  color.multiplyScalar(1-.8*angles[i]**2).toArray(shield.colors,(j*angles.length+i)*3)
 }
 // Chin bar, brow and side graphics. The crown retains the shell color.
 const ring=(s,c,a,b,h0,h1,offset=0)=>patch(s,c,at,a,b,h0,h1,offset,hd?14:6)
 if(pattern!=='solid'){
  for(const s of sides){
   const stripe=(c,v0,v1,off)=>{
    coat.grid(c,range(hd?28:8,0,pi),range(hd?4:1,v0,v1),(a,v)=>{
     const line=pattern==='bolt'? (.02+.048*abs(((a*2.5)%2)-1)-.07*abs(((a*1.25)%2)-1)):.031*sin(2*a)
     return at(a*s,line-.105+.056*v+.122*(a/pi),off)
    })
   }
   stripe(dark,-.12,1.10,.0019);stripe(accent,.03,.89,.0034)
   if(hd)stripe(white,.02,.105,.004)
   if(pattern==='bolt'){
    const boltInk=new T.Color(accent).g>.35?dark:white
    const path=[[.18,-.055,-.055],[.78,-.097,-.062],[.79,-.082,-.038],[1.06,-.104,-.049],[1.12,-.094,-.071],[1.71,-.032,-.032]]
    for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i]
     coat.grid(boltInk,range(hd?6:2),[0,.5,1],(u,v)=>at(s*mix(a[0],b[0],u),mix(mix(a[1],b[1],u),mix(a[2],b[2],u),v),.0056))
    }
   }
   if(pattern==='check'){
    for(let i=0;i<10;i++)for(let j=0;j<2;j++){
     const a=(1.44+i*.169),b=a+.169
     const y=t=>.031*sin(2*t)-.105+.122*(t/pi)
     coat.grid((i+j)%2?white:dark,range(hd?3:1,a,b),[.03+.43*j,.46+.43*j],(t,v)=>at(t*s,y(t)+.056*v,.005))
    }
   }
   if(hd){
    if(pattern==='check'){
     for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const a=i*.137,b=.064+j*.017
      coat.grid((i+j+(s>0?1:0))%2?dark:white,range(3,a,a+.137),range(3,b,b+.017),(t,y)=>at(t*s,y,.0032))
     }
    }else{
     coat.grid(band,range(18,.065,.151),[.11,.15,.23,.28],(y,w)=>at(s*(w+.27*(.151-y)),y,.001))
     coat.grid(accent,range(18,.065,.151),[.125,.216],(y,w)=>at(s*(w+.27*(.151-y)),y,.0017))
    }
   }
  }
 }
 if(hd){
  motif(coat,(u,v)=>mask((.5-u)*.423,1.017-.172*v,.0045),white)
  motif(coat,(u,v)=>at(pi+(.5-u)*.75,.119-.022*v,.006),ink)
  for(const s of sides){
   // Pivot with concentric visor lock, side intake, ventilation slits.
   const disc=(color,r0,r1,k)=>{
    coat.grid(color,range(18,0,tau),[r0,r1],(a,r)=>[s*(.145+k),.015+sin(a)*r,-.026+cos(a)*r])
   }
   disc(dark,0,.025,.002);disc(steel,.012,.017,.003);disc(jet,0,.012,.004);disc(alloy,.003,.008,.005)
   for(let i=0;i<3;i++)ring(coat,black,s*(.39+i*.127),s*(.457+i*.127),-.116,-.092,.006)
   for(let i=0;i<3;i++)ring(coat,jet,s*.365,s*.757,.089+i*.009,.094+i*.009,.0024)
   coat.grid(dark,range(9,.84,1.29),[0,1],(a,v)=>at(s*a,-.129+.045*(a-.84)+.016*v,.006))
   ring(coat,band,s*.766,s*1.48,.064,.071,.004)
   for(const y of [.065,.75])ball(coat,steel,mask(s*.796,y,.004),.0034,.0034,.0034,8,4)
  }
  // Lower intake and raised ridge at the rear.
  for(let i=0;i<3;i++)ring(coat,jet,-.227+.023*i,.227-.023*i,-.123+i*.009,-.119+i*.009,.006)
  coat.grid(shell,range(24,pi-.91,pi+.91),[0,.6,.94,1],(a,v)=>at(a,.052+.026*v,.002+.022*sin(v*pi)*cos((a-pi)*1.6)))
  ring(coat,dark,pi-.64,pi+.64,.043,.051,.003)
  raceNumber(coat,number,(u,v)=>at(pi+(.5-u)*.46,-.047-v*.035,.006),ink)
 }
 const enamel=hd?new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,metalness:.19,roughness:.184,clearcoat:1,clearcoatRoughness:.081}):material(.215,.27)
 coat.mesh(group,enamel)
 const mirror=material(.078,.69)
 mirror.envMapIntensity=1.8
 shield.mesh(group,mirror,false)
}


// A padded racing suit is much straighter along the side panels than a
// bare torso. Interpolate separate chest width, depth and seat recline.
function jacket(body,profile,hd,seated,num,H){
 const {suit,accent}=profile
 const shade=tint(suit,.57),stripe=new T.Color(suit).g>.34?dark:white
 const chest=[
 [-.066,.096,.086],[-.045,.152,.107],[0,.173,.126],[.06,.159,.117],[.079,.15,.11],
 [.1,.157,.117],[.123,.151,.114],[.162,.16,.116],[.18,.161,.113],[.196,.157,.117],
 [.215,.161,.122],[.29,.176,.126],[.353,.194,.136],[.396,.2,.13],
 [.43,.206,.122],[.465,.202,.108],[.486,.175,.096],[.508,.115,.08],[.53,.081,.072]
 ]
 const shape=loft(chest)
 const z=y=>seated?y*.113:.013-y*.066
 const at=(a,y,k=0)=>{
  const [,w,d]=shape(y)
  return [sq(sin(a),.86)*(w+k),y+H,z(y)-sq(cos(a),.91)*(d+k)]
 }
 const ring=range(hd?28:10,0,tau)
 body.grid(suit,ring,hd?chest.map(s=>s[0]):[-.066,0,.12,.32,.46,.53],at)
 for(const s of sides){
  const side=(c,a,w,off)=>{
   body.grid(c,range(hd?8:2,a,a+w),range(hd?16:4,.11,.45),(t,y)=>at((t+.17*sin((y-.11)*10))*s,y,off))
  }
  side(shade,.735,1.18,.003);side(accent,.73,.104,.005)
  if(hd)side(stripe,.878,.023,.005)
  const yoke=(c,lo,hi,k)=>body.grid(c,range(hd?16:5,0,2.55),[lo,hi],(a,y)=>at(s*a,.397+y+.053*sin(a),k))
  yoke(accent,-.002,.035,.004)
  if(hd)yoke(stripe,-.014,-.008,.004)
  if(seated){
   // Two webbing straps with a metal release at the lap belt.
   const harness=(c,n,h)=>body.grid(c,range(hd?5:2,-n,n),range(hd?22:5,.1,.5),(t,y)=>at((t+.055+1.1*y)*s,y,h))
   harness(dark,.186,.011);harness(grey,.112,.013)
  }
 }
 body.grid(dark,ring,[.035,.093],(a,y)=>at(a,y,.009))
 if(hd){
  body.grid(accent,ring,[.042,.048],(a,y)=>at(a,y,.01))
  body.grid(accent,ring,[.08,.086],(a,y)=>at(a,y,.01))
  // Stitched seams and contrasting collar.
  for(const s of sides)body.grid(shade,[.003,.021],range(30,.092,.5),(a,y)=>at(a*s,y,.0025))
  for(const s of sides)body.grid(tint(suit,1.18),[.407,.429],range(30,.092,.41),(a,y)=>at(a*s,y,.0031))
  for(let i=0;i<3;i++){
   body.grid(shade,range(12,-.74,.74),[0,.0028],(a,y)=>at(a,.162+i*.027+y+.013*abs(a),.004))
  }
  // Chest number patch, logo and rectangular timing badges. Negative X
  // points right when the standing driver is viewed from the front.
  if(!seated){
   motif(body,(u,v)=>at((.5-u)*1.145,.329-v*.051,.007),stripe)
   patch(body,white,at,.205,.696,.354,.398,.006)
   raceNumber(body,num,(u,v)=>at(.616-u*.327,.394-v*.036,.008),dark)
   patch(body,accent,at,-.694,-.21,.359,.396,.006)
   motif(body,(u,v)=>at(-.31-.307*u,.386-v*.018,.009),dark)
   for(let i=0;i<3;i++)patch(body,[stripe,accent,stripe][i],at,-.427+i*.313,-.229+i*.313,.247,.265,.005)
  }
  body.grid(dark,range(16,pi-.76,pi+.76),range(12,.238,.416),(a,y)=>at(a,y,.004))
  motif(body,(u,v)=>at(pi+(.5-u)*1.08,.458-v*.036,.012),stripe)
  raceNumber(body,num,(u,v)=>at(pi+(.5-u)*.86,.386-v*.114,.012),white)
  body.box(steel,0,H+.065,z(.065)-.131,.072,.044,.016)
  body.box(dark,0,H+.065,z(.065)-.142,.064,.034,.008)
  body.box(accent,0,H+.065,z(.065)-.148,.033,.013,.007)
 }
 body.grid(dark,ring,[.502,.533,.594],(a,y)=>[sin(a)*.094,H+y,z(.51)-cos(a)*.09])
 body.grid(accent,ring,[.516,.524],(a,y)=>[sin(a)*.095,H+y,z(.51)-cos(a)*.091])
}
function legs(body,profile,H,seated,hd){
 const {suit,accent}=profile
 for(const s of sides){
  if(seated){
   const hip=[s*.087,0,.015],knee=[s*.122,.016,-.379],ankle=[s*.102,-.129,-.72]
   garment(body,suit,hip,knee,[[0,.094],[.64,.09],[.96,.069],[1.06,.052]],hd?12:6,[0,1,0])
   tube(body,suit,knee,ankle,.063,hd?12:6)
   if(hd)ball(body,dark,ankle,.053,.113,.068)
   continue
  }
  const right=s>0
  const atHip=[s*.087,H,.012],knee=[s*(right?.111:.128),.52,right?.011:-.051]
  const ankle=[s*(right?.128:.166),.115,right?.041:-.051]
  const lower=garment(body,suit,ankle,knee,[[0,.053],[.05,.062],[.087,.064],[.123,.06],[.17,.068],[.217,.063],[.33,.065],[.5,.074],[.622,.076],[.74,.068],[.868,.071],[.913,.074],[.94,.072],[.965,.075],[1.034,.074],[1.09,.063]],18)
  const upper=garment(body,suit,knee,atHip,[[-.094,.043],[-.057,.064],[0,.073],[.087,.076],[.13,.073],[.26,.081],[.65,.092],[.88,.097],[1,.093],[1.125,.067]],18)
  for(const [fn,a,b] of [[upper,.028,.981],[lower,.046,1.037]]){
   const panel=(color,t,off,h=.002)=>body.grid(color,range(5,t,t+off),range(22,a,b),(u,v)=>fn(s*u,v,h))
   panel(tint(suit,.55),1.05,.91);panel(accent,1.079,.173,.004);panel(ice,1.345,.046,.004)
  }
  patch(body,dark,lower,-.92,.94,.752,.897,.005)
  patch(body,accent,lower,-.92,.94,.797,.825,.007)
  patch(body,dark,upper,-.43,.56,.568,.703,.004)
  motif(body,(u,v)=>upper(.453-u*.76,.663-v*.047,.007),white)
  // Race boot. The sole stays on the floor even with the foot splayed.
  const yaw=s*(right?.12:.216)
  const foot=(x,y,z)=>[ankle[0]+x*cos(yaw)-z*sin(yaw),y,ankle[2]+z*cos(yaw)+x*sin(yaw)]
  const shoe=[[-.191,.004,.049],[-.181,.04,.061],[-.149,.055,.071],[-.116,.057,.083],[-.092,.054,.092],[-.06,.05,.125],[-.042,.048,.163],[-.009,.045,.174],[.033,.045,.166],[.051,.042,.112],[.069,.034,.058],[.074,0,.047]]
  const arr=shoe.map(r=>r[0]),spline=loft(shoe)
  const boot=(t,z,k=0)=>{
   const [,w,h]=spline(z)
   return foot(sq(sin(t),.81)*(w+k),.018+(h-.018+k)*sq(cos(t),.55),z)
  }
  body.grid(dark,range(16,-pi/2,pi/2),arr,boot)
  body.grid(grey,sides,arr,(a,z)=>foot(spline(z)[1]*a,0,z))
  for(const i of sides){
   body.grid(grey,[0,.019],arr,(y,z)=>foot(i*(spline(z)[1]+.0005),y,z))
   body.grid(accent,[.017,.025],arr,(y,z)=>foot(i*(spline(z)[1]+.001),y,z))
   patch(body,accent,boot,.94*i,1.15*i,-.151,.04,.003,3)
  }
  for(let i=0;i<5;i++)patch(body,ice,boot,-.43,.43,-.111+.013*i,-.105+.013*i,.003)
 }
}


function sleeve(body,profile,A,B,s,hd,forearm=false){
 const {suit,accent}=profile
 const rows=forearm?[[0,.043],[.12,.044],[.182,.046],[.22,.054],[.257,.049],[.312,.054],[.465,.056],[.623,.062],[.693,.058],[.747,.061],[.866,.056],[1,.054],[1.1,.037],[1.14,.001]]:[[-.129,.002],[-.08,.04],[-.01,.055],[.08,.056],[.14,.052],[.2,.058],[.244,.056],[.48,.062],[.73,.069],[.88,.075],[.974,.073],[1.107,.061],[1.172,.043],[1.21,.022],[1.22,0]]
 const at=garment(body,suit,A,B,hd?rows:[[0,.046],[.7,.066],[1,.064],[1.21,0]],hd?14:6)
 const line=(c,a,b,k)=>body.grid(c,range(hd?5:1,a,b),range(hd?14:2,.1,.982),(u,v)=>at(s*u,v,k))
 line(accent,1.21,1.605,.003)
 if(hd){
  line(ice,1.064,1.133,.0025)
  if(forearm){
   patch(body,profile.gloves,at,0,tau,0,.198,.003,22)
   patch(body,accent,at,0,tau,.144,.17,.006,22)
   motif(body,(u,v)=>at(.55-u*1.14,.68-v*.069,.004),ice)
  }else{
   patch(body,accent,at,0,tau,.71,.82,.003,22)
   patch(body,dark,at,0,tau,.642,.708,.004,22)
   patch(body,white,at,.06*s,1.47*s,.382,.59,.005,10)
   // The outside of each arm has a small race-team patch.
   motif(body,(u,v)=>at(.795*s+(.5-u)*1.09,.544-v*.095,.01),dark)
  }
 }
}
function arms(group,body,profile,H,hd,seated,fabric){
 const {gloves,accent}=profile
 let steering,grips,forearms=[]
 const yAxis=V(0,1,0),to=V()
 if(seated){
  steering=new T.Group()
  steering.name='Steering wheel'
  steering.position.set(0,.32,-.345)
  steering.rotation.x=-.24
  group.add(steering)
  grips=new Surface()
  const wheel=(t,r,z=0)=>[sin(t)*r,cos(t)*r,z]
  const rim=(t,a)=>wheel(t,.16+.016*cos(a),.016*sin(a))
  grips.grid(dark,range(hd?40:16,0,tau),range(hd?10:4,0,tau),rim)
  if(hd){
   grips.grid(accent,[-.057,0,.057],range(12,0,tau),(t,a)=>wheel(t,.16+.017*cos(a),.017*sin(a)))
   for(const t of [-1.68,1.68,pi])grips.grid(grey,[-.02,.02],[0,.16],(w,r)=>[r*sin(t)+w*cos(t),r*cos(t)-w*sin(t),0])
   grips.box(black,0,0,0,.094,.071,.063)
   for(const s of sides)ball(grips,s>0?0xe32415:0x12ac6f,[s*.083,-.008,.014],.009,.009,.007,8,4)
   motif(grips,(u,v)=>[(u-.5)*.064,.007-v*.014,.033],ice)
  }
 }
 for(const s of sides){
  const shoulder=[s*.19,H+.449,seated?.046:-.025]
  const elbow=seated?[s*.233,.237,-.111]:[s*(s<0?.28:.264),H+.181,s<0?.033:-.012]
  const wrist=seated?[s*.161,.022,.04]:[s*(s<0?.231:.224),H-.031,s<0?-.092:-.13]
  sleeve(body,profile,elbow,shoulder,s,hd)
  if(seated){
   if(hd){
    const arm=new Surface()
    sleeve(arm,profile,[0,0,0],[0,.257,0],s,hd,true)
    forearms.push({arm:arm.mesh(group,fabric),elbow:V(...elbow),wrist:V(...wrist)})
   }else tube(body,profile.suit,elbow,[wrist[0],.34,-.315],.056,6)
   ball(grips,gloves,[s*.164,.018,.006],.043,.055,.043,hd?14:6,hd?8:4)
   if(hd){
    for(let i=0;i<4;i++){
     const y=.054-.021*i
     ball(grips,gloves,[s*.154,y,-.021],.035,.012,.016,8,6)
     ball(grips,accent,[s*.175,y,-.023],.012,.011,.016,8,6)
    }
    ball(grips,gloves,[s*.135,.047,.004],.02,.021,.04)
    ball(grips,accent,[s*.184,.014,.026],.018,.034,.013)
   }
  }else{
   sleeve(body,profile,wrist,elbow,s,true,true)
   const pt=(x,y,z)=>[wrist[0]+x*s,wrist[1]+y,wrist[2]+z]
   ball(body,gloves,pt(-.003,-.043,-.017),.035,.074,.052)
   ball(body,accent,pt(.023,-.046,-.018),.012,.031,.036)
   for(let i=0;i<3;i++)ball(body,dark,pt(.027,-.087,-.042+i*.024),.008,.012,.011,8,4)
   for(let i=0;i<4;i++){
    const z=-.052+.022*i,y=-.144+.01*abs(i-1)
    const joint=pt(-.011,-.112,z-.004)
    tube(body,gloves,pt(.005,-.078,z),joint,.012)
    ball(body,dark,joint,.013,.013,.013,8,5)
    const end=pt(-.036,y,z-.013)
    tube(body,gloves,joint,end,.011)
    ball(body,gloves,end,.011,.011,.011,8,4)
   }
   tube(body,gloves,pt(-.009,-.027,-.041),pt(-.029,-.086,-.087),.018)
   ball(body,gloves,pt(-.029,-.086,-.087),.018,.018,.018)
  }
 }
 if(!seated)return
 grips.mesh(steering,fabric)
 return steer=>{
  steering.rotation.z=-steer*(hd?.556:.24)
  steering.updateMatrix()
  for(const {arm,wrist,elbow} of forearms){
   arm.position.copy(wrist).applyMatrix4(steering.matrix)
   to.subVectors(elbow,arm.position)
   arm.scale.y=to.length()/.257
   arm.quaternion.setFromUnitVectors(yAxis,to.normalize())
  }
 }
}
export function createDriver(profile={}, {seated=false,hd=true,number=27}={}){
 const config={helmet:'#ffca12',suit:'#15253c',accent:'#ffca12',gloves:'#111923',visor:'gold',pattern:'stripe',...profile}
 const n=Math.max(0,Math.min(99,Number.isInteger(config.number)?config.number:Number.isInteger(number)?number:27))
 const root=new T.Group(),head=new T.Group(),body=new Surface(),H=seated?0:.96
 root.name=profile.name||'Aftershift driver'
 head.name='Helmet'
 root.add(head)
 head.position.set(0,seated?.68:1.64,seated?.05:-.024)
 makeHelmet(head,config,hd,n)
 jacket(body,config,hd,seated,n,H)
 legs(body,config,H,seated,hd)
 const fabric=material(.77,.035)
 const steerWheel=arms(root,body,config,H,hd,seated,fabric)
 body.mesh(root,fabric)
 let angle=0,lean=0
 const update=(speed=0,steer=0,braking=false,dt=0)=>{
  if(!seated)return
  const damping=1-Math.exp(-Math.max(dt,0)*13)
  angle+=(steer-angle)*damping
  lean+=((braking?clamp(speed/8):0)-lean)*damping
  steerWheel(angle)
  head.rotation.set(-.044-lean*.083,-angle*.246,-angle*.053,'YXZ')
  head.position.x=angle*.017
  head.position.z=.05-lean*.017
 }
 root.userData={helmet:head,helmetCenter:head.position.clone(),update}
 update()
 return root
}

