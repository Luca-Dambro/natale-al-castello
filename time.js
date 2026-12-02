// Italian civil time controls releases. The solar altitude drives scene lighting independently.
const italianDate = new Intl.DateTimeFormat('it-IT', {
  timeZone:'Europe/Rome', year:'numeric', month:'numeric', day:'numeric'
});
export function releasedDays(now = new Date()) {
  const parts = Object.fromEntries(italianDate.formatToParts(now).map(p => [p.type, Number(p.value)]));
  if (parts.year > 2026) return 25;
  if (parts.year < 2026 || parts.month < 12) return 0;
  return Math.min(25, parts.day);
}
export function solarLight(now = new Date(), latitude = 41.90, longitude = 12.50) {
  const rad = Math.PI / 180;
  const days = now.getTime()/86400000 - 10957.5;
  const anomaly = (357.529 + .98560028 * days) * rad;
  const ecliptic = (280.459 + .98564736 * days + 1.915 * Math.sin(anomaly) + .020 * Math.sin(2 * anomaly)) * rad;
  const obliquity = 23.439 * rad;
  const ascension = Math.atan2(Math.cos(obliquity)*Math.sin(ecliptic),Math.cos(ecliptic));
  const declination = Math.asin(Math.sin(obliquity)*Math.sin(ecliptic));
  const hour = (280.16 + 360.9856235 * days + longitude)*rad - ascension;
  const altitude = Math.asin(Math.sin(latitude*rad)*Math.sin(declination)+Math.cos(latitude*rad)*Math.cos(declination)*Math.cos(hour))/rad;
  const rising = Math.sin(hour) < 0;
  const phase = altitude < -6 ? 'Notte' : altitude < 3 ? (rising ? 'Alba' : 'Tramonto') : (rising ? 'Mattina' : 'Pomeriggio');
  // The steepest change is around sunrise. Above the horizon the snow
  // continues to brighten as the sun climbs, including on short winter days.
  const fraction=(low,high)=>Math.max(0,Math.min(1,(altitude-low)/(high-low)));
  const daylight=.72*fraction(-9,12)+.28*fraction(0,56);
  return {phase, brightness:daylight, altitude, rising};
}
