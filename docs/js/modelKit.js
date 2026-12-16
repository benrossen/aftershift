// Original compact GT models, in metres. Chassis points along -Z.
// Index the surfaces directly so that all panels of a finish share a draw call.
import * as THREE from './three.module.js';

const pi=Math.PI, tau=2*pi;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
const mix=(a,b,k)=>a+(b-a)*k;
const range=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
const sides=[-1,1];

class Surface {
  constructor(){
    this.positions=[]; this.colors=[]; this.faces=[]; this.palette=new Map();
  }
  point(p,c){
    let color=this.palette.get(c);
    if(!color){color=new THREE.Color(c).toArray();this.palette.set(c,color)}
    this.positions.push(...p); this.colors.push(...color);
  }
  grid(c,us,vs,fn){
    const n=us.length;
    let k=this.positions.length/3;
    for(let j=0;j<vs.length;j++)for(let i=0;i<n;i++,k++){
      this.point(fn(us[i],vs[j]),c);
      if(i*j)this.faces.push(k-n-1,k-n,k, k-n-1,k,k-1);
    }
  }
  // Convex faces and surface-aligned rectangular details.
  face(c,pts){
    let k=this.positions.length/3;
    pts.forEach((p,i)=>{this.point(p,c);if(i>1)this.faces.push(k,k+i-1,k+i)});
  }
  quad(c,fn){this.grid(c,[0,1],[0,1],fn)}
  box(c,x,y,z,w,h,l){
    const at=(u,v,t)=>[x+w*u*.5,y+h*v*.5,z+l*t*.5];
    for(const s of sides){
      this.grid(c,sides,sides,(u,v)=>at(s,u,v));
      this.grid(c,sides,sides,(u,v)=>at(u,s,v));
      this.grid(c,sides,sides,(u,v)=>at(u,v,s));
    }
  }
  mesh(parent,material,cast=true){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.faces);g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);
    m.castShadow=cast;m.receiveShadow=false;
    parent.add(m);
    return m;
  }
}

// Cubic Hermite interpolation through longitudinal styling stations.
function loft(stations){
  const last=stations.length-1;
  return z=>{
    let i=0;
    while(i<last-1 && z>stations[i+1][0]) i++;
    const a=stations[Math.max(0,i-1)],b=stations[i],c=stations[i+1],d=stations[Math.min(last,i+2)];
    const h=c[0]-b[0],t=clamp((z-b[0])/h),m=t*(1-t);
    return b.map((x,k)=>mix(x,c[k],t*t*(3-2*t))+h*m*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-x)/(d[0]-b[0])));
  };
}

const rubber=0x14161a, jet=0x0a0c0f, recess=0x05070a, carbon=0x22272c, trim=0x353b43,
  steel=0x687078, alloy=0xb1b7ba, white=0xffffff, ruby=0x880b11, signal=0xff351d;
const digital=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'];
function raceNumber(surface,n,fn,c){
  const bars={a:[.06,0,.88,.17],d:[.06,.83,.88,.17],g:[.15,.418,.7,.164],
    b:[.72,.08,.28,.4],c:[.72,.5,.28,.42],e:[0,.5,.28,.42],f:[0,.08,.28,.4]};
  String(n).padStart(2,'0').slice(-2).split('').forEach((d,i)=>{
    for(const letter of digital[Number(d)]){
      const [x,y,w,h]=bars[letter];
      surface.quad(c,(u,v)=>fn(.49*i+(x+w*u)*.42+.085*(1-y-h*v),y+h*v));
    }
  });
}
// Die-cut, forward leaning sidewall, suit and helmet insignia. Each
// stroke gets its own conformal quad so the vinyl wraps around curves.
function motif(surface,fn,col=white){
  for(let i=0;i<3;i++)surface.quad(col,(x,y)=>fn(i*.116+.08*x+.128*(1-y),y))
  const map=(x,y)=>fn(.357+.281*x+.077*(1-y),y)
  surface.quad(col,(x,y)=>map((1-y)*.32+.256*x,y))
  surface.quad(col,(x,y)=>map(.54+.206*y+.254*x,y))
  surface.quad(col,(x,y)=>map(.21+x*.53,.55+y*.205))
  const s=(x,y)=>map(x*.954+1.067,y)
  surface.face(col,[s(.13,0),s(1,0),s(1,.218),s(0,.218),s(0,.12)])
  surface.quad(col,(x,y)=>s(x*.285,.215+y*.215))
  surface.quad(col,(x,y)=>s(x,.406+.194*y+.035*x))
  surface.quad(col,(x,y)=>s(.72+x*.28,.591+y*.196))
  surface.face(col,[s(0,.783),s(1,.783),s(1,.875),s(.876,1),s(0,1)])
}

// Block-letter stencils are built directly in the shared trim mesh, so a
// license plate needs neither a font texture nor its own material.
const letters={
 A:['111','101','111','101','101'],F:['111','100','111','100','100'],
 T:['111','010','010','010','010'],E:['111','100','111','100','111'],
 R:['111','101','111','110','101'],S:['111','100','111','001','111'],
 H:['101','101','111','101','101'],I:['1','1','1','1','1']
}
function wordmark(surface,fn,col=white){
  let offset=0
  for(const glyph of 'AFTERSHIFT'){
    const rows=letters[glyph],width=rows[0].length
    for(let i=0;i<5;i++)for(let j=0;j<width;j++){
      if(rows[i][j]==='0')continue
      const x=j
      while(rows[i][j+1]==='1')j++
      surface.quad(col,(u,v)=>fn((offset+mix(x,j+1,u)+.89*(1-(i+v)/5))/38,.138+.724*(i+v)/5))
    }
    offset+=width+1
  }
}

export {Surface,loft,range,mix,clamp,smooth,sides,pi,tau,raceNumber,motif,wordmark,rubber,jet,recess,carbon,trim,steel,alloy,white,ruby,signal}
