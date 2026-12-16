import {cabinDeck,engineBay} from './cockpit.js'
// Three hand-shaped bodies in metres. Profile keys run along the centreline
// from the nose (-Z) to the tail. Each section records the half-width,
// centre height, fender crown and the height of the upper shoulder crease.
import {loft,range,mix,clamp,smooth,sides,pi,tau,raceNumber,motif,wordmark,rubber,jet,recess,carbon,trim,steel,alloy,white,ruby,signal} from './modelKit.js';

const shapes={
  gt3rs:{
    size:{length:4.572,width:1.9,frontZ:-1.205,rearZ:1.252,frontX:.805,rearX:.811,radius:.348,hoodY:1.1,hoodZ:-.91},
    nose:.177,tail:.169,waist:.823,arch:.385,edge:.813,
    profile:[
      [-2.235,.758,.542,.532,.461],[-2.155,.854,.573,.631,.508],
      [-1.993,.899,.602,.766,.604],[-1.835,.917,.628,.827,.694],
      [-1.576,.933,.686,.869,.763],[-1.205,.937,.744,.889,.803],
      [-.851,.901,.795,.851,.759],[-.525,.874,.807,.824,.728],
      [0,.867,.806,.811,.724],[.48,.894,.828,.853,.781],
      [.889,.936,.855,.935,.823],[1.26,.951,.878,.967,.867],
      [1.583,.947,.906,.956,.864],[1.871,.932,.902,.913,.828],
      [2.027,.907,.876,.887,.822],[2.232,.818,.828,.818,.769]
    ],
    // Height and half-width at the edges of the glass.
    cabin:[
      [-.977,.79,.723],[-.837,.894,.707],[-.521,1.102,.676],
      [-.235,1.254,.619],[-.151,1.281,.604],[.155,1.316,.588],
      [.427,1.299,.584],[.589,1.266,.576],[.908,1.176,.574],
      [1.214,1.067,.568],[1.577,.941,.532],[1.657,.91,.512]
    ],
    roof:[-.151,.589],quarter:1.07,post:.402,pod:[-.545,.951,.908],
    seams:[-.743,.496]
  },
  f40:{
    size:{length:4.43,width:1.98,frontZ:-1.12,rearZ:1.33,frontX:.808,rearX:.845,radius:.327,hoodY:1,hoodZ:-1.01},
    nose:.119,tail:.07,waist:.838,arch:.363,edge:.795,
    profile:[
      [-2.172,.794,.371,.388,.327],[-2.054,.886,.426,.477,.394],
      [-1.896,.921,.476,.551,.446],[-1.693,.939,.532,.652,.542],
      [-1.446,.944,.598,.736,.647],[-1.12,.943,.667,.784,.721],
      [-.787,.92,.713,.766,.694],[-.508,.911,.749,.786,.694],
      [.135,.904,.76,.784,.702],[.598,.921,.781,.794,.728],
      [1.019,.974,.798,.843,.792],[1.33,.987,.81,.867,.811],
      [1.721,.985,.829,.857,.797],[2.017,.959,.835,.843,.791],
      [2.167,.925,.826,.836,.787]
    ],
    cabin:[
      [-1.102,.673,.727],[-.897,.797,.693],[-.431,1.043,.587],
      [-.234,1.116,.565],[.073,1.13,.554],[.506,1.121,.568],
      [.584,1.114,.58],[.936,1.04,.61],[1.579,.91,.669],[1.95,.838,.687]
    ],
    roof:[-.234,.584],quarter:.798,post:.489,pod:[-.559,.919,.993],
    seams:[-.696,.469]
  },
  svj:{
    size:{length:4.943,width:2.098,frontZ:-1.2455,rearZ:1.4545,frontX:.86,rearX:.899,radius:.351,hoodY:.985,hoodZ:-1.18},
    nose:.304,tail:.166,waist:.863,arch:.39,edge:.838,
    profile:[
      [-2.404,.746,.417,.459,.395],[-2.299,.851,.47,.541,.453],
      [-2.091,.928,.515,.599,.503],[-1.877,.964,.566,.726,.662],
      [-1.606,.974,.624,.811,.755],[-1.287,.973,.675,.838,.79],
      [-.988,.957,.715,.816,.752],[-.665,.924,.76,.797,.705],
      [-.204,.9,.791,.791,.708],[.276,.916,.816,.836,.755],
      [.709,.982,.865,.912,.797],[1.068,1.007,.897,.945,.85],
      [1.413,1.015,.896,.953,.864],[1.842,1.001,.879,.912,.841],
      [2.086,.981,.858,.885,.821],[2.265,.96,.818,.845,.795],
      [2.391,.916,.788,.824,.771]
    ],
    cabin:[
      [-1.305,.68,.755],[-1.039,.798,.718],[-.567,.981,.623],
      [-.213,1.112,.545],[.073,1.136,.531],[.46,1.119,.555],
      [.64,1.09,.587],[.839,1.05,.614],[1.397,.985,.682],
      [1.819,.919,.71],[2.16,.847,.691]
    ],
    roof:[-.213,.64],quarter:.808,post:.435,pod:[-.618,.88,1.03],
    seams:[-.803,.351]
  }
};
const ends=[0,1],sin=Math.sin,cos=Math.cos,abs=Math.abs;
const unique=xs=>[...new Set(xs)].sort((a,b)=>a-b);
function bar(layer,col,fn,a,b,d){
  const [x,y]=a,[u,v]=b,k=d/(2*Math.hypot(x-u,y-v));
  layer.quad(col,(i,j)=>fn(mix(x,u,i)+(2*j-1)*(y-v)*k,mix(y,v,i)+(2*j-1)*(u-x)*k));
}
function profilePiece(layer,col,fn,outline,depth){
  const one=outline.map(([x,y])=>fn(x,y,-depth/2)),two=outline.map(([x,y])=>fn(x,y,depth/2));
  layer.face(col,one);layer.face(col,two);
  for(let i=0;i<one.length;i++){
    const j=(i+1)%one.length;
    layer.face(col,[one[i],one[j],two[j],two[i]]);
  }
}

export function exotics(ctx){
  const {spec,hd,paint,glass,hard,led,red}=ctx;
  const {model,color='#ef3020',accent='#fafafa',livery='plain',wing='stock'}=spec;
  const p=model==='gt3rs',f=model==='f40',l=model==='svj';
  const style=shapes[model],{size,profile,cabin,roof,arch}=style;
  const {frontZ,rearZ,radius}=size;
  const head=profile[0][0],tail=profile.at(-1)[0];
  const station=loft(profile.map(([z,w,...rest])=>[z,w*(l?1.049/1.015:f?.985/.987:1),...rest]));
  const startOffsets=f?[paint,glass,hard,led,red].map(layer=>[layer,layer.positions.length]):null;
  const start=cabin[0][0],finish=cabin.at(-1)[0],canopy=loft(cabin);
  const [roofA,roofB]=roof;
  const angle=range(hd?28:12,0,tau),strip=range(hd?14:6),across=range(hd?28:12,-1,1);
  const curve=(x,z)=>{
    const a=abs(x), front=z<0;
    const shape=p?.67*a*a+.33*a**7:f?.42*a*a+.58*a**5:
      front?.67*a+.33*a*a:.47*a*a+.53*a**4;
    return z+(front?style.nose:-style.tail)*shape*smooth(front? -1.68:1.83,front?head:tail,z);
  };
  const deck=(t,z,gap=0)=>{
    const [,w,h,crown,shoulder]=station(z);
    const a=abs(t), ridge=style.edge;
    let y;
    if(p) y=mix(h,crown,smooth(.291,ridge,a))-.012*sin(Math.min(1,a/ridge)*pi)**2;
    if(f) y=mix(h,crown,smooth(.397,ridge,a))-.018*smooth(.49,.58,a)*(1-smooth(.58,.68,a))*smooth(-1,-1.6,z);
    if(l){
      const q=clamp((a-.39)/.33);
      y=mix(h,crown,q)-.024*clamp(a/.39)*(1-q)+.014*smooth(.72,.83,a);
    }
    if(a>ridge) y=mix(l ? crown+.014:crown,shoulder,((a-ridge)/(1-ridge))**(p?2.4:f?1.7:1.18));
    return [w*t,y+gap,curve(t,z)];
  };
  const panel=(s,z,y,gap=0)=>{
    const [,w,,,upper]=station(z), t=clamp((upper-y)/(upper-.134));
    const door=smooth(frontZ,frontZ+.51,z)*smooth(rearZ,rearZ-.59,z);
    const dent=p?(.018+.054*door)*(smooth(.04,.77,t)-.287*smooth(.77,1,t)):
      f?.029*t+.021*door*sin(pi*t):.021*t+(.047+.054*door)*(clamp((t-.105)/.57)-.75*clamp((t-.675)/.325));
    return [s*(w-dent+gap),y,curve(1,z)];
  };
  const end=(s,t,y,gap=0)=>{
    const z=s<0?head:tail,[,w,,,upper]=station(z);
    const [x]=panel(1,z,Math.min(y,upper));
    return [t*(abs(t)**5*(x-w)+w),y,curve(t,z)+s*gap];
  };
  const front=(t,y,gap=0)=>end(-1,t,y,gap);
  const back=(t,y,gap=0)=>end(1,t,y,gap);

  // Space the longitudinal rings densely only where arches bend. The first
  // ring past a wheel well drops to sill height with a nearly vertical edge.
  const zs=profile.map(k=>k[0]);
  if(hd)for(let i=1;i<profile.length;i++)zs.push((profile[i-1][0]+profile[i][0])/2);
  for(const hub of [frontZ,rearZ]){
    zs.push(hub-arch-.006,hub+arch+.006);
    for(const t of range(hd?22:10,-pi/2,pi/2))zs.push(hub+arch*sin(t));
  }
  const rings=unique(zs);
  const bottom=z=>{
    const d=Math.min(abs(z-frontZ),abs(z-rearZ));
    return d<=arch+.0001?radius+.002+Math.sqrt(Math.max(0,arch*arch-d*d)):.131;
  };
  const cuts=hd?[0,.099,.206,.291,.391,.462,.528,.571,.628,.69,.722,.775,style.edge,.874,.916,.956,.984,1]:
    [0,.25,.39,.59,.72,style.edge,.946,1];
  const heights=hd?[0,.073,.14,.31,.5,.676,.853,.95,1]:[0,.207,.672,1];
  for(const s of sides){
    cabinDeck({model,s,paint,hard,color,cuts,rings,deck,start,finish,waist:style.waist});
    paint.grid(color,heights,rings,(t,z)=>panel(s,z,mix(station(z)[4],bottom(z),t)));
    hard.grid(recess,[0,-.33],rings,(t,z)=>panel(s,z,bottom(z),t));
    if(hd)for(const hub of [frontZ,rearZ]){
      const rotation=range(26,-pi/2,pi/2);
      hard.grid(jet,rotation,[.005,.015],(a,d)=>panel(s,hub+(arch-d)*sin(a),radius+.002+(arch-d)*cos(a),.004));
      hard.grid(rubber,rotation,[.48,.756],(a,x)=>[s*x,radius+.385*cos(a),hub+.38*sin(a)]);
    }
    for(const edge of sides){
      paint.grid(color,cuts,heights,(t,v)=>end(s,edge*t,mix(.131,deck(t,s<0?head:tail)[1],v)));
    }
    // Narrow ledge with a thicker, rising rear section supporting the sill.
    const sill=(t,u,d=0)=>panel(s,mix(frontZ+arch,rearZ-arch,t),.105+.076*u+(l?.057:.016)*t*t,.069+d);
    hard.grid(f?rubber:carbon,strip,ends,sill);
    hard.grid(jet,strip,[-.092,0],(t,d)=>sill(t,1,d));
    if(!f)paint.grid(color,strip,[.78,.956],(t,u)=>sill(t,u,.004));
    if(hd){
      for(const at of style.seams){
        const top=station(at)[4];
        hard.grid(rubber,[0,.0065],range(11), (dz,v)=>{
          const z=at+dz+(at>0?(l?.229:.12):-.039)*v;
          return panel(s,z,mix(.183,top,v),.0065);
        });
      }
      hard.grid(jet,range(11,...style.seams),[.182,.19],(z,y)=>panel(s,z,y,.008));
      const lock=style.seams[1]-.052;
      hard.grid(jet,[lock-.077,lock+.083],[.641,.669],(z,y)=>panel(s,z,y,.009));
      paint.grid(f?carbon:color,[lock-.067,lock+.074],[.649,.662],(z,y)=>panel(s,z,y,.013));
    }
  }
  hard.box(jet,0,.143,0,1.51,.096,size.length-.43);
  // Pinched side glass, curved header and wrap-around quarter windows.
  const roofPoint=(t,z,gap=0)=>{
    const [,y,w]=canopy(z);
    const fade=smooth(start,roofA,z)*smooth(finish,roofB,z);
    return [t*w,y-t*t*(p?.048:f?.025:.019)*fade+gap,z];
  };
  const sail=(s,t,z,gap=0)=>{
    const [x0,y0]=deck(style.waist,z),[x1,y1]=roofPoint(1,z);
    return [s*(mix(x0,x1,t)+(p?.019:.006)*sin(t*pi)+gap),mix(y0-.018,y1,t),z];
  };
  const pane=range(hd?16:8,-1,1);
  const wind=range(hd?12:6,start,roofA),sky=range(hd?10:5,roofA,roofB);
  const engine=range(hd?16:8,roofB,finish);
  glass.grid(white,pane,wind,roofPoint);
  paint.grid(color,pane,sky,roofPoint);
  (l?hard:glass).grid(l?carbon:white,pane,engine,roofPoint);
  const seal=(z1,z2)=>hard.grid(jet,pane,[z1,z2],(t,z)=>roofPoint(t,z,.007));
  seal(start,start+.057);seal(roofA-.036,roofA);
  seal(roofB,roofB+.029);seal(finish-.047,finish);
  if(hd){
    const xs=range(13,-.73,.72);
    hard.grid(jet,xs,[.001,.018],(t,i)=>roofPoint(t,start+.096+i+.084*t*t,.013));
    hard.grid(trim,xs,[.001,.009],(t,i)=>roofPoint(t,start+.088+i+.084*t*t,.014));
  }
  for(const s of sides){
    const frame=unique([...wind,...sky,...engine,style.quarter,start+.148]);
    const r0=frame.indexOf(start+.148),r1=frame.indexOf(style.quarter);
    const cross=hd?[0,.06,.28,.67,.93,1]:[0,.5,1];
    paint.grid(color,cross,frame.slice(0,r0+1),(v,z)=>sail(s,v,z));
    glass.grid(white,cross,frame.slice(r0,r1+1),(v,z)=>sail(s,v,z));
    paint.grid(color,cross,frame.slice(r1),(v,z)=>sail(s,v,z));
    paint.grid(color,[.911,1],frame,(t,z)=>roofPoint(s*t,z,.004));
    paint.grid(color,[.92,1],frame,(u,z)=>sail(s,u,z,.006));
    const glassZ=frame.slice(r0,r1+1);
    hard.grid(jet,[.876,.921],glassZ,(t,z)=>sail(s,t,z,.009));
    hard.grid(jet,[.014,.069],glassZ,(t,z)=>sail(s,t,z,.009));
    hard.grid(jet,cross,[style.post,style.post+.045],(t,z)=>sail(s,t,z-(p?.089:.052)*t,.013));
    if(hd){
      hard.grid(jet,[.892,.91],wind,(t,z)=>roofPoint(s*t,z,.007));
      hard.grid(jet,[.892,.91],engine,(t,z)=>roofPoint(s*t,z,.007));
      hard.grid(jet,cross,[style.quarter-.023,style.quarter],(t,z)=>sail(s,t,z,.009));
    }
    // Stalks and split-color mirror housings with a recessed rear face.
    const [z,y,x]=style.pod;
    const stem=(t,v,k=0)=>[s*mix(.741,x,t),mix(y-.121,y,t)+.026*v,z+.041*t+.029*k];
    hard.quad(carbon,stem);hard.quad(jet,(t,k)=>stem(t,0,k));
    const mirror=range(hd?16:8,0,tau);
    const cap=(a,t,k=0)=>[s*(x+.106*t*cos(a)),y+.049*t*sin(a),z+.052+k];
    paint.grid(p?carbon:color,mirror,[0,.666,1],(a,t)=>cap(a,t,.136*(t*t-1)));
    hard.grid(carbon,mirror,[.797,1],cap);
    glass.grid(0xd1edff,mirror,[0,.8],(a,t)=>cap(a,t,.001));
  }

  // Stripes and door vinyl are projections on the body rather than flat
  // decals, so each follows the shoulder and stays clear of the glazing.
  const stripes={
    twin:[[-.186,-.026],[.026,.186]],
    center:[[-.125,.125]],
    offset:[[.135,.26],[.284,.31]]
  }[livery]||[];
  for(const [lo,hi] of stripes){
    const stripe=(a,b)=>paint.grid(accent,[lo,hi],unique([a,...rings.filter(z=>z>a&&z<b),b]),
      (x,z)=>deck(x/station(z)[1],z,.007));
    stripe(head,start+.01);stripe(finish-.01,tail);
    paint.grid(accent,[lo,hi],sky,(x,z)=>roofPoint(x/canopy(z)[2],z,.007));
    for(const tip of sides){
      const z=tip<0?head:tail;
      paint.grid(accent,[lo,hi],[0,1],(x,v)=>{
        const t=x/station(z)[1],h=deck(t,z)[1];
        return end(tip,t,h-(tip<0?.099:.041)*v,.006);
      });
    }
  }
  if(livery!=='plain')for(const s of sides){
    if(livery==='sides'){
      // Finish the vinyl at the intake edge on the mid-engine cars.
      const sweep=(t,v)=>{
        const y=.204+.134*v+(p?.142:.061)*t**3;
        const stop=p?rearZ-arch-.014:f?.162+.272*(y-.205)/.201:.085+.432*(y-.204)/.492;
        return panel(s,mix(frontZ+arch+.011,stop,t),y,.015);
      };
      paint.grid(accent,strip,ends,sweep);
      if(hd)paint.grid(accent,strip,[1.11,1.225],sweep);
    }
    const door=(u,v,d=0)=>panel(s,-.127-s*(u-.5)*.464+.034*(1-v),.696-.369*v,.019+d);
    hard.grid(jet,range(5),range(6),door);
    paint.grid(accent,[.057,.95],[.885,.948],(u,v)=>door(u,v,.008));
    raceNumber(hard,Math.abs(Math.round(+spec.number||0))%100,(u,v)=>door(.106+.812*u,.083+.738*v,.011),white);
  }
  // Shared fascia tools work in local panel coordinates; the actual lens,
  // intake, exhaust and wing geometry is specific to each model below.
  const duct=(fn,rows=5,vertical=false)=>{
    hard.grid(recess,strip,[0,.5,1],fn);
    if(hd)for(let j=1;j<=rows;j++){
      const t=j/(rows+1),w=.151/(rows+1);
      if(vertical)hard.grid(carbon,[t-w,t+w],[.024,.97],(u,v)=>fn(u,v,.006));
      else hard.grid(carbon,strip,[t-w,t+w],(u,v)=>fn(u,v,.006));
    }
  };
  const pipe=(x,y,z,r)=>{
    const tube=(type,c,from,to,d1,d2)=>type.grid(c,angle,[0,1],(a,t)=>{
      const radial=mix(from,to,t);return [x+radial*cos(a),y+radial*sin(a),z+mix(d1,d2,t)];
    });
    tube(hard,p?carbon:steel,r,r,-.107,-.004);
    tube(hard,p?steel:alloy,r,r*.835,-.004,0);
    tube(hard,recess,0,r*.835,-.037,-.0005);
    if(hd)tube(hard,carbon,r*.802,r*.78,-.002,-.014);
  };
  const plate=(y,z,scale=1)=>{
    hard.box(jet,0,y,z,.452*scale,.137*scale,.022);
    if(hd){
      hard.box(steel,0,y-.06*scale,z+.012,.44*scale,.005,.003);
      wordmark(hard,(u,v)=>[(u-.5)*.337*scale,y+(.5-v)*.082*scale,z+.014]);
      for(const s of sides)hard.box(alloy,.202*s*scale,y,z+.014,.011,.011,.006);
    }
  };
  const splitter=(e,reach,top,scale)=>{
    const at=(x,y,z)=>end(e,x*scale,y,reach+z);
    hard.grid(carbon,across,[.092,top],(x,y)=>at(x,y,0));
    hard.grid(rubber,across,[-.245,0],(x,z)=>at(x,top,z));
    if(hd)hard.grid(trim,across,[.092,.099],(x,y)=>at(x,y,.002));
  };
  splitter(-1,head+size.length*.5,.143,l?1.119:f?1.066:1.079);
  splitter(1,size.length*.5-tail,.136,l?1.045:1.014);
  function diffuser(width,n,h){
    const diff=(x,v,d=0)=>back(x*width,.125+v*h+.064*Math.abs(x)**3,.024+d);
    hard.grid(recess,across,[0,.33,.81,1],diff);
    hard.grid(carbon,across,[.884,1],(x,v)=>diff(x,v,.008));
    for(let i=-n;i<=n;i++){
      if(!l&&i===0)continue;
      const x=i*.786*width/n;
      const z=back(x,.23,size.length*.5-tail)[2];
      profilePiece(hard,carbon,(a,b,d)=>[x+d,b,z+a],
        [[-.273,.103],[0,.097],[0,.146],[-.047,.136+h*.67],[-.281,.178]],.021);
    }
  }
  const aux={...ctx,color,accent,wing,angle,strip,across,deck,panel,front,back,roofPoint,sail,head,tail,duct,pipe,plate,diffuser};
  if(p)porsche(aux);
  else if(f)ferrari(aux);
  else lamborghini(aux);
  if(wing==='race')competitionWing(aux);
  if(wing==='lip'){
    const lip=(t,v,d=0)=>deck(t*.911,tail-.133+.134*v,.008+.078*v+d);
    hard.grid(carbon,across,strip,lip);
    hard.grid(jet,across,[-.083,0],(t,h)=>lip(t,1,h));
    paint.grid(color,across,[.76,.94],(t,v)=>lip(t,v,.003));
  }
  if(f){
    // Fit the short nose and bumper. Keep the axle
    // positions, wheel arches, wheelbase and greenhouse unchanged.
    for(const [layer,first] of startOffsets){
      const coords=layer.positions;
      for(let i=first+2;i<coords.length;i+=3){
        const z=coords[i];
        coords[i]+=.036*(smooth(-1.565,-2.215,z)-smooth(1.73,2.215,z));
      }
    }
    return {...size,length:4.358,width:1.97};
  }
  return {...size};
}

// The 992's rounded fenders rise well above its bonnet. The oval lamps
// project up and forward out of those crowns, complete with four DRLs.
function porsche(c){
  const {hd,paint,hard,red,led,color,wing,angle,strip,across,deck,panel,front,back,roofPoint,duct,pipe,plate,diffuser}=c;
  duct((u,v,d=0)=>front((u*2-1)*(.514+.061*v),.163+.241*v,.017+d),7);
  for(const s of sides){
    duct((u,v,d=0)=>front(s*mix(.568+.05*v,.971-.038*v,u),.16+.269*v+.015*u,.017+d),4);
    led.grid(0xf1f9ff,strip,[.421,.444],(t,y)=>front(s*(.675+.239*t),y+.016*t,.032));
    // Continuous beveled surround, dark optic and recessed projector.
    const lens=(a,r,h=0)=>{
      const x=.741+.146*cos(a)*r,b=.161*sin(a)*r;
      return [s*(x-.011*sin(a)*r),.704+.738*b+h*.661,-1.989+.675*b+.28*(x-.741)-h*.751];
    };
    paint.grid(color,angle,[0,.65,.95,1],(a,u)=>{
      const crown=deck(s*(.808+.162*cos(a)),-1.977+.226*sin(a));
      const rim=lens(a,1.062);
      return rim.map((x,i)=>mix(x,crown[i],u));
    });
    hard.grid(jet,angle,[.87,1.066],(a,r)=>lens(a,r,.002));
    hard.grid(steel,angle,[.846,.9],(a,r)=>lens(a,r,.003));
    hard.grid(0x192431,angle,[0,.849],(a,r)=>lens(a,r,.005))
    if(hd)c.glass.grid(white,angle,[0,.418,.76,.924],(a,r)=>lens(a,r,.018+.034*(1-r*r)))
    led.grid(0xc3e5ff,angle,[.777,.826],(a,r)=>lens(a,r,.008));
    const lamp=(a,r,h=0)=>lens(a,r,.01+h);
    hard.grid(alloy,angle,[.27,.335],lamp);
    led.grid(0xe1eeff,angle,[0,.273],lamp);
    for(const x of sides)for(const y of sides){
      const segment=(u,v)=>{
        const dx=.391*x+u*.225,dy=.397*y+v*.095;
        return lens(Math.atan2(dy,dx),Math.hypot(dx,dy),.015);
      };
      led.grid(white,[-.5,.5],[-.5,.5],segment);
    }
    // Paired centre radiators and the vertical guides on their edges.
    const hood=(u,v,d=0)=>deck(s*(.096+.061*v+u*(.289+.056*v)),-1.906+.719*v+.096*u,.016+d);
    hard.grid(recess,range(5),strip,hood);
    hard.grid(carbon,[.012,.984],[.745,.922],(u,v)=>hood(u,v,.011));
    hard.grid(trim,[.011,.986],[.743,.766],(u,v)=>hood(u,v,.018));
    hard.grid(carbon,strip,[0,.053],(v,h)=>hood(1,v,h*(1-v*v)));
    if(hd)for(let j=0;j<7;j++)hard.grid(carbon,[.014,.982],[.065+j*.089,.102+j*.089],(u,v)=>hood(u,v,.009));
    const louvers=(u,z,h=0)=>deck(s*(.717+.202*u),z,.013+h);
    hard.grid(jet,range(6),range(7,-1.444,-.997),louvers);
    for(let j=0;j<6;j++){
      const z=-1.419+j*.071;
      hard.grid(carbon,range(5),ends,(u,v)=>louvers(u,z+.045*v,.021-.016*v));
      if(hd)hard.grid(steel,range(5),[z,z+.004],(u,x)=>louvers(u,x,.022));
    }
    if(hd){
      hard.grid(jet,strip,ends,(v,u)=>deck(s*(.492+.145*v+.005*u),-2.122+v*1.157,.009));
      for(let j=0;j<2;j++)hard.grid(carbon,strip,ends,(t,u)=>
        panel(s,-2.103+.456*t,.191+.104*j+.106*t*t,.108*u*(1-.51*t)));
      // Tall wheel-wake blades and the rear haunch intake.
      for(const z of [-.779,1.726]){
        hard.grid(carbon,range(7),ends,(v,t)=>panel(s,z-.043*t+.053*v,.175+.475*v,t*(.086-.051*v)));
        hard.grid(trim,range(7),ends,(v,t)=>panel(s,z-.046+.053*v+.01*t,.175+.475*v,.087-.051*v));
      }
      hard.grid(jet,[.67,.699],[.535,.67],(t,z)=>panel(s,z,t,.012));
      for(const x of [.364,.375])hard.grid(carbon,range(8,-.122,.559),[0,.020],(z,h)=>roofPoint(s*x,z,.004+h));
    }
    const sideIntake=(x,v,d=0)=>panel(s,mix(.529+.103*v,.843-.044*v,x),.469+.142*x+.163*v,.018+d);
    hard.grid(recess,strip,ends,sideIntake);
    hard.grid(trim,strip,[.89,1],(x,v)=>sideIntake(x,v,.009));
    const outlet=(x,v,d=0)=>panel(s,mix(1.721+.067*v,2.052-.068*v,x),.202+.050*x+.341*v,.015+d);
    hard.grid(recess,strip,[0,.46,1],outlet);
    for(let j=0;j<3;j++)hard.grid(carbon,strip,[.17+.24*j,.218+.24*j],(x,v)=>outlet(x,v,.011));
    hard.grid(jet,range(8),[0,.049],(z,v)=>deck(s*(.117+.658*z),1.66+v,.014));
    pipe(.101*s,.275,2.281,.084);
  }
  // Vertical engine-cover vanes separated by a centre brake light.
  for(const s of sides){
    const cover=(t,v,h=0)=>deck(s*t,1.682+.289*v,.014+h);
    hard.grid(recess,range(8,.021,.653),range(5),cover);
    for(let j=0;j<9;j++){
      const x=.053+.068*j;
      hard.grid(carbon,[x,x+.023],range(5),(u,v)=>cover(u,v,.014));
    }
    red.grid(signal,[.017,.032],range(5),(u,v)=>cover(u,v,.022));
  }
  const tailBand=(x,v,d=0)=>back(x*.995,.675+.103*v-.014*x*x,.018+d);
  hard.grid(jet,across,ends,tailBand);
  hard.grid(ruby,across,[.502,.867],(t,v)=>tailBand(t,v,.005));
  red.grid(0xff2116,across,[.67,.881],(t,v)=>tailBand(t,v,.008));
  for(const s of sides){
    const corner=(t,v,d=0)=>tailBand(s*(.511+.482*t),.184+.371*v-.127*t,.01+d);
    red.grid(signal,strip,[.082,.474],corner);
    led.grid(0xc7e0eb,strip,[.602,.79],corner);
    red.grid(0xf42214,strip,[.461,.482],(t,y)=>back(s*(.711+.206*t),y+.013*t,.019));
    // Continuation of the red band around each rounded tail corner.
    hard.grid(jet,range(7,1.893,2.232),[.674,.759],(z,y)=>panel(s,z,y,.014));
    red.grid(signal,range(7,1.893,2.232),[.73,.751],(z,y)=>panel(s,z,y,.019));
    duct((u,v,d=0)=>back(s*(.338+.579*u),.292+.138*v+.042*u,.016+d),5,true);
  }
  diffuser(.968,4,.207);
  plate(.536,2.26);
  if(wing==='stock'){
    // Twin-element DRS wing, suspended on a pair of hooked top mounts.
    const foil=(x,t,h=0)=>[x*.941,1.246+.072*t-.016*sin(pi*t)+.008*x*x+h,1.867+.371*t+.04*x*x];
    airfoil(c,foil,.027);
    hard.grid(carbon,across,ends,(x,t)=>foil(x,.11+.62*t,-.106+.037*t));
    hard.grid(steel,across,[-.092,-.069],(x,h)=>foil(x,.73,h));
    for(const s of sides){
      const stem=(z,y,x)=>[s*(.406+x),y,z];
      profilePiece(hard,carbon,stem,[[1.721,.874],[1.991,.866],[1.85,1.221],[1.778,1.289],[1.69,1.246]],.035);
      profilePiece(hard,carbon,stem,[[1.704,1.207],[1.746,1.304],[1.828,1.337],[2.017,1.315],[2.087,1.267],[1.939,1.244],[1.811,1.265]],.036);
      hard.box(carbon,s*.406,.904,1.822,.088,.057,.273);
      profilePiece(hard,carbon,(z,y,x)=>[s*(.938+x),y,z],[[1.811,1.149],[1.84,1.289],[2.208,1.345],[2.292,1.315],[2.265,1.144],[2.177,1.114]],.018);
      paint.grid(color,[1.851,2.241],[0,.014],(z,d)=>[s*.949,1.254+(z-1.85)*.158+d,z]);
    }
  }
}

function airfoil({hd,hard},fn,thickness){
  const chord=hd?[0,.095,.34,.598,.858,1]:[0,.4,1],span=range(hd?20:10,-1,1);
  hard.grid(carbon,span,chord,fn);
  hard.grid(rubber,span,chord,(x,v)=>fn(x,v,-thickness));
  hard.grid(trim,span,[-thickness,0],(x,h)=>fn(x,1,h));
  hard.grid(jet,span,[-thickness,0],(x,h)=>fn(x,0,h));
  for(const s of sides)hard.grid(carbon,chord,[-thickness,0],(v,h)=>fn(s,v,h));
}
function competitionWing(c){
  const {hard,paint,color,tail,deck}=c;
  const h=c.spec.model==='gt3rs'?1.376:1.25;
  const wing=(t,u,k=0)=>[t*1.01,h+.078*(u-.5)+.027*t*t-.015*sin(pi*u)+k,tail-.348+.361*u+.044*t*t];
  airfoil(c,wing,.032);
  for(const s of sides){
    const post=deck(s*.456,tail-.294);
    profilePiece(hard,carbon,(z,y,d)=>[post[0]+d,y,z],[[tail-.328,post[1]-.075],[tail-.136,post[1]-.092],[tail-.089,h],[tail-.246,h-.012]],.033);
    profilePiece(hard,jet,(z,y,d)=>[s*(1.008+d),y,z],[[tail-.307,h-.133],[tail-.333,h+.039],[tail+.026,h+.116],[tail+.087,h+.073],[tail+.08,h-.118]],.019);
    paint.grid(color,[tail-.282,tail+.05],[0,.033],(z,y)=>[s*1.019,h-.085+.191*(z-tail+.282)+y,z]);
  }
}

// F40: blunt wedge nose, flush retractable headlight covers, black clamshell
// shut line, the characteristic slotted engine screen and a body-color bridge.
function ferrari(c){
  const {hd,paint,hard,red,led,color,wing,angle,strip,across,deck,panel,front,back,roofPoint,sail,head,tail,duct,pipe,plate}=c;
  duct((u,v,d=0)=>front((u*2-1)*(.384+.081*v),.156+.118*v,.014+d),3);
  hard.grid(jet,across,[.293,.316],(x,y)=>front(x,y,.009));
  hard.grid(jet,across,[.432,.457],(x,y)=>back(x,y,.011));
  // Round lamps sit proud of a perforated panel running across the body.
  duct((t,v,d=0)=>back((t*2-1)*.975,.474+.299*v,.019+d),8);
  if(hd)for(let i=-24;i<=24;i++){
    const x=i*.0391;
    hard.grid(carbon,[x-.0029,x+.0029],[.481,.769],(u,v)=>back(u,v,.027));
  }
  for(const s of sides){
    const guide=(u,v,d=0)=>deck(s*(.512+.374*u+.024*v),-2.161+.169*v+.019*u,.013+d);
    hard.grid(rubber,range(6),range(3),guide);
    hard.grid(0x94a4ad,range(6,.035,.959),[.075,.912],(u,v)=>guide(u,v,.005));
    led.grid(0xffb32c,[.716,.95],[.112,.888],(u,v)=>guide(u,v,.009));
    led.grid(0xf9f3e2,range(5,.069,.658),[.191,.817],(u,v)=>guide(u,v,.009));
    if(hd)for(let j=0;j<8;j++){
      const t=.087+.073*j;
      hard.grid(alloy,[t,t+.014],[.192,.818],(u,v)=>guide(u,v,.013));
    }
    // Subtle black perimeter around the closed pop-up lamp panels.
    const popup=(u,v,d=0)=>deck(s*(.529+.357*u+.019*v),-1.965+.273*v-.015*u,.008+d);
    hard.grid(jet,range(5),range(4),popup);
    paint.grid(color,range(6,.019,.979),range(4,.024,.975),(u,v)=>popup(u,v,.005));
    const ductTop=(u,v,d=0)=>deck(s*(.199+.158*v+(.019+.138*v**2)*u),-1.904+.438*v,.012+d);
    hard.grid(recess,ends,strip,ductTop);
    hard.grid(trim,[.083,.951],[.847,.921],(u,v)=>ductTop(u,v,.005));
    duct((u,v,d=0)=>front(s*mix(.622-.045*v,.905,u),.169+.092*v,.013+d),2);
    // The wrap-around line is interrupted by the wheel-arch cutouts.
    for(const [a,b] of [[head,-1.492],[-.744,.953],[1.705,tail]]){
      hard.grid(jet,range(hd?15:6,a,b),[0,.022],(z,v)=>panel(s,z,.294+.139*smooth(head,-1.19,z)+v,.006));
    }
    // Flush NACA ducts on the doors and deeply sculpted rear intake.
    const naca=(u,v,d=0)=>panel(s,.122+.426*u,.59+.077*u+(v-.5)*(.023+.164*u*u),.016+d);
    hard.grid(jet,strip,[0,.51,1],naca);
    hard.grid(trim,[.86,.968],[.065,.933],(u,v)=>naca(u,v,.008));
    const scoop=(t,u,d=0)=>panel(s,mix(.178+.272*u,.901-.042*u,t),.205+.201*u+.037*t,.022+d);
    hard.grid(recess,strip,ends,scoop);
    hard.grid(carbon,strip,[.068,.151],(u,v)=>scoop(u,v,.006));
    paint.grid(color,[.85,1],ends,(u,v)=>scoop(u,v,.012+.018*(1-u)));
    const topScoop=(t,v,d=0)=>sail(s,.13+.63*v,.872+.707*t-.115*v,.014+d);
    hard.grid(recess,strip,range(4),topScoop);
    paint.grid(color,strip,[.813,1],(t,v)=>topScoop(t,v,.008+.012*(1-v)));
    for(let j=0;j<4;j++){
      const z=1.772+.081*j;
      const slot=(t,v,d=0)=>panel(s,z+.065*t+.044*v,.497+.243*v,.013+d);
      hard.grid(jet,ends,range(4),slot);
      hard.grid(trim,[.846,1],ends,(t,v)=>slot(t,v,.005));
    }
    if(hd){
      // Hinged sliding pane on the side window.
      const slit=(t,v)=>sail(s,.138+.541*v,-.342+.633*t+.167*v,.013);
      for(const u of [0,.987]){
        hard.grid(jet,[u,u+.013],strip,slit);
        hard.grid(jet,strip,[u,u+.013],slit);
      }
      for(let j=0;j<3;j++)hard.grid(jet,[.753,.79,.842,.892],[-1.231+.085*j,-1.192+.085*j],(u,z)=>deck(s*u,z,.01));
    }
    for(const i of [0,1]){
      const x=s*(.597+.213*i);
      const lens=(a,r,gap=0)=>back(x+.101*r*cos(a),.633+.096*r*sin(a),.033+gap);
      hard.grid(jet,angle,[0,1.062],lens);
      hard.grid(steel,angle,[.946,1],(a,t)=>lens(a,t,.005));
      hard.grid(i?0xa73a12:ruby,angle,[0,.949],(a,t)=>lens(a,t,.011));
      red.grid(i?0xff551e:signal,angle,[.692,.911],(a,t)=>lens(a,t,.015));
      red.grid(i?0xf84a0d:0xfe150c,angle,[0,.551],(a,t)=>lens(a,t,.016));
      if(hd)hard.grid(i?0xb64c16:ruby,angle,[.348,.389],(a,t)=>lens(a,t,.017));
    }
    hard.grid(recess,range(7),ends,(u,v)=>back(s*(.454+.42*u),.192+.099*v,.009));
    if(hd)for(let j=0;j<5;j++)hard.grid(carbon,[.473+j*.078,.482+j*.078],[.192,.291],(x,y)=>back(s*x,y,.016));
  }
  engineBay(hard,false,hd,deck,roofPoint,c.spec)
  // Wide transverse cooling slots over the mid-mounted engine.
  const width=range(hd?14:6,-.884,.884);
  for(let j=0;j<10;j++){
    const z=.669+.122*j;
    hard.grid(jet,width,[0,.081],(x,u)=>roofPoint(x,z+u,.011+.009*u/.081));
    hard.grid(trim,width,[.077,.09],(x,u)=>roofPoint(x,z+u,.022));
  }
  hard.grid(recess,across,[.128,.264],(u,v)=>back(.291*u,v,.013));
  for(const i of [-1,0,1])pipe(.128*i,.202,2.214,i===0?.046:.061);
  plate(.354,2.182,.881);
  if(wing==='stock'){
    // Swept uprights taper into the rear quarter panels.
    for(const s of sides){
      const fin=(u,v,d=0)=>[s*(.879+.054*v+d),.805+.316*v+.009*u,mix(1.614+.194*v,2.136+.011*v,u)];
      paint.grid(color,range(5),range(4),fin);
      paint.grid(color,range(5),range(4),(u,v)=>fin(u,v,-.061));
      for(const t of ends)paint.grid(color,[-.061,0],range(5),(d,v)=>fin(t,v,d));
      paint.grid(color,strip,[-.061,0],(u,d)=>fin(u,1,d));
    }
    const blade=(x,u,d=0)=>[x*.923,1.102+.034*u+.019*sin(pi*u)-.011*x*x+d,1.823+.317*u+.01*x*x];
    paint.grid(color,across,range(7),blade);
    paint.grid(color,across,range(5),(x,u)=>blade(x,u,-.054));
    for(const t of ends)paint.grid(color,across,[-.054,0],(x,d)=>blade(x,t,d));
    for(const s of sides)paint.grid(color,range(6),[-.054,0],(u,d)=>blade(s,u,d));
  }
}

// The SVJ has a faceted nose, Y-shaped running lamps and high exhaust outlets.
function lamborghini(c){
  const {hd,paint,hard,red,led,color,wing,strip,across,deck,panel,front,back,roofPoint,sail,duct,plate,pipe,diffuser}=c;
  const grille=(u,v,d=0)=>front((2*u-1)*(.491-.221*v),.143+.192*v,.017+d);
  duct(grille,10,true);
  hard.grid(carbon,across,[.201,.231],(u,y)=>front(.47*u,y+.119*(1-abs(u)),.038));
  for(const s of sides){
    const lamp=(u,v,d=0)=>deck(s*mix(.418+.339*v,.91+.018*v,u),-2.352+.068*u+.501*v+.119*u*v,.024+d);
    hard.grid(jet,range(8),range(9),lamp);
    const face=(u,v)=>lamp(u,v,.011)
    if(hd){
      c.glass.grid(white,range(8),range(9),(u,v)=>lamp(u,v,.018+.014*sin(pi*u)*sin(pi*v)))
      hard.grid(steel,range(7,.161,.835),[.123,.159],(u,v)=>lamp(u,v,.015))
      hard.grid(trim,range(7,.144,.576),[.591,.729],(u,v)=>lamp(u,v,.011))
    }
    // Faceted, branching white daytime light signatures.
    bar(led,0xf3fcff,face,[.075,.084],[.614,.266],.083);
    bar(led,0xf3fcff,face,[.597,.268],[.839,.885],.069);
    bar(led,0xf3fcff,face,[.607,.27],[.914,.074],.083);
    if(hd){
      led.grid(white,[.152,.427],[.379,.502],(u,v)=>lamp(u,v,.013));
      hard.grid(steel,[.116,.452],[.545,.586],(u,v)=>lamp(u,v,.012));
      hard.grid(carbon,strip,[.033,.047],(t,u)=>deck(s*(.16+.27*t+u),-2.165+.778*t,.011));
      // Twin intakes at the nose and the splitter end fences.
      const scoop=(u,v)=>deck(s*(.067+.302*u),-2.32+.103*v+.154*u,.013);
      hard.grid(jet,strip,ends,scoop);
      paint.grid(color,strip,[.843,1],(u,v)=>deck(s*(.071+.294*u),-2.319+.102*v+.154*u,.021));
      hard.grid(carbon,range(8,-2.252,-1.739),ends,(z,u)=>panel(s,z,.131+.131*u*smooth(-2.251,-1.786,z),.078));
    }
    duct((u,v,h=0)=>front(s*mix(.542-.204*v,.981-.078*v,u),.153+.208*v+.022*u,.016+h),5);
    const cheek=(u,v,d=0)=>front(s*(.441+.187*u+.279*v),.302-.147*v+.046*u,.035+d);
    paint.grid(color,range(4),range(4),cheek);
    // The leading edge of the rear arch overhangs a wide black inlet.
    const intake=(u,v,d=0)=>panel(s,mix(.097+.432*v,.94+.024*v,u),.204+.492*v+.006*u,.025+d);
    hard.grid(recess,range(6),range(7),intake);
    hard.grid(carbon,strip,[.759,.998],(u,v)=>intake(u,v,.014));
    paint.grid(color,[.042,.126],strip,(u,v)=>intake(u,v,.029));
    hard.grid(trim,[.875,.966],strip,(u,v)=>intake(u,v,.026));
    hard.grid(carbon,strip,ends,(u,v)=>panel(s,-.848+1.069*u,.229+.048*v+.081*(1-u)**2,.026));
    const flying=(u,v,d=0)=>sail(s,.082+.56*v,.879+.883*u-.048*v,.019+d);
    hard.grid(carbon,strip,range(5),flying);
    hard.grid(recess,strip,[.214,.638],(u,v)=>flying(u,v,.006));
    paint.grid(color,strip,[.759,.998],(u,v)=>flying(u,v,.027*(1-u)));
    // Triple angular taillights in a dark six-sided housing.
    const lens=(t,v,d=0)=>back(s*mix(.323+.087*(1-v),.982-.056*v,t),.612+.123*v+.021*t,.021+d);
    hard.grid(jet,strip,ends,lens);
    hard.grid(ruby,strip,[.809,.907],(u,v)=>lens(u,v,.007));
    for(let j=0;j<3;j++){
      const branch=(u,v)=>lens(.021+.319*j+.313*u,v,.013);
      bar(red,signal,branch,[.052,.538],[.532,.538],.133);
      bar(red,signal,branch,[.463,.536],[.869,.837],.135);
      bar(red,0xff2714,branch,[.463,.525],[.933,.148],.131);
    }
    const exhaust=(u,v,d=0)=>back(s*mix(.063+.047*v,.922-.049*v,u),.387+.199*v+.014*u,.019+d);
    duct(exhaust,11,true);
    pipe(s*.294,.49,2.47,.095);
    hard.grid(jet,range(7),ends,(t,v)=>panel(s,1.851+.418*t,.353+.353*v+.027*t,.015));
    if(hd)for(let j=0;j<4;j++){
      const v=.394+.08*j;
      hard.grid(trim,range(8,1.864,2.237),[v,v+.022],(z,u)=>panel(s,z,u,.022));
    }
    red.grid(signal,range(5,.639,.899),[.319,.339],(t,y)=>back(s*t,y,.029));
    paint.grid(color,range(7),ends,(t,u)=>back(s*(.388+.524*t),.285+.096*t+.043*u,.043));
  }
  for(let j=0;j<6;j++){
    const z=.778+j*.192;
    for(const s of sides){
      const vent=(x,u,d=0)=>roofPoint(s*(.094+.764*x),z+.14*u-.066*x,.019+d);
      hard.grid(recess,strip,ends,vent);
      paint.grid(color,strip,[.768,1],(x,u)=>vent(x,u,.021));
    }
  }
  paint.grid(color,[-.09,0,.09],range(12,.647,2.119),(x,z)=>roofPoint(x,z,.018-.049*abs(x)));
  diffuser(.979,4,.238);
  plate(.658,2.425,.862);
  if(wing==='stock'){
    const blade=(x,t,d=0)=>[x*.946,1.053+.053*t+.091*Math.max(0,abs(x)-.77)+d,1.983+.22*t+.139*abs(x)];
    airfoil(c,blade,.036);
    for(const s of sides){
      profilePiece(hard,carbon,(z,y,x)=>[s*(.612+x),y,z],[[1.85,.882],[2.19,.853],[2.26,1.062],[2.081,1.067]],.041);
      profilePiece(hard,carbon,(z,y,x)=>[s*(.94+x),y,z],[[2.085,1.066],[2.331,1.002],[2.367,1.142],[2.29,1.196]],.026);
      paint.grid(color,[.766,.932],[0,.009],(x,d)=>blade(s*x,.949,d));
      paint.grid(color,range(9,.742,1),[.923,.983],(x,u)=>blade(s*x,u,.004));
    }
    profilePiece(hard,carbon,(z,y,d)=>[d,y,z],[[1.571,.936],[2.038,.841],[2.183,1.095],[2.013,1.084]],.092);
  }
}
