import {cabinDeck} from './cockpit.js'
// Classic production cars. Each set of stations specifies the longitudinal
// position, half-width, centreline height and shoulder height (metres).
import {loft,range,mix,clamp,smooth,sides,pi,tau,raceNumber,motif,wordmark,rubber,jet,recess,carbon,trim,steel,alloy,white,ruby,signal} from './modelKit.js';

const cars={
  miata:{
    length:3.98,width:1.675,radius:.294,frontZ:-1.196,rearZ:1.069,frontX:.704,rearX:.707,hoodY:1.048,hoodZ:-.571,
    skin:[[-1.99,.706,.50,.511],[-1.927,.768,.551,.604],[-1.784,.804,.59,.666],
      [-1.48,.832,.643,.717],[-1.196,.8375,.667,.74],[-.866,.818,.69,.736],
      [-.545,.798,.71,.743],[0,.788,.714,.751],[.56,.806,.742,.772],[.79,.829,.762,.797],
      [1.069,.8375,.773,.814],[1.475,.824,.776,.805],[1.847,.783,.774,.778],[1.99,.693,.731,.73]],
    cabin:[[-.545,.717,.652],[-.441,.823,.637],[-.227,1.043,.592],[-.071,1.173,.562],[.012,1.212,.546]]
  },
  e30:{
    length:4.35,width:1.68,radius:.301,frontZ:-1.347,rearZ:1.215,frontX:.704,rearX:.706,hoodY:1.121,hoodZ:-.695,
    skin:[[-2.175,.774,.716,.72],[-2.116,.805,.748,.749],[-1.911,.808,.766,.768],
      [-1.347,.816,.801,.799],[-.871,.799,.83,.826],[-.652,.796,.841,.846],
      [.18,.8,.865,.871],[.673,.804,.89,.894],[1.215,.816,.93,.925],[1.607,.812,.941,.947],
      [2.065,.796,.949,.94],[2.175,.752,.938,.921]],
    cabin:[[-.652,.85,.72],[-.521,.986,.692],[-.201,1.248,.639],[-.065,1.316,.621],
      [.164,1.346,.612],[.691,1.345,.601],[.944,1.301,.608],[1.154,1.176,.646],[1.497,.943,.703]]
  },
  sti:{
    length:4.42,width:1.74,radius:.318,frontZ:-1.26,rearZ:1.265,frontX:.733,rearX:.736,hoodY:1.201,hoodZ:-.863,
    skin:[[-2.21,.74,.709,.712],[-2.125,.802,.743,.769],[-1.99,.837,.766,.793],
      [-1.64,.854,.809,.84],[-1.26,.856,.84,.863],[-.962,.842,.86,.862],
      [-.782,.831,.879,.866],[-.258,.829,.889,.887],[.645,.835,.92,.93],
      [1.265,.861,.961,.978],[1.681,.856,.987,1.001],[2.02,.834,.99,1.003],[2.21,.755,.971,.953]],
    cabin:[[-.824,.882,.713],[-.699,.993,.686],[-.234,1.331,.626],[-.093,1.389,.611],
      [.212,1.429,.616],[.602,1.421,.614],[.854,1.367,.622],[1.115,1.207,.673],[1.498,.993,.734]]
  }
};
const amber=0xff8914,silver=0xd6dce0, light=0xfff5d7, lens=0xf12217,black=0x08090b;
const pairs=[0,1];

export function classics({spec,hd,paint,glass,hard,led,red}){
  const {model,color='#e82113',accent='#f7f7f7',livery='plain',wing='stock'}=spec;
  const na=model==='miata',e=model==='e30',sti=model==='sti';
  const {skin,cabin,...size}=cars[model];
  const {frontZ:F,rearZ:R,radius:r,length}=size;
  const body=loft(skin),top=loft(cabin),nose=-length/2,tail=length/2;
  const cowl=cabin[0][0], bow=na?.012:e?-.065:-.093, crown=e?.944:.854;
  const rearGlass=cabin[cabin.length-1][0],well=r+.038;
  const arc=range(hd?28:12,0,tau),fine=range(hd?12:5),cross=range(hd?24:12,-1,1);
  const axles=[F,R],sill=na?.155:e?.148:.144;
  const bands=livery==='twin'?[[-.224,-.036],[.036,.224]]:livery==='offset'?[[.241,.39],[.418,.455]]:livery==='center'?[[-.165,.165]]:[];
  const stations=[...skin.map(p=>p[0]),cowl,na?.79:rearGlass];
  for(const z of axles){
    stations.push(z-well-.006,z+well+.006,...range(hd?22:10,-pi/2,pi/2).map(a=>z+well*Math.sin(a)));
    for(const s of sides)stations.push(z+s*(well+.08),z+s*(well+.141));
  }
  const zs=Array.from(new Set(stations)).sort((a,b)=>a-b);
  const depth=(t,z)=>{
    const u=Math.abs(t),k=e?.076:na?.137:.176;
    return z-Math.sign(z)*k*(u*u*.41+.59*u**(e?12:6))*smooth(tail-.537,tail,Math.abs(z));
  };
  function deck(t,z,l=0){
    const [,w,h,h1]=body(z),u=Math.abs(t);
    const y=mix(h,h1,smooth(.39,.872,u))-.013*t*t-(e?.024:na?.067:.051)*smooth(e?.941:.825,1,u);
    return [t*w,y+l,depth(t,z)];
  }
  const gap=z=>Math.min(Math.abs(z-F),Math.abs(z-R));
  const base=z=>gap(z)<=well+.00001?r+Math.sqrt(Math.max(0,well*well-gap(z)**2)):sill;
  const endTaper=(y)=>.025*smooth(.54,.136,y);
  function side(s,z,y,l=0){
    const [,w]=body(z),hi=deck(1,z)[1],d=gap(z);
    const wide=(1-smooth(well+.078,well+.15,d))*smooth(.021,e?.076:.105,hi-y);
    const curvature=(e?.008:.021)*Math.sin(pi*clamp((hi-y)/(hi-sill)))-endTaper(y);
    const flare=(e?.026:sti?.019:0)*wide;
    return [s*(w+curvature+flare+l),y,depth(1,z)];
  }
  const face=(s,t,y,l=0)=>{
    const z=s*tail;
    return [t*(body(z)[1]-endTaper(y)),y,depth(t,z)+s*l];
  };
  const front=(t,y,l=0)=>face(-1,t,y,l),rear=(t,y,l=0)=>face(1,t,y,l);
  const skinT=hd?[0,.21,.38,.51,.64,.743,.817,.89,.939,.968,.99,1]:[0,.34,.61,.817,.939,1];
  const levels=hd?[0,.06,.133,.31,.58,.74,.888,1]:[0,.18,.55,.83,1];
  for(const s of sides){
    const upper=(t,z)=>deck(s*t,z);
    if(na){
      for(const zz of [zs.filter(z=>z<=cowl),zs.filter(z=>z>=.79)])paint.grid(color,skinT,zz,upper);
      const waist=zs.filter(z=>z>=cowl&&z<=.79);
      paint.grid(color,skinT.filter(t=>t>=.817),waist,upper);
      hard.grid(carbon,[.793,.817],waist,(t,z)=>deck(s*t,z,.004));
      hard.grid(jet,[.245,.534,.691,.741],waist,(y,z)=>[s*.793*body(z)[1],Math.min(y,deck(.817,z)[1]),z]);
    }else cabinDeck({model,s,paint,hard,color,cuts:skinT,rings:zs,deck,start:cowl,finish:rearGlass,waist:.924});
    const sideLine=z=>Math.max(base(z)+.01,deck(1,z)[1]-(e?.093:.117));
    paint.grid(color,hd?[0,.194,.47,.81,1]:[0,.56,1],zs,(v,z)=>side(s,z,mix(deck(1,z)[1],sideLine(z),v)));
    paint.grid(color,hd?[0,.266,.517,.722,.885,1]:[0,.54,1],zs,(v,z)=>side(s,z,mix(sideLine(z),base(z),v)));
    hard.grid(jet,[0,1],zs,(u,z)=>side(s,z,base(z),-.247*u));
    for(const axle of axles){
      const semicircle=range(hd?18:9,-pi/2,pi/2);
      hard.grid(jet,[.24,.569],semicircle,(x,a)=>[s*x,r+.995*well*Math.cos(a),axle+well*Math.sin(a)]);
      if(hd){
        const rim=(d,a)=>side(s,axle+d*Math.sin(a),r+d*Math.cos(a),.008);
        hard.grid(rubber,[well-.002,well+.009],semicircle,rim);
        if(!na)paint.grid(color,[well+.009,well+.033],semicircle,rim);
      }
    }
    // Nose and tail planes meet the side panels on the bumper corners.
    for(const dir of sides){
      const z=s*tail;
      paint.grid(color,skinT,levels,(t,u)=>face(s,dir*t,mix(sill,deck(t,z)[1],u)));
      paint.grid(color,levels,pairs,(u,q)=>{
        const y=mix(sill,deck(1,z)[1],u);
        return q?side(dir,z,y):face(s,dir,y);
      });
    }
    hard.grid(jet,cross,pairs,(t,u)=>face(s,t,sill-.018*u,.011));
    hard.grid(carbon,cross,pairs,(t,u)=>face(s,t,sill-.019,.011-.223*u));
    if(e||sti){
      const y=sti?(s>0?.421:.416):s>0?.465:.391;
      const endcap=(t,v)=>face(s,t,y+.05*v,.002+.025*v);
      paint.grid(color,cross,pairs,endcap);
    }

    const longSide=range(hd?16:7,F+well+.03,R-well-.03);
    const sillSide=(y,z)=>side(s,z,y,.025);
    (na?hard:paint).grid(na?carbon:color,[sill-.016,sill+.073],longSide,sillSide);
    hard.grid(jet,[sill-.013,sill+.011],longSide,(y,z)=>side(s,z,y,.028));
    if(e){
      for(const zz of [longSide,[nose,-2.11,-1.934,F-well-.01],[R+well+.01,1.898,2.085,tail]]){
        const strip=Array.from(new Set([...zz,...zs.filter(z=>z>zz[0]&&z<zz.at(-1))])).sort((a,b)=>a-b);
        hard.grid(rubber,[.445,.499],strip,(y,z)=>side(s,z,y+.022*smooth(R+well,tail,z)-.037*smooth(F-well,nose,z),.009));
        if(hd)hard.grid(trim,[.476,.485],strip,(y,z)=>side(s,z,y+.022*smooth(R+well,tail,z)-.037*smooth(F-well,nose,z),.011));
      }
    }
    if(hd){
      const lines=sti?[-.797,.318,.854]:e?[-.756,.583]:[-.754,.602];
      for(const k of lines){
        hard.grid(carbon,[0,.007],range(11),(v,u)=>{
          const z=k+v+(k<0?-.032:.061)*u;
          return side(s,z,mix(.226,deck(1,z)[1]-.003,u),.007);
        });
      }
      for(const k of sti?[.163,.721]:e?[.433]:[.456]){
        const h=deck(1,k)[1]-.098;
        const handle=(u,v,l)=>side(s,k+.088*u,h+.024*v,.012+l);
        hard.grid(jet,[-1,1],[-1,1],(u,v)=>handle(u,v,0));
        (sti?paint:hard).grid(sti?color:na?alloy:trim,[-.883,.867],[-.3,.642],(u,v)=>handle(u,v,.005));
      }
      const seam=(t,z)=>deck(t*s,z,.006);
      hard.grid(carbon,[.692,.7],range(21,nose+.034,cowl),seam);
      hard.grid(carbon,[.691,.699],range(14,na?.804:rearGlass+.013,tail),seam);
      const rep=F+well+.107;
      hard.grid(amber,[.564,.599],[rep,rep+.083],(y,z)=>side(s,z,y,.024));
    }
    if(livery==='sides'){
      const stripe=(y,z)=>side(s,z,y+.026*z,.029);
      paint.grid(accent,[.249,.338],longSide,stripe);
      paint.grid(accent,[.353,.372],longSide,stripe);
    }
    if(livery!=='plain'){
      const n=Number.isFinite(+spec.number)?Math.abs(Math.round(+spec.number))%100:0;
      const label=(u,v,l=0)=>side(s,(sti?-.274:-.088)-s*.431*(u-.5),(na?.643:.715)-.336*v,.043+l);
      hard.grid(white,[0,.5,1],[0,.25,.54,.75,1],label);
      raceNumber(hard,n,(u,v)=>label(.122+.746*u,.132+.739*v,.011),jet);
    }
    const aim=s===1?tail:nose;
    for(const [p,q] of bands){
      const zz=zs.filter(z=>s<0?z<=cowl:z>=(na?.79:rearGlass));
      paint.grid(accent,[p,q],zz,(t,z)=>deck(t,z,.005));
      paint.grid(accent,[p,q],pairs,(t,u)=>face(s,t,deck(t,aim)[1]-.133*u,.006));
    }
  }
  hard.box(recess,0,.231,0,1.216,.132,length-.38);
  hard.box(recess,0,.392,0,.918,.238,length-.704);

  // The roadster uses only the forward section of the cabin.
  const roof=(t,z,l=0)=>{
    const [,y,w]=top(z);
    return [t*w,y-(e?.023:.042)*t*t*(.13+.87*smooth(cowl,bow,z)*(na?1:1-smooth(crown,rearGlass,z)))+l,z];
  };
  const wind=range(hd?11:6,cowl,bow);
  const glassCross=range(hd?14:6,-1,1);
  glass.grid(white,glassCross,wind,roof);
  hard.grid(jet,glassCross,[cowl,cowl+.046],(t,z)=>roof(t,z,.004));
  hard.grid(jet,glassCross,[bow-.06,bow],(t,z)=>roof(t,z,.004));
  if(hd){
    for(const x of [-.584,.228]){
      hard.grid(rubber,range(8),[.061,.074],(t,v)=>roof(x+.665*t,cowl+.045*t+v,.011));
    }
  }
  if(!na){
    const glassZ=range(hd?11:5,crown,rearGlass);
    const roofZ=range(hd?13:6,bow,crown);
    paint.grid(color,glassCross,roofZ,roof);
    glass.grid(white,glassCross,glassZ,roof);
    hard.grid(jet,glassCross,[crown,crown+.028],(t,z)=>roof(t,z,.004));
    hard.grid(jet,glassCross,[rearGlass-.074,rearGlass],(t,z)=>roof(t,z,.005));
    for(const [p,q] of bands)paint.grid(accent,[p*1.32,q*1.32],roofZ,(t,z)=>roof(t,z,.006));
    if(hd){
      for(let j=1;j<8;j++){
        const z=mix(crown,rearGlass,j/9);
        hard.grid(trim,glassCross,[z,z+.003],(x,u)=>roof(.786*x,u,.003));
      }
    }
    red.grid(lens,[-.226,0,.226],[rearGlass-.094,rearGlass-.056],(t,z)=>roof(t,z,.011));
    for(const s of sides){
      const sideWindow=(v,z,l=0)=>{
        const p=deck(.924,z),q=roof(1,z);
        return [s*(mix(p[0],q[0],v)+.007*Math.sin(pi*v)+l),mix(p[1]-.008,q[1],v),z];
      };
      const opening=(y,u,l=0)=>{
        const start=mix(cowl+.123,bow+.026,y),stop=mix(sti?1.156:1.066,crown-.108,y);
        return sideWindow(y,mix(start,stop,u),l);
      };
      const edge=[.002,.18,.54,.846,1];
      // Frame the glass with a narrow rubber seal. Leave the middle open.
      const across=range(hd?16:7);
      for(const [a,b] of [[.002,.04],[.97,1]])
        paint.grid(color,[a,b],across,(v,u)=>opening(v,u));
      for(const [a,b] of [[.003,.045],[.913,.972]])
        hard.grid(jet,[a,b],across,(v,u)=>opening(v,u,.005));
      for(const right of [false,true]){
        const end=right?rearGlass:cowl;
        paint.grid(color,edge,range(hd?12:6),(v,u)=>sideWindow(v,mix(end,opening(v,+right)[2],u)));
        hard.grid(jet,edge,right?[.98,1]:[0,.025],(v,u)=>opening(v,u,.005));
      }
      glass.grid(white,[.042,.246,.62,.852,.916],range(hd?16:7,.023,.982),(v,u)=>opening(v,u,.011));
      const post=sti?.323:.587;
      hard.grid(carbon,edge,[post-.048,post+.028],(u,z)=>sideWindow(.962*u,z-.029*u,.019));
      if(sti)hard.grid(rubber,[.011,.875],[.882,.899],(u,z)=>sideWindow(u,z-.006*u,.018));
      paint.grid(color,[.799,.922,1],glassZ,(t,z)=>roof(s*t,z,.009));
      hard.grid(jet,[.777,.803],glassZ,(t,z)=>roof(s*t,z,.008));
      if(hd)hard.grid(trim,[.964,.994],roofZ,(t,z)=>roof(s*t,z,.003));
    }
  }
  for(const s of sides){
    paint.grid(color,[.919,1.018],wind,(t,z)=>roof(s*t,z,.006));
    if(na){
      paint.grid(color,[.913,1.018],wind,(t,z)=>roof(s*t,z,-.042));
      paint.grid(color,[-.042,.006],wind,(k,z)=>roof(s*1.018,z,k));
      hard.grid(carbon,[-.042,.006],wind,(k,z)=>roof(s*.913,z,k));
    }
    hard.grid(jet,[.879,.919],wind,(t,z)=>roof(s*t,z,.005));
    // Mirrors sit above the door line.
    const y=na?.798:e?.944:.977,z=na?-.338:e?-.417:-.523,x=na?.84:e?.858:.903;
    hard.box(jet,s*(x-.114),y-.048,z,.171,.045,.076);
    const mirror=(t,v)=>[s*(x+.099*Math.sin(1.67*v)*Math.sin(t)),y+.059*Math.sin(1.67*v)*Math.cos(t),z-.069+.115*(1-Math.cos(v*1.57))];
    const cover=e?hard:paint;
    cover.grid(e?rubber:color,range(hd?18:9,0,tau),hd?[0,.421,.701,.91,1]:[0,.62,1],mirror);
    hard.grid(rubber,range(hd?18:9,0,tau),[.821,1],(t,v)=>[...mirror(t,v).slice(0,2),z+.047]);
    glass.grid(silver,range(hd?18:9,0,tau),[0,.827],(t,v)=>[...mirror(t,v).slice(0,2),z+.048]);
  }

  if(na){
    // Separate bucket seats, arm rests, dashboard and the folded soft top.
    paint.grid(color,glassCross,[bow-.031,bow+.022],(t,z)=>roof(t,z,.01));
    hard.grid(jet,glassCross,[bow-.024,bow+.022],(t,z)=>roof(t,z,-.025));
    hard.grid(jet,glassCross,[-.022,.011],(t,l)=>roof(t,bow+.022,l));
    hard.box(rubber,0,1.105,-.041,.196,.058,.037);
    hard.box(jet,0,1.157,-.042,.015,.09,.015);
    hard.box(carbon,0,.64,-.409,1.241,.158,.296);
    if(hd){
      // Instrument binnacle and three recessed dials behind the wheel.
      hard.grid(rubber,range(16,-1.57,1.57),[-.449,-.25],(t,z)=>[-.345+.216*Math.sin(t),.686+.131*Math.cos(t),z]);
      hard.grid(carbon,range(16,-1.57,1.57),pairs,(t,v)=>[-.345+.216*v*Math.sin(t),.686+.131*v*Math.cos(t),-.249]);
      for(let j=-1;j<=1;j++){
        hard.grid(steel,range(14,0,tau),[.042,.048],(t,r)=>[-.345+.112*j+r*Math.sin(t),.73+r*Math.cos(t),-.245]);
        hard.grid(signal,[0,.032],[0,.006],(u,v)=>[-.345+j*.112+.447*u,.73+u+v,-.244]);
      }
    }
    hard.box(jet,0,.47,.041,.231,.146,.799);
    hard.box(trim,0,.541,.301,.198,.087,.25);
    hard.box(steel,0,.596,-.156,.023,.128,.026);
    hard.box(rubber,0,.666,-.156,.053,.052,.053);
    // The steering assembly moves with the driver's hands.
    for(const s of sides){
      const bucket=(t,u)=>[s*(.335+.209*t),.359+.544*u+.025*(1-t*t),.279+.19*u-.118*t*t];
      hard.grid(rubber,range(hd?11:4,-1,1),[0,.5,1],bucket);
      hard.grid(trim,range(hd?8:3,-.693,.693),[.08,.78,.921],(t,u)=>{const p=bucket(t,u);p[2]-=.014;return p});
      hard.box(jet,s*.338,.405,.182,.419,.112,.442);
      hard.box(carbon,s*.338,.751,.432,.364,.307,.08);
      hard.box(trim,s*.613,.528,.047,.081,.061,.414);
      for(const a of sides)hard.box(steel,s*.335+.079*a,.918,.447,.021,.085,.021);
      const oval=range(hd?16:8,0,tau);
      hard.grid(rubber,oval,range(hd?10:6,-pi/2,pi/2),(a,t)=>[s*.335+.145*Math.cos(t)*Math.sin(a),.959+.095*Math.sin(t),.462+.079*Math.cos(t)*Math.cos(a)]);
      if(hd)for(let i=0;i<2;i++)hard.grid(trim,oval,[.63,.724],(a,t)=>[s*.335+.145*t*Math.sin(a),.959+.08*t*Math.cos(a),.403-i*.002]);
    }
    hard.box(jet,0,.696,.643,1.271,.154,.317);
    for(let j=0;j<(hd?5:2);j++)hard.grid(j%2?rubber:carbon,glassCross,range(hd?7:4,0,pi),(u,t)=>[u*.649,.767+.034*Math.sin(t)+.054*u*u,.65+.045*j+.033*Math.cos(t)-.218*u**4]);
  }

  // Lamps and brightwork are separate surfaces, so brake lights can
  // illuminate without brightening the reflectors or the surrounding paint.
  function ellipse(surface,col,at,x,y,w,h,offset,from=0,to=1){
    surface.grid(col,arc,[from,to],(a,k)=>at(x+w*k*Math.sin(a),y+h*k*Math.cos(a),offset));
  }
  const span=range(hd?14:7,-1,1);
  function opening(at,x,y,w,h,depth,slats=0){
    hard.grid(black,span,pairs,(u,v)=>at(x+w*u,y+h*v,depth));
    if(hd&&slats)for(let i=1;i<=slats;i++){
      const yy=y+h*i/(slats+1);
      hard.grid(carbon,span,[0,.009],(u,t)=>at(x+w*u,yy+t,depth+.004));
    }
  }
  const plateY=na?.477:e?.658:.655;
  const plateD=e?.016:.019;
  hard.grid(jet,span,[-1,1],(u,v)=>rear(.255*u,plateY+.102*v,plateD));
  for(const s of sides)hard.grid(rubber,[-1,1],[0,plateD+.001],(u,l)=>rear(.255*s,plateY+.102*u,l));
  hard.grid(carbon,span,[-1,1],(u,v)=>rear(.204*u,plateY+.067*v,plateD+.009));
  wordmark(hard,(u,v)=>rear(.343*(u-.5),plateY+.041-.082*v,plateD+.017),silver);
  if(hd)for(const s of sides)hard.box(alloy,s*.188,plateY+.053,tail+plateD+.017,.012,.01,.009);

  if(na){
    // NA roadster. The headlight buckets are mounted above the bonnet.
    const smile=(t,u,l)=>front(.616*t,.328+u*.096*Math.sqrt(Math.max(0,1-t*t))+.027*t*t,l);
    hard.grid(jet,span,[-1,1],(t,u)=>smile(t,u,.023));
    if(hd){
      hard.grid(steel,span,[-1,-.921],(t,u)=>smile(t,u,.026));
      for(let j=-3;j<=3;j++)hard.grid(carbon,span,[j*.216,j*.216+.041],(t,u)=>smile(t,u,.028));
    }
    const xSec=range(hd?8:4,-1,1);
    for(const s of sides){
      const bucket=(x,t,v)=>{
        const xx=s*(.514+.142*x),z=-1.769+.325*t+.025*x;
        const y=deck(xx/body(z)[1],z)[1]-.014;
        return [xx,mix(y,.872-.178*t-.012*x*x,v),z-.038*v*(1-t)];
      };
      paint.grid(color,xSec,range(hd?7:3),(x,t)=>bucket(x,t,1));
      hard.grid(jet,xSec,pairs,(x,v)=>bucket(x,0,v));
      hard.grid(jet,xSec,pairs,(x,v)=>bucket(x,1,v));
      for(const dir of sides)hard.grid(carbon,pairs,pairs,(u,v)=>bucket(dir,u,v));
      const lightMount=(u,y,l=0)=>[s*(.514+.14*u),y,-1.775-.19*(y-.619)+.025*u-l];
      ellipse(hard,steel,lightMount,0,.751,.772,.103,.016);
      ellipse(hard,jet,lightMount,0,.751,.71,.096,.02);
      ellipse(led,0xfde9b8,lightMount,0,.751,.631,.082,.024)
      if(hd)glass.grid(white,arc,[0,.56,1],(a,r)=>lightMount(.664*Math.cos(a)*r,.751+.087*Math.sin(a)*r,.029+.014*(1-r*r)))
      if(hd){
        ellipse(led,white,lightMount,0,.751,.38,.044,.028);
        for(let i=-2;i<=2;i++)hard.grid(silver,[i*.166,i*.166+.017],[.689,.81],(u,v)=>lightMount(u,v,.031));
      }
      // A thin white lamp with amber outer segment below each pop-up.
      const signalFront=(u,v,l=0)=>front(s*(.705+.217*u),.451+.001*u+.047*v,.009+l);
      ellipse(hard,rubber,signalFront,0,0,1,1,0);
      ellipse(led,light,signalFront,0,0,.922,.811,.004);
      ellipse(led,amber,signalFront,.586,0,.301,.703,.008);
      if(hd){
        hard.grid(amber,[.423,.461],[-1.861,-1.709],(y,z)=>side(s,z,y,.013));
        hard.grid(ruby,[.468,.501],[1.684,1.823],(y,z)=>side(s,z,y,.014));
      }
      // Oval red and amber rear lamp cluster with a circular reverse lens.
      const clusters=(u,v,l=0)=>rear(s*(.678+.282*u),.587+.093*v,.017+l);
      ellipse(hard,rubber,clusters,0,0,1,1,0);
      ellipse(hard,ruby,clusters,0,0,.932,.894,.006);
      ellipse(red,lens,clusters,-.228,0,.642,.78,.011);
      ellipse(hard,amber,clusters,.467,0,.384,.722,.016);
      ellipse(led,0xf6eee6,clusters,-.554,0,.182,.323,.022);
      if(hd)for(let j=0;j<3;j++)red.grid(0xff5f39,[-.383,.074],[-.452+j*.37,-.414+j*.37],(u,v)=>clusters(u,v,.024));
    }
    red.grid(lens,[-.208,0,.208],[.682,.709],(u,y)=>rear(u,y,.011));
    if(hd){
      hard.grid(carbon,cross,[.409,.415],(t,y)=>rear(t,y,.006));

    }
  }else if(e){
    // The E30's overhanging nose has four exposed circular lamps and
    // a pair of upright chrome-trimmed grille openings.
    hard.grid(jet,cross,[.486,.71],(u,v)=>front(.986*u,v,.023));
    opening(front,0,.217,.686,.126,.021,4);
    for(const s of sides){
      const half=range(hd?16:8,0,1);
      for(const end of sides){
        const y=end===1?.476:.407;
        hard.grid(rubber,pairs,pairs,(t,v)=>t?side(s,tail*end,y-.007+v*.055,.009):face(end,s,y+v*.068,.045));
        hard.grid(rubber,half,[y,y+.068],(u,v)=>face(end,s*u,v,.045));
        if(hd)hard.grid(trim,half,[y+.045,y+.055],(u,v)=>face(end,s*u,v,.047));
      }
      if(hd)for(let n=0;n<8;n++){
        const y=.501+n*.027;
        hard.grid(trim,half,[y,y+.007],(u,v)=>front(s*(.185+.744*u),v,.029));
      }
      const kidney=(u,v,d=.042)=>front(s*(.022+.138*u+.009*v),.511+.176*v,d);
      hard.quad(alloy,(u,v)=>kidney(u,v));
      hard.grid(jet,[.086,.913],[.055,.945],(u,v)=>kidney(u,v,.045));
      if(hd)for(let i=0;i<4;i++)hard.grid(steel,[.185+i*.197,.222+i*.197],[.082,.921],(u,v)=>kidney(u,v,.048));
      for(const x of [.524,.775]){
        ellipse(hard,rubber,front,s*x,.598,.128,.1,.035);
        ellipse(hard,alloy,front,s*x,.598,.114,.089,.042);
        ellipse(led,x>.67?0xfff3d5:0xede8df,front,s*x,.598,.098,.076,.048);
        if(hd){
          ellipse(led,white,front,s*x,.598,.053,.042,.051)
          glass.grid(white,arc,[0,.56,1],(a,r)=>front(s*x+.107*Math.cos(a)*r,.598+.081*Math.sin(a)*r,.052+.013*(1-r*r)))
          for(let i=-2;i<=2;i++)hard.grid(silver,[.565,.632],[x+.022*i,x+.022*i+.004],(y,t)=>front(s*t,y,.055));
        }
      }
      led.grid(amber,[.651,.782,.893],[.418,.466],(u,v)=>front(s*u,v,.056));
      hard.grid(rubber,[.697,.797,.939],[.224,.321],(u,v)=>front(s*u,v,.034));
      led.grid(0xffeaba,[.722,.797,.921],[.236,.309],(u,v)=>front(s*u,v,.041));
      const rearLamp=(u,v,d=0)=>rear(s*(.374+.593*u),.578+.201*v,.026+d);
      const width=range(hd?9:4);
      hard.grid(black,width,pairs,(u,v)=>rearLamp(u,v));
      hard.grid(ruby,width,[.04,.955],(u,v)=>rearLamp(u,v,.006));
      red.grid(0xfb2216,width,[.074,.481],(u,v)=>rearLamp(u,v,.011));
      hard.grid(amber,range(hd?7:4,.584,.968),[.531,.918],(u,v)=>rearLamp(u,v,.014));
      led.grid(silver,[.087,.276],[.546,.912],(u,v)=>rearLamp(u,v,.015));
      if(hd){
        for(let j=0;j<5;j++)hard.grid(rubber,width,[.141+j*.176,.163+j*.176],(u,v)=>rearLamp(u,v,.018));
        for(const t of [.304,.562])hard.grid(jet,[t,t+.019],[.031,.967],(u,v)=>rearLamp(u,v,.018));
      }
    }
    hard.grid(jet,cross,[.14,.184],(t,y)=>front(t,y,.035));
    hard.grid(rubber,span,[.538,.557],(x,y)=>rear(x,y,.018));
    hard.grid(jet,cross,[.176,.242],(t,y)=>rear(.89*t,y,.012));

  }else{
    // STI: a raised intercooler duct, broad grille and offset projector units.
    const scoop=(t,v,l=0)=>{
      const z=-1.768+.721*v+.037*t*t;
      const w=.492-.093*v;
      const lift=(.148-.035*t*t)*(1-v*v);
      return deck(t*w,z,lift+.009+l);
    };
    const topRows=range(hd?9:4);
    paint.grid(color,span,topRows,scoop);
    for(const [p,q] of bands){
      const edge=(u,v)=>scoop(mix(p,q,u)/(.492-.093*v),v,.006);
      paint.grid(accent,[0,.5,1],topRows,edge);
    }
    const intake=(t,v,l=0)=>{
      const p=scoop(t,0);
      return [p[0],mix(deck(t*.492,p[2])[1],p[1],v),p[2]-.009-l];
    };
    paint.grid(color,span,pairs,intake);
    hard.grid(recess,span,[.127,.857],(t,u)=>intake(.918*t,u,.007));
    for(const s of sides)paint.grid(color,topRows,pairs,(v,h)=>{
      const p=scoop(s,v);
      return [p[0]+s*.041*(1-h),mix(deck(p[0]/body(p[2])[1],p[2])[1]-.008,p[1],h),p[2]];
    });
    if(hd)for(let n=-2;n<=2;n++)hard.grid(trim,[.301*n-.014,.301*n+.014],[.114,.875],(t,u)=>intake(t,u,.011));
    opening(front,0,.21,.677,.187,.026,5);
    hard.grid(carbon,span,[.144,.196],(u,v)=>front(u,v,.041));
    const grille=(u,v,d=.019)=>front(u*(.346+.112*v),.52+v*.169,d);
    hard.grid(jet,span,pairs,grille);
    hard.grid(trim,span,[.013,.094],(u,v)=>grille(u,v,.029));
    if(hd)for(let i=-10;i<=10;i++)hard.grid(trim,[.085*i,.085*i+.024],[.078,.945],(u,v)=>grille(u,v,.027));
    for(const s of sides){
      const head=(u,v,l=0)=>front(s*(.414+.572*u+.058*(1-v)*(1-u)),
        .498+.058*u+.188*v-.036*(1-u)**4-.04*u**5*(1-v),.022+l);
      hard.grid(black,fine,pairs,head)
      if(hd)glass.grid(white,fine,[0,.36,.74,1],(u,v)=>head(u,v,.034+.018*Math.sin(pi*u)*Math.sin(pi*v)))
      hard.grid(steel,range(hd?10:5,.055,.938),[.071,.927],(u,v)=>head(u,v,.005));
      for(const center of [.287,.683]){
        ellipse(hard,jet,head,center,.494,.202,.438,.012);
        ellipse(hard,alloy,head,center,.494,.179,.398,.018);
        ellipse(led,0xecf3ff,head,center,.494,.149,.333,.024);
        if(hd){
          ellipse(hard,0x7192ad,head,center,.494,.083,.21,.028);
          ellipse(led,white,head,center,.494,.048,.121,.032);
        }
      }
      hard.grid(amber,[.879,.928,.967],[.233,.866],(u,v)=>head(u,v,.015));
      ellipse(hard,carbon,front,s*.803,.296,.134,.111,.031);
      ellipse(hard,rubber,front,s*.803,.296,.104,.081,.039);
      ellipse(led,0xfdf1bd,front,s*.803,.296,.079,.06,.044);

      const tailLight=(u,v,l=0)=>rear(s*(.467+.509*u-.044*v*(1-u)),
        .563+.062*u+.31*v+.034*u*v,.024+l);
      hard.grid(ruby,fine,pairs,tailLight);
      hard.grid(silver,fine,[.087,.452],(u,v)=>tailLight(u,v,.007));
      red.grid(0xe61b14,fine,[.488,.934],(u,v)=>tailLight(u,v,.009));
      ellipse(hard,ruby,tailLight,.694,.598,.246,.343,.016);
      ellipse(red,lens,tailLight,.694,.598,.213,.29,.02);
      ellipse(red,0xff6b4d,tailLight,.694,.598,.152,.2,.025,.733,1);
      led.grid(0xf0e8de,[.068,.324],[.136,.377],(u,v)=>tailLight(u,v,.021));
      hard.grid(amber,[.379,.545],[.138,.389],(u,v)=>tailLight(u,v,.017));
      hard.grid(ruby,[.644,.792],[.33,.37],(t,y)=>rear(t*s,y,.021));
      if(hd){
        const trimZ=range(9,1.868,tail);
        hard.grid(ruby,[.689,.892],trimZ,(y,z)=>side(s,z,y+.04*(z-2.122),.006));
        red.grid(lens,[.799,.887],trimZ,(y,z)=>side(s,z,y,.009));
        hard.grid(ruby,[.685,.774,.889],pairs,(y,v)=>v?side(s,tail,y,.006):rear(s*.967,y,.025));
      }
    }
    hard.grid(jet,span,[.15,.241],(u,v)=>rear(u*.764,v,.037));
  }

  // Exhaust tips and the lower edge of the bumper.
  for(let i=0;i<(e?2:1);i++){
    const x=na?.445:e?-.484+.097*i:-.511,y=na?.206:e?.228:.239;
    const radius=na?.046:e?.044:.078;
    const pipe=(layer,c,r0,r1,z0,z1)=>layer.grid(c,arc,pairs,(a,v)=>[
      x+radius*mix(r0,r1,v)*Math.cos(a),y+radius*mix(r0,r1,v)*Math.sin(a),tail+mix(z0,z1,v)
    ]);
    pipe(hard,steel,1,1,-.19,.067);
    pipe(hard,alloy,1,.804,.067,.071);
    pipe(hard,recess,.81,0,.069,.052);
  }

  // The factory spoilers have different mount points and sections.
  const style=wing==='stock'?(na?'none':e?'evo':'bridge'):wing;
  if(style==='lip'){
    const lip=(t,v)=>deck(.914*t,tail-.146+.146*v,.011+.057*v);
    paint.grid(color,cross,pairs,lip);
    paint.grid(color,cross,pairs,(t,u)=>deck(.914*t,tail,.068*u));
    for(const s of sides)paint.face(color,[lip(s,0),lip(s,1),deck(.914*s,tail)]);
  }else if(style!=='none'){
    const bridge=style==='bridge',race=style==='race';
    const z=tail-(race?.148:.163),h=deck(0,z)[1]+(race?.332:bridge?.295:.108);
    const width=race?.871:bridge?.743:.739;
    const skin=race?hard:paint,c=race?carbon:color;
    const blade=(t,v,k=0)=>[width*t,h+.039*(v-.5)-.017*Math.sin(pi*v)+.023*t*t+k,z+.198*(v-.5)+.041*t*t];
    const span=range(hd?19:9,-1,1);
    skin.grid(c,span,[0,.18,.49,.841,1],blade);
    skin.grid(c,span,[0,.343,.678,1],(t,v)=>blade(t,v,-.037));
    for(const s of sides){
      skin.grid(c,span,[-.037,0],(t,k)=>blade(t,s<0?0:1,k));
      skin.grid(c,[0,.241,.62,1],[-.037,0],(v,k)=>blade(s,v,k));
      if(race){
        hard.box(carbon,s*.41,h-.181,z,.026,.321,.154);
        hard.box(rubber,s*.41,h-.323,z,.089,.036,.193);
        const fin=(u,v,l=0)=>[s*(width+l),h-.109+.202*v+.044*u,z-.138+.338*u-.022*v];
        hard.quad(jet,fin);
        paint.grid(color,pairs,[.877,.999],(u,v)=>fin(u,v,.002));
        if(hd)motif(hard,(u,v)=>fin(.5-.707*s*(u-.5),.684-.306*v,.005));
      }else{
        const fin=(u,v,t)=>[s*(width-.093+.091*t-.049*(1-v)),
          mix(h-(bridge?.386:.191),h+.013,v),z-.232+.302*u+(.161-.099*u)*v];
        for(const t of pairs){
          paint.grid(color,pairs,pairs,(u,v)=>fin(u,v,t));
          paint.grid(color,pairs,pairs,(a,b)=>fin(t,a,b));
        }
        paint.grid(color,pairs,pairs,(u,v)=>fin(u,1,v));
        if(bridge){
          paint.grid(color,span,[0,.643,1],(t,v)=>deck(t*.831,z-.123+.199*v,.021+.061*v));
          paint.grid(color,span,pairs,(t,v)=>deck(t*.831,z+.076,.082*v));
          red.grid(lens,[-.228,0,.228],[.021,.065],(t,u)=>deck(t,z+.081,u));
        }
      }
    }
  }
  return size;
}
