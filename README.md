# Lucky Anatomy · 3D Human Atlas

เว็บสื่อเรียนกายวิภาค 3D ภาษาไทย จีน พินอิน อังกฤษ — static site, native WebGL, no external JS libraries, no API key.

## เปิดใช้งาน
- GitHub Pages: สร้าง repository ใหม่ เช่น `Lucky-Anatomy` แล้วอัปโหลดไฟล์ทั้งหมดใน ZIP (ให้ `index.html` อยู่ที่ root ของ repository) จากนั้น Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save.
- Local: แตก ZIP แล้วรัน `python -m http.server 8000` ในโฟลเดอร์ที่มี `index.html` จากนั้นเปิด `http://localhost:8000` (ไม่เปิดผ่าน file:// เพราะ JavaScript modules ต้องใช้ HTTP origin)
- Safari/iPad, Chrome, Edge และ Firefox ที่รองรับ WebGL; หาก WebGL ใช้ไม่ได้ จะลองใช้ภาพฉาย 3D แบบ Canvas (รายละเอียดลดลง); คลังศัพท์/ข้อสอบยังใช้งานได้

## Features
12 learning categories; click-select procedural 3D structures; orbit/zoom/pinch; layer selection; isolate, focus, front/back/side, ghost outline, auto rotate and labels; separate male/female reproductive views; multilingual search, saved terms (localStorage); randomized quiz, toggles for pinyin and Thai, instant explanation.

## Important limits
Educational schematic model constructed from ellipsoids and tubes; no scanned or clinically validated meshes. Body proportions, attachment sites, routes, shape, and microanatomy are approximate. Not a complete representation of every bone, muscle, nerve, vessel or organ substructure. Some glossary terms have no standalone 3D mesh, as indicated in the UI. No medical diagnosis or procedural guidance. Translations and descriptions should be checked against course materials.

## References for further study
- FIPAT / IFAA anatomical terminologies: https://ifaa.net/committees/anatomical-terminology-fipat/fipat-ifaa-terminologies/
- OpenStax Anatomy & Physiology 2e: https://openstax.org/books/anatomy-and-physiology-2e/pages/1-introduction

Original schematic geometry and original brief learning summaries; no external model assets or third-party fonts included. The cited works are references for terminology and further reading, not imported datasets.
