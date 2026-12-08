import { plates } from './plates.js';
import { reasons } from './reasons.js';

export const sources = {
  upper: ['Texas Tech University Health Sciences Center El Paso · Upper limb', 'https://anatomy.ttuhscep.edu/anatomytables/muscles_upperlimb.html'],
  lower: ['Texas Tech University Health Sciences Center El Paso · Lower limb', 'https://anatomy.ttuhscep.edu/anatomytables/muscles_lowerlimb.html'],
  atlas: ['OpenStax · Anatomy and Physiology 2e', 'https://openstax.org/details/books/anatomy-and-physiology-2e']
};
// Correct answer first in source data only. Presented choices are shuffled.
const rows = [
  ['motion','curl','屈肘并使前臂旋后的肌肉是哪一块？','Qū zhǒu bìng shǐ qiánbì xuánhòu de jīròu shì nǎ yí kuài?','กล้ามเนื้อใดงอข้อศอกและหงายปลายแขนได้?','biceps triceps deltoid brachialis','ไบเซปส์เกาะที่ radius จึงหมุนกระดูกนี้เวลาหงายมือได้ ส่วน brachialis งอศอกแต่ไม่ได้ทำหน้าที่หงายมือ','upper'],
  ['motion','extend-elbow','伸肘时，哪块肌肉是主要动力肌？','Shēn zhǒu shí, nǎ kuài jīròu shì zhǔyào dònglìjī?','กล้ามเนื้อใดเป็นตัวหลักในการเหยียดข้อศอก?','triceps biceps brachialis brachioradialis','จำด้านหลังต้นแขนและจุดเกาะที่ olecranon เมื่อตึงขึ้นข้อศอกจะเหยียด','upper'],
  ['motion','abduct-arm','在肩外展的中段，哪块肌肉的中部纤维作用最明显？','Zài jiān wàizhǎn de zhōngduàn, nǎ kuài jīròu de zhōngbù xiānwéi zuòyòng zuì míngxiǎn?','ช่วงกลางของการกางไหล่ ใยส่วนกลางของกล้ามเนื้อใดมีบทบาทเด่น?','deltoid pectoralis latissimus subscapularis','จำใยกลางของเดลทอยด์ที่พาดด้านข้างไหล่ กล้ามเนื้อบนสะบักช่วยเริ่มและพยุงการเคลื่อนไหว','upper'],
  ['motion','push-scapula','向前推墙时，哪块肌肉使肩胛骨前伸？','Xiàng qián tuī qiáng shí, nǎ kuài jīròu shǐ jiānjiǎgǔ qiánshēn?','ขณะดันกำแพง กล้ามเนื้อใดพาสะบักเคลื่อนไปข้างหน้า?','serratus rhomboidmajor levator infraspinatus','นึกถึงใยฟันเลื่อยโอบซี่โครงไปยังขอบในของสะบัก ส่วน rhomboid major ดึงสะบักเข้าหาแนวกลาง','upper'],
  ['motion','dorsiflex','抬起前脚掌并使足内翻时，主要用哪块肌肉？','Tái qǐ qiánjiǎozhǎng bìng shǐ zú nèifān shí, zhǔyào yòng nǎ kuài jīròu?','การกระดกข้อเท้าขึ้นพร้อมบิดฝ่าเท้าเข้าด้านในใช้กล้ามเนื้อใด?','anttib gastro soleus glutemed','จำ tibialis anterior อยู่ด้านหน้าข้อเท้า จึงยกปลายเท้าขึ้นจากพื้น','lower'],
  ['motion','knee-extend','起身时，哪组肌肉主要负责伸膝？','Qǐshēn shí, nǎ zǔ jīròu zhǔyào fùzé shēn xī?','ขณะลุกขึ้น กล้ามเนื้อกลุ่มใดเป็นตัวหลักในการเหยียดเข่า?','quadriceps hamstrings adductor gastro','กลุ่มกล้ามเนื้อสี่หัวด้านหน้าต้นขาดึงผ่านกระดูกสะบ้าเพื่อเหยียดเข่า','lower'],
  ['motion','single-stance','单腿站立时，支撑侧哪块肌肉有助于保持骨盆水平？','Dān tuǐ zhànlì shí, zhīchēng cè nǎ kuài jīròu yǒuzhù yú bǎochí gǔpén shuǐpíng?','เมื่อยืนขาเดียว กล้ามเนื้อใดของขาข้างที่ลงน้ำหนักช่วยคงระดับเชิงกราน?','glutemed soleus rectfem gastro','นึกถึงกล้ามเนื้อด้านข้างสะโพกข้างที่ยืน ซึ่งต้านการตกของเชิงกรานด้านตรงข้าม','lower'],
  ['motion','bent-knee-calf','屈膝提踵时，下列哪块肌肉只跨踝关节而不跨膝关节？','Qū xī tí zhǒng shí, xiàliè nǎ kuài jīròu zhǐ kuà huáiguānjié ér bú kuà xīguānjié?','เมื่อเขย่งขณะงอเข่า กล้ามเนื้อใดข้ามข้อเท้าโดยไม่ได้ข้ามข้อเข่า?','soleus gastro rectfem bicepsfem','soleus เกาะต้นที่ tibia และ fibula ส่วน gastrocnemius เกาะเหนือข้อเข่าที่ femur','lower'],
  ['anatomy','forearm','在解剖学姿势下，前臂拇指侧的骨是哪一块？','Zài jiěpōuxué zīshì xià, qiánbì mǔzhǐ cè de gǔ shì nǎ yí kuài?','ในท่ากายวิภาค กระดูกปลายแขนด้านนิ้วหัวแม่มือคือชิ้นใด?','radius ulna humerus clavicle','หงายฝ่ามือแล้วตามแนวนิ้วหัวแม่มือขึ้นมา จะพบ radius','atlas'],
  ['anatomy','cervical','哪块颈椎具有齿突？','Nǎ kuài jǐngzhuī jùyǒu chǐtū?','กระดูกคอข้อใดมีปุ่มฟัน dens?','axis atlas sacrum occipital','C1 รองรับศีรษะ ส่วนเดือยของ C2 เป็นแกนหมุนให้ C1','atlas'],
  ['anatomy','urine','哪一结构将尿液从肾盂输送到膀胱？','Nǎ yī jiégòu jiāng niàoyè cóng shènyú shūsòng dào pángguāng?','โครงสร้างใดลำเลียงปัสสาวะจากกรวยไตไปยังกระเพาะปัสสาวะ?','ureter urethra bladder nephron','ตามทิศทาง กรวยไต → ท่อไต → กระเพาะปัสสาวะ → ท่อปัสสาวะ','atlas'],
  ['anatomy','eye','眼球内哪一层含有视杆细胞和视锥细胞？','Yǎnqiú nèi nǎ yì céng hányǒu shìgǎn xìbāo hé shìzhuī xìbāo?','ชั้นใดของลูกตามีเซลล์รับแสงรูปแท่งและรูปกรวย?','retina cornea choroid sclera','ผนังตาจากนอกเข้าในคือชั้นพังผืด ชั้นหลอดเลือด และจอตาที่รับแสง','atlas'],
  ['anatomy','air','气管下端直接分为哪一对结构？','Qìguǎn xiàduān zhíjiē fēnwéi nǎ yí duì jiégòu?','ส่วนปลายของ trachea แยกโดยตรงเป็นโครงสร้างคู่ใด?','bronchus alveoli pleura larynx','ไล่ทางลมจาก trachea ไปสู่หลอดลมหลักขวาและซ้ายก่อนแตกแขนง','atlas'],
  ['anatomy','optic','哪条脑神经将视网膜的视觉信息传向脑内？','Nǎ tiáo nǎoshénjīng jiāng shìwǎngmó de shìjué xìnxī chuán xiàng nǎo nèi?','เส้นประสาทสมองเส้นใดนำข้อมูลการมองเห็นจากจอตาเข้าสมอง?','optic oculomotor trochlear abducens','เส้นที่ II รับข้อมูลการมองเห็น ส่วน III, IV และ VI ควบคุมกล้ามเนื้อกลอกตา','atlas'],
  ['anatomy','ear','内耳中，哪一结构主要参与听觉？','Nèi’ěr zhōng, nǎ yī jiégòu zhǔyào cānyù tīngjué?','ในหูชั้นใน โครงสร้างใดมีบทบาทหลักในการได้ยิน?','cochlea semicircular eardrum ossicles','cochlea มีรูปร่างขดคล้ายเปลือกหอย ส่วน semicircular canals ตรวจการหมุนศีรษะ','atlas'],
  ['anatomy','bile','胆汁由肝产生后，主要贮存在哪个器官？','Dǎnzhī yóu gān chǎnshēn hòu, zhǔyào zhùcún zài nǎ ge qìguān?','หลังตับสร้างน้ำดี อวัยวะใดทำหน้าที่เก็บน้ำดีเป็นหลัก?','gallbladder pancreas spleen duodenum','จำคู่หน้าที่ ตับสร้าง ถุงน้ำดีเก็บ และทางเดินน้ำดีนำไปสู่ duodenum','atlas'],
  ['anatomy','heart','体循环的血液由哪个心腔泵入主动脉？','Tǐxúnhuán de xuèyè yóu nǎ ge xīnqiāng bèng rù zhǔdòngmài?','เลือดที่เข้าสู่ aorta ในวงจรไหลเวียนทั่วร่างกายถูกสูบจากห้องใด?','lv rv la ra','ติดตามทางไหล หัวใจห้องล่างซ้าย → ลิ้นเอออร์ตา → aorta','atlas'],
  ['anatomy','wrist','哪条神经通过腕管进入手掌？','Nǎ tiáo shénjīng tōngguò wànguǎn jìnrù shǒuzhǎng?','เส้นประสาทใดผ่านอุโมงค์ข้อมือเข้าสู่ฝ่ามือ?','median ulnar radial axillary','จำ median nerve อยู่ร่วมกับเอ็นกล้ามเนื้องอนิ้วใน carpal tunnel','atlas']
];

export const facts = rows.map(([group, id, zh, py, th, ids, cue, source]) => ({group, id, zh, py, th, ids:ids.split(' '), cue, source}));
export const shuffle = values => {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
export const images = plates;
const fixed = new Map(facts.map(f => [f.id, f]));
const figure = new Map(plates.map(f => [f.id, f]));
export function choices(target, terms, difficulty = 'mixed') {
  const rest = terms.filter(t => t.id !== target.id && t.zh !== target.zh && t.en !== target.en && t.th !== target.th);
  const same = shuffle(rest.filter(t => t.system === target.system));
  const priorities = difficulty === 'similar' ? [...same,...shuffle(rest)] : shuffle(rest);
  const selected = [target];
  for (const t of priorities) {
    if (!selected.some(s => s.zh === t.zh || s.en === t.en || s.th === t.th)) selected.push(t);
    if (selected.length >= 4) break;
  }
  return shuffle(selected.map(t=>t.id));
}
function ref(kind,id) { return {kind,id,key:`${kind}/${id}`}; }
export function makeDeck(mode, terms, available, wrong, opts = {}) {
  const ids = new Set(terms.map(x=>x.id));
  const usable = facts.filter(x=>x.ids.every(id=>ids.has(id)));
  const anatomy = shuffle(usable.filter(x=>x.group==='anatomy')).map(x=>ref('fact',x.id));
  const motion = shuffle(usable.filter(x=>x.group==='motion')).map(x=>ref('fact',x.id));
  const supported = new Set(available);
  const models = shuffle(terms.filter(t=>supported.has(t.id))).map(t=>ref('model',t.id));
  const modelTargets = models.filter(m => !opts.system || terms.find(t=>t.id===m.id)?.system===opts.system);
  const pictures = shuffle(plates.filter(p=>ids.has(p.target))).map(p=>ref('image',p.id));
  const termsInScope = terms.filter(t=>!opts.system || t.system===opts.system);
  const words = shuffle(termsInScope).map(t=>ref('word',t.id));
  const quiz = anatomy.filter(q=>!opts.system || terms.find(t=>t.id===fixed.get(q.id).ids[0])?.system === opts.system);
  let deck;
  if (mode === 'motion') deck = motion;
  else if (mode === 'model') deck = modelTargets;
  else if (mode === 'image') deck = pictures;
  else if (mode === 'match') deck = words.map(q=>ref('match',q.id));
  else if (mode === 'review') deck = Object.values(wrong).filter(r=>({fact:usable.some(x=>x.id===r.id),word:ids.has(r.id),match:ids.has(r.id),model:supported.has(r.id),image:figure.has(r.id)}[r.kind])).sort((a,b)=>a.at-b.at);
  else if (mode === 'boss') deck = shuffle([...motion.slice(0,3),...anatomy.slice(0,3),...words.slice(0,2)]);
  else if (mode === 'timed') deck = shuffle([...anatomy.slice(0,3),...motion.slice(0,2),...words.slice(0,3)]);
  else deck = shuffle([...quiz.slice(0,4),...words.slice(0,2)]);
  return deck.slice(0, opts.count || (mode === 'boss' ? 8 : mode === 'model' ? 3 : 6));
}

export function materialize(ref, terms, by, difficulty) {
  if (ref.kind === 'fact') {
    const f = fixed.get(ref.id); if (!f) return null;
    return {...ref, ...f, target:f.ids[0], options:shuffle(f.ids), why:Object.fromEntries(f.ids.map((id,i)=>[id,reasons[f.id]?.[i]]))};
  }
  if (ref.kind === 'image') {
    const plate = figure.get(ref.id); if (!plate) return null;
    const t = by.get(plate.target);
    return {...ref,target:t.id,photo:plate,zh:'图中所示的是哪一结构？',py:'Tú zhōng suǒ shì de shì nǎ yī jiégòu?',th:'ภาพนี้แสดงโครงสร้างใด?',options:choices(t,terms,'similar'),cue:plate.cue || t.desc,source:'atlas'};
  }
  const t = by.get(ref.id); if (!t) return null;
  const opt = choices(t, terms, difficulty);
  const shared = {...ref,target:t.id,options:opt,source:'atlas',cue:`เชื่อมคำว่า ${t.zh} (${t.py}) กับ ${t.th} แล้วนึกถึงลักษณะสำคัญ “${t.desc}”`};
  if (ref.kind==='model') return {...shared, zh:`请在三维模型上指出${t.zh}。`,py:`Qǐng zài sānwéi móxíng shang zhǐchū ${t.py}.`,th:`แตะ${t.th}บนโมเดลสามมิติ`};
  if (ref.kind==='match') return {...shared, zh:`「${t.zh}」的泰文和英文名称是什么？`,py:`“${t.py}” de Tàiwén hé Yīngwén míngchēng shì shénme?`,th:'เลือกชื่อภาษาไทยและอังกฤษที่ตรงกับคำจีนข้างต้น',thaiOrder:shuffle(opt),englishOrder:shuffle(opt)};
  return {...shared, zh:`“${t.en}” 的中文名称是什么？`,py:`“${t.en}” de Zhōngwén míngchēng shì shénme?`,th:`คำภาษาจีนข้อใดตรงกับ “${t.en}”?`};
}
