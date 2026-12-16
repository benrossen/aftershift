import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {poster,trackList,panorama,garageSpecs,distance} from '../docs/js/poster.js'
import {tracks} from '../docs/js/tracks.js'
import {catalog,blueprint,manufacture} from '../docs/js/catalog.js'
const root=new URL('../docs/',import.meta.url)
const labels={quick:'Quick Race',series:'Series',franchise:'Franchise'}
const markup=readFileSync(new URL('index.html',root),'utf8')
assert.match(markup,/<title>Aftershift<\/title>/)
const {imports}=JSON.parse(markup.match(/<script type="importmap">([^<]+)<\/script>/)[1])
for(const [key,target] of Object.entries(imports)){
 assert.equal(new URL(key,root).pathname,new URL(target,root).pathname)
 assert.ok(existsSync(new URL(target,root)))
}
assert.equal(new Set(tracks.map(panorama)).size,4)
for(const t of tracks){
 assert.ok(existsSync(new URL(panorama(t),root)))
 const layout=tracks.indexOf(t)
 for(const units of ['mph','km/h']){
  const selection=trackList(tracks,units,layout,{[t.id]:90.4})
  assert.equal(selection.match(/aria-pressed="true"/g)?.length,1)
  assert.match(selection,/1:30.40/)
  assert.ok(selection.includes(distance(t,units)))
  for(const car of catalog){
   const state={t,car,units,mode:'quick',labels,laps:1,level:'normal',text:'Start Race'}
   const menu=poster(state)
   assert.doesNotMatch(menu,/NaN|undefined/)
   assert.ok(menu.includes(t.layout)&&menu.includes(car.variant))
   assert.ok(menu.includes(distance(t,units)))
   assert.match(menu,/rotate:right/)
   const locked=poster({...state,mode:'series',fixed:true})
   assert.doesNotMatch(locked,/rotate:|data-act="courses"/)
   assert.match(locked,/data-act="page:cup"/)
   const edited=manufacture({...blueprint(car),tune:'race',name:'<my & car>'})
   assert.match(poster({...state,car:edited}),/&lt;my &amp; car&gt;/)
   const sheet=garageSpecs(edited,units)
   assert.doesNotMatch(sheet,/NaN|undefined/)
   assert.ok(sheet.includes(car.trim)&&sheet.includes(car.hp+' hp')&&sheet.includes(edited.hp+' hp'))
  }
 }
}
console.log('Verified race posters, circuit selection, championship lock and stock sheets for all 45 car/track pairs in both unit systems.')

