// Concept IDs are deliberately precise at the granularity of each Open Anatomy object.
// A dissection of a group does not imply individual members are separately selectable.
const grouped = [
 ['anklejoint','skeletal','踝关节','huái guānjié','ข้อเท้า','Ankle joint','ข้อระหว่างทิเบียกับไฟบูลาและกระดูกทาลัส ใช้กระดกข้อเท้าขึ้นลง'],
 ['elbowjoint','skeletal','肘关节','zhǒu guānjié','ข้อศอก','Elbow joint','กลุ่มข้อต่อกระดูกต้นแขน เรเดียส และอัลนา ช่วยการงอเหยียดและหมุนปลายแขน'],
 ['hipjoint','skeletal','髋关节','kuān guānjié','ข้อสะโพก','Hip joint','หัวกระดูกต้นขาอยู่ในเบ้าอะซีตาบูลัมของกระดูกสะโพก'],
 ['kneejoint','skeletal','膝关节','xī guānjié','ข้อเข่า','Knee joint','กระดูกต้นขาต่อกับทิเบียและกระดูกสะบ้า'],
 ['shoulderjoint','skeletal','肩关节','jiān guānjié','ข้อไหล่','Glenohumeral joint','หัวกระดูกต้นแขนสัมพันธ์กับเบ้ากลีนอยด์ของสะบัก'],
 ['wristjoint','skeletal','腕关节','wàn guānjié','ข้อมือ','Wrist joint','กระดูกเรเดียสส่วนปลายสัมพันธ์กับกระดูกข้อมือแถวต้น'],
 ['abdominalwall','muscular','腹壁肌群','fùbì jīqún','กลุ่มกล้ามเนื้อผนังหน้าท้อง','Abdominal wall muscles','รวมมัดผนังหน้าท้องหลายชั้นที่ช่วยควบคุมลำตัวและแรงดันช่องท้อง'],
 ['backmuscles','muscular','背肌群','bèi jīqún','กลุ่มกล้ามเนื้อหลัง','Back muscles','กลุ่มมัดตื้นและลึกด้านหลัง ช่วยเคลื่อนสะบัก ลำตัว และสันหลังตามมัด'],
 ['calfmuscles','muscular','小腿后群肌','xiǎotuǐ hòuqún jī','กลุ่มกล้ามเนื้อหลังขาส่วนล่าง','Posterior leg muscles','รวมกล้ามเนื้อน่องหลายมัด กลุ่มตื้นถ่ายแรงสู่ส้นเท้าเพื่อกดปลายเท้าลง'],
 ['chestmuscles','muscular','胸肌群','xiōng jīqún','กลุ่มกล้ามเนื้อหน้าอก','Pectoral region muscles','กลุ่มมัดหน้าอกมีบทบาทต่างกันต่อกระดูกต้นแขนและสะบัก'],
 ['footmuscles','muscular','足肌群','zú jīqún','กลุ่มกล้ามเนื้อเท้า','Foot muscles','กล้ามเนื้อในเท้าควบคุมนิ้วเท้าและช่วยคงส่วนโค้งฝ่าเท้า'],
 ['forearmmuscles','muscular','前臂肌群','qiánbì jīqún','กลุ่มกล้ามเนื้อปลายแขน','Forearm muscles','กลุ่มมัดหน้าและหลังควบคุมข้อมือ นิ้ว และการหมุนปลายแขน'],
 ['glutealgroup','muscular','臀肌群','tún jīqún','กลุ่มกล้ามเนื้อก้น','Gluteal muscles','กลุ่มกล้ามเนื้อก้นใหญ่ กลาง และเล็กมีบทบาทต่างกันที่ข้อสะโพก'],
 ['handmuscles','muscular','手肌群','shǒu jīqún','กลุ่มกล้ามเนื้อมือ','Hand muscles','กล้ามเนื้อมัดเล็กของมือช่วยให้จับ บีบ และเคลื่อนไหวแยกนิ้วได้'],
 ['intercostals','respiratory','肋间肌','lèijiān jī','กล้ามเนื้อระหว่างซี่โครง','Intercostal muscles','มีหลายชั้นพาดระหว่างซี่โครง ตำแหน่งและแนวใยกำหนดบทบาทในการหายใจ'],
 ['neckmuscles','muscular','颈肌群','jǐng jīqún','กลุ่มกล้ามเนื้อคอ','Neck muscles','กล้ามเนื้อคอหลายมัดทำหน้าที่ประคองศีรษะ งอ เหยียด เอียง หรือหมุนคอ'],
 ['pelvicfloor','muscular','盆底肌群','péndǐ jīqún','กลุ่มกล้ามเนื้ออุ้งเชิงกราน','Pelvic floor muscles','พยุงอวัยวะอุ้งเชิงกรานและมีส่วนควบคุมการขับถ่าย'],
 ['rotatorcuff','muscular','肩袖肌群','jiānxiù jīqún','กลุ่มกล้ามเนื้อหมุนข้อไหล่','Rotator cuff','ประกอบด้วย supraspinatus, infraspinatus, teres minor และ subscapularis ซึ่งช่วยตรึงหัวกระดูกต้นแขน'],
 ['shinmuscles','muscular','小腿前部肌群','xiǎotuǐ qiánbù jīqún','กลุ่มกล้ามเนื้อหน้าแข้ง','Anterior leg muscles','กล้ามเนื้อบริเวณหน้าขาส่วนล่างช่วยกระดกข้อเท้าขึ้นและเหยียดนิ้วเท้า'],
 ['shouldergirdle','muscular','肩带肌群','jiāndài jīqún','กลุ่มกล้ามเนื้อบริเวณไหล่','Shoulder girdle muscles','หลายมัดเชื่อมสะบัก ไหปลาร้า ต้นแขน และลำตัว'],
 ['upperarmmuscles','muscular','臂肌群','bì jīqún','กลุ่มกล้ามเนื้อต้นแขน','Arm muscles','ส่วนหน้ามีกล้ามเนื้องอข้อศอก ส่วนหลังมีกล้ามเนื้อไตรเซปส์ซึ่งเหยียดศอก'],
 ['cranialnerves','nervous','脑神经群','nǎo shénjīng qún','กลุ่มเส้นประสาทสมอง','Cranial nerve group','กลุ่มเส้นประสาทที่สัมพันธ์กับสมองและอวัยวะในศีรษะ หน้าที่แตกต่างกันตามคู่'],
 ['breast','integument','乳房','rǔfáng','เต้านม','Breast','มีต่อมน้ำนม เนื้อเยื่อไขมัน และเนื้อเยื่อเกี่ยวพัน อยู่บนผนังทรวงอกด้านหน้า'],
 ['bronchialtree','respiratory','支气管树','zhīqìguǎn shù','แขนงหลอดลม','Bronchial tree','หลอดลมด้านล่างแตกแขนงเพื่อกระจายอากาศไปแต่ละส่วนของปอด'],
 ['biliarytree','digestive','胆囊与胆管','dǎnnáng yǔ dǎnguǎn','ถุงน้ำดีและท่อน้ำดี','Gallbladder and bile ducts','ถุงน้ำดีเก็บน้ำดี ส่วนระบบท่อติดต่อระหว่างตับ ถุงน้ำดี และลำไส้เล็กส่วนต้น'],
 ['malerepro','reproductive','男性生殖器官','nánxìng shēngzhí qìguān','กลุ่มอวัยวะสืบพันธุ์ชาย','Male reproductive organs','กลุ่มโครงสร้างสืบพันธุ์ชาย ในชิ้นรวมนี้การเลือกทำได้ในระดับกลุ่ม'],
 ['salivaryglands','digestive','唾液腺','tuòyèxiàn','กลุ่มต่อมน้ำลาย','Salivary glands','ต่อมน้ำลายหลักคือต่อมหู ใต้ขากรรไกร และใต้ลิ้น ร่วมกับต่อมขนาดเล็กในเยื่อบุ'],
 ['footbones','skeletal','足骨','zúgǔ','กลุ่มกระดูกเท้า','Foot bones','รวมกระดูกข้อเท้า กระดูกฝ่าเท้า และกระดูกนิ้วเท้า'],
 ['forearmbones','skeletal','前臂骨','qiánbì gǔ','กระดูกปลายแขนทั้งสองชิ้น','Forearm bones','เรเดียสอยู่ด้านนิ้วหัวแม่มือ ส่วนอัลนาอยู่ด้านนิ้วก้อยในท่ากายวิภาค'],
 ['handbones','skeletal','手骨','shǒugǔ','กลุ่มกระดูกมือ','Hand bones','รวมกระดูกข้อมือ กระดูกฝ่ามือ และกระดูกนิ้วมือ'],
 ['pelvissacrum','skeletal','骨盆与骶骨','gǔpén yǔ dǐgǔ','เชิงกรานและกระดูกกระเบนเหน็บ','Pelvis and sacrum','กลุ่มชิ้นเชิงกรานรวมกระเบนเหน็บด้านหลัง'],
 ['lowerlegbones','skeletal','小腿骨','xiǎotuǐ gǔ','กระดูกขาส่วนล่างทั้งสองชิ้น','Leg bones','ทิเบียอยู่ด้านในและรับน้ำหนักหลัก ส่วนไฟบูลาอยู่ด้านนอก'],
 ['toothgum','digestive','牙齿与牙龈','yáchǐ yǔ yáyín','ฟันและเหงือก','Teeth and gingiva','ฟันมีบทบาทในการบดเคี้ยว เหงือกหุ้มขอบกระดูกเบ้าฟันโดยรอบ'],
 ['arteriesabdomen','cardio','腹部动脉','fùbù dòngmài','กลุ่มหลอดเลือดแดงช่องท้อง','Abdominal arteries','แขนงหลอดเลือดแดงในช่องท้องนำเลือดไปเลี้ยงผนังและอวัยวะต่าง ๆ'],
 ['arteriesthorax','cardio','胸部动脉','xiōngbù dòngmài','กลุ่มหลอดเลือดแดงทรวงอก','Thoracic arteries','แขนงหลอดเลือดแดงบริเวณทรวงอก'],
 ['arterieshead','cardio','头颈部动脉','tóujǐngbù dòngmài','กลุ่มหลอดเลือดแดงศีรษะและคอ','Head and neck arteries','กลุ่มทางเดินเลือดแดงสู่ศีรษะและคอ'],
 ['arteriesarm','cardio','上肢动脉','shàngzhī dòngmài','กลุ่มหลอดเลือดแดงแขน','Upper limb arteries','กระจายเลือดสู่ไหล่ ต้นแขน ปลายแขนและมือ'],
 ['arteriesleg','cardio','下肢动脉','xiàzhī dòngmài','กลุ่มหลอดเลือดแดงขา','Lower limb arteries','กระจายเลือดสู่ต้นขา ขาส่วนล่าง และเท้า'],
 ['arteriespelvis','cardio','盆部动脉','pénbù dòngmài','กลุ่มหลอดเลือดแดงเชิงกราน','Pelvic arteries','หลอดเลือดแดงหลายแขนงไปยังผนังและอวัยวะในเชิงกราน'],
 ['carotidgroup','cardio','颈动脉','jǐng dòngmài','หลอดเลือดแดงคาโรติด','Carotid artery group','ทางเดินเลือดแดงในคอก่อนไปยังสมองและใบหน้า'],
 ['pulmonaryvessels','cardio','肺血管','fèi xuèguǎn','กลุ่มหลอดเลือดปอด','Pulmonary vessels','หลอดเลือดแดงปอดนำเลือดจากหัวใจไปปอด ส่วนหลอดเลือดดำปอดนำเลือดกลับหัวใจ'],
 ['veinsabdomen','cardio','腹部静脉','fùbù jìngmài','กลุ่มหลอดเลือดดำช่องท้อง','Abdominal veins','รวบรวมเลือดจากผนังและอวัยวะในช่องท้อง ผ่านระบบหลอดเลือดดำหลายทาง'],
 ['veinsthorax','cardio','胸部静脉','xiōngbù jìngmài','กลุ่มหลอดเลือดดำทรวงอก','Thoracic veins','รวบรวมเลือดดำจากบริเวณทรวงอก'],
 ['veinsarm','cardio','上肢静脉','shàngzhī jìngmài','กลุ่มหลอดเลือดดำแขน','Upper limb veins','เครือข่ายหลอดเลือดดำตื้นและลึกนำเลือดกลับจากแขน'],
 ['veinsleg','cardio','下肢静脉','xiàzhī jìngmài','กลุ่มหลอดเลือดดำขา','Lower limb veins','เครือข่ายหลอดเลือดดำตื้นและลึกนำเลือดกลับจากขา'],
 ['veinspelvis','cardio','盆部静脉','pénbù jìngmài','กลุ่มหลอดเลือดดำเชิงกราน','Pelvic veins','รวบรวมเลือดดำจากอุ้งเชิงกราน']
];
export const groupedTerms = grouped.map(([id,system,zh,py,th,en,desc]) => ({id,system,zh,py,th,en,desc}));
const meshGroups = {
 ankle:'anklejoint',elbow:'elbowjoint',hip:'hipjoint',knee:'kneejoint',shoulder:'shoulderjoint',wrist:'wristjoint',abdominal_muscles:'abdominalwall',back_muscles:'backmuscles',
 calf:'calfmuscles',chest_muscles:'chestmuscles',deltoid:'deltoid',diaphragm:'diaphragm',foot_muscles:'footmuscles',forearm_muscles:'forearmmuscles',gluteal:'glutealgroup',hamstrings:'hamstrings',
 hand_muscles:'handmuscles',iliopsoas:'iliopsoas',adductors:'adductor',intercostals:'intercostals',neck_muscles:'neckmuscles',pelvic_floor:'pelvicfloor',quadriceps:'quadriceps',rotator_cuff:'rotatorcuff',shin_muscles:'shinmuscles',
 shoulder_muscles:'shouldergirdle',trapezius:'trapezius',upper_arm_muscles:'upperarmmuscles',cranial_nerves:'cranialnerves',spinal_cord:'spinalcord',adrenal:'adrenal',appendix:'appendix',brain:'brain',brainstem:'brainstem',
 breast:'breast',bronchi:'bronchialtree',cerebellum:'cerebellum',esophagus:'esophagus',eye:'eye',fallopian_tubes:'fallopian',gallbladder:'biliarytree',heart:'heart',kidney:'kidney',colon:'colon',larynx:'larynx',
 liver:'liver',lung:'lung',reproductive:'malerepro',ovary:'ovary',pancreas:'pancreas',pharynx:'pharynx',pituitary:'pituitary',prostate:'prostate',salivary_glands:'salivaryglands',
 small_intestine:'smallintestine',spleen:'spleen',stomach:'stomach',thymus:'thymus',tongue:'tongue',trachea:'trachea',ureter:'ureter',bladder:'bladder',uterus:'uterus',vagina:'vagina',
 spine_cervical:'cervical',clavicle:'clavicle',foot:'footbones',forearm:'forearmbones',hand:'handbones',mandible:'mandible',patella:'patella',spine_lumbar:'lumbar',pelvis:'pelvissacrum',ribs:'rib',lower_leg:'lowerlegbones',
 scapula:'scapula',skull:'skull',sternum:'sternum',teeth:'toothgum',femur:'femur',spine_thoracic:'thoracic',humerus:'humerus',skin:'skin',aorta:'aorta',arteries_abdomen:'arteriesabdomen',
 arteries_thorax:'arteriesthorax',arteries_head:'arterieshead',arteries_arm:'arteriesarm',arteries_leg:'arteriesleg',arteries_pelvis:'arteriespelvis',carotid:'carotidgroup',coronary_arteries:'coronary',vena_cava_inferior:'ivc',
 pulmonary_vessels:'pulmonaryvessels',vena_cava_superior:'svc',veins_abdomen:'veinsabdomen',veins_thorax:'veinsthorax',veins_arm:'veinsarm',veins_leg:'veinsleg',veins_pelvis:'veinspelvis'
};
export function meshRecordId(key) {
 if (key === 'lung_l') return 'leftlung';
 if (key === 'lung_r') return 'rightlung';
 if (typeof key !== 'string') return null;
 return meshGroups[key.replace(/_[lr]$/,'')] || null;
}
