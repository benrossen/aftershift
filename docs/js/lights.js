// Add optical effects directly to the car's real lamp surfaces. All distances
// below are model-space metres with the car facing -Z.
import * as T from './three.module.js'

const bulbs={warm:0xffb158,ice:0x65caff,yellow:0xffdf21,aqua:0x16ffe4,purple:0xb277ff,pink:0xff428b,off:0x252e39}
const lenses={smoke:0x741627,cherry:0xf50845,amber:0xff8521,ice:0x70dcff}
const neon={white:0xe8f2ff,ice:0x3594ff,aqua:0x00ffdc,purple:0xa736ff,pink:0xff1680,red:0xff210d,lime:0xa3ff07,yellow:0xffdb07}

// Centre of each projector or rear lamp cluster on the right half of the
// vehicle. Long multi-element units get a separate glint for each optic.
const sockets={
 miata:   [[[.514,.751,-1.833]],[[.425,.588,2.007]]],
 e30:     [[[.406,.598,-2.222],[.601,.598,-2.209]],[[.532,.634,2.201]]],
 sti:     [[[.459,.598,-2.237],[.611,.626,-2.195]],[[.609,.812,2.189]]],
 mustang: [[[.647,.659,-2.351]],[[.566,.806,2.378]]],
 supra:   [[[.535,.720,-1.986]],[[.513,.719,2.139]]],
 c8:      [[[.629,.654,-2.073]],[[.594,.734,2.24]]],
 gt3rs:   [[[.741,.727,-2.015]],[[.589,.746,2.206]]],
 f40:     [[[.584,.465,-2.023]],[[.551,.633,2.174],[.748,.633,2.159]]],
 svj:     [[[.647,.633,-2.006]],[[.639,.687,2.377]]]
}
const rgb=hex=>new T.Color(hex).convertLinearToSRGB()

// Both effects use premultiplied additive color, including alpha for the
// transparent garage canvas. No dynamic shadows, spotlight passes or bloom.
function effect(root,name,geometry,uniforms,vertexShader,fragmentShader){
 const material=new T.ShaderMaterial({
   uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,
   blending:T.AdditiveBlending,premultipliedAlpha:true,toneMapped:false
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.name=name
 mesh.renderOrder=3
 root.add(mesh)
 return mesh
}

function glints(root,model,drop,uniforms){
 const coords=[],uvs=[],faces=[],directions=[]
 const [front,rear]=sockets[model]
 for(const dir of [-1,1]){
  if(dir===-1&&!uniforms.brightness.value)continue
  for(const side of [-1,1])for(const [x,y,z] of dir<0?front:rear){
   const i=coords.length/3
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    coords.push(x*side,y-drop,z)
    uvs.push(u,v)
    directions.push(dir)
   }
   faces.push(i,i+1,i+2,i,i+2,i+3)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geo.setAttribute('direction',new T.Float32BufferAttribute(directions,1))
 geo.setIndex(faces)
 // The quads face the camera but light escapes only along the optic's axis.
 // A small view-space bias lets the glow spill just past the bezel.
 const m=effect(root,'Lamp glints',geo,uniforms,`
   attribute float direction;
   varying vec2 local;
   varying float facing;
   varying float front;
   void main(){
     front=step(direction,0.0);
     vec4 p=modelViewMatrix*vec4(position,1.);
     vec3 axis=normalize((modelViewMatrix*vec4(0.0,0.0,direction,0.0)).xyz);
     facing=smoothstep(.06,.85,dot(axis,-normalize(p.xyz)));
     p.xy+=uv*vec2(.36,.22);
     p.z+=.062;
     local=uv;
     gl_Position=projectionMatrix*p;
   }`,`
   varying vec2 local;
   varying float facing;
   varying float front;
   uniform vec3 headHue;
   uniform vec3 tailHue;
   uniform float brightness;
   uniform float tailGlow;
   uniform float braking;
   void main(){
     vec2 uv=abs(local);
     vec2 p=uv*vec2(1.45,1.0);
     float radius=dot(p,p);
     float scatter=.34*exp(-4.5*radius)+.44*exp(-30.*radius);
     float streak=exp(-uv.y*42.)*pow(max(0.,1.-uv.x),2.0);
     float center=exp(-radius*130.);
     float power=mix(mix(tailGlow,.98,braking),brightness,front)*facing;
     vec3 hue=mix(mix(tailHue,vec3(1.,.10,.025),braking),headHue,front);
     vec3 glow=(hue*(scatter+.41*streak)+center*.24)*power;
     gl_FragColor=vec4(glow,max(glow.r,max(glow.g,glow.b)));
   }`)
 m.frustumCulled=false
}

function ground(root,spec,dims,uniforms){
 const flood=spec.beams==='high'
 const beam=uniforms.brightness.value>0 && (flood||spec.beams==='low')
 const under=neon[spec.glow]
 if(!under&&!beam)return
 const w=dims.width*.5,l=dims.length*.5
 const rear=l+(under ? .92 : 0)
 const front=l+(beam?(flood?8.5:4.9):.9)
 // One shallow decal for all of the colored light reaching the road.
 const geometry=new T.PlaneGeometry(beam?6.2:dims.width+2.1,rear+front)
 geometry.rotateX(-Math.PI*.5).translate(0,.037,(rear-front)*.5)
 const data={
   headHue:uniforms.headHue,
   neonHue:{value:rgb(under||0)},
   carSize:{value:new T.Vector2(w,l)},
   preview:{value:false},
   beamPower:{value:beam?(flood ? .38 : .24):0},
   reach:{value:front-l}
 }
 effect(root,'Light spill',geometry,data,`
   varying vec2 road;
   varying vec4 screen;
   void main(){
     road=position.xz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     screen=gl_Position;
   }`,`
   varying vec2 road;
   varying vec4 screen;
   uniform bool preview;
   uniform vec3 headHue;
   uniform vec3 neonHue;
   uniform vec2 carSize;
   uniform float beamPower;
   uniform float reach;
   void main(){
     // Rounded rectangular perimeter following the sills and bumpers.
     vec2 k=abs(road)-carSize;
     vec2 p=max(k+vec2(.25,.33),vec2(0.));
     float edge=length(p)-.31;
     float aura=.7*exp(-edge*edge*27.)+.30*exp(-edge*edge*5.);
     float tube=.47*exp(-edge*edge*360.);
     vec3 light=neonHue*(aura+tube)*.82;
     // Headlamps produce two overlapping, tapered cones in front of the car.
     float z=-road.y-carSize.y;
     if(z>0.&&beamPower>0.){
       float t=z/(preview?reach*.38:reach);
       float width=.28+.98*t;
       vec2 x=(road.x+vec2(-1.,1.)*carSize.x*.66)/width;
       vec2 pools=exp(-x*x);
       float fade=smoothstep(0.,.12,t)*(1.-smoothstep(.19,1.,t));
       if(preview){
         vec2 ndc=abs(screen.xy/screen.w);
         fade*=1.-smoothstep(.69,.99,max(ndc.x,ndc.y));
       }
       light+=headHue*beamPower*(pools.x+pools.y)*fade;
     }
     if(preview){
       vec2 v=abs(screen.xy/screen.w);
       light*=1.-smoothstep(.84,.999,max(v.x,v.y));
     }
     gl_FragColor=vec4(light,max(light.r,max(light.g,light.b)));
   }`)
}

export function addLights(root,spec,dims,detailed,{brakes,drop=0}){
 const led=root.children.find(o=>o.material?.isMeshBasicMaterial&&o.material.vertexColors&&o.material!==brakes)
 const stop=root.children.find(o=>o.material===brakes)
 if(!led||!stop||!sockets[spec.model])return ()=>{}
 const bulb=bulbs[spec.headlights]
 const lens=lenses[spec.tails]
 const off=spec.headlights==='off'
 const beam=spec.beams
 const boost=off?1:beam==='high'?1.8:beam==='low'?1.22:1
 if(bulb||boost!==1){
  const {position,color}=led.geometry.attributes
  const shade=new T.Color(bulb)
  for(let i=0;i<position.count;i++){
   // Reverse lamps share a mesh with the headlamps. Indicators have very
   // little blue in linear RGB, so leave those amber in all configurations.
   if(position.getZ(i)>-1||color.getZ(i)<.1)continue
   const r=color.getX(i),g=color.getY(i),b=color.getZ(i)
   if(bulb){
    const level=(.3*r+.49*g+.21*b)*boost
    color.setXYZ(i,shade.r*level,shade.g*level,shade.b*level)
   }else color.setXYZ(i,r*boost,g*boost,b*boost)
  }
  color.needsUpdate=true
 }
 const rest=lens?new T.Color(lens):null
 const brakingColor=new T.Color(0xff4725).multiplyScalar(3.2)
 if(rest){
  // Desaturate only the luminous elements. Keep their filaments, surrounds
  // and individual brightness levels, then retint them with the material.
  const {color}=stop.geometry.attributes
  for(let i=0;i<color.count;i++){
   const l=.82*color.getX(i)+.95*color.getY(i)+.54*color.getZ(i)
   color.setXYZ(i,l,l,l)
  }
  color.needsUpdate=true
  brakes.color.copy(rest)
 }
 const classic=['miata','e30','f40'].includes(spec.model)
 const uniforms={
   headHue:{value:rgb(bulb||(classic?0xffdc91:0xbce3ff))},
   tailHue:{value:rgb(lens||0xff2d0d)},
   brightness:{value:off ? 0 : beam==='high' ? 1.32 : beam==='low' ? .76 : bulb ? .36 : 0},
   tailGlow:{value:lens ? .22 : .09},braking:{value:0}
 }
 if(detailed)glints(root,spec.model,drop,uniforms)
 ground(root,spec,dims,uniforms)
 return (speed,steer,braking)=>{
  uniforms.braking.value=braking?1:0
  if(rest)brakes.color.copy(braking?brakingColor:rest)
 }
}
