# English Lab — the queue

Picked up 18 Dec 2026, 3:42 AM. Work one item at a time, tick it here, commit, push.
A later run resumes from this file.

## Already published before this queue (checked against `git log`)

- [x] `f7ccb93` — «اكتب» active pill: filled so the label stays readable in light mode.
- [x] contrast sweep — 14 screens, both modes, no text under 2.6:1 (report in the commit `3d2e0a6`..`f7ccb93` range).
- [x] `fc6d793` / `9065487` — title bar: inline SVG icons, and the traffic lights get a real 49px box so they cannot sit on «جولة».
- [x] `273e789` — sidebar: the active item follows the route, not just the last click.

## The queue

- [x] 1. «المحصلة» grid: pagination (30/60/100, page numbers, «1–30 من N», back to page 1 on filter change, select-all per page), the black rectangle over the «percent» card, uneven card heights.
- [x] 2. Shell fills the whole viewport width, bigger dock icons, bigger sidebar font (1280 + 1024, light + dark).
- [x] 3. Strong screen transition: slide + slight scale ~280ms ease-out, title bar cross-fade, sidebar highlight animates, `prefers-reduced-motion` → plain fade.
- [x] 4. Right-click context menu on every surface (shell, title bar, dock, cards/rows, inputs), keyboard navigable, edge-aware, both modes.
- [ ] 5. One shared on-screen keyboard with next-letter guidance in «محادثة» and «اكتب», physical key press highlights the on-screen key.
- [x] 6. «بنك المفردات»: select-all with indeterminate, translation word by word, a badge carrying the correct translation on each translated word.
- [x] 7. Redesign the «كلمات من شغلك» panel (and its siblings): wide textarea, footer counter + «حط مثال», real output block with counts, normal primary button, clear states, one accent, RTL, both modes.
- [x] 8. The eight improvements (all eight, re-rated in the final report) in the Arabic inventory report, in order, then re-rate the program out of 10 with before/after.

## After delivery

- [x] «سرعة الكتابة» was dead on the live site: the drill took its sentence from any bank
      entry longer than 12 characters, so a placeholder key (`original_word`) became the
      sentence, the counter read 0, and the box never moved. The drill now takes only real
      sentences (his own first, a built-in library next), starts its timer on start, marks
      words green/red as he types, and says where the sentence came from. One shared test
      (`js/textcheck.js`) now keeps placeholder keys out of the games, the review queue,
      the full test and the letter drill too.

## Notes for the next run

- Push straight to `main` (his standing instruction for this repo), one commit per item.
- Verify on the live site, not only locally.
- Screenshots for every item go with the final report, one per item.
