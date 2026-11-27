// Full-screen boost focus: the frame edges blur and pick up a neon tint while
// the car area stays sharp. Pure CSS backdrop-filter + a radial mask, so it sits
// between the WebGL canvas and the HUD without touching the render pipeline.

export function createBoostFocus(){
 const reduced =
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;
 const coarse =
  typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
 const maxBlur = reduced ? 0 : coarse ? 4 : 6;

 const mask =
  'radial-gradient(ellipse 44% 38% at 50% 62%, transparent 0 58%, #000 96%)';

 const focus = document.createElement('div');
 focus.id = 'boost-focus';
 focus.setAttribute('aria-hidden', 'true');
 Object.assign(focus.style, {
  position: 'fixed',
  inset: '0',
  zIndex: '3',
  pointerEvents: 'none',
  backdropFilter: 'blur(0px)',
  webkitBackdropFilter: 'blur(0px)',
  maskImage: mask,
  webkitMaskImage: mask,
  willChange: 'backdrop-filter',
 });

 const edge = document.createElement('div');
 edge.id = 'boost-focus-edge';
 edge.setAttribute('aria-hidden', 'true');
 Object.assign(edge.style, {
  position: 'fixed',
  inset: '0',
  zIndex: '3',
  pointerEvents: 'none',
  mixBlendMode: 'screen',
  opacity: '0',
  background:
   'radial-gradient(ellipse 56% 50% at 50% 62%, transparent 0 40%, rgba(111,227,255,.10) 64%, rgba(255,122,208,.18) 100%)',
 });

 const vignette = document.createElement('div');
 vignette.id = 'boost-focus-vignette';
 vignette.setAttribute('aria-hidden', 'true');
 Object.assign(vignette.style, {
  position: 'fixed',
  inset: '0',
  zIndex: '3',
  pointerEvents: 'none',
  opacity: '0',
  background:
   'radial-gradient(ellipse 52% 46% at 50% 62%, transparent 40%, rgba(2,6,12,.55) 100%)',
 });

 document.body.append(focus, edge, vignette);

 let value = 0;
 return {
  update(intensity, off = false) {
   const target = off || reduced ? 0 : Math.max(0, Math.min(1, intensity || 0));
   value += (target - value) * 0.22;
   if (value < 0.002) value = 0;
   const blur = (value * maxBlur).toFixed(2);
   const sat = (1 + value * 0.1).toFixed(2);
   const filter = `blur(${blur}px) saturate(${sat})`;
   focus.style.backdropFilter = filter;
   focus.style.webkitBackdropFilter = filter;
   edge.style.opacity = String(value * 0.6);
   vignette.style.opacity = String(value * 0.55);
  },
  get value() {
   return value;
  },
 };
}
