// knowart.js — the drawing on «الكلمة دي أعرفها».
// One cartoon character, drawn in layers, holding the word card. It is not decoration:
// the face, the arm and the badge above the head change with the card's state —
// thinking (before an answer), أعرفها (know), مش متأكد (unsure), مش عارفها (don't know).
// Pure SVG + CSS, no JS loop, and every animation stops under prefers-reduced-motion.

const star = (x, y, s) =>
  `M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28} Z`;

export const KNOW_MOODS = ['think', 'know', 'unsure', 'no'];

/** The card's drawing. `mood` is one of KNOW_MOODS; change it later with setKnowMood(). */
export function knowArt(mood = 'think') {
  const m = KNOW_MOODS.includes(mood) ? mood : 'think';
  return `
  <svg class="know-art" data-mood="${m}" viewBox="0 0 160 172" role="img" aria-label="شخص بيمسك كارت الكلمة">
    <defs>
      <linearGradient id="kaShirt" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--ac2)"/><stop offset="1" stop-color="var(--ac)"/>
      </linearGradient>
      <clipPath id="kaHeadClip"><circle cx="80" cy="86" r="33"/></clipPath>
    </defs>

    <ellipse class="ka-shadow" cx="80" cy="163" rx="35" ry="6.5"/>

    <g class="ka-float">
      <!-- body -->
      <path class="ka-torso" d="M50 162 v-33 a30 30 0 0 1 60 0 v33 z" fill="url(#kaShirt)"/>
      <path class="ka-collar" d="M68 100 l12 12 l12 -12 q-12 -6 -24 0 z"/>
      <!-- left arm, resting -->
      <path class="ka-arm-l" d="M52 118 q-12 8 -10 24"/>
      <!-- right arm, holds the card up -->
      <g class="ka-arm">
        <path class="ka-arm-r" d="M108 116 q16 4 18 20"/>
        <g class="ka-card">
          <rect x="118" y="132" width="34" height="40" rx="6"/>
          <line x1="124" y1="143" x2="146" y2="143"/>
          <line x1="124" y1="151" x2="146" y2="151"/>
          <line x1="124" y1="159" x2="139" y2="159"/>
        </g>
      </g>

      <!-- head -->
      <g class="ka-head">
        <circle class="ka-face" cx="80" cy="86" r="33"/>
        <circle class="ka-ear" cx="47" cy="90" r="6"/>
        <circle class="ka-ear" cx="113" cy="90" r="6"/>
        <path class="ka-hair" d="M47 84 a33 33 0 0 1 66 0 q-8 -13 -33 -11 q-25 -2 -33 11 z"/>
        <g clip-path="url(#kaHeadClip)">
          <g class="ka-eyes">
            <ellipse class="ka-eye" cx="68" cy="88" rx="5.4" ry="6.4"/>
            <ellipse class="ka-eye" cx="92" cy="88" rx="5.4" ry="6.4"/>
            <circle class="ka-pupil" cx="68" cy="88" r="2.4"/>
            <circle class="ka-pupil" cx="92" cy="88" r="2.4"/>
          </g>
          <ellipse class="ka-cheek" cx="57" cy="99" rx="7.5" ry="4.2"/>
          <ellipse class="ka-cheek" cx="103" cy="99" rx="7.5" ry="4.2"/>
        </g>
        <path class="ka-brow ka-brow-l" d="M61 76 q7 -6 14 -1"/>
        <path class="ka-brow ka-brow-r" d="M85 75 q7 -5 14 1"/>
        <path class="ka-mouth m-think" d="M70 105 q10 5 20 0"/>
        <path class="ka-mouth m-know" d="M66 101 q14 17 28 0 q-14 7 -28 0 z"/>
        <path class="ka-mouth m-unsure" d="M67 105 q6 -5 12 0 q6 5 12 0"/>
        <path class="ka-mouth m-no" d="M68 108 q12 -9 24 0"/>
      </g>

      <!-- the badge above the head: it is the state, not a decoration -->
      <g class="ka-badge b-think">
        <circle cx="126" cy="36" r="17"/>
        <text x="126" y="45">?</text>
      </g>
      <g class="ka-badge b-know">
        <circle cx="126" cy="36" r="17"/>
        <path d="M119 36 l5 6 l10 -12" class="ka-tick"/>
      </g>
      <g class="ka-badge b-unsure">
        <circle cx="126" cy="36" r="17"/>
        <text x="126" y="44">~</text>
      </g>
      <g class="ka-badge b-no">
        <circle cx="126" cy="36" r="17"/>
        <path class="ka-x" d="M120 30 l12 12 M132 30 l-12 12"/>
      </g>

      <g class="ka-spark s1">${`<path d="${star(24, 44, 8)}"/>`}</g>
      <g class="ka-spark s2">${`<path d="${star(40, 22, 5)}"/>`}</g>
      <g class="ka-spark s3">${`<path d="${star(20, 118, 4.5)}"/>`}</g>
    </g>
  </svg>`;
}

/** Switch the drawing's state without re-rendering it, so the transition is visible. */
export function setKnowMood(root, mood) {
  const svg = root && root.querySelector ? root.querySelector('.know-art') : null;
  if (!svg) return;
  svg.dataset.mood = KNOW_MOODS.includes(mood) ? mood : 'think';
}
