// Each grayscale cell is the silhouette of the open sky in its original painting.
const backgrounds=['castello.jpg','bosco.webp','viaggio.jpg','giardino.webp','ponte.webp','riva.webp'];

function loadImage(file) {
  const image=new Image();
  image.src=new URL('./assets/'+file,import.meta.url).href;
  return image.decode().then(()=>image);
}

export function createWinterSky(onReady) {
  const cache=new WeakMap();
  let plates, masks, loading;
  let night=0, twilight=0, morning=false;
  function load() {
    if(!loading)loading=Promise.all([loadImage('cieli.webp'),loadImage('sky-masks.webp')])
      .then(([sky,atlas])=>{plates=sky;masks=atlas;onReady();})
      .catch(()=>{loading=null;});
  }
  load();
  function makeLayers(image,index) {
    const w=masks.naturalWidth/3,h=masks.naturalHeight/2;
    const mask=document.createElement('canvas');mask.width=w;mask.height=h;
    const m=mask.getContext('2d',{willReadFrequently:true});
    m.drawImage(masks,index%3*w,Math.floor(index/3)*h,w,h,0,0,w,h);
    const pixels=m.getImageData(0,0,w,h);
    let lastSky=0;
    for(let y=0;y<h;y++) {
      let onRow=0;
      for(let x=0;x<w;x++) {
        const i=(y*w+x)*4,coverage=pixels.data[i];
        pixels.data[i+3]=coverage;
        if(coverage>96)onRow++;
      }
      if(onRow>w*.008)lastSky=y;
    }
    m.putImageData(pixels,0,0);
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const skyHeight=Math.min(canvas.height,Math.ceil((lastSky+3)/h*canvas.height));
    const sky=document.createElement('canvas');sky.width=canvas.width;sky.height=skyHeight;
    return {canvas,sky,mask,key:null};
  }
  function paint(image,file) {
    const index=backgrounds.indexOf(file);
    if(!plates||!masks||!image.naturalWidth||index<0)return image;
    let layers=cache.get(image);
    if(!layers){layers=makeLayers(image,index);cache.set(image,layers);}
    const key=[night,twilight,morning].join('/');
    if(layers.key===key)return layers.canvas;
    const {canvas,sky,mask}=layers;
    const c=sky.getContext('2d'),band=plates.naturalHeight/3;
    function plate(row,alpha,flipped=false) {
      if(alpha<=0)return;
      c.save();c.globalAlpha=alpha;
      if(flipped){c.translate(sky.width,0);c.scale(-1,1);}
      c.drawImage(plates,0,band*row+3,plates.naturalWidth,band-6,0,0,sky.width,sky.height);
      c.restore();
    }
    plate(0,1);
    plate(1,twilight,morning);
    plate(2,night);
    c.save();c.globalCompositeOperation='destination-in';
    c.drawImage(mask,0,0,canvas.width,canvas.height);c.restore();
    const output=canvas.getContext('2d');
    output.drawImage(image,0,0);output.drawImage(sky,0,0);
    layers.key=key;
    return canvas;
  }
  return {
    paint,
    setLight(light){
      const ramp=(lo,hi)=>{const t=Math.min(1,Math.max(0,(light.altitude-lo)/(hi-lo)));return t*t*(3-2*t);};
      night=+(1-ramp(-12,-3)).toFixed(3);
      twilight=+(1-ramp(1,16)).toFixed(3);
      morning=light.rising;
      if(!loading)load();
    }
  };
}

// The canvas uses the same object-fit and image coordinates as the underlying photo.
export function mountSkyPainting(canvas,filename,sky,onReady) {
  const original=new Image();
  let previous=null,loading=false;
  function load(){
    if(loading)return;
    loading=true;original.src=new URL('./assets/'+filename,import.meta.url).href;
    original.decode().then(onReady).catch(()=>{loading=false;});
  }
  load();
  return function redraw(key) {
    if(!original.complete||!original.naturalWidth){load();return;}
    const painted=sky.paint(original,filename);
    if(previous?.source===painted&&previous.key===key)return;
    if(canvas.width!==original.naturalWidth||canvas.height!==original.naturalHeight){
      canvas.width=original.naturalWidth;canvas.height=original.naturalHeight;
    }
    canvas.getContext('2d').drawImage(painted,0,0);
    previous={source:painted,key};
  };
}
