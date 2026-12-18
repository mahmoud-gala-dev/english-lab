// tyart.js — the drawing beside the typing practice.
// Same cartoon language as the «الكلمة دي أعرفها» card: one character, drawn in layers,
// leaning over a keyboard. It reacts to what he types — leaning in on the next letter,
// a tick and a smile when a word lands clean, a wince on a miss. Arabic labels only.
// Pure SVG + CSS, no JS loop, and every animation stops under prefers-reduced-motion.

export const TY_MOODS = ['lean', 'clean', 'miss'];

export function typingArt(mood = 'lean') {
  const m = TY_MOODS.includes(mood) ? mood : 'lean';
  return `
  <svg class="ty-art" data-mood="${m}" viewBox="0 0 150 124" role="img" aria-label="شخص بيكتب على الكيبورد">
    <defs>
      <linearGradient id="tyShirt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--ac2)"/><stop offset="1" stop-color="var(--ac)"/>
      </linearGradient>
    </defs>

    <ellipse class="ty-shadow" cx="75" cy="116" rx="52" ry="5"/>

    <g class="ty-float">
      <!-- the desk and the keyboard he is typing on -->
      <rect class="ty-desk" x="6" y="96" width="138" height="7" rx="3.5"/>
      <g class="ty-keys">
        <rect x="34" y="86" width="82" height="11" rx="3"/>
        <line x1="42" y1="90.5" x2="108" y2="90.5"/>
        <line x1="42" y1="93.5" x2="108" y2="93.5"/>
      </g>

      <!-- arms reach the keys -->
      <path class="ty-arm ty-arm-l" d="M56 78 q-8 8 -6 14"/>
      <path class="ty-arm ty-arm-r" d="M96 78 q8 8 6 14"/>

      <!-- body -->
      <path class="ty-torso" d="M50 96 v-20 a26 26 0 0 1 52 0 v20 z" fill="url(#tyShirt)"/>
      <path class="ty-collar" d="M66 60 l10 10 l10 -10 q-10 -5 -20 0 z"/>

      <!-- head -->
      <g class="ty-head">
        <circle class="ty-face" cx="76" cy="38" r="24"/>
        <circle class="ty-ear" cx="52" cy="41" r="4.5"/>
        <circle class="ty-ear" cx="100" cy="41" r="4.5"/>
        <path class="ty-hair" d="M52 36 a24 24 0 0 1 48 0 q-6 -10 -24 -8 q-18 -2 -24 8 z"/>
        <g class="ty-eyes">
          <ellipse class="ty-eye" cx="67" cy="40" rx="4.2" ry="5"/>
          <ellipse class="ty-eye" cx="85" cy="40" rx="4.2" ry="5"/>
          <circle class="ty-pupil" cx="67" cy="42" r="1.9"/>
          <circle class="ty-pupil" cx="85" cy="42" r="1.9"/>
        </g>
        <path class="ty-brow ty-brow-l" d="M61 31 q6 -4 11 -1"/>
        <path class="ty-brow ty-brow-r" d="M80 30 q6 -3 11 1"/>
        <path class="ty-mouth m-lean" d="M70 49 q6 3 12 0"/>
        <path class="ty-mouth m-clean" d="M65 46 q11 12 22 0 q-11 6 -22 0 z"/>
        <path class="ty-mouth m-miss" d="M68 50 q8 -6 16 0"/>
      </g>

      <!-- the state badge, in Arabic -->
      <g class="ty-badge b-lean"><circle cx="120" cy="18" r="15"/><text x="120" y="23">كمّل</text></g>
      <g class="ty-badge b-clean"><circle cx="120" cy="18" r="15"/><text x="120" y="23">صح</text></g>
      <g class="ty-badge b-miss"><circle cx="120" cy="18" r="15"/><text x="120" y="23">غلط</text></g>
    </g>
  </svg>`;
}

/** Change the drawing's state without re-rendering it, so the reaction is visible. */
export function setTypingMood(root, mood) {
  const svg = root && root.querySelector ? root.querySelector('.ty-art') : null;
  if (!svg) return;
  svg.dataset.mood = TY_MOODS.includes(mood) ? mood : 'lean';
}
