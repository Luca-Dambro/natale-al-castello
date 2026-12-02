// A unit of distance is the walk between two consecutive Advent objects.
export function createWalkControls({stage, stick, enabled, onMove, onRest, end = 24}) {
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const keys = new Set();
  const movementKeys = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);
  let distance = 1, lateral = 0, pointer = null, destination = null;
  let frame = 0, previous = 0, dirty = false;

  function save() {
    if (!dirty) return;
    dirty = false;
    onRest(distance, lateral);
  }
  function thumb(x, y) {
    stick.style.setProperty('--dx', x*17+'px');
    stick.style.setProperty('--dy', -y*17+'px');
  }
  function stop() {
    const captured = pointer;
    pointer = null;
    if (captured?.target.hasPointerCapture(captured.id)) captured.target.releasePointerCapture(captured.id);
    destination = null;
    keys.clear();
    cancelAnimationFrame(frame);
    frame = previous = 0;
    thumb(0, 0);
    save();
  }
  function axis(positive, negative) {
    return Number(positive.some(k=>keys.has(k))) - Number(negative.some(k=>keys.has(k)));
  }
  function advance(t) {
    frame = 0;
    if (!enabled() || document.hidden) { stop(); return; }
    const dt = previous ? Math.min(.08,(t-previous)/1000) : 0;
    previous = t;
    let forward = pointer?.forward ?? axis(['KeyW','ArrowUp'],['KeyS','ArrowDown']);
    const side = pointer?.side ?? axis(['KeyD','ArrowRight'],['KeyA','ArrowLeft']);
    if (destination!==null) forward=Math.sign(destination-distance);
    const speed=0.62;
    let next = distance + forward*speed*dt;
    if (destination!==null && Math.abs(destination-distance)<=speed*dt) {
      next=destination;
      destination=null;
    }
    // The gallery can be viewed via the index. The actual path ends at the castle gate.
    next=clamp(next,1,Math.max(end,distance));
    const sideNext=clamp(lateral+side*dt*1.35,-1,1);
    if(next!==distance || sideNext!==lateral) {
      distance=next; lateral=sideNext; dirty=true;
      onMove(distance,lateral);
    }
    thumb(side,forward);
    if(pointer || keys.size || destination!==null) frame=requestAnimationFrame(advance);
    else stop();
  }
  function start() {
    if(!frame) {previous=0;frame=requestAnimationFrame(advance);}
  }
  function aim(event) {
    const dx=event.clientX-pointer.x, dy=event.clientY-pointer.y;
    if(pointer.target===stick) {
      const box=stick.getBoundingClientRect();
      pointer.side=clamp((event.clientX-box.left-box.width/2)/25,-1,1);
      pointer.forward=clamp((box.top+box.height/2-event.clientY)/25,-1,1);
    } else {
      pointer.side=clamp(dx/85,-1,1);
      pointer.forward=dy<22?1:clamp(1-(dy-22)/36,-1,1);
    }
  }
  for(const target of [stage,stick]) {
    target.addEventListener('pointerdown',event=>{
      if(!enabled() || pointer || !event.isPrimary || event.button!==0 || event.target.closest('button')) return;
      event.preventDefault();
      destination=null;
      pointer={target,id:event.pointerId,x:event.clientX,y:event.clientY,forward:0,side:0};
      target.setPointerCapture(event.pointerId);
      aim(event);start();
    });
    target.addEventListener('pointermove',event=>{
      if(pointer?.id===event.pointerId && pointer.target===target) aim(event);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      target.addEventListener(type,event=>{if(pointer?.id===event.pointerId)stop();});
    }
    target.addEventListener('contextmenu',event=>event.preventDefault());
  }
  document.addEventListener('keydown',event=>{
    if(!enabled() || event.altKey || event.ctrlKey || event.metaKey || !movementKeys.has(event.code))return;
    event.preventDefault();destination=null;keys.add(event.code);start();
  });
  document.addEventListener('keyup',event=>{
    keys.delete(event.code);
    if(!keys.size && !pointer && destination===null)stop();
  });
  window.addEventListener('pagehide',stop);
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return {
    stop,
    set(position,side=0) {
      stop(); distance=clamp(position,1,25);lateral=clamp(side,-1,1);
      onMove(distance,lateral);
    },
    approach(day) {
      stop();
      destination=clamp(day,1,end);
      start();
    }
  };
}
