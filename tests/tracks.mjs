import assert from 'node:assert/strict'
import { tracks } from '../docs/js/tracks.js'

const {abs,cos,hypot,PI,sin} = Math
const near = (a,b,tol) => assert.ok(abs(a-b) < tol,`${a} should be within ${tol} of ${b}`)
const planar = (p,q) => hypot(q.x-p.x, q.z-p.z)
const winding = { oval:-1, daytona:-1, silverstone:1, brands:1, suzuka:0 }
assert.deepEqual(tracks.map(t=>t.id),Object.keys(winding))

for(const t of tracks){
  const { sample, length, width } = t
  let turns=0, distance=0
  const points=[]
  // Sample every meter, including the seam and the approaches to curved segments.
  for(let s=0;s<length;s++){
    const a=sample(s), b=sample(s+1), c=sample(s,width/2)
    const dx=c.x-a.x, dy=c.y-a.y, dz=c.z-a.z
    near(hypot(dx,dy,dz),width/2,.00001)
    near(dx*sin(a.heading)-dz*cos(a.heading),0,.00001)
    near(dy,width/2*sin(a.bank),.00001)
    near(planar(a,b),1,.001)
    near((b.x-a.x)*sin(a.heading)-(b.z-a.z)*cos(a.heading),1,.002)
    assert.ok(abs(a.curvature)<1/23)
    assert.ok(abs(a.slope)<.14)
    assert.ok(abs(a.bank-b.bank)<.006)
    distance+=planar(a,b)
    turns+=a.curvature
    if(s%5===0) points.push({s,...a})
    if(s%37===0) assert.deepEqual(sample(s-3*length),sample(s))
  }
  near(turns/(2*PI),winding[t.id],.001)
  near(distance,length,.2)
  near(planar(sample(-Number.EPSILON),sample(0)),0,.001)
  // Separated pieces of road may only overlap at the bridge.
  for(let i=0;i<points.length;i++){
    const a=points[i]
    for(let j=i+11;j<points.length;j++){
      const b=points[j]
      if(length+a.s-b.s<50||planar(a,b)>width+10) continue
      assert.ok(t.bridge)
      assert.ok(abs(a.s-t.bridge.under)<55 && abs(b.s-t.bridge.over)<55)
      assert.ok(b.y-a.y>9)
    }
  }
  if(t.bridge) {
    const a=sample(t.bridge.under),b=sample(t.bridge.over)
    near(planar(a,b),0,.2)
    assert.ok(b.y-a.y>10)
  }
  if(t.ovalSections) {
    near(sample(0).bank*180/PI,18,.05)
    near(sample(-1050).bank*180/PI,31,.05)
  }
  console.log(t.id+' passed')
}
