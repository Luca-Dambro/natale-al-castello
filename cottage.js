// Distances in metres. The photographic capture sits at the origin in x/z.
const tau=Math.PI*2;
const eyeHeight=1.56;
const bounds={x:3.15,z:3.6,ceiling:3.55};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

// Entries use longitude and latitude as fractions of the panoramic photograph.
// The final entry in each relief patch is its distance from the capture point.
const fittings={
  albero:{
    entranceHeading:.501,target:[.516,.454],door:[.060,.55],window:[.775,.425,.075,.145],glow:[.516,.454],
    relief:[[.511,.473,.088,.235,2.60],[.343,.616,.091,.094,2.40],[.198,.697,.077,.177,1.85],[.292,.705,.057,.102,1.77]]
  },
  camino:{
    entranceHeading:.516,target:[.590,.538],door:[.057,.55],window:[.858,.4445,.060,.1375],glow:[.490,.587],
    relief:[[.492,.545,.160,.171,2.82],[.205,.720,.099,.175,1.84],[.304,.615,.078,.103,2.35]]
  }
};
const photos=new Map();
export function preloadCottage(id) {
  if(!Object.hasOwn(fittings,id))throw new Error('Casa sconosciuta');
  if(!photos.has(id)){
    const image=new Image();
    image.decoding='async';
    image.src=new URL('./assets/casa-'+id+'-360.webp',import.meta.url).href;
    const ready=image.decode().then(()=>image).catch(error=>{photos.delete(id);throw error;});
    photos.set(id,{image,ready});
  }
  return photos.get(id).ready;
}
function longitudeDelta(a,b){return Math.abs((a-b+1.5)%1-.5);}
function roomPoint(configuration,u,v){
  const yaw=(u-.5)*tau,pitch=(.5-v)*Math.PI,cp=Math.cos(pitch);
  const x=Math.sin(yaw)*cp,y=Math.sin(pitch),z=Math.cos(yaw)*cp;
  let reach=Math.min(bounds.x/Math.abs(x),bounds.z/Math.abs(z),
    (y>0?bounds.ceiling-eyeHeight:eyeHeight)/Math.abs(y));
  for(const [cx,cy,rx,ry,distance] of configuration.relief){
    const du=longitudeDelta(u,cx)/rx,dv=(v-cy)/ry,t=du*du+dv*dv;
    if(t>=1)continue;
    const mix=clamp((1-t)/.32,0,1);
    reach-=Math.max(0,reach-distance)*mix*mix*(3-2*mix);
  }
  return {x:x*reach,y:eyeHeight+y*reach,z:z*reach};
}
function roomMesh(configuration) {
  const cols=128,rows=72,vertices=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,p=roomPoint(configuration,u,v);
    vertices.push(p.x,p.y,p.z,u,v);
    if(i<cols&&j<rows){
      const k=i+j*(cols+1);
      indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
    }
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
const vertexSource=`
attribute vec3 pos;attribute vec2 tex;
uniform vec3 eye;uniform vec2 turn,lens;
varying vec2 uv;
void main(){
  vec3 q=pos-eye;
  vec2 right=vec2(cos(turn.x),-sin(turn.x)),front=vec2(sin(turn.x),cos(turn.x));
  float f=dot(q.xz,front),z=sin(turn.y)*q.y+cos(turn.y)*f;
  gl_Position=vec4(dot(q.xz,right)*lens.x,(cos(turn.y)*q.y-sin(turn.y)*f)*lens.y,1.008*z-.09,z);
  uv=tex;
}`;
const fragmentSource=`
precision mediump float;
uniform sampler2D photo;uniform float daylight,glow;
uniform vec4 windowPane;uniform vec2 source;
varying vec2 uv;
void main(){
  vec3 c=texture2D(photo,uv).rgb;
  vec2 diff=abs(uv-windowPane.xy);
  diff.x=min(diff.x,1.-diff.x);
  vec2 glass=1.-smoothstep(windowPane.zw*.75,windowPane.zw,diff);
  float blue=smoothstep(-.02,.12,c.b-c.r);
  c*=mix(vec3(1.),mix(vec3(.20,.30,.46),vec3(1.12,1.12,1.10),daylight),glass.x*glass.y*blue);
  float warm=smoothstep(.07,.32,c.r-c.b)*max(0.,1.-length((uv-source)*vec2(9.,5.)));
  c+=vec3(.025,.013,.003)*glow*warm;
  gl_FragColor=vec4(c,1.);
}`;
function renderer(canvas,mesh,configuration,image){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,vertexSource);attach(gl.FRAGMENT_SHADER,fragmentSource);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vb=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  for(const [name,size,offset] of [['pos',3,0],['tex',2,12]]){
    const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,20,offset);
  }
  const u=Object.fromEntries(['eye','turn','lens','daylight','glow','windowPane','source'].map(k=>[k,gl.getUniformLocation(program,k)]));
  gl.uniform4fv(u.windowPane,configuration.window);gl.uniform2fv(u.source,configuration.glow);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  let material=image;
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if(image.naturalWidth>max){
    material=document.createElement('canvas');material.width=max;material.height=Math.round(max*image.naturalHeight/image.naturalWidth);
    material.getContext('2d').drawImage(image,0,0,material.width,material.height);
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,material);gl.enable(gl.DEPTH_TEST);
  return {
    paint(cam,lens,day,time){
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.16,.10,.07,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(u.eye,cam.x,cam.y,cam.z);gl.uniform2f(u.turn,cam.yaw,cam.pitch);gl.uniform2f(u.lens,...lens);
      gl.uniform1f(u.daylight,day);gl.uniform1f(u.glow,Math.sin(time*1.7)*.45+Math.sin(time*3.1)*.22);
      gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
    },
    dispose(){gl.deleteTexture(tex);gl.deleteBuffer(vb);gl.deleteBuffer(ib);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();}
  };
}

// Software fallback uses the same depth mesh, perspective-correct texture
// coordinates and z-buffer, including when the camera is away from the capture.
function softwareRenderer(canvas,mesh,configuration,image){
  const context=canvas.getContext('2d',{alpha:false});
  const source=document.createElement('canvas');
  source.width=Math.min(2048,image.naturalWidth);source.height=Math.round(source.width*image.naturalHeight/image.naturalWidth);
  const sampler=source.getContext('2d',{willReadFrequently:true});
  sampler.drawImage(image,0,0,source.width,source.height);
  const pixels=sampler.getImageData(0,0,source.width,source.height).data;
  let output,depth,graded,lastDay=-1;
  function relight(day){
    const [cx,cy,rx,ry]=configuration.window;
    graded=new Uint8ClampedArray(pixels);
    for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++){
      const i=(y*source.width+x)*4;
      const gx=clamp((1-longitudeDelta(x/source.width,cx)/rx)*4,0,1);
      const gy=clamp((1-Math.abs(y/source.height-cy)/ry)*4,0,1);
      const amount=gx*gy*clamp((pixels[i+2]-pixels[i]+5)/35,0,1);
      graded[i]=pixels[i]*(1+(.92*day-.8)*amount);
      graded[i+1]=pixels[i+1]*(1+(.82*day-.7)*amount);
      graded[i+2]=pixels[i+2]*(1+(.64*day-.54)*amount);
    }
    lastDay=day;
  }
  function drawTriangle(a,b,c,w,h){
    const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(area)<.0001)return;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-a[0],dy=y+.5-a[1];
      const wb=(dx*(c[1]-a[1])-dy*(c[0]-a[0]))/area;
      const wc=(dy*(b[0]-a[0])-dx*(b[1]-a[1]))/area;
      const wa=1-wb-wc;
      if(wa<-.00001||wb<-.00001||wc<-.00001)continue;
      const invZ=wa*a[2]+wb*b[2]+wc*c[2],index=y*w+x;
      if(invZ<depth[index])continue;
      depth[index]=invZ;
      const u=clamp((wa*a[3]+wb*b[3]+wc*c[3])/invZ,0,.999999);
      const v=clamp((wa*a[4]+wb*b[4]+wc*c[4])/invZ,0,.999999);
      const src=(Math.floor(u*source.width)+Math.floor(v*source.height)*source.width)*4;
      for(let k=0;k<3;k++)output.data[index*4+k]=graded[src+k];
      output.data[index*4+3]=255;
    }
  }
  return {paint(cam,lens,day){
    if(!context)return;
    if(lastDay<0||Math.abs(day-lastDay)>.01)relight(day);
    const w=canvas.width,h=canvas.height;
    if(!output||output.width!==w||output.height!==h){output=context.createImageData(w,h);depth=new Float32Array(w*h);}
    depth.fill(0);
    const data=mesh.vertices,transformed=[],cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
    for(let i=0;i<data.length;i+=5){
      const x=data[i]-cam.x,y=data[i+1]-cam.y,z=data[i+2]-cam.z,f=sy*x+cy*z;
      transformed.push([cy*x-sy*z,cp*y-sp*f,sp*y+cp*f,data[i+3],data[i+4]]);
    }
    const project=p=>[(1+p[0]*lens[0]/p[2])*w*.5,(1-p[1]*lens[1]/p[2])*h*.5,1/p[2],p[3]/p[2],p[4]/p[2]];
    const screen=transformed.map(p=>p[2]>=.055?project(p):null);
    for(let i=0;i<mesh.indices.length;i+=3){
      const a=mesh.indices[i],b=mesh.indices[i+1],c=mesh.indices[i+2];
      if(screen[a]&&screen[b]&&screen[c]){drawTriangle(screen[a],screen[b],screen[c],w,h);continue;}
      if(!screen[a]&&!screen[b]&&!screen[c])continue;
      let last=transformed[c];const poly=[];
      for(const index of [a,b,c]){
        const p=transformed[index];
        if((p[2]>=.055)!==(last[2]>=.055)){
          const t=(.055-last[2])/(p[2]-last[2]);poly.push(project(last.map((n,j)=>n+t*(p[j]-n))));
        }
        if(screen[index])poly.push(screen[index]); last=p;
      }
      for(let k=1;k+1<poly.length;k++)drawTriangle(poly[0],poly[k],poly[k+1],w,h);
    }
    context.putImageData(output,0,0);
  },dispose(){}};
}

export function mountCottage(container,{id,onInspect,onExit,getDaylight,isPaused,getState}) {
  if(!document.querySelector('link[data-cottage-style]')){
    const css=document.createElement('link');css.rel='stylesheet';css.dataset.cottageStyle='1';css.href=new URL('./cottage.css',import.meta.url).href;document.head.append(css);
  }
  const tree=id==='albero',configuration=fittings[id];
  const photo=photos.get(id)?.image;
  if(!photo?.naturalWidth)throw new Error('La casa deve essere caricata prima di entrare.');
  const target=roomPoint(configuration,...configuration.target);
  const door=roomPoint(configuration,...configuration.door);
  const floorDistance=p=>Math.hypot(p.x,p.z);
  const viewingPoint=p=>{
    const scale=Math.max(0,1-1.55/floorDistance(p));
    return {x:p.x*scale,z:p.z*scale};
  };
  const spot=viewingPoint(target),exitSpot=viewingPoint(door);
  const obstacles=configuration.relief.map(([u,v,rx,ry,depth])=>{
    const az=(u-.5)*tau,horizontal=depth*Math.cos((.5-v)*Math.PI);
    return {x:Math.sin(az)*horizontal,z:Math.cos(az)*horizontal,r:Math.min(.48,depth*rx*3)};
  });
  const root=document.createElement('section');root.className='cottage';
  root.setAttribute('aria-label',tree?'Interno della casa dell’albero':'Interno della casa del camino');
  root.innerHTML=`<canvas tabindex="0" aria-label="Esplora la casa. Trascina per girarti, tocca a terra per camminare. Usa le frecce o WASD sulla tastiera."></canvas>
    <header class="ct-header"><button class="ct-exit" aria-label="Torna al borgo">Esci</button><span></span></header>
    <button class="ct-marker" id="room-object"></button>
    <button class="ct-marker ct-door" hidden>Esci</button>
    <div class="ct-hud"><div class="ct-actions"><button class="ct-turn" aria-label="Guarda a sinistra">↶</button>
    <button class="ct-guide"></button><button class="ct-turn" aria-label="Guarda a destra">↷</button></div>
    <p>Trascina per guardarti intorno · Tocca il pavimento per camminare</p></div>`;
  root.querySelector('.ct-header span').textContent=tree?'La casa dell’albero':'La casa del camino';
  container.append(root);
  let canvas=root.querySelector('canvas');
  const model=roomMesh(configuration);
  let glDraw;
  try{glDraw=renderer(canvas,model,configuration,photo);}catch(error){console.warn('Interno della casa',error);}
  const hardware=Boolean(glDraw);
  // A canvas with a failed WebGL setup might already have acquired that context type.
  if(!glDraw){const fallback=canvas.cloneNode();canvas.replaceWith(fallback);canvas=fallback;glDraw=softwareRenderer(canvas,model,configuration,photo);}
  root.dataset.renderer=hardware?'webgl':'canvas';
  const cam={x:0,y:eyeHeight,z:-.32,yaw:(configuration.entranceHeading-.5)*tau,pitch:0};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guide=root.querySelector('.ct-guide'),marker=root.querySelector('#room-object'),doorMarker=root.querySelector('.ct-door');
  const day=tree?8:11,name=tree?'cuore di vetro':'mattone inciso';
  const keys=new Set(),abort=new AbortController();
  const listen=(elem,event,f)=>elem.addEventListener(event,f,{signal:abort.signal});
  let route=null,look=null,drag=null,frame=0,last=0,lastPaint=-1,dirty=true,alive=true,paused=false;
  let lastLabel='',lastState='',lens=[1,1];
  const stop=()=>{route=null;look=null;keys.clear();drag=null;};
  function resize(){
    const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;
    const ratio=hardware?Math.min(devicePixelRatio||1,1.5):Math.min(1,600/Math.max(w,h));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const fx=Math.min(1.72,1.36*h/w);lens=[fx,fx*w/h];dirty=true;
  }
  const observer=new ResizeObserver(resize);observer.observe(root);resize();
  glDraw?.paint(cam,lens,getDaylight?.()??.65,0);
  function near(){return Math.hypot(cam.x-target.x,cam.z-target.z)<1.77;}
  const free=(x,z)=>!obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.34);
  function walk(x,z) {
    const dx=x-cam.x,dz=z-cam.z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
    for(let i=0;i<steps;i++){
      const xx=clamp(cam.x+dx/steps,-2.2,2.2),zz=clamp(cam.z+dz/steps,-2.5,2.5);
      if(free(xx,cam.z))cam.x=xx;if(free(cam.x,zz))cam.z=zz;
    }
    dirty=true;
  }
  function faceToward(p){
    const dx=p.x-cam.x,dz=p.z-cam.z;look={yaw:Math.atan2(dx,dz),pitch:Math.atan2(p.y-cam.y,Math.hypot(dx,dz))};
    if(reduced){cam.yaw=look.yaw;cam.pitch=look.pitch;look=null;}dirty=true;
  }
  function guided(to,focus) {
    // Find a clear line, or walk around the armchairs from any starting point.
    const clearLine=(a,b)=>{
      const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.09);
      for(let i=1;i<=n;i++)if(!free(a.x+dx*i/n,a.z+dz*i/n))return false;
      return true;
    };
    const queue=[{x:cam.x,z:cam.z,previous:null}],seen=new Set();
    let steps;
    for(let i=0;i<queue.length&&!steps;i++){
      const point=queue[i];
      if(clearLine(point,to)){
        steps=[to];
        for(let p=point;p.previous;p=p.previous)steps.unshift(p);
        break;
      }
      for(const [dx,dz] of [[.24,0],[-.24,0],[0,.24],[0,-.24]]){
        const x=point.x+dx,z=point.z+dz,key=Math.round(x/.24)+','+Math.round(z/.24);
        if(seen.has(key)||Math.abs(x)>2.2||Math.abs(z)>2.5||!clearLine(point,{x,z}))continue;
        seen.add(key);queue.push({x,z,previous:point});
      }
    }
    if(!steps)return;
    if(reduced){for(const p of steps)walk(p.x,p.z);faceToward(focus);return;}
    route={steps,focus};look=null;
  }
  function inspect(){
    if(isPaused?.())return;
    if(near()){stop();onInspect();return;}
    guided(spot,target);
  }
  function project(p){
    const dx=p.x-cam.x,dy=p.y-cam.y,dz=p.z-cam.z,sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);
    const f=sy*dx+cy*dz,depth=sp*dy+cp*f;
    return {x:(1+(cy*dx-sy*dz)*lens[0]/depth)*.5,y:(1-(cp*dy-sp*f)*lens[1]/depth)*.5,depth};
  }
  function place(button,p){
    const v=project(p);button.hidden=v.depth<.2||v.x<.055||v.x>.945||v.y<.11||v.y>.78;
    if(!button.hidden){button.style.left=100*v.x+'%';button.style.top=100*v.y+'%';}
  }
  function ui(){
    const label=near()?'Osserva '+(tree?'il cuore di vetro':'il mattone inciso'):(tree?'Avvicinati all’albero':'Avvicinati al camino');
    if(label!==lastLabel){guide.textContent=label;lastLabel=label;}
    const state=getState?.()||'';
    if(state!==lastState||!marker.textContent){marker.textContent=String(day);marker.setAttribute('aria-label',day+' dicembre · '+name+' · '+state);marker.dataset.state=state;lastState=state;}
    place(marker,target);place(doorMarker,door);
  }
  function tapFloor(e){
    const r=canvas.getBoundingClientRect(),hx=((e.clientX-r.left)/r.width*2-1)/lens[0],vy=(1-(e.clientY-r.top)/r.height*2)/lens[1];
    const dy=vy*Math.cos(cam.pitch)+Math.sin(cam.pitch);
    if(dy>=-.05)return;
    const forward=Math.cos(cam.pitch)-vy*Math.sin(cam.pitch),distance=Math.min(8,-cam.y/dy);
    const x=cam.x+distance*(Math.sin(cam.yaw)*forward+Math.cos(cam.yaw)*hx),z=cam.z+distance*(Math.cos(cam.yaw)*forward-Math.sin(cam.yaw)*hx);
    const end={x:clamp(x,-2.2,2.2),z:clamp(z,-2.5,2.5)};
    if(reduced){walk(end.x,end.z);return;}
    route={steps:[end],focus:null};
  }
  listen(canvas,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||isPaused?.())return;stop();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
  });
  listen(canvas,'pointermove',e=>{
    if(!drag||e.pointerId!==drag.id||isPaused?.())return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.total+=Math.abs(dx)+Math.abs(dy);
    cam.yaw-=dx*.006;cam.pitch=clamp(cam.pitch+dy*.004,-1.02,1.04);dirty=true;
  });
  listen(canvas,'pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;if(drag.total<8&&!isPaused?.())tapFloor(e);drag=null;});
  listen(canvas,'pointercancel',()=>{drag=null;});
  listen(canvas,'contextmenu',e=>e.preventDefault());
  listen(root.querySelector('.ct-exit'),'click',()=>{if(!isPaused?.())onExit();});
  listen(guide,'click',inspect);listen(marker,'click',inspect);
  listen(doorMarker,'click',()=>{if(isPaused?.())return;if(Math.hypot(cam.x-door.x,cam.z-door.z)<1.85)onExit();else guided(exitSpot,door);});
  root.querySelectorAll('.ct-turn').forEach((b,i)=>listen(b,'click',()=>{if(isPaused?.())return;stop();cam.yaw+=(i?1:-1)*Math.PI/4;dirty=true;}));
  const keyCodes=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD']);
  listen(document,'keydown',e=>{
    if(isPaused?.()||document.hidden||!keyCodes.has(e.code)||e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();route=look=null;keys.add(e.code);
  });
  listen(document,'keyup',e=>keys.delete(e.code));listen(window,'blur',stop);
  function tick(now){
    if(!alive||document.hidden)return;
    const dt=Math.min(.075,(now-(last||now))/1000);last=now;
    if(isPaused?.()){if(!paused)stop();paused=true;frame=requestAnimationFrame(tick);return;}
    paused=false;
    const turn=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    const advance=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const strafe=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    if(turn){cam.yaw+=turn*1.9*dt;dirty=true;}
    if(advance||strafe)walk(cam.x+dt*2.05*(Math.sin(cam.yaw)*advance+Math.cos(cam.yaw)*strafe),cam.z+dt*2.05*(Math.cos(cam.yaw)*advance-Math.sin(cam.yaw)*strafe));
    if(route){
      const to=route.steps[0],dx=to.x-cam.x,dz=to.z-cam.z,d=Math.hypot(dx,dz);
      if(d<.08){route.steps.shift();if(!route.steps.length){if(route.focus)faceToward(route.focus);route=null;}}
      else if(dt){
        const step=Math.min(d,dt*2.35),ox=cam.x,oz=cam.z;walk(cam.x+dx*step/d,cam.z+dz*step/d);
        if(Math.hypot(cam.x-ox,cam.z-oz)<.0001)route=null;
      }
    }
    if(look){const dyaw=Math.atan2(Math.sin(look.yaw-cam.yaw),Math.cos(look.yaw-cam.yaw));
      const k=Math.min(1,dt*7);cam.yaw+=dyaw*k;cam.pitch+=(look.pitch-cam.pitch)*k;dirty=true;
      if(Math.abs(dyaw)<.004 && Math.abs(look.pitch-cam.pitch)<.004)look=null;}
    const interval=hardware?(reduced?1000:33):150;
    if((hardware&&dirty || now-lastPaint>=interval) && (hardware||dirty||lastPaint<0||now-lastPaint>=15000)){
      glDraw?.paint(cam,lens,getDaylight?.()??.65,reduced?0:(now/1000)%120);
      lastPaint=now;dirty=false;
    }
    ui();frame=requestAnimationFrame(tick);
  }
  listen(document,'visibilitychange',()=>{stop();cancelAnimationFrame(frame);last=0;if(!document.hidden)frame=requestAnimationFrame(tick);});
  ui();frame=requestAnimationFrame(tick);
  return ()=>{alive=false;cancelAnimationFrame(frame);observer.disconnect();abort.abort();glDraw?.dispose();root.remove();};
}
