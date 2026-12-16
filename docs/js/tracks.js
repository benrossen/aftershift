// Distances in meters, angles in radians. Each circuit is a hand-built approximation.
// Horizontal alignment is a chain of tangent straights and arcs, softened into
// transition curves. A cyclic table gives O(1) distance-based sampling at runtime.
const { abs, atan2, cos, sin, floor, hypot, PI, tan } = Math
const rad = PI / 180
const wrap = (s, n) => {
  const p = s - n * floor(s / n)
  return p >= n ? 0 : p
}
const delta = a => wrap(a + PI, 2*PI) - PI

// Specify polygon vertices with preferred turning radii (in the same units).
// Cut the corners back with tangent arcs, shrinking the radii on short links.
function align(vertices) {
  const n = vertices.length
  const pts = vertices.map(([x,z,r=0],i) => {
    const [a,b] = vertices[wrap(i-1,n)], [c,d] = vertices[(i+1)%n]
    const h = atan2(z-b,x-a), turn = delta(atan2(d-z,c-x)-h)
    return {x,z,h,turn,len:hypot(c-x,d-z),
      cut:r*abs(tan(turn/2))}
  })
  for (let i=0;i<n;i++) {
    const a=pts[i], b=pts[(i+1)%n], sum=a.cut+b.cut
    if (sum > a.len) {
      a.cut *= a.len/sum
      b.cut *= a.len/sum
    }
  }
  const path=[]
  for (const {x,z,h,turn,cut} of pts) {
    if (!cut) {path.push([x,z]); continue}
    const r=cut/tan(turn/2)
    const cx=x-cut*cos(h)-r*sin(h), cz=z-cut*sin(h)+r*cos(h)
    const count=Math.ceil(abs(turn*r))
    for (let j=0;j<=count;j++) {
      const angle=h+turn*j/count
      path.push([cx+r*sin(angle),cz-r*cos(angle)])
    }
  }
  return path
}

// Use the original arcs for both versions so the two layouts share the
// frontstretch, both high banks and most of the backstretch.
function speedway(road) {
  const sideR=305, noseR=645, a=17.3*rad
  const half=(4023/2-sideR*PI-(noseR-sideR)*(a-tan(a)))/(1+1/cos(a))
  const center=sideR+half*tan(a)-(noseR-sideR)/cos(a)
  const points=[]
  function arc(x,z,r,from,to) {
    const n=Math.ceil(r*(to-from))
    for(let j=0;j<=n;j++) {
      const t=from+(to-from)*j/n
      points.push([x+r*sin(t),z+r*cos(t)])
    }
  }
  arc(0,center,noseR,0,a)
  if (road) {
    // Infield entry, International Horseshoe, Kink, West Horseshoe, then
    // the left-hand turn onto the bank. The chicane comes on the backstretch.
    const front = x => center + noseR/cos(a)-x*tan(a)
    points.push(...align([
      [218,front(218)], [265,front(265),174], [312,637,52],
      [248,553,72], [247,466,49], [-152,456,40], [-152,375,40],
      [308,375,154], [521,276,47], [597,344,48], [366,571,48],
      [418,front(418),49], [515,front(515)]
    ]))
  }
  arc(half,sideR,sideR,a,PI)
  if (road) points.push(...align([
    [20,0], [-104,0,65], [-161,48,61], [-270,48,58], [-336,0,72], [-414,0]
  ]))
  arc(-half,sideR,sideR,PI,2*PI-a)
  arc(0,center,noseR,-a,0)
  return points
}

// Tangent intersections were estimated from the geography of each circuit,
// then adjusted for racing sightlines, turn entry speeds, and smooth controls.
// These are original approximations. Geographic references for the corner locations:
// https://github.com/bacinger/f1-circuits (T. Bacinger, Silverstone and Suzuka)
// https://github.com/TUMFTM/racetrack-database (Brands Hatch)
// Lengths and layout guides:
// https://www.brandshatch.co.uk/about/circuit-layouts
// https://www.formula1.com/en/racing/2025/great-britain
// https://www.formula1.com/en/racing/2025/japan
// https://www.suzukacircuit.jp/eng/course_s/
// Daytona International Speedway 2020 Media Guide, "Track Specifications" p. 39.
const silverstone = align([
  [-461.5,1057.5], [-285,822,119], // Hamilton Straight, Abbey
  [-88,857,155], [150,655,44], [198,853,28], [238,826,38], // Farm, Village and The Loop
  [294,661,128], [-218,194,161], [-297,169,73], // Aintree, Wellington, Brooklands
  [-332,345,55], [-465,309,65], [-340,26,176], // Luffield, Woodcote
  [266,-26,116], [336,210,290], // Copse
  [354,493,180], [412,594,141], [340,751,117], [447,892,74], [297,989,94], // Maggotts through Chapel
  [-115,1750,117], [-228,1675,133], [-451,1357,37], [-526,1410,59], [-638,1293,99] // Stowe, Vale, Club
]).map(([x,z])=>[-x,-z])

const brands = align([
  [0,0], [177,-76,260], [293,-39,89], // Brabham Straight and Paddock Hill
  [285,274,35], [215,274,35], // Druids
  [211,25,67], [38,62,289], [-200,176,73], // Graham Hill, Surtees
  [-119,253,95], [85,305,312], [571,567,108], // Pilgrims Drop, Hawthorn
  [446,876,61], [313,891,126], [181,837,126], // Westfield, Dingle Dell
  [83,721,77], [150,486,46], [-308,307,105], // Sheene, Stirling's, Clearways
  [-255,122,215], [-139,59.68,225] // Clark
])

const suzuka = align([
  [0,0], [304,369,115], [251,514,62], [181,486,78], // First and second curves
  [65,294,83], [-66,294,85], [-112,118,90], [-331,117,92], // Esses
  [-239,-117,88], [-460,-238,222], // Dunlop
  [-699,6,69], [-858,29,42], // Degner
  [-925,-304,115], [-871,-391,29], [-914,-443,28], [-938,-419,29], // Hairpin
  [-1028,-224,200], [-1387,-220,333], [-1519,-571,106], // 200R to Spoon
  [-1634,-556,130], [-1696,-497,76], [-1633,-399,121],
  [-1394,-236,586], [-790,-41,106], [-688,-113,275], // West Straight and 130R
  [-507,-295,35], [-445,-246,27], [-386,-309,71], [-251,-304.6628,151] // Chicane and final turn
])

// Sample the closed polyline at equal intervals and normalize its scale.
function resample(points, length, n) {
  const stations=new Float64Array(points.length+1)
  for(let i=1;i<stations.length;i++){
    const a=points[i-1],b=points[i%points.length]
    stations[i]=stations[i-1]+hypot(b[0]-a[0],b[1]-a[1])
  }
  const total=stations[points.length], scale=length/total
  const x=new Float64Array(n), z=new Float64Array(n)
  let k=1
  for(let i=0;i<n;i++){
    const s=i*total/n
    while(stations[k]<=s)k++
    const a=points[k-1], b=points[k%points.length], t=(s-stations[k-1])/(stations[k]-stations[k-1])
    x[i]=scale*(a[0]+t*(b[0]-a[0]))
    z[i]=scale*(a[1]+t*(b[1]-a[1]))
  }
  return [x,z]
}
function smooth(a,radius) {
  const n=a.length, out=new Float64Array(n)
  let sum=0
  for(let i=-radius;i<=radius;i++) sum+=a[wrap(i,n)]
  for(let i=0;i<n;i++) {
    out[i]=sum/(2*radius+1)
    sum+=a[(i+radius+1)%n]-a[wrap(i-radius,n)]
  }
  return out
}

// Cubic Hermite interpolation with centred gradients over uneven distances.
function profile(keys,L) {
  const n=keys.length
  function key(i) {
    const [s,y]=keys[wrap(i,n)]
    return [s+floor(i/n)*L,y]
  }
  const slopes=keys.map((_,i)=>{
    const [a,p]=key(i-1), [b,q]=key(i+1)
    return (q-p)/(b-a)
  })
  return s=>{
    let i=0
    while (i<n && s>=keys[i][0]) i++
    const [a,p]=key(i-1), [b,q]=key(i), t=(s-a)/(b-a)
    return p+t*t*(3-2*t)*(q-p)+t*(1-t)*(b-a)*((1-t)*slopes[wrap(i-1,n)]-t*slopes[i%n])
  }
}
function build(spec, path, heights, banking) {
  const {length:L}=spec, n=L
  let [x,z]=resample(path,L,n)
  for(let j=0;j<3;j++){
    x=smooth(x,8);z=smooth(z,8)
  }
  const refined=Array.from(x,(v,i)=>[v,z[i]])
  ;[x,z]=resample(refined,L,n)
  const height=profile(heights,L)
  const y=Float64Array.from(x,(_,i)=>height(i))
  const heading=Float64Array.from(x,(_,i)=>{
    const a=wrap(i-1,n), b=(i+1)%n
    return atan2(x[b]-x[a],z[a]-z[b])
  })
  const slope=Float64Array.from(y,(_,i)=>atan2(y[(i+1)%n]-y[wrap(i-1,n)],2))
  const curvature=Float64Array.from(heading,(_,i)=>delta(heading[(i+1)%n]-heading[wrap(i-1,n)])/2)
  const camber=smooth(smooth(curvature,25),23)
  let bank=Float64Array.from(camber,(_,s)=>{
    const b=-.079*Math.tanh(camber[s]*95)
    return banking ? banking(s,b) : b
  })
  bank=smooth(smooth(bank,11),11)
  function sample(s,lateral=0) {
    const d=wrap(s,L), i=floor(d), j=(i+1)%n, t=d-i, u=1-t
    const h=heading[i]+delta(heading[j]-heading[i])*t
    const b=bank[i]*u+bank[j]*t
    const r=lateral*cos(b)
    return {
      x:x[i]*u+x[j]*t+r*cos(h), y:y[i]*u+y[j]*t+lateral*sin(b),
      z:z[i]*u+z[j]*t+r*sin(h), heading:h, bank:b,
      slope:slope[i]*u+slope[j]*t, curvature:curvature[i]*u+curvature[j]*t
    }
  }
  const map=Array.from({length:320},(_,i)=>[x[floor(i*n/320)],z[floor(i*n/320)]])
  return {...spec,sample,map}
}

function speedwayBank(keys) {
  return (s,camber)=>{
    let i=1
    while(s>keys[i][0])i++
    const [a,e]=keys[i-1], [b,f]=keys[i], t=(s-a)/(b-a)
    return ((e==null?camber:e*rad)*(1-t)+(f==null?camber:f*rad)*t)
  }
}
const us={name:"Daytona International Speedway",country:"United States"}
export const tracks=[
  build({...us,id:'oval',layout:'Tri-Oval',length:4023,width:12.2,turns:4,ovalSections:[[0,4023]]},
    speedway(false),[[0,3],[360,1.3],[680,5],[1300,5],[1560,1],[2450,1],[2723,5],[3343,5],[3663,1.3]],
    speedwayBank([[0,18],[150,18],[340,4],[525,6],[720,31],[1360,31],[1590,3],[2433,3],[2663,31],[3303,31],[3498,6],[3683,4],[3873,18],[4023,18]])),
  build({...us,id:'daytona',layout:'Sports Car Course',length:5729,width:14,turns:12,ovalSections:[[0,225],[2120,3700],[4090,5729]]},
    speedway(true),[[0,3],[350,.6],[820,0],[1450,.7],[2100,.5],[2210,1.6],[2400,5],[2990,5],[3250,1],[4156,1],[4429,5],[5049,5],[5369,1.3]],
    speedwayBank([[0,18],[150,18],[310,null],[2090,null],[2210,6],[2410,31],[3050,31],[3280,3],[3730,3],[3790,null],[4100,null],[4150,3],[4369,31],[5009,31],[5204,6],[5389,4],[5579,18],[5729,18]])),
  build({id:'silverstone',name:'Silverstone Circuit',country:'Great Britain',layout:'Grand Prix',length:5891,width:14,turns:18},
    silverstone,[[0,2.5],[400,1],[890,4],[1530,5.2],[2120,7.3],[2970,11],[3510,8.4],[4100,8],[4800,9],[5330,5],[5540,1]]),
  build({id:'brands',name:'Brands Hatch',country:'Great Britain',layout:'Grand Prix',length:3916,width:14,turns:11},
    brands,[[0,22],[160,25],[312,11],[503,22],[610,22],[815,8],[1030,8],[1280,13],[1530,3],[1830,19],[2100,21],[2350,17],[2650,12],[2860,19],[3100,21],[3400,15],[3560,14]]),
  build({id:'suzuka',name:'Suzuka Circuit',country:'Japan',layout:'Grand Prix',length:5807,width:14,turns:18,bridge:{under:2297.6,over:4681.2}},
    suzuka,[[0,22],[580,1],[920,7],[1270,13],[1490,12],[1810,27],[2050,24],[2390,16],[2620,15],[3010,34],[3270,31],[3560,45],[3880,47],[4120,40],[4430,34],[4730,32],[4960,29],[5260,34],[5520,31]])
]
