import assert from 'node:assert/strict'
import {openPlayers} from '../docs/js/players.js'
import {buyCar,catalog,complete,defaultSave,newCup,recruit} from '../docs/js/league.js'

function storage(){
 const data=new Map()
 return {
  get length(){return data.size},
  key(i){return [...data.keys()][i]??null},
  getItem(k){return data.get(k)??null},
  setItem(k,v){data.set(k,String(v))}
 }
}

// Two tabs share browser storage, but each tab has its own selected player.
const disk=storage(),tabA=storage(),tabB=storage()
const a=openPlayers(disk,tabA)
const first=a.id,starter=defaultSave(),miata=catalog.find(c=>c.id==='miata')
a.player.driver.name='Rio'
a.player.driver.number=12
a.player.options.units='km/h'
assert.ok(buyCar(a.player,miata))
assert.equal(a.save(),true)
const b=openPlayers(disk,tabB)
assert.equal(b.create('   '),false)
assert.equal(b.create('Rio'),false)
assert.equal(b.id,first)
assert.equal(b.create('Alex'),true)
assert.notEqual(b.id,first)
assert.equal(b.player.driver.name,'Alex')
for(const k of ['money','garage','car','options','team','best','series']){
 assert.deepEqual(b.player[k],starter[k])
}
assert.equal(b.create('Rio'),false)
assert.equal(b.select('unknown'),false)
assert.equal(b.player.driver.name,'Alex')

// A stale copy of the roster must never overwrite another player's purchases or winnings.
b.player.team={name:'Blue',roster:[],active:null,starts:0,titles:0}
assert.ok(recruit(b.player,'d0'))
newCup(b.player,'franchise')
assert.equal(b.save(),true)
const win=complete(a.player,'quick',{player:{rank:1,bestLap:65}},{id:'oval'})
assert.equal(a.player.money,starter.money-miata.price+win.cash)
assert.equal(a.save(),true)
for(const [tab,expected] of [[tabA,a],[tabB,b]]){
 const resumed=openPlayers(disk,tab)
 assert.equal(resumed.choose,false)
 assert.equal(resumed.id,expected.id)
 assert.deepEqual(resumed.player,expected.player)
}

const fresh=openPlayers(disk,storage())
assert.equal(fresh.choose,true)
assert.equal(fresh.list().length,2)
for(const expected of [b,a,b]){
 assert.equal(fresh.select(expected.id),true)
 assert.deepEqual(fresh.player,expected.player)
}
assert.equal(openPlayers(storage(),storage()).player.money,starter.money)

// An old save is imported once. It remains available as an unchanged backup.
for(const v of [1,2]){
 const oldDisk=storage(),session=storage(),key='apex-motorsport-v1'
 const old={...defaultSave(),v,money:42300,best:{oval:62}}
 if(v===1){old.garage=['vega'];old.car='vega';delete old.driver}
 const original=JSON.stringify(old)
 oldDisk.setItem(key,original)
 const imported=openPlayers(oldDisk,session)
 assert.equal(imported.player.money,old.money)
 assert.equal(imported.player.car,'c8')
 assert.deepEqual(imported.player.best,old.best)
 imported.player.money+=500
 assert.equal(imported.save(),true)
 const next=openPlayers(oldDisk,session)
 assert.equal(next.list().length,1)
 assert.equal(next.player.money,old.money+500)
 assert.equal(oldDisk.getItem(key),original)
}

const deny=()=>{throw new Error('Storage blocked')}
const blocked={get length(){return deny()},key:deny,getItem:deny,setItem:deny}
const temporary=openPlayers(blocked,blocked)
assert.equal(temporary.persistent,false)
assert.equal(temporary.player.money,starter.money)
assert.equal(temporary.save(),false)

// A player can win a race while another tab is waiting on the player picker.
const shared=storage(),owner=openPlayers(shared,storage())
const picker=openPlayers(shared,storage())
assert.equal(picker.choose,true)
owner.player.money=123400
assert.ok(owner.save())
assert.ok(picker.select(owner.id))
assert.equal(picker.player.money,123400)
owner.player.money+=500
assert.ok(owner.save())
picker.player.track=3
assert.ok(picker.changed())
assert.equal(picker.save(),false)
assert.equal(openPlayers(shared,storage()).player.money,123900)
assert.ok(picker.select(owner.id))
assert.equal(picker.player.money,123900)
assert.ok(!picker.changed())

// Running out of space still allows independent temporary players in this tab.
const full=storage(),local=openPlayers(full,storage())
const original=local.id
full.setItem=deny
assert.ok(local.create('Sky'))
assert.equal(local.persistent,false)
local.player.money=25000
assert.equal(local.save(),false)
const sky=local.id
assert.ok(local.select(original))
assert.equal(local.player.money,starter.money)
assert.ok(local.select(sky))
assert.equal(local.player.money,25000)
assert.equal(local.create('sky'),false)
assert.equal(local.available(' Player 1 ',sky),false)
assert.equal(local.available('Sky',sky),true)
console.log('Verified separate purses and careers, stale tab protection, legacy imports and temporary storage.')
