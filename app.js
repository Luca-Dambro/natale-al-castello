import { apriRicordo } from './ricordo.js';
import { loadSurprise } from './surprises.js';
import { createWinterSky, mountSkyPainting } from './sky.js';
import { createLakeshore } from './lakeshore.js';
import { createWalkControls } from './walk-controls.js';
import { createTrailWorld } from './trail-world.js';
import { makeSnowPage } from './snow-page.js';
import { releasedDays, solarLight } from './time.js';

const $ = id => document.getElementById(id);
const locations = [
  ['La pigna',20,83], ['Le bacche rosse',78,78], ['Le impronte',56,66],
  ['Il ramo d’abete',83,42], ['La casetta per gli uccellini',17,25], ['La lanterna',43,32],
  ['Il fiocco del borgo',33,36], ['Il cuore di vetro',32,45,'albero'], ['La sciarpa del pupazzo',46,47],
  ['L’addobbo dorato',55,45], ['Il mattone del camino',84,45,'camino'], ['La stella',54,34],
  ['La panchina',21,65], ['Il lago ghiacciato',50,43], ['La siepe innevata',38,52],
  ['Il gazebo',17,28], ['Il vaso di rose',88,53], ['Il lampione di ferro',83,21],
  ['Il nastro sul ponte',85,75], ['Il fiocco sullo steccato',32,33], ['Il riflesso nel ruscello',92,55],
  ['La lanterna del ponte',11,33], ['La scarpetta di cristallo',85,34], ['Il portone del castello',65,36],
  ['La sorpresa di Natale',55,63]
];
const houses = {
  albero:{name:'La casa dell’albero',day:8},
  camino:{name:'La casa del camino',day:11}
};
const key = 'natale-al-castello-2026:aperte';
function readOpened() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return new Set(Array.isArray(saved) ? saved.filter(day => Number.isInteger(day) && day>=1 && day<=25) : []);
  } catch { return new Set(); }
}
let opened = readOpened(), selected = Math.max(1,releasedDays()), scene='home', cottageCleanup, castleCleanup, entering=false;
let lastDay=-1, daylight=0, mapSignature='', installEvent;
let unlockTimer, lastFocus, sheetRefresh;
const romeClock=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit'});
let skyKey='';
const sky=createWinterSky(refreshArtwork);
const paintCover=mountSkyPainting($('cover-sky'),'castello.jpg',sky,refreshArtwork);
let paintShore;
function refreshArtwork(){
  if(scene==='home')paintCover(skyKey);
  if(scene==='map')renderTrail();
  if(scene==='lake'){
    paintShore??=mountSkyPainting($('bank-sky'),'riva.webp',sky,refreshArtwork);
    paintShore(skyKey);
  }
}
function record(day) {
  if (releasedDays()<day) return false;
  for (const entry of readOpened()) opened.add(entry);
  opened.add(day);
  try { localStorage.setItem(key, JSON.stringify([...opened])); } catch {}
  refresh();
  return true;
}
function showScene(name) {
  for(const view of ['home','map','lake','room','castle']) $(view).hidden = view!==name;
  if(scene==='map' && name!=='map')walking.stop();
  if(scene==='lake' && name!=='lake')shore.stop();
  if(scene==='room' && name!=='room'){cottageCleanup?.();cottageCleanup=null;}
  scene=name;
  if(name==='home'||name==='lake')refreshArtwork();
  $('snow').hidden = name==='castle' || name==='room';
  snowActive();
}
let giftRequest;
function clearGift() {
  giftRequest?.abort();
  giftRequest=null;
  $('sheet-body').querySelector('iframe')?.remove();
}
function closeSheet() { clearGift(); if ($('sheet').open) $('sheet').close(); sheetRefresh=null; }
function sheet(kicker,title,body,buttons=[],refreshOnDay=null) {
  if(scene==='map')walking.stop();
  if(scene==='lake')shore.stop();
  clearGift();
  const d=$('sheet');
  $('sheet-kicker').textContent=kicker; $('sheet-title').textContent=title; $('sheet-body').textContent=body;
  $('sheet-actions').replaceChildren(...buttons.map(([label,action],index)=>{
    const b=document.createElement('button'); b.className=buttons.length===1?'gold':'row'; b.textContent=label;
    b.onclick=()=>{ closeSheet(); action(); };return b;
  }));
  sheetRefresh=refreshOnDay;
  if(!d.open){lastFocus=document.activeElement; d.showModal();}
}
$('dismiss').onclick=closeSheet;
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet')) {const r=$('sheet').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet();}});
$('sheet').addEventListener('close',()=>{if($('sheet').open)return; clearGift();if(lastFocus?.isConnected && lastFocus.offsetWidth)lastFocus.focus({preventScroll:true});});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
$('help').onclick=()=>sheet('WEB APP','Tienila sulla Home','Su iPhone, apri il sito in Safari e scegli Condividi › Aggiungi alla schermata Home. Su Android, apri il menu del browser e scegli Installa app o Aggiungi a schermata Home.',installEvent?[['Installa app',async()=>{await installEvent.prompt();installEvent=null;}]]:[]);
const views = [
  {end:6, title:'Il bosco', file:'bosco.webp', zoom:1.16, alt:'Un sentiero di impronte passa tra pini innevati e lanterne.'},
  {end:12, title:'Il borgo natalizio', file:'viaggio.jpg', zoom:1.67, alt:'Le case del borgo si raccolgono intorno all’abete illuminato.'},
  {end:18, title:'Il giardino', file:'giardino.webp', zoom:1.14, alt:'Un giardino d’inverno con un laghetto, rose e un gazebo.'},
  {end:23, title:'Il ponte', file:'ponte.webp', zoom:1.1, alt:'Il ponte di pietra attraversa il ruscello e conduce verso il castello.'},
  {end:24, title:'Il castello', file:'castello.jpg', zoom:1, alt:'La ghirlanda rossa sul portone numero 24 del Castello di Cenerentola.'},
  {end:25, title:'La galleria', file:'galleria.webp', zoom:1, alt:'Attraverso la vetrata ghiacciata si intravede la galleria del castello.'}
];
const viewFor = day => views.find(view => day <= view.end);
function chapter(day){return viewFor(day).title;}
function state(day){return day>lastDay?'Chiusa':opened.has(day)?'Aperta':'Da aprire';}
function pin(b,day,house=false){
  b.dataset.state=state(day);
  b.className='pin'+(house?' house door':opened.has(day)?' opened':day<=releasedDays()?' ready':'');
  const mark=document.createElement('span');
  mark.textContent=house?'⌂':String(day);
  b.replaceChildren(mark);
  b.setAttribute('aria-label',house?'Entra · '+houses[house].name:'Casella '+day+' · '+locations[day-1][0]+' · '+state(day));
}
let position=1, lane=0, world=null;
const pinNodes=new Map();
const trail=$('trail-stage');
const walking=createWalkControls({
  stage:trail,stick:$('walk-stick'),
  enabled:()=>scene==='map'&&!pageTurn.busy&&!$('sheet').open,
  onMove:(value,side)=>{
    position=value;lane=side;selected=Math.round(value);
    renderTrail();
  },
  onRest:savePosition
});
function savePosition(distance=position,side=lane){
  try{localStorage.setItem('natale-cammino-2026',JSON.stringify({distance,side}));}catch{}
}
function savedPosition(){
  try{
    const saved=JSON.parse(localStorage.getItem('natale-cammino-2026'));
    if(saved && Number.isFinite(saved.distance) && saved.distance>=1 && saved.distance<=25)
      return {distance:saved.distance,side:Number.isFinite(saved.side)?saved.side:0};
    const previous=JSON.parse(sessionStorage.getItem('natale-sentiero'));
    if(previous && Number.isInteger(previous.day) && previous.day>=1 && previous.day<=25)
      return {distance:previous.day,side:0};
  }catch{}
  return {distance:1,side:0};
}
function activateLandmark(day){
  if(pageTurn.busy || $('sheet').open)return;
  if(Math.abs(position-day)>.47){walking.approach(day);return;}
  walking.stop();
  interact(day);
}
function drawMap(){
  const [title,,,house]=locations[selected-1];
  const close=Math.abs(position-selected)<=.47;
  const signature=[selected,state(selected),close].join('-');
  if(mapSignature===signature)return;
  mapSignature=signature;
  $('map-area').textContent=chapter(selected)+' · '+selected+'/25';
  $('map-state').textContent=selected+' dic · '+state(selected);
  $('stop-name').textContent=title;
  $('inspect-stop').textContent=!close?'Avvicinati':house?'Entra in casa':selected===14?'Raggiungi la riva':selected>=24?'Entra nel castello':'Osserva la casella';
}
function renderTrail(){
  if(scene!=='map' || !world)return;
  const points=world.render(position,lane,daylight,reduced.matches);
  const visible=new Set();
  const width=trail.clientWidth,height=trail.clientHeight;
  for(const point of points){
    if(point.opacity<.17 || point.x<0 || point.x>1 || point.y<0 || point.y>1)continue;
    const day=point.day;
    if(day===25 && position<=24)continue;
    if(Math.abs(day-position)>1.3)continue;
    visible.add(day);
    let node=pinNodes.get(day);
    if(!node){
      node=document.createElement('button');
      node.onclick=()=>activateLandmark(day);
      pinNodes.set(day,node);$('trail-pins').append(node);
    }
    if(node.dataset.state!==state(day))pin(node,day,locations[day-1][3]);
    const nearby=Math.abs(position-day)<=.47;
    let label=nearby?'Osserva':'Avvicinati';
    if(nearby && locations[day-1][3])label='Entra';
    if(nearby && day===14)label='Raggiungi la riva';
    node.setAttribute('aria-label',label+' · '+locations[day-1][0]);
    node.classList.toggle('active-stop',day===selected);
    node.style.opacity=point.opacity*(nearby?1:.62);
    node.style.transform='translate3d('+Math.round(width*point.x)+'px,'+Math.round(height*point.y)+'px,0) translate(-50%,-50%)';
    node.firstElementChild.style.transform=nearby?'':'scale(.78)';
  }
  for(const [day,node] of pinNodes){
    if(!visible.has(day)){node.remove();pinNodes.delete(day);}
  }
  drawMap();
  $('map').style.setProperty('--progress',position*4+'%');
}
function showPosition(distance,side=0){
  if(!world)world=createTrailWorld($('trail-world'),{views,locations,onInvalidate:renderTrail,sky});
  showScene('map');
  walking.set(distance,side);
  savePosition(distance,side);
}
function travelError(retry){
  sheet('IL SENTIERO','Questa veduta non è caricata','Controlla la connessione e riprova.',[['Riprova',retry]]);
}
async function goPosition(distance,animate=true,direction=distance>=position?1:-1,side=0){
  if(pageTurn.busy || distance<1 || distance>25)return;
  walking.stop();
  try{
    if(animate)await pageTurn.turn(direction,()=>showPosition(distance,side));
    else showPosition(distance,side);
  }catch{travelError(()=>goPosition(distance));}
}
function goDay(day){return goPosition(day);}
function returnToPath(){return goPosition(position,true,-1,lane);}
$('begin').onclick=()=>{const saved=savedPosition();goPosition(saved.distance,true,1,saved.side);};
$('home-link').onclick=()=>{if(!pageTurn.busy)showScene('home');};
$('inspect-stop').onclick=()=>activateLandmark(selected);
function index(){
  if(pageTurn.busy)return;
  let start=1;
  const chapters=views.map(view=>{
    const days=Array.from({length:view.end-start+1},(_,i)=>start+i);
    start=view.end+1;
    return [view.title+' · '+days[0]+(days.length>1?'–'+view.end:''),()=>{
      if(days.length===1){goDay(days[0]);return;}
      sheet('IL SENTIERO',view.title,'',days.map(d=>[d+' · '+locations[d-1][0],()=>goDay(d)]));
    }];
  });
  sheet('DICEMBRE 2026','Le tappe del viaggio','',chapters);
}
$('map-index').onclick=index;
const shore=createLakeshore({
  enabled:()=>scene==='lake' && !pageTurn.busy && !$('sheet').open,
  getState:()=>state(14),inspect:()=>interact(14,true)
});
async function visitLake(){
  if(pageTurn.busy)return;
  try{
    await pageTurn.turn(1,async()=>{
      await shore.load();showScene('lake');shore.enter();
    });
  }catch{travelError(visitLake);}
}
$('leave-lake').onclick=returnToPath;
async function visitHouse(id){
  if(pageTurn.busy)return;
  const day=houses[id].day;
  try{
    await pageTurn.turn(1,async()=>{
      const {mountCottage,preloadCottage}=await import('./cottage.js');
      await preloadCottage(id);
      showScene('room');
      cottageCleanup=mountCottage($('room'),{
        id,onExit:returnToPath,onInspect:()=>{if(!pageTurn.busy && !$('sheet').open)interact(day,true);},
        getDaylight:()=>daylight,getState:()=>state(day),isPaused:()=>scene!=='room'||pageTurn.busy||$('sheet').open
      });
    });
  }catch(error){
    console.error(error);showPosition(position,lane);travelError(()=>visitHouse(id));
  }
}
function locked(day){
  sheet('CASELLA '+day,day+' dicembre','Questa casella si apre alle 00:00 del '+day+' dicembre 2026, ora italiana.',[],()=>{if(releasedDays()>=day){closeSheet();}});
}
async function enterCastle(day) {
  if(releasedDays()<24){locked(24);return;}
  if(entering||scene==='castle')return;
  entering=true;
  try{
    await pageTurn.turn(1,async()=>{
      const {mountCastle}=await import('./castle.js');
      showScene('castle');
      castleCleanup=mountCastle($('castle'),{
        canOpen25:()=>releasedDays()>=25,hasOpened25:()=>opened.has(25),
        onOpen25:()=>reveal(25,locations[24][0]),getDaylight:()=>daylight,
        onBook:()=>sheet('OLTRE IL CALENDARIO','Il libro della rosa','Hai trovato la sorpresa speciale della biblioteca.'),
        onExit:async()=>{
          await pageTurn.turn(-1,async()=>{
            showPosition(position,lane);
            castleCleanup?.();
            castleCleanup=null;
          });
        }
      });
      if(day===24 || opened.has(25))reveal(day,locations[day-1][0]);
    });
  }catch(error){
    console.error(error);
    showScene('map');
    sheet('IL CASTELLO','Il castello non si apre','Riprova a entrare.',[['Riprova',()=>enterCastle(day)]]);
  }
  finally{entering=false;}
}
async function reveal(day,title,buttons=[]) {
  if(day>releasedDays()){locked(day);return;}
  const heading='CASELLA '+day+' · '+chapter(day).toUpperCase();
  sheet(heading,title,'Cerco la tua sorpresa…',buttons);
  const request=new AbortController();
  giftRequest=request;
  try {
    const gift=await loadSurprise(day,request.signal);
    if(request.signal.aborted||!$('sheet').open)return;
    if(!gift){sheet(heading,title,'La sorpresa è ancora in preparazione.',buttons);return;}
    if(gift.includes('id="ricordo-cifrato"')){
      const packet=new DOMParser().parseFromString(gift,'text/html').getElementById('ricordo-cifrato');
      if(packet){
        apriRicordo($('sheet-body'),JSON.parse(packet.textContent),day,request.signal,()=>record(day));
        return;
      }
    }
    const frame=document.createElement('iframe');
    frame.title='Sorpresa del '+day+' dicembre';
    frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
    if(day===3){
      window.addEventListener('message',event=>{
        if(event.source!==frame.contentWindow||!frame.isConnected)return;
        const key='natale-2026:orario-03';
        try{
          if(event.data?.type==='leggi-ora-03'){
            frame.contentWindow.postMessage({type:'ora-03-salvata',time:localStorage.getItem(key)},'*');
          }else if(event.data?.type==='salva-ora-03' && typeof event.data.time==='string' && /^(22:[0-5]\d|23:00)$/.test(event.data.time)){
            localStorage.setItem(key,event.data.time);
          }
        }catch{}
      },{signal:request.signal});
    }
    if(day===11){
      const key='natale-2026:ramo-11';
      window.addEventListener('message',event=>{
        if(event.source!==frame.contentWindow||!frame.isConnected)return;
        try{
          if(event.data?.type==='leggi-ramo-11'){
            const saved=localStorage.getItem(key);
            if(['0','1','2'].includes(saved)){
              frame.contentWindow.postMessage({type:'ramo-11-salvato',branch:Number(saved)},'*');
            }
          }else if(event.data?.type==='salva-ramo-11' && [0,1,2].includes(event.data.branch)){
            localStorage.setItem(key,String(event.data.branch));
          }
        }catch{}
      },{signal:request.signal});
    }
    frame.srcdoc=gift;
    $('sheet-body').replaceChildren(frame);
    record(day);
  } catch {
    if(request.signal.aborted||!$('sheet').open)return;
    sheet(heading,title,'Per caricare questa sorpresa serve una connessione.',[['Riprova',()=>reveal(day,title,buttons)],...buttons]);
  }
}
function interact(day,inside=false){
  if(day>=24){if(day===25 && releasedDays()<25){locked(25);return;}enterCastle(day);return;}
  const [name,,,house]=locations[day-1];
  if(house&&!inside){visitHouse(house);return;}
  if(day===14&&!inside){visitLake();return;}
  if(day>releasedDays()){locked(day);return;}
  const title=day===14?'Lo scrigno sul lago':name;
  const back=house?'Torna al borgo':day===14?'Torna al giardino':'Torna al sentiero';
  reveal(day,title,[[back,()=>{if(inside)returnToPath();}]]);
}
function refresh(){
  const now=new Date(),d=releasedDays(now), changed=lastDay!==d;
  const light=solarLight(now);
  daylight=light.brightness;
  $('phase').textContent=light.phase;
  $('rome-time').textContent=romeClock.format(now);
  $('rome-time').dateTime=now.toISOString();
  const style=document.documentElement.style;
  style.setProperty('--exposure',(.47+.72*daylight).toFixed(4));
  sky.setLight(light);
  skyKey=light.altitude.toFixed(2)+'/'+light.rising;
  lastDay=d;
  $('count').textContent=[...opened].filter(day=>day<=d).length;
  refreshArtwork();
  if(scene==='lake')shore.render();
  if(changed && $('sheet').open)sheetRefresh?.();
}
function tick(){
  refresh();clearTimeout(unlockTimer);
  const now=Date.now();
  unlockTimer=setTimeout(tick,15000-now%15000+10);
}
window.addEventListener('pageshow',tick);
window.addEventListener('focus',tick);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(unlockTimer);else tick();snowActive();});
window.addEventListener('storage',e=>{if(e.key===key){opened=readOpened();refresh();}});
const snow=$('snow'), ctx=snow.getContext('2d'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const pageTurn=makeSnowPage($('snow-turn'),reduced);
const flakes=Array.from({length:65},()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*1.8,speed:.012+Math.random()*.038,offset:Math.random()*6}));
let raf=0,previous=0;
function snowFrame(t){
  raf=0;if(document.hidden||snow.hidden||!ctx)return;
  const dt=previous?Math.min(.08,(t-previous)/1000):0;previous=t;
  const w=innerWidth,h=innerHeight;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='rgba(251,250,244,.76)';
  for(const f of flakes){f.y=(f.y+f.speed*dt)%1;ctx.beginPath();ctx.arc(f.x*w+Math.sin(t/2400+f.offset)*9,f.y*h,f.r,0,2*Math.PI);ctx.fill();}
  if(!reduced.matches) raf=requestAnimationFrame(snowFrame);
}
function snowActive(){cancelAnimationFrame(raf);previous=0;if(!document.hidden&&!snow.hidden)raf=requestAnimationFrame(snowFrame);}
function resize(){const ratio=Math.min(devicePixelRatio||1,2);snow.width=innerWidth*ratio;snow.height=innerHeight*ratio;ctx?.setTransform(ratio,0,0,ratio,0,0);if(scene==='lake')shore.render();renderTrail();snowActive();}
window.addEventListener('resize',resize);reduced.addEventListener('change',snowActive);resize();tick();
if('serviceWorker' in navigator && window.isSecureContext)navigator.serviceWorker.register('./sw.js').catch(console.error);
