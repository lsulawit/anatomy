# Lucky Anatomy 3D — Ultimate Atlas V3

เว็บกายวิภาคสำหรับเรียนศัพท์จีน พินอิน ไทย อังกฤษ พร้อม Motion Lab 15 ท่า แฟลชการ์ด และแบบทดสอบ

## เริ่มใช้

- **offline.html**: ไฟล์เว็บเดี่ยว เปิดในเบราว์เซอร์ได้โดยไม่ต้องใช้อินเทอร์เน็ต (แผนผัง 3D เท่านั้น ไม่ใช่ HD) บางแอปดูไฟล์บน iOS อาจไม่อนุญาต JavaScript ให้ใช้เว็บไซต์ที่ deploy แล้วใน Safari แทน
- **index.html**: รุ่นเต็มสำหรับ GitHub Pages / HTTP server ที่ใช้โมเดล HD และ Three.js เมื่อเข้าถึงไฟล์ได้

### นำขึ้น GitHub Pages
1. แตก ZIP และสร้าง repository ใหม่ เช่น `Lucky-Anatomy`.
2. นำทุกไฟล์และโฟลเดอร์ใน ZIP (รวม `.github` และ `.nojekyll`) ไปไว้ที่ root ของ branch `main`.
3. Settings → Pages → Build and deployment → Source → GitHub Actions.
4. Actions → Lucky Anatomy HD Pages → Run workflow. หรือ push ไป branch `main`.
5. เมื่อ deploy สำเร็จ เปิด URL ที่ GitHub Pages แสดง

Workflow พยายามดาวน์โหลด GLB สามไฟล์ตาม license ของเจ้าของงานและเก็บ Three.js r170 แบบ pinned ไว้ในเว็บ หากโมเดลบางตัวดาวน์โหลดไม่ได้ยังคง deploy แผนผังได้. หากไม่ใช้ Actions สามารถ Deploy from a branch → main / root ได้เช่นกัน โดย HD จะพยายามโหลดผ่าน CDN.

### เรียกใช้บนเครื่อง
```bash
python -m http.server 8000
```
เปิด `http://localhost:8000/` ใน browser. ใช้ `bash scripts/fetch-models.sh` เพื่อดาวน์โหลดโมเดลไว้ใน `models/` (ต้องมี curl, Python และอินเทอร์เน็ต). ใช้ `python scripts/build-offline.py` เมื่อต้องการสร้าง `offline.html` ใหม่จาก source.

## V3 features
- Dashboard โทน midnight navy / cyan / gold / violet, ตัวเลือกเลเยอร์สองฝั่ง, มุมมอง 6 ทิศ, ปุ่มหมุน/เลื่อน/ซูม/รีเซ็ต, ป้ายชื่อ, ค้นหา, โหมดแยกศัพท์/โครงสร้าง, responsive.
- โมเดล 3D เชิงแผนผัง 739 ชิ้น พร้อม 12 หมวดระบบ. Canvas fallback หาก WebGL ไม่พร้อม.
- 254 รายการศัพท์พร้อมภาษาจีน พินอิน ไทย อังกฤษ และคำอธิบายหน้าที่. เพิ่มศัพท์กล้ามเนื้อชั้นลึก กระดูก เส้นประสาทสมอง และจักษุกายวิภาคจาก V2.
- HD loader: Écorché (กล้ามเนื้อและกระดูก) และ Open Anatomy 3D (male/female). ช่องค้นหาโครงสร้างต้นฉบับ HD ใช้ชื่อ mesh จริงจากไฟล์ที่โหลด และแสดงคำแปลในคลังเมื่อจับคู่ได้.
- Motion Lab: idle, jump, push-up, 67 emote, squat, walk, wave, double biceps, jumping jack, lunge, biceps curl, lateral raise, high knee, trunk rotation, calf raise. ปรับความเร็ว, play/pause, seek, step 1/30 วินาที, แสดงองศาการหมุนโมเดล และไฮไลต์กล้ามเนื้อที่เกี่ยวข้องตามรายการการเรียน.
- แฟลชการ์ดและบันทึกว่าจำได้ใน localStorage; เลือกระบบหรือทบทวนคำที่ยังไม่จำได้. แบบทดสอบสุ่ม 10 ข้อพร้อมคำอธิบายและสวิตช์คำแปล.

## ข้อจำกัด
- โมเดล HD จากภายนอก **ไม่ได้บรรจุใน ZIP**; แหล่งที่มาของโครงการและ path ตรวจสอบกับเอกสารผู้เผยแพร่แล้ว แต่สภาพแวดล้อมสร้างไฟล์ไม่อนุญาตให้ดาวน์โหลด GLB และ Three.js จาก CDN จึงไม่ได้ทดสอบการเรนเดอร์ HD จริง. หน้าเว็บสลับเป็นแผนผังเมื่อโหลดไม่ได้. ความครอบคลุมของ HD ขึ้นกับชุดโมเดล; ไม่ใช่ทุกโครงสร้างมีคำแปล 4 รูปแบบหรือแยกชิ้นใน Local.
- ท่าทางเป็นการจำลองด้วยการหมุนข้อต่อ (approximate kinematics), ไม่ใช่ motion capture, ไม่ได้จำลองการหดตัวจริง ความยืดหยุ่น แรงกด ข้อจำกัดทางชีวกลศาสตร์ หรือการสัมผัสพื้นด้วย IK. ท่า 67 เป็นการตีความท่าสลับมือ ไม่ได้ rig นิ้วแยกทุกข้อ. ตัวเลของศาเป็นค่าจากโมเดล ไม่ใช่ clinical ROM. สีทองหมายถึงกล้ามเนื้อในรายการเรียน ไม่ใช่ค่า EMG หรือแรงหดตัว.
- การทดสอบ browser ใน Chromium headless ทดสอบรุ่น offline ด้วย Canvas fallback; ไม่ได้ทดสอบ Safari/iPad จริง. ความเร็วและรูปร่าง HD ในอุปกรณ์จริงอาจแตกต่างกัน.
- เพื่อการเรียนเท่านั้น ไม่ใช่เครื่องมือวินิจฉัย/วางแผนการรักษา; ไม่ได้รับการรับรองคำแปลโดยผู้เชี่ยวชาญทุกคำ.

## Tests
`npm test` ตรวจ JavaScript syntax, 12 systems, 254 unique terms, 739 pieces, motion matrices และ term references 15 cycles, HTML IDs. `TEST-REPORT.md` มีขอบเขตทดสอบจริง. ดู `ATTRIBUTION.md` สำหรับลิขสิทธิ์และแหล่งที่มา.
