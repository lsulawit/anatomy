# Learning Academy

`createAcademy` is a static ES-module entry point. Load `academy.css` and pass `{host, terms, meshIds, startPick, onExplore, onProgress}`. `terms` are the canonical four-language curriculum records. `meshIds()` returns selectable curriculum IDs for the active specimen. `startPick({targetId,allowIds,onPick,onCancel})` opens the actual viewport in test mode, with no target selection or identifying labels. Return the learner to the Academy host before calling `onPick(canonicalId)` or `onCancel()`. It may return a cleanup function, synchronously or in a promise. `onExplore(id)` opens the atlas. `onProgress(stats)` runs after changes to local progress.

Call `open()` to resume, `open('home')` for the academy dashboard or `open(mode)` to begin a specified activity. Modes include `quiz`, `match`, `model`, `motion`, `image`, `timed`, `boss`, `cards`, `write`, `review` and `vocab`. `leave()` suspends a timed question and keeps the current activity. `destroy()` removes event listeners. Share `toggleSaved(canonicalId)`, `isSaved(canonicalId)` and `stats()` with other panels.

One local data record stores scores, incorrect-question references, saved terms, lesson stars, release dates and normalized handwriting strokes. The learner grades their own writing by comparing it to the displayed answer. The current question set and clock stay in memory while navigating within the app. A new browser session restores progress, incorrect items and due cards. Initial import reads `lucky-favs` and `lucky-mastered-v3` and leaves their original records intact. No network request or remote account is required. No handwriting recognition is claimed. On a shared browser, the Academy uses the same local learner profile.

Cards rated Again return after 10 minutes. Hard cards start at one day. Good cards start at one day, then expand to at least three. Easy cards begin at four days. Repeated successful reviews increase the interval up to one year. Preferences independently control pinyin and Thai for the quiz prompt and its Chinese answer choices. In the trilingual matching activity, the Thai and English choices are themselves what the learner is matching. One daily task awards 30 XP and a star for three correct answers. Each lesson needs one star (60% correct) to unlock the next. Completing the boss at 80% earns the boss achievement and bonus. Levels range from 1 to 100. Timed practice measures 30 seconds per question and freezes the clock during explanation.

## Sources and plates

The 18 hand-authored concept/motion questions include a reason for each option. Additional atlas vocabulary and matching questions are generated from the bundled curriculum. Source links are included with feedback. Faculty sources include Texas Tech University Health Sciences Center El Paso's *Anatomy Tables* and *OpenStax Anatomy and Physiology 2e*.

- https://anatomy.ttuhscep.edu/anatomytables/muscles_upperlimb.html
- https://anatomy.ttuhscep.edu/anatomytables/muscles_lowerlimb.html
- https://openstax.org/details/books/anatomy-and-physiology-2e

`plates/plate-01.webp` through `plate-08.webp` are original orthographic renderings of the bundled male surface meshes for the heart, scapula, femur, mandible, kidney, liver, cerebellum and sternum. They are labeled as still images in the image quiz. The separate model-identification activity picks a visible mesh in the live viewer. The images use shaded study colors and the images and underlying geometry are available under CC BY 4.0. Original datasets: BodyParts3D © The Database Center for Life Science. Mesh adaptation: Open Anatomy 3D. Regional repacking and plate rendering: Lucky Anatomy 3D. Underlying attribution and adaptation information: `../models/OPEN-ANATOMY-ATTRIBUTION.md`.

- https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- https://github.com/MervinR07/open-anatomy-3d
- https://creativecommons.org/licenses/by/4.0/
