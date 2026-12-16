const marks={
pilot:'<path d="M2 15v-2a10 10 0 0 1 20 0v5l-5 2H4l-1-4h7l4-5H2.4"/><circle cx="16.5" cy="12" r=".9"/>',
rev:'<path d="M3 18a10 10 0 1 1 18 0M5 9l2 1m5-5v3m6 1-5 5"/><circle cx="12" cy="15" r="1.7"/>',
dyno:'<path d="M3 3v17h18M6 16l4-6 3 2 5-7 3 3"/>',
light:'<path d="M5 5a7 7 0 1 1 0 14q-5-7 0-14Zm11 3 5-2m-4 6h5m-6 4 5 2"/>',
flag:'<path d="M3 22 7 3M6 5c6-5 9 5 16 0l-2.5 11c-7 4-10-6-16 0"/><path fill="currentColor" stroke="none" d="m7 4 4 .2-1 4-4-.2 1-4m3 4.2 4 1-1 4-4-1 1-4m5-2.8 4 .8-1 4-4-.8 1-4m3 4.8 3-.6-1 4-3 .6 1-4"/>',
garage:'<path d="M2 21V8l10-5 10 5v13h-3V10H5v11zm3-7h14M5 18h14"/>',
factory:'<path d="m13.5 8.2 2.2-2.4a5 5 0 0 1 5.9-3l-3.7 3.7.2 2.1 2.1.3 2.9-3a5.3 5.3 0 0 1-6 6l-2 2m-7.8-3-5.4 6a2.8 2.8 0 1 0 4 4l5.2-5.8M3 2l4.2 2L8 6l8.8 9 1.8.1 3.7 4-3 3-4-3.7-.2-1.9L6 8l-2-.8z"/>',
team:'<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21v-2a7 6 0 0 1 14 0v2zM5 11a3 3 0 0 1 0-6m14 0a3 3 0 0 1 0 6M2 19H.8a5 5 0 0 1 4.4-5m13.6 0a5 5 0 0 1 4.4 5H22"/>',
cash:'<ellipse cx="12" cy="5" rx="9" ry="3.3"/><path d="M3 5v13.5c0 4.5 18 4.5 18 0V5M3 9.5c0 4.5 18 4.5 18 0M3 14c0 4.5 18 4.5 18 0"/>',
sound:'<path d="M11 3 5.5 8H2v8h3.5l5.5 5zm4 5q4 4 0 8m3.5-11q7 7 0 14"/>',
mute:'<path d="M11 3 5.5 8H2v8h3.5l5.5 5zm5 6 6 6m0-6-6 6"/>',
settings:'<path d="m9.4 4 .7-2h3.8l.7 2 2.1 1.1 2.4-.4 2 3.3-1.6 2.2v3.4l1.6 2.2-2 3.3-2.4-.4-2.1 1.2-.7 2h-3.8l-.7-2-2.1-1.2-2.4.4-2-3.3 1.6-2.2v-3.4L2.9 8l2-3.3 2.4.4z"/><circle cx="12" cy="12" r="3.6"/>',
edit:'<path d="M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M10 14l.5-3 9-9a1.7 1.7 0 0 1 2.5 2.5l-9 9zM17 5l2 2"/>',
close:'<path d="m5 5 14 14M19 5 5 19"/>',
check:'<path d="m4 12 5 5L20 6"/>',
pause:'<path fill="currentColor" d="M5 4h4v16H5zm10 0h4v16h-4z"/>',
camera:'<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',
stopwatch:'<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 1v3m0 8 3-4m4-2 1-2"/>',
left:'<path d="M16 5 8 12l8 7" stroke-width="3.2"/>',
right:'<path d="m8 5 8 7-8 7" stroke-width="3.2"/>',
trophy:'<path d="M6 3h12v4q0 9-6 9T6 7zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10"/>',
}
export const icon=(key)=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${marks[key]}</svg>`
export const money=n=>'$'+n.toLocaleString('en-US')
export const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const timer=s=>s?Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0'):'–:––.––'
export function short(t){return ({oval:'Daytona',daytona:'Daytona Road',silverstone:'Silverstone',brands:'Brands Hatch',suzuka:'Suzuka'})[t.id]}
export function nation(t){
 if(t.id==='suzuka')return '<span class="nation jp" aria-label="Japan"></span>'
 if(['oval','daytona'].includes(t.id))return '<span class="nation us" aria-label="United States"></span>'
 return '<span class="nation uk" aria-label="Great Britain"></span>'
}
export const emblem=`<svg viewBox="0 0 288 37" class="wordmark" role="img" aria-label="Aftershift"><g fill="var(--flare)" transform="translate(16 1) skewX(-24)"><path d="M0 0h8v34H0zM12 0h8v34h-8zM24 0h8v34h-8z"/></g><g transform="translate(55 1) skewX(-14)" fill="currentColor"><path d="M-2 33 9 2H23L29 33H19L18 27H10L8 33ZM12 20H17L15.6 9Z" fill-rule="evenodd"/><path d="M31 33V2H51V9H40V14H50V21H40V33ZM52 2H74V10H67.5V33H58.5V10H52ZM76 2H96V9H85V14H95V21H85V26H96V33H76Z"/>
 <path fill-rule="evenodd" d="M98 2H113Q122 2 122 10V13Q122 18 117 19L122 33H112L108 22H107V33H98ZM107 9V15H111Q113 15 113 12Q113 9 111 9Z"/>
 <path d="M124 23H133Q133 27 136 27Q139 27 139 24Q139 22 132 20Q124 17 124 11Q124 1 136 1Q148 1 148 11H139Q139 8 136 8Q133 8 133 10Q133 12 140 14Q148 17 148 24Q148 34 136 34Q124 34 124 23ZM150 2H159V14H165V2H174V33H165V21H159V33H150ZM177 2H186V33H177ZM189 2H209V9H198V14H208V21H198V33H189ZM210 2H232V10H225.5V33H216.5V10H210Z" /></g></svg>`
export const sideCar=`<svg class="side" viewBox="0 0 112 32" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 25 6 16 14 12 36 9Q47 1 64 2L92 8l13 1 3 5-3 10H97a9 9 0 0 0-18 0H34a9 9 0 0 0-18 0L1 26ZM41 9 54 4h12l16 6ZM61 4l-1 6M34 22l33-6 7-4-5 7M6 16l13-3-5 4H6m96-8-1-4m-9-1h18"/><circle cx="25" cy="24" r="6.5"/><circle cx="88" cy="24" r="6.5"/></svg>`
export function mapData(t){
 const x=t.map.map(p=>p[0]),z=t.map.map(p=>p[1])
 const bounds=[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]
 const [l,b,r,h]=bounds, view=[l-80,b-80,r-l+160,h-b+160]
 return {view,points:t.map.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ')}
}
export function outline(t){const {view,points}=mapData(t)
 return `<svg class="outline ${t.id}" viewBox="${view.join(' ')}" fill="none" aria-hidden="true"><polygon stroke-linejoin="round" stroke="currentColor" stroke-width="${Math.max(view[2],view[3])*.033}" points="${points}"/></svg>`
}
export const btn=(act,txt,cl='',extra='')=>`<button type="button" data-act="${act}" class="${cl}" ${extra}>${txt}</button>`
export const primary=(act,txt,symbol='',extra='')=>btn(act,(symbol?icon(symbol):'')+txt,'primary',extra)
export function flagButton(act,txt){return primary(act,txt,'flag')}
export const swatches=(list,selected,action)=>`<div class="swatches">${list.map((c,i)=>btn(action+':'+i,c===selected?icon('check'):'','swatch',`style="background:${c}" aria-label="Paint ${c}" aria-pressed="${c===selected}"`)).join('')}</div>`
export const stats=(car,units)=>`<div class="stats">${[['Top speed',units==='mph'?car.top+' mph':Math.round(car.top*1.609344)+' km/h',car.top/2.5],['0–60 mph',car.accel.toFixed(1)+' s',Math.min(100,116-car.accel*10)],['Grip',car.grip+'/100',car.grip],['Brakes',car.brakes+'/100',car.brakes]].map(([name,value,p])=>`<div><small>${name}</small><b>${value}</b><div class="bar" style="--n:${p}%"></div></div>`).join('')}</div>`

