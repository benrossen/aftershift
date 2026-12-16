import {MeshStandardMaterial,DoubleSide,Color} from './three.module.js'
import {Surface,range,mix,tau,smooth} from './modelKit.js'

// Centres of the stock outlet lips, in local metres (x, y, z, radius).
// The quad exhausts follow the original bumper sweep. The F40 retains
// its smaller, central wastegate outlet and the C8 its squared tips.
const both=(...ports)=>ports.flatMap(([x,...rest])=>[[-x,...rest],[x,...rest]])
const ports={
  miata:[[.445,.206,2.061,.046]],
  e30:[[-.484,.228,2.246,.044],[-.387,.228,2.246,.044]],
  sti:[[-.511,.239,2.281,.078]],
  supra:both([.535,.278,2.136,.087]),
  mustang:both([.558,.265,2.36782,.061],[.694,.265,2.34794,.061]),
  c8:both([.576,.24,2.25535,.061],[.709,.24,2.22641,.061]),
  gt3rs:both([.101,.275,2.281,.084]),
  f40:[[0,.202,2.178,.046],...both([.128,.202,2.178,.061])],
  svj:both([.294,.49,2.47,.095])
}
const styles={
  touring:{scale:1.045,extension:.042,angle:.03,lip:.807,edge:0xf3f5f4,metal:0xc8cdd2},
  sport:{scale:1.12,extension:.065,angle:.16,lip:.835,edge:0xd3dae2,metal:0x464a51},
  race:{scale:1.21,extension:.074,angle:.23,lip:.88,edge:0xbec8d1,metal:0x797f85},
  titanium:{scale:1.17,extension:.071,angle:.12,lip:.855,edge:0x91e2ff,metal:0x5078fc}
}

// One draw call per upgraded car. Each circumferential band shares
// vertices around the barrel but has separate normals on its bevels.
export function addExhaust(root,spec,dims,detailed,drop=0){
  const style=styles[spec.exhaust],outlets=ports[spec.model]
  if(!style||!outlets)return
  const race=spec.exhaust==='race',titanium=spec.exhaust==='titanium',sport=spec.exhaust==='sport'
  const g=new Surface(),steps=detailed?24:10,angles=range(steps,0,tau)
  const square=spec.model==='c8',swept=square||spec.model==='mustang'||spec.model==='supra'
  const profile=n=>square?Math.sign(n)*Math.abs(n)**.63:n
  for(const [x,y,z,r] of outlets){
    // Leave a gap between paired sleeves even on the narrow E30 and C8.
    const clearance=Math.min(...outlets.filter(o=>o[0]!==x).map(o=>(Math.abs(o[0]-x)-.004)/(o[3]+r)))
    const rx=r*Math.min(style.scale,clearance),ry=r*style.scale
    const {extension,lip,edge,metal}=style
    const at=(a,rad,depth)=>{
      const u=profile(Math.cos(a)),v=profile(Math.sin(a))
      const bevel=v*rad*style.angle*ry*smooth(.006,extension,depth)
      const rake=swept?-.01*Math.sign(x)*u*rad:0
      return [x+u*rad*rx,y+v*rad*ry,z+depth+bevel+rake]
    }
    function band(color,r0,r1,z0,z1,endColor=color){
      const first=g.colors.length
      g.grid(color,angles,[0,1],(a,v)=>at(a,mix(r0,r1,v),mix(z0,z1,v)))
      if(color!==endColor){
        const end=new Color(endColor)
        for(let i=first+3*angles.length;i<g.colors.length;i+=3)end.toArray(g.colors,i)
      }
    }
    const rim=extension-.006
    band(0x35393c,.97,.995,-.087,-.034)
    if(titanium&&detailed){
      // Heat tint, graduated from straw to violet and cobalt at the rim.
      const heat=[0xbcc2c9,0xe8b063,0xa05b87,0x572bbc,0x2148f8,0x348bff]
      for(let i=1;i<heat.length;i++)band(heat[i-1],1,1,mix(-.034,rim,(i-1)/5),mix(-.034,rim,i/5),heat[i])
    }else{
      band(metal,1,1,-.034,rim)
    }
    if(detailed&&(sport||race)){
      const ring=sport?0xd0a265:0xe34520
      band(ring,1.013,1.013,rim-.019,rim-.012)
      band(0x24282d,1.01,1.01,rim-.009,rim-.006)
    }
    band(edge,1,.967,rim,extension)
    band(edge,.967,lip,extension,extension-.001)
    band(titanium?0x334bb2:0x454951,lip,lip-.05,extension-.001,.012,0x0e1013)
    band(0x030406,lip-.05,0,.012,.011)
    if(detailed&&race){
      // Small dark slots in the inner race baffle.
      for(let i=0;i<14;i++)g.quad(0x06070a,(u,v)=>at(tau*(i+.53*u)/14,lip-.025+.017*v,mix(extension-.024,extension-.009,v)))
    }
  }
  const tips=g.mesh(root,new MeshStandardMaterial({
    vertexColors:true,side:DoubleSide,metalness:titanium?.62:.72,roughness:race?.36:.25
  }),false)
  tips.name='Exhaust tips'
  tips.position.y=-drop
  return tips
}
