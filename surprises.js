// Each object requests just its own published page. A saved page survives app updates.
export async function loadSurprise(day,signal) {
  const url=new URL('./sorprese/'+String(day).padStart(2,'0')+'/index.html',import.meta.url);
  const cache=await window.caches?.open('regali-2026:'+new URL('./',import.meta.url).href).catch(()=>null);
  let html;
  try {
    const response=await fetch(url,{cache:'no-store',signal});
    if(response.status===404||response.status===410)html='';
    else {
      if(!response.ok)throw new Error('Risposta non disponibile');
      html=await response.text();
    }
    if(!html.trim()){await cache?.delete(url).catch(()=>{});return null;}
    await cache?.put(url,new Response(html)).catch(()=>{});
  } catch(error) {
    if(signal.aborted)throw error;
    const saved=await cache?.match(url);
    if(!saved)throw error;
    html=await saved.text();
  }
  const doc=new DOMParser().parseFromString(html,'text/html');
  const base=doc.createElement('base');
  base.href=url.href;
  doc.head.prepend(base);
  return '<!doctype html>'+doc.documentElement.outerHTML;
}
