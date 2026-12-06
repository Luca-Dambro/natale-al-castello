const prefix='natale-castello:'+self.registration.scope+':';
const edition='15';
const cacheName=prefix+edition;
const files=['./','./index.html','./app.js','./ricordo.js','./surprises.js','./time.js','./style.css','./sky.js','./assets/cieli.webp','./assets/sky-masks.webp','./assets/casa-albero-360.webp','./assets/casa-camino-360.webp','./cottage.js','./cottage.css','./lakeshore.js','./assets/riva.webp','./castle.js','./castle.css','./manifest.webmanifest','./assets/castello.jpg','./assets/viaggio.jpg','./snow-page.js','./walk-controls.js','./trail-world.js','./assets/waypoints.webp','./assets/scenery.webp','./assets/bosco.webp','./assets/giardino.webp','./assets/ponte.webp','./assets/galleria.webp','./assets/albero.webp','./assets/camino.webp','./assets/touch.png','./assets/icon-192.png','./assets/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const previous=(await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==cacheName);
  await Promise.all(previous.map(key=>caches.delete(key)));
  await self.clients.claim();
  if(previous.length){
    const windows=await self.clients.matchAll({type:'window'});
    const previews=windows.filter(client=>client.url.startsWith(self.registration.scope)&&new URL(client.url).searchParams.get('edizione')===edition);
    // Navigation fetches are dispatched after this activation event finishes.
    for(const client of previews)client.navigate(client.url).catch(()=>{});
  }
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  if(req.url.startsWith(new URL('sorprese/',self.registration.scope).href))return;
  event.respondWith(caches.open(cacheName).then(async c=>{
    if(req.mode==='navigate')return (await c.match('./index.html'))||fetch(req);
    return (await c.match(req))||fetch(req);
  }));
});
