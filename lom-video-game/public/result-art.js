// The artwork runs on the presentation clock only. Particle placement is
// repeatable so a redraw can seek to the same frame without a visible jump.
function victory(root, rand) {
  root.innerHTML = `<div class="result-painting vpainting"><svg viewBox="0 0 850 566" fill="none">
<defs>
<radialGradient id="v-sun"><stop stop-color="#fffbbc"/><stop offset=".16" stop-color="#ffdc71" stop-opacity=".84"/><stop offset=".47" stop-color="#ff9031" stop-opacity=".44"/><stop offset="1" stop-color="#ff6421" stop-opacity="0"/></radialGradient>
<path id="v-arc" pathLength="1" d="M163 515C126 462 320 443 482 398S681 346 570 313C490 289 222 363 295 285S548 284 517 218C497 179 384 208 398 182S491 156 463 147L446 139"/>
</defs>
<g style="mix-blend-mode:screen">
<g id="vflame" class="vfx" style="transform-origin:447px 123px"><ellipse cx="447" cy="123" rx="360" ry="287" fill="url(#v-sun)"/><path fill="#fff2b4" d="M447 33L450 120L596 123L450 126L447 209L444 126L298 123L444 120Z"/></g>
<g id="vhelix" class="vfx" stroke-linecap="round"><use href="#v-arc" stroke="#ffb03f" stroke-width="7" opacity=".48" style="filter:blur(4px)"/><use href="#v-arc" stroke="#fff4ba" stroke-width="2"/></g>
<path id="vblade" class="vfx" pathLength="1" d="M456 225L447 123" stroke="#fffde5" stroke-width="5" stroke-linecap="round" style="filter:drop-shadow(0 0 7px #ffcc48)"/>
<ellipse id="vhalo" class="vfx" cx="417" cy="464" rx="365" ry="167" fill="url(#v-sun)"/>
</g></svg>
    <div class="vsparks"></div></div>`;
  const q = (selector) => root.querySelector(selector);
  const motion = (el, frames, duration, delay = 0, easing = 'ease-out') =>
    (typeof el === 'string' ? q(el) : el).animate(frames, { duration, delay, fill: 'backwards', easing });
  motion(
    '.vpainting',
    [
      { transform: 'translateX(-50%) scale(1.24)', filter: 'brightness(.48)' },
      { transform: 'translateX(-50%) scale(1)', filter: 'brightness(1)' },
    ],
    3350,
    0,
    'cubic-bezier(.17,.66,.18,1)',
  );
  motion('#vhalo', [{ opacity: 0 }, { opacity: 0.65, offset: 0.22 }, { opacity: 0 }], 2500);
  motion(
    '#vhelix',
    [
      { strokeDashoffset: '.30', opacity: 0 },
      { opacity: 1, offset: 0.13 },
      { opacity: 1, offset: 0.76 },
      { strokeDashoffset: '-1', opacity: 0 },
    ],
    1500,
    0,
    'ease-in-out',
  );
  q('#vhelix').style.strokeDasharray = '.3 1';
  motion(
    '#vblade',
    [
      { opacity: 0, strokeDashoffset: '1' },
      { opacity: 1, strokeDashoffset: '0', offset: 0.32 },
      { opacity: 0, strokeDashoffset: '0' },
    ],
    1240,
    830,
  );
  q('#vblade').style.strokeDasharray = '1';
  motion(
    '#vflame',
    [
      { opacity: 0, transform: 'scale(.12)' },
      { opacity: 0.94, transform: 'scale(.84)', offset: 0.18 },
      { opacity: 0.34, transform: 'scale(1.2)', offset: 0.42 },
      { opacity: 0, transform: 'scale(1.65)' },
    ],
    2340,
    1050,
    'linear',
  );
  for (let i = 0; i < 42; i++) {
    const el = document.createElement('i'),
      r = rand,
      side = i % 2 ? -1 : 1,
      drift = side * (12 + r() * 74),
      rise = 48 + r() * 226,
      w = 1 + r() * 2.5;
    el.className = 'vspark vfx';
    el.style.cssText =
      'left:' +
      (50 + side * (3 + r() * 29)) +
      '%;top:' +
      (60 + r() * 30) +
      '%;width:' +
      w +
      'px;height:' +
      w * 1.5 +
      'px';
    q('.vsparks').append(el);
    motion(
      el,
      [
        { opacity: 0, transform: 'translate(0,0)' },
        { opacity: 0.94, offset: 0.18 },
        {
          opacity: 0.65,
          transform: 'translate(' + -drift * 0.28 + 'px,' + -rise * 0.55 + 'px)',
          offset: 0.52,
        },
        { opacity: 0, transform: 'translate(' + drift + 'px,' + -rise + 'px)' },
      ],
      1650 + r() * 1750,
      440 + r() * 1900,
      'ease-in-out',
    );
  }
  const loop = (el, frames, duration, delay = 2500, easing = 'ease-in-out') =>
    el.animate(frames, { duration, delay, easing, iterations: Infinity, fill: 'backwards' });
  const glow = (x, y, w, h, angle, amount, period, start) => {
    const el = document.createElement('i');
    el.className = 'vfx';
    el.style.cssText =
      'position:absolute;left:' +
      x +
      '%;top:' +
      y +
      '%;width:' +
      w +
      '%;height:' +
      h +
      '%;background:radial-gradient(ellipse,#fff8b3 0%,#ffb43f88 36%,#ff8a2800 71%);mix-blend-mode:screen';
    q('.vsparks').append(el);
    const trans = 'translate(-50%,-50%) rotate(' + angle + 'deg) scale(';
    loop(
      el,
      [
        { opacity: 0, transform: trans + '.73)' },
        { opacity: amount, transform: trans + '1.1)' },
        { opacity: 0, transform: trans + '.73)' },
      ],
      period,
      start,
    );
  };
  glow(52.8, 26, 15, 37, -5, 0.58, 5300, 2560);
  glow(43.7, 57.6, 10, 14, 0, 0.54, 3800, 3450);
  glow(33, 78, 33, 13, -28, 0.45, 6650, 2730);
  glow(67, 70, 31, 11, -22, 0.43, 5600, 3900);
  for (let i = 0; i < 26; i++) {
    const el = document.createElement('i'),
      r = rand,
      side = i % 2 ? -1 : 1,
      drift = side * (19 + r() * 51),
      rise = 82 + r() * 158,
      w = 1.3 + r() * 1.7;
    el.className = 'vspark vfx';
    el.style.cssText =
      'left:' +
      (50 + side * (7 + r() * 21)) +
      '%;top:' +
      (58 + r() * 29) +
      '%;width:' +
      w +
      'px;height:' +
      w * 1.4 +
      'px';
    q('.vsparks').append(el);
    const move = (x, y) => 'translate(' + drift * x + 'px,' + -rise * y + 'px)';
    loop(
      el,
      [
        { opacity: 0, transform: move(0, 0) },
        { opacity: 0.82, transform: move(0.25, 0.23), offset: 0.23 },
        { opacity: 0.5, transform: move(-0.08, 0.54), offset: 0.54 },
        { opacity: 0.76, transform: move(-0.53, 0.76), offset: 0.76 },
        { opacity: 0, transform: move(-0.4, 1) },
      ],
      4050 + r() * 3380,
      2320 + i * 184,
      'linear',
    );
  }
}

function defeat(root, rand) {
  root.innerHTML = `<div class="result-painting mr-art">
    <div class="mr-eye"></div><div class="mr-eye"></div>
    <div class="mr-halo"></div><div class="mr-veil"></div>
    </div><div class="mr-shade"></div><div class="mr-embers"></div>`;
  const shade = root.querySelector('.mr-shade');
  for (let i = 0; i < 56; i++) {
    const el = document.createElement('i'),
      w = rand() * 4 + 1.3;
    el.className = 'mr-flake';
    el.style.cssText =
      'left:' +
      rand() * 100 +
      '%;top:' +
      rand() * 62 +
      '%;--dx:' +
      (rand() - 0.5) * 92 +
      'px;--dy:' +
      (80 + rand() * 95) +
      'px;--w:' +
      w +
      'px;--h:' +
      w * (rand() * 1.75 + 0.7) +
      'px;--dur:' +
      (2.3 + rand() * 1.2) +
      's;--lag:' +
      rand() * 0.94 +
      's;--ink:' +
      (i % 3 ? '#190827' : i % 2 ? '#f7d9af' : '#da9be9');
    shade.appendChild(el);
  }
  const embers = root.querySelector('.mr-embers');
  for (let i = 0; i < 36; i++) {
    const el = document.createElement('i'),
      w = rand() * 2.7 + 1.4,
      life = 7 + rand() * 6;
    el.className = 'mr-cinder';
    el.style.cssText =
      'left:' +
      rand() * 100 +
      '%;top:' +
      (rand() * 54 - 4) +
      '%;--sway:' +
      (i % 2 ? -1 : 1) * (8 + rand() * 20) +
      'px;--fall:' +
      (110 + rand() * 110) +
      'px;width:' +
      w +
      'px;height:' +
      w * (1.15 + rand() * 1.4) +
      'px;--life:' +
      life +
      's;--age:' +
      (4.5 - life * rand()) +
      's;background:' +
      ['#130c23', '#e9bdfd', '#361841', '#cc8bf4'][i % 4];
    embers.appendChild(el);
  }
}

export function resultArtController(preference) {
  let identity,
    layer,
    animations = [],
    elapsed = 0,
    waiting = false,
    started = null;
  function freezeClock() {
    if (started !== null) elapsed += performance.now() - started;
    started = null;
  }
  function detach() {
    if (!layer) return;
    freezeClock();
    for (const animation of animations) animation.cancel();
    animations = [];
    layer.remove();
    layer = null;
  }
  function visibility() {
    if (!layer) return;
    freezeClock();
    if (!waiting && !document.hidden) started = performance.now();
    for (const animation of animations) {
      if (animation.playState === 'finished') continue;
      if (document.hidden || waiting) animation.pause();
      else animation.play();
    }
  }
  document.addEventListener('visibilitychange', visibility);
  preference.addEventListener('change', () => {
    if (preference.matches) {
      detach();
      elapsed = Math.max(12000, elapsed);
    }
  });
  function sync(main, key, enabled, covered) {
    detach();
    if (!main) return;
    if (key !== identity) {
      identity = key;
      elapsed = 0;
    }
    if (!enabled || preference.matches || !main.animate || !main.getAnimations) {
      elapsed = Math.max(12000, elapsed);
      return;
    }
    waiting = covered;
    layer = document.createElement('div');
    layer.className = 'result-artwork';
    layer.setAttribute('aria-hidden', 'true');
    main.prepend(layer);
    let seed = 1226;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    (main.dataset.outcome === 'victory' ? victory : defeat)(layer, random);
    animations = layer.getAnimations({ subtree: true });
    for (const animation of animations) animation.currentTime = elapsed;
    visibility();
  }
  return {
    sync,
    reveal() {
      waiting = false;
      visibility();
    },
  };
}
