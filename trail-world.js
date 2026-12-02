// Distances are expressed in calendar stops. All scenery is anchored in world space,
// so reversing direction retraces exactly the same footprints and landmarks.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
function randomSource(seed) {
  let n = seed >>> 0;
  return () => ((n = (1664525 * n + 1013904223) >>> 0) / 4294967296);
}
function sprite(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (c) paint(c, width, height);
  return canvas;
}
function ellipse(c, x, y, rx, ry, color, angle=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  c.fillStyle=color;
  c.fill();
}
function polygon(c, points, fill) {
  c.beginPath();
  c.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++) c.lineTo(points[i][0],points[i][1]);
  c.closePath();
  c.fillStyle=fill;
  c.fill();
}
function pine(seed) {
  const rand=randomSource(seed);
  return sprite(236,376,(c,w,h)=>{
    const cx=w*.5;
    c.lineCap='round';
    polygon(c,[[cx-4,h-3],[cx-1,35],[cx+2,35],[cx+6,h-4]],'#605346');
    // A painted bough has a blue underside and a broken ridge of snow on top.
    for(let tier=0;tier<21;tier++){
      const t=(tier+1)/21, y=10+t*310;
      const radius=9+Math.pow(t,.84)*101;
      for(const side of [-1,1]){
        const span=radius*(.8+.19*rand()),tipX=cx+side*span;
        const tipY=y+5+rand()*10,rootY=y-radius*.36-8;
        c.beginPath(); c.moveTo(cx-side*7,rootY-10);
        c.quadraticCurveTo(cx+side*span*.45, y+2, tipX,tipY);
        for(let k=10;k>0;k--){
          const f=k/11;
          c.lineTo(cx+side*span*f,tipY-(1-f)*radius*.05+rand()*8);
          c.lineTo(cx+side*span*(f-.055),tipY-(1-f)*radius*.10-2);
        }
        c.lineTo(cx-side*8,y-1);c.fillStyle=tier%2?'#213e46':'#304c54';c.fill();
        for(let j=0;j<13;j++){
          const f=rand(),x=cx+side*f*span;
          const yy=rootY+(tipY-rootY)*(1-(1-f)*(1-f));
          ellipse(c,x,yy,2+(1-f*.6)*(3+t*8),2+t*3,side>0?'#9fb2c9':'#b9c3d7',side*.44);
          if(rand()>.33)ellipse(c,x-side*1.5,yy-2,2+t*5,1+t*2,'#e2e1e9',side*.4);
        }
      }
    }
    for(let i=0;i<16;i++)ellipse(c,cx+(rand()-.5)*13,8+rand()*21,2,5,'#c9d3e2',-.3);
    ellipse(c,cx,h-5,15,4,'#c8cbd9');
  });
}
function house(seed) {
  const rand=randomSource(seed);
  return sprite(244,218,c=>{
    const wall=c.createLinearGradient(0,100,215,205);
    wall.addColorStop(0,'#a2775f');wall.addColorStop(.5,'#d4ae83');wall.addColorStop(1,'#997461');
    polygon(c,[[25,107],[105,39],[157,89],[224,104],[220,194],[30,208]],wall);
    polygon(c,[[132,86],[219,97],[218,191],[139,201]],'#a28273');
    c.fillStyle='#66525c';c.fillRect(177,24,16,53);
    c.fillStyle='#dce2ec';c.fillRect(174,21,23,8);
    polygon(c,[[7,107],[96,22],[175,38],[237,96],[144,107],[101,52],[18,119]],'#5e5265');
    polygon(c,[[3,105],[95,17],[176,32],[240,96],[151,99],[101,39],[12,110]],'#cad6e6');
    polygon(c,[[16,96],[99,15],[175,27],[234,85],[153,87],[100,29]],'#e7e5ed');
    c.strokeStyle='#8c6d66';c.lineWidth=5;
    for(const x of [30,65,135,217]){c.beginPath();c.moveTo(x,104);c.lineTo(x,198);c.stroke();}
    for(const [x,y] of [[44,128],[101,113],[167,120],[194,125]]){
      const glow=c.createRadialGradient(x+8,y+11,1,x+8,y+11,25);
      glow.addColorStop(0,'#ffcf7199');glow.addColorStop(1,'#ffca6400');
      c.fillStyle=glow;c.fillRect(x-20,y-13,52,53);
      c.fillStyle='#574553';c.fillRect(x-2,y-2,20,29);
      c.fillStyle='#ffda92';c.fillRect(x,y,16,24);
      c.fillStyle='#98694c';c.fillRect(x+7,y,2,24);c.fillRect(x,y+11,16,2);
    }
    c.fillStyle='#6e4642';c.fillRect(76,151,22,50);
    ellipse(c,88,160,9,9,'#334f41');ellipse(c,88,160,4,4,'#885344');
    for(let i=0;i<38;i++)ellipse(c,24+rand()*198,197+rand()*9,4+rand()*8,2+rand()*2,'#d0d2dd');
  });
}
function lantern() {
  return sprite(108,197,c=>{
    const glow=c.createRadialGradient(54,43,2,54,43,45);
    glow.addColorStop(0,'#ffdf91e8');glow.addColorStop(.35,'#facc665e');glow.addColorStop(1,'#ffd99900');
    c.fillStyle=glow;c.fillRect(0,0,108,99);
    polygon(c,[[49,76],[56,76],[59,187],[47,187]],'#53495a');
    c.fillStyle='#6e6570';c.fillRect(42,185,22,7);
    polygon(c,[[37,34],[70,34],[65,67],[43,67]],'#ffe0a0');
    c.strokeStyle='#615363';c.lineWidth=3;
    for(const x of [37,48,60,70]){c.beginPath();c.moveTo(x,34);c.lineTo((x-53)*.67+53,68);c.stroke();}
    polygon(c,[[33,35],[52,17],[57,17],[74,35]],'#6c5865');
    polygon(c,[[32,32],[54,14],[67,25],[74,33]],'#d9d8df');
    polygon(c,[[40,66],[66,66],[56,77],[49,77]],'#594d58');
    ellipse(c,54,191,15,3,'#cdd2df');
  });
}
function stonePost() {
  return sprite(82,120,c=>{
    polygon(c,[[24,24],[62,26],[63,110],[22,110]],'#a7a4b1');
    polygon(c,[[52,28],[64,25],[65,108],[53,112]],'#82879b');
    polygon(c,[[19,101],[66,101],[71,115],[15,115]],'#999cad');
    polygon(c,[[12,22],[39,12],[71,20],[65,31],[18,31]],'#85889c');
    ellipse(c,41,20,31,8,'#e6e4eb');ellipse(c,41,15,14,12,'#c1c8da');
    ellipse(c,37,10,10,5,'#e8e6ef');
  });
}
function hedge(seed) {
  const rand=randomSource(seed);
  return sprite(204,110,c=>{
    for(let i=0;i<100;i++){
      const x=16+rand()*171,y=41+rand()*50;
      ellipse(c,x,y,8+rand()*10,7+rand()*9,i%2?'#33524e':'#50675e');
    }
    for(let i=0;i<100;i++){
      const x=11+rand()*183,y=33+rand()*20;
      ellipse(c,x,y,4+rand()*9,3+rand()*5,i%3?'#c8d1df':'#e5e6eb');
    }
    for(let i=0;i<12;i++)ellipse(c,16+rand()*169,61+rand()*21,2,2,'#925161');
  });
}

function pathCenter(z) {
  return .53*Math.sin(z*.81)+.22*Math.sin(z*1.63+.5);
}
const chapterBounds=[6.5,12.5,18.5,23.5,24.5];
const sideForDay = day => day===24||day===25?0:(day%2?-1:1);
function makeScenery(){
  const objects=[],rand=randomSource(51212);
  for(let z=.6;z<29;z+=.27){
    for(const side of [-1,1]){
      const zz=z+rand()*.23;
      if(zz>23.8)continue;
      let kind, size, offset;
      if(zz<7.2){
        kind='pine'+Math.floor(rand()*3);size=.48+rand()*.53;offset=1.6+rand()*3.6;
      }else if(zz<13.7){
        kind=rand()<.42?'cottage'+Math.floor(rand()*2):'pine'+Math.floor(rand()*3);
        size=kind.startsWith('cottage')?.47+rand()*.23:.57+rand()*.5;offset=2.2+rand()*2.9;
      }else if(zz<19.5){
        kind=rand()<.73?'hedge':'pine'+Math.floor(rand()*3);size=kind==='hedge'?.16+rand()*.08:.47+rand()*.45;offset=1.35+rand()*3;
      }else{
        kind='pine'+Math.floor(rand()*3);size=.51+rand()*.41;offset=4.2+rand()*3.2;
      }
      objects.push({z:zz,lane:side*offset,kind,size});
    }
  }
  for(let z=1.5;z<25;z+=1.38)objects.push({z,lane:(Math.floor(z)%2?1:-1)*1.28,kind:'lamp',size:.36});
  for(let z=19.18;z<24.2;z+=.49)
    for(const side of [-1,1])objects.push({z,lane:side*1.24,kind:'stone',size:.24});
  for(let day=1;day<=25;day++)objects.push({day,z:day+.92,lane:sideForDay(day)*.83,kind:'landmark'});
  return objects.sort((a,b)=>b.z-a.z);
}
const objects=makeScenery();

export function createTrailWorld(canvas,{views,locations,onInvalidate,sky:skyArt}) {
  const c=canvas.getContext('2d',{alpha:false});
  const scenery={pine0:pine(419),pine1:pine(938),pine2:pine(187),cottage0:house(27),cottage1:house(84),lamp:lantern(),stone:stonePost(),hedge:hedge(42)};
  let disposed=false;
  function load(file){
    const img=new Image();
    img.onload=()=>{if(!disposed)onInvalidate?.();};
    img.src=new URL('./assets/'+file,import.meta.url).href;
    return img;
  }
  const backdrops=views.map(v=>load(v.file));
  const atlas=load('waypoints.webp');
  const landscape=load('scenery.webp');
  const tiles=new Map();
  // Keep each item's native proportions, including wide hedges and slender lamp posts.
  function tile(img,columns,rows,index){
    const key=img.src+'#'+index;
    if(tiles.has(key))return tiles.get(key);
    const w=img.naturalWidth/columns,h=img.naturalHeight/rows;
    const frame=sprite(w,h,g=>g.drawImage(img,index%columns*w,Math.floor(index/columns)*h,w,h,0,0,w,h));
    const pixels=frame.getContext('2d').getImageData(0,0,w,h).data;
    let l=w,t=h,r=0,b=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(pixels[(y*w+x)*4+3]>32){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
    }
    const result=r>=l && b>=t?sprite(r-l+1,b-t+1,(g,cw,ch)=>g.drawImage(frame,l,t,cw,ch,0,0,cw,ch)):frame;
    tiles.set(key,result);
    return result;
  }
  function decoration(kind){
    if(imageReady(landscape)){
      if(kind.startsWith('pine'))return tile(landscape,4,1,Number(kind.slice(-1)));
      if(kind==='hedge')return tile(landscape,4,1,3);
    }
    if(imageReady(atlas)){
      if(kind.startsWith('cottage'))return tile(atlas,5,5,kind==='cottage0'?7:10);
      if(kind==='lamp')return tile(atlas,5,5,17);
    }
    return scenery[kind];
  }
  const imageReady=img=>img.complete && img.naturalWidth>0;
  const cropCenterY=[.22,.22,.17,.20,.24,.35];
  const texture=sprite(128,128,(g,w,h)=>{
    const rand=randomSource(5108);
    for(let i=0;i<4600;i++){
      g.fillStyle=i%3?'#4e527416':'#ffffff36';
      g.fillRect(rand()*w,rand()*h,1+rand()*2,1);
    }
  });
  let width=1,height=1,horizon=1,position=1,side=0,turn=0;
  function groundX(z,lane=0){
    const distance=z-position;
    return width*(.5+.205*((pathCenter(z)-pathCenter(position)-side+lane)/distance-turn));
  }
  function groundY(z){
    return horizon+height*.226/(z-position);
  }
  function background(index,light) {
    const img=backdrops[index];
    const bgHeight=horizon+height*.105;
    const sky=c.createLinearGradient(0,0,0,bgHeight);
    sky.addColorStop(0,'rgb('+Math.round(36+67*light)+','+Math.round(52+114*light)+','+Math.round(95+132*light)+')');
    sky.addColorStop(1,'rgb('+Math.round(105+117*light)+','+Math.round(117+112*light)+','+Math.round(154+81*light)+')');
    c.fillStyle=sky;c.fillRect(0,0,width,height);
    if(imageReady(img)){
      const fw=img.naturalWidth,fh=img.naturalHeight;
      const chapterStart=index===0?1:chapterBounds[index-1];
      const zoom=1+.028*Math.min(5,position-chapterStart);
      let cropWidth=fw/zoom;
      let cropHeight=cropWidth*bgHeight/width;
      // Portrait paintings still show their skyline on a narrow screen.
      if(cropHeight>fh*.56){cropHeight=fh*.56;cropWidth=Math.min(fw,cropHeight*width/bgHeight);}
      const centerX=index===4?.65:.5;
      const sx=clamp(fw*(centerX+side*.035)-cropWidth/2,0,fw-cropWidth);
      const sy=clamp(fh*cropCenterY[index]-cropHeight/2,0,fh-cropHeight);
      c.drawImage(skyArt.paint(img,views[index].file),sx,sy,cropWidth,cropHeight,0,0,width,bgHeight);
    }
    const mist=c.createLinearGradient(0,horizon-height*.095,0,bgHeight);
    mist.addColorStop(0,'#cabfd600');mist.addColorStop(1,'#c9c4d7');
    c.fillStyle=mist;c.fillRect(0,horizon-height*.095,width,height*.205);
  }
  function roadPolygon(nearEdge,farEdge,fill){
    const near=.27,far=6.2;
    c.beginPath();
    for(let i=0;i<=56;i++){
      const d=far*Math.pow(near/far,i/56),z=position+d;
      const x=groundX(z,nearEdge),y=groundY(z);
      if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
    }
    for(let i=56;i>=0;i--){
      const z=position+far*Math.pow(near/far,i/56);
      c.lineTo(groundX(z,farEdge),groundY(z));
    }
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function ground(reduced){
    const top=groundY(position+7);
    const snow=c.createLinearGradient(0,top,0,height);
    snow.addColorStop(0,'#c9c4d7');snow.addColorStop(.23,'#d3cfe1');snow.addColorStop(1,'#aebed8');
    c.fillStyle=snow;c.fillRect(0,top,width,height-top);
    const pathSnow=c.createLinearGradient(0,top,0,height);
    pathSnow.addColorStop(0,'#c8c4d8');pathSnow.addColorStop(.48,'#dfd9e5');pathSnow.addColorStop(1,'#e8e3eb');
    roadPolygon(-1.09,1.08,'#c2c5d9');
    roadPolygon(-.97,1.0,pathSnow);
    // Long, soft blue shadows beside the banks, with subtle snow ripples between them.
    roadPolygon(-1.04,-.97,'#b8bfd5');roadPolygon(.98,1.025,'#ebdfe9');
    const far=Math.ceil((position+5.8)*18),near=Math.ceil((position+.34)*18);
    for(let i=far;i>=near;i--){
      const z=i/18,d=z-position;
      const f=1/d;
      const lane=(i%2?.074:-.074)+.09*Math.sin(z*1.9);
      const pair=[lane-.16,lane+.16];
      for(const x of pair){
        const xx=groundX(z,x),yy=groundY(z),rw=width*.0067*f,rh=height*.0039*f*f;
        ellipse(c,xx,yy,rw,rh,'#b4b7cb',i%2?.14:-.14);
        ellipse(c,xx,yy+rh*.32,rw*.83,rh*.50,'#cbc9d9');
      }
      if(i%2===0) {
        const bank=i%4===0?-1:1;
        const x=groundX(z,bank*(1.18+.53*(.5+.5*Math.sin(i*101)))),y=groundY(z);
        ellipse(c,x,y,width*.026*f,height*.002*f,'#e5e0e9');
      }
    }
    c.save();c.globalAlpha=.42;
    const pattern=c.createPattern(texture,'repeat');
    if(pattern){c.fillStyle=pattern;c.fillRect(0,top,width,height-top);}
    c.restore();
  }
  // The ice is a surface on the garden floor. Its near and far banks pass the
  // walker at different speeds, just like the path. The lantern stands on land.
  const lakeNear=13.85, lakeFar=17.8, lakeLeft=.38, lakeWidth=5;
  let paintedIce=null, paintedWithGarden=false;
  function paintIce(){
    const garden=backdrops[2],hasGarden=imageReady(garden);
    if(paintedIce && paintedWithGarden===hasGarden)return paintedIce;
    paintedWithGarden=hasGarden;
    paintedIce=sprite(768,640,(g,w,h)=>{
      const rand=randomSource(1414);
      function bank(rx,ry){
        g.beginPath();
        for(let i=0;i<=160;i++){
          const a=i*Math.PI/80;
          const irregular=1+.028*Math.sin(3*a+.4)+.014*Math.sin(7*a-1);
          const x=w*(.5+rx*Math.cos(a)*irregular);
          const y=h*(.5+ry*Math.sin(a)*irregular);
          if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
        }
        g.closePath();
      }
      bank(.485,.475);g.fillStyle='#c4cce0';g.fill();
      bank(.479,.47);g.fillStyle='#f6f0f3';g.fill();
      bank(.46,.445);g.fillStyle='#b2c2d8';g.fill();
      g.save();bank(.456,.44);g.clip();
      const blue=g.createLinearGradient(0,0,w*.33,h);
      blue.addColorStop(0,'#455e99');blue.addColorStop(.46,'#82a5ce');
      blue.addColorStop(.82,'#aac8dc');blue.addColorStop(1,'#759fc0');
      g.fillStyle=blue;g.fillRect(0,0,w,h);
      if(hasGarden){
        // Use just the frozen surface of the garden painting, with its blue
        // shadows and gold reflections, inside the new shoreline.
        const iw=garden.naturalWidth,ih=garden.naturalHeight;
        g.globalAlpha=.29;
        g.drawImage(garden,iw*.13,ih*.403,iw*.36,ih*.046,0,0,w,h);
        g.globalAlpha=1;
      }
      g.lineCap='round';
      for(let i=0;i<1150;i++){
        const x=rand()*w,y=rand()*h;
        g.strokeStyle=i%7?'#edf9ff38':'#a6d5f650';
        g.lineWidth=.4+rand()*1.4;g.beginPath();g.moveTo(x,y);
        g.lineTo(x+rand()*14+2,y+rand()*1.8);g.stroke();
      }
      for(let i=0;i<16;i++){
        let x=rand()*w,y=rand()*h;
        g.strokeStyle='#e1f3faba';g.lineWidth=.65+rand();
        g.beginPath();g.moveTo(x,y);
        for(let n=0;n<5;n++){
          x+=6+rand()*18;y+=(rand()-.44)*21;
          g.lineTo(x,y);
          if(n===2){g.lineTo(x+17,y-6);g.moveTo(x,y);}
        }
        g.stroke();
      }
      g.restore();
      // Snow clumps follow the bank without framing the whole lake in rocks.
      for(let i=0;i<220;i++){
        const a=rand()*Math.PI*2,spread=rand()*.012;
        const edge=1+.028*Math.sin(3*a+.4)+.014*Math.sin(7*a-1);
        const x=w*(.5+(.468+spread)*Math.cos(a)*edge);
        const y=h*(.5+(.451+spread)*Math.sin(a)*edge);
        ellipse(g,x,y,2+rand()*6,1+rand()*3,i%5?'#faf4fa':'#c4cee0');
      }
    });
    return paintedIce;
  }
  function frozenLake(){
    const nearest=Math.max(lakeNear,position+.28);
    if(nearest>=lakeFar)return;
    const ice=paintIce();
    const top=Math.max(horizon,groundY(lakeFar)),bottom=Math.min(height,groundY(nearest));
    if(bottom<=top)return;
    // Screen-space strips approximate the perspective of the surface; the
    // source coordinates stay fixed in the world as the camera approaches.
    const strips=Math.max(1,Math.min(300,Math.ceil((bottom-top)/1.5)));
    const sourceY=z=>(lakeFar-z)/(lakeFar-lakeNear)*ice.height;
    function atScreen(y){return position+height*.226/(y-horizon);}
    for(let i=0;i<strips;i++){
      const y0=top+(bottom-top)*i/strips,y1=top+(bottom-top)*(i+1)/strips;
      const z=atScreen((y0+y1)/2),sy0=clamp(sourceY(atScreen(y0)),0,ice.height-.001);
      const sy1=clamp(sourceY(atScreen(y1)),sy0+.001,ice.height);
      const left=groundX(z,lakeLeft),w=groundX(z,lakeLeft+lakeWidth)-left;
      if(left<width && left+w>0)c.drawImage(ice,0,sy0,ice.width,sy1-sy0,left,y0,w,y1-y0+.48);
    }
    // Hairline fissures and frost catch the light close to shore. Their world
    // coordinates, like the ice itself, stay put when the walker backs away.
    for(let n=0;n<45;n++){
      const z=14.95+(n%14)*.153+.045*Math.sin(n*3.3),d=z-position;
      if(d<.34 || d>4.6)continue;
      const lane=1.28+.9*(1+Math.sin(n*12.9)),x=groundX(z,lane),y=groundY(z);
      if(x<0 || x>width || y>height)continue;
      const radius=clamp(width*.007/d,1,4);
      c.beginPath();
      c.moveTo(x-radius*1.8,y);c.lineTo(x+radius*1.8,y);
      c.moveTo(x,y-radius*.73);c.lineTo(x,y+radius*.73);
      c.lineWidth=1;c.strokeStyle=n%3?'#def6ffb8':'#fff0cdbd';c.stroke();
    }
    // Two lines of prints branch right off the main walk to the lantern.
    for(let i=0;i<14;i++){
      const t=i/13,z=14.16+t*.77,d=z-position;
      if(d<.32 || d>4.2)continue;
      const lane=.15+.79*t*t+(i%2?.064:-.064);
      ellipse(c,groundX(z,lane),groundY(z),width*.007/d,height*.0035/(d*d),'#aeb5cd',-.29);
    }
  }
  function bridgeRail(){
    const left=Math.max(19.18,position+.30),right=Math.min(24.18,position+5);
    if(left>=right)return;
    for(const s of [-1,1]){
      const lane=s*1.24;
      for(let end=right;end>left;end-=.11){
        const start=Math.max(left,end-.11),d0=start-position,d1=end-position;
        const x0=groundX(start,lane),x1=groundX(end,lane);
        const y0=groundY(start),y1=groundY(end);
        const t0=height*.12/d0,t1=height*.12/d1;
        polygon(c,[[x0,y0-t0],[x1,y1-t1],[x1,y1-t1*.45],[x0,y0-t0*.45]],'#a6a5b6');
        c.strokeStyle='#e1dfeb';c.lineWidth=Math.max(1,height*.008/d0);
        c.beginPath();c.moveTo(x0,y0-t0);c.lineTo(x1,y1-t1);c.stroke();
      }
    }
  }
  function landmark(obj, x, y, depth, markers){
    const day=obj.day;
    const isBuilding=day===8||day===11||day===24||day===25;
    const size=Math.min(height*.67,(isBuilding?.29:.142)*height/depth);
    const alpha=clamp((4.2-depth)/1.15,0,1);
    if(!alpha)return;
    c.save();c.globalAlpha=alpha;
    const pic=day===14?decoration('lamp'):imageReady(atlas)?tile(atlas,5,5,day-1):(isBuilding?scenery.cottage0:scenery.lamp);
    const factor=size*.92/Math.max(pic.width,pic.height);
    const objectWidth=pic.width*factor,objectHeight=pic.height*factor;
    ellipse(c,x,y-objectHeight*.018,objectWidth*.31,objectHeight*.031,'#5b668733');
    c.drawImage(pic,x-objectWidth/2,y-objectHeight,objectWidth,objectHeight);
    c.restore();
    const near=Math.abs(position-day)<=.58;
    markers.push({day,x:(x+objectWidth*.18)/width,y:(y-objectHeight*.22)/height,near,opacity:alpha,scale:clamp(1/depth,.3,1.2)});
  }
  function blizzard(amount){
    // A sheet of powder travels with distance; reversing the walk reverses its travel.
    const left=width*(1.35-amount*3);
    const size=width*1.72;
    const snow=c.createLinearGradient(left,0,left+size,height*.04);
    snow.addColorStop(0,'#e7edf600');snow.addColorStop(.13,'#e7edf6c0');
    snow.addColorStop(.23,'#e7edf6');snow.addColorStop(.77,'#e7edf6');
    snow.addColorStop(.90,'#e7edf6b0');snow.addColorStop(1,'#e7edf600');
    c.fillStyle=snow;c.fillRect(0,0,width,height);
    c.save();c.globalAlpha=.50*Math.sin(Math.PI*amount);
    for(let n=0;n<50;n++){
      const u=((n*.6180339)%1),v=((n*.41421)%1);
      ellipse(c,left+size*u,v*height,1+(n%4),1+(n%3),'#ffffff');
    }
    c.restore();
  }
  function render(at,lateral=0,daylight=.5,reduced=false) {
    position=clamp(at,1,25);
    side=clamp(lateral,-1,1)*.33;
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!c||!width||!height)return [];
    const dpr=Math.min(window.devicePixelRatio||1,1.6);
    const rw=Math.round(width*dpr),rh=Math.round(height*dpr);
    if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;}
    c.setTransform(rw/width,0,0,rh/height,0,0);
    horizon=height*(.408+(reduced?0:.0018*Math.sin(position*29)));
    turn=.30*(pathCenter(position+1)-pathCenter(position));
    const index=chapterBounds.filter(bound=>position>=bound).length;
    const light=clamp(daylight,0,1),markers=[];
    if(index>=4 && imageReady(backdrops[index])){
      // On the final approach the gate is the painting's own door.
      const image=backdrops[index], hotspot=locations[index===4?23:24];
      const zoom=1+.10*clamp(position-chapterBounds[index-1],0,.6);
      const factor=Math.max(width/image.naturalWidth,height/image.naturalHeight)*zoom;
      const w=image.naturalWidth*factor,h=image.naturalHeight*factor;
      const x=clamp(width*.5-w*hotspot[1]/100-side*width*.10,width-w,0);
      const y=clamp(height*.48-h*hotspot[2]/100,height-h,0);
      c.drawImage(skyArt.paint(image,views[index].file),x,y,w,h);
      markers.push({day:index===4?24:25,x:(x+w*hotspot[1]/100)/width,
        y:(y+h*hotspot[2]/100)/height,near:true,opacity:1,scale:1});
    }else{
      background(index,light);
      ground(reduced);
      if(index===2)frozenLake();
      bridgeRail();
      for(const obj of objects) {
        const d=obj.z-position;
        if(d<.26||d>6.1)continue;
        if(obj.day===25 && position<24.5)continue;
        if(obj.day===24 && position>=24.5)continue;
        if(index===2 && !obj.day && obj.lane>0 && obj.z>12.85 && obj.z<lakeFar+.15 && obj.lane<lakeLeft+lakeWidth)continue;
        const x=groundX(obj.z,obj.lane),y=groundY(obj.z);
        if(obj.kind==='landmark'){landmark(obj,x,y,d,markers);continue;}
        const pic=decoration(obj.kind);
        // Leave a clear corridor for the walker and collectibles even on narrow screens.
        const maxWidth=width*.29*Math.max(.4,Math.abs(obj.lane)-.96)/d;
        const h=Math.min(height*obj.size/d,maxWidth*pic.height/pic.width);
        const w=h*pic.width/pic.height;
        if(x+w/2<0||x-w/2>width)continue;
        c.globalAlpha=clamp((6.1-d)/1.8,0,1);
        ellipse(c,x,y,w*.40,h*.017,'#6e75942d');
        c.drawImage(pic,x-w*.5,y-h,w,h);
        c.globalAlpha=1;
      }
    }
    const bound=chapterBounds.find(b=>Math.abs(position-b)<.14);
    if(bound!==undefined&&!reduced){
      const progress=(position-bound+.14)/.28;
      blizzard(progress);
      for(const marker of markers)marker.opacity*=1-Math.sin(Math.PI*progress);
    }
    return markers;
  }
  return {render,dispose(){disposed=true;}};
}
