import * as T from './three.module.js'
import {createDriver} from './driver.js'
import {createCar} from './car.js'

let renderer,studio
const v=new T.Vector3()
const ratio=()=>Math.min(devicePixelRatio||1,2)
function getRenderer(parent){
 if(!renderer){
   renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
   renderer.toneMapping=T.NeutralToneMapping
   renderer.toneMappingExposure=1.04
   renderer.shadowMap.type=T.PCFSoftShadowMap
 }
 parent.append(renderer.domElement)
 return renderer
}
function dispose(scene){
 const materials=new Set(),textures=new Set()
 scene.traverse(o=>{
  o.geometry?.dispose()
  if(o.isInstancedMesh)o.dispose()
  if(o.shadow)o.shadow.dispose()
  if(o.material)for(let m of [o.material].flat())materials.add(m)
 })
 for(const m of materials){for(const val of Object.values(m))if(val?.isTexture)textures.add(val);m.dispose()}
 for(const t of textures)t.dispose()
}
function studioLighting(){
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,512)
 for(const [p,color] of [[0,'#d9e3e9'],[.32,'#5b697d'],[.47,'#293341'],[.51,'#0a0a0d'],[.57,'#7c776e'],[1,'#918a80']])g.addColorStop(p,color)
 ctx.fillStyle=g;ctx.fillRect(0,0,1024,512)
 for(let i=0;i<9;i++){
   ctx.fillStyle=i===6?'#ffdeb1':'#fbfcff'
   const y=144+Math.sin(i*5)*51
   ctx.fillRect(i*120,y,105,31)
   ctx.fillRect(i*120,y+42,105,5)
   if(i%3===1)ctx.fillRect(i*120+3,220,78,28)
 }
 ctx.fillStyle='white';ctx.fillRect(0,19,1024,67)
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.mapping=T.EquirectangularReflectionMapping;return tx
}
function studioScene(){
 const s=new T.Scene()
 studio??=studioLighting()
 s.environment=studio
 s.environmentIntensity=2.12
 s.add(new T.HemisphereLight(0xf4f9ff,0x554543,1.47))
 for(const [x,y,z,p,c] of [[5,6,-3,2.05,0xfff8ea],[-6,3,1,2.95,0xeaf7ff],[1,5,5,1.7,0xffecbe]]){
   const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);s.add(l)
 }
 return s
}
const thumbs=new Map()
function buildThumb(r,car){
 const key=[car.id,car.model,car.color,car.accent,car.rims,car.rimColor,car.finish,car.number,car.wing,car.livery,car.caliper,car.tint,car.springs,car.tire,car.headlights,car.beams,car.tails,car.glow,car.exhaust,JSON.stringify(car.driver)].join('.')
 if(thumbs.has(key))return thumbs.get(key)
 const scene=studioScene()
 const m=createCar(car)
 scene.add(m)
 const cam=new T.PerspectiveCamera(22,2.48,.1,50)
 const d=(car.length||4.55)*1.205
 cam.position.set(-d*.89,.56+d*.19,-d*.456)
 cam.lookAt(0,car.model==='sti'?.65:.57,0)
 const out=document.createElement('canvas');out.width=310;out.height=125
 const size=r.getSize(new T.Vector2()),ratio=r.getPixelRatio()
 r.setPixelRatio(1);r.setSize(out.width,out.height,false)
 r.render(scene,cam)
 out.getContext('2d').drawImage(r.domElement,0,0)
 r.setSize(size.x,size.y,false);r.setPixelRatio(ratio)
 dispose(scene)
 thumbs.set(key,out)
 if(thumbs.size>45)thumbs.delete(thumbs.keys().next().value)
 return out
}
export function portrait(car){
 const r=getRenderer(document.createElement('div'))
 r.setClearColor(0,0);r.shadowMap.enabled=false
 return buildThumb(r,car)
}
// A rough planar reflection made from the actual model. Draw it only when
// the showroom changes, with a small offscreen target for brushed concrete.
function studioFloor(s,r,cam){
 const tile=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
 const surface=new T.ShaderMaterial({
   uniforms:{image:{value:tile.texture},radius:{value:new T.Vector2()}},
   depthWrite:false,transparent:true,
   vertexShader:`
    varying vec4 clip;
    void main(){
     clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
     gl_Position=clip;
    }
   `,
   fragmentShader:`
    uniform sampler2D image;
    uniform vec2 radius;
    varying vec4 clip;
    void main(){
     vec2 uv=clip.xy/clip.w*.5+.5;
     vec4 m=texture2D(image,uv)*.24;
     for(int j=0;j<8;j++){
      float t=float(j)*.785398;
      vec2 k=vec2(cos(t),sin(t))*radius;
      m+=texture2D(image,uv+k)*.06+texture2D(image,uv+2.*k)*.035;
     }
     gl_FragColor=vec4(m.rgb/max(.01,m.a),m.a*.23*smoothstep(.0,.28,uv.y));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }
   `
 })
 const plane=new T.Mesh(new T.PlaneGeometry(20,20),surface)
 plane.rotation.x=-Math.PI/2
 plane.renderOrder=-5
 plane.name='Studio floor'
 s.add(plane)
 return {draw(model,w,h){
   const scale=Math.min(1,840/w,460/h)
   tile.setSize(Math.round(w*scale)||1,Math.round(h*scale)||1)
   surface.uniforms.radius.value.set(1.4/tile.width,2.5/tile.height)
   const excluded=[]
   model.traverse(o=>{
     if(o.visible&&(o.name==='Contact shade'||o.material?.isShaderMaterial)){
       o.visible=false;excluded.push(o)
     }
   })
   const prior=r.getRenderTarget()
   model.scale.y*=-1
   plane.visible=false
   r.setRenderTarget(tile)
   try{r.render(s,cam)}
   finally{
     r.setRenderTarget(prior)
     plane.visible=true
     model.scale.y*=-1
     for(const o of excluded)o.visible=true
   }
 },dispose(){tile.dispose()}}
}
export function showroom(parent,car,onDrag){
 const r=getRenderer(parent),s=studioScene(),cam=new T.PerspectiveCamera(28,1,.1,60)
 r.setClearColor(0x000000,0);r.shadowMap.enabled=false
 let model,angle=-.87,start,drag,frame,w=0,h=0,dirty=true,goal=null,zoom=1
 let queue=[]
 let size=1,center=.6,detailView=false
 const lamps=s.children.map(light=>[light,light.intensity])
 const floor=studioFloor(s,r,cam)
 function lighting(dim,detail=false){
   detailView=detail
   for(const [light,value] of lamps)light.intensity=value*(dim?.17:1)
   s.environmentIntensity=dim?.38:2.12;dirty=true
 }
 function change(spec){
   dirty=true
   if(model){s.remove(model);dispose(model)}
   model=createCar(spec)
   // Fade the pool of light into the edges of the transparent showroom floor.
   const spill=model.getObjectByName('Light spill')
   if(spill)spill.material.uniforms.preview.value=true
   s.add(model)
   size=(model.userData.dims?.length||4.55)/4.55
   center=({sti:.70,miata:.55,e30:.67,mustang:.68,f40:.53,svj:.54})[spec.model]||.60
   model.userData.update(0,0,false,0)
 }
 change(car)
 parent.onpointerdown=e=>{goal=null;drag=angle;start=e.clientX;parent.setPointerCapture(e.pointerId)}
 parent.onlostpointercapture=()=>{start=null}
 parent.onpointermove=e=>{if(start!=null){if(drag===angle)onDrag?.();angle=drag+(start-e.clientX)*.011;dirty=true}}
 function draw(){
   if(!parent.isConnected)return
   if(queue.length){
    const [node,item]=queue.shift()
    if(node.isConnected){
     const thumb=buildThumb(r,item)
     node.width=thumb.width;node.height=thumb.height
     node.getContext('2d').drawImage(thumb,0,0)
     dirty=true
    }
   }
   if(goal!==null){
    const delta=Math.atan2(Math.sin(goal-angle),Math.cos(goal-angle))
    angle+=delta*.235
    if(Math.abs(delta)<.004){angle=goal;goal=null}
    dirty=true
   }
   const nw=parent.clientWidth,nh=parent.clientHeight
   if(nw&&nh&&(dirty||nw!==w||nh!==h)){
    dirty=false
    if(nw!==w||nh!==h){w=nw;h=nh;r.setPixelRatio(Math.min(Math.max(ratio(),1.65),Math.sqrt(2500000/(w*h))));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    const a=Math.abs(Math.sin(angle))
    const d=Math.max(5.36*size**.5,11.6*size/cam.aspect)*(1+.08*(1-a))*(detailView?1.08:1)/zoom
    cam.position.set(Math.sin(angle)*d,d*.193+center,-Math.cos(angle)*d)
    cam.lookAt(0,center-(detailView?.23:.105),0)
    floor.draw(model,w,h)
    r.render(s,cam)
   }
   frame=requestAnimationFrame(draw)
 }
 draw()
 return {change,lighting,thumbnails(list){queue=list},view(key){
  if(key==='zoom'){zoom=zoom===1?1.31:1;dirty=true;return}
  if(key==='exhaust'||key==='lights')zoom=1
  goal={front:-.68,side:-Math.PI/2,rear:-2.55,lights:-.38,exhaust:-2.83}[key]??-.87
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){angle=goal;goal=null;dirty=true}
 },stop(){queue=[];cancelAnimationFrame(frame);floor.dispose();dispose(s);r.domElement.remove()}}
}

export async function circuit(parent,race,options){
 const r=getRenderer(parent)
 const [{buildRoad},{buildScenery},{daylight,reflections,optics}]=await Promise.all([
  import('./road.js'),import('./scenery.js'),import('./cinematic.js')
 ])
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.13,2200)
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<850
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const low=options.detail==='low'
 const auto=options.detail==='auto'
 const high=!low&&(!auto||!mobile)
 const track=race.track
 const exposure=r.toneMappingExposure
 r.setClearColor(0xe5dcd0,1);r.shadowMap.enabled=!low
 r.toneMappingExposure=1.08
 const {sun,follow}=await daylight(scene,track,high,low)
 let reflection
 if(low)reflection=reflections(r,scene,track,high,low)
 buildRoad(scene,track,high)
 buildScenery(scene,track,high)
 if(!low)reflection=reflections(r,scene,track,high,low)
 let lens=high?optics(r):null
 const models=race.cars.map((c,i)=>{
   const car=createCar({...c.entry.car,racing:true},i===0)
   scene.add(car);return car
 })
 let scale=low?.85:high?Math.min(1.7,ratio()):Math.min(1.3,ratio()),w,h,windowT=0,frames=0
 let gridTime=0,lastSpeed=0,accel=0,lean=0
 const camQ=new T.Quaternion(),camE=new T.Euler(0,0,0,'YXZ')
 const temp=new T.Vector3()
 function frame(dt,hood,elapsed){
  if(gridTime<3){
   gridTime=race.time>0?3:Math.min(3,gridTime+dt)
   scene.userData.startLightCount?.(gridTime<3?Math.floor(gridTime*2):0)
  }
  if(auto&&dt>0&&elapsed>0){
   windowT+=elapsed;frames++
   if(windowT>1.75){
    const fps=frames/windowT
    const max=Math.min(mobile?1.38:1.75,ratio())
    const next=fps<34?Math.max(.66,scale*.82):fps>55?Math.min(max,scale*1.07):scale
    if(Math.abs(next-scale)>.02){scale=next;w=0}
    if(fps<34&&lens){lens.dispose();lens=null}
    if(fps<28&&scale<.9&&sun.castShadow){sun.castShadow=false;r.shadowMap.enabled=false}
    frames=0;windowT=0
   }
  }
  const nw=parent.clientWidth,nh=parent.clientHeight
  if(nw!==w||nh!==h){
   w=nw;h=nh;cam.aspect=w/h
   r.setPixelRatio(Math.min(scale,Math.sqrt(3550000/(w*h))));r.setSize(w,h,false)
  }
  const c=race.player
  const p=track.sample(c.s,c.offset)
  const wide=cam.aspect>1
  const speed=c.speed
  for(let i=0;i<models.length;i++){
    const m=models[i],car=race.cars[i]
    const a=i?track.sample(car.s,car.offset):p
    m.position.set(a.x,a.y+.029,a.z)
    m.visible=!i||m.position.distanceToSquared(temp.set(p.x,p.y,p.z))<420*420
    if(!m.visible)continue
    m.rotation.set(Math.atan(a.slope),-a.heading,a.bank,'YXZ')
    m.rotateY(-car.yaw);m.rotateZ(-car.steer*Math.min(.026,speed*.0007))
    m.userData.update(car.speed,car.steer,car.braking,dt)
  }
  const lead=track.sample(c.s+(hood?5:Math.min(14,3+speed*.14)),c.offset)
  const bend=Math.atan2(Math.sin(lead.heading-p.heading),Math.cos(lead.heading-p.heading))
  // The grid camera eases into the driving view before lights out.
  // Damp transient load changes so the camera never follows raw physics ticks.
  const intro=reduced||hood?0:1-T.MathUtils.smootherstep(gridTime,0,2.72)
  const vib=reduced?0:(c.offtrack?.024:.003)*Math.min(speed/30,1)+race.contact*.047
  if(dt>0&&!reduced){
   const load=T.MathUtils.clamp((speed-lastSpeed)/(dt*9.81),-1,1)
   accel=T.MathUtils.damp(accel,load,6,dt)
   lean=T.MathUtils.damp(lean,c.steer*Math.min(1,speed/38),5,dt)
  }
  lastSpeed=speed
  const rise=Math.atan(p.slope)
  const angle=p.heading+c.yaw*(hood?1:.34)
  const dims=models[0].userData.dims
  const distance=(wide?6.8-1.45*intro:Math.max(7.8,4.25/cam.aspect)-.85*intro)+((dims?.length||4.5)-4.5)*.56+.14*accel
  const height=(wide?2.34-.77*intro:Math.min(4.4,distance*.38)-.54*intro)-.05*accel
  const side=intro*(wide?.95:.54)
  camQ.setFromEuler(camE.set(rise,-angle,p.bank*(hood?1:.58),'YXZ'))
  v.set(-side,hood?(dims?.hoodY??1.1):height,hood?(dims?.hoodZ??-.94):distance).applyQuaternion(camQ)
  cam.position.set(p.x,p.y+.03+vib*Math.sin(race.time*143),p.z).add(v)
  const pitch=rise-(hood?.083:wide?.144:.19)+.18*(lead.slope-p.slope)+.036*intro+.009*accel
  cam.rotation.set(pitch,-angle-bend*(hood?.045:.155)-Math.atan2(side,distance),p.bank*(hood?.85:.58)-lean*.011,'YXZ')
  cam.fov=(hood?wide?65:75:wide?52:64)+(reduced?0:Math.min(9,speed*.102))
  cam.updateProjectionMatrix()
  follow(p)
  r.render(scene,cam)
  lens?.draw(reduced?0:speed)
 }
 return {frame,stop(){
  r.toneMappingExposure=exposure
  lens?.dispose();reflection.dispose();dispose(scene)
  r.renderLists.dispose();r.domElement.remove()
 }}
}

// Photograph the equipped car once. Reuse the snapshot when a menu changes
// so the GPU and battery stay idle while picking a course or race mode.
let sunset,cover
export function raceway(){
 if(!sunset)sunset=new T.TextureLoader().loadAsync('assets/raceway.jpg').then(t=>{
  t.colorSpace=T.SRGBColorSpace
  t.mapping=T.EquirectangularReflectionMapping
  return t
 })
 return sunset
}
export function coverArt(car,env){
 const key=JSON.stringify(car)
 if(cover?.key===key)return cover.canvas
 const r=getRenderer(document.createElement('div'))
 r.setClearColor(0,0);r.shadowMap.enabled=false
 const scene=new T.Scene()
 scene.environment=env;scene.environmentIntensity=2.6
 scene.environmentRotation.y=-.47
 scene.add(new T.HemisphereLight(0xdce5ff,0x524442,1.05))
 for(const [x,y,z,p,c] of [[-3,2,4,4.1,0xffbf70],[4,3,-6,1.8,0xe3edff],[-4,.8,-1,.83,0xffffff],[.8,2,4,2.6,0xffe7ba]]){
  const l=new T.DirectionalLight(c,p)
  l.position.set(x,y,z);scene.add(l)
 }
 const model=createCar({...car,racing:true})
 model.userData.update(0,-.11,false,0)
 const spill=model.getObjectByName('Light spill');if(spill)spill.visible=false
 scene.add(model)
 const W=innerWidth<660?1120:1920,H=Math.round(W*.52)
 const cam=new T.PerspectiveCamera(32,W/H,.05,60)
 const d=(car.length||4.6)*1.28
 cam.position.set(-d*.63,1.14,-d*.777)
 cam.lookAt(0,.63,0)
 cam.updateMatrixWorld()
 model.updateMatrixWorld()
 // Fit the actual silhouette, excluding the shadow plane, keeping each
 // car in the same position irrespective of wheelbase or spoiler height.
 const box=new T.Box2(),vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const tmp=new T.Vector3(),mv=new T.Matrix4()
 model.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return
  const points=o.geometry.attributes.position
  mv.multiplyMatrices(vp,o.matrixWorld)
  for(let i=0;i<points.count;i++)box.expandByPoint(tmp.fromBufferAttribute(points,i).applyMatrix4(mv))
 })
 const size=box.getSize(new T.Vector2()),center=box.getCenter(new T.Vector2())
 const scale=Math.min(1.83/size.x,1.62/size.y)
 cam.zoom=scale
 cam.setViewOffset(W,H,center.x*W*.5*scale,(-center.y*scale-.03)*H*.5,W,H)
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
 const oldSize=r.getSize(new T.Vector2()),oldDpr=r.getPixelRatio()
 r.setPixelRatio(1);r.setSize(W,H,false)
 r.render(scene,cam)
 canvas.getContext('2d').drawImage(r.domElement,0,0)
 r.setSize(oldSize.x,oldSize.y,false);r.setPixelRatio(oldDpr)
 dispose(scene)
 cover={key,canvas}
 return canvas
}

// The suit, helmet and in-car camera share the game's single WebGL context.
export function driverStudio(parent,car,profile,initial){
 const r=getRenderer(parent),scene=studioScene(),cam=new T.PerspectiveCamera(30,1,.036,30)
 r.setClearColor(0,0);r.shadowMap.enabled=false
 const rim=new T.DirectionalLight(0xb2d5fd,2.1);rim.position.set(3,3,5);scene.add(rim)
 const target=new T.Vector3()
 let model,focus,raf,dirty=true,start,drag,angle,w,h
 function change(o,next){
   if(model){scene.remove(model);dispose(model)}
   if(next!==focus)angle=next==='seated'?-1.27:next==='body'?-.28:-.37
   focus=next
   model=focus==='seated'?createCar({...car,driver:o,racing:true}):createDriver(o)
   model.userData.update?.(0,0,false,0)
   scene.add(model);dirty=true
 }
 change(profile,initial)
 function draw(){
  if(!parent.isConnected)return
  const nw=parent.clientWidth,nh=parent.clientHeight
  if(nw&&nh&&(dirty||nw!==w||nh!==h)){
   dirty=false
   if(nw!==w||nh!==h){
    w=nw;h=nh;r.setPixelRatio(Math.min(ratio(),Math.sqrt(2500000/(w*h))));r.setSize(w,h,false)
    cam.aspect=w/h;cam.updateProjectionMatrix()
   }
   const seated=focus==='seated',standing=focus==='body'
   if(seated)target.copy(model.userData.head||new T.Vector3(-.35,1.03,0)).y-=.08
   else target.set(0,standing?.89:1.434,standing?0:-.024)
   const span=Math.max(seated?.74:standing?2.02:.84,(standing?.86:.71)/cam.aspect)
   const d=span/(2*Math.tan(Math.PI*cam.fov/360))
   cam.position.set(Math.sin(angle)*d,d*(seated?.122:standing?.035:.015),-Math.cos(angle)*d).add(target)
   cam.lookAt(target)
   r.render(scene,cam)
  }
  raf=requestAnimationFrame(draw)
 }
 parent.onpointerdown=e=>{drag=angle;start=e.clientX;parent.setPointerCapture(e.pointerId)}
 parent.onlostpointercapture=()=>{start=null}
 parent.onpointermove=e=>{if(start!=null){
   angle=drag+(start-e.clientX)*.012
   if(focus==='seated')angle=Math.max(-1.82,Math.min(.32,angle))
   dirty=true
 }}
 draw()
 return {change,stop(){cancelAnimationFrame(raf);dispose(scene);r.domElement.remove()}}
}
