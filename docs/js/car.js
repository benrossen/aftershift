import * as THREE from './three.module.js'
import {Surface,loft,range,mix,clamp,smooth,sides,pi,tau,raceNumber,motif,wordmark,rubber,jet,recess,carbon,trim,steel,alloy,white,ruby,signal} from './modelKit.js'
function wheels(root,detail,hyper,muscle,tireType=1,brakes=1){
  const radius=hyper?.343:.35;
  const tire=new Surface(), n=detail?36:16;
  const ring=(surf,col,x1,x2,r1,r2,steps=n)=>surf.grid(col,range(steps,0,tau),[0,1],(t,v)=>{
    const r=mix(r1,r2,v);return [mix(x1,x2,v),Math.sin(t)*r,Math.cos(t)*r];
  });
  const shoulder=detail?
    [[-.155,.23],[-.155,.302],[-.146,radius-.017],[-.122,radius],[-.01,radius],[.06,radius],[.122,radius],[.148,radius-.012],[.157,radius-.039],[.156,.268],[.16,.248]]:
    [[-.15,.01],[-.15,radius-.026],[-.12,radius],[.12,radius],[.16,radius-.025],[.16,.249]];
  tire.grid(rubber,range(n,0,tau),shoulder,(t,[x,r])=>[x,Math.sin(t)*r,Math.cos(t)*r]);
  if(detail){
    ring(tire,jet,.158,.158,.277,.282);
    ring(tire,trim,.157,.157,.293,.297);
    for(const x of tireType===2?[]:tireType===1?[-.081,.081]:[-.085,-.03,.03,.085])ring(tire,recess,x,x+.009,radius+.0007,radius+.0007);
    for(const off of [0,pi]){
      for(let i=0;i<7;i++){
        tire.grid(i<2?(tireType===2?0xffaf20:tireType===1?0xd4b27d:0xb0b1b1):0x908b77,[0,1],[0,1],(u,v)=>{
          const a=off+.082*i+.06*u+.03*v,r=.302+.014*v;
          return [.158,Math.sin(a)*r,Math.cos(a)*r];
        });
      }
    }
    ring(tire,jet,.129,.129,.02,.236);
    ring(tire,steel,.13,.13,.093,.196);
    ring(tire,trim,.131,.131,.093,.112);
    ring(tire,carbon,.132,.132,.176,.178);
    ring(tire,trim,.132,.132,.141,.143);
    for(let i=0;i<20;i++){
      tire.quad(jet,(u,v)=>{
        const t=tau*i/20+.035*u,r=.158+.009*v;
        return [.132,Math.sin(t)*r,Math.cos(t)*r];
      });
    }
  }else ring(tire,carbon,.132,.132,0,.238);
  ring(tire,trim,.126,.157,.221,.235);
  ring(tire,hyper?alloy:steel,.157,.16,.235,.251);
  ring(tire,alloy,.16,.16,.248,.254);
  const spokes=muscle?5:hyper?7:6;
  for(let i=0;i<spokes;i++){
    const off=tau*(i+.5)/spokes;
    for(const s of detail?sides:[0]){
      const arc=(u,v,a=0)=>{
        const r=.046+v*.193, t=off+(muscle?0:.091*v)+s*v*.087+(u-.5)*mix(.49,muscle?.156:.072,v);
        return [.153+a+.01*v,Math.sin(t)*r,Math.cos(t)*r];
      };
      tire.quad(muscle?steel:trim,(u,v)=>arc(u,v));
      if(detail){
        tire.quad(hyper?0xe0ac64:alloy,(u,v)=>arc(.24*u,v,.0009));
        tire.quad(rubber,(u,v)=>arc(1,u,-.013*v));
      }
    }
  }
  ring(tire,trim,.163,.163,.015,.067,12);
  ring(tire,hyper?0xe5a43d:0xd14323,.165,.165,0,.034,6);
  if(detail){
    ring(tire,jet,.166,.166,0,.021,10);
    for(let i=0;i<5;i++)tire.box(steel,.165,Math.sin(i*tau/5)*.049,Math.cos(i*tau/5)*.049,.005,.012,.012);
  }
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,metalness:.36,roughness:.51});
  const spinning=[];
  let first=null;
  for(const side of sides)for(const front of sides){
    const hub=new THREE.Group();
    hub.position.set(side*(front===1?.825:.811),radius,front*1.365);
    root.add(hub);
    let wheel;
    if(first){wheel=first.clone();hub.add(wheel)}
    else{first=wheel=tire.mesh(hub,mat,true)}
    wheel.scale.x=side;
    if(detail){
      const pads=new Surface();
      pads.grid([0x8094ac,0xee3020,0xffad16][brakes],range(5,.83,1.8),[.131,.198],(t,r)=>[side*.14,Math.cos(t)*r,-front*Math.sin(t)*r]);
      pads.mesh(hub,mat,false);
    }
    spinning.push({hub,wheel,front:front<0});
  }
  return (speed,steer,dt)=>{
    for(const {hub,wheel,front} of spinning){
      if(front)hub.rotation.y=-steer*.31;
      wheel.rotation.x=(wheel.rotation.x-speed*dt/radius)%tau;
    }
  };
}

// A contact patch is distinct from the soft ambient shade under the floor.
// Construct it in metres for the actual axle and tire positions. Cache the
// CPU bitmap per chassis, while letting each scene manage its GPU texture.
const shadows=new Map()
function contactShadow(parent,dims,key='legacy'){
  const {width=1.95,length=4.54,frontZ=-1.365,rearZ=1.365,frontX=.81,rearX=.81,frontWidth=.26,rearWidth=.26}=dims||{}
  const w=width+1.42,h=length+1.25
  const cols=112,rows=192
  let data=shadows.get(key)
  if(!data){
    data=new Uint8Array(rows*cols*4)
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const i=(x+y*cols)*4
      const a=Math.abs((x+.5)/cols-.5)*w,z=(.5-(y+.5)/rows)*h
      const distance=Math.pow((a/(width*.467))**6+(z/(length*.455))**6,1/6)
      const floor=.79*(1-smooth(.68,1.23,distance))+.17*(1-smooth(.84,1.49,distance))
      const dx=a-(z<0?frontX:rearX),dz=z-(z<0?frontZ:rearZ)
      const near=Math.hypot(dx/((z<0?frontWidth:rearWidth)*.49),dz/.124)
      const tire=.76*(1-smooth(.62,1.28,near))+.24*(1-smooth(.45,2.21,near))
      const edge=1-smooth(.35,.61,Math.abs(z)-length*.5)
      data[i+3]=Math.round(254*(1-(1-floor*edge)*(1-tire)))
    }
    shadows.set(key,data)
  }
  const tex=new THREE.DataTexture(data,cols,rows)
  tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
    new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  shadow.name='Contact shade'
  shadow.rotation.x=-pi/2;shadow.position.y=.027
  shadow.renderOrder=1;parent.add(shadow)
}

// Body skin measurements before fitting. Width is measured across the
// flares excluding mirrors. Height is the roof crown (windshield on the
// open roadster), not the aerial or the rear wing. Endpoints include the
// original splitters and tips. These same anchors apply to both detail levels.
const anchors={
  miata:[1.703,1.222,-2.018,2.061], e30:[1.715,1.352,-2.223,2.246],
  sti:[1.817,1.432,-2.251,2.281], mustang:[1.916,1.397,-2.384,2.4235],
  supra:[1.878,1.283,-2.148,2.209], c8:[1.965,1.240,-2.272,2.333],
  gt3rs:[1.903,1.316,-2.288,2.292], f40:[1.974,1.130,-2.181,2.181],
  svj:[2.098,1.136,-2.4735,2.4735]
}

function alignBody(o,shape,drop){
  const [width,height,nose,tail]=anchors[o.model]
  const {frontZ:f,rearZ:r,radius}=shape
  const front=fitment(o.frontTire),rear=fitment(o.rearTire)
  const sx=o.width/width,sy=o.height/height
  const frontZ=(f+r-o.wheelbase)*.5,rearZ=frontZ+o.wheelbase
  // Change the bumper overhangs independently of the wheelbase. The
  // center of each opening remains fixed relative to that wheel.
  const delta=(rearZ-r)-(frontZ-f)
  const shift=z=>frontZ-f+delta*smooth(f+.42,r-.42,z)
    +(-o.length*.5-nose-(frontZ-f))*smooth(f-.412,nose,z)
    +(o.length*.5-tail-(rearZ-r))*smooth(r+.412,tail,z)
  const radiusDelta=[front.radius-radius*sy,rear.radius-radius*sy]
  function fit(mesh,arch=false){
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
      const dz=Math.abs(z-(z<0?f:r))
      // Flare the wheel opening to follow staggered rubber, including
      // the taller 21-inch rear fitment. Keep the hood and cabin intact.
      const gap=arch&&dz<.46&&y<.85&&Math.abs(x)>.54?
        (1-smooth(.334,.46,dz))*smooth(.54,.714,Math.abs(x))*smooth(.17,.56,y)*
        (1-smooth(.73,.85,y))*radiusDelta[z<0?0:1]*2:0
      p.setXYZ(i,x*sx,y*sy+gap,z+shift(z))
    }
  }
  const inset=(x,w)=>Math.min(x*sx,o.width*.5-w*.5-.013)
  const dims={...shape,frontZ,rearZ,width:o.width,height:o.height-drop,length:o.length,
    frontX:inset(shape.frontX,front.width),rearX:inset(shape.rearX,rear.width),
    radius:front.radius,rearRadius:rear.radius,frontWidth:front.width,rearWidth:rear.width,
    hoodY:shape.hoodY*sy-drop,hoodZ:shape.hoodZ+shift(shape.hoodZ)}
  return {dims,fit,sx,sy,shift}
}

import {baseCar} from './catalog.js'
import {addWheels,fitment} from './wheels.js'
import {furnishCabin,seatPosition,cabinDeck} from './cockpit.js'
import {createDriver} from './driver.js'
import {addLights} from './lights.js'
import {addExhaust} from './tips.js'
import {classics} from './classics.js'
import {sports} from './sports.js'
import {exotics} from './exotics.js'

function seatDriver(root,spec,model,detailed,drop=0){
  const [x,y,z,scale]=seatPosition(model)
  const driver=createDriver(spec.driver||{},{seated:true,hd:detailed,number:spec.driver?.number||spec.number})
  driver.position.set(-x,y-drop,z)
  driver.scale.y=scale
  driver.name='Driver'
  root.add(driver)
  root.userData.head=driver.userData.helmetCenter.clone().multiply(driver.scale).add(driver.position)
  return driver
}

// Blend panel normals where adjoining sections share a seam. Mirrored
// panels can have opposite winding. Preserve sharp creases and shut lines.
function blendNormals(g){
  const {position:p,normal:n}=g.attributes
  const prior=new Map()
  for(let i=0;i<p.count;i++){
    const x=Math.round(p.getX(i)*10000),y=Math.round(p.getY(i)*10000),z=Math.round(p.getZ(i)*10000)
    const key=x*4294967296+y*65536+z,j=prior.get(key)
    if(j===undefined){prior.set(key,i);continue}
    const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
    const dot=nx*n.getX(j)+ny*n.getY(j)+nz*n.getZ(j)
    if(Math.abs(dot)<.65)continue
    const sign=dot<0?-1:1
    const u=nx+n.getX(j)*sign,v=ny+n.getY(j)*sign,w=nz+n.getZ(j)*sign,k=1/Math.sqrt(u*u+v*v+w*w)
    n.setXYZ(i,u*k,v*k,w*k)
    n.setXYZ(j,u*k*sign,v*k*sign,w*k*sign)
  }
}

// One draw for the body, one for the trim. Pack roughness, metallic
// fraction, ambient occlusion and weave mask into four normalized bytes.
function finishPanels(mesh,dims,isPaint,hd){
  const g=mesh.geometry,{position:p,color:c}=g.attributes
  mesh.name=isPaint?'Lacquer':'Brightwork'
  mesh.receiveShadow=hd
  if(isPaint&&hd)blendNormals(g)
  const values=hd?new Uint8Array(4*p.count):null
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
    const radius=z<0?dims.radius:dims.rearRadius
    const delta=z-(z<0?dims.frontZ:dims.rearZ)
    const gap=Math.sqrt(delta*delta+(y-radius)*(y-radius))-radius
    const arch=(1-smooth(.02,.119,gap))*smooth(.58,.755,x)
    let occlusion=(.47+.53*smooth(.098,.57,y))*(1-.36*arch)
    let rough=.4,metal=.29,weave=0
    if(!isPaint){
      const r=c.getX(i),v=c.getY(i),b=c.getZ(i)
      // The shared palette provides repeatable colors for carbon fittings,
      // rubber trim, vents, machined alloy, steel, reflectors and the cabin.
      if(r<.004){
        rough=.79;metal=.035;occlusion*=.27
      }else if(r<.009){
        rough=.68;metal=.03;occlusion*=.52
      }else if(Math.abs(r-.015996)<.00005&&Math.abs(b-.025187)<.00005){
        rough=.316;metal=.21;weave=1
      }else if(r>v*2){
        rough=.172;metal=.22
      }else if(r>.13&&r<.8){
        rough=r>.28?.168:.274;metal=.87
      }else if(r>=.8){
        rough=.444;metal=.04
      }
      if(Math.abs(z)<.73&&x<.56)occlusion*=.58
    }
    if(hd){
      values[4*i]=Math.round(rough*255)
      values[4*i+1]=Math.round(metal*255)
      values[4*i+2]=Math.round(occlusion*255)
      values[4*i+3]=weave*255
    }else{
      c.setXYZ(i,c.getX(i)*occlusion,c.getY(i)*occlusion,c.getZ(i)*occlusion)
    }
  }
  if(!hd)return
  g.setAttribute('panel',new THREE.Uint8BufferAttribute(values,4,true))
  mesh.material.customProgramCacheKey=()=>isPaint?'aftershift-lacquer':'aftershift-trim'
  mesh.material.onBeforeCompile=shader=>{
    const vary='varying vec4 vPanel; varying vec3 vBody;\n'
    shader.vertexShader=vary+'attribute vec4 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vPanel=panel; vBody=position;')
    shader.fragmentShader=vary+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>',isPaint?
        `#include <metalnessmap_fragment>
         // Very fine pigment flecks, suppressed beyond close-up focus.
         vec3 pos=vBody*515.;
         float resolved=1.-smoothstep(.6,2.3,length(fwidth(pos)));
         vec3 cell=fract(floor(pos)*.1031);
         cell+=dot(cell,cell.yzx+33.33);
         float flake=fract((cell.x+cell.y)*cell.z);
         float sparkle=metalnessFactor*resolved*(flake-.5);
         diffuseColor.rgb*=1.+.35*sparkle;
         roughnessFactor-=.083*sparkle;`:
        `#include <metalnessmap_fragment>
         roughnessFactor=vPanel.x;
         metalnessFactor=vPanel.y;
         // Bias-cut 2x2 weave. Fade before threads shrink below pixel size.
         vec2 yarn=vec2(vBody.x+vBody.z,vBody.y+.52*(vBody.x-vBody.z))*372.;
         float visible=1.-smoothstep(1.4,3.0,length(fwidth(yarn)));
         float twill=visible*vPanel.w*sin(yarn.x)*sin(yarn.y);
         diffuseColor.rgb*=1.+.37*twill;
         roughnessFactor+=.074*twill;`)
      .replace('#include <opaque_fragment>',`
         outgoingLight*=vPanel.z;
         #include <opaque_fragment>`)
  }
}

// At a grazing angle most of what is visible is the reflection. Keep
// the driver clear head-on, and allow the environment to trace the roof.
function glazing(mesh){
  mesh.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=1.-clamp(dot(normal,geometryViewDir),0.,1.);
      float edge=rim*rim;
      diffuseColor.a=mix(diffuseColor.a,.94,edge);
      outgoingLight+=totalSpecular*.33;
      #include <opaque_fragment>`)
  }
}

const designers={miata:classics,e30:classics,sti:classics,supra:sports,mustang:sports,c8:sports,gt3rs:exotics,f40:exotics,svj:exotics}
export function createCar(spec={},detailed=true){
  if(!designers[spec.model])return legacyCar(spec,detailed)
  const root=new THREE.Group()
  root.name=spec.name
  const paint=new Surface(),hard=new Surface(),glass=new Surface(),red=new Surface(),led=new Surface()
  const original=baseCar(spec.model)
  const shape=designers[spec.model]({spec,hd:detailed,paint,glass,hard,led,red})
  furnishCabin(hard,spec.model,detailed,spec.driver?.accent)
  const drop=spec.springs==='race'?.031:spec.springs==='sport'?.016:0
  const {dims,fit,sx,sy,shift}=alignBody(original,shape,drop)
  root.userData.dims=dims
  const [metalness,roughness,clearcoat,coatRough]=({
    gloss:[.32,.186,1,.078],metallic:[.726,.229,1,.091],satin:[.51,.437,.28,.34],matte:[.06,.796,.06,.63]
  })[spec.finish]||[.32,.186,1,.078]
  const base={side:THREE.DoubleSide,vertexColors:true}
  const lacquer=detailed?new THREE.MeshPhysicalMaterial({...base,metalness,roughness,clearcoat,clearcoatRoughness:coatRough,envMapIntensity:1.45})
    :new THREE.MeshStandardMaterial({...base,metalness,roughness})
  const skin=paint.mesh(root,lacquer)
  const trimMesh=hard.mesh(root,new THREE.MeshStandardMaterial({...base,metalness:.24,roughness:.426}))
  const tint=({smoke:0x030608,bronze:0x533525,ice:0x41769a})[spec.tint]??0x192939
  const opacity=({smoke:.62,bronze:.39,ice:.28})[spec.tint]??.33
  const windows=glass.mesh(root,new THREE.MeshStandardMaterial({...base,color:tint,metalness:.36,
    roughness:.088,envMapIntensity:1.2,transparent:true,opacity,depthWrite:false}),false)
  windows.name='Glazing'
  windows.renderOrder=2
  if(detailed)glazing(windows)
  const brakes=new THREE.MeshBasicMaterial({...base,toneMapped:false})
  red.mesh(root,brakes,false)
  led.mesh(root,new THREE.MeshBasicMaterial({...base,toneMapped:false}),false)
  // Suspension changes the body height while the wheels remain on the road.
  for(const part of root.children){fit(part,part===root.children[0]||part===root.children[1]);part.position.y-=drop}
  finishPanels(skin,dims,true,detailed)
  finishPanels(trimMesh,dims,false,detailed)
  contactShadow(root,dims,spec.model)
  const wheelsUpdate=addWheels(root,{...spec,frontTire:original.frontTire,rearTire:original.rearTire},dims,detailed)
  const lamps=addLights(root,spec,dims,detailed,{brakes,drop})
  const glints=root.getObjectByName("Lamp glints")
  if(glints)fit(glints)
  const tips=addExhaust(root,spec,dims,detailed,drop)
  if(tips)fit(tips)
  const driver=seatDriver(root,spec,spec.model,detailed,drop)
  driver.scale.multiply(new THREE.Vector3(sx,sy,1))
  driver.position.x*=sx
  driver.position.y=(driver.position.y+drop)*sy-drop
  driver.position.z+=shift(driver.position.z)
  root.userData.head.copy(driver.userData.helmetCenter).multiply(driver.scale).add(driver.position)
  root.userData.update=(speed=0,steer=0,braking=false,dt=0)=>{
    brakes.color.setScalar(braking?3.2:.87)
    lamps(speed,steer,braking,dt)
    driver.userData.update(speed,steer,braking,dt)
    wheelsUpdate(speed,steer,dt)
  }
  return root
}

// Preserve the shape and setup of pre-update custom builds.
function legacyCar(spec={},detailed=true){
  const {color='#ffbf10',accent='#16181c',body='gt'}=spec;
  const number=Number.isFinite(+spec.number)?Math.abs(Math.round(+spec.number))%100:0;
  const [,engine,chassis,tireType,brakes,aero]=spec.part||[];
  const gt=body==='gt', hyper=body==='hyper',muscle=body==='muscle', coupe=!(gt||hyper||muscle);
  const root=new THREE.Group();root.name=spec.name||'Aftershift GT';
  const paint=new Surface(),hard=new Surface(),glass=new Surface(),red=new Surface(),led=new Surface();
  const hd=detailed;
  const front=-2.27, back=2.225;
  // z, half-track, deck and shoulder heights. The wider rear haunch
  // and pinched centre show up both as a silhouette and in reflections.
  const station=loft([
    [front,muscle?.902:hyper?.78:.831,muscle?.675:hyper?.462:.545,muscle?.727:.606],
    [-2.11,.926,muscle?.767:hyper?.55:.651,muscle?.824:.752],
    [-1.81,.976,muscle?.826:hyper?.625:.714,.86],
    [-1.41,.991,muscle?.843:hyper?.656:.742,muscle?.926:.903],
    [-.99,.964,muscle?.855:hyper?.688:.754,.868],
    [-.55,.935,muscle?.872:hyper?.722:.79,.866],
    [0,hyper?.898:.925,muscle?.88:hyper?.733:.815,muscle?.908:.875],
    [.56,.952,muscle?.898:hyper?.748:.848,.919],
    [1.06,.996,muscle?.919:hyper?.775:.876,.979],
    [1.39,1.01,muscle?.926:hyper?.797:.895,hyper?.93:.995],
    [1.82,1.003,muscle?.915:hyper?.811:.892,hyper?.886:.961],
    [2.07,.971,muscle?.895:hyper?.815:.883,hyper?.862:.926],
    [back,muscle?.929:hyper?.87:.91,muscle?.882:hyper?.817:.897,hyper?.846:.907]
  ]);
  function bend(t,z){
    const a=Math.abs(t);
    return z-Math.sign(z)*(muscle?.085:.153)*(.68*a*a+.32*a**7)*smooth(1.8,2.25,Math.abs(z));
  }
  function deck(t,z,lift=0){
    const [,w,h,f]=station(z),a=Math.abs(t);
    return [t*w,mix(h,f,smooth(.33,.84,a))-.021*a*a-.053*smooth(.84,1,a)+lift,bend(t,z)];
  }
  const zs=[front,-2.17,-2.075,-1.9,-.84,-.58,0,.49,.86,1.87,2.045,2.155,back];
  for(const side of sides){
    const axle=side*1.365;
    zs.push(axle-.392,...range(hd?18:10,-pi/2,pi/2).map(t=>axle+.388*Math.sin(t)),axle+.392);
  }
  zs.sort((a,b)=>a-b);
  const ts=hd?[0,.12,.25,.4,.51,.59,.68,.75,.8,.84,.885,.91,.94,.97,.988,1]:[0,.34,.58,.71,.85,.94,1];
  function lower(z){
    const dx=Math.abs(Math.abs(z)-1.365);
    return dx<=.38801?.348+Math.sqrt(Math.max(0,.388**2-dx*dx)):.132;
  }
  function flank(side,z,y,lift=0){
    const [,hi,z1]=deck(1,z), [,w]=station(z);
    const t=clamp((hi-y)/(hi-.13)),door=1-smooth(.72,1.27,Math.abs(z));
    const dent=(.018+.038*door)*(t*.82+.48*smooth(.21,.74,t)-.58*smooth(.71,1,t));
    return [side*(w-dent+lift),y,z1];
  }
  const end=(s,t,y,l=0)=>{
    const z=s<0?front:back, [,w]=station(z);
    return [t*(w-.014*clamp(1-y/.71)),y,bend(t,z)+s*l];
  };
  const seatKey='original-'+body
  const cabinFront=hyper?-1.16:muscle?-.773:-.94
  const cabinBack=hyper?1.65:muscle?1.343:coupe?1.677:1.718
  const stripes=muscle?[[.038,.207],[.224,.247]]:hyper?[[.012,.096]]:gt?[[.023,.17],[.195,.218]]:[[.018,.113],[.131,.151]];
  for(const s of sides){
    cabinDeck({model:seatKey,s,paint,hard,color,cuts:ts,rings:zs,deck,start:cabinFront,finish:cabinBack,waist:.872})
    const heights=hd?[0,.1,.2,.44,.77,.93,1]:[0,.3,.8,1];
    paint.grid(color,heights,zs,(v,z)=>flank(s,z,mix(deck(1,z)[1],lower(z),v)));
    hard.grid(rubber,[0,1],zs,(v,z)=>flank(s,z,lower(z),-.24*v));
    // Lower sill, a narrow painted insert and separated side splitter.
    hard.box(carbon,s*.919,.122,0,.125,.077,1.94);
    paint.box(accent,s*.982,.119,0,.008,.022,1.92);
    if(hd){
      for(const side of sides){
        const arch=range(24,-pi/2,pi/2);
        hard.grid(rubber,[0,.012],arch,(u,a)=>flank(s,1.365*side+Math.sin(a)*(.388+u),.348+Math.cos(a)*(.388+u),.004));
        // Wheel well liner, inside the flared lip.
        hard.grid(jet,[.16,.77],arch,(x,a)=>[x*s,.348+.381*Math.cos(a),1.365*side+.381*Math.sin(a)]);
      }
    }
    for(const edge of sides){
      const z=s<0?front:back;
      paint.grid(color,ts,heights,(t,y)=>end(s,edge*t,mix(.13,deck(t,z)[1],y)));
      paint.grid(color,heights,[0,1],(v,u)=>{
        const y=mix(.13,deck(1,z)[1],v);
        return u?end(s,edge,y):flank(edge,z,y);
      });
    }
    for(const [a,b] of stripes){
      paint.grid(accent,[a,b],[front,-2.17,-2.075,-1.9,-1.69,-1.41,-1.21,-.98,-.8,-.57],(t,z)=>deck(s*t,z,.006));
      paint.grid(accent,[a,b],[1.2,1.39,1.65,1.87,2.045,2.155,back],(t,z)=>deck(s*t,z,.006));
      for(const endSide of sides){
        const top=deck(0,endSide<0?front:back)[1];
        paint.grid(accent,[a,b],[endSide<0?.35:.69,top],(t,y)=>end(endSide,s*t,y,.006));
      }
    }
    if(hd){
      hard.grid(carbon,[.528,.536],range(12,-2.22,-.845),(t,z)=>deck(s*(t+(z+2.2)*.086),z,.005));
      hard.grid(carbon,[.772,.78],range(6,1.45,back),(t,z)=>deck(s*t,z,.006));
      // Side door shut lines and flush door handle.
      for(const za of [-.831,.586])hard.grid(carbon,[0,.007],range(9,.19,.81),
        (dz,y)=>flank(s,za+dz+(za>0?.146:-.067)*smooth(.19,.67,y),y,.0085));
      hard.grid(carbon,[.18,.188],range(9,-.829,.59),(y,z)=>flank(s,z,y,.009));
      hard.grid(rubber,[.693,.722],[.446,.627],(y,z)=>flank(s,z,y,.008));
      hard.grid(steel,[.711,.719],[.455,.62],(y,z)=>flank(s,z,y,.011));
    }
    // Side livery swept up over the rear wheel arch.
    const sash=(u,v,k=0)=>{
      const z=mix(-.875,gt||hyper?.587:.927,v)+.025*u;
      return flank(s,z,.209+.218*v*v+.109*u,.022+k);
    };
    paint.grid(accent,[0,1],range(10),sash);
    if(hd)paint.grid(accent,[-.34,-.173],range(7),sash);
    if(hyper||gt){
      const inlet=(u,v,l)=>flank(s,mix(.412+.186*v,.955-.037*v,u),mix(.239+.091*u,.521+.161*u,v),.035+l);
      hard.grid(jet,range(4),range(2),(u,v)=>inlet(u,v,0));
      hard.grid(trim,[0,1],[.88,.98],(u,v)=>inlet(u,v,.006));
      for(let i=0;i<(hd?3:1);i++)hard.grid(carbon,[.05,.99],[.15+i*.23,.19+i*.23],(u,v)=>inlet(u,v,.01));
    }
    const door=(u,v,l=0)=>{
      const z=-.074-.483*(u-.5)*s+.05*(1-v),y=.735-v*.398;
      return [s*((hyper?.92:.946)+.094*(y-.69)+l),y,z];
    };
    hard.quad(jet,(u,v)=>door(u,v));
    hard.grid(white,[.033,.96],[.893,.937],(u,v)=>door(u,v,.001));
    raceNumber(hard,number,(u,v)=>door(.108+.799*u,.08+.73*v,.002),white);
  }
  hard.box(recess,0,.155,0,1.59,.135,4.278);

  // Cabin. The central skin, A/C pillars and window gaskets follow the
  // same station curves, so the highlights run continuously across the roof.
  const roofHeight=hyper?1.135:muscle?1.335:gt?1.226:1.275;
  const a=cabinFront;
  const b=hyper?-.162:muscle?-.106:-.138;
  const c=hyper?.615:muscle?.806:coupe?.802:.666;
  const d=cabinBack;
  const cabin=loft([
    [a,deck(0,a)[1]+.017,.76],
    [a+.153,deck(0,a)[1]+.013+(roofHeight-deck(0,a)[1])*.176,.735],
    [b-.125,roofHeight-.082,.626],[b,roofHeight-.037,.602],
    [.212,roofHeight,.591],[c,roofHeight-.024,.584],
    [c+.147,roofHeight-.069,.595],
    [d-.126,deck(0,d)[1]+.061,.664],
    [d,deck(0,d)[1]+.019,.7]
  ]);
  const shell=(t,z,l=0)=>{
    const [,top,width]=cabin(z);
    return [t*width,top-.043*t*t+.051*t*t*(1-smooth(a,b,z)+smooth(c,d,z))+l,z];
  };
  const windowSide=(s,t,z,l=0)=>{
    const p=deck(.872,z),q=shell(1,z);
    return [s*(mix(p[0],q[0],t)+.019*Math.sin(t*pi)+l),mix(p[1]-.018,q[1],t),z];
  };
  const cross=hd?range(14,-1,1):range(6,-1,1);
  const windshield=range(hd?11:6,a,b), roof=range(hd?9:5,b,c),rear=range(hd?11:6,c,d);
  glass.grid(white,cross,windshield,shell);
  paint.grid(chassis===2?carbon:color,cross,roof,shell);
  glass.grid(white,cross,rear,shell);
  if(hd){
    // Sun strip and an interior dark edge under the glass.
    hard.grid(jet,cross,[b-.158,b-.098,b-.064,b],(t,z)=>shell(t,z,.009));
    motif(hard,(u,v)=>shell((.5-u)*.935,b-.036-v*.113,.015));
    hard.grid(jet,cross,[a,a+.058],(t,z)=>shell(t,z,.006));
    hard.grid(jet,cross,[c,c+.036],(t,z)=>shell(t,z,.004));
    hard.grid(jet,cross,[d-.092,d],(t,z)=>shell(t,z,.0045));
    const blade=(v,z)=>shell(mix(.823,-.269,v),z+v*.067,.012);
    hard.grid(carbon,range(10),[a+.116,a+.131],blade);
    hard.grid(trim,range(6),[a+.052,a+.066],(v,z)=>shell(mix(-.697,.06,v),z+.108*v,.019));
    if(hyper||gt)for(let i=0;i<(hyper?7:3);i++){
      const z=d-.165-i*(hyper?.095:.062);
      hard.grid(carbon,range(10,-.833,.833),[z-.031,z],(u,v)=>shell(u,v,.017));
      hard.grid(trim,range(10,-.833,.833),[z-.008,z],(u,v)=>shell(u,v,.02));
    }
    if(hyper||gt){
      // Thin roof-mounted radio aerial.
      hard.box(jet,0,roofHeight+.011,.518,.056,.033,.082);
      hard.quad(rubber,(u,v)=>[(u-.5)*.009,roofHeight+.169*v,.521+.027*v]);
      hard.quad(rubber,(u,v)=>[0,roofHeight+.169*v,.521+.027*v+(u-.5)*.009]);
    }
  }
  for(const s of sides){
    for(const [ta,tb] of stripes)paint.grid(accent,[ta,tb],roof,(t,z)=>shell(t*s*1.31,z,.004));
    const zList=[...windshield,...roof.slice(1),...rear.slice(1)];
    const across=hd?[0,.05,.33,.68,.886,.964,1]:[0,.45,.88,1];
    // Painted sail panels, interrupted by inset windows.
    const place=(t,z)=>windowSide(s,t,z);
    const start=zList.findIndex(z=>z>a+.138);
    const stop=zList.findIndex(z=>z>c+(muscle?.25:.412));
    paint.grid(color,across,zList.slice(0,start+1),place);
    glass.grid(white,across,zList.slice(start,stop+1),place);
    paint.grid(color,across,zList.slice(stop),place);
    paint.grid(color,[.916,1],zList,(t,z)=>shell(s*t,z,.003));
    paint.grid(color,[.938,1],zList,(t,z)=>windowSide(s,t,z,.002));
    if(hd){
      hard.grid(carbon,[.887,.917],windshield,(t,z)=>shell(t*s,z,.003));
      hard.grid(carbon,[.887,.917],rear,(t,z)=>shell(t*s,z,.003));
      hard.grid(jet,[.843,.938],zList,(t,z)=>windowSide(s,t,z,.003));
      hard.grid(jet,[.014,.083],zList,(t,z)=>windowSide(s,t,z,.003));
      hard.grid(jet,across,[.43,.486],(t,z)=>windowSide(s,t,z-.065*t,.008));
      hard.grid(trim,across,[.43,.445],(t,z)=>windowSide(s,t,z-.065*t,.011));
      // Rectangular dive planes gently rising out of the front valance.
      if(!muscle&&aero!==0)for(const k of [0,1]){
        hard.grid(carbon,[0,1],range(4),(v,t)=>flank(s,-2.208+.366*t,.219+k*.086+.115*t*t,.089*(1-t*.6)*v));
      }
    }
    // Mirrored aero pods and their stalks.
    const podZ=muscle?-.452:-.58;
    const podY=hyper?.876:muscle?1.014:.96;
    hard.quad(jet,(u,v)=>[s*(.776+.25*u),podY-.107+.11*u+.033*v,podZ+.02*u]);
    hard.quad(carbon,(u,v)=>[s*(.779+.251*u),podY-.107+.11*u,podZ+.02*u+.066*v]);
    const pod=(t,u)=>[s*(1.015+.126*Math.sin(t)*u),podY+.049*Math.cos(t)*u,podZ+.071*u-.039];
    paint.grid(accent,range(hd?14:8,0,tau),[0,.73,1],pod);
    hard.grid(carbon,range(hd?14:8,0,tau),[.87,1],(t,u)=>[pod(t,u)[0],pod(t,u)[1],podZ+.033]);
    glass.grid(0xeeeeff,range(hd?14:8,0,tau),[0,.87],(t,u)=>[pod(t,u)[0],pod(t,u)[1],podZ+.033]);
  }

  // Front splitter, lower ducts, intakes and swept light housings.
  const faceGrid=hd?range(28,-1,1):range(12,-1,1);
  for(const side of sides){
    hard.grid(jet,faceGrid,[0,1],(t,v)=>end(side,1.053*t,.092+.054*v,.068));
    hard.grid(carbon,faceGrid,[0,1],(t,v)=>end(side,1.053*t,.146,.068-v*.408));
  }
  const grille=(u,v,l=0)=>end(-1,u*(muscle?.73:.695-.12*v),.166+(muscle?.33:hyper?.212:.254)*v,.016+l);
  hard.grid(recess,faceGrid,[0,1],grille);
  if(hd){
    for(let i=0;i<6;i++)hard.grid(carbon,faceGrid,[.093+i*.144,.121+i*.144],(u,v)=>grille(u,v,.006));
    for(let i=-3;i<=3;i++) hard.grid(trim,[i*.21,i*.21+.012],[0,1],(u,v)=>grille(u,v,.012));
  }
  if(muscle){
    hard.grid(jet,faceGrid,[.514,.664],(t,y)=>end(-1,t*.971,y,.011));
    hard.grid(steel,faceGrid,[.51,.52],(t,y)=>end(-1,t*.971,y,.016));
  }
  for(const s of sides){
    const duct=(u,v,l=0)=>end(-1,s*mix(muscle?.77:.7-.073*v,.951,u),.193+.239*v,.014+l);
    hard.grid(recess,[0,.45,1],[0,1],duct);
    if(hd)for(const t of [.26,.74]){
      hard.grid(trim,[0,.45,1],[t,t+.051],(u,v)=>duct(u,v,.01));
    }
    if(muscle){
      for(let i=0;i<2;i++){
        const head=(u,v,l=0)=>end(-1,s*(.651+.189*i+.071*u*Math.sin(v)),.591+.059*u*Math.cos(v),.033+l);
        hard.grid(trim,[0,1],range(hd?18:8,0,tau),head);
        led.grid(white,[.77,1],range(hd?18:8,0,tau),(u,v)=>head(u,v,.005));
        led.grid(0xd8e7ff,[0,.44],range(hd?18:8,0,tau),(u,v)=>head(u,v,.005));
      }
      const scoop=(x,v,k=1)=>deck(s*x,-1.542+.444*v,(.059-.055*v*v)*k+.005);
      hard.grid(carbon,[0,.074,.18,.25],[0,.32,.66,1],scoop);
      hard.grid(trim,[0,.32,.66,1],[0,1],(v,u)=>scoop(.25,v,u));
      hard.grid(jet,[0,.25],[0,1],(x,v)=>scoop(x,0,v));
      if(hd)for(let j=0;j<3;j++){
        hard.grid(rubber,[0,.216],[.14+j*.163,.202+j*.163],(x,v)=>deck(s*x,-1.542+.444*v,.070-.055*v*v));
      }
    }else{
      const light=(u,v,l=0)=>{
        const t=mix(.476+.145*v,.929,u);
        const z=-2.241+.106*u+.032*u*u+v*(.045+u*(hyper?.378:.265));
        return deck(s*t,z,.014+l);
      };
      const steps=range(hd?10:5);
      hard.grid(jet,steps,[0,.35,.7,1],light);
      led.grid(white,steps,[.041,.205],(u,v)=>light(u,v,.007));
      led.grid(0xe3f3ff,steps,[.725,.836],(u,v)=>light(u,v,.007));
      if(hd){
        led.grid(white,[.945,.999],[0,.5,1],(u,v)=>light(u,v,.009));
        for(let i=0;i<3;i++)
          led.grid(0xcae0fc,[.374+.17*i,.477+.17*i],[.325,.566],(u,v)=>light(u,v,.009));
      }
      const vent=(t,z,l=0)=>deck(s*(t+(.16*(z+1.81))),z,.009+l);
      hard.grid(jet,[.292,.469],range(hd?8:4,-1.81,-1.24),vent);
      if(hd)for(let i=0;i<6;i++)
        hard.grid(trim,[.292,.469],[-1.78+.094*i,-1.753+.094*i],(t,z)=>vent(t,z,.009));
    }
    if((hyper||gt)&&hd){
      for(let i=0;i<5;i++){
        const z=-1.36+i*.073;
        hard.grid(carbon,[.684,.781,.841,.892],[z,z+.039],(x,t)=>deck(x*s,t,.009));
      }
    }
  }
  if(hd){
    const faceY=muscle?.592:hyper?.431:.504;
    const points=[-.052,0,.052];
    hard.grid(steel,points,[0,1],(u,v)=>end(-1,u*(.266+.75*v),faceY+.032*v-.021,.025));
    hard.grid(jet,points,[0,1],(u,v)=>end(-1,u*(.184+.56*v),faceY+.022*v-.016,.027));
  }
  // Rear diffuser and exposed exhaust housings.
  const tail=(u,v,l=0)=>end(1,u*(.928-.092*v),.133+.295*v,.021+l);
  hard.grid(jet,faceGrid,[0,1],tail);
  hard.grid(0x111317,faceGrid,[.222,.315],(u,v)=>tail(u,v,.018));
  hard.grid(trim,faceGrid,[.943,1],(u,v)=>tail(u,v,.014));
  for(let i=-3;i<=3;i++){
    const x=i*.171;
    hard.grid(carbon,[-.011,.011],[0,1],(v,u)=>[x+v,.106+.213*u,2.325-.055*u-.13*x*x]);
    for(const s of sides)hard.face(jet,[[x+.011*s,.106,2.325-.13*x*x],[x+.011*s,.318,2.269-.13*x*x],
      [x+.011*s,.31,2.07],[x+.011*s,.096,2.07]]);
  }
  const rearVent=(t,v,l=0)=>end(1,t*(hyper?.932:.756),.463+v*(hyper?.16:.105),.017+l);
  hard.grid(recess,faceGrid,[0,1],rearVent);
  if(hd){
    for(let i=-13;i<=13;i++)hard.grid(carbon,[i*.071-.009,i*.071+.009],[.014,.99],(t,v)=>rearVent(t+.012*v,v,.005));
    hard.grid(trim,faceGrid,[.908,.975],(t,v)=>rearVent(t,v,.009));
  }
  for(const s of sides){
    const pipes=hyper?1:(engine==null?(muscle||gt):engine>=2)?2:1;
    for(let i=0;i<pipes;i++){
      const r=hyper?.085:pipes===2?.065:.087;
      const x=s*(hyper?.171:.579+.142*i),y=hyper?.511:.307;
      const z=end(1,x/.92,y,.082)[2];
      const tube=(layer,col,r1,r2,d1,d2)=>layer.grid(col,range(hd?22:10,0,tau),[0,1],(t,v)=>
        [x+Math.cos(t)*mix(r1,r2,v),y+Math.sin(t)*mix(r1,r2,v),z+mix(d1,d2,v)]);
      tube(hard,steel,r,r,-.172,-.006);
      tube(hard,alloy,r,r*.827,-.006,0);
      tube(hard,recess,r*.827,0,0,-.01);
      if(hd)tube(hard,carbon,r*.829,r*.713,-.0003,-.0005);
    }
    // Secondary markers mounted low and outboard.
    if(hd){
      // Brake cooling outlet behind each rear wheel.
      const outlet=(u,v,l=0)=>flank(s,mix(1.823,2.098-.083*v,u),mix(.197+.046*u,.556-.02*u,v),.017+l);
      hard.grid(jet,range(6),range(4),outlet);
      for(const h of [.198,.388,.578,.768])
        hard.grid(trim,range(5),[h,h+.063],(u,v)=>outlet(u,v,.011));
    }
    hard.grid(ruby,[.788,.863,.96],[.412,.452],(t,y)=>end(1,s*t,y,.039));
    if(hd)red.grid(0xc5110b,[.81,.89,.944],[.425,.441],(t,y)=>end(1,s*t,y,.044));
  }
  const fascia=(u,v,l=0)=>end(1,.974*u,mix(hyper?.628:.601,hyper?.771:.822,v)-.031*u*u,.019+l);
  hard.grid(jet,faceGrid,[0,1],fascia);
  hard.grid(trim,faceGrid,[0,.038],(u,v)=>fascia(u,v,.004));
  if(!coupe&&!muscle){
    red.grid(0xf73720,faceGrid,[.435,.521],(u,v)=>fascia(u,v,.007));
    red.grid(0xee1b16,faceGrid,[.591,.645],(u,v)=>fascia(u,v,.007));
  }
  for(const s of sides){
    const tList=range(hd?12:6);
    if(coupe){
      for(let i=0;i<2;i++){
        const loop=(t,r,l=0)=>fascia(s*(.618+.215*i+.096*r*Math.sin(t)),.502+.389*r*Math.cos(t),.018+l);
        hard.grid(ruby,range(hd?28:10,0,tau),[0,1.06],loop);
        red.grid(signal,range(hd?28:10,0,tau),[.689,1],(u,v)=>loop(u,v,.005));
        red.grid(0xf91611,range(hd?18:8,0,tau),[0,.344],(u,v)=>loop(u,v,.006));
      }
    }else if(muscle){
      for(let i=0;i<3;i++){
        const lens=(u,v,l=0)=>fascia(s*(.451+.168*i+.114*u+.059*v),.131+.718*v,.016+l);
        hard.quad(ruby,lens);
        red.grid(signal,[.053,.923],[.08,.946],(u,v)=>lens(u,v,.007));
        if(hd)red.grid(0xffa892,[.331,.614],[.129,.843],(u,v)=>lens(u,v,.008));
      }
    }else{
      const band=(u,v,l=0)=>fascia(s*(.366+.59*u+.042*v),mix(.187+.234*u,.832+.066*u,v),.013+l);
      hard.grid(ruby,tList,[0,1],band);
      red.grid(signal,tList,[.084,.303],(u,v)=>band(u,v,.008));
      red.grid(0xff6247,tList,[.695,.966],(u,v)=>band(u,v,.008));
      red.grid(signal,[.931,.999],[0,1],(u,v)=>band(u,v,.009));
      if(hd)for(let k=0;k<6;k++){
        red.grid(0xff301d,[.511+.068*k,.549+.068*k],[.369,.604],(u,v)=>band(u,v,.009));
      }
    }
    led.grid(0xedeee5,[.361,.477],[.095,.175],(u,v)=>fascia(s*u,v,.022));
  }
  // Carbon plate, raised enamel marque and a centre rain lamp.
  hard.grid(jet,[-.243,.243],[.602,.783],(u,v)=>[u,v,back+.048]);
  hard.grid(trim,[-.225,.225],[.608,.617],(u,v)=>[u,v,back+.05]);
  wordmark(hard,(u,v)=>[(u-.5)*.377,.752-.106*v,back+.054]);
  if(hd){
    for(const s of sides)hard.box(steel,s*.211,.674,back+.055,.015,.014,.006);
    if(!hyper)for(let i=-2;i<=2;i++)red.grid(0xff2613,[i*.023-.008,i*.023+.008],[.492,.538],(u,v)=>end(1,u,v,.045));
    const high=(u,v)=>shell(u,c+.068+v*.036,.022);
    red.grid(0xe32216,range(8,-.285,.285),[0,1],high);
  }
  // Adjustable aero silhouette. A low ducktail on the coupe and muscle car,
  // a two-element carbon airfoil on the high downforce models.
  if(aero===2 || (aero==null&& (gt||hyper)) || (aero===1 && hyper)){
    const h=hyper?(aero===1?1.015:1.127):muscle?1.306:1.254, width=hyper?1.028:1.006,center=hyper?2.068:2.042;
    const wing=(t,u,l=0)=>[width*t,h+.063*(u-.5)+.022*t*t-.013*Math.sin(pi*u)+l,center+.315*(u-.5)+.056*t*t];
    const span=range(hd?20:8,-1,1),chord=hd?[0,.135,.35,.66,.882,1]:[0,.42,1];
    hard.grid(carbon,span,chord,wing);
    hard.grid(rubber,span,chord,(t,u)=>wing(t,u,-.028));
    hard.grid(jet,span,[-.028,0],(t,l)=>wing(t,0,l));
    hard.grid(trim,span,[-.028,0],(t,l)=>wing(t,1,l));
    paint.grid(color,span,[.909,.967],(t,u)=>wing(t,u,.0025));
    for(const s of sides){
      const base=hyper?.492:.411;
      for(const k of sides)hard.face(carbon,[
        [s*base+.011*k,.834,1.882],[s*base+.011*k,.842,2.108],
        [s*base+.011*k,h-.016,2.153],[s*base+.011*k,h-.047,1.928]
      ]);
      hard.quad(trim,(u,v)=>[s*base+.011*(u*2-1),mix(.834,h-.016,v),mix(2.108,2.153,v)]);
      hard.box(rubber,s*base,.914,2,.081,.067,.288);
      const plate=(u,v,l=0)=>[s*(width+l),h-.104+.225*v+.048*u,center-.157+.438*u-.028*v];
      hard.quad(carbon,plate);
      paint.grid(color,[0,1],[.868,.999],(u,v)=>plate(u,v,.002));
      if(hd){
        motif(hard,(u,v)=>plate(.5-s*(u-.5)*.714,.711-.339*v,.004));
        hard.quad(jet,(u,v)=>plate(u,v,-.005));
      }
    }
  }else{
    const span=range(hd?24:10,-.921,.921);
    const lipHeight=aero===0?.029:muscle?.085:.074;
    const lip=(u,v,k=0)=>deck(u,2.071+v*.16,.019+lipHeight*v+k);
    hard.grid(carbon,span,[0,1],lip);
    hard.grid(jet,span,[-lipHeight,0],(u,v)=>lip(u,1,v));
    paint.grid(accent,span,[.834,1],(u,v)=>lip(u,v,.004));
  }

  const base={side:THREE.DoubleSide,vertexColors:true};
  const painted=hd?new THREE.MeshPhysicalMaterial({...base,roughness:.211,metalness:.31,clearcoat:1,clearcoatRoughness:.091,envMapIntensity:1.38}):
    new THREE.MeshStandardMaterial({...base,metalness:.29,roughness:.236});
  furnishCabin(hard,seatKey,hd,spec.driver?.accent)
  paint.mesh(root,painted);
  hard.mesh(root,new THREE.MeshStandardMaterial({...base,metalness:.363,roughness:.393}));
  const windows=glass.mesh(root,new THREE.MeshStandardMaterial({...base,color:0x13273c,metalness:.33,roughness:.081,envMapIntensity:1.38,transparent:true,opacity:.33,depthWrite:false}),false)
  windows.name='Glazing'
  windows.renderOrder=2
  const driver=seatDriver(root,spec,seatKey,hd)
  const brakeMat=new THREE.MeshBasicMaterial({...base,toneMapped:false});
  red.mesh(root,brakeMat,false);
  led.mesh(root,new THREE.MeshBasicMaterial({...base,toneMapped:false}),false);
  contactShadow(root);
  const updateWheels=wheels(root,hd,hyper,muscle,tireType,brakes);
  root.userData.update=(speed=0,steering=0,braking=false,dt=0)=>{
    driver.userData.update(speed,steering,braking,dt)
    updateWheels(speed,steering,dt);
    brakeMat.color.setScalar(braking?3.1:.87);
  };
  return root;
}
