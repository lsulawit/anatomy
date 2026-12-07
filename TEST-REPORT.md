# V3 verification
- PASS: `npm test` — 254 terms, 739 schematic pieces, 15 pose cycles, syntax, references and unique HTML IDs.
- PASS: self-contained offline JavaScript syntax check.
- PASS: Chromium headless offline HTML loaded using page.set_content. Canvas fallback rendered. Desktop 1440×900 and mobile 390×844 had zero horizontal overflow in the tested states.
- PASS: Push-up selected, timeline scrubbed to midpoint (1.50/3.00 seconds), joint angle cards updated. Flashcard flipped and marked mastered, progress updated to 1/254. Quiz answer produced explanation. Skeletal layer toggled, heart search selected Chinese term 心脏. No page JavaScript errors in this smoke test.
- NOT TESTED: live HD model downloads, WebGL hardware rendering, mesh catalog with loaded external GLB, external GitHub Actions deployment, real iPad/iPhone Safari. The test browser was limited to Canvas fallback and local content; network was unavailable.
