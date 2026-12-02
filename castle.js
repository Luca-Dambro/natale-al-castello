// Coordinates are in metres, with +z leading from the portone to the library.
const TAU = Math.PI * 2;
const UPPER = 2.4;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const floorAt = z => clamp((z - 9) / 6, 0, 1) * UPPER;
const palette = {
  plaster: '#c9bdb4', stone: '#b5aaa7', darkStone: '#6c7184', ivory: '#dfcfb6',
  blue: '#2f4869', midnight: '#253046', gold: '#c69854', lightGold: '#edd09a',
  timber: '#5e3d37', mahogany: '#774c3c', oak: '#916749', darkWood: '#473438',
  velvet: '#803d47', carpet: '#3d5f7b', window: '#92bcdf', candle: '#ffdb8d',
};
const colors = new Map();
function rgb(value) {
  const hex = palette[value] || value;
  if (!colors.has(hex)) colors.set(hex, [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));
  return colors.get(hex);
}

function geometry() {
  const data = [];
  function face(points, color, material = 0) {
    const [a, b, c] = points;
    const u = b.map((v, i) => v - a[i]);
    const v = c.map((n, i) => n - a[i]);
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const length = Math.hypot(...n) || 1;
    const normal = n.map(k => k / length);
    const tint = rgb(color);
    for (let j = 1; j < points.length - 1; j++) {
      for (const p of [a, points[j], points[j+1]]) data.push(...p, ...normal, ...tint, material);
    }
  }
  function box(x,y,z,w,h,d,color,material=0) {
    const a=x-w/2,b=x+w/2,c=y+h,e=z-d/2,f=z+d/2;
    face([[a,y,e],[a,c,e],[b,c,e],[b,y,e]],color,material);
    face([[b,y,f],[b,c,f],[a,c,f],[a,y,f]],color,material);
    face([[a,y,f],[a,c,f],[a,c,e],[a,y,e]],color,material);
    face([[b,y,e],[b,c,e],[b,c,f],[b,y,f]],color,material);
    face([[a,c,e],[a,c,f],[b,c,f],[b,c,e]],color,material);
  }
  function round(x,y,z,r0,r1,h,color,material=0,sides=12) {
    const ring = (j,r,level) => [x+Math.cos(j*TAU/sides)*r,level,z+Math.sin(j*TAU/sides)*r];
    for(let j=0;j<sides;j++) {
      const a=ring(j,r0,y), b=ring(j+1,r0,y), c=ring(j+1,r1,y+h), d=ring(j,r1,y+h);
      face([a,d,c,b],color,material);
      if(r1>0) face([[x,y+h,z],d,c],color,material);
    }
  }
  // A local vertical plane is used for pointed arches, drapery and wall details.
  function panel(x,z,angle,outline,color,material=0) {
    face(outline.map(([u,y])=>[x+u*Math.cos(angle),y,z+u*Math.sin(angle)]),color,material);
  }
  function arch(x,y,z,angle,w,h,color,mat=0) {
    const r=w/2, shoulder=h-r;
    const path=[[-r,y],[r,y],[r,y+shoulder]];
    for(let i=1;i<=16;i++) path.push([r*Math.cos(i*Math.PI/16),y+shoulder+r*Math.sin(i*Math.PI/16)]);
    panel(x,z,angle,path,color,mat);
  }
  return {data,face,box,round,panel,arch};
}

function assembleCastle() {
  const m=geometry(), leftDoor=geometry(),rightDoor=geometry(), rose=geometry();
  const {box,round,panel,arch,face}=m;
  function floor(x,z,width,depth,y,a,b) {
    const tile=1.2;
    for(let xx=x-width/2,i=0;xx<x+width/2-.01;xx+=tile,i++) {
      for(let zz=z-depth/2,j=0;zz<z+depth/2-.01;zz+=tile,j++) {
        const x2=Math.min(xx+tile,x+width/2),z2=Math.min(zz+tile,z+depth/2);
        face([[xx,y,zz],[xx,y,z2],[x2,y,z2],[x2,y,zz]],(i+j)%2?a:b,1);
      }
    }
  }
  function railX(x,y,start,end) {
    box(x,y+.76,(start+end)/2,.11,.09,end-start+.1,'gold');
    for(let z=start;z<end+.05;z+=.5) round(x,y,z,.045,.045,.78,'lightGold',0,6);
  }
  function chandelier(z,y) {
    round(0,y,z,.022,.022,2.6,'gold',0,8);
    round(0,y-.13,z,.72,.78,.10,'gold',0,16);
    round(0,y-.40,z,.13,.68,.25,'gold');
    round(0,y-.52,z,.045,.14,.14,'lightGold');
    for(let i=0;i<8;i++) {
      const x=Math.cos(i*Math.PI/4)*.73,zz=z+Math.sin(i*Math.PI/4)*.73;
      round(x,y-.06,zz,.06,.055,.21,'ivory');
      round(x,y+.14,zz,.047,.009,.12,'candle',4,7);
    }
  }
  function sideWindow(x,y,z,w,h) {
    const inward=x<0?1:-1;
    arch(x,y-.08,z,Math.PI/2,w+.32,h+.26,'lightGold');
    arch(x+inward*.025,y,z,Math.PI/2,w,h,'window',3);
    box(x+inward*.05,y,z,.09,h,.065,'ivory');
    box(x+inward*.055,y+h*.51,z,.1,.065,w,'ivory');
    box(x+inward*.06,y-.14,z,.24,.15,w+.45,'ivory');
  }
  function column(x,y,z,h) {
    box(x,y,z,.64,.18,.64,'ivory');
    round(x,y+.17,z,.29,.21,.27,'stone');
    round(x,y+.44,z,.21,.18,h-.82,'ivory',1,10);
    round(x,y+h-.38,z,.2,.33,.22,'gold',0,10);
    box(x,y+h-.16,z,.66,.16,.66,'ivory');
  }
  function lamp(x,y,z) {
    round(x,y,z,.24,.17,.12,'gold');
    round(x,y+.1,z,.09,.065,1.25,'gold');
    round(x,y+1.35,z,.24,.16,.2,'gold');
    round(x,y+1.55,z,.17,.14,.34,'candle',4,8);
    round(x,y+1.89,z,.23,.02,.19,'gold',0,8);
  }
  function drape(x,z,y,h,w) {
    for(let i=0;i<6;i++) {
      const start=-w/2+w*i/6, end=start+w/6;
      panel(x,z-i%2*.015,0,[[start,y+.15*Math.sin(i*.7)],[end,y+.15*Math.sin((i+1)*.7)],[end,y+h],[start,y+h]],i%2?'#344d72':'#48678a');
    }
    box(x,y+h,z,w+.16,.08,.1,'gold');
  }

  floor(0,7.5,10,15,0,'#bec0bf','#9fa7ae');
  box(0,0,4.5,2.4,.025,9,'carpet');
  for(const sign of [-1,1]) {
    box(sign*1.12,.026,4.5,.055,.009,9,'lightGold');
    box(sign*5.08,0,7.5,.2,7.7,15,'plaster',1);
    box(sign*4.94,0,7.5,.13,1.15,15,'blue');
    box(sign*4.91,1.12,7.5,.19,.12,15,'lightGold');
    box(sign*4.91,6.48,7.5,.23,.17,15,'ivory');
    for(const z of [2.6,7.1,11.7]) sideWindow(sign*4.97,1.65,z,2.5,4.4);
    for(const z of [.5,4.9,9.4,14.4]) column(sign*4.53,0,z,6.65);
    for(const z of [3.4,8.2]) lamp(sign*3.85,0,z);
  }
  box(0,7.42,7.5,10.2,.2,15,'blue');
  box(0,0,-.12,10,7.65,.22,'stone',1);
  arch(0,.02,.02,0,3.25,5.38,'gold');
  arch(0,.03,.055,0,2.95,5.2,'window',3);
  box(0,0,.08,.10,5.15,.12,'gold');
  for(const z of [3.8,10.5]) chandelier(z,5.58);
  for(let i=0;i<16;i++) {
    const z=9+(i+.5)*6/16,h=(i+1)*UPPER/16;
    box(0,0,z,4.65,h,6/16+.005,'ivory',1);
    box(0,h+.004,z,2.45,.015,6/16,'carpet');
    for(const s of [-1,1]) {
      box(s*1.15,h+.02,z,.05,.005,6/16,'lightGold');
      if(i%2===0) round(s*2.25,h,z,.08,.07,.74,'lightGold',0,8);
      box(s*2.25,h+.72,z,.14,.1,6/16+.02,'gold');
    }
  }
  // The rising stairs finish at the open gallery. A central opening leaves its wall passable.
  for(const s of [-1,1]) {
    box(s*3.7,0,14.98,2.6,7.45,.18,'blue');
    drape(s*3.77,14.83,2.83,3.8,1.8);
    column(s*2.50,UPPER,15,4.7);
  }
  floor(0,19,10,8,UPPER,'#aaa7ac','#bab7b6');
  box(0,UPPER+.002,19,2.45,.014,8,'carpet');
  for(const s of [-1,1]) {
    box(s*4.98,UPPER,19,.15,5.1,8,'blue');
    box(s*4.85,UPPER+.67,19,.12,.1,8,'lightGold');
    sideWindow(s*4.88,UPPER+1.13,17.9,2.45,3.4);
    sideWindow(s*4.88,UPPER+1.13,21.2,2,3.4);
    box(s*1.15,UPPER+.018,19,.05,.008,8,'lightGold');
  }
  box(0,7.45,19,10,.2,8,'midnight');
  chandelier(19,6.2);
  // The number 25 belongs to a crystal slipper on its own plinth.
  round(-2.05,UPPER,19.1,.57,.47,.19,'darkWood');
  round(-2.05,UPPER+.19,19.1,.38,.35,.66,'ivory',1,10);
  round(-2.05,UPPER+.85,19.1,.48,.56,.14,'gold');
  box(-2.05,UPPER+1.01,19.1,.73,.12,.30,'#a6d6e5');
  box(-2.36,UPPER+1.12,19.1,.12,.24,.27,'#bfe8f4');
  round(-1.78,UPPER+1.1,19.1,.15,.065,.08,'#c8edff');
  // Wall with a recessed double door and animated leaves.
  box(-3.13,UPPER,23,3.74,5.15,.28,'mahogany',2);
  box(3.13,UPPER,23,3.74,5.15,.28,'mahogany',2);
  box(0,UPPER+3.3,23,2.56,1.85,.28,'mahogany',2);
  for(const s of [-1,1]) {
    box(s*1.36,UPPER,22.81,.18,3.56,.20,'gold');
    for(const x of [2.35,4.25]) box(s*x,UPPER+.15,22.82,.10,4.55,.08,'gold');
  }
  box(0,UPPER+3.39,22.8,2.87,.15,.18,'gold');
  for (const [s,door] of [[-1,leftDoor],[1,rightDoor]]) {
    door.box(s*.62,UPPER,23,1.24,3.33,.18,'darkWood',2);
    door.box(s*.62,UPPER+.24,22.895,.91,1.0,.05,'mahogany',2);
    door.box(s*.62,UPPER+1.47,22.895,.91,1.55,.05,'mahogany',2);
    door.box(s*.17,UPPER+1.34,22.81,.10,.12,.16,'gold');
  }

  // The library has two levels of bookcases, a balustrade and a far window.
  // The golden rose is attached to the right-hand leaf only after the 25th discovery.
  const petals=[];
  for(let i=0;i<60;i++) {
    const a=i*TAU/60,r=.105+.042*Math.cos(a*5);
    petals.push([Math.sin(a)*r,UPPER+1.49+Math.cos(a)*r]);
  }
  for(let i=0;i<petals.length;i++) {
    rose.panel(.17,22.70,0,[[0,UPPER+1.49],petals[i],petals[(i+1)%petals.length]],i%12<6?'gold':'lightGold',4);
  }
  rose.panel(.17,22.71,0,[[0,UPPER+1.25],[.012,UPPER+1.46],[.08,UPPER+1.39],[.035,UPPER+1.34]],'lightGold');

  floor(0,29,12,12,UPPER,'#906e52','#a47e59');
  box(0,UPPER+.012,29,3.35,.025,10.2,'velvet');
  for(const s of [-1,1]) {
    box(s*1.57,UPPER+.04,29,.06,.01,10,'gold');
    box(s*5.97,UPPER,29,.17,6.9,12,'darkWood',2);
    box(s*4.99,UPPER+3.15,29,1.98,.19,11.95,'mahogany',2);
    railX(s*4.05,UPPER+3.34,23.1,34.9);
  }
  box(0,UPPER,35.08,12,6.9,.2,'mahogany',2);
  box(0,UPPER+6.93,29,12,.2,12,'midnight');
  arch(0,UPPER+.62,34.92,0,4.8,5.8,'gold');
  arch(0,UPPER+.73,34.89,0,4.53,5.55,'window',3);
  for (const x of [-1.08,0,1.08]) box(x,UPPER+.73,34.83,.075,x===0?5.55:5.15,.09,'gold');
  for (const y of [1.65,3.62]) box(0,UPPER+y,34.81,4.49,.075,.1,'gold');
  const covers=['#854745','#537285','#b4834c','#455a51','#917064','#5e667a','#715976','#446470'];
  let seed=26;
  function random(){seed=seed*16807%2147483647;return seed/2147483647;}
  for(const s of [-1,1]) for(let tier=0;tier<2;tier++) {
    const base=UPPER+tier*3.32;
    for(let row=0;row<4;row++) {
      const y=base+.12+row*.7;
      box(s*5.64,y,29,.56,.10,11.44,'oak',2);
      for(let z=23.55;z<34.55;) {
        const w=.13+random()*.15,h=.37+random()*.22;
        box(s*(5.64+random()*.025),y+.1,z+w/2,.42,h,w-.018,covers[Math.floor(random()*covers.length)]);
        z+=w;
        if(random()<.10) z+=.08;
      }
    }
    for(let z=23.32;z<35;z+=2.25) box(s*5.61,base,z,.63,3.13,.12,'mahogany',2);
  }
  // Library ladder, twin velvet armchairs, open lectern and the blue book.
  for(const z of [29.95,30.6]) box(-5.05,UPPER,z,.09,3.40,.09,'gold');
  for(let i=0;i<10;i++) box(-5.05,UPPER+.18+i*.33,30.28,.1,.065,.71,'oak',2);
  for(const s of [-1,1]) {
    const x=s*2.35;
    box(x,UPPER+.28,32.3,1.1,.36,1.06,'velvet');
    box(x,UPPER+.52,31.86,1.16,.94,.20,'velvet');
    for(const edge of [-1,1]) {
      box(x+edge*.52,UPPER+.45,32.33,.17,.38,.99,'mahogany',2);
      for(const z of [31.94,32.67]) box(x+edge*.43,UPPER,z,.12,.29,.12,'gold');
    }
  }
  round(0,UPPER,30.9,.55,.43,.17,'darkWood');
  round(0,UPPER+.14,30.9,.23,.18,.88,'oak',2);
  box(0,UPPER+1.02,30.9,1.34,.12,.76,'mahogany',2);
  box(0,UPPER+1.15,30.9,.82,.08,.57,'lightGold');
  box(0,UPPER+1.23,30.9,.85,.035,.60,'blue');
  round(0,UPPER+1.267,30.9,.09,.09,.01,'gold',0,8);
  chandelier(27,UPPER+4.79);
  for(const s of [-1,1]) lamp(s*1.65,UPPER,33.5);
  return [m,leftDoor,rightDoor,rose].map(g=>new Float32Array(g.data));
}

const vertex = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec3 aColor; attribute float aMaterial;
uniform vec3 uEye; uniform vec2 uTurn; uniform vec2 uLens; uniform vec2 uDoor;
varying vec3 vPos; varying vec3 vNormal; varying vec3 vColor; varying float vMaterial; varying float vDepth;
void main(){
  vec3 world=aPosition; vec3 normal=aNormal;
  if (abs(uDoor.y)>.0001) {
    vec2 p=world.xz-vec2(uDoor.x,23.);
    float c=cos(uDoor.y),s=sin(uDoor.y);
    world.xz=vec2(c*p.x+s*p.y,-s*p.x+c*p.y)+vec2(uDoor.x,23.);
    normal.xz=vec2(c*normal.x+s*normal.z,-s*normal.x+c*normal.z);
  }
  vec3 p=world-uEye;
  float cy=cos(uTurn.x),sy=sin(uTurn.x),cp=cos(uTurn.y),sp=sin(uTurn.y);
  float f=sy*p.x+cy*p.z, d=sp*p.y+cp*f;
  gl_Position=vec4((cy*p.x-sy*p.z)*uLens.x,(cp*p.y-sp*f)*uLens.y,1.004*d-.12,d);
  vPos=world; vNormal=normal; vColor=aColor; vMaterial=aMaterial; vDepth=d;
}`;
const fragment = `
precision mediump float;
varying vec3 vPos; varying vec3 vNormal; varying vec3 vColor; varying float vMaterial; varying float vDepth;
uniform float uDay; uniform float uTime;
void main(){
  vec3 n=normalize(vNormal);
  float flank=abs(dot(n,normalize(vec3(-.48,.84,-.22))));
  float soft=.68+flank*.25+uDay*.09;
  vec3 color=vColor*soft;
  if (vMaterial>.5 && vMaterial<1.5) {
    float marble=sin(vPos.x*6.1+vPos.z*1.9+sin(vPos.z*3.+vPos.y*6.));
    color*=.978+.022*marble;
  } else if(vMaterial>1.5 && vMaterial<2.5) {
    color*=.95+.05*sin(vPos.y*18.+sin(vPos.x*4.+vPos.z*5.));
  } else if(vMaterial>2.5 && vMaterial<3.5) {
    vec2 uv=vec2(vPos.x+vPos.z,vPos.y);
    float horizon=.48+.28*sin(uv.x*2.2)+.18*sin(uv.x*4.7);
    color=mix(vec3(.13,.22,.42),vec3(.57,.76,.86),uDay);
    float mountain=1.-smoothstep(horizon+.56,horizon+.60,fract((uv.y+.05)/6.)*2.);
    color=mix(color,mix(vec3(.30,.39,.52),vec3(.85,.87,.86),uDay),mountain*.77);
    vec2 cell=uv*6.+vec2(uTime*.11,uTime*.54);
    vec2 id=floor(cell); vec2 dust=fract(cell)-.5;
    float rand=fract(sin(dot(mod(id,100.),vec2(14.13,32.12)))*211.2);
    color+=vec3(.30)*step(.80,rand)*(1.-smoothstep(.018,.084,length(dust)));
  } else if(vMaterial>3.5) color=vColor*(1.04+.04*sin(uTime*2.+vPos.z));
  float haze=clamp(vDepth/76.,0.,.17);
  gl_FragColor=vec4(mix(color,vec3(.38,.39,.45),haze),1.);
}`;

function renderer(canvas) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
  if(!gl) return null;
  const compile=(type,source)=>{
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniforms=Object.fromEntries(['Eye','Turn','Lens','Door','Day','Time'].map(k=>[k,gl.getUniformLocation(program,'u'+k)]));
  const attrs=['aPosition','aNormal','aColor','aMaterial'].map(name=>gl.getAttribLocation(program,name));
  const meshes=assembleCastle().map(data=>{
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:data.length/10};
  });
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.17,.20,.27,1);
  for(const loc of attrs) gl.enableVertexAttribArray(loc);
  return {
    paint(cam,lens,door,roseVisible,day,t) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(uniforms.Eye,cam.x,cam.y,cam.z);
      gl.uniform2f(uniforms.Turn,cam.yaw,cam.pitch);
      gl.uniform2f(uniforms.Lens,lens[0],lens[1]);
      gl.uniform1f(uniforms.Day,day);gl.uniform1f(uniforms.Time,t);
      meshes.forEach(({buffer,count},i)=>{
        if(i===3&&!roseVisible) return;
        gl.uniform2f(uniforms.Door,i===1?-1.24:1.24,i===0?0:(i===1?-1:1)*door*1.44);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        attrs.forEach((loc,j)=>gl.vertexAttribPointer(loc,j===3?1:3,gl.FLOAT,false,40,j*12));
        gl.drawArrays(gl.TRIANGLES,0,count);
      });
    },
    dispose() {
      for(const mesh of meshes) gl.deleteBuffer(mesh.buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

const sceneText=[
  'Atrio di Cenerentola','Galleria del castello','Biblioteca della rosa'
];
const objects={
  gallery: {x:0,y:3.45,z:15.5,label:'Sali in galleria',path:[0,15.85]},
  slipper: {x:-2.05,y:3.91,z:19.1,label:'25 · La scarpetta',path:[-1.13,17.95]},
  rose:    {x:.04,y:4.0,z:22.76,label:'La porta della rosa',path:[0,21.9]},
  book:    {x:0,y:3.87,z:30.9,label:'Il libro della rosa',path:[0,29.5]},
};
const referenceLens=1/Math.tan(63*Math.PI/360);

function daylightInRome() {
  const time=new Date();
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).formatToParts(time);
  const h=Number(parts.find(v=>v.type==='hour').value)+Number(parts.find(v=>v.type==='minute').value)/60;
  return clamp(Math.min(h-7.1,17.1-h),0,1);
}

export function mountCastle(container,options) {
  const {canOpen25,hasOpened25,onOpen25,onBook,onExit}=options;
  let release=Boolean(canOpen25());
  const unlocked=()=>release&&hasOpened25();
  if(!document.querySelector('link[data-castle-style]')) {
    const css=document.createElement('link');css.rel='stylesheet';
    css.href=new URL('./castle.css',import.meta.url).href;
    css.dataset.castleStyle='yes';document.head.append(css);
  }
  const root=document.createElement('section');root.className='cc-scene';
  root.setAttribute('aria-label','Esplora il castello in prima persona');
  root.innerHTML=`<canvas tabindex="0" aria-label="Vista tridimensionale. Trascina per guardarti attorno e tocca il pavimento per camminare. Con la tastiera usa le frecce."></canvas>
    <div class="cc-label"><span class="cc-leaf" aria-hidden="true">❧</span><span class="cc-name"></span></div>
    <button type="button" class="cc-exit" aria-label="Torna al sentiero">Esci</button>
    <button type="button" class="cc-point" hidden></button>
    <div class="cc-controls"><p class="cc-info" role="status" aria-live="polite"></p><button type="button" class="cc-go"></button></div>`;
  container.appendChild(root);
  const canvas=root.querySelector('canvas'),name=root.querySelector('.cc-name'),point=root.querySelector('.cc-point');
  const info=root.querySelector('.cc-info'),go=root.querySelector('.cc-go'),exit=root.querySelector('.cc-exit');
  const cam={x:0,y:1.56,z:1.6,yaw:0,pitch:.04};
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let graphics=null;
  try{ graphics=renderer(canvas); }catch(error){console.warn('Visualizzazione del castello',error);}
  if(!graphics) root.classList.add('cc-flat');
  const abort=new AbortController(),eventOptions={signal:abort.signal};
  const listen=(el,ev,fn)=>el.addEventListener(ev,fn,eventOptions);
  let route=[],onArrival=null,desiredYaw=null,desiredPitch=null,doorOpen=false,doorAngle=0,visitedGallery=false;
  let drag=null,raf=0,last=0,day=(options.getDaylight||daylightInRome)(),dayUpdated=0,lastHint=0;
  let currentZone=-1,activeState='',currentAction='';
  const keys=new Set();
  function hint(s,manual=false) {
    if(!manual && performance.now()<lastHint) return;
    if(info.textContent!==s) info.textContent=s;
    if(manual) lastHint=performance.now()+4200;
  }
  function size() {
    const rect=root.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.6);
    canvas.width=Math.max(1,Math.round(rect.width*dpr));
    canvas.height=Math.max(1,Math.round(rect.height*dpr));
  }
  const resize=new ResizeObserver(size);resize.observe(root);size();
  // Preserve the perspective aspect ratio in portrait and landscape.
  function projection() {
    const x=Math.min(referenceLens*1.40,referenceLens*canvas.height/canvas.width);
    return [x,x*canvas.width/canvas.height];
  }
  function zone() {return cam.z>23.18?2:cam.z>14.7?1:0;}
  function stopWalking(){route=[];onArrival=null;desiredYaw=null;desiredPitch=null;}
  function setPosition(x,z) {
    z=clamp(z,.65,34.0);
    if(!doorOpen||!unlocked()) z=Math.min(z,22.25);
    let limit=z<23?4.28:4.85;
    if(z>8.87&&z<15.35) limit=2.02;
    if(z>22.38&&z<23.65) limit=.90;
    cam.x=clamp(x,-limit,limit);cam.z=z;
  }
  function moveTo(x,z,callback) {
    stopWalking();
    const points=[];
    if((cam.z<9 && z>=9)||(cam.z>9&&z<9)) points.push([0,9]);
    if((cam.z<15 && z>=15)||(cam.z>15&&z<15)) points.push([0,15]);
    if(doorOpen && ((cam.z<23&&z>=23)||(cam.z>23&&z<23))) points.push([0,23]);
    points.sort((a,b)=>z>=cam.z?a[1]-b[1]:b[1]-a[1]);
    points.push([x,z]);
    if(!graphics||reduced) {
      setPosition(x,z);cam.y=floorAt(cam.z)+1.56;cam.pitch=.02;
      if(callback) callback();update();return;
    }
    route=points;onArrival=callback;
  }
  function action() {
    if(zone()===2) return 'book';
    if(!visitedGallery && zone()===0) return 'gallery';
    return unlocked()?'rose':'slipper';
  }
  function focusObject(o) {
    desiredYaw=Math.atan2(o.x-cam.x,o.z-cam.z);
    desiredPitch=Math.atan2(o.y-cam.y,Math.hypot(o.x-cam.x,o.z-cam.z));
    if(!graphics||reduced){cam.yaw=desiredYaw;cam.pitch=desiredPitch;desiredYaw=null;desiredPitch=null;}
  }
  function activate(id){
    release=Boolean(canOpen25());
    const o=objects[id];
    const near=Math.hypot(cam.x-o.path[0],cam.z-o.path[1])<1;
    if(route.length) stopWalking();
    if(id==='gallery') {
      moveTo(...o.path,()=>{visitedGallery=true;focusObject(objects.slipper);});
      return;
    }
    if(id==='rose'&&!unlocked()){hint('La porta della rosa è ancora chiusa.',true);return;}
    if(!near) {moveTo(...o.path,()=>focusObject(o));return;}
    focusObject(o);
    if(id==='slipper'){
      if(!release) {hint('La scarpetta si apre il 25 dicembre, a mezzanotte in Italia.',true);return;}
      onOpen25();update();
    }else if(id==='rose'&&unlocked()){
      doorOpen=true;moveTo(0,24.8,()=>focusObject(objects.book));
    }else if(id==='book'&&unlocked())onBook();
  }
  function update() {
    if(!unlocked() && (doorOpen || cam.z>22.3)) {
      doorOpen=false;stopWalking();setPosition(cam.x,cam.z);
    }
    const area=zone();
    if(area>0) visitedGallery=true;
    if(area!==currentZone) {
      currentZone=area;root.dataset.room=String(area);name.textContent=sceneText[area];
    }
    const id=action(),o=objects[id],near=Math.hypot(cam.x-o.path[0],cam.z-o.path[1])<1;
    const state=id+near+release;
    if(state!==activeState) {
      activeState=state;
      currentAction=id;
      const label=id==='gallery'?o.label:id==='slipper'?(near?'Apri la casella 25':'Avvicinati alla scarpetta'):
        id==='rose'?(near?'Apri la porta della rosa':'Cerca la porta della rosa'):(near?'Apri il libro':'Raggiungi il leggio');
      go.textContent=label;point.textContent=o.label;
    }
    const help=graphics?'Trascina per guardarti intorno · Tocca a terra per camminare':'Usa i pulsanti per esplorare il castello.';
    hint(help);
    if(!graphics){point.hidden=true;return;}
    const dx=o.x-cam.x,dy=o.y-cam.y,dz=o.z-cam.z,co=Math.cos(cam.yaw),si=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
    const forward=si*dx+co*dz,depth=dy*sp+forward*cp;
    const [lx,ly]=projection(),px=((co*dx-si*dz)*lx/depth+1)*.5,py=(1-(dy*cp-forward*sp)*ly/depth)*.5;
    const shown=depth>.5&&px>.1&&px<.9&&py>.16&&py<.76;
    point.hidden=!shown;
    if(shown){point.style.left=(px*100)+'%';point.style.top=(py*100)+'%';}
  }
  function walkTap(ev) {
    const r=canvas.getBoundingClientRect(),[lx,ly]=projection();
    const x=((ev.clientX-r.left)/r.width*2-1)/lx;
    const y=(1-(ev.clientY-r.top)/r.height*2)/ly;
    const dy=y*Math.cos(cam.pitch)+Math.sin(cam.pitch);
    if(dy>-.08) return;
    const f=Math.cos(cam.pitch)-y*Math.sin(cam.pitch);
    const t=Math.min(12,1.56/-dy);
    const targetZ=clamp(cam.z+t*(f*Math.cos(cam.yaw)-x*Math.sin(cam.yaw)),.7,doorOpen?33.7:22.12);
    moveTo(clamp(cam.x+t*(x*Math.cos(cam.yaw)+f*Math.sin(cam.yaw)),-4,4),targetZ);
  }
  listen(canvas,'pointerdown',e=>{
    if(!e.isPrimary || (e.button!==0 && e.pointerType==='mouse'))return;
    canvas.focus({preventScroll:true});stopWalking();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas,'pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.travel+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
    cam.yaw-=dx*.005;cam.pitch=clamp(cam.pitch+dy*.004,-.9,.93);
  });
  listen(canvas,'pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.travel<8) walkTap(e);
    drag=null;
  });
  listen(canvas,'pointercancel',()=>{drag=null;});
  listen(canvas,'keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d'].includes(e.key))return;
    e.preventDefault();stopWalking();keys.add(e.key);
  });
  listen(window,'keyup',e=>keys.delete(e.key));
  listen(canvas,'blur',()=>keys.clear());
  listen(window,'blur',()=>keys.clear());
  listen(go,'click',()=>activate(currentAction));
  listen(point,'click',()=>activate(currentAction));
  listen(exit,'click',()=>onExit());
  let running=true,previousSecond=-1;
  function frame(now) {
    if(!running)return;
    const dt=Math.min(.06,(now-(last||now))/1000);last=now;
    const sec=Math.floor(now/1000);
    if(sec!==previousSecond){release=Boolean(canOpen25());previousSecond=sec;}
    if(now-dayUpdated>30000){day=(options.getDaylight||daylightInRome)();dayUpdated=now;}
    const forwards=Number(keys.has('ArrowUp')||keys.has('w'))-Number(keys.has('ArrowDown')||keys.has('s'));
    const side=Number(keys.has('d'))-Number(keys.has('a'));
    cam.yaw+=dt*1.6*(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')));
    if(forwards||side) setPosition(cam.x+dt*3*(Math.sin(cam.yaw)*forwards+Math.cos(cam.yaw)*side),cam.z+dt*3*(Math.cos(cam.yaw)*forwards-Math.sin(cam.yaw)*side));
    if(route.length){
      const [x,z]=route[0],dx=x-cam.x,dz=z-cam.z,d=Math.hypot(dx,dz);
      if(d<.09){route.shift();if(!route.length&&onArrival){const cb=onArrival;onArrival=null;cb();}}
      else {
        const step=Math.min(d,dt*3.2);const beforeX=cam.x,beforeZ=cam.z;
        setPosition(cam.x+dx/d*step,cam.z+dz/d*step);
        if(Math.hypot(cam.x-beforeX,cam.z-beforeZ)<.00001&&dt>0) stopWalking();
        else {desiredYaw=Math.atan2(dx,dz);desiredPitch=.035;}
      }
    }
    if(desiredYaw!==null){
      const d=Math.atan2(Math.sin(desiredYaw-cam.yaw),Math.cos(desiredYaw-cam.yaw));
      cam.yaw+=d*Math.min(1,dt*5.2);cam.pitch+=(desiredPitch-cam.pitch)*Math.min(1,dt*5.2);
    }
    cam.y+=((floorAt(cam.z)+1.56)-cam.y)*Math.min(1,dt*12);
    doorAngle+=((doorOpen?1:0)-doorAngle)*Math.min(1,dt*4);
    update();
    graphics?.paint(cam,projection(),doorAngle,unlocked(),clamp(Number(day)||0,0,1),reduced?0:(now/1000)%120);
    raf=requestAnimationFrame(frame);
  }
  function resume(){if(!running)return;cancelAnimationFrame(raf);last=0;if(!document.hidden)raf=requestAnimationFrame(frame);}
  listen(document,'visibilitychange',()=>{keys.clear();resume();});
  listen(canvas,'webglcontextlost',e=>{
    if(!running)return;e.preventDefault();graphics=null;root.classList.add('cc-flat');update();
  });
  update();resume();
  return ()=>{
    running=false;cancelAnimationFrame(raf);resize.disconnect();abort.abort();
    graphics?.dispose();root.remove();
  };
}
