// Authored in canvas space. A shared atlas keeps all signage, crowds and
// paddock facades in the same draw batches as the rest of the architecture.
import * as T from './three.module.js';

function sheet(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return [canvas.getContext('2d'), texture];
}

export function architectureArt(random, venue, daytona, high) {
  const [c,map] = sheet(2048,1024), tiles = {};
  map.anisotropy = high ? 4 : 2;
  const fill = (color,x,y,w,h) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
  const choose = list => list[Math.floor(random()*list.length)];
  function tile(id,x,y,w,h,paint) {
    c.save(); c.translate(x,y);
    c.beginPath(); c.rect(0,0,w,h); c.clip();
    paint(w,h);
    c.restore();
    tiles[id]=[(x+3)/2048,1-(y+h-3)/1024,(x+w-3)/2048,1-(y+3)/1024];
  }
  function gradient(h,colors){
    const g=c.createLinearGradient(0,0,0,h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color)); return g;
  }
  function words(str,x,y,color,size,limit,italic=true){
    c.fillStyle=color;
    c.font=(italic?'italic ':'')+'900 '+size+'px '+(italic?'Speed, ':'')+'Barlow, sans-serif';
    c.textAlign='center'; c.textBaseline='middle';
    c.fillText(str,x,y,limit);
  }
  function checks(x,y,n,cols,rows) {
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
      fill((i+j)%2?'#e9eef1':'#21252a',x+n*i,y+n*j,n,n);
  }
  const ink='#15171b',cream='#fff9eb',signal='#ff4825';
  const japan=venue==='SUZUKA';
  const accent=daytona?'#1372c6':japan?'#dc1338':venue==='BRANDS HATCH'?'#ea341d':'#117956';
  const circle=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const line=(x,y,X,Y,t,color)=>{
    c.strokeStyle=color;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  };
  fill('#ffffff',0,0,2048,1024);
  tile('solid',0,912,160,112,()=>{});
  tiles.solid=[.038,.052,.038,.052];
  tile('home',0,0,1024,140,(w,h)=>{
    fill(gradient(h,['#1e2531',ink,'#0e1016']),0,0,w,h);
    c.save();
    c.transform(1,0,-.3,1,20,0);
    for(const x of [-22,902]){
      checks(x,0,28,6,5);
      const l=x<0?148:853;
      fill(accent,l,0,21,h);fill(daytona?'#ffca13':cream,l+21,0,9,h);fill(signal,l+30,0,13,h);
    }
    c.restore();
    c.save();c.translate(512,75);c.scale(1.23,1);
    words(venue,0,0,cream,132,483);
    c.restore();
    fill('#ffffff4f',0,4,w,2);fill('#00000097',0,h-8,w,8);
  });
  const sponsors = [
    ['AFTERSHIFT',signal,cream], ['N O V A','#182b46','#8ee6ff'],
    ['RAPID OIL','#ffce33','#19283e'], ['STRATA','#f2f4f7','#172b43'],
    ['K A I Z E N','#bb192d','white'], ['TORQUE','#183496','white']
  ];
  sponsors.forEach(([name,bg,fg],i)=>tile('ad'+i,(i%2)*512,140+Math.floor(i/2)*100,512,100,(w,h)=>{
    fill(bg,0,0,w,h);
    if(i===0){
      c.save(); c.transform(1,0,-.26,1,0,0);
      for(let j=0;j<3;j++)fill(ink,22+j*14,0,9,h);
      c.restore();words(name,276,54,fg,88,404);
    }else if(i===1||i===4){
      words(name,256,55,fg,76,435,false);
      for(let j=0;j<2;j++)fill(fg,15+(w-41)*j,0,11,h);
    }else{
      if(i===2){circle(58,50,37,fg);circle(58,50,22,bg);circle(58,50,14,fg);}
      if(i===3)for(let j=0;j<3;j++)line(22+j*19,82,53+j*19,18,13,j===1?signal:fg);
      if(i===5)for(let j=0;j<4;j++)fill(fg,18+j*5,19+j*17,70-j*10,11);
      words(name,290,55,fg,87,365);
    }
    fill(gradient(h,['#ffffff24','#ffffff00','#00000020']),0,0,w,h);
  }));
  tile('garage',0,440,1024,206,(w,h)=>{
    fill('#303337',0,0,w,h);
    for(let i=0;i<4;i++){
      const x=i*256;
      fill(gradient(h,['#41454a','#0c1219','#131921','#807972']),x,0,256,h);
      for(let j=0;j<6;j++)fill('#45464a',x,2+j*7,256,3);
      for(let k=0;k<3;k++){
        const dx=38+k*14;
        fill('#e2e5e4',x+dx,45+k*11,261-2*dx,3);
        fill('#a1bdcd',x+dx,46+k*11,261-2*dx,1);
      }
      fill(i%2?signal:accent,x+16,83,240,11);
      fill('#92a5b0',x+198,104,40,58);
      for(let k=0;k<6;k++){
        const tx=x+27+random()*150, ty=112+random()*42;
        fill(choose(['#37393a','#242426','#c02416','#535862']),tx,ty,35,180-ty);
        fill('#1d1e20',tx+1,ty+3,33,4);
      }
      fill('#14191e',x+15,134,38,53);
      for(let j=0;j<4;j++) fill('#48494d',x+14,136+j*13,40,3);
      fill('#bcc3c7',x,0,14,h);fill('#828789',x+14,0,5,h);
      fill('#d72415',x,103,12,90);
      fill('#c8c9cb',x,190,256,4);
    }
  });
  tile('glass',0,646,1024,134,(w,h)=>{
    fill(gradient(h,['#0f161e','#344351','#50677a','#798895','#efb676','#435158','#182837','#243340']),0,0,w,h);
    c.save();c.transform(1,0,-.53,1,0,0);
    for(let i=0;i<8;i++)fill('#dbeaff17',random()*w,0,12+random()*106,h);
    c.restore();
    for(let x=0;x<w;x+=48){
      fill('rgba(5,13,20,'+random()*.55+')',x,0,48,130);
      fill('#20272d',x,0,6,h); fill('#8d979b',x,0,2,h);
      if(random()>.28) fill('#dfc18b',x+5,22,39,2);
      if(random()>.82)fill('#fffde4',x+5,94,41,2);
      if(random()>.4){
        fill('#142027',x+9,81,19,45);circle(x+18,75,6,'#1a262c');
      }
    }
    fill('#21232a',0,0,w,10);
    fill('#45515d',0,104,w,6); fill('#93a7ac',0,104,w,2);
  });
  tile('louvers',0,780,1024,128, (w,h)=>{
    fill('#8e989c',0,0,w,h);
    for(let j=0;j<18;j++){
      fill('#bac2c7',0,j*8,w,3);fill('#576164',0,j*8+6,w,2);
    }
    for(let j=0;j<12;j++) fill('#717b83',j*w/12,0,3,h);
  });
  for(let page=0;page<2;page++)tile('crowd'+page,1024,page*330,1024,330,(w,h)=>{
    const jerseys=['#c12417','#e74a2b','#f6ce28','#20222a','#232e38','#182537','#38527d','#eedbba','#eee6d8','#638ab8','#e5e4e2','#121722','#a9adb6','#4a555b','#f0d2a2'];
    const skin=['#8e664d','#e3b28e','#f6cfa7','#966047','#d29971','#d99878','#583727'];
    const seats=daytona?['#ae3031','#eeeeee','#22519e','#113b76']:['#5b6471','#b2bdc4','#2a3941','#4d5b69'];
    fill('#414145',0,0,w,h);
    for(let row=0;row<17;row++){
      const y=row*20;
      fill(row%2?'#6d727a':'#585d6a',0,y,w,20);
      fill('#969799',0,y+15,w,4);
      for(let x=0;x<w;x+=16) {
        fill(choose(seats),x,y+2,15,16);
        const mx=x+7+random()*5, my=y-3+random()*7;
        if(random()<.1) continue;
        const swatch=choose(jerseys),face=choose(skin);
        const tilt=random()*2-1;
        fill('#151924',mx-7,my+6,14,18);
        circle(mx,my+9,6.9,swatch);fill(swatch,mx-6,my+9,12,8);
        fill('#12161e5b',mx+3,my+7,4,12);
        if(random()<.38)fill('#fff7ec9c',mx-3,my+9,6,2);
        circle(mx+tilt,my+2,3.8,face);
        circle(mx+tilt,my+.6,3.8,choose(['#292124','#373638','#95725a','#171b1d',swatch]));
        if(random()<.35)fill(swatch,mx+tilt-4,my,10,2);
        if(random()<.16)line(mx-6,my+9,mx-7+tilt*5,my-5,2.8,face);
      }
      fill('rgba(18,26,30,0.18)',0,y+13,w,6);
    }
    for(const x of [0,498,990]){
      fill('#71777b',x,0,34,h);
      for(let j=0;j<34;j++) fill('#bdc1bd',x,j*10,34,4);
      fill('#f7dc59',x,0,3,h);fill('#f7dc59',x+31,0,3,h);
    }
    fill(gradient(h,['rgba(5,10,20,.32)','rgba(5,10,20,.06)','rgba(5,10,20,.04)']),0,0,w,h);
  });
  tile('lights',1024,660,384,192,(w,h)=>{
    fill('#494d52',0,0,w,h);
    for(let i=0;i<8;i++) for(let j=0;j<4;j++){
      fill('#8f928f',i*48+1,j*48+1,45,45);
      c.fillStyle='#f6f6e9'; c.beginPath(); c.arc(i*48+24,j*48+23,18,0,Math.PI*2); c.fill();
    }
  });
  tile('tower',1408,660,134,364,(w,h)=>{
    fill('#0e181d',0,0,w,h);
    words('AFTERSHIFT',w/2,27,cream,27,112);
    for(let j=0;j<8;j++){
      fill('#565b5f',10,48+j*39,114,2);
      words('0'+(j+1),31,71+j*39,'#f0eadf',28,37,false);
      words(['12','84','07','26','59','14','32','66'][j],93,71+j*39,'#ffac41',28,43,false);
    }
  });
  tile('chevrons',1542,660,506,160,(w,h)=>{
    fill('#15181b',0,0,w,h);
    for(let i=0;i<4;i++){
      const x=i*126;
      c.fillStyle='#fdf9ec'; c.beginPath(); c.moveTo(x+4,8); c.lineTo(x+58,8);
      c.lineTo(x+120,80); c.lineTo(x+58,152); c.lineTo(x+4,152); c.lineTo(x+64,80); c.fill();
    }
  });
  tile('flag',1542,820,506,204,(w,h)=>{
    fill(signal,0,0,w,h); words('AFTERSHIFT',w/2,h/2+9,cream,126,439);
    for(let i=0;i<32;i++) fill('rgba(20,5,0,'+(.1+.1*Math.sin(i*.55))+')',i*w/32,0,w/32+1,h);
  });
  tile('nation',160,913,216,110,(w,h)=>{
    fill(cream,0,0,w,h);
    if(daytona){
      for(let j=0;j<13;j+=2)fill('#b31e33',0,h*j/13,w,h/13);
      fill('#14336a',0,0,.429*w,7*h/13);
      for(let j=0;j<9;j++)for(let i=0;i<6-(j%2);i++)circle(8+i*15+7.5*(j%2),4+j*6.22,1.75,cream);
    }else if(japan)circle(w/2,h/2,h*.32,'#be1738');
    else{
      fill('#122c5a',0,0,w,h);
      for(const col of [cream,'#d31337']){
        const stroke=col===cream?21:8;
        line(0,0,w,h,stroke,col);line(w,0,0,h,stroke,col);
      }
      fill(cream,w/2-19,0,38,h);fill(cream,0,h/2-19,w,38);
      fill('#d31337',w/2-11,0,22,h);fill('#d31337',0,h/2-11,w,22);
    }
    for(let i=0;i<64;i++)fill('rgba(0,8,18,'+(.115+.1*Math.sin(i*.13))+')',i*w/64,0,w/64+1,h);
  });
  tile('stripe',630,913,394,110,(w,h)=>{
    fill(ink,0,0,w,h);
    c.transform(1,0,-.5,1,0,0);
    for(let i=0;i<12;i++)fill(i%3===0?accent:i%3===1?signal:cream,i*42,0,36,h);
  });
  tile('raceCenter',1024,855,384,169,(w,h)=>{
    fill(ink,0,0,w,h);words('RACE',w/2,45,cream,86,310);
    words('CONTROL',w/2,118,signal,87,318);
  });
  return {map,tiles};
}

// A small number of hand-shaped trees are repeated at varied scale, tint and angle.
// Layer dark, shaded limbs and sunlit foliage to preserve volume on crossed planes.
export function treeArt(random) {
  const [c,map]=sheet(1024,512);
  function stroke(x,y,cx,cy,ex,ey,lw,color) {
    c.lineWidth=lw; c.strokeStyle=color;c.beginPath();
    c.moveTo(x,y); c.quadraticCurveTo(cx,cy,ex,ey); c.stroke();
  }
  for(let tree=0;tree<4;tree++){
    c.save(); c.translate(tree*256,0);c.beginPath(); c.rect(0,0,256,512); c.clip();
    if(tree===3){
      stroke(129,512,134,257,126,111,10,'#685440');
      stroke(126,512,131,257,123,111,3,'#ad8865');
      for(let i=0;i<62;i++){
        const y=143+i*5.96;
        const t=(y-143)/369;
        const x=126+9*t-6*t*t;
        stroke(x-4,y,x+1,y+2,x+4,y,1.11,i%3?'#4f3f2f':'#bca87a');
      }
      for(let n=0;n<26;n++){
        const angle=n*2.41, ex=Math.cos(angle)*(87+random()*28);
        const ey=n%6===0?46+random()*59:118+random()*108;
        const cy=n%6===0? -18 : -7+random()*113;
        const shade=n<10?'#242f23':n<18?'#48602d':n<23?'#788836':'#b09841';
        stroke(126,116,118+ex*.79,cy,126+ex,ey,2.2,shade);
        for(let i=0;i<62;i++){
          const t=i/62,k=1-t;
          const x=k*k*126+2*t*k*(118+ex*.79)+t*t*(126+ex);
          const y=k*k*116+2*t*k*cy+t*t*ey;
          const a=(i%2?1:-1)*k*14;
          stroke(x,y,x+a,y+6,x+a*1.9+ex*.09,y+(29+random()*35)*k,1.65,i%3?shade:'#3c5528');
        }
      }
    }else{
      stroke(129,512,126,331,118,155,12,'#453e30');
      stroke(124,512,123,331,114,155,4,'#7a694f');
      const conifer=tree===2;
      let clusters=[];
      for(let j=0;j<68;j++){
        const theta=2.4*j, r=Math.sqrt(random());
        const y=conifer?36+random()*344:194+154*r*Math.sin(theta);
        const x=128+(conifer?(12+y*.23)*Math.cos(theta):91*r*Math.cos(theta));
        stroke(128,Math.min(414,y+118),127,y+74,x,y,2+random()*5,'#443e2b');
        clusters.push([x,y,random()]);
      }
      clusters.sort((a,b)=>b[1]-a[1]);
      const shades=[['#141e20','#24352a','#3d532c','#576c30','#8a8d39','#baaa52'],
                    ['#162223','#1d3128','#2b422a','#425d30','#68813a','#99a353'],
                    ['#142222','#1b3128','#203b2e','#345238','#49673a','#76884a']][tree];
      // Jagged clusters stay legible against the sky after mipmapping.
      const brushes=shades.map((shade,i)=>{
        const leaf=document.createElement('canvas');leaf.width=leaf.height=40;
        const pen=leaf.getContext('2d');
        for(let k=0;k<230;k++){
          const angle=random()*2*Math.PI,d=(random()**.7)*17;
          const x=18+Math.cos(angle)*d,y=18+Math.sin(angle)*d;
          pen.fillStyle=shades[Math.min(5,Math.max(0,i+(k%4===0?-1:k%5===0?1:0)))];
          pen.fillRect(x,y,1+random()*4,1+random()*3);
        }
        return leaf;
      });
      for(const [x,y,r] of clusters){
        const size=(conifer?10:19)+r*14;
        for(let k=0;k<42;k++) {
          const a=random()*Math.PI*2,d=random()*size;
          const dx=Math.cos(a)*d,dy=Math.sin(a)*d*1.2;
          const rim=Math.max(0,(111-x)/71)*.91;
          const i=Math.min(5,Math.max(0,Math.floor(.64+rim+(390-y)/192+random()*2-(dx+dy)/size)));
          const width=(k<10?26:9)+random()*10;
          c.drawImage(brushes[i],x+dx-width*.5,y+dy-width*.5,width,width);
        }
      }
    }
    c.restore();
  }
  return map;
}

export function turfArt(random) {
  // A twenty-metre patch of meadow, alternating mower direction and
  // layered periodic value noise. Both tile axes meet without a seam.
  const n=256,[c,map]=sheet(n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const im=c.createImageData(n,n);
  function field(freq){
    const samples=Float32Array.from({length:freq*freq},()=>random()-.5);
    const at=(x,y)=>samples[(y%freq)*freq+(x%freq)];
    return (x,y)=>{
      const u=x*freq/n,v=y*freq/n;
      const i=Math.floor(u),j=Math.floor(v),ax=u-i,ay=v-j;
      return (1-ay)*((1-ax)*at(i,j)+ax*at(i+1,j))+
        ay*((1-ax)*at(i,j+1)+ax*at(i+1,j+1));
    };
  }
  const fieldGrass=field(7),sod=field(26),coarse=field(94);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+n*y)*4;
    const d=fieldGrass(x,y),sun=sod(x,y);
    const pass=Math.tanh(5*Math.cos((x+y)*2*Math.PI/n));
    const shade=234+pass*5+31*d+25*sun+19*coarse(x,y)+31*(random()-.5);
    im.data[i]=shade+4*d+6*sun;
    im.data[i+1]=shade;
    im.data[i+2]=shade-15*d;
    im.data[i+3]=255;
  }
  c.putImageData(im,0,0);
  return map;
}
