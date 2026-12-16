// The track sample is the authoritative road surface. Longitudinal UVs are in
// metres, including at the seam, so banked turns have the same texel density.
import * as THREE from './three.module.js';

const clamp = (x,a,b)=>Math.max(a, Math.min(b,x));
const mix = (a,b,t)=>a+(b-a)*t;
const smooth = t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };
function randomStream(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function canvasTexture(w,h,paint,anisotropy=4){
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const c=canvas.getContext('2d'); paint(c,w,h);
  const t=new THREE.CanvasTexture(canvas);
  t.colorSpace=THREE.SRGBColorSpace;
  t.flipY=false;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=anisotropy;
  return t;
}
function noise(c,w,h,rand,magnitude,grit=false) {
  const pixels=c.getImageData(0,0,w,h), buf=pixels.data;
  for(let i=0;i<buf.length;i+=4){
    let d=(rand()+rand()-1)*magnitude;
    if(grit && rand()<0.045) d+=(rand()-.44)*92;
    buf[i]+=d; buf[i+1]+=d; buf[i+2]+=d;
  }
  c.putImageData(pixels,0,0);
}
function line(c,color,width,...points){
  c.beginPath(); c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
// Periodic noise at several physical scales. Bake it once, then use hardware
// mip filtering all the way down the straight instead of evaluating it per pixel.
function mottling(c,w,h,rand,amount){
  const tile=document.createElement('canvas');
  c.save(); c.imageSmoothingEnabled=true;
  for(let n=4;n<=128;n*=4){
    const m=n+2; tile.width=m; tile.height=m;
    const ctx=tile.getContext('2d'), image=ctx.createImageData(m,m);
    const data=image.data, samples=Uint8Array.from({length:n*n},()=>rand()*255);
    for(let v=0;v<m;v++)for(let u=0;u<m;u++){
      const j=(v*m+u)*4;
      data[j]=data[j+1]=data[j+2]=samples[(v%n)*n+(u%n)];
      data[j+3]=255;
    }
    ctx.putImageData(image,0,0);
    c.globalAlpha=amount; c.drawImage(tile,-w/n,-h/n,w*m/n,h*m/n);
  }
  c.restore();
}
function asphaltTexture(track,high,rand){
  const size=high?1024:768;
  return canvasTexture(size,size,(c,w,h)=>{
    const metre=w/track.width;
    c.fillStyle=track.id==='brands'?'#404040':'#37393c'; c.fillRect(0,0,w,h);
    mottling(c,w,h,rand,.095);
    // Different aggregate shades on either side of the paver joins.
    for(const x of [.248,.495,.75]){
      const seam=x*w;
      c.fillStyle='#20191513'; c.fillRect(seam,0,metre*1.26,h);
      c.fillStyle='#13141845'; c.fillRect(seam,0,.041*metre,h);
      c.fillStyle='#fff8d922'; c.fillRect(seam+metre*.045,0,1.2,h);
      let at=seam;
      for(let j=0;j<h;j+=14){
        const to=seam+rand()*1.5;
        line(c,'#181c209a',.6+rand()*2,at,j,to,j+14);
        at=to;
      }
    }
    for(let k=0;k<840;k++){
      c.fillStyle=rand()<.42?'#ffeac509':'#10121611';
      c.fillRect(rand()*w,0,.7+rand()**4*7,h);
    }
    // Thin tar repairs and tire striations.
    for(let k=0;k<24;k++){
      let x=(.04+rand()*.92)*w, y=(.065+rand()*.78)*h;
      const lean=rand()-.5;
      for(let j=0;j<13;j++){
        const dx=rand()*6+lean*14-3,dy=rand()*8;
        line(c,'#12131a5e',rand()*.9+.45,x,y,x+dx,y+dy);
        line(c,'#f7ede418',.6,x,y+1,x+dx,y+dy+1);
        x+=dx;y+=dy;
      }
    }
    for(let k=0;k<4300;k++){
      const x=rand()*w, y=rand()*h, length=rand()**3*118+2;
      c.fillStyle=rand()<.44?'#e8e0cf11':'#06070c1f';
      c.fillRect(x,y,.6+rand()*1.6,length);
      if(y+length>h)c.fillRect(x,y-h,1.2,length);
    }
    for(let side of [0,1]){
      c.save();
      if(side){c.translate(w,0);c.scale(-1,1)}
      if(side!==0||!track.ovalSections){
        c.fillStyle='#ebe8d8'; c.fillRect(.075*metre,0,.21*metre,h);
        c.fillStyle='#1e1e1e55';
        for(let k=0;k<1600;k++)c.fillRect(rand()*metre*.32,rand()*h,rand()*2,rand()*4);
      }
      // Discarded rubber gathers beside the clean racing surface.
      for(let k=0;k<1450;k++){
        const x=(.15+rand()**2*1.84)*metre,y=rand()*h;
        const a=(.004+rand()**3*.039)*metre;
        c.fillStyle='#17131c9f'; c.fillRect(x,y,a,a*1.26);
        c.fillStyle='#f7e5bb45'; c.fillRect(x,y-.4,a,.58);
      }
      c.restore();
    }
    noise(c,w,h,rand,46,true);
  },high?8:4);
}
// The high-frequency layer travels with the road UVs. Map it at a much
// shorter repeat than the color layer, so even a hood camera sees the grain.
function pavement(map,high,rand){
  const size=high?384:192;
  const normalMap=canvasTexture(size,size,(c,w,h)=>{
    const image=c.createImageData(w,h), data=image.data;
    const gravel=Uint8Array.from({length:w*h},()=>rand()*255);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x,r=y*w+(x+1)%w,b=(i+w)%gravel.length;
      data[4*i]=128+.36*(gravel[i]-gravel[r]);
      data[4*i+1]=128+.36*(gravel[i]-gravel[b]);
      data[4*i+2]=250;data[4*i+3]=255;
    }
    c.putImageData(image,0,0);
  },high?4:2);
  normalMap.colorSpace=THREE.NoColorSpace;
  normalMap.repeat.set(3,5);
  const material=new THREE.MeshStandardMaterial({map,normalMap,
    normalScale:new THREE.Vector2(.43,.43),vertexColors:true,roughness:.78,envMapIntensity:.29
  });
  // Dark tire lines are smoother than the gritty shoulders. Use the same
  // interpolated wear value for the dry sun glint and the color pass.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor - .46 * (1. - vColor.r)
                          + .27 * (sampledDiffuseColor.g - .09), .49, .9);
    `);
  };
  return material;
}
const grassColors={brands:'#617f39',silverstone:'#7b9145',suzuka:'#638938'};
function grassTexture(track,rand){
  return canvasTexture(512,512,(c,w,h)=>{
    c.fillStyle=grassColors[track.id]||'#73964a'; c.fillRect(0,0,w,h);
    mottling(c,w,h,rand,.113);
    c.fillStyle='#d6dc6d1d';c.fillRect(0,0,w*.5,h);
    for(let i=0;i<5400;i++){
      const x=w*rand(), y=h*rand(), size=1+rand()**4*13;
      c.fillStyle=rand()<.5?'rgba(186,172,78,.15)':'rgba(29,48,17,.12)';
      c.fillRect(x,y,size*.6,size);
    }
    for(let i=0;i<3600;i++){
      const x=w*rand(),y=h*rand();
      line(c,rand()<.41?'#efe39651':'#1e351f66',.83,x,y,x+.5+rand()*1.8,y-rand()*4.1);
    }
    noise(c,w,h,rand,58,true);
  });
}
// Each row has a gutter to avoid mip bleed. All repeating materials fit in
// one texture, including barriers, paint and the vertical faces of the deck.
const CURB=0, CONCRETE=1, RAIL=2, PAINT=3, STRIP=4, GRAVEL=5, DECK=6, WALL=7;
function trimTexture(track,daytona,rand){
  return canvasTexture(1024,1024,(c,w,h)=>{
    for(let i=0;i<8;i++){
      c.save(); c.translate(0,128*i);
      c.beginPath(); c.rect(0,0,1024,128); c.clip();
      if(i===CURB){
        c.fillStyle=daytona?'#1c5da6':track.id==='silverstone'?'#252728':'#da2025';
        c.fillRect(0,0,1024,128);
        c.fillStyle=daytona?'#ffe02e':'#f2f0e5'; c.fillRect(512,0,512,128);
        for(let j=0;j<1024;j+=64){
          const tooth=c.createLinearGradient(j,0,j+64,0);
          for(const [n,tint] of [[0,'#10121984'],[.037,'#10121977'],[.09,'#fff8db50'],[.14,'#fff8db15'],[.67,'#15182004'],[1,'#14151e39']])tooth.addColorStop(n,tint);
          c.fillStyle=tooth;c.fillRect(j,0,64,128);
        }
        for(let j=0;j<115;j++){
          const y=56+rand()*45;
          line(c,'#17161a13',1+rand()*2,0,y-12,1024,y+24);
        }
        for(let j=0;j<4100;j++){
          const x=rand()*1024,y=rand()*128;
          c.fillStyle=rand()<.37?'#a99d8259':'#22201d42';
          c.fillRect(x,y,rand()*5,rand()*2.7);
        }
      } else if(i===RAIL) {
        const g=c.createLinearGradient(0,9,0,119);
        for(let k=0;k<3;k++) for(const [p,col] of [[0,'#474c52'],[.14,'#b6c0c6'],[.35,'#e3e5e6'],[.53,'#b9bec2'],[.69,'#727881'],[.97,'#444954']]) g.addColorStop((p+k)/3,col);
        c.fillStyle=g; c.fillRect(0,0,1024,128);
        for(let j=0;j<1024;j+=256){
          c.fillStyle='#364051aa'; c.fillRect(j,0,2,128);
          c.fillStyle='#f6ffff58'; c.fillRect(j+3,0,3,128);
          for(let y of [28,64,101]){
            c.fillStyle='#242832'; c.fillRect(j+9,y,5,4);
            c.fillStyle='#f2f2f2'; c.fillRect(j+10,y,3,2);
          }
        }
      } else if(i===CONCRETE || i===WALL || i===DECK){
        const g=c.createLinearGradient(0,0,0,128);
        g.addColorStop(0,i===DECK?'#a7a39a':'#f3f1ea');
        g.addColorStop(.66,i===DECK?'#97958e':'#d6d5d0');
        g.addColorStop(1,i===DECK?'#464642':'#676767');
        c.fillStyle=g; c.fillRect(0,0,1024,128);
        c.fillStyle='#27272766'; c.fillRect(0,0,3,128);
        c.fillStyle='#ffffff80'; c.fillRect(4,0,2,128);
        for(let k=0;k<270;k++){
          c.fillStyle='rgba(37,33,26,.052)';
          c.fillRect(rand()*1024,0,rand()*3,rand()*120);
        }
        if(i===WALL){
          c.fillStyle='#165698'; c.fillRect(0,14,1024,13);
          c.fillStyle='#e2a91d'; c.fillRect(0,27,1024,5);
        }
        for(let j=0;j<125;j++){
          const x=rand()*1024,y=rand()*61+49;
          line(c,'rgba(28,26,24,.10)',rand()*4,x,y,x+rand()*110-55,y+rand()*6-3);
        }
      } else {
        c.fillStyle=i===GRAVEL?'#b69a76':'#f7f7f0'; c.fillRect(0,0,1024,128);
        if(i===STRIP){
          c.fillStyle=track.id==='silverstone'?'#226954':'#218463'; c.fillRect(0,0,1024,128);
          for(let j=0;j<1024;j+=256){
            c.fillStyle='#0d26266a'; c.fillRect(j,0,3,128);
            c.fillStyle='#f5dbbc39'; c.fillRect(j+3,0,2,128);
          }
          c.fillStyle='#d7e5d9'; c.fillRect(0,103,1024,8);
        }
        if(i===GRAVEL){
          for(let j=0;j<128;j+=6){
            c.fillStyle='#49382c2b';c.fillRect(0,j,1024,2);
            c.fillStyle='#efd9af33';c.fillRect(0,j+2,1024,1);
          }
          for(let k=0;k<10500;k++){
            const x=rand()*1024,y=rand()*128,r=rand()*5;
            c.fillStyle='#4226167c';c.fillRect(x+1.5,y+1,r,r*.57);
            c.fillStyle=rand()<.5?'#f9de9f9e':'#8e7864cc'; c.fillRect(x,y,r,r*.58);
          }
        }else{
          for(let j=0;j<2100;j++){
            c.fillStyle=rand()>.4?'#34303441':'#ffe7ad25';
            c.fillRect(rand()*1024,rand()*128,rand()*3.6,rand()*4.5);
          }
        }
      }
      c.restore();
    }
    noise(c,w,h,rand,31);
  });
}
// One seamless alpha tile for all the tire traces. The thin opaque band
// beneath it also handles the broad shadow under the Suzuka overpass.
function rubberTexture(rand){
  return canvasTexture(256,128,(c,w,h)=>{
    const image=c.createImageData(w,h), data=image.data;
    for(let y=0;y<h;y++){
      const t=y/112,edge=smooth(Math.min(t,1-t)*6);
      const groove=[.23,.41,.59,.77].some(k=>Math.abs(k-t)<.019);
      for(let x=0;x<w;x++){
        const alpha=edge*(.59+rand()*.39)*(groove?.61:1);
        const i=(y*w+x)*4;
        data[i]=13; data[i+1]=13; data[i+2]=16;
        data[i+3]=y>=118?255:255*alpha;
      }
    }
    c.putImageData(image,0,0);
  });
}
function meshFence(){
  return canvasTexture(512,256,c=>{
    // Thin diamond mesh in front of rails, a support every six metres.
    for(let i=-256;i<512;i+=18){
      line(c,'#2a30347a',.88,i,0,i+256,256);
      line(c,'#2a30347a',.88,i,256,i+256,0);
    }
    for(let y of [4,51,110,170,244]) line(c,'#25282ccc',2.2,0,y,512,y);
    c.fillStyle='#42464b'; c.fillRect(0,0,8,256);
    c.fillStyle='#bbc0c3'; c.fillRect(1,0,2,256);
  });
}
function markerTexture(track){
  const venue=({oval:'DAYTONA',daytona:'DAYTONA',brands:'BRANDS HATCH',silverstone:'SILVERSTONE',suzuka:'SUZUKA'})[track.id];
  return canvasTexture(1024,512,c=>{
    for(let i=0;i<4;i++){
      c.save(); c.translate(0,i*128);
      c.fillStyle='#1c2025'; c.fillRect(0,0,256,128);
      c.fillStyle='#fffef3'; c.fillRect(5,6,246,116);
      c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#121618';
      c.font='900 101px Barlow, sans-serif';
      if(i<3)c.fillText(String(150-50*i),128,69);
      else {
        c.fillStyle='#d92125'; c.fillRect(0,0,256,128);
        line(c,'#fffce6',22,49,0,112,64,49,128);
        line(c,'#fffce6',22,144,0,207,64,144,128);
      }
      c.restore();
      // Wall hoardings share the distance-board atlas and draw call.
      c.save(); c.translate(256,128*i);
      c.fillStyle=['#ff4825','#15171b','#fff9eb','#15171b'][i];
      c.fillRect(0,0,768,128);
      c.fillStyle=i===2?'#15171b':'#fff9eb';
      c.font='900 88px Speed, sans-serif';
      c.textAlign='center';c.textBaseline='middle';
      c.transform(1,0,-.21,1,14,0);
      c.fillText(i%2?venue:'AFTERSHIFT',388,66,530);
      for(let x of [36,692]){
        c.fillStyle=i===0?'#fff9eb':'#ff4825';
        for(let j=0;j<3;j++) c.fillRect(x+15*j,28,9,72);
      }
      c.restore();
    }
  });
}

const white=[1,1,1];
const colorTable=new Map();
function rgb(s){
  if(!colorTable.has(s)) colorTable.set(s,new THREE.Color(s).toArray());
  return colorTable.get(s);
}
// Indexed quads. The first two vertices run along a lane, the second two
// return along the other edge. Winding is corrected for left-facing walls.
class Sheet {
  constructor(){
    this.xyz=[]; this.col=[]; this.uv=[]; this.index=[];
  }
  vertex(p,u,v,col){
    this.xyz.push(p[0],p[1],p[2]); this.uv.push(u,v);
    if(typeof col==='number') this.col.push(col,col,col);
    else this.col.push(col[0],col[1],col[2]);
  }
  quad(a,b,c,d,u,v,u1,v1,color=white,flip=false,farColor=color){
    const n=this.xyz.length/3;
    this.vertex(a,u,v,color); this.vertex(b,u1,v,color);
    this.vertex(c,u1,v1,farColor); this.vertex(d,u,v1,farColor);
    if(flip) this.index.push(n,n+2,n+1,n,n+3,n+2);
    else this.index.push(n,n+1,n+2,n,n+2,n+3);
  }
  trim(a,b,c,d,start,end,row,shade=white,flip=false){
    this.quad(a,b,c,d,start,(row+.082)/8,end,(row+.918)/8,shade,flip);
  }
  add(scene,name,material,shadow=true,alpha=false){
    if(!this.index.length){ material.dispose(); return; }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    if(alpha){
      // Keep streak opacity independent of the texture's softened edges.
      const colors=new Float32Array(this.col.length/3*4).fill(1);
      for(let i=0;i<this.col.length;i+=3)colors[i/3*4+3]=this.col[i];
      g.setAttribute('color',new THREE.BufferAttribute(colors,4));
    }else g.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,material);
    mesh.name=name; mesh.receiveShadow=shadow;
    scene.add(mesh);
    this.xyz=[]; this.col=[]; this.uv=[]; this.index=[];
  }
}

export function buildRoad(scene,track,high=true){
  const {width,length:L}=track, hw=width/2;
  const daytona=track.id==='oval'||track.id==='daytona';
  const rand=randomStream(99+Math.round(L));
  const mats={road:asphaltTexture(track,high,rand), trim:trimTexture(track,daytona,rand),grass:grassTexture(track,rand)};
  const road=new Sheet(), verge=new Sheet(), fixtures=new Sheet(), net=new Sheet(), signs=new Sheet(), paint=new Sheet(), rubber=new Sheet();
  const wrap=s=>((s%L)+L)%L;
  const delta=(s,at)=>wrap(s-at+L/2)-L/2;
  const straight=s=>delta(s,0)>-285 && delta(s,0)<185;
  const oval=s=>track.id==='oval'||(daytona && track.ovalSections?.some(([from,to])=>wrap(s)>=from && wrap(s)<=to));
  const bridge=s=>track.bridge?Math.abs(delta(s,track.bridge.over)):1e6;
  const under=s=>track.bridge?Math.abs(delta(s,track.bridge.under)):1e6;
  const wall=(s,side)=>straight(s)||(side>0 && oval(s))||bridge(s)<36;
  const height=(s,side)=>wall(s,side)?1.1:.87;
  const barrier=(s,side)=>hw+(wall(s,side)?4:5);
  const sampleRow=(s)=>{
    const f=track.sample(s), co=Math.cos(f.heading), si=Math.sin(f.heading), bank=Math.sin(f.bank), cos=Math.cos(f.bank);
    const at=(x,dy=0)=>{
      const overflow=Math.max(0,Math.abs(x)-hw-5)*Math.sign(x);
      return [f.x+co*cos*x,f.y+dy+bank*(x-.65*overflow),f.z+si*cos*x];
    };
    // A dark rubbered-in line changes sides on the approach to the apex.
    const bend=(dist)=>track.sample(s+dist).curvature;
    const apex=f.curvature*.4+.30*bend(-15)+.30*bend(15);
    const approach=.45*bend(62)+.55*bend(39);
    const exit=.55*bend(-45)+.45*bend(-80);
    const near=Math.tanh(132*apex);
    const turnIn=.46*Math.tanh(150*approach)+.31*Math.tanh(150*exit);
    const target=oval(s)?-(hw-3)*.47:(hw-2.61)*(.91*near-turnIn*(1-Math.abs(near)));
    const nw=1.14+Math.sin(s*.041)*.10;
    const xs=[-hw,target-2*nw,target-1.28,target-.76,target,target+.76,target+1.28,target+2*nw,hw];
    const row={s,at,apex,xs,target,heading:f.heading};
    return row;
  };
  // Keep the subdivision fairly fine at sharp bends or under steep camber
  // transitions. The straightaways need much less geometry.
  const rows=[];
  for(let s=0;s<L;){
    const row=sampleRow(s); rows.push(row);
    const k=Math.abs(row.apex);
    const step=k>.018?1.35:k>.005?2.15:3.55;
    s+=high?step:step*1.24;
  }
  rows.push({...rows[0],s:L});
  const repeat=Math.round(L/22);
  for(let i=0;i<rows.length;i++){
    const row=rows[i], s=row.s;
    const shade=.98+.027*Math.sin(.127*s)+.024*Math.sin(.046*s);
    const rubbering=clamp(.23+Math.abs(row.apex)*10,.19,.49);
    const flank=1-rubbering*.68,groove=1-rubbering;
    const shades=[.87,.995,flank,groove,1-rubbering*.57,groove,flank,.995,.87];
    const base=road.xyz.length/3;
    row.xs.forEach((x,j)=>{
      road.vertex(row.at(x),x/width+.5,s/L*repeat,shades[j]*shade);
      if(i && j){
        const n=base+j;
        const prev=n-row.xs.length;
        road.index.push(prev-1,prev,n,prev-1,n,n-1);
      }
    });
  }
  const lambert=(map,options={})=>new THREE.MeshLambertMaterial({map,vertexColors:true,...options});
  road.add(scene,'Asphalt',pavement(mats.road,high,rand));
  // A single continuous cross-section covers both shoulders, including the
  // change in grade on the banking. The extension drops into the terrain.
  for(let i=0;i<rows.length-1;i++){
    const r=rows[i], t=rows[i+1], s=r.s, next=t.s, mid=(s+next)*.5;
    const deck=bridge(mid)<33;
    const banked=oval(mid);
    for(const side of [-1,1]){
      const left=side<0;
      const sidePt=(row,d,h=0)=>row.at((d+hw)*side,h);
      const strip=(sheet,a,b,y0,y1,u,v,u1,v1,shade,farShade=shade)=>{
        sheet.quad(sidePt(r,a,y0),sidePt(t,a,y0),sidePt(t,b,y1),sidePt(r,b,y1),u,v,u1,v1,shade,side>0,farShade);
      };
      const edge=(d1,d2,h1,h2,channel,color=white,scale=6)=>{
        strip(fixtures,d1,d2,h1,h2,s/scale,(channel+.082)/8,next/scale,(channel+.918)/8,color);
      };
      const curb=!banked && !straight(mid) && (r.apex*side>.003 || t.apex*side>.003 || r.apex*side<-.009);
      const apron=banked&&left, outer=banked&&!left;
      const distance=deck?4.28:12;
      const crown=.94+.065*Math.sin(mid*.024)+.04*Math.cos(mid*.13);
      // Dark band below each barrier and a slightly worn edge along the verge.
      strip(verge,0,5,-.012,-.012,s/9,0,next/9,.556,crown,crown*.59);
      if(!deck){
        strip(verge,5,distance,-.012,-.012,s/9,.556,next/9,distance/9,crown*.59,crown*.98);
        const skirtBottom=bridge(mid)<105 ? -19 : -8;
        // Ease the upper edge into the infield before the hidden vertical skirt.
        const fall=bridge(mid)<105?0:3.5
        if(fall)strip(verge,distance,distance+fall,-.012,-3,s/9,0,next/9,.91,crown*.9)
        strip(verge,distance+fall,distance+fall,fall?-3:-.012,skirtBottom,s/9,0,next/9,.9,.51);
      }
      if(apron||deck){
        // Paved apron inside the banking.
        edge(0,4.55,.004,.004,PAINT,rgb('#666768'));
        if(apron)edge(3.91,4.07,.012,.012,PAINT);
      } else if(outer){
        // A continuous paved shoulder runs right up the banking. The dirty
        // outer strip darkens at the concrete face instead of ending in turf.
        strip(fixtures,0,4.1,.003,.003,s/9,(PAINT+.082)/8,next/9,(PAINT+.918)/8,rgb('#565558'),rgb('#302f30'));
      } else if(curb) {
        edge(0,.22,.005,.058,CURB,.86,4);
        edge(.22,1.28,.058,.035,CURB,1,4);
        edge(1.28,1.44,.035,.006,CURB,.81,4);
        if(track.id!=='brands') edge(1.44,2.8,.006,.006,STRIP,.98);
        if(r.apex*side<-.009 && track.id!=='silverstone'){
          edge(track.id==='brands'?1.44:2.8,4.98,.006,.006,GRAVEL);
        }
      } else if(!banked){
        edge(0,.25,.001,.001,PAINT,rgb('#8a795a'));
      }
      const ar=barrier(s,side), br=barrier(next,side);
      const A=(d,h)=>r.at(side*(ar+d),h), B=(d,h)=>t.at(side*(br+d),h);
      const ha=height(s,side), hb=height(next,side);
      const concrete=wall(mid,side);
      // The camera looks at the road-facing side, so both arms of the
      // circuit are wound to point inward. An extruded cap catches the sun.
      fixtures.trim(A(0,ha),B(0,hb),B(0,-.05),A(0,-.05),s/7.5,next/7.5,
        concrete?(banked && !left?WALL:CONCRETE):RAIL,1,!left);
      fixtures.trim(A(0,ha),B(0,hb),B(.26,hb),A(.26,ha),s/7.5,next/7.5,PAINT,.8,!left);
      // Hold the panel ends on the same barrier stations, even on the
      // banked start straight. Split along each join to preserve legibility.
      const section=delta(mid,0);
      if(concrete && Math.abs(section)<158){
        const pos=section+157.5,period=31.5,span=7.8;
        const a=pos-(next-s)/2,b=a+next-s;
        const slot=Math.floor(pos/period),start=slot*period+4;
        for(let j=0;j<3;j++){
          const origin=start+j*span,from=Math.max(origin,a),to=Math.min(origin+span,b);
          if(from>=to)continue;
          const panel=(d,h)=>{
            const u=(d-a)/(b-a),p=A(-.06,h),q=B(-.06,h);
            return [mix(p[0],q[0],u),mix(p[1],q[1],u),mix(p[2],q[2],u)];
          };
          const uv=d=>.252+.746*(left?(d-origin)/span:1-(d-origin)/span);
          const band=(slot+Math.floor(j/2)*2+(left?0:2))%4;
          signs.quad(panel(from,.99),panel(to,.99),panel(to,.16),panel(from,.16),
            uv(from),(band+.02)/4,uv(to),(band+.98)/4,white,left);
        }
      }
      const fence=(straight(mid)||(!left && banked)||deck||(r.apex*side<-.006 && !banked)) && under(mid)>30;
      if(fence){
        const h=banked ? 4.45 : 3.2, slant=banked ? .92 : .55;
        net.quad(A(.1,ha),B(.1,hb),B(.1,hb+h),A(.1,ha+h),s/6,1,next/6,.18,white,left);
        net.quad(A(.1,ha+h),B(.1,hb+h),B(.1-slant,hb+h+.55),A(.1-slant,ha+h+.55),s/6,.18,next/6,0,white,left);
      }
      if(deck){
        fixtures.trim(A(.26,ha),B(.26,hb),B(.26,-1.28),A(.26,-1.28),s/5,next/5,DECK,.93,left);
        fixtures.trim(A(.26,-1.28),B(.26,-1.28),t.at(0,-1.28),r.at(0,-1.28),s/4,next/4,DECK,.57,!left);
        // Close the retaining face between either bank and the bridge.
        for(const rim of [r,t])if(bridge(((rim===r?rows[i-1]:rows[i+2]).s+rim.s)/2)>=33){
          fixtures.trim(rim.at(0,-1.28),sidePt(rim,12,-.012),sidePt(rim,12,-19),rim.at(0,-19),0,2,DECK,.9,left);
        }
      }
    }
    if(daytona){
      const lane=(x,w,color)=>{
        paint.trim(r.at(x,.011),t.at(x,.011),t.at(x+w,.011),r.at(x+w,.011),s/8,next/8,PAINT,color,true);
      };
      if(banked){
        lane(-hw+.074,.20,rgb('#ffd21a')); lane(-hw+.43,.20,rgb('#ffd21a'));
      } else lane(-hw+.075,.21,white);
    }
  }
  if(track.bridge){
    // Keep the lower lane, kerbs and barriers entirely clear. Structural
    // beams span above it, with paired concrete piers back on the banks.
    const {over}=track.bridge;
    function beam(s1,s2,x1,x2,top,bottom,shade){
      const front=sampleRow(over+s1),rear=sampleRow(over+s2);
      const base=[front.at(x1,bottom),front.at(x2,bottom),rear.at(x2,bottom),rear.at(x1,bottom)];
      const crown=[front.at(x1,top),front.at(x2,top),rear.at(x2,top),rear.at(x1,top)];
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        fixtures.trim(crown[j],crown[k],base[k],base[j],0,1,DECK,shade);
      }
      fixtures.trim(...base,0,1,DECK,shade*.66,true);
      fixtures.trim(...crown,0,1,DECK,shade);
    }
    for(let d of [-28,28]){
      beam(d-1.25,d+1.25,-10.25,10.25,-1.24,-3,.83);
      for(let x of [-7,7])beam(d-1,d+1,x-1.15,x+1.15,-2.94,-22,.94);
    }
    for(let x=-9;x<=9;x+=3)for(let d=-32;d<32;d+=8)
      beam(d,d+8,x-.33,x+.33,-1.18,-2.05,.52);
  }
  verge.add(scene,'Grass and embankments',lambert(mats.grass,{side:THREE.DoubleSide}));
  fixtures.add(scene,'Barriers, runoff and kerbs',lambert(mats.trim,{side:THREE.DoubleSide}));
  net.add(scene,'Catch fencing',new THREE.MeshBasicMaterial({map:meshFence(),transparent:true,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true}),false);
  const surface=(s,d,y)=>{
    const a=track.sample(s,d);
    return [a.x,a.y+y,a.z];
  };
  const marking=(s1,s2,d1,d2,color=white,dy=.018)=>{
    paint.trim(surface(s1,d1,dy),surface(s2,d1,dy),surface(s2,d2,dy),surface(s1,d2,dy),0,1,PAINT,color,true);
  };
  const tiles=Math.round(width/.5);
  for(let n=0;n<tiles;n++){
    for(let j=0;j<2;j++){
      marking(-.48+j*.48,j*.48,width*n/tiles-hw,width*(n+1)/tiles-hw,
        (n+j)%2?white:rgb('#181819'),.025);
    }
  }
  // Grid slots correspond one-for-one to the staggered race start.
  for(let j=0;j<8;j++){
    const s=-6*(j+1), d=j%2?2.6:-2.6;
    marking(s+2.38,s+2.54,d-1.55,d+1.55);
    for(const dx of [-1.55,1.4]) marking(s-.09,s+2.38,d+dx,d+dx+.15);
    marking(s-.28,s-.09,d-.25,d+.25,rgb('#ffd220'));
    // Traces left by the rear tires as cars pull away from each grid slot.
    const len=4+rand()*5,walk=(rand()-.5)*.85;
    for(const side of [-1,1]){
      const tire=d+side*.79;
      for(let k=0;k<5;k++){
        const u=k/5,v=u+.2;
        const pt=(t,x)=>surface(s-1.38+t*len,tire+walk*t*t+x,.031);
        rubber.quad(pt(u,-.112),pt(v,-.112),pt(v,.112),pt(u,.112),
          u*2,0,v*2,.875,.34*(1-u),true);
      }
    }
  }
  // Dashed lane delineators on the speedway straights.
  if(daytona) for(let s=8;s<L-5;s+=15){
    if(!oval(s) || Math.abs(track.sample(s).bank)>.13) continue;
    for(let x of [-width/6,width/6]) marking(s,s+3,x-.066,x+.066,.75);
  }

  function sign(s,side,row,mirror=false){
    const bearing=track.sample(s), aw=barrier(s,side);
    const bottom=2.18, top=bottom+1.09;
    const x=side*(aw-.96);
    const at=(dx,h)=>[bearing.x+(x+dx)*Math.cos(bearing.heading)*Math.cos(bearing.bank),
      bearing.y+Math.sin(bearing.bank)*side*aw+h,
      bearing.z+(x+dx)*Math.sin(bearing.heading)*Math.cos(bearing.bank)];
    signs.quad(at(-1.08,top),at(1.08,top),at(1.08,bottom),at(-1.08,bottom),
      mirror ? .249 : .001,(row+.01)/4,mirror ? .001 : .249,(row+.99)/4,white,true);
    // Mount the plate on a single cantilevered pole at the barrier so
    // drivers can run wide on the apron without intersecting the supports.
    const pole=side*.91;
    signs.quad(at(pole-.072,bottom),at(pole+.072,bottom),at(pole+.072,-.07),at(pole-.072,-.07),0,.002,.012,.012,.58,true);
  }
  // Detect the highest-curvature section in each group and mark the approach
  // where the driver would actually brake. Skip repeated signs in linked esses.
  let last=-180;
  for(let i=1;i<rows.length-1;i++){
    const {s,apex}=rows[i], k=Math.abs(apex);
    if(oval(s) || k<.009 || s-last<185 || k<Math.abs(rows[i-1].apex) || k<=Math.abs(rows[i+1].apex))continue;
    const side=-Math.sign(apex);
    const turnIn=s-Math.min(30,.40/k);
    for(let b=0;b<3;b++){
      const place=turnIn-150+50*b;
      if(Math.abs(delta(place,0))>57 && under(place)>30) sign(place,side,b);
    }
    if(k>.016) for(let b=0;b<3;b++)sign(s-10+11*b,side,3,apex<0);
    last=s;
    // Paired lock-ups arc across the braking zone toward the apex.
    const passes=high?5:3;
    for(let j=0;j<passes;j++){
      const offset=(rand()-.5)*1.65, from=s-85+rand()*44, len=17+rand()*40;
      const start=side*(hw-2.7), finish=-side*(hw-2.65);
      for(const wheel of [-.78,.78]){
        const point=(t,x)=>{
          const dist=from+t*len;
          const line=mix(start,finish,smooth((dist-s+65)/72));
          return surface(dist,clamp(line+offset+wheel+x,-hw+.56,hw-.56),.013);
        };
        const count=Math.ceil(len/2.3);
        for(let b=0;b<count;b++){
          const f0=b/count,f1=(b+1)/count;
          const w=.09+.018*rand();
          const intensity=(.24+.24*rand())*Math.sin(.5*(f0+f1)*Math.PI);
          rubber.quad(point(f0,-w),point(f1,-w),point(f1,w),point(f0,w),0,0,1,.875,intensity,true);
        }
      }
    }
  }
  // A thin contact shadow helps ground the bridge even at low quality.
  if(track.bridge){
    const s=track.bridge.under;
    for(let d=-17;d<17;d++){
      const shade=.12+.88*smooth((Math.abs(d)-10)/7);
      rubber.quad(surface(s+d,-hw,.026),surface(s+d+1,-hw,.026),surface(s+d+1,hw,.026),surface(s+d,hw,.026),0,.96,1,.96,1-shade,true);
    }
  }
  paint.add(scene,'Starting grid and lane paint',lambert(mats.trim,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  if(signs.index.length) signs.add(scene,'Distance boards',new THREE.MeshBasicMaterial({map:markerTexture(track),vertexColors:true,side:THREE.DoubleSide}),false);
  if(rubber.index.length)rubber.add(scene,'Rubber deposits',new THREE.MeshBasicMaterial({
    vertexColors:true,map:rubberTexture(rand),transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false
  }),false,true);
}
