// Orthographic images of the same anatomic surfaces as the interactive atlas.
const rows = [
 ['heart','สังเกตปลายแหลมของหัวใจ และแยกรูปร่างทั้งอวัยวะออกจากหลอดเลือดที่ต่อกับฐาน'],
 ['scapula','กระดูกแบนรูปสามเหลี่ยมนี้มีสันสะบักด้านหลัง'],
 ['femur','สังเกตหัวกระดูกต้นขาที่ต่อกับคอกระดูก และปุ่มปลายล่างที่ร่วมสร้างข้อเข่า'],
 ['mandible','มองหาส่วนโค้งของตัวกระดูกกับส่วน ramus ที่ยกขึ้นสองข้าง'],
 ['kidney','มองหารอยเว้าด้านในตรงขั้วไตบนอวัยวะรูปเมล็ดถั่ว'],
 ['liver','สังเกตรูปร่างอวัยวะเนื้อแน่นและขนาดกลีบขวาที่เด่นกว่า'],
 ['cerebellum','มองหาริ้วแคบจำนวนมากของสมองน้อย'],
 ['sternum','จำจากบนลงล่าง manubrium → body → xiphoid process']
];
export const plates=rows.map(([target,cue],i)=>({id:`plate-${i+1}`,target,cue,file:`./plates/plate-${String(i+1).padStart(2,'0')}.webp`,credit:'ภาพฉายจากโมเดล BodyParts3D © DBCLS / Open Anatomy 3D · CC BY 4.0'}));
