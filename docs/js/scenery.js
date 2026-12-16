// All coordinates are meters. Local frames use x across the facade and z
// behind it, so signs remain readable on either side of a clockwise circuit.
import * as T from './three.module.js';
import { architectureArt, treeArt, turfArt } from './sceneryArt.js';

const {cos,sin,hypot,min,max,abs,floor,PI} = Math;
const clamp = (n,lo,hi) => min(hi,max(lo,n));
const xyz = (x,y,z) => new T.Vector3(x,y,z);
const point = (o,x=0,y=0,z=0) => xyz(o.x+x*o.c+z*o.s,o.y+y,o.z+x*o.s-z*o.c);
function frame(p,h,y=p.y) {
  return {x:p.x,y,z:p.z,c:cos(h),s:sin(h)};
}
function batch(material,scene,name,castShadow=false) {
  const zones = new Map(), colors = new Map();
  function quad(a,b,c,d,tint,uv) {
    const key=floor(a.x/750)+100*floor(a.z/750);
    let bucket=zones.get(key);
    if(!bucket) {
      bucket={p:[],i:[],c:[],t:[]}; zones.set(key,bucket);
    }
    const n = bucket.p.length/3;
    let color = colors.get(tint);
    if(!color) {
      if(tint.isColor) color=tint;
      else {color=new T.Color(tint); colors.set(tint,color);}
    }
    for(const v of [a,b,c,d]) {
      bucket.p.push(v.x,v.y,v.z);
      bucket.c.push(color.r,color.g,color.b);
    }
    const [u,v,U,V]=uv;
    bucket.t.push(u,v,U,v,U,V,u,V);
    bucket.i.push(n,n+1,n+2,n,n+2,n+3);
  }
  function finish() {
    for(const {p,i,c,t} of zones.values()) {
      const g=new T.BufferGeometry();
      g.setIndex(i);
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(c,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(t,2));
      if(!material.isMeshBasicMaterial) g.computeVertexNormals();
      const m=new T.Mesh(g,material);
      m.name=name;
      m.castShadow=castShadow;
      m.receiveShadow=!material.isMeshBasicMaterial;
      scene.add(m);
    }
    zones.clear();
  }
  return {quad,finish};
}

// Grow a shallow digital terrain model around the track. The cap at each vertex
// uses the *lowest* nearby deck, so the overpass never seals the road below it.
function landscape(scene,track,high,random,florida) {
  const {id,width,length,sample}=track, edge=width/2;
  const xs=track.map.map(p=>p[0]),zs=track.map.map(p=>p[1]);
  const margin=260, x0=min(...xs)-margin, z0=min(...zs)-margin;
  const cell=high?12:17;
  const nx=Math.ceil((max(...xs)+margin-x0)/cell)+1,nz=Math.ceil((max(...zs)+margin-z0)/cell)+1;
  const n=nx*nz, height=new Float32Array(n), distance=new Float32Array(n).fill(Infinity);
  const limit=new Float32Array(n).fill(Infinity), grid=new Map();
  const field=florida?0:id==='brands'?14:id==='suzuka'?20:4;
  const bowl=id==='suzuka'?1:id==='brands'?.7:florida?.025:.18;
  const base=new T.Color(florida?'#73964a':id==='brands'?'#617f39':id==='silverstone'?'#7b9145':'#638938');
  const inv=1/cell;
  for(let s=0;s<length;s+=4) {
    const p=sample(s), dx=cos(p.heading), dz=sin(p.heading);
    const bin=floor(p.x/56)+1000*floor(p.z/56);
    if(!grid.has(bin)) grid.set(bin,[]);
    grid.get(bin).push(p);
    const ix=floor((p.x-x0)*inv),iz=floor((p.z-z0)*inv),m=Math.ceil(146*inv);
    const roll=sin(p.bank), slope=Math.tan(p.slope);
    const start=max(0,iz-m),end=min(nz-1,iz+m+1);
    for(let j=start;j<=end;j++) {
      const b=z0+j*cell-p.z;
      for(let i=max(0,ix-m);i<=min(nx-1,ix+m+1);i++){
        const a=x0+i*cell-p.x,k=j*nx+i,d2=a*a+b*b;
        if(d2>22500) continue;
        const lateral=a*dx+b*dz, forward=a*dz-b*dx;
        if(d2<(cell*2+edge)**2&&abs(forward)<cell*1.65&&abs(lateral)<edge+cell*1.6) {
          // Continue the low side of the banking under the road. Clamping
          // this plane too early lets a coarse hillside clip through turn 2.
          const reach=florida ? edge+14.75 : edge+7.5;
          const plane=p.y+slope*forward+Math.tan(p.bank)*clamp(lateral,-reach,reach);
          limit[k]=min(limit[k],plane-(florida?.86:.74));
        }
        if(d2>=distance[k]) continue;
        distance[k]=d2;
        const ramp=clamp(lateral/cos(p.bank),-edge-7.45,edge+7.45);
        height[k]=p.y+slope*clamp(forward,-2,2)+ramp*roll-.75;
      }
    }
  }
  function clear(x,z,r) {
    for(let j=floor((z-r)/56);j<=floor((z+r)/56);j++)
      for(let i=floor((x-r)/56);i<=floor((x+r)/56);i++) {
        const bucket=grid.get(i+j*1000);
        if(bucket) for(const p of bucket) if((x-p.x)**2+(z-p.z)**2<r*r) return false;
      }
    return true;
  }
  const positions=[],uv=[],colors=[],indices=[];
  const lakeX=-155,lakeZ=track.id==='oval'?157:205;
  const lake=(x,z)=>((x-lakeX)/320)**2+((z-lakeZ)/86)**2;
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++) {
    const k=i+j*nx,x=x0+i*cell,z=z0+j*cell;
    const d=Math.sqrt(distance[k]), fade=clamp((d-27)/118,0,1);
    const ridge=field+bowl*(6*sin(z*.048)+11*sin(x*.021)+19*cos(z*.018+x*.011)+7);
    const swell=bowl*(sin(z*.075+x*.041)*2.8+cos(x*.1)*.6)*clamp((d-16)/26,0,1);
    let y=min(limit[k],height[k]*(1-fade)+ridge*fade+swell);
    let value=1.18+sin(x*.055-z*.027)*.07+random()*.1;
    if(florida && lake(x,z)<1.32) {
      y=min(y,-1.18+3*(lake(x,z)-.88));
      if(lake(x,z)<1.12) value*=.72;
    }
    height[k]=y;
    positions.push(x,y,z);uv.push(x*.05,z*.05);
    colors.push(value*base.r,value*base.g,value*base.b);
    if(i+1<nx&&j+1<nz) indices.push(k,k+nx,k+1,k+1,k+nx,k+nx+1);
  }
  // Continue the rim to a distant skyline, with no visible seams at the grid.
  function horizon(a,b) {
    const ix=positions.length/3;
    for(const k of [a,b]){
      const x=positions[k*3],z=positions[k*3+2];
      const y=field+bowl*(85+24*cos(x*.034-z*.01)+17*sin(z*.045)+random()*12);
      positions.push(x+(x-x0-(nx-1)*cell/2)*2,y,z+(z-z0-(nz-1)*cell/2)*2);
      colors.push(.08,.16,.125);uv.push(uv[k*2],uv[k*2+1]);
    }
    indices.push(a,b,ix,ix,b,ix+1);
  }
  for(let i=0;i<nx-1;i++) { horizon(i,i+1); horizon(n-i-1,n-i-2); }
  for(let i=0;i<nz-1;i++) { horizon((i+1)*nx,i*nx); horizon((i+1)*nx-1,(i+2)*nx-1); }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const land=new T.Mesh(g,new T.MeshLambertMaterial({map:turfArt(random),vertexColors:true}));
  land.name='Infield and surrounding hills';land.receiveShadow=true;scene.add(land);
  if(florida) {
    const water=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshPhongMaterial({color:'#5b91a6',shininess:60,specular:'#b9e3f3'}));
    water.scale.set(320,86,1);water.rotation.x=-PI/2;water.position.set(lakeX,-1.18,lakeZ); water.name='Lake Lloyd';scene.add(water);
  }
  function elevation(x,z) {
    const X=clamp((x-x0)/cell,.001,nx-1.001),Z=clamp((z-z0)/cell,.001,nz-1.001);
    const i=floor(X)+nx*floor(Z),t=X-floor(X),u=Z-floor(Z);
    if(t+u<=1) return height[i]*(1-t-u)+t*height[i+1]+u*height[i+nx];
    return height[i+nx+1]*(t+u-1)+(1-t)*height[i+nx]+(1-u)*height[i+1];
  }
  // Bake broad contact shadows into the turf. Small phones can keep trees
  // grounded without rendering every leaf into the dynamic shadow map.
  const tint=g.attributes.color.array, occlusion=new Float32Array(n);
  function shade(x,z,size,strength) {
    const X=(x-x0)/cell, Z=(z-z0)/cell,r=(size+cell*.55)/cell;
    for(let j=max(0,Math.ceil(Z-r));j<=min(nz-1,Z+r);j++) {
      for(let i=max(0,Math.ceil(X-r));i<=min(nx-1,X+r);i++){
        const k=j*nx+i, intensity=strength*(1-((X-i)**2+(Z-j)**2)/(r*r));
        if(intensity<=occlusion[k])continue;
        const ratio=(1-intensity)/(1-occlusion[k]);
        for(let channel=0;channel<3;channel++)tint[k*3+channel]*=ratio;
        occlusion[k]=intensity;
      }
    }
  }
  return {clear,elevation,shade,lake:(x,z)=>florida&&lake(x,z)<1.18};
}

export function buildScenery(scene, track, high=true) {
  const {id,sample,width,length}=track;
  const edge=width/2, florida=id==='oval'||id==='daytona', jp=id==='suzuka', brands=id==='brands', uk=id==='silverstone';
  let state=342419+track.length;
  function random(){state=Math.imul(1664525,state)+1013904223|0; return (state>>>0)/4294967296;}
  const terrain=landscape(scene,track,high,random,florida);
  const title=florida?'DAYTONA':brands?'BRANDS HATCH':jp?'SUZUKA':'SILVERSTONE';
  const {map,tiles}=architectureArt(random,title,florida,high);
  const architecture=batch(new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide}),scene,'Trackside',true);
  const {quad}=architecture;
  const white=0xffffff, silver=0xbfc8ce, steel=0x79868d, metal=0x414c57, charcoal=0x20262c, red=0xe9301e;
  // Lightboxes use a brighter print than structural surfaces to stay
  // legible when backlit.
  const ink=0x17202b, signal=0xff4825, cream=0xfff6e3;
  const accents=florida?[0x1c67a8,0xf0bd3a,0xbc2739]:jp?[0xbd1931,white,0x1b7256]:
    brands?[0xdf2b21,white,0x343640]:[0x0b7962,white,0x193455];
  const bright=new T.Color(1.67,1.61,1.55);
  const reserved=[];
  function protect(o,w,d) {
    reserved.push([o,w,d]);
    if(w>12)for(let x=-w/2;x<=w/2;x+=9) {
      const p=point(o,x,0,2);
      terrain.shade(p.x,p.z,9,.45);
    }
  }
  function occupied(x,z,pad){
    for(const [o,w,d] of reserved){
      const dx=x-o.x, dz=z-o.z;
      if(abs(dx*o.c+dz*o.s)<w/2+pad&&abs(dx*o.s-dz*o.c-d/2)<d/2+pad) return true;
    }
    return false;
  }
  function local(o,l,b,z,w,h,tile,tint=white) {
    quad(point(o,l,b,z),point(o,l+w,b,z),point(o,l+w,b+h,z),point(o,l,b+h,z),tint,tiles[tile]);
  }
  function box(o,x,y,z,w,h,d,tint,face='solid') {
    const a=point(o,x-w/2,y-h/2,z-d/2),b=point(o,x+w/2,y-h/2,z-d/2);
    const c=point(o,x+w/2,y+h/2,z-d/2),e=point(o,x-w/2,y+h/2,z-d/2);
    const f=point(o,x-w/2,y-h/2,z+d/2),g=point(o,x+w/2,y-h/2,z+d/2);
    const j=point(o,x+w/2,y+h/2,z+d/2),k=point(o,x-w/2,y+h/2,z+d/2);
    quad(a,b,c,e,tint,tiles[face]);
    quad(b,g,j,c,tint,tiles.solid);quad(g,f,k,j,tint,tiles.solid);
    quad(f,a,e,k,tint,tiles.solid);quad(e,c,j,k,tint,tiles.solid);quad(b,a,f,g,tint,tiles.solid);
  }
  // A beam may have any tilt. Two intersecting faces keep small, sub-pixel
  // members visible without the vertex cost of extruded tubes.
  function beam(a,b,r,tint) {
    const v=b.clone().sub(a).normalize();
    const u=xyz(0,1,0);
    if(abs(v.y)>.98) u.set(1,0,0);
    u.cross(v).normalize().multiplyScalar(r);
    for(let i=0;i<2;i++) {
      quad(a.clone().sub(u),a.clone().add(u),b.clone().add(u),b.clone().sub(u),tint,tiles.solid);
      u.cross(v);
    }
  }
  function trackside(s,side,offset) {
    const p=sample(s,side*offset);
    const y=sample(s,side*min(edge+7.45,offset)).y;
    return frame(p,p.heading+side*PI/2,y);
  }
  function room(o,w,d) {
    for(let x=-w/2;x<=w/2+.1;x+=w/4) {
      for(let z=0;z<=d+.1;z+=d/3){
        const p=point(o,x,0,z);
        if(!terrain.clear(p.x,p.z,edge+5.4)) return false;
      }
    }
    return true;
  }
  function flag(o,x,y,z,scale=1,banner='flag') {
    const foot=point(o,x,y,z);
    beam(foot,point(o,x,y+4.9*scale,z),.046*scale,silver);
    const width=banner==='nation'?2.64:3;
    const v=t=>point(o,x+t*width*scale,y+(4.8-.27*t+.058*sin(7*t))*scale,z+sin(7*t)*.235*scale);
    for(let i=0;i<4;i++){
      const a=v(i/4),b=v((i+1)/4);
      const [u,t,U,V]=tiles[banner], m=(U-u)/4;
      quad(a.clone().add(xyz(0,-1.23*scale,0)),b.clone().add(xyz(0,-1.23*scale,0)),b,a,bright,[u+i*m,t,u+(i+1)*m,V]);
    }
  }
  // Figures at the lip of a stand create real parallax and a varied
  // skyline in front of the denser, darker rows in the atlas.
  const shirts=[0xeb2c1e,0xcfd9ea,0x213144,0xdaac3a,0x164c74,0xe2ead5,0x5c687a,0x10171e];
  function people(o,start,y,z,count,crew=false){
    for(let j=0;j<count;j++){
      const x=start+j*.68,h=y+random()*.18;
      const shirt=crew?(j%3?signal:ink):shirts[floor(random()*shirts.length)];
      const face=[0xe2a575,0x9e654f,0x75543f,0xc68b6c][floor(random()*4)];
      // Narrow shoulders, jersey, skin, and a cap facing the straight.
      const p=(dx,dy,depth=0)=>point(o,x+dx,h+dy,z+.2*dx-depth);
      const pair=(l,b,r,t,col,depth=0)=>quad(p(l,b,depth),p(r,b,depth),p(r,t,depth),p(l,t,depth),col,tiles.solid);
      if(crew){
        pair(-.155,-.84,-.018,0,ink);pair(.018,-.84,.155,0,ink);
        pair(-.15,-.7,-.018,-.64,cream,.02);pair(.018,-.7,.15,-.64,cream,.02);
      }
      quad(p(-.176,0),p(.176,0),p(.235,.57),p(-.235,.57),shirt,tiles.solid);
      pair(-.099,.57,.099,.75,face);pair(-.127,.75,.108,.827,j%2?ink:shirt);
      if(crew)pair(-.21,.23,.21,.31,cream,.018);
      if(!crew&&random()>.74){
        quad(p(-.19,.42),p(-.108,.48),p(-.31,.89),p(-.381,.85),face,tiles.solid);
      }
    }
  }
  function grandstand(s,side,w,index,main) {
    const o=trackside(s,side,edge+(main?10.8:16));
    const superstand=main&&florida;
    const layers=superstand?3:main&&!brands?2:1;
    const depth=layers*11+4;
    if(!room(o,w+2,depth)) return;
    protect(o,w,depth);
    const left=-w/2,right=w/2;
    const fascia=superstand?[0xa91f2e,0xe1e2e2,0x154885][Math.floor(Math.abs(index)/3)%3]:jp?0xab1a22:metal;
    box(o,0,-.65,depth/2,w,7.2,depth,0x888c8c,'louvers');
    box(o,0,2.65,.12,w,.86,.9,fascia);
    const adIndex=(index*7+(main?0:2))%6;
    if(main||high){
      // Recessed entrances and diagonal plinth braces.
      local(o,-w*.345,.09,-.05,w*.69,2.12,'glass',0xc3cbd0);
      for(const sign of [-1,1]){
        beam(point(o,sign*w*.437,-.6,-.22),point(o,sign*w*.365,2.24,-.22),.25,cream);
        local(o,sign*w*.38-w*.097,2.317,-.352,w*.194,.645,'stripe');
      }
      if(index%2===0)flag(o,w*.231,2.9,.45,.89,index%4?'nation':'flag');
    }
    for(let layer=0;layer<layers;layer++){
      const base=2.96+layer*8.5,front=layer*11;
      const back=front+12;
      const a=point(o,left,base,front),b=point(o,right,base,front);
      const c=point(o,right,base+7.35,back),d=point(o,left,base+7.35,back);
      quad(a,b,c,d,layer===layers-1&&!superstand?0xcdd2d6:white,tiles['crowd'+((layer+index)&1)]);
      if(main&&(!layer||(high&&index%2===0))){
        for(const sign of [-1,1])people(o,sign*w*.241-3.14,base+.22,front+.21,high?11:6);
      }
      quad(a,d,point(o,left,base,back),a,0x7a7d7b,tiles.solid);
      quad(b,b,point(o,right,base,back),c,0x7a7d7b,tiles.solid);
      if (layer+1<layers) {
        box(o,0,base+7.98,back-.38,w,1.36,1.35,fascia);
        const sponsor=(adIndex+layer)%6;
        local(o,-w/2,base+7.305,back-1.083,w,1.335,'glass',0x859199);
        local(o,-w*.123,base+7.35,back-1.113,w*.246,1.24,'ad'+sponsor,bright);
        for(const sign of [-1,1]){
          const x=sign*w*.31;
          local(o,x-2.82,base+7.419,back-1.11,5.64,1.106,'ad'+((sponsor+1)%6));
          beam(point(o,x,base+7.54,back-1.14),point(o,x+sign*1.68,base+8.55,back-1.14),.065,cream);
        }
      }
      if (high||main) {
        beam(point(o,left,base+.67,front),point(o,right,base+.67,front),.046,silver);
        for(let i=-1;i<=1;i++){
          const x=i*(w/2-.35);
          beam(point(o,x,base+.62,front),point(o,x,base+7.95,back),.045,silver);
          beam(point(o,x,base+.65,front),point(o,x,base,front),.066,metal);
        }
      }
    }
    const top=layers*8.5+2.43, rear=layers*11;
    box(o,0,(top+2)/2,rear+1.6,w,top+4,3,metal);
    if(superstand){
      box(o,0,top+1.52,rear+2,w,3.4,7,white,'glass');
      box(o,0,top+3.48,rear+1.7,w+.32,.61,8,silver);
      box(o,0,top+.12,rear-.7,w,.48,2.9,white);
      if(index%3===0)flag(o,0,top+3.76,rear+1,1.35,index%2?'flag':'nation');
      if(index%4===1){
        // Press boxes rise in clusters, interspersed with the light racks.
        box(o,0,top+5.6,rear+2,w*.92,3.57,7.6,cream,'glass');
        box(o,0,top+7.54,rear+1.8,w*.95,.48,8.92,silver);
        local(o,-w*.37,top+4.13,rear-1.84,w*.74,2.92,'home',bright);
        for(const sign of [-1,1]){
          beam(point(o,sign*8,top+7.55,rear+2),point(o,sign*8,top+13.76,rear+2),.095,metal);
          box(o,sign*8,top+12.4,rear+2,5.5,2.34,.53,white,'lights');
        }
      }
      return;
    }
    if(main||index%3!==0){
      const front=jp?1.8:3.6;
      const mid=top+4.5;
      const over=mid+(uk?2.3:1.3);
      quad(point(o,left,over,front),point(o,right,over,front),point(o,right,mid,rear+4),point(o,left,mid,rear+4),0xd7dcdf,tiles.solid);
      box(o,0,over,front,w,.72,.73,white);
      box(o,0,over-.12,front-.427,w,.46,.132,accents[index%3]);
      if(main&&index%2)flag(o,w*.2,over+.35,front,1.28,index%3?'nation':'flag');
      if(main&&high)for(const f of [.25,.52,.75]){
        const at=front+(rear+4-front)*f;
        beam(point(o,left,over+(mid-over)*f-.21,at),point(o,right,over+(mid-over)*f-.21,at),.11,steel);
      }
      for(const x of [left+.25,0,right-.25]) {
        beam(point(o,x,mid,rear+2),point(o,x,over,front),.21,metal);
        beam(point(o,x,mid-4,rear+2),point(o,x,mid+.4,rear*.5),.16,steel);
        if(x!==0) {
          beam(point(o,x,top-1,rear+.7),point(o,x,mid+3.4,rear+.7),.17,metal);
          beam(point(o,x,mid+3.4,rear+.7),point(o,x,over,front),.069,silver);
        }
      }
    }
  }
  function garage(s,side,w,index) {
    const o=trackside(s,side,edge+16.8);
    if(!room(o,w,14)) return;
    protect(o,w,17);
    box(o,0,-.45,7,w,9.4,14,white,'louvers');
    local(o,-w/2,0,-.04,w,4.25,'garage');
    const stripe=accents[(index+1)%3],flavor=index%6;
    // Stack the occupied balconies with darker recesses under the eaves.
    for(const x of [-8.56,-2.86,2.86,8.56]){
      const c=(flavor+(x<0?0:3))%6;
      local(o,x-2.68,3.51,-.111,5.36,.49,'ad'+c,bright);
      if(high||index%2)beam(point(o,x,2.96,-.22),point(o,x,3.99,-2.82),.067,silver);
    }
    box(o,0,4.33,5.45,w,.55,17.3,silver);
    box(o,0,4.81,5.4,w,.55,17.2,index%4===0?red:charcoal);
    box(o,0,6.44,6.7,w,2.76,14.8,white,'glass');
    box(o,0,7.99,6.1,w,.43,16.8,silver);
    box(o,0,7.62,-1.56,w,.28,1.2,0x303b4c);
    box(o,0,5.25,-1.94,w,.26,.66,stripe);
    local(o,-w*.358,4.54,-3.215,w*.716,.54,'stripe',stripe);
    beam(point(o,-w/2,6.1,-2.58),point(o,w/2,6.1,-2.58),.047,cream);
    beam(point(o,-w/2,5.75,-2.58),point(o,w/2,5.75,-2.58),.043,steel);
    if(high||index%3!==1){
      for(let j=-3;j<=3;j++)beam(point(o,j*3.31,5,-2.58),point(o,j*3.31,6.19,-2.58),.048,steel);
      people(o,index%2?1.3:-7.7,5.4,-1.87,6);
    }
    const entry=index%4===1;
    if(entry){
      local(o,-w*.262,5.48,-2.639,w*.524,1.91,'ad'+flavor,bright);
      for(const sign of [-1,1]){
        beam(point(o,sign*5,5.55,-2.58),point(o,sign*5,5,-2.58),.12,metal);
        beam(point(o,sign*5,7.21,-2.58),point(o,sign*5,7.63,-2.12),.1,cream);
      }
    }
    const second=uk||jp||(!brands&&index%6<3);
    if(second) {
      box(o,0,9.5,6.36,w,2.7,14.7,0xd8e2ed,'glass');
      box(o,0,10.92,6.23,w,.47,15.8,white);
    }
    if(uk) {
      const lo=11.1, hi=lo+4.6+4.1*cos(index*PI*.33);
      const tip=point(o,-w/2,hi,-3.3);
      const q=point(o,w/2,lo,-2.9);
      const r=point(o,w/2,lo+.28,14.1);
      const t=point(o,-w/2,lo+.28,14.1);
      quad(tip,q,r,t,0xbac8cc,tiles.solid);
      quad(point(o,-w/2,lo,-2.9),q,q,tip,0x6c8597,tiles.solid);
      quad(t,tip,point(o,-w/2,lo,-2.9),t,0x3f5763,tiles.solid);
      beam(tip,q,.28,white);
    } else {
      const top=second?11.1:8.2;
      if(index%2===0&&!(brands&&index===4))flag(o,0,top,1,1.23,index%4?'flag':'nation');
      if(jp){
        // Folded paired awnings draw the profile of the Suzuka pit terrace.
        const ridge=point(o,0,top+2.52,-3.38);
        const rear=point(o,0,top+1.13,7.2);
        for(const sign of [-1,1]){
          const x=sign*w*.5,r=point(o,x,top+.86,-3.3);
          quad(r,ridge,rear,point(o,x,top+.52,7.2),cream,tiles.solid);
          beam(r,ridge,.15,red);
          beam(r,point(o,sign*w*.44,top,1.3),.111,steel);
        }
      }
      if(brands&&index===4){
        // Elevated timing room watching the drop toward Paddock Hill.
        box(o,0,top+2.31,3.2,13.8,4.59,12,cream,'glass');
        box(o,0,top+4.74,3.2,15,.51,13.5,red);
        local(o,-4.31,top+.38,-2.82,8.62,3.84,'raceCenter',bright);
        flag(o,-1.3,top+5.02,1.7,1.42,'nation');
      }
    }
    for(let i=-1;i<=1;i+=2) {
      const x=i*(w/2-.4);
      box(o,x,2.18,-1.34,.34,4.38,.42,metal);
      box(o,x,6.4,-.81,.34,3.1,.51,silver);
    }
    // A low pit-lane apron runs behind the verge. Its bank follows both ends.
    const front=side*(edge+6.1),back=side*(edge+17);
    const pa=sample(s-side*w/2,front),pb=sample(s+side*w/2,front);
    const pc=sample(s-side*w/2,back),pd=sample(s+side*w/2,back);
    quad(xyz(pb.x,pb.y+.035,pb.z),xyz(pa.x,pa.y+.035,pa.z),xyz(pc.x,o.y+.1,pc.z),xyz(pd.x,o.y+.1,pd.z),0x868887,tiles.solid);
    if(high || index%2===0){
      box(o,0,1.25,-7.6,4.35,2.56,1.54,metal);
      box(o,0,2.03,-7.66,4.43,1.07,1.76,white,'glass');
      box(o,0,2.64,-7.83,4.57,.24,2.26,index%2?red:silver);
      local(o,-1.96,.52,-8.391,3.92,.87,'ad'+flavor,bright);
      if(index%3!==1){
        people(o,2.86,1.09,-7.81,3,true);
        const foot=point(o,2.02,1.8,-8.28);
        beam(foot,point(o,2.02,5.08,-8.28),.056,silver);
        beam(point(o,2.02,5.08,-8.28),point(o,3.61,5.08,-8.28),.093,silver);
        local(o,2.04,4.21,-8.32,1.56,.821,'nation');
      }
    }
  }
  // Ten red LEDs on one draw call. The active columns follow the race
  // clock even when paused, then disappear together when the flag drops.
  function raceLights(o,y) {
    const size=128,canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const c=canvas.getContext('2d'),glow=c.createRadialGradient(64,64,0,64,64,64);
    for(const [d,color] of [[0,'#fff6d7'],[.079,'#ffb175'],[.173,'#ff2810'],
      [.215,'#ff2013'],[.24,'#ff130592'],[.49,'#ff16062f'],[1,'#fe0a0000']])glow.addColorStop(d,color);
    c.fillStyle=glow;c.fillRect(0,0,size,size);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const pos=[],uv=[],idx=[];
    box(o,0,y-.72,-.29,3.87,1.46,.53,0x11161d);
    for(let i=-2;i<=2;i++){
      const x=i*.759;
      box(o,x,y-.71,-.613,.658,1.35,.24,0x05060a);
      for(const row of [.405,1.027]){
        const cy=y-row;
        box(o,x,cy,-.742,.473,.473,.035,0x391816);
        box(o,x,cy+.263,-.889,.566,.04,.329,0x17191f);
        const n=pos.length/3;
        for(const [du,dv] of [[0,0],[1,0],[1,1],[0,1]]){
          const p=point(o,x+(du-.5)*1.98,cy+(dv-.5)*1.98,-1.08);
          pos.push(p.x,p.y,p.z);uv.push(du,dv);
        }
        idx.push(n,n+1,n+2,n,n+2,n+3);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false}));
    m.name='Start signal';m.renderOrder=4;
    scene.add(m);
    scene.userData.startLightCount=n=>{
      m.visible=n>0;g.setDrawRange(0,12*clamp(floor(n),0,5));
    };
    scene.userData.startLightCount(0);
  }
  function gantry(s,home,ad) {
    const p=sample(s),o=frame(p,p.heading);
    const w=width+15;
    const y=(home?5.88:6.57)+abs(sin(p.bank))*edge;
    for(const side of [-1,1]) {
      const x=(w/2-.73)*side;
      // Inclined braces, lower safety plinth, and visible welded lattice.
      const base=min(sample(s,x).y-p.y,terrain.elevation(p.x+x*o.c,p.z+x*o.s)-p.y)-1.7;
      box(o,x,base+(y-base)*.245,0,1.24,(y-base)*.49,2.05,steel,'louvers');
      const low=base+(y-base)*.49;
      for(const u of [-.485,.485])for(const v of [-.755,.755])
        beam(point(o,x+u,low,v),point(o,x+u,y,v),.11,silver);
      for(let i=0;i<5;i++){
        const start=low+(y-low)*i/5,end=low+(y-low)*(i+1)/5;
        const d=(i%2?1:-1)*.485;
        beam(point(o,x-d,start,-.775),point(o,x+d,end,-.775),.08,white);
        beam(point(o,x-side*.485,start,-.71),point(o,x-side*.485,end,.71),.083,steel);
      }
      beam(point(o,x-side*.45,y-2.25,0),point(o,x-side*3.41,y,0),.198,metal);
      beam(point(o,x-side*.46,y-1.84,-.71),point(o,x-side*2.8,y,-.71),.096,silver);
      box(o,x,y-.065,0,1.5,.26,2.08,ink);
    }
    box(o,0,y+1.42,0,w,2.72,1.92,charcoal);
    box(o,0,y+2.86,0,w,.16,2.12,silver);
    box(o,0,y,0,w,.23,2.12,metal);
    if(home){
      local(o,-w*.334,y+.12,-.983,w*.668,2.62,'home',bright);
      for(const side of [-1,1]) {
        const center=side*w*.417;
        box(o,center,y+1.43,-.985,w*.165,2.62,.087,0x171d25);
        local(o,center-w*.081,y+.86,-1.041,w*.162,1.19,'ad0',bright);
        box(o,center,y+.25,-1.037,w*.162,.18,.051,signal);
        box(o,center,y+2.61,-1.037,w*.162,.18,.051,signal);
        flag(o,side*(w/2-2.45),y+2.94,.36,.91,'nation');
        // Cable tray and clustered timing detectors suspended below the bridge.
        box(o,side*w*.234,y-.24,.06,1.09,.41,.87,steel);
        box(o,side*w*.234,y-.28,-.405,.63,.26,.17,ink);
        beam(point(o,side*1.9,y-.29,.64),point(o,side*3.8,y-.02,.64),.052,steel);
      }
      box(o,0,y-.09,-1.008,w,.118,.119,signal);
      raceLights(o,y);
    } else {
      local(o,-w*.25,y+.12,-.98,w*.5,2.62,'ad'+ad);
      for(const side of [-1,1]) local(o,side*w*.375-w*.12,y+.62,-.98,w*.24,1.52,'ad'+((ad+1)%6));
    }
    for(let i=-5;i<5;i++){
      beam(point(o,i*w/10,y+2.98,.66),point(o,(i+1)*w/10,y+2.98,.66),.054,metal);
      beam(point(o,i*w/10,y+2.98,.66),point(o,i*w/10,y+3.91,.66),.04,steel);
    }
    beam(point(o,-w/2,y+3.91,.66),point(o,w/2,y+3.91,.66),.052,metal);
  }
  function tower(s,side) {
    const p=sample(s,side*(edge+13.5));
    const o=frame(p,p.heading+side*.58,sample(s,side*(edge+7)).y);
    if(!room(o,6,4)) return;
    protect(o,6,4);
    box(o,0,11.6,0,3.5,27,3.5,metal);
    box(o,0,15,.05,5.5,15,4.7,white,'tower');
    box(o,0,23.5,.05,5.7,1.97,4.92,white,'ad0');
    box(o,0,24.65,0,5.94,.28,5.1,silver);
    beam(point(o,0,24.81,0),point(o,0,30,0),.073,metal);
  }
  function lamp(s,side,offset,h) {
    const p=sample(s,offset*side), y=terrain.elevation(p.x,p.z);
    if(!terrain.clear(p.x,p.z,edge+5)||occupied(p.x,p.z,1)) return;
    const o=frame(p,p.heading+side*1.08,min(p.y,y));
    beam(point(o,0,-2),point(o,0,h),.176,0x727d81);
    box(o,0,h,0,4.54,2.31,.37,white,'lights');
    box(o,0,h-1.34,0,5.1,.22,.86,metal);
    if(high) {
      beam(point(o,-1.87,h-1.34),point(o,0,h-2.91),.085,metal);
      beam(point(o,1.87,h-1.34),point(o,0,h-2.91),.085,metal);
    }
  }
  function billboard(s,side,index,turn,parallel=false) {
    const p=sample(s,side*(edge+(parallel?8.5:11.5)));
    const o=frame(p,p.heading+side*(parallel?PI/2:.735),sample(s,side*(edge+7.1)).y);
    if(occupied(p.x,p.z,4)||!room(o,10,1)) return;
    protect(o,10,1);
    const y=max(terrain.elevation(p.x,p.z)-o.y+.92,.73);
    for(const x of [-3.3,3.3]) beam(point(o,x,-3,.22),point(o,x,y+1.47,.22),.11,steel);
    const w=turn?7.8:10;
    box(o,0,y+1,.19,w+.17,2.19,.39,metal);
    if(turn){
      const [u,v,U,V]=tiles.chevrons;
      quad(point(o,-w/2,y,-.015),point(o,w/2,y,-.015),point(o,w/2,y+2,-.015),point(o,-w/2,y+2,-.015),white,side<0?[u,v,U,V]:[U,v,u,V]);
    }else local(o,-w/2,y,-.015,w,2,'ad'+index);
  }
  function broadcastAirship() {
    // A ribbed envelope catches a narrow amber rim. Its
    // position is fixed above the infield, so the banks reveal both sides.
    const p=sample(0),o=frame({x:p.x+338,z:p.z-62,y:76},p.heading-.19);
    const segments=high?30:18;
    const shape=(t,a)=>{
      const r=Math.sqrt(max(0,1-t*t))*(1-.22*t)*10.8;
      return point(o,t*38,r*sin(a),-r*cos(a));
    };
    for(let i=0;i<segments;i++){
      const a=i*2*PI/segments,b=(i+1)*2*PI/segments;
      const color=sin(a)<-.56?ink:sin(a)>.66?cream:signal;
      for(let j=0;j<22;j++){
        const u=-cos(j*PI/22),v=-cos((j+1)*PI/22);
        quad(shape(u,a),shape(v,a),shape(v,b),shape(u,b),color,tiles.solid);
      }
    }
    for(const side of [-1,1]){
      const fin=(x,t)=>point(o,x,side*t,0);
      quad(fin(20,5),fin(28,13.6),fin(37.8,13.6),fin(35,1.5),ink,tiles.solid);
      quad(fin(35,1.5),fin(37.8,13.6),fin(39,13.6),fin(38,0),cream,tiles.solid);
      quad(point(o,21,0,side*4),point(o,29,0,side*14.3),
        point(o,37,0,side*14.3),point(o,34,0,0),ink,tiles.solid);
      const [u,v,U,V]=tiles.ad0;
      for(let j=0;j<8;j++){
        const x=-.71+j*.146;
        const at=(t,angle)=>shape(t,(side===1?0:PI)+angle*side);
        // Float the printed transfer a few centimetres off the gas bag.
        const label=(t,angle)=>at(t,angle).add(xyz(-o.s*side*.37,0,o.c*side*.37));
        const start=side===1?j:8-j,step=(U-u)/8;
        quad(label(x,-.3),label(x+.146,-.3),label(x+.146,.32),label(x,.32),bright,
          [u+start*step,v,u+(start+side)*step,V]);
      }
    }
    box(o,-8,-11.76,0,11.7,2.07,4.52,steel);
    box(o,-8,-11.92,0,11.84,1.09,4.58,ink);
  }
  function marshals(s,side){
    const o=trackside(s,side,edge+9.6);
    if(occupied(o.x,o.z,4.1)||!room(o,6.1,4.5))return;
    protect(o,5.8,4.3);
    o.y=max(o.y,terrain.elevation(o.x,o.z));
    box(o,0,-.44,1.7,4.81,3.2,3.27,metal,'louvers');
    box(o,0,1.21,1.69,5.17,.23,3.56,cream);
    box(o,0,3.67,1.55,5.45,.22,4.02,signal);
    for(const side of [-1,1])for(const end of [.23,3.14])
      beam(point(o,side*2.33,1.27,end),point(o,side*2.33,3.56,end),.071,silver);
    people(o,-1.05,2.16,.62,3,true);
    beam(point(o,-2.35,2.17,.08),point(o,2.35,2.17,.08),.049,silver);
    flag(o,1.91,3.71,.58,.77,'nation');
    box(o,0,1.69,.12,4.88,.78,.24,ink);
    local(o,-2.22,1.33,-.04,4.44,.72,'ad0',bright);
  }
  function wheel() {
    const p=sample(-70,-144);
    const o=frame(p,p.heading-1.02,terrain.elevation(p.x,p.z));
    const radius=39,h=47;
    protect(o,82,10);
    const rim=(i,r,z)=>point(o,r*sin(2*PI*i/36),h+r*cos(2*PI*i/36),z);
    for(const z of [-2,2]) {
      for(const side of [-1,1]) beam(point(o,side*15,-6,z*6),point(o,0,h,z),.98,white);
      for(let i=0;i<36;i++) {
        beam(rim(i,radius,z),rim(i+1,radius,z),.46,red);
        beam(rim(i,radius-3,z),rim(i+1,radius-3,z),.26,white);
        beam(rim(i,radius,z),rim(i+1,radius-3,z),.26,white);
        beam(rim(i,radius,z),point(o,0,h,z),.135,white);
      }
    }
    for(let i=0;i<36;i++){
      const a=i*2*PI/36,x=radius*sin(a),y=h+radius*cos(a)-1.75;
      const color=[0xe52526,0xffb434,0x1175bb,0xeb2629][(i>>2)%4];
      box(o,x,y,0,2.82,2.52,3.24,color);
      box(o,x,y+.29,0,2.9,1.25,3.3,0x304959);
      beam(rim(i,radius,-2),rim(i,radius,2),.19,metal);
    }
    box(o,0,h,0,5.5,5.5,6,red);
    box(o,0,1,0,27,5,9,silver);
  }
  // Main straight, timing and scoring, pits, and spectator areas.
  const pitSide=florida?-1:1;
  const count=florida?31:brands?7:jp?13:10;
  const pitch=florida?31:brands?27:29;
  for(let i=0;i<count;i++) {
    const s=(i-(count-1)/2)*pitch;
    grandstand(s,-pitSide,pitch+(florida&&abs(s)<206?1.12:.04),i,true);
  }
  const pits=florida?20:brands?7:13;
  for(let i=0;i<pits;i++) garage((i-pits/2)*23,pitSide,23.05,i);
  const stands = florida?(id==='oval'?[[1750,1,4],[2310,1,3]]:[[670,-1,3],[1280,-1,3],[3260,1,4],[4070,1,3]]):
    brands?[[185,-1,3],[1120,-1,3],[3640,-1,3]]:
    jp?[[350,-1,5],[598,-1,3],[1070,-1,4],[1350,-1,3],[2600,1,3],[5275,-1,4]]:
    [[251,-1,3],[647,-1,3],[1820,1,3],[2210,-1,3],[2440,-1,3],[2900,-1,4],[3760,-1,3],[4800,-1,3],[5340,-1,3]];
  for(const [at,side,n] of stands) for(let i=0;i<n;i++) grandstand(at+(i-(n-1)/2)*28,side,28.05,i,false);
  // Leave the line clear to both cameras and keep the banked wall away
  // from the support when drivers run out to the apron.
  gantry(6,true);
  const bridges=jp?[1880,3474,5065]:uk?[1390,2730,4390]:brands?[1541]:id==='daytona'?[1110,3350]:[2030];
  for(let i=0;i<bridges.length;i++) gantry(bridges[i],false,(i*2+1)%6);
  tower(florida?327:brands?138:211,pitSide);
  if(jp) wheel();
  // Secondary buildings and team hospitality awnings behind pit lane.
  for(let i=-6;i<=6;i++){
    const o=trackside(i*28,pitSide,edge+43);
    if(!room(o,25,24)||occupied(o.x,o.z,3)||terrain.lake(o.x,o.z)) continue;
    protect(o,26,24);
    o.y=terrain.elevation(o.x,o.z);
    if(i%3===0) {
      const roof=florida?11+random()*8:6+random()*5;
      box(o,0,roof/2-1,8,22,roof+2,15,silver,'louvers');
      local(o,-11,roof-3,.45,22,2.75,'glass');
      box(o,0,roof,8,23,.55,16,metal);
      flag(o,0,roof+.25,2,1.17);
    }else{
      for(let j=-1;j<=1;j++){
        const x=j*8;
        box(o,x,.62,5,7.63,5.3,8.1,0xdde1dc,'garage');
        const peak=point(o,x,5.95,5);
        for(let k=0;k<4;k++) {
          const v=t=>point(o,x+5.64*sin(t*PI/2+PI/4),3.25,5+5.64*cos(t*PI/2+PI/4));
          quad(v(k),v(k+1),peak,peak,white,tiles.solid);
        }
      }
    }
  }
  if(florida) {
    // Infield control room and hotel silhouettes on the far skyline.
    const o=trackside(-38,-1,114);
    o.y=terrain.elevation(o.x,o.z);
    protect(o,48,30);
    box(o,0,9,15,30,22,22,0x9c9d98,'louvers');
    for(let i=0;i<3;i++) {
      box(o,0,21+i*4.1,15,38+i,4.2,25+i,white,'glass');
      box(o,0,23+i*4.1,15,39+i,.48,26+i,silver);
    }
    box(o,0,33.18,15,42,3,29,white,'home');
    flag(o,-1.4,34.8,15,2.2,'nation');
    broadcastAirship();
    for(let i=0;i<22;i++) {
      const p=sample(480+(length-960)*i/22,130+random()*70);
      if(!terrain.clear(p.x,p.z,90)||terrain.lake(p.x,p.z)) continue;
      const f=frame(p,p.heading+1.51,terrain.elevation(p.x,p.z));
      const h=6+random()*23;
      box(f,0,h*.5-2,0,43,h+4,17,0xbfc4c4,'louvers');
      for(let j=4;j<h-2;j+=3.1) local(f,-21,j,-8.52,42,1.85,'glass',0xabbdc5);
    }
  }
  for(let s=37;s<length;s+=florida?63:125) {
    const side=florida?1:(sample(s).curvature>.001?-1:1);
    lamp(s,side,edge+(min(s,length-s)<(florida?510:219)?(florida?57:45):9.8),florida?25:16.5);
  }
  // Direction boards on the outside of bends. In corners where the road
  // folds back on itself, keep both faces and supports well off either path.
  let last=-200;
  for(let s=190;s<length-155;s+=16) {
    const p=sample(s), k=p.curvature;
    if(abs(k)>.0084&&s-last>82){
      billboard(s,k>0?-1:1,0,true);last=s;
    }
  }
  for(let s=236;s<length-170;s+=florida?86:109){
    const side=sample(s).curvature>0?-1:1,ad=floor(random()*6);
    const count=random()<.48?1:high?3:2;
    for(let i=0;i<count;i++) billboard(s+i*10.72,side,ad,false,count>1);
  }
  for(let s=florida?329:193;s<length-171;s+=345){
    marshals(s,sample(s).curvature>0?-1:1);
  }
  architecture.finish();

  // Align the inexpensive baked shade with the sun used by the renderer.
  // Use a short, soft tail so the shading cannot reach through a hillside.
  const sunHeading=sample(0).heading+(brands?.42:uk?-.37:jp?.33:-.47);
  const shadowX=-sin(sunHeading),shadowZ=cos(sunHeading);
  const trees=batch(new T.MeshBasicMaterial({map:treeArt(random),side:T.DoubleSide,vertexColors:true,alphaTest:.39}),scene,'Woodland');
  function plant(x,z,height,kind) {
    if(terrain.lake(x,z)||occupied(x,z,4.65)||!terrain.clear(x,z,edge+12+height*.23)) return;
    terrain.shade(x,z,height*.37,kind===3?.32:.58);
    terrain.shade(x+height*shadowX,z+height*shadowZ,height*.48,kind===3?.26:.48);
    const y=terrain.elevation(x,z)-(height<7.4?height*.255:.52),angle=random()*PI;
    const scale=.75+random()*.46;
    const tint=new T.Color(scale*1.09,scale*.985,scale*(.87+random()*.2));
    const w=height*(kind===3?.85:kind===2?.61:height<7.4?1.42:1.02);
    const uv=[(kind+.014)*.25,.01,(kind+.986)*.25,.99];
    for(let i=0;i<2;i++) {
      const h=angle+i*PI/2, a=cos(h)*w*.5,b=sin(h)*w*.5;
      trees.quad(xyz(x-a,y,z-b),xyz(x+a,y,z+b),xyz(x+a,y+height,z+b),xyz(x-a,y+height,z-b),tint,uv);
    }
  }
  const rows=brands?7:jp?6:uk?4:3;
  for(let side=-1;side<=1;side+=2) for(let row=0;row<rows;row++){
    const palm=florida&&row===0;
    const step=(palm?35:florida?17:uk?14:brands?7:9)*(high?1:1.56);
    for(let s=0;s<length;s+=step*(.55+random()*.9)){
      if(min(s,length-s)<(florida?485:211)&&row<2)continue;
      if(!brands&&sin(s*.019+row*.41)*cos(s*.0091)>(uk?.16:.43))continue;
      const d=palm?23+random()*16:brands?22+row*16+random()*16:jp?31+row*23+random()*20:uk?49+row*33+random()*28:68+row*30+random()*30;
      const p=sample(s,side*d);
      const h=(palm?13:florida?8:11)+random()*(florida?7:12)+row*(brands?1.2:.5);
      const kind=palm?3:random()<(jp?.48:florida?0:.09)?2:floor(random()*2);
      plant(p.x,p.z,h,kind);
    }
  }
  // Trees crossing the skyline beside the pit buildings are an early
  // cue that the race is in Florida before the first banked turn.
  if(florida){
    for(let s=-305;s<450;s+=23+random()*8){
      const p=sample(s,-(43+random()*3));
      plant(p.x,p.z,16+random()*7,3);
    }
    for(let s=525;s<length-525;s+=142){
      for(let j=0;j<(high?4:2);j++){
        const p=sample(s+j*7.5,-(31+random()*12));
        plant(p.x,p.z,12+random()*6,3);
      }
    }
  }
  // Small shrubs break up the long band of unbroken grass at the edge
  // of wooded circuits. Flatten the crossed crowns into low hedgerows.
  if(!florida){
    for(const side of [-1,1])for(let s=220;s<length-235;s+=brands?14:22){
      if(sin(s*.026+side*1.5)>(brands?.52:.06))continue;
      for(let j=0;j<(high?3:2);j++){
        const p=sample(s+j*3,side*(edge+15.5+random()*5));
        plant(p.x,p.z,3.4+random()*3.9,j%2);
      }
    }
  }
  trees.finish();
}
