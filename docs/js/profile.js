// A career has a single driver. A car's door number remains part of its livery.
export const outfits = [
 ['Aftershift', '#ffc20a', '#141d2d', '#ffd121', '#f5c013','gold','stripe'],
 ['Scuderia', '#fc3b2b', '#c71524', '#f5f5eb', '#17191c','smoke','bolt'],
 ['Pacific', '#eff4ff', '#154fd2', '#1ee8ed', '#e4ebfa','ice','check'],
 ['Monaco', '#153831', '#125447', '#ebc684', '#151d24','gold','solid'],
 ['Violet', '#792ef3', '#352171', '#ff669d', '#7124c2','silver','bolt'],
 ['Arctic', '#f5f7fd', '#e0e4ed', '#ec3536', '#22293b','ruby','stripe']
].map(([title,helmet,suit,accent,gloves,visor,pattern])=>({title,kit:{helmet,suit,accent,gloves,visor,pattern}}))

export const patterns={stripe:'Stripes',bolt:'Lightning',solid:'Solid',check:'Checkers'}
export const visors={gold:'Gold',smoke:'Smoke',ice:'Ice',ruby:'Ruby',silver:'Silver'}
export function driverProfile(value){
 const base=outfits[0].kit
 const result={...base,name:'You',number:27}
 if(!value)return result
 if(typeof value.name==='string'&&value.name.trim())result.name=value.name.trim().slice(0,20)
 if(Number.isInteger(value.number)&&value.number>=1&&value.number<=99)result.number=value.number
 for(const field of ['helmet','suit','accent','gloves']){
  if(typeof value[field]==='string'&&/^#[0-9a-f]{6}$/i.test(value[field]))result[field]=value[field]
 }
 if(typeof value.pattern==='string'&&Object.hasOwn(patterns,value.pattern))result.pattern=value.pattern
 if(typeof value.visor==='string'&&Object.hasOwn(visors,value.visor))result.visor=value.visor
 return result
}
