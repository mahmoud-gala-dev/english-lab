// art.js — inline SVG artwork and the mascot's moods (no image files)
export function mascotSvg() {
  return `<svg class="mascot" id="mascot" data-mood="idle" viewBox="0 0 120 120" role="img" aria-label="مساعد English Lab">
  <defs>
    <linearGradient id="mGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="var(--ac)"/>
      <stop offset="1" stop-color="var(--ac2)"/>
    </linearGradient>
  </defs>
  <ellipse class="m-shadow" cx="60" cy="110" rx="24" ry="5"/>
  <g class="m-body">
    <path class="m-wing m-wing-l" d="M26 58c-8 8-9 22-2 30 6 6 14 2 16-6z"/>
    <path class="m-wing m-wing-r" d="M94 58c8 8 9 22 2 30-6 6-14 2-16-6z"/>
    <circle class="m-head" cx="60" cy="52" r="33" fill="url(#mGrad)"/>
    <path class="m-tuft" d="M42 24l7 11-13-3z"/>
    <path class="m-tuft" d="M78 24l-7 11 13-3z"/>
    <g class="m-eyes">
      <ellipse cx="48" cy="50" rx="10" ry="11" fill="#fff"/>
      <ellipse cx="72" cy="50" rx="10" ry="11" fill="#fff"/>
      <circle class="m-pupil" cx="48" cy="51" r="5"/>
      <circle class="m-pupil" cx="72" cy="51" r="5"/>
      <circle class="m-glint" cx="46" cy="49" r="1.8" fill="#fff" opacity=".9"/>
      <circle class="m-glint" cx="70" cy="49" r="1.8" fill="#fff" opacity=".9"/>
    </g>
    <path class="m-beak" d="M60 60l6 8-12 0z"/>
    <path class="m-cheek" d="M34 62c4 2 8 1 10-2" />
    <path class="m-cheek" d="M86 62c-4 2-8 1-10-2" />
  </g>
  <g class="m-spark">
    <path d="M18 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
    <path d="M102 34l1.5 4.5 4.5 1.5-4.5 1.5-1.5 4.5-1.5-4.5-4.5-1.5 4.5-1.5z"/>
    <circle cx="96" cy="18" r="2"/>
  </g>
</svg>`;
}

const MOOD_MS = 1400;

export function setMascotMood(mood) {
  const el = typeof document !== 'undefined' ? document.getElementById('mascot') : null;
  if (!el) return;
  el.setAttribute('data-mood', mood || 'idle');
  if (el._moodTimer) clearTimeout(el._moodTimer);
  if (mood && mood !== 'idle') {
    el._moodTimer = setTimeout(() => {
      el.setAttribute('data-mood', 'idle');
      el._moodTimer = null;
    }, MOOD_MS);
  }
}

export function moodFor(score) {
  const n = Number(score) || 0;
  if (n >= 90) return 'celebrate';
  if (n >= 60) return 'happy';
  return 'sad';
}

/** Decorative winding path behind the unit map. */
export function mapPathSvg() {
  return `<svg class="map-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path class="mp-line" d="M50 2C78 14 22 26 50 38C78 50 22 62 50 74C72 84 34 92 50 98"/>
  </svg>`;
}

/** Living background: soft blobs and slow stars, purely decorative. */
export function bgArtSvg() {
  return `<svg class="bg-svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g class="bg-blobs">
      <circle class="bb bb1" cx="70" cy="90" r="70"/>
      <circle class="bb bb2" cx="330" cy="180" r="90"/>
      <circle class="bb bb3" cx="180" cy="330" r="80"/>
    </g>
    <g class="bg-stars">
      <circle cx="40" cy="40" r="1.6"/><circle cx="300" cy="60" r="1.2"/>
      <circle cx="120" cy="210" r="1.4"/><circle cx="360" cy="300" r="1.6"/>
      <circle cx="220" cy="120" r="1.1"/><circle cx="60" cy="300" r="1.3"/>
      <circle cx="250" cy="360" r="1.2"/><circle cx="150" cy="20" r="1.1"/>
    </g>
  </svg>`;
}

/** Composed hero scene: the mascot with orbiting letters and a drawn ring. */
export function heroScene() {
  return `<svg class="hero-scene" viewBox="0 0 200 140" role="img" aria-label="مساعد English Lab">
    <circle class="hs-ring" cx="100" cy="70" r="56"/>
    <g class="hs-letters">
      <text class="hs-l l1" x="34" y="46">A</text>
      <text class="hs-l l2" x="166" y="52">b</text>
      <text class="hs-l l3" x="44" y="112">c</text>
      <text class="hs-l l4" x="160" y="112">D</text>
    </g>
    <g transform="translate(52 12) scale(0.8)">${mascotSvg()}</g>
  </svg>`;
}

/** Line-art doodles for empty states: one per screen job. */
export function emptyDoodle(kind) {
  const bank = `<svg class="doodle" viewBox="0 0 160 120" aria-hidden="true">
    <g class="dl-stroke">
      <path d="M26 92V30a6 6 0 016-6h64a6 6 0 016 6v62"/>
      <path d="M26 92h72"/>
      <path d="M40 44h44M40 58h36M40 72h28"/>
      <path d="M112 34l14 12-14 12"/>
      <path d="M126 46H96"/>
    </g>
    <g class="dl-dots"><circle cx="126" cy="86" r="3"/><circle cx="112" cy="98" r="2"/><circle cx="138" cy="100" r="2"/></g>
  </svg>`;
  const write = `<svg class="doodle" viewBox="0 0 160 120" aria-hidden="true">
    <g class="dl-stroke">
      <path d="M34 88c18-6 32-20 40-38 6-14 20-22 34-18 8 2 12 10 10 18-4 16-22 26-40 28"/>
      <path d="M34 88l-6 16 18-6"/>
      <path d="M60 66c8 6 18 8 28 6"/>
    </g>
    <g class="dl-dots"><circle cx="126" cy="34" r="2.5"/><circle cx="140" cy="52" r="2"/><circle cx="118" cy="24" r="1.8"/></g>
  </svg>`;
  const results = `<svg class="doodle" viewBox="0 0 160 120" aria-hidden="true">
    <g class="dl-stroke">
      <path d="M30 92V54M62 92V38M94 92V64M126 92V46"/>
      <path d="M24 100h108"/>
      <path d="M30 50l32-14 32 22 32-20"/>
    </g>
    <g class="dl-dots"><circle cx="126" cy="42" r="3"/></g>
  </svg>`;
  const quiz = `<svg class="doodle" viewBox="0 0 160 120" aria-hidden="true">
    <g class="dl-stroke">
      <circle cx="80" cy="52" r="26"/>
      <path d="M70 44c2-8 18-8 18 2 0 6-8 6-8 12"/>
      <circle cx="80" cy="66" r="1.6"/>
      <path d="M40 92h80"/>
    </g>
    <g class="dl-dots"><circle cx="120" cy="26" r="2.4"/><circle cx="38" cy="34" r="2"/></g>
  </svg>`;
  return { bank, write, results, quiz }[kind] || bank;
}

/** Subtle pointer parallax for the mascot, skipped when motion is reduced. */
export function enablePointerParallax() {
  if (typeof window === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0;
  window.addEventListener('pointermove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const dx = (e.clientX / window.innerWidth - 0.5) * 8;
      const dy = (e.clientY / window.innerHeight - 0.5) * 6;
      document.querySelectorAll('.mascot, .hero-scene').forEach((el) => {
        el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
      });
    });
  }, { passive: true });
}
