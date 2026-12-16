// Run with node tests/models.mjs. No DOM or graphics context required.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Box3,Vector3,Raycaster} from '../docs/js/three.module.js'
import {catalog,manufacture,migrate} from '../docs/js/catalog.js'
import {createCar} from '../docs/js/car.js'

const variants=[
  {livery:'twin',finish:'metallic',wing:'race',rims:'mesh',springs:'race',tint:'bronze'},
  {livery:'center',finish:'satin',wing:'none',rims:'turbine',springs:'sport',tint:'smoke'},
  {livery:'offset',finish:'matte',wing:'lip',rims:'five',tint:'ice'},
  {livery:'sides',finish:'gloss',wing:'race',rims:'split'},
]
const fingerprint=mesh=>createHash('sha256').update(mesh.geometry.attributes.position.array).digest('hex')
let models=0
function inspect(spec,hd){
  const tag=[spec.model||spec.body,hd?'player':'AI',spec.livery,spec.wing,spec.rims].join(' ')
  const check=(ok,msg)=>assert.ok(ok,tag+' / '+msg)
  const root=createCar(spec,hd)
  const {dims,update}=root.userData
  const bounds=new Box3(),unique=new Set()
  const hubs=root.children.filter(o=>o.isGroup&&o.name!=='Driver')
  const body=root.children.filter(o=>o.isMesh&&(!o.material.transparent||o.name==='Glazing'))
  const [paint]=body
  check(body.length>=5 && hubs.length===4,'body, lighting and four hubs')
  check(paint.material.isMeshStandardMaterial,'paint material')
  root.updateMatrixWorld()
  let triangles=0
  root.traverse(mesh=>{
    if(!mesh.isMesh)return
    const g=mesh.geometry
    // Ignore the ground shadow for the physical dimensions.
    if(!mesh.material.transparent)bounds.union(new Box3().setFromObject(mesh))
    triangles+=g.index.count/3
    if(unique.has(g))return
    unique.add(g)
    const vertices=g.attributes.position.count
    check(vertices>0&&g.index.count>0&&g.index.count%3===0,'nonempty triangle mesh')
    for(const [key,a] of Object.entries(g.attributes)){
      check(a.count===vertices&&a.array.every(Number.isFinite),'invalid '+key+' attribute')
    }
    check(g.index.array.every(id=>id>=0&&id<vertices),'index out of bounds')
  })
  const size=bounds.getSize(new Vector3())
  check(Math.abs(bounds.min.y)<.015 && size.y>1 && size.y<1.8,'ride height')
  check(size.x>1.55&&size.x<2.52&&size.z>3.7&&size.z<5.3,'overall scale')
  {
    const window=root.getObjectByName('Glazing'),driver=root.getObjectByName('Driver')
    check(window.material.opacity<1&&window.material.transparent,'translucent glass')
    check(driver&&driver.position.x<0&&root.userData.head?.y>driver.position.y+.60,'seated driver')
    // A transparent window with an opaque body panel behind it would hide
    // the driver. Both front and side close-ups must reach the helmet.
    const head=root.userData.head
    const shell=body.filter(o=>o!==window)
    for(const from of [new Vector3(-1.75,1.1,-.58),new Vector3(0,1.5,-5)]){
      const ray=new Raycaster(from,head.clone().sub(from).normalize(),0,head.distanceTo(from))
      check(ray.intersectObjects(shell,false).length===0,'unobstructed helmet')
    }
  }
  if(spec.model){
    check(dims&&Object.values(dims).every(Number.isFinite),'model dimensions')
    check(Math.abs(dims.width-spec.width)<.035 && Math.abs(dims.length-spec.length)<.035,'catalog dimensions')
    check(Math.abs(size.z-dims.length)<.29 && size.x>dims.width-.08 && size.x<dims.width+.39,'body plus mirrors and trim')
    check(dims.frontZ<0&&dims.rearZ>0&&dims.rearZ-dims.frontZ>2.1,'axle spacing')
    check(dims.hoodZ<0&&dims.hoodZ>bounds.min.z&&dims.hoodY>.88&&dims.hoodY<bounds.max.y,'hood camera')
    for(const z of [dims.frontZ,dims.rearZ]){
      const x=z<0?dims.frontX:dims.rearX
      for(const side of [-1,1]){
        const point=new Vector3(side*x,z<0?dims.radius:dims.rearRadius,z)
        check(hubs.some(h=>h.position.distanceTo(point)<.001),'wheel alignment')
      }
    }
  }

  const lights=body.filter(o=>o.material.isMeshBasicMaterial)
  update(0,0,false,0)
  const initial=lights.map(m=>m.material.color.r)
  const spin=hubs.map(h=>h.children[0].rotation.x)
  update(31,.65,true,1/60)
  check(lights.some((m,i)=>m.material.color.r>initial[i]),'brake lights brighten')
  check(root.getObjectByName('Driver').userData.helmet.rotation.y<0,'driver follows steering')
  hubs.forEach((hub,i)=>{
    check(Math.abs(hub.children[0].rotation.x-spin[i])>.01,'wheel turns')
    check(hub.position.z<0 ? hub.rotation.y<0 : hub.rotation.y===0,'only front axle steers')
  })
  update(9,-.25,false,1/30)
  check(hubs.filter(h=>h.position.z<0).every(h=>h.rotation.y>0),'opposite steering')
  check(lights.every((m,i)=>m.material.color.r===initial[i]),'brake lights release')
  root.updateMatrixWorld()
  root.traverse(node=>check(node.matrixWorld.elements.every(Number.isFinite),'invalid transform'))
  models++
  return {size,triangles,body:fingerprint(paint),rim:fingerprint(hubs[0].children[0]),
    finish:[paint.material.metalness,paint.material.roughness]}
}
function both(spec){
  const full=inspect(spec,true),lite=inspect(spec,false)
  assert.ok(lite.triangles<full.triangles,'AI should use fewer triangles')
  assert.ok(lite.size.distanceTo(full.size)<.16,'detail levels should preserve silhouette')
  return [full,lite]
}

assert.deepEqual(catalog.map(c=>c.model).sort(),['c8','e30','f40','gt3rs','miata','mustang','sti','supra','svj'])
const stock=catalog.map(both)
for(const level of [0,1]){
  assert.equal(new Set(stock.map(pair=>pair[level].body)).size,catalog.length,'distinct stock body geometry')
}
for(const [index,base] of catalog.entries()){
  // All finishes, stripe patterns, wheel styles and spoiler options occur in both detail levels.
  for(const mod of variants){
    const spec=manufacture({...base,...mod,number:83,color:'#0c693f',accent:'#ede6d3',
      rimColor:'#b77324',caliper:'#dd2211',tires:'race',brakeKit:'sport'})
    const upgraded=both({...spec,racing:true})
    for(const [level,result] of upgraded.entries()){
      const original=stock[index][level]
      assert.notEqual(result.body,original.body,base.name+' modified body')
      assert.notEqual(result.rim,original.rim,base.name+' alternate wheels')
      if(mod.finish!==base.finish)assert.notDeepEqual(result.finish,original.finish,base.name+' paint finish')
    }
  }
}

// Custom cars saved before the catalog update have a parts array and no model ID.
const custom=['coupe','muscle','gt','hyper'].map((body,i)=>({
  id:'build-'+i,body,name:'Legacy '+body,number:i+1,part:[i,i,1,2,1,2],custom:true
}))
const migrated=migrate({v:1,garage:['vega','sora',...custom.map(c=>c.id)],custom,car:custom[0].id})
assert.deepEqual(migrated.garage.slice(0,2),['c8','miata'])
assert.equal(migrated.car,custom[0].id)
assert.deepEqual(migrated.custom,custom)
assert.equal(new Set(migrated.custom.map(c=>both(c)[0].body)).size,custom.length)
console.log('Model checks passed for '+models+' builds, including all '+catalog.length+' catalog cars and '+custom.length+' legacy styles.')
