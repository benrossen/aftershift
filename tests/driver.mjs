import assert from 'node:assert/strict'
import * as T from '../docs/js/three.module.js'
import {createDriver} from '../docs/js/driver.js'
import {driverProfile,outfits} from '../docs/js/profile.js'

let tested=0
for(const {kit,title} of outfits){
 for(const seated of [false,true])for(const hd of [true,false]){
  const root=createDriver(driverProfile({...kit,name:title,number:51}),{seated,hd})
  const {helmet,helmetCenter,update}=root.userData
  assert.equal(root.name,title)
  assert.deepEqual(helmetCenter.toArray(),seated?[0,.68,.05]:[0,1.64,-.024])
  assert.ok(helmet.position.equals(helmetCenter))
  let draws=0,triangles=0
  root.traverse(mesh=>{
   if(!mesh.geometry)return
   const {attributes,index}=mesh.geometry
   ++draws
   triangles+=index.count/3
   for(const attr of Object.values(attributes)){
    assert.equal(attr.count,attributes.position.count)
    assert.ok(attr.array.every(Number.isFinite))
   }
   assert.ok(index.array.every(i=>i<attributes.position.count))
  })
  assert.ok(draws<=(seated?(hd?6:4):3))
  assert.ok(triangles<(seated&&!hd?1800:26000))
  const bounds=new T.Box3().setFromObject(root,true)
  if(seated){
   assert.ok(bounds.max.y>.83&&bounds.max.y<.85)
   const wheel=root.getObjectByName('Steering wheel')
   assert.deepEqual(wheel.position.toArray(),[0,.32,-.345])
   update(33,.88,true,.2)
   assert.ok(helmet.rotation.y<-.1&&wheel.rotation.z<-.1)
   assert.ok(helmet.position.z<helmetCenter.z)
   update(33,-.88,false,.2)
   assert.ok(helmet.rotation.y>.1&&wheel.rotation.z>.1)
   assert.ok(helmet.position.z>helmetCenter.z-.002)
   assert.ok(new T.Box3().setFromObject(root,true).max.y<.85)
  }else{
   assert.equal(bounds.min.y,0)
   assert.ok(bounds.max.y>1.79&&bounds.max.y<1.81)
  }
  ++tested
 }
}
const helmetCount=number=>createDriver({number}).userData.helmet.children[0].geometry.index.count
assert.ok(helmetCount(88)>helmetCount(11))
console.log('Verified driver geometry, pose, and render budgets across',tested,'configurations')
