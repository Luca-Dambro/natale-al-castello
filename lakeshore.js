import {createWalkControls} from './walk-controls.js';

export function createLakeshore({enabled, inspect, getState}) {
  const stage=document.getElementById('bank-stage');
  const art=document.getElementById('bank-art');
  const img=document.getElementById('bank-image');
  const chest=document.getElementById('bank-chest');
  const action=document.getElementById('bank-action');
  const end=2.5;
  let distance=1,side=0;
  const atChest=()=>distance>=end-.08;
  const walk=createWalkControls({
    stage,stick:document.getElementById('bank-stick'),enabled,end,
    onMove:(d,s)=>{distance=d;side=s;render();},onRest:()=>{}
  });

  function render() {
    if(!stage.clientWidth || !img.naturalWidth)return;
    const width=stage.clientWidth,height=stage.clientHeight;
    const t=(distance-1)/(end-1);
    const scale=Math.max(width/img.naturalWidth,height/img.naturalHeight)*(1.03+t*.57);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    const cx=.49+t*.005+side*.035,cy=.66-(1-t)*Math.min(.19,.18*height/h);
    const x=Math.max(width-w,Math.min(0,width*.5-w*cx));
    const y=Math.max(height-h,Math.min(0,height*.49-h*cy));
    art.style.width=w+'px';art.style.height=h+'px';
    art.style.transform='translate3d('+x+'px,'+y+'px,0)';
    const state=getState();
    const label=atChest()?(state==='Aperta'?'Riapri lo scrigno':'Apri lo scrigno'):'Cammina fino al pontile';
    if(action.textContent!==label)action.textContent=label;
    chest.setAttribute('aria-label',label);
    chest.classList.toggle('ready',state==='Da aprire');
    chest.classList.toggle('opened',state==='Aperta');
    document.getElementById('bank-state').textContent=state;
  }
  function activate(){
    if(!enabled())return;
    if(!atChest()){walk.approach(end);return;}
    walk.stop();inspect();
  }
  chest.onclick=activate;action.onclick=activate;
  return {
    async load(){
      if(!img.getAttribute('src'))img.src='./assets/riva.webp';
      try{await img.decode();}
      catch(error){img.removeAttribute('src');throw error;}
    },
    enter(){walk.set(1);},
    stop:walk.stop,render
  };
}
