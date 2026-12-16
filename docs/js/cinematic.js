import * as T from './three.module.js'

// Poly Haven, Hilly Terrain 01 (Pure Sky), Sergej Majboroda & Jarod Guest.
// https://polyhaven.com/a/hilly_terrain_01_puresky (CC0). The solar disc
// in this photograph is at 60% longitude and 12 degrees above the horizon.
function skyTexture(high){
 const url=high?'assets/afterglow.jpg':'assets/afterglow-mobile.jpg'
 return new T.TextureLoader().loadAsync(url).then(texture=>{
  texture.colorSpace=T.SRGBColorSpace
  texture.wrapS=T.RepeatWrapping
  return texture
 }).catch(()=>null)
}

// Anchor the dome at infinity, both in the moving chase view and in the
// stationary reflection probe. Reconstruct the clipped highlights of the
// JPEG with a separate disc and soft forward scatter in linear light.
function createSky(texture,light,heading,elevation){
 const material=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{
   skyPhoto:{value:texture},hasSky:{value:!!texture},
   toSun:{value:light},
   offset:{value:new T.Vector2(.35-heading/(2*Math.PI),(.21-elevation)/Math.PI)}
  },
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
   }
  `,
  fragmentShader:`
   uniform sampler2D skyPhoto;
   uniform bool hasSky;
   uniform vec3 toSun;
   uniform vec2 offset;
   varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    float latitude=asin(clamp(d.y,0.,1.))*0.31830989;
    vec2 uv=vec2(atan(d.z,d.x)*0.15915494,latitude)+0.5+offset;
    uv.y=max(.5,uv.y);
    vec3 sky=hasSky?texture2D(skyPhoto,uv).rgb:mix(vec3(.84,.69,.55),vec3(.075,.27,.56),smoothstep(0.,.6,d.y));
    float a=length(toSun-d);
    float scatter=exp(-a*2.9);
    vec3 amber=vec3(1.,.52,.205);
    vec3 tint=mix(vec3(.91,1.,1.13),vec3(1.18,.96,.78),scatter);
    sky=pow(max(vec3(.001),sky),vec3(1.15))*tint;
    vec3 haze=mix(vec3(.66,.72,.82),vec3(1.,.64,.345),scatter);
    sky=mix(haze,sky,smoothstep(-.04,.13,d.y));
    sky+=amber*(.33*scatter+1.65*exp(-a*20.));
    sky+=vec3(12.,9.4,6.)*(1.-smoothstep(.007,.009,a));
    // Ground bounce in the sky-only reflection map, below the horizon.
    sky=mix(vec3(.08,.074,.065),sky,smoothstep(-.10,.0,d.y));
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 })
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),material)
 sky.frustumCulled=false
 sky.renderOrder=1000
 return sky
}

export async function daylight(scene,track,high,low){
 const heading=track.sample(0,0).heading+({brands:.42,silverstone:-.37,suzuka:.33}[track.id]??-.355)
 const elevation=({silverstone:.235,brands:.205,suzuka:.157}[track.id]??.16)
 const dir=new T.Vector3(Math.sin(heading),Math.tan(elevation),-Math.cos(heading)).normalize()
 const texture=await skyTexture(high)
 const sky=createSky(texture,dir,heading,elevation)
 sky.material.addEventListener('dispose',()=>texture?.dispose())
 const sun=new T.DirectionalLight(track.id==='silverstone'?0xffe3ba:0xffd9a0,3.56)
 const fill=new T.HemisphereLight(0xe3eeff,0x897d72,1.48)
 const coldHaze=new T.Color(0xc5d2de),goldenHaze=new T.Color(0xfbe1c4)
 scene.fog=new T.FogExp2(0xe5dcd0,track.id==='brands'?.00215:.00172)
 const span=high?31:21
 sun.castShadow=!low
 sun.shadow.mapSize.setScalar(high?2048:1024)
 Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span,near:8,far:225})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.000115
 sun.shadow.normalBias=.018
 scene.add(sky,fill,sun,sun.target)
 // Snap in light space. This keeps static shadow edges stable while the
 // near-field shadow map follows the player at racing speed.
 const right=new T.Vector3(dir.z,0,-dir.x).normalize()
 const up=new T.Vector3().crossVectors(dir,right)
 const texel=2*span/sun.shadow.mapSize.x
 const lookAhead=high?15:9
 function follow(p){
  scene.fog.color.lerpColors(coldHaze,goldenHaze,Math.pow(.5+.5*Math.cos(p.heading-heading),4))
  const q=sun.target.position
  q.set(p.x+Math.sin(p.heading)*lookAhead,p.y,p.z-Math.cos(p.heading)*lookAhead)
  const x=q.dot(right),y=q.dot(up)
  q.addScaledVector(right,Math.round(x/texel)*texel-x).addScaledVector(up,Math.round(y/texel)*texel-y)
  sun.position.copy(q).addScaledVector(dir,112)
 }
 follow(track.sample(-68,0))
 return {sun,follow}
}

// Bake once per race. On low detail, capture only the sky before any scene
// geometry is added, avoiding a 4K environment convolution on small phones.
export function reflections(r,scene,track,high,low){
 const hdr=r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float')
 const probe=new T.WebGLCubeRenderTarget(low?64:high?256:128,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,
  generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
 })
 const eye=new T.CubeCamera(.25,1200,probe)
 const loc=track.sample(-68,0)
 eye.position.set(loc.x,loc.y+1.4,loc.z)
 const shadows=r.shadowMap.enabled
 r.shadowMap.enabled=false
 eye.update(r,scene)
 r.shadowMap.enabled=shadows
 const pmrem=new T.PMREMGenerator(r)
 const reflection=pmrem.fromCubemap(probe.texture)
 pmrem.dispose()
 probe.dispose()
 scene.environment=reflection.texture
 scene.environmentIntensity=low?1.09:1.72
 return reflection
}

// One optical pass on high detail. Use the resolved screen as input to
// preserve native MSAA and Three's output transform. Keep the player's
// car and driving line sharp, with speed blur confined to the edges.
export function optics(r){
 const scene=new T.Scene(),cam=new T.Camera()
 let frame
 const material=new T.ShaderMaterial({
  toneMapped:false,depthTest:false,depthWrite:false,
  uniforms:{picture:{value:null},speed:{value:0}},
  vertexShader:`
   varying vec2 coord;
   void main(){
    coord=uv;
    gl_Position=vec4(position.xy,0.,1.);
   }
  `,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D picture;
   uniform float speed;
   void main(){
    vec2 ray=coord-vec2(.5,.61);
    float radial=dot(ray*vec2(1.,.71),ray*vec2(1.,.71));
    vec2 stride=ray*(speed*.006*smoothstep(.073,.26,radial));
    vec3 color=texture2D(picture,coord).rgb;
    if (speed>.01 && radial>.073) {
     color*=.28;
     color+=.215*(texture2D(picture,coord+stride).rgb+texture2D(picture,coord-stride).rgb);
     color+=.145*(texture2D(picture,coord+2.*stride).rgb+texture2D(picture,coord-2.*stride).rgb);
    }
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color=mix(vec3(luma),color,1.075);
    color+=vec3(-.012,.005,.024)*(1.-smoothstep(.06,.48,luma));
    color=(color-.42)*1.045+.42;
    vec2 lens=coord*2.-1.;
    color*=1.-.15*smoothstep(.28,2.,dot(lens,lens));
    gl_FragColor=vec4(color,1.);
   }
  `
 })
 const screen=new T.Mesh(new T.PlaneGeometry(2,2),material)
 screen.frustumCulled=false
 scene.add(screen)
 function draw(speed){
  const {width,height}=r.domElement
  if(!frame||frame.image.width!==width||frame.image.height!==height){
   frame?.dispose()
   frame=new T.FramebufferTexture(width,height)
   frame.minFilter=frame.magFilter=T.LinearFilter
   material.uniforms.picture.value=frame
  }
  material.uniforms.speed.value=T.MathUtils.smoothstep(speed,22,86)
  r.copyFramebufferToTexture(frame)
  const clear=r.autoClear
  r.autoClear=false
  r.render(scene,cam)
  r.autoClear=clear
 }
 return {draw,dispose(){frame?.dispose();material.dispose();screen.geometry.dispose()}}
}
