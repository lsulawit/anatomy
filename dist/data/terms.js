// English | Chinese | Pinyin | Thai | Thai function / location. Original study summaries.
export const systems = [
 ['skeletal','骨骼系统','Gǔgé xìtǒng','ระบบกระดูก','Skeletal','#e8d9ae','骨'],
 ['muscular','肌肉系统','Jīròu xìtǒng','ระบบกล้ามเนื้อ','Muscular','#ff827d','肌'],
 ['nervous','神经系统','Shénjīng xìtǒng','ระบบประสาท','Nervous','#f9d66b','神'],
 ['cardio','心血管系统','Xīnxuèguǎn xìtǒng','ระบบหัวใจและหลอดเลือด','Cardiovascular','#ff647b','心'],
 ['respiratory','呼吸系统','Hūxī xìtǒng','ระบบหายใจ','Respiratory','#82c7ed','肺'],
 ['digestive','消化系统','Xiāohuà xìtǒng','ระบบย่อยอาหาร','Digestive','#e9a46c','胃'],
 ['urinary','泌尿系统','Mìniào xìtǒng','ระบบปัสสาวะ','Urinary','#e58bd2','肾'],
 ['endocrine','内分泌系统','Nèifēnmì xìtǒng','ระบบต่อมไร้ท่อ','Endocrine','#c49bff','腺'],
 ['lymph','淋巴系统','Línbā xìtǒng','ระบบน้ำเหลือง','Lymphatic','#75e5a5','淋'],
 ['integument','皮肤系统','Pífū xìtǒng','ระบบผิวหนัง','Integumentary','#dda59a','皮'],
 ['reproductive','生殖系统','Shēngzhí xìtǒng','ระบบสืบพันธุ์','Reproductive','#ff9fbf','生'],
 ['sensory','感觉器官','Gǎnjué qìguān','อวัยวะรับความรู้สึก','Sensory','#6de9e1','觉']
];
const raw = {
skeletal:`skull|Skull|颅骨|lúgǔ|กะโหลกศีรษะ|ปกป้องสมองและเป็นโครงสร้างใบหน้า
frontal|Frontal bone|额骨|égǔ|กระดูกหน้าผาก|ประกอบเป็นหน้าผากและหลังคาเบ้าตา
parietal|Parietal bone|顶骨|dǐnggǔ|กระดูกข้างขม่อม|สร้างส่วนบนและด้านข้างกะโหลก
occipital|Occipital bone|枕骨|zhěngǔ|กระดูกท้ายทอย|มีช่อง foramen magnum ให้ไขสันหลังผ่าน
temporal|Temporal bone|颞骨|niègǔ|กระดูกขมับ|อยู่ด้านข้างกะโหลกและเกี่ยวข้องกับหู
mandible|Mandible|下颌骨|xiàhégǔ|กระดูกขากรรไกรล่าง|เคลื่อนไหวในการบดเคี้ยว
maxilla|Maxilla|上颌骨|shànghégǔ|กระดูกขากรรไกรบน|รองรับฟันบนและพื้นเบ้าตา
zygomatic|Zygomatic bone|颧骨|quángǔ|กระดูกโหนกแก้ม|สร้างโหนกแก้ม
nasalbone|Nasal bone|鼻骨|bí gǔ|กระดูกจมูก|สร้างสันจมูกส่วนกระดูก
spine|Vertebral column|脊柱|jǐzhù|กระดูกสันหลัง|รับน้ำหนักและปกป้องไขสันหลัง
cervical|Cervical vertebrae|颈椎|jǐngzhuī|กระดูกสันหลังคอ|ปกติ 7 ชิ้น C1–C7
atlas|Atlas|寰椎|huánzhuī|กระดูกคอข้อที่ 1|รองรับกะโหลก
axis|Axis|枢椎|shūzhuī|กระดูกคอข้อที่ 2|มี dens ช่วยการหมุนศีรษะ
thoracic|Thoracic vertebrae|胸椎|xiōngzhuī|กระดูกสันหลังอก|ปกติ 12 ชิ้น เชื่อมกับซี่โครง
lumbar|Lumbar vertebrae|腰椎|yāozhuī|กระดูกสันหลังเอว|ปกติ 5 ชิ้น รับน้ำหนักมาก
sacrum|Sacrum|骶骨|dǐgǔ|กระดูกกระเบนเหน็บ|เชื่อมสันหลังกับกระดูกเชิงกราน
coccyx|Coccyx|尾骨|wěigǔ|กระดูกก้นกบ|ส่วนปลายกระดูกสันหลัง
rib|Ribs|肋骨|lèigǔ|กระดูกซี่โครง|ปกติ 12 คู่ ปกป้องอวัยวะทรวงอก
sternum|Sternum|胸骨|xiōnggǔ|กระดูกอก|เชื่อมกระดูกอ่อนซี่โครงด้านหน้า
clavicle|Clavicle|锁骨|suǒgǔ|กระดูกไหปลาร้า|เชื่อมแขนกับลำตัว
scapula|Scapula|肩胛骨|jiānjiǎgǔ|กระดูกสะบัก|ร่วมสร้างข้อไหล่
humerus|Humerus|肱骨|gōnggǔ|กระดูกต้นแขน|เชื่อมข้อไหล่และข้อศอก
radius|Radius|桡骨|ráogǔ|กระดูกเรเดียส|อยู่ด้านนิ้วหัวแม่มือในท่ากายวิภาค
ulna|Ulna|尺骨|chǐgǔ|กระดูกอัลนา|อยู่ด้านนิ้วก้อย
carpal|Carpal bones|腕骨|wàngǔ|กระดูกข้อมือ|ข้อมือมี 8 ชิ้นต่อข้าง
metacarpal|Metacarpals|掌骨|zhǎnggǔ|กระดูกฝ่ามือ|มี 5 ชิ้นต่อข้าง
phalanges|Phalanges of hand|手指骨|shǒuzhǐgǔ|กระดูกนิ้วมือ|มี 14 ชิ้นต่อข้าง
pelvis|Pelvis|骨盆|gǔpén|กระดูกเชิงกราน|รับน้ำหนักและปกป้องอวัยวะอุ้งเชิงกราน
ilium|Ilium|髂骨|qiàgǔ|กระดูกปีกสะโพก|ส่วนบนของกระดูกสะโพก
ischium|Ischium|坐骨|zuògǔ|กระดูกนั่ง|ส่วนล่างด้านหลังของกระดูกสะโพก
pubis|Pubis|耻骨|chǐgǔ|กระดูกหัวหน่าว|ส่วนหน้าของกระดูกสะโพก
femur|Femur|股骨|gǔgǔ|กระดูกต้นขา|กระดูกยาวจากสะโพกถึงเข่า
patella|Patella|髌骨|bìngǔ|กระดูกสะบ้า|เพิ่มประสิทธิภาพกลไกเหยียดเข่า
tibia|Tibia|胫骨|jìnggǔ|กระดูกหน้าแข้ง|กระดูกขาส่วนล่างด้านใน รับน้ำหนักหลัก
fibula|Fibula|腓骨|féigǔ|กระดูกน่อง|กระดูกขาส่วนล่างด้านนอก
tarsal|Tarsal bones|跗骨|fūgǔ|กระดูกข้อเท้า|ประกอบด้วยกระดูก 7 ชิ้นต่อข้าง
calcaneus|Calcaneus|跟骨|gēngǔ|กระดูกส้นเท้า|รับแรงที่ส้นเท้า
metatarsal|Metatarsals|跖骨|zhígǔ|กระดูกฝ่าเท้า|กระดูกฝ่าเท้า 5 ชิ้นต่อข้าง
footphalanges|Phalanges of foot|趾骨|zhǐgǔ|กระดูกนิ้วเท้า|มี 14 ชิ้นต่อข้าง`,
muscular:`frontalis|Frontal belly|额肌|éjī|กล้ามเนื้อหน้าผาก|ยกคิ้วและทำให้หน้าผากย่น
orbicularis|Orbicularis oculi|眼轮匝肌|yǎn lúnzājī|กล้ามเนื้อวงรอบตา|ปิดเปลือกตา
masseter|Masseter|咬肌|yǎojī|กล้ามเนื้อแมสซีเตอร์|ยกขากรรไกรล่างเพื่อบดเคี้ยว
scm|Sternocleidomastoid|胸锁乳突肌|xiōngsuǒ rǔtūjī|กล้ามเนื้อสเตอร์โนไคลโดมาสตอยด์|หมุนศีรษะไปด้านตรงข้ามและช่วยงอคอ
trapezius|Trapezius|斜方肌|xiéfāngjī|กล้ามเนื้อทราพีเซียส|ควบคุมการยกและหมุนสะบัก
deltoid|Deltoid|三角肌|sānjiǎojī|กล้ามเนื้อหัวไหล่|กางแขน โดยเฉพาะส่วนกลาง
pectoralis|Pectoralis major|胸大肌|xiōngdàjī|กล้ามเนื้ออกใหญ่|หุบและหมุนต้นแขนเข้าด้านใน
serratus|Serratus anterior|前锯肌|qiánjùjī|กล้ามเนื้อฟันเลื่อยหน้า|ดันสะบักไปด้านหน้า
biceps|Biceps brachii|肱二头肌|gōng èrtóujī|กล้ามเนื้อไบเซปส์|งอศอกและหงายปลายแขน
triceps|Triceps brachii|肱三头肌|gōng sāntóujī|กล้ามเนื้อไตรเซปส์|เหยียดข้อศอก
brachialis|Brachialis|肱肌|gōngjī|กล้ามเนื้อเบรเคียลิส|งอข้อศอก
brachioradialis|Brachioradialis|肱桡肌|gōngráojī|กล้ามเนื้อเบรคิโอเรเดียลิส|ช่วยงอศอกในท่ากลาง
foreflex|Forearm flexors|前臂屈肌群|qiánbì qūjīqún|กลุ่มกล้ามเนื้องอปลายแขน|งอข้อมือและนิ้ว
foreext|Forearm extensors|前臂伸肌群|qiánbì shēnjīqún|กลุ่มกล้ามเนื้อเหยียดปลายแขน|เหยียดข้อมือและนิ้ว
rectus|Rectus abdominis|腹直肌|fùzhíjī|กล้ามเนื้อหน้าท้องตรง|งอลำตัวและเพิ่มแรงดันช่องท้อง
oblique|External oblique|腹外斜肌|fùwàixiéjī|กล้ามเนื้อหน้าท้องเฉียงนอก|หมุนลำตัวไปด้านตรงข้าม
latissimus|Latissimus dorsi|背阔肌|bèikuòjī|กล้ามเนื้อหลังส่วนกว้าง|หุบและเหยียดต้นแขน
erector|Erector spinae|竖脊肌|shùjǐjī|กลุ่มกล้ามเนื้อเหยียดสันหลัง|เหยียดและพยุงกระดูกสันหลัง
multifidus|Multifidus|多裂肌|duōlièjī|กล้ามเนื้อมัลติฟิดัส|ช่วยเสถียรภาพของข้อกระดูกสันหลัง
iliopsoas|Iliopsoas|髂腰肌|qiàyāojī|กล้ามเนื้ออิลิโอโซแอส|งอข้อสะโพก
gluteus|Gluteus maximus|臀大肌|túndàjī|กล้ามเนื้อก้นใหญ่|เหยียดข้อสะโพก
glutemed|Gluteus medius|臀中肌|túnzhōngjī|กล้ามเนื้อก้นกลาง|กางสะโพกและพยุงเชิงกราน
piriformis|Piriformis|梨状肌|lí zhuàngjī|กล้ามเนื้อพิริฟอร์มิส|ช่วยหมุนสะโพกออกด้านนอก
sartorius|Sartorius|缝匠肌|féngjiàngjī|กล้ามเนื้อซาร์ทอเรียส|ช่วยงอและหมุนสะโพก รวมทั้งงอเข่า
quadriceps|Quadriceps femoris|股四头肌|gǔ sìtóujī|กล้ามเนื้อต้นขาด้านหน้า 4 มัด|เหยียดเข่า
rectfem|Rectus femoris|股直肌|gǔzhíjī|กล้ามเนื้อเรคตัสเฟมอริส|งอสะโพกและเหยียดเข่า
vastlat|Vastus lateralis|股外侧肌|gǔwàicèjī|กล้ามเนื้อต้นขาด้านนอก|เหยียดเข่า
vastmed|Vastus medialis|股内侧肌|gǔnèicèjī|กล้ามเนื้อต้นขาด้านใน|เหยียดเข่า
adductor|Hip adductors|大腿内收肌群|dàtuǐ nèishōu jīqún|กลุ่มกล้ามเนื้อหุบสะโพก|หุบต้นขา
hamstrings|Hamstrings|腘绳肌群|guóshéng jīqún|กลุ่มกล้ามเนื้อต้นขาด้านหลัง|งอเข่าและส่วนใหญ่เหยียดสะโพก
bicepsfem|Biceps femoris|股二头肌|gǔ èrtóujī|กล้ามเนื้อไบเซปส์เฟมอริส|งอเข่า
semimem|Semimembranosus|半膜肌|bànmójī|กล้ามเนื้อเซมิมեմբราโนซัส|งอเข่าและเหยียดสะโพก
semiten|Semitendinosus|半腱肌|bànjiànjī|กล้ามเนื้อเซมิเทนดิโนซัส|งอเข่าและเหยียดสะโพก
gastro|Gastrocnemius|腓肠肌|féichángjī|กล้ามเนื้อน่องชั้นตื้น|กระดกปลายเท้าลงและช่วยงอเข่า
soleus|Soleus|比目鱼肌|bǐmùyújī|กล้ามเนื้อโซเลียส|กระดกปลายเท้าลงและช่วยยืน
anttib|Tibialis anterior|胫骨前肌|jìnggǔ qiánjī|กล้ามเนื้อหน้าแข้ง|กระดกปลายเท้าขึ้น
achilles|Calcaneal tendon|跟腱|gēnjiàn|เอ็นร้อยหวาย|ส่งแรงกล้ามเนื้อน่องไปยังส้นเท้า`,
nervous:`brain|Brain|脑|nǎo|สมอง|ประมวลผลและควบคุมการทำงานของร่างกาย
cerebrum|Cerebrum|大脑|dànǎo|สมองใหญ่|เกี่ยวข้องกับการคิด ความจำ และการเคลื่อนไหวโดยสมัครใจ
cerebellum|Cerebellum|小脑|xiǎonǎo|สมองน้อย|ประสานการเคลื่อนไหวและการทรงตัว
brainstem|Brainstem|脑干|nǎogàn|ก้านสมอง|มีศูนย์ควบคุมการหายใจและการทำงานพื้นฐาน
spinalcord|Spinal cord|脊髓|jǐsuǐ|ไขสันหลัง|ส่งสัญญาณระหว่างสมองและร่างกายและมีวงจรรีเฟล็กซ์
spinalnerve|Spinal nerves|脊神经|jǐshénjīng|เส้นประสาทไขสันหลัง|ปกติ 31 คู่
postramus|Posterior ramus|脊神经后支|jǐshénjīng hòuzhī|แขนงหลังของเส้นประสาทไขสันหลัง|เลี้ยงกล้ามเนื้อหลังชั้นลึกและผิวหนังหลัง
antram|Anterior ramus|脊神经前支|jǐshénjīng qiánzhī|แขนงหน้าของเส้นประสาทไขสันหลัง|เลี้ยงผนังลำตัวด้านหน้าและด้านข้างและแขนขา
brachplex|Brachial plexus|臂丛|bìcóng|ข่ายประสาทแขน|โดยทั่วไปมาจาก C5–T1
median|Median nerve|正中神经|zhèngzhōng shénjīng|เส้นประสาทมีเดียน|เลี้ยงกล้ามเนื้อปลายแขนหลายมัดและมือบางส่วน
ulnar|Ulnar nerve|尺神经|chǐ shénjīng|เส้นประสาทอัลนาร์|เลี้ยงกล้ามเนื้อมือหลายมัด
radial|Radial nerve|桡神经|ráo shénjīng|เส้นประสาทเรเดียล|เลี้ยงกล้ามเนื้อเหยียดแขนและปลายแขน
axillary|Axillary nerve|腋神经|yè shénjīng|เส้นประสาทแอกซิลลารี|เลี้ยงเดลทอยด์และเทอรีสไมเนอร์
sciatic|Sciatic nerve|坐骨神经|zuògǔ shénjīng|เส้นประสาทไซอาติก|เส้นประสาทใหญ่ของต้นขาด้านหลัง
femoralnerve|Femoral nerve|股神经|gǔ shénjīng|เส้นประสาทเฟมอรัล|เลี้ยงกล้ามเนื้อต้นขาด้านหน้า
tibialnerve|Tibial nerve|胫神经|jìng shénjīng|เส้นประสาททิเบียล|เลี้ยงกล้ามเนื้อขาด้านหลังและฝ่าเท้า
fibularnerve|Common fibular nerve|腓总神经|féi zǒng shénjīng|เส้นประสาทไฟบูลาร์ร่วม|แตกแขนงเลี้ยงขาด้านหน้าและด้านข้าง
cluneal|Superior cluneal nerves|臀上皮神经|túnshàngpí shénjīng|เส้นประสาทผิวหนังก้นส่วนบน|แขนงรับความรู้สึกที่ข้ามขอบกระดูกอิเลียมด้านหลัง
optic|Optic nerve|视神经|shì shénjīng|เส้นประสาทตา|คู่ที่ II ส่งสัญญาณการมองเห็น
vagus|Vagus nerve|迷走神经|mízǒu shénjīng|เส้นประสาทเวกัส|คู่ที่ X มีใยพาราซิมพาเทติกไปอวัยวะทรวงอกและช่องท้อง
facial|Facial nerve|面神经|miàn shénjīng|เส้นประสาทใบหน้า|คู่ที่ VII ควบคุมกล้ามเนื้อแสดงสีหน้า
trigeminal|Trigeminal nerve|三叉神经|sānchā shénjīng|เส้นประสาทไตรเจมินัล|คู่ที่ V รับความรู้สึกใบหน้าและควบคุมกล้ามเนื้อเคี้ยว`,
cardio:`heart|Heart|心脏|xīnzàng|หัวใจ|สูบฉีดเลือดไปปอดและทั่วร่างกาย
ra|Right atrium|右心房|yòu xīnfáng|หัวใจห้องบนขวา|รับเลือดดำจากระบบไหลเวียนร่างกาย
rv|Right ventricle|右心室|yòu xīnshì|หัวใจห้องล่างขวา|สูบเลือดไปปอด
la|Left atrium|左心房|zuǒ xīnfáng|หัวใจห้องบนซ้าย|รับเลือดจากหลอดเลือดดำปอด
lv|Left ventricle|左心室|zuǒ xīnshì|หัวใจห้องล่างซ้าย|สูบเลือดเข้าสู่เอออร์ตา
aorta|Aorta|主动脉|zhǔdòngmài|หลอดเลือดแดงใหญ่|นำเลือดจากหัวใจซ้ายสู่ร่างกาย
pulmonaryartery|Pulmonary artery|肺动脉|fèi dòngmài|หลอดเลือดแดงปอด|นำเลือดจากหัวใจขวาไปปอด
pulmonaryvein|Pulmonary veins|肺静脉|fèi jìngmài|หลอดเลือดดำปอด|นำเลือดจากปอดสู่หัวใจซ้าย
svc|Superior vena cava|上腔静脉|shàngqiāng jìngmài|หลอดเลือดดำใหญ่ส่วนบน|รับเลือดจากร่างกายส่วนบน
ivc|Inferior vena cava|下腔静脉|xiàqiāng jìngmài|หลอดเลือดดำใหญ่ส่วนล่าง|รับเลือดจากร่างกายส่วนล่าง
carotid|Common carotid artery|颈总动脉|jǐng zǒng dòngmài|หลอดเลือดแดงคาโรติดร่วม|นำเลือดสู่ศีรษะและคอ
jugular|Internal jugular vein|颈内静脉|jǐng nèi jìngmài|หลอดเลือดดำจูกูลาร์ภายใน|ระบายเลือดจากสมองและศีรษะ
subclavian|Subclavian artery|锁骨下动脉|suǒgǔxià dòngmài|หลอดเลือดแดงใต้ไหปลาร้า|ส่งเลือดไปแขน
brachial|Brachial artery|肱动脉|gōng dòngmài|หลอดเลือดแดงต้นแขน|หลอดเลือดแดงหลักของต้นแขน
radialartery|Radial artery|桡动脉|ráo dòngmài|หลอดเลือดแดงเรเดียล|คลำชีพจรบริเวณข้อมือด้านนิ้วหัวแม่มือ
femoralartery|Femoral artery|股动脉|gǔ dòngmài|หลอดเลือดแดงต้นขา|ส่งเลือดไปขาส่วนล่าง
femoralvein|Femoral vein|股静脉|gǔ jìngmài|หลอดเลือดดำต้นขา|ระบายเลือดจากขา
popliteal|Popliteal artery|腘动脉|guó dòngmài|หลอดเลือดแดงหลังเข่า|ต่อจากหลอดเลือดแดงต้นขา
coronary|Coronary arteries|冠状动脉|guānzhuàng dòngmài|หลอดเลือดแดงโคโรนารี|นำเลือดไปเลี้ยงกล้ามเนื้อหัวใจ`,
respiratory:`nasalcavity|Nasal cavity|鼻腔|bíqiāng|โพรงจมูก|กรอง เพิ่มความชื้น และปรับอุณหภูมิอากาศ
pharynx|Pharynx|咽|yān|คอหอย|ทางผ่านของอากาศและอาหาร
larynx|Larynx|喉|hóu|กล่องเสียง|เกี่ยวข้องกับการสร้างเสียงและปกป้องทางเดินหายใจ
trachea|Trachea|气管|qìguǎn|หลอดลมคอ|นำอากาศไปหลอดลมหลัก
bronchus|Main bronchi|主支气管|zhǔ zhīqìguǎn|หลอดลมหลัก|นำอากาศเข้าแต่ละปอด
lung|Lungs|肺|fèi|ปอด|แลกเปลี่ยนออกซิเจนและคาร์บอนไดออกไซด์
rightlung|Right lung|右肺|yòufèi|ปอดขวา|มี 3 กลีบ
leftlung|Left lung|左肺|zuǒfèi|ปอดซ้าย|มี 2 กลีบและรอยเว้าหัวใจ
alveoli|Alveoli|肺泡|fèipào|ถุงลมปอด|บริเวณแลกเปลี่ยนแก๊สกับเส้นเลือดฝอย
pleura|Pleura|胸膜|xiōngmó|เยื่อหุ้มปอด|ลดแรงเสียดทานขณะหายใจ
diaphragm|Diaphragm|膈肌|géjī|กะบังลม|กล้ามเนื้อหลักของการหายใจเข้า`,
digestive:`mouth|Oral cavity|口腔|kǒuqiāng|ช่องปาก|รับและบดอาหาร
tongue|Tongue|舌|shé|ลิ้น|รับรส ช่วยกลืนและพูด
parotid|Parotid gland|腮腺|sāixiàn|ต่อมน้ำลายพาโรติด|ผลิตน้ำลายบริเวณหน้าใบหู
esophagus|Esophagus|食管|shíguǎn|หลอดอาหาร|ส่งอาหารสู่กระเพาะ
stomach|Stomach|胃|wèi|กระเพาะอาหาร|คลุกเคล้าอาหารกับกรดและเอนไซม์
liver|Liver|肝|gān|ตับ|สร้างน้ำดีและควบคุมเมแทบอลิซึมหลายชนิด
gallbladder|Gallbladder|胆囊|dǎnnáng|ถุงน้ำดี|เก็บและทำให้น้ำดีเข้มข้น
pancreas|Pancreas|胰腺|yíxiàn|ตับอ่อน|สร้างเอนไซม์ย่อยอาหารและฮอร์โมน
smallintestine|Small intestine|小肠|xiǎocháng|ลำไส้เล็ก|ย่อยและดูดซึมสารอาหารส่วนใหญ่
duodenum|Duodenum|十二指肠|shí'èrzhǐcháng|ลำไส้เล็กส่วนต้น|รับน้ำดีและน้ำย่อยตับอ่อน
jejunum|Jejunum|空肠|kōngcháng|ลำไส้เล็กส่วนกลาง|ดูดซึมสารอาหาร
ileum|Ileum|回肠|huícháng|ลำไส้เล็กส่วนปลาย|ดูดซึมวิตามิน B12 และเกลือน้ำดี
colon|Colon|结肠|jiécháng|ลำไส้ใหญ่ส่วนโคลอน|ดูดซึมน้ำและเกลือแร่
cecum|Cecum|盲肠|mángcháng|ลำไส้ใหญ่ส่วนต้น|รับสิ่งที่ผ่านจากไอเลียม
appendix|Vermiform appendix|阑尾|lánwěi|ไส้ติ่ง|มีเนื้อเยื่อน้ำเหลืองและยื่นจากซีคัม
ascending|Ascending colon|升结肠|shēng jiécháng|ลำไส้ใหญ่ขาขึ้น|อยู่ด้านขวาของร่างกาย
transverse|Transverse colon|横结肠|héng jiécháng|ลำไส้ใหญ่ขวาง|พาดช่องท้องส่วนบน
descending|Descending colon|降结肠|jiàng jiécháng|ลำไส้ใหญ่ขาลง|อยู่ด้านซ้ายของร่างกาย
sigmoid|Sigmoid colon|乙状结肠|yǐzhuàng jiécháng|ลำไส้ใหญ่ส่วนซิกมอยด์|เชื่อมโคลอนขาลงกับไส้ตรง
rectum|Rectum|直肠|zhícháng|ไส้ตรง|เก็บอุจจาระก่อนขับถ่าย
anus|Anus|肛门|gāngmén|ทวารหนัก|ช่องออกของอุจจาระ`,
urinary:`kidney|Kidneys|肾|shèn|ไต|กรองเลือด ควบคุมน้ำและอิเล็กโทรไลต์
renalpelvis|Renal pelvis|肾盂|shènyú|กรวยไต|รวบรวมปัสสาวะก่อนเข้าสู่ท่อไต
nephron|Nephron|肾单位|shèn dānwèi|หน่วยไต|หน่วยกรองและปรับองค์ประกอบน้ำปัสสาวะ
ureter|Ureters|输尿管|shūniàoguǎn|ท่อไต|ลำเลียงปัสสาวะสู่กระเพาะปัสสาวะ
bladder|Urinary bladder|膀胱|pángguāng|กระเพาะปัสสาวะ|เก็บปัสสาวะ
urethra|Urethra|尿道|niàodào|ท่อปัสสาวะ|นำปัสสาวะออกนอกร่างกาย`,
endocrine:`pituitary|Pituitary gland|垂体|chuítǐ|ต่อมใต้สมอง|หลั่งฮอร์โมนควบคุมหลายระบบ
pineal|Pineal gland|松果体|sōngguǒtǐ|ต่อมไพเนียล|หลั่งเมลาโทนิน
hypothalamus|Hypothalamus|下丘脑|xiàqiūnǎo|ไฮโปทาลามัส|เชื่อมระบบประสาทและต่อมไร้ท่อ
thyroid|Thyroid gland|甲状腺|jiǎzhuàngxiàn|ต่อมไทรอยด์|สร้างฮอร์โมนควบคุมเมแทบอลิซึม
parathyroid|Parathyroid glands|甲状旁腺|jiǎzhuàng pángxiàn|ต่อมพาราไทรอยด์|ควบคุมแคลเซียมในเลือด
adrenal|Adrenal glands|肾上腺|shènshàngxiàn|ต่อมหมวกไต|สร้างฮอร์โมนสเตียรอยด์และแคทีโคลามีน
islets|Pancreatic islets|胰岛|yídǎo|กลุ่มเซลล์ไอส์เลตตับอ่อน|หลั่งอินซูลินและกลูคากอน`,
lymph:`lymphnode|Lymph nodes|淋巴结|línbājié|ต่อมน้ำเหลือง|กรองน้ำเหลืองและเป็นที่ทำงานของเซลล์ภูมิคุ้มกัน
lymphvessel|Lymphatic vessels|淋巴管|línbāguǎn|หลอดน้ำเหลือง|นำของเหลวจากเนื้อเยื่อกลับสู่กระแสเลือด
spleen|Spleen|脾|pí|ม้าม|กรองเลือดและทำงานด้านภูมิคุ้มกัน
thymus|Thymus|胸腺|xiōngxiàn|ต่อมไทมัส|เกี่ยวข้องกับการเจริญของทีลิมโฟไซต์
thoracicduct|Thoracic duct|胸导管|xiōngdǎoguǎn|ท่อน้ำเหลืองทรวงอก|ระบายน้ำเหลืองจากพื้นที่ส่วนใหญ่ของร่างกาย
tonsils|Tonsils|扁桃体|biǎntáotǐ|ต่อมทอนซิล|เนื้อเยื่อน้ำเหลืองบริเวณคอหอย`,
integument:`skin|Skin|皮肤|pífū|ผิวหนัง|ป้องกันร่างกาย ควบคุมอุณหภูมิ และรับความรู้สึก
epidermis|Epidermis|表皮|biǎopí|หนังกำพร้า|ชั้นนอกของผิวหนัง
dermis|Dermis|真皮|zhēnpí|หนังแท้|มีหลอดเลือด เส้นประสาท และคอลลาเจน
hypodermis|Subcutaneous tissue|皮下组织|píxià zǔzhī|เนื้อเยื่อใต้ผิวหนัง|มีไขมันและเนื้อเยื่อเกี่ยวพัน
hair|Hair|毛发|máofà|ขนและเส้นผม|ช่วยปกป้องและรับสัมผัส
nail|Nail|指甲|zhǐjia|เล็บ|ปกป้องปลายนิ้ว
sweat|Sweat gland|汗腺|hànxiàn|ต่อมเหงื่อ|สร้างเหงื่อช่วยควบคุมอุณหภูมิ
sebaceous|Sebaceous gland|皮脂腺|pízhīxiàn|ต่อมไขมัน|สร้างซีบัมหล่อลื่นผิวและขน`,
reproductive:`uterus|Uterus|子宫|zǐgōng|มดลูก|รองรับการฝังตัวและเจริญเติบโตของทารก
ovary|Ovary|卵巢|luǎncháo|รังไข่|สร้างเซลล์ไข่และฮอร์โมนเพศ
fallopian|Uterine tube|输卵管|shūluǎnguǎn|ท่อนำไข่|ลำเลียงไข่และเป็นตำแหน่งปฏิสนธิโดยทั่วไป
cervix|Cervix|子宫颈|zǐgōngjǐng|ปากมดลูก|ส่วนล่างของมดลูก
vagina|Vagina|阴道|yīndào|ช่องคลอด|เชื่อมปากมดลูกกับภายนอก
testis|Testis|睾丸|gāowán|อัณฑะ|สร้างอสุจิและเทสโทสเทอโรน
epididymis|Epididymis|附睾|fùgāo|หลอดเก็บอสุจิ|ช่วยให้อสุจิเจริญสมบูรณ์
vas|Ductus deferens|输精管|shūjīngguǎn|ท่อนำอสุจิ|ลำเลียงอสุจิ
prostate|Prostate|前列腺|qiánlièxiàn|ต่อมลูกหมาก|สร้างสารคัดหลั่งส่วนหนึ่งของน้ำอสุจิ
seminal|Seminal vesicle|精囊|jīngnáng|ถุงน้ำเชื้อ|สร้างสารคัดหลั่งที่เป็นส่วนหนึ่งของน้ำอสุจิ`,
sensory:`eye|Eye|眼球|yǎnqiú|ลูกตา|รับแสงและสร้างสัญญาณการมองเห็น
cornea|Cornea|角膜|jiǎomó|กระจกตา|หักเหแสงและปกป้องด้านหน้าลูกตา
sclera|Sclera|巩膜|gǒngmó|ตาขาว|ผนังลูกตาชั้นนอกที่แข็งแรง
iris|Iris|虹膜|hóngmó|ม่านตา|ควบคุมขนาดรูม่านตา
pupil|Pupil|瞳孔|tóngkǒng|รูม่านตา|ช่องให้แสงเข้าสู่ลูกตา
lens|Lens|晶状体|jīngzhuàngtǐ|เลนส์ตา|เปลี่ยนความโค้งเพื่อปรับระยะโฟกัส
ciliary|Ciliary body|睫状体|jiézhuàngtǐ|ซิเลียรีบอดี|เกี่ยวข้องกับการปรับเลนส์และสร้างน้ำหล่อเลี้ยงลูกตา
choroid|Choroid|脉络膜|màiluòmó|คอรอยด์|ชั้นหลอดเลือดระหว่างตาขาวกับจอตา
retina|Retina|视网膜|shìwǎngmó|จอประสาทตา|เปลี่ยนแสงเป็นสัญญาณประสาท
macula|Macula|黄斑|huángbān|จุดภาพชัด|รับการมองเห็นตรงกลางอย่างละเอียด
vitreous|Vitreous body|玻璃体|bōlitǐ|วุ้นตา|เจลที่เติมเต็มช่องด้านหลังเลนส์
lacrimal|Lacrimal gland|泪腺|lèixiàn|ต่อมน้ำตา|สร้างน้ำตา
ear|Auricle|耳廓|ěrkuò|ใบหู|รวบรวมคลื่นเสียง
eardrum|Tympanic membrane|鼓膜|gǔmó|แก้วหู|สั่นตามคลื่นเสียง
ossicles|Auditory ossicles|听小骨|tīng xiǎogǔ|กระดูกหูชั้นกลาง|ถ่ายทอดการสั่นไปหูชั้นใน
cochlea|Cochlea|耳蜗|ěrwō|คอเคลีย|เปลี่ยนการสั่นเป็นสัญญาณประสาท
semicircular|Semicircular canals|半规管|bànguīguǎn|ท่อครึ่งวงกลม|รับการหมุนของศีรษะ
olfactory|Olfactory epithelium|嗅上皮|xiù shàngpí|เยื่อบุรับกลิ่น|รับโมเลกุลกลิ่น
taste|Taste buds|味蕾|wèilěi|ปุ่มรับรส|รับสารเคมีที่เกี่ยวข้องกับรสชาติ`
};
const advanced={
skeletal:`ethmoid|Ethmoid bone|筛骨|shāigǔ|กระดูกเอทมอยด์|เป็นส่วนหนึ่งของผนังเบ้าตาด้านในและโพรงจมูก
sphenoid|Sphenoid bone|蝶骨|diégǔ|กระดูกสฟีนอยด์|อยู่ที่ฐานกะโหลกและมีส่วนของเบ้าตา
lacrimalbone|Lacrimal bone|泪骨|lèigǔ|กระดูกน้ำตา|อยู่ที่ผนังเบ้าตาด้านใน
hyoid|Hyoid bone|舌骨|shégǔ|กระดูกไฮออยด์|เป็นจุดยึดของกล้ามเนื้อลิ้นและคอ
intervertebraldisc|Intervertebral disc|椎间盘|zhuījiānpán|หมอนรองกระดูกสันหลัง|กระจายแรงและช่วยให้กระดูกสันหลังเคลื่อนไหว
transverseprocess|Transverse process|横突|héngtū|ปุ่มกระดูกสันหลังด้านข้าง|เป็นจุดเกาะของกล้ามเนื้อและเอ็น
spinousprocess|Spinous process|棘突|jítū|ปุ่มกระดูกสันหลังด้านหลัง|เป็นจุดเกาะของกล้ามเนื้อและเอ็น
acromion|Acromion|肩峰|jiānfēng|ปุ่มอะโครเมียน|ส่วนหนึ่งของสะบักที่เชื่อมกับไหปลาร้า
coracoid|Coracoid process|喙突|huìtū|ปุ่มโคราคอยด์|เป็นจุดเกาะของกล้ามเนื้อและเอ็นบริเวณไหล่
iliaccrest|Iliac crest|髂嵴|qiàjǐ|ขอบกระดูกปีกสะโพก|ขอบบนของกระดูกอิเลียม
meniscus|Meniscus|半月板|bànyuèbǎn|หมอนรองข้อเข่า|ช่วยกระจายแรงและเสริมเสถียรภาพข้อเข่า
acl|Anterior cruciate ligament|前交叉韧带|qián jiāochā rèndài|เอ็นไขว้หน้า|จำกัดการเคลื่อนกระดูกทิเบียไปด้านหน้าเมื่อเทียบกับเฟมอร์`,
muscular:`supraspinatus|Supraspinatus|冈上肌|gāngshàngjī|กล้ามเนื้อเหนือสันสะบัก|ช่วยกางไหล่และพยุงข้อไหล่
infraspinatus|Infraspinatus|冈下肌|gāngxiàjī|กล้ามเนื้อใต้สันสะบัก|หมุนต้นแขนออกด้านนอก
teresminor|Teres minor|小圆肌|xiǎoyuánjī|กล้ามเนื้อเทอรีสไมเนอร์|ช่วยหมุนต้นแขนออกด้านนอก
teresmajor|Teres major|大圆肌|dàyuánjī|กล้ามเนื้อเทอรีสเมเจอร์|หุบและหมุนต้นแขนเข้าด้านใน
subscapularis|Subscapularis|肩胛下肌|jiānjiǎxiàjī|กล้ามเนื้อใต้สะบัก|หมุนต้นแขนเข้าด้านในและพยุงข้อไหล่
pecminor|Pectoralis minor|胸小肌|xiōngxiǎojī|กล้ามเนื้ออกเล็ก|ช่วยดึงสะบักไปด้านหน้าและลง
levator|Levator scapulae|肩胛提肌|jiānjiǎ tíjī|กล้ามเนื้อยกสะบัก|ยกสะบักและช่วยหมุนสะบักลง
rhomboidmajor|Rhomboid major|大菱形肌|dà língxíngjī|กล้ามเนื้อรอมบอยด์ใหญ่|ดึงสะบักเข้าหากระดูกสันหลัง
quadratus|Quadratus lumborum|腰方肌|yāofāngjī|กล้ามเนื้อควอดราตัสลัมโบรัม|เอียงลำตัวด้านข้างและพยุงซี่โครงที่ 12
psoasmajor|Psoas major|腰大肌|yāodàjī|กล้ามเนื้อโซแอสใหญ่|งอสะโพกและช่วยพยุงสันหลังเอว
iliacus|Iliacus|髂肌|qiàjī|กล้ามเนื้ออิเลียคัส|งอข้อสะโพกร่วมกับโซแอสใหญ่
internaloblique|Internal oblique|腹内斜肌|fùnèixiéjī|กล้ามเนื้อหน้าท้องเฉียงใน|หมุนและงอลำตัว
transversus|Transversus abdominis|腹横肌|fùhéngjī|กล้ามเนื้อหน้าท้องขวาง|ช่วยเพิ่มแรงดันในช่องท้องและพยุงลำตัว
glutemin|Gluteus minimus|臀小肌|túnxiǎojī|กล้ามเนื้อก้นเล็ก|กางสะโพกและช่วยหมุนเข้าด้านใน
tfl|Tensor fasciae latae|阔筋膜张肌|kuò jīnmó zhāngjī|กล้ามเนื้อเทนเซอร์แฟสเซียลาตา|ช่วยงอ กาง และหมุนสะโพกเข้า
vastinter|Vastus intermedius|股中间肌|gǔzhōngjiānjī|กล้ามเนื้อต้นขาด้านหน้าชั้นลึก|เหยียดเข่า
graci|Gracilis|股薄肌|gǔbójī|กล้ามเนื้อกราซิลิส|หุบสะโพกและช่วยงอเข่า
adductorlongus|Adductor longus|长收肌|chángshōujī|กล้ามเนื้อแอดดักเตอร์ลองกัส|หุบต้นขา
adductormagnus|Adductor magnus|大收肌|dàshōujī|กล้ามเนื้อแอดดักเตอร์แมกนัส|หุบต้นขาและช่วยควบคุมการงอเหยียดสะโพก
thoracolumbarfascia|Thoracolumbar fascia|胸腰筋膜|xiōngyāo jīnmó|พังผืดทรวงอกและเอว|หุ้มกล้ามเนื้อหลังและช่วยถ่ายแรงระหว่างลำตัวกับเชิงกราน`,
nervous:`oculomotor|Oculomotor nerve|动眼神经|dòngyǎn shénjīng|เส้นประสาทกลอกตา|คู่ที่ III ควบคุมกล้ามเนื้อตาหลายมัดและการหดรูม่านตา
trochlear|Trochlear nerve|滑车神经|huáchē shénjīng|เส้นประสาททรอเคลียร์|คู่ที่ IV เลี้ยงกล้ามเนื้อตาเฉียงบน
abducens|Abducens nerve|展神经|zhǎn shénjīng|เส้นประสาทแอบดูเซนส์|คู่ที่ VI เลี้ยงกล้ามเนื้อตาตรงด้านข้าง
hypoglossal|Hypoglossal nerve|舌下神经|shéxià shénjīng|เส้นประสาทใต้ลิ้น|คู่ที่ XII ควบคุมกล้ามเนื้อลิ้นส่วนใหญ่
accessory|Accessory nerve|副神经|fù shénjīng|เส้นประสาทแอกเซสซอรี|คู่ที่ XI เลี้ยงกล้ามเนื้อสเตอร์โนไคลโดมาสตอยด์และทราพีเซียส
vestibulocochlear|Vestibulocochlear nerve|前庭蜗神经|qiántíngwō shénjīng|เส้นประสาทหูและการทรงตัว|คู่ที่ VIII ส่งสัญญาณการได้ยินและทรงตัว
musculocutaneous|Musculocutaneous nerve|肌皮神经|jīpí shénjīng|เส้นประสาทมัสคิวโลคิวเทเนียส|เลี้ยงกล้ามเนื้องอข้อศอกหลายมัด
obturator|Obturator nerve|闭孔神经|bìkǒng shénjīng|เส้นประสาทออบทูเรเตอร์|เลี้ยงกล้ามเนื้อหุบสะโพกหลายมัด
pudendal|Pudendal nerve|阴部神经|yīnbù shénjīng|เส้นประสาทพูเดนดัล|เลี้ยงฝีเย็บและกล้ามเนื้อหูรูดบางส่วน`,
sensory:`conjunctiva|Conjunctiva|结膜|jiémó|เยื่อบุตา|คลุมด้านในเปลือกตาและด้านหน้าตาขาว
opticdisc|Optic disc|视神经乳头|shì shénjīng rǔtóu|ขั้วประสาทตา|จุดที่ใยประสาทจอตาออกจากลูกตา
fovea|Fovea centralis|中央凹|zhōngyāng āo|จุดบุ๋มกลางจอตา|บริเวณที่มีความละเอียดการมองเห็นสูง
lacrimalsac|Lacrimal sac|泪囊|lèináng|ถุงน้ำตา|รับน้ำตาจากท่อเล็กก่อนลงท่อน้ำตา
nasolacrimal|Nasolacrimal duct|鼻泪管|bí lèiguǎn|ท่อน้ำตาสู่จมูก|ระบายน้ำตาจากถุงน้ำตาสู่โพรงจมูก
anteriorchamber|Anterior chamber|前房|qiánfáng|ช่องหน้าลูกตา|ช่องระหว่างกระจกตากับม่านตาที่มีน้ำหล่อเลี้ยงลูกตา
trabecular|Trabecular meshwork|小梁网|xiǎoliángwǎng|ตาข่ายระบายน้ำลูกตา|เป็นทางระบายน้ำหล่อเลี้ยงลูกตาบริเวณมุมช่องหน้า
schlemm|Schlemm canal|巩膜静脉窦|gǒngmó jìngmài dòu|คลองชเลมม์|รับน้ำหล่อเลี้ยงลูกตาจากตาข่ายระบาย`
};
for(const [system,extra] of Object.entries(advanced))raw[system]+='\n'+extra;
export const atlas = Object.entries(raw).flatMap(([system, content])=>content.trim().split('\n').map(line=>{const [id,en,zh,py,th,desc]=line.split('|');return {id,en,zh,py,th,desc,system};}));
export const byId = Object.fromEntries(atlas.map(x=>[x.id,x]));
