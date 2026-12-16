// Shared wheel geometry in local axle space. +X faces the observer on the right.
// Each rolling assembly uses one draw call, including its tire and brake rotor.
import * as THREE from './three.module.js'
import {Surface,range,mix,sides,pi,tau,motif,rubber,jet,recess,carbon,trim,steel,alloy,white,signal} from './modelKit.js'

const {sin,cos}=Math
const polar=(x,r,a)=>[x,r*cos(a),r*sin(a)]
const tint=(c,f)=>new THREE.Color(c).multiplyScalar(f).getHex()
const chosen=(value,stock)=>value==null || value==='stock' ? stock : value
// Spoke design, rim radius / rolling radius, alloy, caliper, lug count (0 = central lock).
const stock={
  miata:   ['daisy',  .628,0xd0d5d9,0x687073,4],
  e30:     ['basket', .655,0xc4c7c8,0x55595e,5],
  sti:     ['rally',  .703,0xe0a43e,0xd79731,5],
  supra:   ['fork',   .753,0x555a65,0xf42719,5],
  mustang: ['twin',   .714,0x737783,0xd71d0d,5],
  c8:      ['spear',  .753,0xc2c7ce,0xf4311c,5],
  gt3rs:   ['mag',    .782,0x525960,0xffc11e,0],
  f40:     ['star',   .695,0xd5d7d8,0x343c42,0],
  svj:     ['shard',  .784,0x424449,0xb6ed23,0]
}

// A tiny linear lookup texture supplies distinct roughness and metalness to
// the rubber, alloy, polished faces, rotor, and fasteners without separate meshes.
const tire=0,cast=1,bright=2,brushed=3,paint=4
const finishes=[
  [0,207,0,255], [0,83,183,255], [0,48,217,255], [0,132,146,255], [0,75,50,255]
]
class WheelGeometry extends Surface{
  constructor(hd){
    super()
    this.hd=hd
    this.steps=hd?52:18
    this.uv=[]
    this.zone=tire
  }
  point(p,c){
    super.point(p,c)
    if(this.hd)this.uv.push((this.zone+.5)/finishes.length,.5)
  }
  revolve(color,profile,n=this.steps){
    this.grid(color,range(n,0,tau),profile,(a,[x,r])=>polar(x,r,a))
  }
  disc(c,x,r,n=12,offset=0,dist=0){
    const y=cos(offset)*dist,z=sin(offset)*dist
    this.face(c,Array.from({length:n},(_,k)=>[x,y+r*cos(tau*k/n),z+r*sin(tau*k/n)]))
  }
  mount(parent){
    const attrs={vertexColors:true,side:THREE.DoubleSide,roughness:.49,metalness:.35}
    if(this.hd){
      const properties=new THREE.DataTexture(Uint8Array.from(finishes.flat()),finishes.length,1)
      properties.needsUpdate=true
      Object.assign(attrs,{roughness:1,metalness:1,roughnessMap:properties,metalnessMap:properties})
    }
    const wheel=this.mesh(parent,new THREE.MeshStandardMaterial(attrs))
    wheel.name="Tire and alloy"
    if(this.hd)wheel.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
    return wheel
  }
}

function casing(g,R,r,compound) {
  const gap=R-r
  if(!g.hd){
    g.revolve(rubber,[[-.124,r],[-.124,R-.024],[-.094,R],[.094,R],[.124,R-.024],[.124,r-.002]])
    return
  }
  // Rounded shoulders and a sidewall bead that changes height with rim diameter.
  g.revolve(rubber,[[-.119,r],[-.125,R-.045],[-.119,R-.017],[-.108,R-.004],[-.099,R],
    [.099,R],[.108,R-.004],[.119,R-.017],[.1245,R-.032],[.125,r+.33*gap],
    [.123,r+.11*gap],[.119,r-.003]])
  g.revolve(carbon,[[.1255,r+.19*gap],[.1255,r+.215*gap]])
  g.revolve(0x36383a,[[.1255,R-.035],[.1255,R-.033]])
  // Street tires have rain channels and diagonal sipes. Semi-slicks retain
  // only two center channels and a cut outer shoulder. Slicks stay unbroken.
  if(compound!==2){
    for(const side of sides){
      for(const d of compound===1?[.065]:[.027,.073]){
        const x=d*side
        g.revolve(recess,[[x-.004,R+.0005],[x+.004,R+.0005]])
      }
      const n=compound===1?24:34
      for(let k=0;k<n;k++){
        g.grid(recess,[0,1],[0,.6,1],(u,v)=>{
          const a=tau*k/n+.013*u-.075*v
          const x=mix(compound===1?.079:.035,.097,v)
          return polar(side*x,R+.00065,a)
        })
      }
    }
  }
  // Raised lettering spans a short arc on the outboard sidewall. A painted
  // color stripe identifies the compound at a glance when the wheels spin.
  const ink=[0x65686a,0xe4ddd1,0xffbc23][compound]
  const band=r+.385*gap
  const h=Math.min(.025,gap*.27)
  for(const angle of [0,pi]){
    motif(g,(u,v)=>polar(.126,band+(.5-v)*h,angle+(.5-u)*h*4.65/band),ink)
    for(const s of sides)for(let i=0;i<3;i++){
      g.quad(i?trim:ink,(u,v)=>polar(.126,band+(.5-v)*h,angle+s*(h*2.5/band+.046*i+.028*u+.025*v)))
    }
  }
  for(const a of [pi/2,3*pi/2]){
    g.grid(ink,range(6,-.29,.29),[-.002,.002],(v,d)=>polar(.126,band+d,a+v))
  }
}

function brakes(g,r,caliper,deep){
  const diskR=r*.791
  g.zone=brushed
  g.disc(jet,.025,r,g.steps)
  g.disc(g.hd?0x585b5e:trim,.048,diskR,g.steps)
  if(!g.hd)return
  g.revolve(0x898b8a,[[.049,diskR*.99],[.049,diskR*.58]])
  g.revolve(trim,[[.05,diskR*.59],[.054,diskR*.496],[.054,diskR*.23]],24)
  for(const k of [.634,.926])g.revolve(steel,[[.05,diskR*k],[.05,diskR*(k+.014)]])
  // Concentric polishing marks on the braking track, with a machined
  // outer edge. Kept in the rotor draw so the caliper remains independent.
  g.zone=bright
  g.revolve(0xbfc1bf,[[.0485,diskR],[.0499,diskR*.982]])
  g.zone=brushed
  for(const f of [.68,.78,.87])g.revolve(0x727471,[[.0498,diskR*f],[.0498,diskR*f+.001]])
  for(let i=0;i<16;i++){
    const a=i*tau/16
    g.disc(recess,.05,.004,6,a,diskR*.846)
    g.disc(jet,.05,.0036,6,a+.116,diskR*.73)
    g.disc(steel,.055,.004,6,a,diskR*.54)
  }

  // The fixed caliper rides in the hub, behind the swept volume of the spokes.
  const pad=new Surface()
  const a=range(9,-.48,.48)
  const point=(u,v,x)=>{
    const roll=Math.pow(u/.48,6)
    return polar(x-.004*roll,diskR*mix(.64+.128*roll,1.098-.078*roll,v),pi*.5+u)
  }
  const x=deep?.071:.078
  pad.grid(caliper,a,[0,.12,.88,1],(u,v)=>point(u,v,x-.005*Math.pow(2*v-1,6)))
  for(const k of [0,1]){
    pad.grid(tint(caliper,.62),a,[.033,x-.005],(u,d)=>point(u,k,d))
    pad.grid(caliper,[0,1],[.033,x-.009],(v,d)=>point(k?.48:-.48,v,d))
  }
  pad.grid(tint(caliper,.34),[-.045,.045],[.03,.5],(u,v)=>point(u,v,x+.0006))
  for(const s of sides){
    pad.grid(white,[.145*s,.223*s],[.64,.72],(u,v)=>point(u,v,x+.001))
    pad.grid(white,[.165*s,.248*s],[.48,.53],(u,v)=>point(u,v,x+.001))
  }
  return pad
}

// Spoke sections specify radius, angular offset and half-width in rim units.
// Separate profiles for the crest and bevel keep machined edges crisp in light.
function face(g,r,style,finish,customColor){
  const basket=style==='basket'||style==='mesh', deep=basket||style==='star'
  const edge=customColor?tint(finish,1.25):style==='fork'||style==='spear'?0xe0e6eb:tint(finish,1.4)
  const shade=tint(finish,.34)
  const lip=deep?.85:.93
  const rimX=deep?.103:.118
  g.zone=cast
  if(g.hd)g.revolve(shade,[[.017,r*.896],[rimX-.008,r*.9],[rimX,r*lip]])
  g.revolve(finish,[[rimX,lip*r],[.122,.96*r],[.123,r*1.011]])
  if(g.hd){
    g.zone=bright
    g.revolve(edge,[[.1235,r*1.008],[.125,r*.991],[.1235,r*.977]])
    if(deep){
      g.revolve(edge,[[.12,r*.948],[.113,r*.89]])
      for(let i=0;i<24;i++)g.disc(alloy,.115,.0036,6,tau*i/24,r*.89)
    }
  }
  function spoke(a,rows,accent=false){
    const at=([radius,offset,half],u,depth=0)=>{
      const x=mix(deep?.094:.103,rimX,(radius-.2)*1.34)
      const rise=deep?.002:.007
      return polar(x+rise*sin((radius-.2)*4)+depth,r*radius,a+offset+u*half/radius)
    }
    g.zone=cast
    if(!g.hd){
      g.grid(finish,[-1,1],[rows[0],rows[rows.length-1]],(u,row)=>at(row,u))
      return
    }
    g.grid(finish,[-.7,0,.7],rows,(u,row)=>at(row,u,.003*(1-Math.abs(u))))
    for(const side of sides){
      g.grid(shade,[0,1],rows,(u,row)=>at(row,side,-.003-.013*u))
      g.zone=bright
      g.grid(accent&&side===1?alloy:edge,[0,1],rows,(u,row)=>at(row,side*(.7+.3*u),-.003*u))
      g.zone=cast
    }
  }
  const pattern=(count,fn)=>{
    for(let i=0;i<count;i++)fn(tau*i/count)
  }
  switch(style){
    case 'daisy':
      pattern(7,a=>spoke(a,[[.2,0,.071],[.41,0,.105],[.74,0,.086],[.952,0,.151]]))
      break
    case 'mesh':
    case 'basket':
      pattern(style==='basket'?12:10,a=>{
        for(const s of sides)spoke(a,[[.22,-.125*s,.034],[.61,.161*s,.026],[.91,.328*s,.036]])
      })
      break
    case 'rally':
      pattern(10,a=>spoke(a,[[.235,0,.079],[.485,.025,.036],[.83,.012,.039],[.961,0,.074]]))
      break
    case 'star':
      pattern(5,a=>spoke(a,[[.2,0,.129],[.375,0,.15],[.758,0,.081],[.9,0,.115]]))
      break
    case 'five':
      pattern(5,a=>spoke(a,[[.204,0,.107],[.6,.019,.085],[.96,.07,.084]]))
      break
    case 'turbine':
      pattern(12,a=>spoke(a,[[.21,-.122,.047],[.483,-.039,.059],[.845,.147,.089],[.961,.225,.038]]))
      break
    case 'fork':
      pattern(5,a=>{
        spoke(a,[[.225,0,.111],[.454,.065,.082],[.958,.227,.058]],true)
        spoke(a,[[.373,.022,.059],[.723,-.166,.043],[.958,-.283,.081]])
      })
      break
    case 'twin':
      pattern(5,a=>{
        for(const s of sides)spoke(a,[[.238,.275*s,.067],[.688,.145*s,.048],[.959,.136*s,.066]])
      })
      break
    case 'spear':
      pattern(5,a=>{
        spoke(a,[[.221,0,.103],[.614,.025,.061],[.966,-.009,.068]])
        for(const s of sides)spoke(a,[[.475,.023,.046],[.73,.18*s,.052],[.958,.37*s,.031]])
      })
      break
    case 'mag':
      pattern(7,a=>{
        spoke(a,[[.22,0,.081],[.503,0,.044]])
        for(const s of sides)spoke(a,[[.451,0,.042],[.679,.116*s,.031],[.962,.217*s,.038]])
      })
      break
    case 'shard':
      pattern(7,a=>{
        spoke(a,[[.231,-.19,.06],[.671,.177,.055],[.958,.036,.063]])
        spoke(a,[[.44,.037,.042],[.713,-.183,.028],[.962,-.244,.049]])
      })
      break
    default: // optional split spokes
      pattern(5,a=>{
        for(const s of sides)spoke(a,[[.221,.04*s,.063],[.609,.167*s,.048],[.96,.294*s,.064]])
      })
  }
}

function center(g,r,nuts,finish,model){
  const centerR=.299*r
  g.zone=cast
  if(g.hd)g.revolve(finish,[[.083,.32*r],[.106,centerR],[.11,.269*r]],24)
  g.disc(finish,.11,centerR,g.hd?24:10)
  const cap=model==='f40'?0xffc530:model==='sti'?0xa21f46:carbon
  g.zone=bright
  if(g.hd&&nuts){
    for(let i=0;i<nuts;i++){
      const t=tau*(i+.5)/nuts
      g.disc(jet,.111,r*.045,10,t,r*.217)
      g.disc(steel,.113,r*.034,6,t,r*.217)
      g.disc(alloy,.114,r*.024,6,t,r*.217)
    }
  }
  if(g.hd&&!nuts){
    g.disc(trim,.111,.261*r,16)
    g.disc(steel,.112,.226*r,12)
    g.disc(jet,.115,.204*r,6)
    g.disc(0xd8d5c7,.116,.17*r,6)
  }
  if(g.hd){
    // Recessed valve and metal collar on the barrel.
    const offset=.48,dist=r*.939
    g.disc(jet,.123,.0063,10,offset,dist)
    g.disc(alloy,.124,.0042,8,offset,dist)
    g.disc(rubber,.126,.0033,8,offset,dist)
  }
  g.disc(jet,.117,r*.148,12)
  g.zone=paint
  g.disc(cap,.118,r*.118,12)
  if(g.hd){
    for(const s of sides)g.quad(s>0?white:signal,(u,v)=>[.119,.102*r*(v-.5),r*(.056*u+.04*v+.048*s-.048)])
  }
}

// The dimensions use the same front and rear tire specifications as the
// drivetrain. The shoulder radius includes the bead but excludes the tread
// relief. Stock rim diameter is measured at the bead seat, below the lip.
export function fitment(tire) {
  const [mm,aspect,inches]=tire
  const bead=inches*.0127
  return {width:mm*.001,radius:bead+mm*aspect*.00001,bead}
}

export function addWheels(root,spec,dims,hd=true){
  const [pattern,ratio,rim,brake,nuts]=stock[spec.model]||stock.supra
  const style=chosen(spec.rims,pattern)
  const finish=chosen(spec.rimColor,rim)
  const spinning=[]
  const assemblies=new Map()
  for(const front of [true,false]){
    const {width,radius:R,bead}=fitment(front?spec.frontTire:spec.rearTire)
    const r=style===pattern?bead+.008:Math.max(R*Math.max(.73,ratio+.012),bead+.008)
    const key=[width,R].join()
    let assembly=assemblies.get(key)
    for(const side of sides){
      const hub=new THREE.Group()
      hub.name=(front?'Front':'Rear')+(side>0?' right':' left')
      hub.position.set(side*(front?dims.frontX:dims.rearX),R,front?dims.frontZ:dims.rearZ)
      root.add(hub)
      let wheel,caliper
      if(!assembly){
        const g=new WheelGeometry(hd)
        casing(g,R,r,spec.tire??spec.part?.[3]??0)
        const pad=brakes(g,r,chosen(spec.caliper,brake),['star','basket','mesh'].includes(style))
        face(g,r,style,finish,finish!==rim)
        center(g,r,nuts,finish,spec.model)
        wheel=g.mount(hub)
        if(pad)caliper=pad.mesh(hub,new THREE.MeshStandardMaterial({
          vertexColors:true,side:THREE.DoubleSide,metalness:.27,roughness:.245
        }),false)
        assembly={wheel,caliper}
        assemblies.set(key,assembly)
      }else{
        wheel=assembly.wheel.clone()
        hub.add(wheel)
        if(assembly.caliper)hub.add(caliper=assembly.caliper.clone())
      }
      wheel.scale.x=width/.25
      // Turn the left-side wheel round so its embossed lettering isn't mirrored.
      wheel.rotation.order='YXZ'
      wheel.rotation.y=side<0?pi:0
      if(caliper){
        caliper.scale.x=side*width/.25
        if(!front)caliper.rotation.x=pi
      }
      spinning.push({hub,wheel,front,side,R,angle:0})
    }
  }
  return (speed=0,steer=0,dt=0)=>{
    for(const part of spinning){
      const {hub,wheel,front,side,R}=part
      part.angle=(part.angle-speed*dt/R)%tau
      if(front)hub.rotation.y=-steer*.31
      wheel.rotation.x=part.angle*side
    }
  }
}
