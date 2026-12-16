// Interior locations in the vehicle frame in metres. Low-slung exotics
// have a lower hip point to keep the driver's helmet clear of the roof.
import {mix,range,jet,rubber,recess,carbon,trim,steel,alloy,signal,sides,pi,tau} from './modelKit.js'

// Seat offset, H-point height, fore/aft position, vertical scale
const seats={
  'original-coupe':[.354,.399,.208,.988],
  'original-muscle':[.368,.445,.207,1],
  'original-gt':[.353,.355,.181,.986],
  'original-hyper':[.337,.289,.151,.947],
  miata:[.336,.394,.184,.978],
  e30:[.34,.447,.191,1],
  sti:[.348,.467,.12,1.038],
  mustang:[.38,.483,.175,1.01],
  supra:[.358,.392,.207,.987],
  c8:[.352,.336,-.129,.985],
  gt3rs:[.344,.402,.088,.982],
  f40:[.341,.291,.038,.943],
  svj:[.328,.29,.004,.945]
}
export function seatPosition(model){return seats[model]||seats['original-gt']}

// Complete the upper body skin around the windows, leaving a real opening
// for the seats and the driver's hands. Cowl and parcel shelf are black.
export function cabinDeck({model,s,paint,hard,color,cuts,rings,deck,start,finish,waist}){
  const [,hip,z]=seatPosition(model)
  const front=Math.max(start+.104,z-.565),rear=Math.min(finish-.07,z+.46)
  const sill=Math.min(waist-.025,.796)
  const between=(list,a,b)=>[a,...list.filter(n=>n>a&&n<b),b]
  const crown=(u,t)=>deck(s*u,t)
  for(const [a,b] of [[rings[0],start],[finish,rings.at(-1)]])
    paint.grid(color,cuts,between(rings,a,b),crown)
  const span=between(rings,start,finish)
  paint.grid(color,between(cuts,waist,1),span,crown)
  hard.grid(rubber,between(cuts,sill,waist),span,crown)
  const half=between(cuts,0,sill),depth=Math.max(hip-.22,.17)
  for(const [a,b] of [[start,front],[rear,finish]]){
    hard.grid(jet,half,between(rings,a,b),crown)
  }
  const well=between(rings,front,rear)
  const lining=(t,z,u)=>{
    const [x,y]=crown(t,z)
    return [x,mix(y,depth,u),z]
  }
  hard.grid(rubber,[0,.18,1],well,(u,z)=>lining(sill,z,u))
  for(const z of [front,rear])hard.grid(carbon,half,[0,1],(t,u)=>lining(t,z,u))
  hard.grid(recess,[0,sill],well,(t,z)=>lining(t,z,1))
}

export function furnishCabin(hard,model,hd,accent=0x9b2320){
  if(model==='miata')return // Open cockpit and low seat backs are in classics.
  const [x,h,z,scale]=seatPosition(model)
  const shell=range(hd?12:5,-1,1)
  const face=hd?[0,.31,.51,.7,.77,.82,.94,1]:[0,.62,.79,1]
  for(const s of sides){
    // Bucket bolsters with upper shoulder wings and an integral headrest.
    const bolster=(t,v,gap=0)=>{
      const w=.211+.042*Math.sin(v*3.37)-.082*Math.min(1,Math.max(0,(v-.699)*9))
      const r=.149+.146*v-.113*t*t*(1-.56*v)
      return [s*x+t*w,h+scale*(.618*v+.041*(1-t*t)*v),z+r+gap]
    }
    hard.grid(rubber,shell,face,bolster)
    hard.grid(rubber,shell,face,(t,v)=>bolster(t,v,.048))
    for(const e of sides)hard.grid(carbon,[0,.048],face,(g,v)=>bolster(e,v,g))
    hard.grid(carbon,shell,[0,.048],(t,g)=>bolster(t,1,g))
    if(hd){
      hard.grid(carbon,range(8,-.7,.7),[.098,.39,.685],(t,v)=>bolster(t,v,-.009))
      hard.grid(trim,range(8,-.79,.79),[.831,.879,.97],(t,v)=>bolster(t,v,-.008))
      for(const e of sides){
        // Stitched seat backs and harness slots are visible through the hatch.
        hard.grid(accent,[.729,.782],face,(t,v)=>bolster(t*e,v,.054))
        hard.grid(carbon,[.171,.594],[.567,.698],(t,v)=>bolster(t*e,v,.053))
        hard.grid(jet,[.204,.567],[.585,.683],(t,v)=>bolster(t*e,v,.06))
        hard.grid(trim,[.81,.848],face,(t,v)=>bolster(t*e,v,-.006))
        hard.grid(jet,[.199,.566],[.567,.638],(t,v)=>bolster(t*e,v,-.015))
      }
      hard.box(jet,s*x,h-.064,z-.012,.424,.13,.488)
    }
  }
  if(!hd)return
  hard.box(jet,0,h+.09,z-.045,.194,.219,.835)
  hard.box(trim,0,h+.197,z+.079,.165,.062,.292)
  hard.box(steel,0,h+.26,z-.23,.02,.117,.02)
  hard.box(rubber,0,h+.324,z-.23,.06,.053,.056)
  const cowl=z-.469,top=h+.382
  hard.box(carbon,0,top-.125,cowl-.058,1.31,.237,.161)
  const arc=range(15,-pi/2,pi/2)
  hard.grid(jet,arc,[0,.198],(a,u)=>[-x+.203*Math.sin(a),top+.079*Math.cos(a),cowl-u])
  hard.grid(rubber,arc,[0,1],(a,r)=>[-x+.203*r*Math.sin(a),top+.079*r*Math.cos(a),cowl+.002])
  for(let i=-1;i<=1;i++){
    const cx=-x+i*.106
    hard.grid(steel,range(13,0,tau),[.04,.045],(a,r)=>[cx+r*Math.sin(a),top+r*Math.cos(a),cowl+.025])
    hard.grid(signal,[0,.027],[0,.005],(u,v)=>[cx-.31*u,top+u+v,cowl+.026])
  }
}

// Low-profile intake plenums beneath the C8 and F40 rear windows. Keep the
// runners just above the existing parcel shelf and follow its rake so the
// window still clears them at the back. No extra draw call.
export function engineBay(hard,corvette,hd,deck,roof,spec){
  const start=corvette?.524:.703,finish=corvette?1.474:1.521
  const sections=range(hd?16:5,start,finish)
  const bank=(x,z,h)=>{
    const base=deck(0,z)[1]
    const roofY=roof(x*2,z)[1]
    return [x,mix(base+.019,roofY-.021,h),z]
  }
  const cover=spec.engine==='v12'?0xc3cbd1:corvette?0xcc2613:0xc92116
  hard.grid(recess,range(hd?10:4,-.339,.339),sections,(x,z)=>bank(x,z,.12))
  hard.grid(carbon,range(5,-.132,.132),sections,(x,z)=>bank(x,z,.459))
  for(const s of sides){
    const cowl=(w,z,h=0)=>bank(s*w,z,h)
    hard.grid(cover,[.153,.172,.228,.264,.278],sections,(x,z)=>cowl(x,z,.56-.135*Math.abs((x-.216)/.061)))
    for(const x of [.153,.278])hard.grid(carbon,[.082,.434],sections,(y,z)=>cowl(x,z,y))
    if(!hd)continue
    for(const x of [.181,.196,.247])hard.grid(alloy,[x,x+.005],sections,(k,z)=>cowl(k,z,.59-.135*Math.abs((k-.216)/.061)))
    const count=spec.engine==='v12'?6:spec.engine==='i6'?3:4
    const step=(finish-start-.143)/count
    for(let i=0;i<count;i++){
      const z=start+.072+step*(i+.5)
      hard.grid(corvette?trim:steel,range(8,0,pi),range(8), (t,u)=>{
        const p=cowl(.009+.146*u,z+.043*Math.cos(t)-.024*u,.46+.126*Math.sin(t)+.16*Math.sin(u*pi))
        return p
      })
      hard.grid(alloy,[.216,.227],[z,z+.013],(x,v)=>cowl(x,v,.582))
    }
    for(const z of [start+.09,finish-.13]){
      hard.grid(trim,[.062,.316],[z,z+.023],(x,v)=>cowl(x,v,.79))
      hard.grid(steel,[.068,.313],[z,z+.006],(x,v)=>cowl(x,v,.81))
    }
  }
}
