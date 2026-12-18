import {poster,mountCar,trackList,panorama,distance} from './poster.js'
import {openPlayers} from './players.js'
import {pilotEditor,badge} from './pilot.js'
import {workshop} from './workshop.js'
import {paint,drivers,defaultSave,current,recruit,entries,newCup,standings,complete,points} from './league.js'
import {tracks} from './tracks.js'
import {icon,money,safe,timer,short,emblem,outline,btn,primary,flagButton,swatches} from './ui.js'
import {Sound} from './sound.js'
const $=q=>document.querySelector(q)
const main=$('#content'),head=$('#header'),dialog=$('#dialog'),game=$('#game'),drive=$('#drive')
const sound=new Sound(),players=openPlayers()
const temporaryWarning='Storage unavailable. Progress lasts only in this tab.'
let messageTimer
function toast(msg){
 const t=$('#toast')
 clearTimeout(messageTimer)
 t.textContent=players.persistent||msg===temporaryWarning?msg:msg+' · '+temporaryWarning
 t.className='show'
 messageTimer=setTimeout(()=>{t.className='';t.textContent=''},2900)
}
function save(){
 if(players.save())return
 if(players.changed())queueMicrotask(checkOtherTab)
 else toast(temporaryWarning)
}
function checkOtherTab(){
 if(players.choose||!players.changed()||locked)return
 if(live&&!live.finished)return
 modal('Save changed','<p>This player’s progress changed in another tab. Reload the latest save before continuing. Unsaved changes here will be lost.</p>'+primary('reload','Reload save'),'changed')
}
window.addEventListener('storage',()=>{
 if(dialog.open&&dialog.dataset.screen==='players')playerMenu()
 else if(!dialog.open)checkOtherTab()
})
let page='race',mode,live,teamColor,locked=false
let trial,trialCar,trialCourse
let p,shop,pilot,editors
function loadPlayer(){
 // Drop the previous player's unsaved drafts, editors and event listeners together.
 if(editors){
  leaveView()
  editors.abort()
  sound.stop()
  close()
 }
 p=players.player
 sound.enabled=p.options.audio
 mode=p.franchise?.round<5?'franchise':p.series?.round<5?'series':'quick'
 trial=trialCar=trialCourse=null
 teamColor=paint[0]
 editors=new AbortController()
 const common={p,main,goPage,save,toast,signal:editors.signal}
 shop=workshop({...common,modal,close,testDrive,sound})
 pilot=pilotEditor({...common,canRename:name=>players.available(name,players.id)})
 goPage('race')
}
const actNames={quick:'Quick Race',series:'Series',franchise:'Franchise'}
const currentCup=()=>mode==='quick'?null:p[mode]
const inCup=()=>currentCup()?.round<5
const courseIndex=()=>inCup()?currentCup().schedule[currentCup().round]:p.track
const heading=(name)=>`<h1><i class="slashes"></i>${safe(name)}</h1>`
const segment=(action,items,value)=>`<div class="segments">${items.map(([k,t])=>btn(action+':'+k,t,String(k)===String(value)?'selected':'',`aria-pressed="${String(k)===String(value)}"`)).join('')}</div>`
function header(){
 head.innerHTML=btn('page:race',emblem,'brand','aria-label="Aftershift home"')+
 '<nav>'+['race','garage','factory','pilot','team'].map(pg=>btn('page:'+pg,'<span>'+(pg==='pilot'?'driver':pg)+'</span>',(page===pg||(page==='cup'&&pg==='race'))?'active':'')).join('')+'</nav>'+
 `<div class="tools">${btn('players',badge(p.driver,'header')+
  `<span><b>${safe(p.driver.name)}</b><strong>${money(p.money)}</strong></span><i></i>`,
  'playerButton',`aria-label="Switch player, ${safe(p.driver.name)}, ${money(p.money)}" title="Switch player"`)}
  ${btn('sound',icon(p.options.audio?'sound':'mute'),'iconbtn',`aria-label="${p.options.audio?'Mute':'Enable'} sound"`)}${btn('settings',icon('settings'),'iconbtn','aria-label="Settings"')}</div>`
}
function modal(title,body,name=''){
 dialog.dataset.screen=name
 dialog.innerHTML=`<div class="modal-title"><h2 id="dialogtitle">${safe(title)}</h2>${players.choose||name==='changed'?'':btn('close',icon('close'),'iconbtn','aria-label="Close"')}</div><div class="modal-body">${body}</div>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function confirmAction(title,body,act,text){modal(title,`<p>${body}</p><div class="actions">${btn('close','Cancel','secondary')}${primary(act,text)}</div>`)}
function close(){if(!players.choose&&dialog.dataset.screen!=='changed')dialog.close()}
function playerMenu(){
 const rows=players.list().map(({id,player},i)=>{
  const active=!players.choose&&id===players.id
  return btn('choose:'+id,`${badge(player.driver,'row'+i)}
   <span><b>${safe(player.driver.name)}</b><small>${player.races} ${player.races===1?'race':'races'} · ${player.wins} ${player.wins===1?'win':'wins'}</small></span>
   <span class="balance">${money(player.money)}${active?'<small>Playing</small>':''}</span>`,
   'playerRow',active?'aria-current="true"':'')
 }).join('')
 const warning=page==='pilot'||page==='factory'?' Switching discards unsaved edits.':''
 modal(players.choose?'Who’s racing?':'Switch player',
  `<p>Each player has a separate balance, garage and career on this browser.${warning}</p>
   <div class="playerList">${rows}</div>
   ${primary('addPlayer','New player','pilot')}
   <div class="footnote">${players.persistent?'Change your name and helmet in Driver.':temporaryWarning}</div>`,'players')
}
function addPlayer(){
 const starter=defaultSave()
 modal('New player',`<p>Start with ${money(starter.money)} and a ${safe(current(starter).name)}.</p>
  <form id="newPlayer">
   <label for="playerName">Player name</label>
   <input id="playerName" maxlength="20" autocomplete="off" required placeholder="Enter a nickname" aria-describedby="playerError">
   <div id="playerError" role="alert"></div>
   <div class="actions">${btn('players','Back','secondary')}<button type="submit" class="primary">Create player</button></div>
  </form>`,'newPlayer')
 const field=$('#playerName')
 field.oninput=()=>{$('#playerError').textContent=''}
 field.focus()
}
dialog.addEventListener('submit',e=>{
 if(e.target.id!=='newPlayer')return
 e.preventDefault()
 const field=$('#playerName')
 if(!players.create(field.value)){
  $('#playerError').textContent=field.value.trim()?'That name is taken. Choose another.':'Enter a player name.'
  field.focus()
  return
 }
 loadPlayer()
 toast('Welcome, '+p.driver.name)
})
dialog.addEventListener('cancel',e=>{
 if(dialog.dataset.screen==='changed')e.preventDefault()
 if(players.choose){
  e.preventDefault()
  if(dialog.dataset.screen==='newPlayer')playerMenu()
 }
})
function raceMenu(){
 const index=courseIndex(),t=tracks[index],cup=currentCup(),fixed=inCup(),car=current(p)
 const text=mode==='quick'?'Start Race':mode==='franchise'&&!p.team?'Create Team':mode==='franchise'&&!p.team.active?'Recruit Driver':fixed?'Round '+(cup.round+1)+' of 5':cup?'View Results':mode==='series'?'Set Up Series':'Start Season'
 const setup=fixed?cup:p
 const prior=main.querySelector('.fold')?.dataset.track
 main.innerHTML=poster({t,car,units:p.options.units,fixed,mode,labels:actNames,laps:setup.laps,level:setup.difficulty,text,record:p.best[t.id]})
 const hero=$('.keyart')
 if(prior===t.id)main.querySelector('.fold').classList.add('still')
 mountCar(hero,car,p.driver)
 const fold=main.querySelector('.fold')
 let x,y
 fold.onpointerdown=e=>{x=e.clientX;y=e.clientY}
 fold.onpointerup=e=>{
  if(e.pointerType==='mouse'||fixed||x==null||Math.abs(e.clientY-y)>55||Math.abs(e.clientX-x)<72)return
  fold.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation()},{capture:true,once:true})
  rotate(e.clientX>x?'left':'right')
 }
}
function rotate(direction){
 if(page!=='race'||inCup())return
 p.track=(p.track+tracks.length+(direction==='left'?-1:1))%tracks.length
 save();raceMenu()
 const b=main.querySelector('.turn.'+direction)
 if(b&&document.body.matches(':focus-within'))b.focus({preventScroll:true})
}
function courses(){
 modal('Circuit select',trackList(tracks,p.options.units,courseIndex(),p.best),'tracks')
}
function laps(){modal('Race length',segment('lap', [1,2,3,5,10].map(i=>[i,i]),p.laps)+'<p>Choose the number of laps per race. Longer races pay more.</p>')}
function difficulty(){modal('Difficulty',segment('level',[['easy','Easy'],['normal','Normal'],['hard','Hard']],p.difficulty)+'<p>Easy slows the field and pays 80% of the normal purse. Hard raises rival pace and pays 150%.</p>')}
function settings(){
 const opt=p.options
 const s=(label,id,choices=[[true,'On'],[false,'Off']])=>`<div class="setting"><b>${label}</b>${segment('option:'+id,choices,opt[id])}</div>`
 modal('Settings',btn('players',icon('team')+'Switch player','secondary')+
 s('Steering assist','assist')+s('Auto throttle','auto')+s('Camera','hood',[[false,'Chase'],[true,'Hood']])+s('Speed','units',[['mph','MPH'],['km/h','KM/H']])+s('Graphics','detail',[['auto','Auto'],['low','Low'],['high','High']])+s('Sound','audio')+
 '<p>Hold the left or right control to steer. Brake for turns and get close behind a rival to slipstream. Steering assist helps you follow the bends. Switching off auto throttle adds a gas pedal.</p><p>Keyboard controls are A/D or ←/→ to steer, S/↓ or Space to brake and W/↑ for gas. C changes camera and Esc pauses.</p>'+
 `<div class="footnote">${p.races} starts · ${p.wins} wins · ${p.titles} titles<br>${players.persistent?'Progress saves on this browser.':temporaryWarning}</div>`,'settings')
}
function team(){
 const t=p.team,d=drivers.find(d=>d.id===t?.active)
 if(!t){
 main.innerHTML=`<section class="single">${heading('Create team')}<p>Enter a five-round team championship. You drive one car and recruit a teammate to race the other.</p><label>Team name<input id="teamName" maxlength="24" value="Aftershift Racing"></label><label>Team color</label>${swatches(paint.slice(0,9),teamColor,'teamPaint')}<div class="actions">${primary('create','Create team','team')}</div></section>`
 return
 }
 const roster=drivers.map(o=>{const signed=t.roster.includes(o.id)
 return btn('hire:'+o.id,`<i class="driver" style="--d:${o.color}">${o.name.split(' ').map(w=>w[0]).join('')}</i><div><b>${o.name}</b><span>Skill ${o.skill} / 100</span></div><strong>${o.id===t.active?'Racing':signed?'Select':money(o.price)}</strong>`,'row'+(o.id===t.active?' selected':''))}).join('')
 main.innerHTML=`<section class="teamPage"><div>${heading(t.name)}
 <div class="teamline" style="border-color:${t.color}">${t.starts} starts · ${t.titles} team titles</div>
 <p>${d?safe(d.name)+' is your teammate. You both earn race points and prize money. You can switch drivers between rounds.':'Sign your first teammate for a one-time fee. More skilled drivers corner faster and can earn more points for your team.'}</p>
 ${d?flagButton('season',p.franchise?.round===5?'Season results':p.franchise?'Resume season':'Start season'):''}</div>
 <div class="list"><h2>Recruit racers</h2>${roster}</div></section>`
}
function table(rows){
 return '<div class="standings">'+rows.map((s,i)=>`<div class="${s.me?'me':''}"><strong>${i+1}</strong><span>${safe(s.name)}</span><b>${s.pts} pts</b></div>`).join('')+'</div>'
}
function cupView(){
 const c=currentCup(),final=c?.round===5,fr=mode==='franchise'
 const route=c?.schedule||tracks.map((_,i)=>(i+p.track)%5)
 const title=fr?'Team championship':'World series'
 const schedule=route.map((idx,i)=>`<div class="row ${i===(c?.round||0)?'selected':''}"><img alt="" src="${panorama(tracks[idx])}">${outline(tracks[idx])}<div><b>${short(tracks[idx])}</b><span>${tracks[idx].layout} · ${distance(tracks[idx],p.options.units)}</span></div><strong>${c?.placings[i]?'P'+c.placings[i]:'R'+(i+1)}</strong></div>`).join('')
 main.innerHTML=`<section class="teamPage cup"><div>${heading(title)}
 <p>${!c?(fr?'Race with your teammate. The team with the most combined points wins.':'Score points in five races. The driver with the most points wins.')+' Finishing positions earn 25, 18, 15, 12, 10, 8, 6 or 4 points. Wins break ties.':final?'Final standings · '+(standings(p,mode)[0].me?'Championship won!':'Champions · '+safe(standings(p,mode)[0].name)):'Round '+(c.round+1)+' of 5 · '+short(tracks[route[c.round]])}</p>
 ${c?table(standings(p,mode)):''}
 <div class="actions setup">${!c?btn('courses','First circuit','secondary')+btn('laps',p.laps+' lap'+(p.laps===1?'':'s'),'secondary')+btn('difficulty',p.difficulty,'secondary'):`<small>${c.laps} lap${c.laps===1?'':'s'} · ${c.difficulty}</small>`}${btn('page:garage',safe(current(p).name),'secondary')}</div>
 <div class="actions">${final?primary('newCup','New '+(fr?'season':'series'),'trophy'):flagButton('begin','Start round '+((c?.round||0)+1))}${c&&!final?btn('abandon','Retire','secondary'):''}</div>
 </div><div class="list"><h2>Calendar</h2>${schedule}</div></section>`
}
function leaveView(){shop.stop();pilot.stop()}
function render(){
 leaveView()
 game.className=page;game.hidden=false;drive.hidden=true;header()
 ;({race:raceMenu,garage:shop.garage,factory:shop.factory,pilot:pilot.open,team,cup:cupView})[page]()
 main.scrollTop=0
}
function goPage(next){
 if(next==='factory'&&page==='garage')shop.selectForFactory()
 page=next;render()
}
function enableAudio(){sound.enabled=p.options.audio;if(sound.enabled)sound.unlock()}
function setOption(k,v){
 p.options[k]=v==='true'?true:v==='false'?false:v
 save();enableAudio();header()
 if(k==='units'&&page==='race')raceMenu()
 if(k==='units'&&page==='cup')cupView()
}
function startingMode(){
 if(mode==='quick')start()
 else if(mode==='franchise'&&!p.team?.active)goPage('team')
 else goPage('cup')
}

function testDrive(car){
 trialCar=car
 const options=tracks.map((t,i)=>`<option value="${i}" ${(trialCourse??p.track)===i?'selected':''}>${short(t)} · ${t.layout}</option>`).join('')
 modal('Test drive',`<h3>${safe(car.name)}</h3><p>Try this setup for one free lap against seven rivals. Your balance and championship standings stay the same.</p>
 <label>Circuit<select id="testCourse">${options}</select></label>
 <div class="actions">${btn('close','Back','secondary')}${flagButton('trial','Start test')}</div>`)
}
function trialResults(race,track){
 const panel=document.createElement('div');panel.className='results'
 panel.style.setProperty('--shot',"url('"+panorama(track)+"')")
 panel.innerHTML=`<section class="single">
 ${heading('Test complete')}
 <h2>${safe(trial.car.name)}</h2>
 <p>${short(track)} · ${track.layout}<br>Position ${race.player.rank} of 8 · 1 lap</p>
 <h2 class="credit">${timer(race.player.finishTime)}</h2>
 <div class="actions">${primary('exitRace',page==='garage'?'Back to garage':'Back to factory')}${btn('restart','Test again','secondary')}</div>
 </section>`
 drive.append(panel)
}
async function start(){
 if(locked)return
 if(players.changed()){checkOtherTab();return}
 locked=true
 const c=trial||mode==='quick'?null:currentCup()||newCup(p,mode)
 if(!trial)save()
 const track=tracks[trial?.index??courseIndex()]
 leaveView()
 game.hidden=true;drive.hidden=false
 drive.innerHTML=`<div class="loading" style="--shot:url('${panorama(track)}')">${emblem}${outline(track)}<h1>${short(track)}</h1><p>${track.layout} · ${track.country}</p><p class="loadDriver">${icon("pilot")} ${safe(p.driver.name)} · #${p.driver.number}</p><div class="loadbar"></div><p>${p.options.auto?'Automatic throttle':'Manual throttle'} · ${p.options.assist?'Steering assist':'Manual steering'}</p></div>`
 try{
   const {launch}=await import('./drive.js')
   live=await launch({drive,track,trial:!!trial,entries:trial?entries(p,'quick',trial.car):entries(p,mode),laps:trial?1:c?.laps||p.laps,difficulty:c?.difficulty||p.difficulty,options:p.options,sound,save,
    onFinish:trial?trialResults:results,onExit:exitRace,onRestart:restart})
 }catch(err){
  console.error(err)
  trial=null
  render()
  modal('Race unavailable','<p>Couldn’t start the 3D renderer. Check your connection and that WebGL 2 is enabled, then reload the game.</p>'+primary('reload','Reload'))
 }finally{locked=false}
}
function exitRace(){
 live?.stop();live=null
 if(trial){trial=null;if(page==='garage')shop.restoreSelection();render();return}
 goPage(mode==='quick'?'race':'cup')
}
function restart(){live?.stop();live=null;start()}
function results(race,track){
 const r=complete(p,mode,race,track)
 save()
 const player=race.player,first=player.rank===1
 sound.finish(first||r.champ)
 const rows=race.order.map((c,i)=>`<div class="${c===player?'me':''}"><strong>${i+1}</strong><span><i class="chip" style="background:${c.entry.car.color}"></i>${safe(c.entry.name)}</span><b>${mode==='quick'?(c.finishTime?timer(c.finishTime):'+'+Math.max(1,Math.round(player.s-c.s))+' m'):'+'+points[i]+' pts'}</b></div>`).join('')
 const panel=document.createElement('div');panel.className='results'
 panel.style.setProperty('--shot',"url('"+panorama(track)+"')")
 panel.innerHTML=`<section class="teamPage"><div>
 ${heading(r.champ?'Champion':first?'Victory':'Finished P'+player.rank)}
 <p>${short(track)} · ${timer(player.finishTime)}<br>Best lap ${timer(player.bestLap)} ${r.record?' · Personal best':''}</p>
 <h2 class="credit">+ ${money(r.cash)}</h2>
 <p>${r.place?(r.final?'Final':'Current')+' standing · P'+r.place+'<br>':''}Race ${money(r.prize)}${r.teamPrize?' · Teammate '+money(r.teamPrize):''}${r.bonus?' · Bonus '+money(r.bonus):''}</p>
 <div class="actions">${mode==='quick'?flagButton('restart','Race again'):primary('exitRace',r.final?'Final standings':'Next round','trophy')}${btn('home','Race menu','secondary')}</div>
 </div><div><h2>Race results</h2><div class="standings">${rows}</div></div></section>`
 drive.append(panel)
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act]')
 if(!target||locked)return
 const [a,b,v]=target.dataset.act.split(':')
 enableAudio()
 if((!live||live.finished)&&b!=='rev')sound.click()
 switch(a){
  case 'players':playerMenu();break
  case 'addPlayer':addPlayer();break
  case 'choose':{
    const choosing=players.choose
    if(!players.select(b)){playerMenu();break}
    if(choosing||players.player!==p){loadPlayer();toast('Now racing as '+p.driver.name)}
    else close()
    break}
  case 'page':goPage(b);break
  case 'sound':setOption('audio',String(!p.options.audio));break
  case 'settings':settings();break
  case 'option':setOption(b,v);shop.refreshUnits();settings();break
  case 'close':close();break
  case 'mode':mode=b;raceMenu();if(e.detail===0)main.querySelector('[data-act="mode:'+b+'"]').focus();break
  case 'rotate':rotate(b);break
  case 'go':startingMode();break
  case 'begin':start();break
  case 'trial':
    trialCourse=Number($('#testCourse').value)
    trial={car:trialCar,index:trialCourse}
    close();start();break
  case 'courses':courses();break
  case 'laps':laps();break
  case 'difficulty':difficulty();break
  case 'track':case 'lap':case 'level':
    p[{track:'track',lap:'laps',level:'difficulty'}[a]]=a==='level'?b:Number(b)
    save();close();render();break
  case 'pilot':pilot.action(b,v,target.dataset.act.split(':')[3]);break
  case 'shop':shop.action(b,v,target.dataset.act.split(':')[3]);break
  case 'teamPaint':teamColor=paint[+b];target.parentElement.outerHTML=swatches(paint.slice(0,9),teamColor,'teamPaint');break
  case 'create':{
    let name=$('#teamName').value.trim()
    if(!name){toast('Choose a team name');$('#teamName').focus();break}
    p.team={name,color:teamColor,roster:[],active:null,starts:0,titles:0};mode='franchise';save();render();break}
  case 'hire':{
    const d=drivers.find(o=>o.id===b)
    if(p.team.roster.includes(b)){p.team.active=b;save();render();break}
    if(p.money<d.price){toast('Earn '+money(d.price-p.money)+' more to sign '+d.name);break}
    confirmAction('Recruit racer','Sign '+d.name+' for '+money(d.price)+'? This is a one-time fee. You can switch teammates between rounds.','sign:'+b,'Sign racer');break}
  case 'sign':if(recruit(p,b)){mode='franchise';save();close();render();toast('Signed '+drivers.find(d=>d.id===b).name)}break
  case 'season':mode='franchise';goPage('cup');break
  case 'abandon':confirmAction('Retire from competition','This clears your current standings. You keep your cars, racers and race winnings.','newCup','Retire');break
  case 'newCup':p[mode]=null;save();close();render();break
  case 'restart':restart();break
  case 'exitRace':exitRace();break
  case 'home':live?.stop();live=null;goPage('race');break
  case 'reload':location.reload();break
 }
})
document.addEventListener('keydown',e=>{
 if(live||locked||dialog.open)return
 if(page==='race'&&['ArrowLeft','ArrowRight'].includes(e.key)&&!inCup()){const dir=e.key==='ArrowLeft'?'left':'right';rotate(dir);main.querySelector('.turn.'+dir)?.focus()}
 if(e.key==='Escape'&&page!=='race')goPage('race')
 if(e.key==='Enter'&&page==='race'&&e.target===document.body){enableAudio();startingMode()}
})
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientY!==0){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})
loadPlayer()
if(players.choose)playerMenu()
else if(!players.persistent)toast(temporaryWarning)

