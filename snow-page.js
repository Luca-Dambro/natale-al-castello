// The two halves meet with the entire screen opaque. The next painting can decode behind the snow.
export function makeSnowPage(element, reducedMotion) {
  const page = element.firstElementChild;
  const grain = document.createElement('canvas');
  grain.width = grain.height = 96;
  const context = grain.getContext('2d');
  if (context) {
    for (let n = 0; n < 2500; n++) {
      context.fillStyle = Math.random() > .5 ? '#49678720' : '#ffffffb0';
      context.fillRect(Math.random()*96, Math.random()*96, 1, 1);
    }
    page.style.setProperty('--grain', 'url(' + grain.toDataURL() + ')');
  }

  let offset = 0;
  let busy = false;
  function position(value) {
    offset = value;
    page.style.transform = 'translateX(' + value + '%)';
  }
  async function glide(to, duration) {
    if (reducedMotion.matches || !page.animate) { position(to); return; }
    const animation = page.animate([
      {transform:'translateX(' + offset + '%)'},
      {transform:'translateX(' + to + '%)'}
    ], {duration, easing:'cubic-bezier(.32,.03,.29,1)',fill:'both'});
    await animation.finished;
    position(to);
    animation.cancel();
  }
  async function turn(direction, swap) {
    if (busy) return;
    busy = true;
    try {
      if (element.hidden) position(direction * 85);
      if (!reducedMotion.matches) {
        element.hidden = false;
        await glide(0, Math.max(110, Math.abs(offset)/85*400));
      }
      await swap();
      if (!reducedMotion.matches) await glide(-direction * 85, 450);
    } finally {
      element.hidden = true;
      busy = false;
    }
  }
  return {get busy(){return busy;},turn};
}
