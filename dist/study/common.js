import {segmentsFor} from '../data/curriculum.js';

// A panel may be opened from any route. Resolve its stylesheet relative to this module.
const sheetUrl = new URL('./study.css', import.meta.url).href;
if (!document.querySelector(`link[href="${sheetUrl}"]`)) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = sheetUrl;
  document.head.append(link);
}

const svgPaths = {
  sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 9a4 4 0 0 1 0 6m2.8-9a8 8 0 0 1 0 12"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  clinical: '<path d="M4 13h4l2-7 4 12 2-6h4"/><path d="M4 4h16v16H4z" stroke-dasharray="6 2 4 3"/>',
  tcm: '<path d="M5 19c0-6 7-6 7-11m0 0 1-4m-1 4c1 6 7 5 7 11"/><circle cx="5" cy="19" r="2"/><circle cx="13" cy="4" r="2"/><circle cx="19" cy="19" r="2"/>',
  tutor: '<path d="m3 8 9-4 9 4-9 4zM7 11v4l5 3 5-3v-4m4-2v7"/>',
  notes: '<path d="m14 5 4 4M4 20l5-1L21 7a2 2 0 0 0-4-4L5 15z"/>',
  book: '<path d="M3 5c4-1 7 0 9 2 3-2 6-3 9-2v13c-3-1-6 0-9 2-3-2-5-3-9-2zM12 7v13"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5zm0 4 9 5 9-5m-18 4 9 5 9-5"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="m9 6-5 5 5 5m-5-5h10a5 5 0 0 1 5 5"/>',
  redo: '<path d="m15 6 5 5-5 5m5-5H10a5 5 0 0 0-5 5"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  send: '<path d="m4 5 16 7-16 7 3-7zm3 7h13"/>',
  eraser: '<path d="m4 13 9-9 7 7-9 9H8l-4-4zM8 9l7 7m-5 4h11"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 10v7m4-7v7"/>',
  link: '<path d="M13 4h7v7m0-7L10 14m-1-8H4v14h14v-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  next: '<path d="m10 6 6 6-6 6"/>'
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('fill','none');
  svg.setAttribute('stroke','currentColor');
  svg.setAttribute('stroke-width','1.65');
  svg.setAttribute('stroke-linecap','round');
  svg.setAttribute('stroke-linejoin','round');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('sp-icon');
  svg.innerHTML = svgPaths[name] || svgPaths.book;
  return svg;
}

export function el(tag, className='', text='') {
  const node=document.createElement(tag);
  if (className) node.className=className;
  if (text !== '') node.textContent=text;
  return node;
}

export function button(text, onClick, iconName, extraClass='') {
  const node=el('button',`sp-button ${extraClass}`.trim());
  node.type='button';
  if(iconName) node.append(icon(iconName));
  if(text) node.append(el('span','',text));
  node.addEventListener('click',onClick);
  return node;
}

export function frame(host, kind, en, th) {
  const panel=el('section',`sp-panel sp-${kind}`);
  panel.dataset.study=kind;
  const header=el('header','sp-head');
  const mark=el('span','sp-mark');
  mark.append(icon(kind));
  const title=el('div','sp-heading');
  title.append(el('div','sp-kicker',en),el('h2','',th));
  header.append(mark,title);
  panel.append(header);
  host.replaceChildren(panel);
  return panel;
}

export function paragraph(text,kind='sp-copy') { return el('p',kind,text); }
export function sourceLink(source,text='เปิดเอกสารอ้างอิง') {
  const href=typeof source==='string'?source:source?.url;
  if(!href || !/^https?:\/\//i.test(href)) return document.createDocumentFragment();
  const a=el('a','sp-source');
  a.href=href;
  a.target='_blank';
  a.rel='noopener noreferrer';
  a.append(icon('link'),el('span','',text));
  return a;
}

export function status(text='') {
  const p=el('p','sp-status',text);
  p.setAttribute('role','status');
  return p;
}

export function normalize(value='') {
  return String(value).normalize('NFD').toLowerCase().replace(/([a-z])\p{M}+/gu,'$1').normalize('NFC').replace(/[\s\p{P}\p{S}]+/gu,' ').trim();
}
export function compact(value='') {return normalize(value).replaceAll(' ','');}
export function matchesTerm(item,query,extra=[]) {
  const q=normalize(query);
  if(!q) return true;
  return [item.id,item.zh,item.py,item.th,item.en,...extra].filter(Boolean).some(value=>normalize(value).includes(q)||compact(value).includes(compact(q)));
}

export function searchInput(label) {
  const wrapper=el('label','sp-search');
  wrapper.append(icon('search'));
  const input=el('input');
  input.type='search';input.autocomplete='off';input.placeholder=label;input.setAttribute('aria-label',label);
  wrapper.append(input);
  return {wrapper,input};
}

export function choices(items,active,onPick,aria) {
  const group=el('div','sp-segments');
  group.setAttribute('aria-label',aria);group.setAttribute('role','group');
  for(const [id,title] of items) {
    const b=button(title,()=>onPick(id));
    b.dataset.choice=id;b.setAttribute('aria-pressed',String(id===active));
    group.append(b);
  }
  return group;
}

export function selectField(title,items,selected,onPick,labelOf) {
  const label=el('label','sp-field');label.append(el('span','sp-label',title));
  const select=el('select');
  for(const item of items) {const option=el('option','',labelOf(item));option.value=item.id;select.append(option);}
  select.value=selected;
  select.addEventListener('change',()=>onPick(select.value));
  label.append(select);return label;
}

export function speakChinese(text,notify=()=>{}) {
  if(!text) return false;
  if(!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    notify('เบราว์เซอร์นี้ไม่รองรับเสียงอ่าน พินอินอยู่ใต้คำศัพท์');return false;
  }
  const voiceApi=window.speechSynthesis;
  try {
    voiceApi.cancel();
    const utterance=new SpeechSynthesisUtterance(text);utterance.lang='zh-CN';utterance.rate=.78;
    const voices=voiceApi.getVoices();
    const voice=voices.find(v=>/^(zh[-_](CN|Hans)|cmn[-_]Hans)/i.test(v.lang)) || voices.find(v=>/^(zh|cmn)([-_]|$)/i.test(v.lang));
    if(voice) utterance.voice=voice;
    utterance.onerror=event=>{if(!['interrupted','canceled'].includes(event.error)) notify('เครื่องนี้ไม่สามารถเล่นเสียงภาษาจีนได้');};
    utterance.onstart=()=>notify('กำลังอ่านออกเสียงภาษาจีน');
    voiceApi.speak(utterance);return true;
  } catch {notify('เครื่องนี้ไม่สามารถเล่นเสียงภาษาจีนได้');return false;}
}

let wordId=0;
export function renderVocabulary(host,record) {
  const box=el('div','sp-vocab');
  const words=el('div','sp-words');words.setAttribute('aria-label','แตะคำจีนเพื่อดูพินอินและความหมาย');
  const result=el('div','sp-word-result');result.id=`sp-word-${++wordId}`;result.hidden=true;
  const voiceStatus=status();
  const tokens=segmentsFor(record) || [];
  const entries=tokens.length?tokens:[{zh:record.zh,py:record.py,th:record.th}];
  let active=-1;
  const close=()=>{active=-1;result.hidden=true;words.querySelectorAll('button').forEach(b=>b.setAttribute('aria-expanded','false'));};
  entries.forEach((token,index)=>{
    const b=button(token.zh,()=>{
      if(active===index){close();return;}
      active=index;voiceStatus.textContent='';
      words.querySelectorAll('button').forEach((item,other)=>item.setAttribute('aria-expanded',String(index===other)));
      const p=el('div','sp-word-def');const zh=el('strong','',token.zh);zh.lang='zh-Hans';
      p.append(zh,el('em','',token.py||'—'),el('span','',token.th||record.th));
      const voice=button('ฟังเสียง',()=>speakChinese(token.zh,s=>{voiceStatus.textContent=s;}),'sound','sp-small');
      const cancel=button('',close,'close','sp-icon-btn');cancel.setAttribute('aria-label','ปิดความหมายคำศัพท์');
      result.replaceChildren(p,voice,cancel);result.hidden=false;
    },null,'sp-word');
    b.lang='zh-Hans';b.setAttribute('aria-controls',result.id);b.setAttribute('aria-expanded','false');
    b.setAttribute('aria-label',`${token.zh} · ดูพินอินและคำแปล`);words.append(b);
  });
  const line=el('div','sp-vocab-line');
  line.append(words);
  const audio=button('',()=>speakChinese(record.zh,s=>{voiceStatus.textContent=s;}),'sound','sp-icon-btn');
  audio.setAttribute('aria-label','ฟังชื่อภาษาจีนทั้งหมด');line.append(audio);
  const phon=el('span','sp-pinyin',record.py||'');phon.lang='zh-Latn-pinyin';
  box.append(line,phon,result,voiceStatus);host.replaceChildren(box);
  return ()=>box.remove();
}

export function entryTitle(record) {
  const block=el('div','sp-entry-head');
  const vocabulary=el('div');renderVocabulary(vocabulary,record);
  block.append(vocabulary,el('h3','',record.th),el('p','sp-en',record.en));
  return block;
}

export function relatedList(record,byId,api) {
  const ids=(record.structureIds||[]).filter(id=>byId[id]);
  if(!ids.length) return document.createDocumentFragment();
  const block=el('section','sp-related');block.append(el('h4','sp-label','โครงสร้างที่เกี่ยวข้อง'));
  const items=el('div','sp-chip-wrap');
  for(const id of ids) {
    const rec=byId[id];
    if(api.focusTopic) items.append(button(rec.th,()=>api.focusTopic(id),'book','sp-chip'));
    else items.append(el('span','sp-chip',rec.th));
  }
  block.append(items);return block;
}
