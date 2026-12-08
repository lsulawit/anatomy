import {acupoints,atlas,byId,clinicalCases,meridians,muscleDetails,sources,systems,tcmPractices} from '../data/curriculum.js';
import {button,compact,el,entryTitle,frame,icon,normalize,paragraph,sourceLink} from './common.js';

const muscleFields=[
  ['origin','จุดเกาะต้น',/(?:origin|proximal attachment|เกาะต้น|จุดต้น|起点|起始)/iu],
  ['insertion','จุดเกาะปลาย',/(?:insertion|distal attachment|เกาะปลาย|จุดปลาย|止点|附着)/iu],
  ['innervation','เส้นประสาทที่มาเลี้ยง',/(?:innervat|nerve supply|เส้นประสาทที่มาเลี้ยง|เส้นประสาทอะไร|เลี้ยงโดยเส้นประสาท|支配|神经支配)/iu],
  ['blood','เลือดที่มาเลี้ยง',/(?:blood supply|arterial supply|หลอดเลือดที่มาเลี้ยง|เลือดเลี้ยง|血供|供血)/iu],
  ['relations','ความสัมพันธ์กับโครงสร้างข้างเคียง',/(?:relation|nearby|neighbor|adjacent|ข้างเคียง|เกี่ยวข้องกับ|ติดกับ|สัมพันธ์กับ|毗邻|邻近)/iu],
  ['clinical','ความสำคัญทางคลินิก',/(?:clinical|คลินิก|临床)/iu],
  ['action','หน้าที่',/(?:action|function|movement|หน้าที่|ทำหน้าที่|บทบาท|ใช้กล้าม|作用|功能|运动)/iu]
];
const STOP=new Set('what is are of the does a an of for and tell me my you can how where which do who by supply term please explain about in normal learning anatomy ที่ ของ ใน คือ อะไร ฉัน มี ได้ ไหม ขอ ดู คำ ช่วย 什么 的 是 和 吗'.split(' '));
const lookup=[
  ...atlas.map(item=>({item,kind:'anatomy'})),
  ...clinicalCases.map(item=>({item,kind:'clinical'})),
  ...acupoints.map(item=>({item,kind:'point'})),
  ...meridians.map(item=>({item,kind:'meridian'})),
  ...tcmPractices.map(item=>({item,kind:'practice'}))
];
const names=lookup.map(entry=>({...entry,forms:[entry.item.zh,entry.item.py,entry.item.th,entry.item.en,entry.item.id].filter(Boolean).map(normalize)}));
const kindNames={anatomy:'กายวิภาค',clinical:'กรณีศึกษาทางคลินิก',point:'จุดฝังเข็ม',meridian:'ทฤษฎีเส้นลมปราณ',practice:'ศาสตร์แพทย์จีน'};
const lookupKind=new Map(lookup.map(e=>[`${e.kind}/${e.item.id}`,e]));

function wordSegments(value) {
  const base=normalize(value);
  if(typeof Intl.Segmenter==='function') {
    const segmented=new Intl.Segmenter('th',{granularity:'word'}).segment(base);
    return [...segmented].filter(w=>w.isWordLike).map(w=>w.segment).filter(w=>w.length>1&&!STOP.has(w));
  }
  return base.split(' ').filter(w=>w.length>1&&!STOP.has(w));
}
function specificity(value) {return Math.min(45,[...value].length);}
function boundedContains(hay,needle) {
  if(!needle) return false;
  if(/^[a-z\d ]+$/u.test(needle)) return (` ${hay} `).includes(` ${needle} `);
  return hay.includes(needle);
}

export function findTutorTopics(query,{limit=4}={}) {
  const q=normalize(query),flat=compact(query);
  if(!q) return [];
  const tokens=wordSegments(q);
  const ranked=[];
  for(const row of names) {
    let score=0;
    for(const name of row.forms) {
      if(name===q || compact(name)===flat){score=Math.max(score,210+specificity(name));continue;}
      if(name.length>=2 && boundedContains(q,name)){score=Math.max(score,125+specificity(name));continue;}
      if(q.length>=3 && name.includes(q)){score=Math.max(score,75+specificity(q));continue;}
      const termTokens=wordSegmentsCached(name);
      const shared=termTokens.filter(t=>tokens.includes(t)&&t.length>2);
      if(shared.length) score=Math.max(score,shared.length*19+Math.min(20,shared.join('').length));
    }
    if(score>=29) ranked.push({item:row.item,kind:row.kind,score});
  }
  ranked.sort((a,b)=>b.score-a.score || a.item.en.localeCompare(b.item.en));
  return ranked.slice(0,limit);
}
const formTokens=new Map();
let tokenizer;
function wordSegmentsCached(name) {
  if(!formTokens.has(name)) {
    if(typeof Intl.Segmenter==='function'&&!tokenizer) tokenizer=new Intl.Segmenter('th',{granularity:'word'});
    const words=tokenizer?[...tokenizer.segment(name)].filter(w=>w.isWordLike).map(w=>w.segment):name.split(' ');
    formTokens.set(name,words.filter(w=>w.length>1&&!STOP.has(w)));
  }
  return formTokens.get(name);
}
function paragraphRows(entry,query) {
  const {item,kind}=entry;
  const source=typeof item.source==='string'?sources[item.source]?.url||item.source:item.source?.url;
  if(/pinyin|pronoun|แปล|พินอิน|ออกเสียง|ภาษาอังกฤษ|อ่านว่า|拼音|读音|怎么读|英文/iu.test(query)) return {rows:[['การออกเสียง',item.py],['ไทย',item.th],['English',item.en]],source};
  if(kind==='clinical') return {rows:[['โครงสร้างปกติ',item.normal],['การเปลี่ยนแปลง',item.pathology],['ตำแหน่งอ้างอิง',item.landmark]],source};
  if(kind==='point') return {rows:[['ตำแหน่งตามมาตรฐาน',item.location],['กายวิภาคบริเวณใกล้เคียง',item.related]],source};
  if(kind==='meridian') return {rows:[['แนวทางเดินตามทฤษฎีแพทย์จีน',item.route]],source};
  if(kind==='practice') return {rows:[['ความหมายในแพทย์แผนจีน',item.desc]],source};
  const detail=muscleDetails[item.id];
  const requested=muscleFields.filter(([, ,pattern])=>pattern.test(query));
  const basic=[['ลักษณะและหน้าที่',item.desc]];
  const system=systems.find(s=>s[0]===item.system);
  if(system) basic.push(['ระบบร่างกาย',`${system[1]} · ${system[2]} · ${system[3]}`]);
  if(detail) {
    const fields=requested.length?requested:muscleFields.filter(([id])=>['origin','insertion','action','innervation'].includes(id));
    const rows=fields.filter(([id])=>detail[id]).map(([id,title])=>[title,detail[id]]);
    if(rows.length) return {rows:requested.length?rows:[basic[0],...rows],source:detail.source?sources[detail.source]?.url||detail.source:source};
  }
  if(requested.length && requested.some(([id])=>id!=='action')) basic.unshift(['ข้อมูลในบทนี้','ยังไม่มีรายละเอียดเฉพาะหัวข้อที่ถาม']);
  return {rows:basic,source};
}

const STORE='lucky.study.tutor.v1';
function sessionMessages() {
  try {const raw=JSON.parse(sessionStorage.getItem(STORE)||'[]');return Array.isArray(raw)?raw.filter(x=>x&&typeof x.q==='string'&&['answer','list','none'].includes(x.type)).slice(-12):[];} catch{return [];}
}
function saveMessages(records){try{sessionStorage.setItem(STORE,JSON.stringify(records.slice(-12)));}catch{/* Reading and asking remain available when browser storage is disabled. */}}

export function mountTutor(host,api={}) {
  const panel=frame(host,'tutor','ATLAS TUTOR','ถามผู้ช่วยกายวิภาค');
  panel.append(paragraph('ค้นคำตอบจากฐานความรู้ในเครื่อง · ระบบค้นคืนข้อมูล (ไม่ใช่ Generative AI)','sp-caption'));
  const thread=el('div','sp-thread');thread.setAttribute('role','log');thread.setAttribute('aria-label','คำถามและคำตอบ');thread.setAttribute('aria-live','polite');
  const form=el('form','sp-compose');const input=el('input');input.setAttribute('aria-label','พิมพ์คำถามเกี่ยวกับกายวิภาค');input.placeholder='เช่น 胸大肌 เกาะต้นที่ไหน';input.maxLength=240;input.autocomplete='off';
  const send=el('button','sp-send');send.type='submit';send.title='ส่งคำถาม';send.setAttribute('aria-label','ส่งคำถาม');send.append(icon('send'));form.append(input,send);
  const suggestions=el('div','sp-chip-wrap');
  for(const [label,text] of [['หน้าที่โครงสร้างที่เลือก','หน้าที่'],['กรณีอุโมงค์ข้อมือ','Carpal tunnel syndrome'],['พินอินของ合谷','合谷 พินอิน']]) {
    suggestions.append(button(label,()=>submit(text),null,'sp-chip'));
  }
  const toolbar=el('div','sp-thread-tools');const clear=button('ล้างบทสนทนา',()=>{messages=[];saveMessages(messages);render();input.focus();},'trash','sp-text-button');toolbar.append(clear);
  panel.append(thread,suggestions,form,toolbar);
  let messages=sessionMessages();
  function selectedTopic() {
    const current=api.currentEntry?.();if(!current) return null;
    const key=typeof current==='string'?current:current.id;
    return byId[key]?{item:byId[key],kind:'anatomy'}:current.zh?{item:current,kind:'anatomy'}:null;
  }
  function submit(raw,forced) {
    const q=String(raw).trim().slice(0,240);if(!q) return;
    const found=forced?[forced]:findTutorTopics(q);
    let chosen=forced || (found[0]?.score>=120 ? found[0] : null);
    if(!chosen && !found.length && /หน้าที่|เกาะต้น|เกาะปลาย|เส้นประสาทที่มาเลี้ยง|โครงสร้างที่เลือก|this (muscle|structure)|selected (muscle|structure)|^[\s]*(origin|insertion|function|pinyin|พินอิน|innervation)[\s]*$|这个|此结构/iu.test(q)) chosen=selectedTopic();
    let message;
    if(chosen) message={q,type:'answer',key:`${chosen.kind}/${chosen.item.id}`};
    else if(found.length) message={q,type:'list',keys:found.map(e=>`${e.kind}/${e.item.id}`)};
    else message={q,type:'none'};
    messages=[...messages.slice(-11),message];saveMessages(messages);input.value='';render();
    thread.scrollTop=thread.scrollHeight;
  }
  form.addEventListener('submit',event=>{event.preventDefault();submit(input.value);});
  function render() {
    thread.replaceChildren();clear.hidden=!messages.length;
    if(!messages.length){
      const introduction=el('div','sp-tutor-intro');introduction.append(icon('book'),paragraph('ถามด้วยชื่อจีน พินอิน ไทย หรืออังกฤษ เช่น “胸大肌 เกาะต้นที่ไหน”'));thread.append(introduction);return;
    }
    for(const m of messages) {
      const exchange=el('section','sp-exchange');const user=el('p','sp-question',m.q);user.setAttribute('aria-label',`คำถาม ${m.q}`);exchange.append(user);
      const answer=el('div','sp-answer');
      const entry=lookupKind.get(m.key);
      if(m.type==='answer'&&entry){
        const {item,kind}=entry;const {rows,source}=paragraphRows(entry,m.q);
        answer.append(el('span','sp-label',kindNames[kind]),entryTitle(item));
        const dl=el('dl','sp-facts');
        for(const [title,value] of rows) {if(value){dl.append(el('dt','',title),el('dd','',value));}}
        answer.append(dl,sourceLink(source));
        if(kind==='anatomy'&&api.focusTopic) answer.append(button('เปิดบัตรโครงสร้าง',()=>api.focusTopic(item.id),'book','sp-small'));
        if(['clinical','point'].includes(kind)&&api.openMarker&&Array.isArray(item.anchor)) answer.append(button('แสดงบริเวณบนโมเดล',()=>api.openMarker({id:item.id,anchor:item.anchor,view:item.view,label:item.zh,kind:kind==='point'?'acupoint':'clinical',state:kind==='point'?'landmark':'pathology',structureIds:item.structureIds||[]}), 'target','sp-small'));
      } else if(m.type==='list') {
        answer.append(paragraph('เลือกหัวข้อที่ต้องการถามเพิ่ม'));
        const options=el('div','sp-chip-wrap');for(const key of m.keys||[]) {const e=lookupKind.get(key);if(e) options.append(button(e.item.th,()=>submit(m.q,e),null,'sp-chip'));}answer.append(options);
      } else {answer.append(paragraph('ยังไม่พบคำตอบในฐานความรู้ ลองใช้ชื่อโครงสร้างหรือชื่อโรค เช่น sciatic nerve, 合谷 หรือกล้ามเนื้อหน้าอกใหญ่'));}
      exchange.append(answer);thread.append(exchange);
    }
  }
  render();return ()=>{api.clearMarker?.();panel.remove();};
}
