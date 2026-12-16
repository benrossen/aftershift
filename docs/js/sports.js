import {cabinDeck,engineBay} from './cockpit.js'
// Handmade A90, S650 and C8 skins. Coordinates in metres, nose towards -Z.
// The stations control the overall silhouette, shoulders and sill taper.
// All trim is projected onto the same surfaces as the underlying panels.
import {loft,range,mix,clamp,smooth,sides,pi,tau,raceNumber,motif,wordmark,rubber,jet,recess,carbon,trim,steel,alloy,white,ruby,signal} from './modelKit.js'

const {abs,sin,cos,sqrt,min,max}=Math;
const sizes={
  supra:  {frontZ:-1.253,rearZ:1.216,frontX:.793,rearX:.795,radius:.332,length:4.382,width:1.854,hoodY:1.059,hoodZ:-.747},
  mustang:{frontZ:-1.455,rearZ:1.263,frontX:.788,rearX:.822,radius:.344,length:4.811,width:1.915,hoodY:1.147,hoodZ:-.833},
  c8:     {frontZ:-1.296,rearZ:1.426,frontX:.817,rearX:.806,radius:.34,length:4.63,width:1.933,hoodY:1.007,hoodZ:-1.206}
};
const glassTint=0xe4ebf1;
const full=[0,1];
const customStripes={
  twin:[[-.215,-.024],[.024,.215]],
  center:[[-.174,-.15],[-.131,.131],[.15,.174]],
  offset:[[.112,.245],[.266,.295]]
};

export function sports(ctx) {
  const {spec,hd,paint,glass,hard,led,red}=ctx;
  const {model,color='#eec816',accent='#171a1e',livery='plain',wing='stock'}=spec;
  const number=Math.round(abs(Number(spec.number)||0))%100;
  const supra=model==='supra', ford=model==='mustang', vette=model==='c8';
  const dims=sizes[model],{frontZ,rearZ,length,radius}=dims;
  const end=length/2-.047,nose=-end;
  const axles=[frontZ,rearZ],arch=radius+.034;
  const custom=customStripes[livery]||[];
  const lo=ford?.155:.137;
  const duck=supra&&wing==='stock'?.065:0;
  // z, breadth at fender, centre line, fender crest, side highlight
  const stations=supra?[
    [nose,.771,.576,.658,.493],[-2.06,.82,.648,.711,.582],
    [-1.87,.879,.703,.764,.667],[-1.58,.912,.72,.843,.766],
    [-1.28,.922,.739,.863,.802],[-1.02,.908,.752,.853,.79],
    [-.69,.868,.803,.819,.746],[-.38,.85,.823,.813,.73],
    [.03,.84,.823,.799,.722],[.33,.865,.803,.828,.755],
    [.73,.909,.835,.902,.831],[1.18,.927,.89,.956,.861],
    [1.52,.916,.903,.928,.828],[1.79,.895,.9,.903,.811],
    [1.94,.871,.91+duck*.08,.915,.812],[2.08,.833,.925+duck*.65,.898,.792],
    [end,.772,.93+duck,.866,.789]
  ]:ford?[
    [nose,.844,.819,.802,.727],[-2.285,.9,.868,.867,.79],
    [-2.1,.918,.895,.895,.846],[-1.79,.932,.913,.936,.871],
    [-1.435,.938,.917,.948,.89],[-1.06,.929,.929,.93,.888],
    [-.776,.919,.94,.925,.878],[-.32,.9,.943,.92,.881],
    [.27,.906,.96,.943,.894],[.71,.93,.971,.967,.919],
    [1.14,.955,.975,1.003,.959],[1.44,.957,.989,1.01,.956],
    [1.79,.942,.991,1.002,.954],[2.137,.926,1.005,1.014,.97],
    [end,.886,1.027,1.016,.973]
  ]:[
    [nose,.793,.451,.533,.402],[-2.155,.862,.515,.641,.516],
    [-1.947,.904,.594,.735,.647],[-1.69,.933,.661,.801,.724],
    [-1.318,.957,.707,.84,.786],[-1.008,.943,.756,.828,.769],
    [-.64,.914,.786,.818,.756],[-.25,.879,.797,.817,.777],
    [.11,.861,.81,.839,.799],[.47,.866,.837,.875,.823],
    [.76,.931,.86,.946,.873],[1.07,.96,.881,.975,.909],
    [1.429,.966,.876,.956,.891],[1.87,.959,.875,.911,.861],
    [2.042,.938,.894,.901,.848],[end,.891,.913,.893,.848]
  ];
  const interpolate=loft(stations), sections=new Map();
  function station(z){
    let section=sections.get(z);
    if(!section){section=interpolate(z);sections.set(z,section)}
    return section;
  }
  const warp=(z,t)=>{
    const a=abs(t);
    const round=supra?.6*a*a+.4*a**6:ford?.46*a*a+.54*a**8:.66*a+.34*a**7;
    return z+(z<0?(vette?.234:supra?.212:.115):-(supra?.172:ford?.101:.135))*round*smooth(end-.39,end,abs(z));
  };
  const tuck=(z,t,y)=>{
    const tip=smooth(end-.318,end,abs(z));
    const waist=1-smooth(lo,.44,y);
    return (z<0?1:-1)*tip*waist*(.022+.076*t**6);
  };
  function deck(t,z,lift=0){
    const [,w,mid,crest,edge]=station(z),x=abs(t);
    const hood=1-smooth(-1.27,-.59,z);
    let y;
    if(supra) {
      y=mix(mid,crest,smooth(.355,.815,x))-(crest-edge)*smooth(.808,1.022,x);
      y-=.021*hood*sin(x*pi*1.1)**2+.756*(duck*smooth(1.89,end,z))*smooth(.37,.9,x);
    } else if(ford){
      const ridge=mix(.35,.54,smooth(nose,-.9,z));
      y=mix(mid,crest,smooth(.47,.935,x))-(crest-edge)*smooth(.933,1,x);
      y-=.034*hood*(smooth(ridge-.042,ridge+.012,x)-smooth(ridge+.026,.89,x));
    } else{
      y=mix(mid,crest,smooth(.48,.817,x))-(crest-edge)*smooth(.824,1,x);
      y-=.026*hood*(smooth(.405,.447,x)-smooth(.447,.768,x));
      y+=.016*hood*max(0,1-x*9);
    }
    return [w*t,y+lift,warp(z,t)];
  }
  function sideTaper(z,y){
    const top=deck(1,z)[1],t=clamp((top-y)/(top-lo));
    const center=smooth(frontZ,frontZ+.58,z)*(1-smooth(rearZ-.7,rearZ,z));
    const roll=smooth(.57,1,t);
    const crown=smooth(0,.25,t)-smooth(.24,.67,t);
    const corner=smooth(end-.444,end-.162,abs(z));
    if(vette) return (.025+corner*.048)*roll+center*(.088*smooth(.17,.64,t)-.064*roll)-.01*crown;
    if(supra) return (.055+corner*.052)*t*t+(.058*center)*(smooth(.13,.68,t)-.69*roll)-.008*crown;
    return (.028+corner*.052)*roll+center*(.036*smooth(.15,.91,t)-.018*roll)+.021*smooth(.09,.21,t)-.019*roll;
  }
  function flank(s,z,y,out=0){
    return [s*(station(z)[1]-sideTaper(z,y)+out),y,warp(z,1)+tuck(z,s,y)];
  }
  function endFace(s,t,y,out=0){
    const z=s<0?nose:end;
    const u=clamp((y-lo)/(deck(t,z)[1]-lo)),a=abs(t);
    let d;
    if(ford&&s===1)d=.071*(1-abs(2*u-1))+.013*sin(4*pi*u);
    else if(supra)d=(s>0?.034:.062)*sin(pi*u)**2;
    else d=(s>0?.056:.043)*sin(pi*u)**2;
    return [t*(station(z)[1]-sideTaper(z,y)),y,warp(z,t)+tuck(z,t,y)+s*(out-d*(1-a**6))];
  }
  const fore=(t,y,l)=>endFace(-1,t,y,l),aft=(t,y,l)=>endFace(1,t,y,l);
  const bottom=z=>{
    const d=min(abs(z-frontZ),abs(z-rearZ));
    return d>arch+.0001?lo:radius+sqrt(max(0,arch**2-d*d));
  };
  const [a,b,c,d,h]=supra?[-.713,.004,.748,1.76,1.293]:ford?[-.786,-.057,.796,1.921,1.397]:[-1.181,-.398,.368,1.755,1.234];
  const zList=stations.map(row=>row[0]);
  for(const axle of axles)zList.push(axle-arch-.006,axle+arch+.006,...range(hd?19:8,-pi/2,pi/2).map(a=>axle+arch*sin(a)));
  zList.sort((a,b)=>a-b);
  const ts=hd?[0,.096,.24,.339,.4,.443,.479,.531,.573,.64,.69,.75,.809,.846,.88,.91,.936,.956,.976,.991,1]:
      [0,.26,.431,.561,.816,.927,.984,1];
  const vs=hd?[0,.078,.14,.21,.295,.41,.49,.64,.74,.87,.94,1]:[0,.19,.5,.78,1];
  const detail=range(hd?9:4),wide=range(hd?24:12,-1,1);
  for(const s of sides) {
    cabinDeck({model,s,paint,hard,color,cuts:ts,rings:zList,deck,start:a,finish:d,waist:.92});
    paint.grid(color,vs,zList,(u,z)=>flank(s,z,mix(deck(1,z)[1],bottom(z),u)));
    hard.grid(jet,[0,-.272],zList,(v,z)=>flank(s,z,bottom(z),v));
    for(const dir of sides) {
      const z=dir===1?end:nose;
      paint.grid(color,ts,vs,(t,u)=>endFace(dir,t*s,mix(lo,deck(t,z)[1],u)));
    }
    for(const axle of axles){
      const angles=range(hd?19:8,-pi/2,pi/2);
      const rim=(a,r,l)=>flank(s,axle+r*sin(a),radius+r*cos(a),l);
      hard.grid(jet,angles,[.611,.721],(a,x)=>[s*x,radius+cos(a)*arch,axle+sin(a)*arch]);
      hard.grid(rubber,angles,[arch-.005,arch+.006],(a,r)=>rim(a,r,.003));
      if(hd){
        paint.grid(color,angles,[arch+.006,arch+.018,arch+.039],(a,r)=>rim(a,r,r===arch+.018?.007:.002));
        for(const d of sides)hard.grid(jet,[.474,.748],[lo,radius],(x,y)=>[s*x,y,axle+d*arch]);
      }
    }
    const zSill=range(hd?15:6,frontZ+arch+.02,rearZ-arch-.02);
    const sill=(z,y,k)=>flank(s,z,y,k+.034+.014*cos((z+.73)*3));
    hard.grid(carbon,zSill,[lo-.038,lo+.022],(z,y)=>sill(z,y,0));
    paint.grid(color,zSill,[-.042,0],(z,h)=>sill(z,lo+.026+h*.47,h));
    hard.grid(recess,zSill,[-.184,0],(z,h)=>sill(z,lo-.038,h));
    for(const t of sides)hard.grid(carbon,[-.17,0],[lo-.038,lo+.021],(h,y)=>sill(zSill[t>0?zSill.length-1:0],y,h));
    if(hd) {
      const seam=ford?.844:supra?.718:.737;
      for(const side of sides)hard.grid(rubber,[0,.006],range(12,lo+.078,seam),(u,y)=>{
        const z=side>0?(vette?.336:supra?.563:.665)+.104*smooth(.22,.73,y):(vette?-.84:supra?-.675:-.894)-.051*y;
        return flank(s,z+u,y,.0045);
      });
      hard.grid(trim,[lo+.07,lo+.076],range(12,vette?-.85:supra?-.68:-.9,vette?.339:supra?.566:.67),(y,z)=>flank(s,z,y,.0045));
      if(!vette){
        const zh=ford?.51:.424,yh=ford?.789:.671;
        hard.grid(jet,detail,full,(u,v)=>flank(s,zh+.165*u,yh+(.045*v-.021)*(.48+.52*sin(u*pi)),.009));
        paint.grid(color,detail,full,(u,v)=>flank(s,zh+.005+.15*u,yh+.005+(.029*v-.014)*(.47+.53*sin(u*pi)),.015));
      }
      const crease=range(21,nose+.086,vette?-1.21:ford?-.804:-.713);
      hard.grid(trim,[0,.006],crease,(u,z)=>deck(s*((vette?.46:ford?.53:.542)+u+.126*smooth(nose,-.7,z)),z,.0039));
    }
  }
  hard.box(recess,0,lo+.057,0,1.276,.116,length-.72);
  // The glazing and the side sail panels share the roof edge. The C8 cabin
  // extends ahead of the front wheel centres, the A90's sits much farther aft.

  const crown=loft([
    [a,deck(0,a)[1]+.015, .733],
    [a+.192,mix(deck(0,a)[1],h,.23),.702],
    [b-.15,h-.087,.634],[b,h-.036,ford?.624:.601],
    [(b+c)/2,h,ford?.636:.61],[c,h-.037,ford?.625:.601],
    [c+.168,h-.088,ford?.624:.591],
    [d-.187,deck(0,d)[1]+.062,ford?.635:vette?.511:.646],
    [d,deck(0,d)[1]+.015,ford?.668:vette?.459:.66]
  ]);
  const shell=(t,z,l=0)=>{
    const [,y,w]=crown(z);
    const roof=smooth(a,b,z)*(1-smooth(c,d,z));
    const lobes=supra?.036*(1-smooth(0,.44,abs(t)))*roof:0;
    return [w*t,y-(ford?.055:.048)*t*t*roof+.018*t*t*(1-roof)-lobes+l,z];
  };
  const frontGlass=range(hd?13:6,a,b), roof=range(hd?9:4,b,c),rearGlass=range(hd?16:7,c,d);
  const across=range(hd?18:8,-1,1);
  glass.grid(glassTint,across,frontGlass,shell);
  paint.grid(color,across,roof,shell);
  glass.grid(glassTint,across,rearGlass,shell);
  // Close the steps between compound-curved glass and the cowl underneath.
  for(const z of [a,d]) {
    hard.grid(jet,across,full,(t,v)=>{
      const p=shell(t,z),q=deck(p[0]/station(z)[1],z);
      return v?[p[0],p[1]+.003,p[2]]:[p[0],q[1]-.013,p[2]];
    });
  }
  const cabinZ=[...frontGlass,...roof.slice(1),...rearGlass.slice(1)];
  const windowAt=(s,z,u,l=0)=>{
    const bottom=deck(.92,z),top=shell(1,z);
    return [s*(mix(bottom[0],top[0],u)+.026*sin(pi*u)+l),mix(bottom[1]-.019,top[1],u),z];
  };
  for(const s of sides){
    const winEnd=ford?1.199:supra?1.021:.57;
    const winStart=a+.119;
    const sideWindow=(u,z,l=0)=>{
      const rear=smooth(c-.061,winEnd,z);
      const front=1-smooth(winStart,b,z);
      const low=.073+(vette?.65:.54)*rear+.019*front;
      const high=.93-.185*rear-.075*front;
      return windowAt(s,z,mix(low,high,u),l);
    };
    const cuts=hd?[0,.08,.38,.72,.92,1]:[0,.49,1];
    // Trim follows the curved edges of a real opening, with no panel behind it.
    const sideZ=range(hd?25:10,winStart,winEnd);
    for(const [lo,hi] of [[a,winStart],[winEnd,d]])
      paint.grid(color,cuts,[lo,...cabinZ.filter(z=>z>lo&&z<hi),hi],(u,z)=>windowAt(s,z,u));
    for(const v of [0,1]){
      paint.grid(color,[0,1],sideZ,(u,z)=>u?windowAt(s,z,v):sideWindow(v,z));
      hard.grid(jet,v?[.923,1]:[0,.068],sideZ,(u,z)=>sideWindow(u,z,.007));
      hard.grid(jet,cuts,v?[winEnd-.04,winEnd]:[winStart,winStart+.038],(u,z)=>sideWindow(u,z,.007));
    }
    glass.grid(glassTint,[.065,.33,.71,.927],sideZ.map(v=>mix(winStart+.035,winEnd-.037,(v-winStart)/(winEnd-winStart))),(u,z)=>sideWindow(u,z,.013));
    paint.grid(color,[.914,.961,1],cabinZ,(t,z)=>shell(s*t,z,.0035));
    hard.grid(jet,[.886,.914],frontGlass,(t,z)=>shell(s*t,z,.0045));
    hard.grid(jet,[vette?.813:.886,.916],rearGlass,(t,z)=>shell(s*t,z,.0045));
    if(supra||vette) {
      hard.grid(jet,[.843,1],roof,(t,z)=>shell(s*t,z,.005));
      hard.grid(jet,[.89,1],sideZ,(v,z)=>windowAt(s,z,v,.009));
    }
    if(hd){
      const post=ford?.631:supra?.727:.423;
      hard.grid(jet,cuts,[post-.038,post+.011],(u,z)=>sideWindow(u,z-u*.064,.022));
      hard.grid(steel,[.083,.096],sideZ,(u,z)=>sideWindow(u,z,.019));
      hard.grid(carbon,[.814,.823],rearGlass,(t,z)=>shell(s*t,z,.004));
    }
    // Thin swan-neck mounts lead to three-dimensional mirror caps.
    const z=vette?-.774:ford?-.485:-.405;
    const y=vette?.889:ford?1.036:.949;
    const stalk=(u,v)=>[s*(.773+.194*u),y-.125+.116*u+.024*v,z+.036*(1-u)];
    hard.quad(jet,stalk);
    hard.quad(carbon,(u,v)=>{const p=stalk(u,0);p[2]+=.045*v;return p});
    const pod=(t,v)=>[s*((ford? .949:.963)+.109*cos(t)*v),y+.055*sin(t)*v,z-.083+.116*v*v];
    const angles=range(hd?17:9,0,tau);
    paint.grid(supra?jet:color,angles,[0,.44,.81,1],pod);
    hard.grid(jet,angles,[.79,1],(t,r)=>{const p=pod(t,r);p[2]=z+.035;return p});
    glass.grid(white,angles,[0,.79],(t,r)=>{const p=pod(t,r);p[2]=z+.035;return p});
  }
  if(hd) {
    for(const z of [a,b-.029,c,d-.041])hard.grid(jet,across,[z,z+.032],(t,v)=>shell(t,v,.006));
    hard.grid(trim,range(10,-.776,.226),[a+.067,a+.078],(t,z)=>shell(t,z+.043*t,.015));
    hard.grid(carbon,range(10,-.18,.84),[a+.099,a+.108],(t,z)=>shell(t,z+.033*t,.015));
    if(!vette){
      const z=c-.151;
      paint.grid(color,[-.026,0,.026],[0,.45,1],(t,v)=>shell(t,z+.15*v,.004+.058*(1-v)*(1-abs(t)/.026)));
    }
  }
  if(vette)engineBay(hard,true,hd,deck,shell,spec)
  if(vette)for(const s of sides) {
    hard.grid(jet,[.569,.741,.904],rearGlass,(u,z)=>shell(s*u,z,.008));
    for(let i=0;i<(hd?8:5);i++){
      const z=c+.164+i*(hd?.129:.194);
      hard.grid(trim,[.595,.761,.882],[z,z+.047],(u,v)=>shell(s*u,v,.022));
    }
    paint.grid(color,[.89,.953,1],rearGlass,(t,z)=>shell(s*t,z,.013));
  }
  // Vinyl is sampled from the shell in physical widths. Door numbers stay
  // upright on both flanks and clear the engine intakes.
  for(const [x1,x2] of custom) {
    const span=range(hd?6:3,x1,x2);
    for(const zs of [zList.filter(z=>z<a).concat(a),[d,...zList.filter(z=>z>d)]])
      paint.grid(accent,span,zs,(x,z)=>deck(x/station(z)[1],z,.006));
    paint.grid(accent,span,roof,(x,z)=>shell(x/crown(z)[2],z,.007));
    for(const side of sides) {
      const z=side>0?end:nose;
      paint.grid(accent,span,vs,(x,v)=>{
        const u=x/station(z)[1];
        const base=side>0?(ford?.658:.614):(ford?.732:supra?.473:.365);
        return endFace(side,u,mix(base,deck(u,z)[1],v),.007);
      });
    }
  }
  for(const s of sides) {
    if(livery==='sides') {
      const slash=(u,v)=>flank(s,mix(frontZ+arch+.047,(vette?.176:supra?.337:.683),u),.193+u*u*.074+v*.107,hd?.014:.027);
      paint.grid(accent,detail,[0,1],slash);
      paint.grid(accent,detail,[1.15,1.31],slash);
    }
    if(livery!=='plain'){
      const plate=(u,v,l=.012)=>flank(s,(vette?-.246:-.034)-s*(u-.5)*.439,.706-v*.346,l);
      hard.grid(jet,range(6),vs,plate);
      hard.grid(white,range(6,.035,.965),[.044,.061],(u,v)=>plate(u,v,.015));
      raceNumber(hard,number,(u,v)=>plate(.094+.809*u,.131+.754*v,.028),white);
    }
    if(vette){
      // Broad, angular side blade and deep shadowed radiator pocket.
      const mouth=(u,v,l=0)=>{
        const z=mix(.33+.392*v,.913+.058*v,u);
        return flank(s,z,mix(.242+.068*u,.817+.026*u,v), (hd?.013:.034)+l+.033*(1-u)*v);
      };
      hard.grid(recess,detail,detail,mouth);
      hard.grid(carbon,[.12,.67,.97],[.05,.11],(u,v)=>mouth(u,v,.008));
      if(hd)for(let i=0;i<5;i++) hard.grid(rubber,[.24,.91],[.22+i*.121,.236+i*.121],(u,v)=>mouth(u,v,.009));
      const edge=(u,v)=>flank(s,.196+u*.526+.091*v,.219+.607*u+.023*v,(hd?.008:.032)+.051*u*v);
      hard.grid(jet,detail,[0,.61,1],edge);
      hard.grid(trim,detail,[.07,.149],(u,v)=>{const p=edge(u,v);p[0]+=s*.005;return p});
      paint.grid(color,[.89,.933,.958,.979],detail,(x,v)=>flank(s,x+.012*v,.305+.534*v,.024*(1-v)));
    }else if(supra){
      const blade=(u,v,l=0)=>flank(s,.39+.354*v+.139*u*(1-.59*v),.223+v*.555+.022*u,(hd?.012:.028)+l);
      hard.grid(jet,full,detail,blade);
      hard.grid(trim,[0,.139],detail,(u,v)=>blade(u,v,.004));
      hard.grid(carbon,[.82,.949],[.38,.94],(u,v)=>blade(u,v,.004));
      if(hd)hard.grid(jet,[.717,.762],range(5,-1.207,-.962),(t,z)=>deck(s*t,z,.009));
    }else if(hd) {
      hard.grid(steel,detail,[.68,.718],(u,y)=>flank(s,-.986+.096*u,y,.011));
      hard.grid(recess,detail,[.687,.71],(u,y)=>flank(s,-.981+.083*u,y,.014));
    }
  }
  if(hd){
    // Gasket around the rear hatch and its heated grid. The mid-engine
    // coupe gets a structural spine and two rows of fasteners instead.
    if(vette){
      for(const s of sides){
        hard.grid(rubber,[.542,.574],rearGlass,(x,z)=>shell(s*x,z,.009))
        for(let i=1;i<=8;i++){
          const z=c+.095+.145*i
          hard.grid(steel,[.616,.628],[z,z+.009],(x,k)=>shell(s*x,k,.029))
        }
      }
    }else for(let i=1;i<10;i++){
      const z=mix(c,d,i*.094)
      hard.grid(0x3a312a,range(12,-.788,.788),[z,z+.002],(t,u)=>shell(t,u,-.002))
    }
    // The hood latch panel and gaps catch a narrow highlight on the nose.
    for(const s of sides){
      hard.grid(jet,range(10,0,1),[.001,.006],(u,h)=>deck(s*u*(vette?.476:ford?.53:.555),nose+(vette?.158:ford?.09:.132)+h-.048*u,.005))
    }
  }
  // Front fascia. Each model has a different lighting signature and inlet pattern.
  const trimGrid=range(hd?22:10,-1,1);
  const splitter=(u,v,k=0)=>fore(u*(1.014+.024*v),lo-.039+.054*v,.026+k);
  hard.grid(jet,wide,full,splitter);
  hard.grid(carbon,wide,[0,.33],(u,w)=>splitter(u,1,-w));
  const slats=(profile,n)=>{
    if(!hd)return;
    for(let i=1;i<=n;i++){
      const y=i/(n+1);
      hard.grid(carbon,trimGrid,[y-.019,y+.019],(u,v)=>profile(u,v,.006));
    }
    for(let i=-7;i<=7;i++)
      hard.grid(0x161a1b,[i*.124,i*.124+.011],vs,(u,v)=>profile(u,v,.008));
  };
  if(ford){
    const grille=(u,v,l=0)=>fore(u*(.617+.103*sin(pi*v)-.029*v),.389+.353*v,.016+l);
    hard.grid(recess,trimGrid,vs,grille);slats(grille,7);
    for(const [ya,yb] of [[0,.037],[.957,1]])hard.grid(trim,trimGrid,[ya,yb],(u,v)=>grille(u,v,.015));
    const lower=(u,v,l=0)=>fore(u*(.62-.105*v),.169+.168*v,.013+l);
    hard.grid(jet,trimGrid,vs,lower);slats(lower,3);
    const vent=(u,v,l=0)=>deck(u*(.267+.035*v),-1.786+.302*v,.012+l);
    hard.grid(jet,trimGrid,detail,vent);
    for(let i=0;i<4;i++)hard.grid(trim,trimGrid,[.09+.236*i,.149+.236*i],(u,v)=>vent(u,v,.013));
    hard.grid(carbon,wide,[.924,1],(u,v)=>vent(u,v,.022));
    for(const s of sides){
      const brake=(u,v,l=0)=>fore(s*mix(.699+.051*v,.968-.034*v,u),.187+.318*v+.052*u,.017+l);
      hard.grid(jet,detail,vs,brake);
      hard.grid(trim,[.065,.143],vs,(u,v)=>brake(u,v,.008));
      const projector=(u,v,l=0)=>fore(s*(.65-.054*v+u*(.321+.038*v)),.584+.047*u+.129*v-.046*u*u,.021+l);
      hard.grid(recess,detail,vs,projector);
      if(hd)glass.grid(white,detail,vs,(u,v)=>projector(u,v,.012+.012*sin(pi*u)*sin(pi*v)))
      for(let i=0;i<3;i++) {
        const x=.133+.267*i;
        led.grid(white,range(3,x,x+.216),[.697,.851],(u,v)=>projector(u-.073*v,v,.009));
        led.grid(0xa7c4e7,[x+.023,x+.17],[.2,.541],(u,v)=>projector(u-.073*v,v,.008));
      }
      led.grid(0xff9034,[.927,.962],[.16,.717],(u,v)=>projector(u,v,.006));
    }
  } else {
    const grille=(u,v,l=0)=>fore(u*(supra?.553-.174*v:.656-.248*v),lo+.024+v*(supra?.276:.192),.019+l);
    hard.grid(recess,trimGrid,vs,grille);slats(grille,5);
    for(const s of sides) {
      const brake=(u,v,l=0)=>fore(s*mix(supra?.603-.071*v:.456+.161*v,.948-.015*v,u),
          lo+.036+(supra?.278:.186)*v+(supra?.078*u*v:.058*u*v),.021+l);
      hard.grid(jet,detail,vs,brake);
      if(hd)for(let i=1;i<=4;i++)hard.grid(carbon,detail,[i*.17,i*.17+.033],(u,v)=>brake(u,v,.006));
      if(vette)hard.grid(trim,detail,[.127,.262],(u,v)=>brake(u,v-.071*u,.019));
      if(supra) {
        const inner=(u,v,l=0)=>fore(s*(.391+.104*v+u*.032),.429+.118*v,.006+l);
        hard.grid(rubber,full,detail,inner);
      }
      const lens=(u,v,l=0)=>{
        const x=supra?mix(.369+.101*v,.955-.026*v,u):mix(.531+.193*v,.93+.019*v,u);
        const z=nose+.018+u*(supra?.038:.026)+v*(supra?.119+.156*u:.087+.314*u);
        return deck(s*x,z,.014+l);
      };
      hard.grid(recess,detail,detail,lens)
      if(hd){
        // A polished molding rises around the multi-projector housing.
        hard.grid(steel,detail,[.932,.965],(u,v)=>lens(u,v,.006))
        hard.grid(trim,[.031,.051],detail,(u,v)=>lens(u,v,.006))
        hard.grid(carbon,detail,[.232,.747],(u,v)=>lens(u,v,.004))
        glass.grid(white,detail,detail,(u,v)=>lens(u,v,.021+.012*sin(pi*u)*sin(pi*v)))
        if(!supra){
          for(let i=0;i<3;i++){
            const k=.319+i*.142
            hard.grid(steel,range(14,0,tau),[.712,1],(a,r)=>lens(k+.069*cos(a)*r,.496+.162*sin(a)*r,.013))
            led.grid(0xadc3e3,range(14,0,tau),[0,.65],(a,r)=>lens(k+.069*cos(a)*r,.496+.162*sin(a)*r,.012))
          }
        }
      }
      if(supra){
        led.grid(white,detail,[.053,.143],(u,v)=>lens(u,v,.008));
        led.grid(white,[.034,.087],detail,(u,v)=>lens(u,v*.68+.06,.008));
        for(let i=0;i<6;i++){
          const x=.165+i*.123;
          led.grid(i<3?0xc9e3ff:0xebf8ff,[x,x+.081],[.36,.603],(u,v)=>lens(u,v,.011));
        }
        hard.grid(steel,detail,[.809,.859],(u,v)=>lens(u,v,.008));
        const cheek=(u,v,l=0)=>fore(s*(.802+.084*u+.062*v),.321+.318*v,.023+l);
        hard.grid(jet,full,vs,cheek);
        hard.grid(steel,[.149,.269],vs,(u,v)=>cheek(u,v,.008));
      }else{
        led.grid(white,detail,[.055,.131],(u,v)=>lens(u,v,.013));
        led.grid(white,[.873,.948],detail,(u,v)=>lens(u,.086+.831*v,.013));
        if(!hd)led.grid(0xd4ecff,[.214,.593],[.316,.492],(u,v)=>lens(u,v,.014));
        led.grid(0xffac32,[.95,.991],[.65,.901],(u,v)=>lens(u,v,.009));
      }
    }
  }
  // Rear lighting. The bars follow the sculpted bumper rather than a
  // shared flat light panel, preserving their perspective in chase view.
  for(const s of sides) {
    if(supra) {
      const socket=(u,v,l=0)=>{
        const low=.677-.076*sin(u*pi)+.019*u;
        const high=.743+.079*sin(u*pi*.842);
        return aft(s*(.287+.687*u-.061*(1-v)*(1-u)),mix(low,high,v),.019+l);
      };
      hard.grid(jet,detail,vs,socket);
      const lens=(u,v,l=0)=>{
        const t=.426+.196*u+.073*u*u;
        const y=.714+.064*v;
        return aft(s*t,y,.031+l);
      };
      // A bent, continuous luminous outline curves back into the side marker.
      const arc=range(hd?28:14,0,tau);
      const eye=(a,r,l=0)=>{
        const t=.677+.229*r*cos(a);
        const y=.708+sin(a)*r*.074+.041*(t-.67);
        return aft(s*t,y,.033+l);
      };
      hard.grid(ruby,arc,[0,.5,1.14],eye);
      red.grid(signal,arc,[.654,1],(a,r)=>eye(a,r,.007));
      hard.grid(recess,arc,[0,.613],(a,r)=>eye(a,r,.004));
      hard.grid(steel,detail,[.141,.392],(u,v)=>lens(u+.049,v-.42,.015));
      red.grid(0xff2518,detail,[.659,.803],(u,v)=>socket(.049+.503*u,v+.129*u,.026));
      const vent=(u,v,l=0)=>aft(s*(.819+.077*v+.068*u),.465+.233*v,.022+l);
      hard.grid(jet,full,detail,vent);
      hard.grid(trim,[.52,.656],detail,(u,v)=>vent(u,v,.006));
      const returnLight=(u,v)=>flank(s,mix(end-.307,end,u),.753+.049*v-.061*(1-u),.009);
      hard.grid(ruby,detail,full,returnLight);
    }else if(ford){
      const socket=(u,v,l=0)=>aft(s*mix(.363+.006*v,.958-.052*(1-v),u),.673+.259*v+.012*u,.022+l);
      hard.grid(jet,detail,vs,socket);
      for(let i=0;i<3;i++) {
        const lens=(u,v,l=0)=>{
          const t=.441+i*.17+.105*u-.047*(1-abs(v*2-1))+.027*v;
          return aft(s*t,.691+.213*v+.009*i,.043+l);
        };
        hard.grid(ruby,full,vs,lens);
        red.grid(signal,[.065,.929],vs.map(v=>.051+.897*v),(u,v)=>lens(u,v,.008));
        if(hd){
          red.grid(0xff7057,[.181,.33],vs.map(v=>.112+.773*v),(u,v)=>lens(u,v,.012));
          hard.grid(0x74100b,[.735,.843],vs.map(v=>.181+.68*v),(u,v)=>lens(u,v,.013));
        }
      }
      hard.grid(carbon,[.963,.975],vs,(u,v)=>socket(u,v,.01));
      hard.grid(ruby,detail,full,(u,v)=>flank(s,mix(end-.124,end,u),.726+.141*v+.031*u,.006));
      if(hd)hard.grid(trim,detail,[.629,.636],(u,y)=>aft(s*(.235+.513*u),y+.028*u,.012));
    }else{
      const base=(u,v,l=0)=>aft(s*(.306+.65*u+.026*v),.594+.103*u+.117*v-.044*u*v,.021+l);
      hard.grid(jet,detail,vs,base);
      for(let i=0;i<2;i++) {
        const boomerang=(u,v,l=0)=>{
          const t=.349+i*.291+(.231+i*.031)*u+.058*v;
          return aft(s*t,.614+.067*i+.056*u+(.107-.011*i)*v+.007*(.5-u),.035+l);
        };
        hard.grid(ruby,detail,vs,boomerang)
        if(hd){
          hard.grid(trim,detail,[-.068,-.014],(u,v)=>boomerang(u,v,.004))
          for(let j=1;j<=5;j++){
            const x=.181+.111*j
            hard.grid(steel,[x,x+.01],[.352,.67],(u,v)=>boomerang(u,v,.011))
          }
        }
        const lit=(u,v)=>boomerang(u,v,.006);
        red.grid(signal,detail,[.072,.297],lit);
        red.grid(0xff4d37,detail,[.782,.993],lit);
        red.grid(signal,[.001,.083],vs,lit);
        red.grid(signal,[.906,.999],vs,lit);
        hard.grid(carbon,[.143,.861],[.348,.671],(u,v)=>boomerang(u,v,.007));
        if(hd)led.grid(0xcfd7e3,[.21,.787],[.429,.533],(u,v)=>boomerang(u,v,.013));
      }
      const exit=(u,v,l=0)=>aft(s*mix(.671+.149*v,.963-.013*v,u),.398+.075*u+.144*v+.053*u*v,.022+l);
      hard.grid(recess,detail,vs,exit);
      if(hd)for(let i=0;i<4;i++)hard.grid(trim,detail,[.179+i*.2,.207+i*.2],(u,v)=>exit(u,v,.006));
      hard.grid(jet,detail,vs,(u,v)=>flank(s,mix(1.893,end,u),.299+.135*u+.163*v+.027*u*v,.011));
      hard.grid(ruby,detail,full,(u,v)=>flank(s,mix(end-.229,end,u),.741+.049*v-.067*(1-u),.012));
    }
    const pipes=supra?1:2,r=supra?.087:.061;
    for(let i=0;i<pipes;i++) {
      const x=s*(supra?.535:ford?.558+.136*i:.576+.133*i);
      const y=ford?.265:supra?.278:.24;
      const z=aft(x/station(end)[1],y,.076)[2];
      const profile=(k1,k2,z1,z2,col)=>hard.grid(col,range(hd?24:11,0,tau),full,(t,u)=>{
        const p=cos(t),q=sin(t);
        const rounded=v=>vette?Math.sign(v)*Math.pow(abs(v),.63):v;
        const radius=r*mix(k1,k2,u);
        return [x+radius*rounded(p),y+radius*rounded(q),z+mix(z1,z2,u)-p*s*.01];
      });
      profile(1,1,-.139,-.006,steel);
      profile(1,.813,-.006,0,alloy);
      profile(.813,.74,0,-.009,trim);
      profile(.74,0,-.009,-.023,recess);
    }
  }
  const diffuser=(u,v,l=0)=>aft(u*(.981-.054*v),lo+(ford?.212:supra?.283:.247)*v+
    (supra?.104:ford?.04:.062)*(1-smooth(.24,.709,abs(u)))*v,.021+l);
  hard.grid(jet,wide,vs,diffuser);
  hard.grid(carbon,wide,[.023,.139],(t,v)=>diffuser(t,v,.012));
  hard.grid(trim,wide,[.937,.991],(t,v)=>diffuser(t,v,.009));
  const diffuserFins=ford?2:3;
  for(const s of sides){
    for(let i=0;i<diffuserFins;i++){
      const x=s*(.126+i*.127);
      hard.face(carbon,[[x,.105,end-.14],[x,.114,end+.061],[x,.226,end+.065],[x,.31,end-.056]]);
      hard.quad(trim,(u,v)=>[x+.012*(u-.5),.114+.116*v,end+.062]);
    }
    hard.grid(ruby,[.56,.793],[.449,.481],(x,y)=>aft(s*x,y,.015));
    red.grid(0xc8221e,[.576,.784],[.458,.474],(x,y)=>aft(s*x,y,.021));
  }
  const plateY=ford?.519:supra?.558:.526;
  const plateZ=aft(0,plateY,.009)[2];
  hard.box(jet,0,plateY,plateZ-.041,.422,.166,.093);
  hard.box(trim,0,plateY,plateZ+.008,.396,.141,.009);
  hard.box(0x0c1017,0,plateY,plateZ+.014,.384,.129,.005);
  wordmark(hard,(u,v)=>[(u-.5)*.313,plateY+.042-v*.084,plateZ+.018],0xe6eaef);
  if(hd) {
    for(const s of sides)hard.box(alloy,s*.176,plateY,plateZ+.021,.01,.01,.004);
    const highStop=(t,v)=>shell(t,c+.055+.045*v,.014);
    red.grid(0xe5251d,range(6,-.257,.257),full,highStop);
  }
  if(supra){
    hard.box(trim,0,.298,end+.013,.142,.132,.035);
    hard.box(recess,0,.298,end+.033,.124,.116,.009);
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++)
      red.quad(0xf82517,(u,v)=>[i*.036+(u-.5)*.029,.298+.033*j+(v-.5)*.026,end+.04]);
  }else if(ford) {
    led.grid(0xe1e3e0,range(4,-.074,.074),[.261,.296],(u,v)=>aft(u,v,.056));
  }else{
    red.grid(0xc22615,range(9,-.19,.19),[.854,.875],(x,y)=>aft(x,y,.018));
  }
  // Stock integrated duckbill on the A90, a small strip on the fastback,
  // and a suspended black blade on the C8. The race option is a full foil.
  if(wing==='race'||(wing==='stock'&&vette)) {
    const race=wing==='race',y=race?h-.057:1.001;
    const width=race?dims.width*.519:.839;
    const center=end-(race?.159:.173),chord=race?.302:.147;
    const airfoil=(t,u,l=0)=>[width*t,y+(.059*u-.019*sin(u*pi)+.017*t*t)*(race?1:.624)+l,center+chord*(u-.5)-.071*t*t];
    const chordCuts=[0,.18,.56,.905,1];
    hard.grid(carbon,wide,chordCuts,airfoil);
    hard.grid(jet,wide,chordCuts,(t,u)=>airfoil(t,u,-.028));
    for(const u of full)hard.grid(trim,wide,[-.028,0],(t,v)=>airfoil(t,u,v));
    paint.grid(race?accent:color,wide,[.862,.998],(t,v)=>airfoil(t,v,.002));
    for(const s of sides) {
      const mount=race?.416:.661;
      const foot=deck(s*mount,center)[1]-.019;
      const x=station(center)[1]*mount*s;
      hard.box(carbon,x,mix(foot,y,.5),center-.029,.046,y-foot,.112);
      hard.box(jet,x,foot+.018,center-.029,.094,.043,.179);
      if(race){
        const tip=(u,v,k=0)=>[s*(width+k),y-.077+.166*v+.036*u,center-.235+.344*u-.03*v];
        hard.quad(carbon,tip);
        paint.grid(accent,full,[.754,.937],(u,v)=>tip(u,v,.003));
        if(hd)motif(hard,(u,v)=>tip(.465-s*(u-.5)*.644,.617-.243*v,.004));
      }
    }
  }else if(wing==='lip'||(wing==='stock'&&ford)){
    const height=wing==='lip'?.078:.043;
    const lip=(t,v,l=0)=>deck(t*.928,end-.137+v*.137,.005+height*v+l);
    hard.grid(carbon,wide,full,lip);
    hard.grid(jet,wide,[-height,0],(t,v)=>lip(t,1,v));
    paint.grid(wing==='lip'?accent:color,wide,[.57,1],(t,v)=>lip(t,v,.003));
  }
  return dims;
}
