const decoder=new TextDecoder();
function bytes(text){return Uint8Array.from(atob(text),c=>c.charCodeAt(0))}
async function keyStore(mode,key){
  const db=await new Promise((ok,no)=>{
    const req=indexedDB.open('natale-chiave',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('chiavi');
    req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
  });
  try{return await new Promise((ok,no)=>{
    const tx=db.transaction('chiavi',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('chiavi');
    const req=mode==='get'?store.get('ricordi'):mode==='forget'?store.delete('ricordi'):store.put(key,'ricordi');
    tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error);
  })}finally{db.close()}
}
export function apriRicordo(root,packet,day,signal,opened){
  root.innerHTML=`<style>.ornament{display:block;margin:20px auto;text-align:center;background:none;border:0;color:#ffe7c0;font:italic 18px Georgia}.ornament span{display:grid;place-items:center;margin:10px auto;width:90px;height:90px;border-radius:50%;border:2px solid #e8c99a;background:radial-gradient(circle at 30% 23%,#fff5cf,#9f4054 28%,#581830 78%);font-size:36px}.memory input[type=password]{width:100%;padding:12px;margin:6px 0}.memory label{display:block;margin-bottom:12px}.memory img,.memory audio{width:100%;margin:8px 0}.memory img{border-radius:8px}</style>
  <div class="memory"><button class="ornament"><span aria-hidden="true">✧</span>Tocca la pallina</button><form hidden><label>La nostra frase segreta<input type="password" required autocomplete="off"></label><label><input type="checkbox"> Ricordami su questo iPhone</label><button class="gold">Apri il ricordo</button></form><p role="status"></p><section hidden><img alt="Il nostro ricordo"><audio controls></audio><button class="row" hidden>Dimentica la chiave</button></section></div>`;
  const q=s=>root.querySelector(s),form=q('form'),password=q('[type=password]'),remember=q('[type=checkbox]'),status=q('[role=status]'),section=q('section'),forget=q('section button');
  const urls=[];signal.addEventListener('abort',()=>{section.querySelector('audio').pause();urls.forEach(u=>URL.revokeObjectURL(u));section.parentElement?.remove()},{once:true});
  async function unlock(base,stored){
    if(packet.v!==1||packet.day!==day)throw Error();
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(packet.salt),iterations:600000},base,{name:'AES-GCM',length:256},false,['decrypt']);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(packet.iv),additionalData:new TextEncoder().encode('natale-2026/'+day)},key,bytes(packet.data));
    const n=new DataView(plain).getUint32(0),meta=JSON.parse(decoder.decode(plain.slice(4,4+n))),start=4+n;
    if(!['image/jpeg','image/webp','image/png'].includes(meta.photo)||!['audio/mp4','audio/mpeg','audio/wav','audio/ogg','audio/aac'].includes(meta.audio)||!Number.isInteger(meta.size)||meta.size<=0||start+meta.size>=plain.byteLength)throw Error();
    if(signal.aborted)return;
    let saved=stored;
    if(remember.checked&&!stored){try{await keyStore('put',base);saved=true}catch{status.textContent='Questo browser non può ricordare la chiave.'}}
    if(signal.aborted)return;
    for(const [tag,data,type] of [['img',plain.slice(start,start+meta.size),meta.photo],['audio',plain.slice(start+meta.size),meta.audio]]){
      const url=URL.createObjectURL(new Blob([data],{type}));urls.push(url);q(tag).src=url;
    }
    password.value='';form.hidden=true;section.hidden=false;forget.hidden=!saved;opened();
  }
  q('.ornament').onclick=async e=>{
    e.currentTarget.hidden=true;e.currentTarget.style.display='none';
    try{const base=await keyStore('get');if(base){await unlock(base,true);return}}catch{}
    if(!signal.aborted){form.hidden=false;password.focus()}
  };
  form.onsubmit=async e=>{
    e.preventDefault();form.querySelector('button').disabled=true;status.textContent='';
    try{
      const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password.value.normalize('NFC')),'PBKDF2',false,['deriveKey']);
      await unlock(base,false);
    }catch{status.textContent='Frase non corretta oppure ricordo danneggiato. Riprova.'}
    finally{form.querySelector('button').disabled=false}
  };
  forget.onclick=async()=>{try{await keyStore('forget');forget.hidden=true;status.textContent='Chiave dimenticata su questo dispositivo.'}catch{status.textContent='Impossibile rimuovere la chiave. Riprova.'}};
}
