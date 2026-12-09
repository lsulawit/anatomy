import {atlas as original,systems} from './terms.js';
import {groupedTerms,meshRecordId} from './geometry-terms.js';
export {systems,meshRecordId};
export {sources} from './sources.js';
export {meridians,acupoints,tcmPractices} from './tcm.js';
export {clinicalCases} from './clinical.js';
export {detailedTopics} from './muscles.js';
export {segmentsFor} from './lexicon.js';

const corrections = {
 cluneal:{py:'tún shàng pí shénjīng',desc:'แขนงรับความรู้สึกจากแขนงหลังของเส้นประสาทไขสันหลัง ข้ามสันกระดูกอิเลียมไปยังผิวหนังก้นส่วนบน ต้นกำเนิดและทางเดินแปรผันได้'},
 occipital:{desc:'ประกอบเป็นส่วนหลังของกะโหลก ช่องฟอราเมนแมกนัมเป็นบริเวณที่ก้านสมองส่วนเมดัลลาต่อกับไขสันหลัง'},
 retina:{desc:'เซลล์รับแสงเปลี่ยนพลังงานแสงเป็นสัญญาณไฟฟ้า วงจรประสาทจอตาประมวลผลก่อนส่งสัญญาณผ่านเส้นประสาทตา'},
 fovea:{desc:'รอยบุ๋มกลางจุดภาพชัด มีเซลล์รูปกรวยหนาแน่น เป็นบริเวณที่มองเห็นรายละเอียดได้สูงสุด'},
 foreflex:{th:'กลุ่มกล้ามเนื้องอข้อมือและนิ้วในปลายแขน'},foreext:{th:'กลุ่มกล้ามเนื้อเหยียดข้อมือและนิ้วในปลายแขน'},
 patella:{py:'bìn gǔ'},pectoralis:{py:'xiōng dà jī'},semimem:{py:'bànmó jī'},semiten:{py:'bànjiàn jī'},
 skin:{desc:'ประกอบด้วยหนังกำพร้าและหนังแท้ ชั้นใต้ผิวหนังอยู่ลึกลงไป ผิวหนังช่วยเป็นเกราะป้องกัน รับความรู้สึก และควบคุมอุณหภูมิ'},
 anteriorchamber:{desc:'ช่องที่มีน้ำเลี้ยงลูกตา อยู่ด้านหลังกระจกตาและด้านหน้าม่านตา บริเวณรูม่านตาด้านหลังของช่องติดผิวหน้าเลนส์'}
};
export const atlas = [...original.map(term=>({...term,...corrections[term.id]})),...groupedTerms];
export const byId = Object.fromEntries(atlas.map(term=>[term.id,term]));
export function termForMesh(key) {
 const id=meshRecordId(key), term=byId[id];
 if (!term) return null;
 const left=key.endsWith('_l'),right=key.endsWith('_r');
 if (!(left||right)) return {...term,meshKey:key,side:null};
 const side=left?'left':'right';
 if (id==='leftlung'||id==='rightlung') return {...term,meshKey:key,side};
 let en=term.en;
 if (id==='kidney') en='kidney';
 if (id==='adrenal') en='adrenal gland';
 if (id==='ureter') en='ureter';
 return {...term,id,meshKey:key,side,zh:(left?'左侧':'右侧')+term.zh,py:(left?'zuǒcè ':'yòucè ')+term.py,th:term.th+(left?'ข้างซ้าย':'ข้างขวา'),en:(left?'Left ':'Right ')+en[0].toLowerCase()+en.slice(1)};
}
