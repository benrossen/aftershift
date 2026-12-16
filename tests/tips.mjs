import assert from 'node:assert/strict'
import {Group} from '../docs/js/three.module.js'
import {Surface} from '../docs/js/modelKit.js'
import {classics} from '../docs/js/classics.js'
import {sports} from '../docs/js/sports.js'
import {exotics} from '../docs/js/exotics.js'
import {addExhaust} from '../docs/js/tips.js'
import {catalog} from '../docs/js/catalog.js'

const designers={miata:classics,e30:classics,sti:classics,mustang:sports,supra:sports,c8:sports,gt3rs:exotics,f40:exotics,svj:exotics}
const counts={miata:1,e30:2,sti:1,mustang:4,supra:2,c8:4,gt3rs:2,f40:3,svj:2}
let tested=0
for(const spec of catalog)for(const hd of [true,false]){
  const hard=new Surface()
  const dims=designers[spec.model]({spec,hd,hard,paint:new Surface(),led:new Surface(),red:new Surface(),glass:new Surface()})
  const stock=new Group()
  for(const exhaust of ['stock',undefined])addExhaust(stock,{...spec,exhaust},dims,hd)
  assert.equal(stock.children.length,0)
  const styles=new Set()
  for(const exhaust of ['touring','sport','race','titanium']){
    const root=new Group()
    const mesh=addExhaust(root,{...spec,exhaust},dims,hd,.031)
    assert.equal(root.children.length,1)
    assert.equal(mesh.position.y,-.031)
    const geom=mesh.geometry
    const v=geom.attributes.position
    assert.ok(geom.index.count/3<=(hd?2450:480))
    for(const attr of Object.values(geom.attributes))assert.ok(attr.array.every(Number.isFinite))
    assert.ok(geom.index.array.every(i=>i<v.count))
    const cores=new Map()
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
      assert.ok(y+mesh.position.y>.08 && z<dims.length/2+.17)
      // A stock pipe's central cap is a fan of coincident vertices.
      // The replacement should have its own fan just beyond the old one.
      const key=[x,y,z].join()
      if(!cores.has(key))cores.set(key,{x,y,z,n:0})
      cores.get(key).n++
    }
    const outlets=[...cores.values()].filter(p=>p.n>8)
    assert.equal(outlets.length,counts[spec.model])
    for(const {x,y,z} of outlets){
      let aligned=0
      for(let i=0;i<hard.positions.length;i+=3){
        if(Math.abs(x-hard.positions[i])<.0001&&Math.abs(y-hard.positions[i+1])<.0001
          &&z-hard.positions[i+2]>.025&&z-hard.positions[i+2]<.051)aligned++
      }
      assert.ok(aligned>=8,spec.model+' sleeve does not align with factory outlet')
    }
    geom.computeBoundingBox()
    styles.add(geom.boundingBox.max.z)
    tested++
  }
  assert.equal(styles.size,4)
}
console.log('Exhaust mounting and detail checks passed for '+tested+' configurations.')
