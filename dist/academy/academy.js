import {createProgress, availableCards} from './progress.js';
import {makeDeck, materialize, sources, images} from './questions.js';
import {attachPen} from './pen.js';

const text = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iconPaths={
  book:'M4 4.5c3.4-.8 5.6-.2 8 1.3 2.4-1.5 4.6-2.1 8-1.3v14c-3.5-.8-5.7-.2-8 1.3-2.3-1.5-4.5-2.1-8-1.3Zm8 1.3v14',
  layers:'m12 3 9 5-9 5-9-5Zm-8 9 8 4.5 8-4.5m-16 4 8 4.5 8-4.5',
  target:'M20.5 12a8.5 8.5 0 1 1-8.5-8.5M19 5l-7 7m4-8v4h4M14.6 10.5a3 3 0 1 1-3.1-1.4',
  clock:'M12 4v2m-2-3h4m4.5 4.5 1.4-1.4M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-4v4l3 2',
  motion:'m3 14 5-1 3-8 3 14 3-8 4-1',
  model:'m12 2.7 8.1 4.7v9.3l-8.1 4.7-8.1-4.7V7.4Zm0 9.3v9.2m0-9.2 7.9-4.6M12 12 4.1 7.4',
  star:'m12 3 2.7 5.7 6.3.8-4.6 4.4 1.2 6.3-5.6-3-5.6 3 1.2-6.3L3 9.5l6.3-.8Z',
  shield:'M12 3c2.6 2 5.7 2.6 8 2.8v6.1c0 4-3.4 7.5-8 9.5-4.6-2-8-5.5-8-9.5V5.8C6.3 5.6 9.4 5 12 3Zm-3 8 2 2 4-4',
  pen:'m4 20 4.7-.9L20 7.8a2 2 0 0 0 0-2.8l-1-1a2 2 0 0 0-2.8 0L5 15.3Zm10-13 3 3',
  flip:'M4 11a8 8 0 0 1 14-4l2 2m0-5v5h-5m5 4a8 8 0 0 1-14 4l-2-2m0 5v-5h5',
  spark:'m12 3 1.6 5.9 5.9 1.6-5.9 1.6L12 18l-1.6-5.9-5.9-1.6 5.9-1.6Zm7 12 .7 2.3 2.3.7-2.3.7L19 21l-.7-2.3L16 18l2.3-.7Z',
  save:'M6 4h12v17l-6-4-6 4Z', map:'m3 6 5-2 8 3 5-2v14l-5 2-8-3-5 2Zm5-2v14m8-11v14',
  lens:'M15.8 15.8 21 21m-3.5-10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z', check:'m5 12 4 4L19 6', back:'m14 6-6 6 6 6',
  lock:'M8 10V7a4 4 0 0 1 8 0v3M6 10h12v10H6z', image:'M3.5 4h17v16h-17Zm0 12 5.5-6 4.3 4.3 2.4-2.4 4.8 4.8M16 8h.1'
};
function icon(id) {return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPaths[id]||iconPaths.book}"/></svg>`;}
const button=(action,label,cls='ac-btn',attr='')=>`<button type="button" class="${cls}" data-ac="${action}" ${attr}>${label}</button>`;
const systemNames={skeletal:'กระดูก',muscular:'กล้ามเนื้อ',nervous:'ประสาท',cardio:'หัวใจและหลอดเลือด',respiratory:'หายใจ',digestive:'ย่อยอาหาร',urinary:'ปัสสาวะ',endocrine:'ต่อมไร้ท่อ',lymph:'น้ำเหลือง',integument:'ผิวหนัง',reproductive:'สืบพันธุ์',sensory:'อวัยวะรับความรู้สึก'};
const modes={
  quiz:['แบบฝึกกายวิภาค','เลือกคำตอบจากโครงสร้างและหน้าที่','book'],
  match:['จับคู่ 3 ภาษา','เชื่อมคำจีนกับชื่อไทยและอังกฤษ','layers'],
  model:['ค้นหาบนโมเดล 3D','หมุนโมเดลแล้วแตะโครงสร้างที่ระบุ','model'],
  motion:['กล้ามเนื้อกับการเคลื่อนไหว','ระบุกล้ามเนื้อจากท่าที่กำหนด','motion'],
  image:['ระบุโครงสร้างจากภาพ','อ่านรูปร่างจากภาพตัวอย่างจริง','image'],
  timed:['ข้อสอบจับเวลา','30 วินาทีต่อข้อ เวลาหยุดเมื่อเฉลย','clock'],
  boss:['Anatomy Boss','ตอบถูกอย่างน้อย 80% เพื่อผ่าน','shield'],
  cards:['แฟลชการ์ด','ทบทวนศัพท์ตามกำหนดเวลา','flip'],
  write:['ฝึกเขียนภาษาจีน','เขียนด้วยปากกาหรือนิ้วและเทียบคำเฉลย','pen'],
  review:['ข้อที่ตอบผิด','ทดสอบซ้ำเฉพาะคำถามที่ยังตอบผิด','target'],
  vocab:['คลังศัพท์ส่วนตัว','คำที่คุณบันทึกจาก Atlas และ Academy','save']
};
const lessons=[
  {id:'bones',name:'กระดูกและตำแหน่ง',mode:'quiz',system:'skeletal'},
  {id:'systems',name:'ระบบอวัยวะ',mode:'quiz'},
  {id:'language',name:'ศัพท์จีน ไทย อังกฤษ',mode:'match'},
  {id:'movement',name:'กล้ามเนื้อและการเคลื่อนไหว',mode:'motion'},
  {id:'exam',name:'Anatomy Boss',mode:'boss'}
];
const achievements=[['เริ่มสำรวจ',s=>s.completed>=1,'จบแบบฝึกชุดแรก'],['นักศัพท์กายวิภาค',s=>s.saved.length>=5,'เก็บศัพท์ 5 คำ'],['อ่านโมเดล',s=>s.correct3d>=3,'ระบุชิ้นส่วน 3D ถูก 3 ครั้ง'],['ทบทวนสม่ำเสมอ',s=>s.cards>=12,'ประเมินแฟลชการ์ด 12 ใบ'],['ชนะบอส',s=>s.bossWins>0,'ผ่าน Anatomy Boss'],['ทันเวลา',s=>s.timedWins>0,'ทำคะแนนข้อสอบจับเวลาอย่างน้อย 80%']];

export function createAcademy({host,terms,meshIds=()=>[],startPick,onExplore,onProgress=()=>{}}) {
  if(!host || !Array.isArray(terms)) throw new TypeError('Academy requires a host element and an atlas array.');
  host.classList.add('ac-root');
  let storage; try{storage=window.localStorage;}catch{storage=null;}
  const progress=createProgress(storage,onProgress), s=progress.state;
  const by=new Map(terms.map(t=>[t.id,t]));
  let view='home', active=false, quiz=null, cards=null, pen=null, timer=null, cancelPicker=null, pickerEpoch=0, picking=false;
  let vocabSearch='', note='', lastScreen=null;
  const getMeshes=()=>{try{return [...new Set(meshIds() || [])].filter(id=>by.has(id));}catch{return [];}};
  const dueCount=()=>terms.filter(t=>s.reviews[t.id]?.due <= Date.now()).length;
  function timerStop(){clearInterval(timer);timer=null;}
  function clearPen(){pen?.destroy();pen=null;}
  function cancelPick(){pickerEpoch++;if(typeof cancelPicker==='function')cancelPicker();cancelPicker=null;picking=false;}
  function dayStats(){const today=progress.daily();return Math.min(today.correct,3);}
  function announce(msg){note=msg;const el=host.querySelector('.ac-note');if(el) el.textContent=msg;}
  function availableModes(){return Object.keys(modes).filter(k=>k!=='image'||images.length);}
  function statsBar(){const p=progress.stats();return `<div class="ac-stats" aria-label="ความคืบหน้า"><span><b>Lv. ${p.level}</b><small>ระดับ</small></span><span><b>${p.xp.toLocaleString()} <i>XP</i></b><small>ประสบการณ์</small></span><span><b>${icon('star')}${p.stars}</b><small>ดาวสะสม</small></span></div>`;}
  function meter(n,max,label){return `<progress max="${max}" value="${Math.min(max,n)}" aria-label="${text(label)}"></progress>`;}
  function head(title,sub='',back=true){return `<header class="ac-header"><div>${back?button('home',`${icon('back')} Academy`,'ac-link ac-back'):''}<h2>${text(title)}</h2>${sub?`<p>${text(sub)}</p>`:''}</div>${statsBar()}</header>`;}
  function empty(title,desc,extra=''){return `<section class="ac-empty"><span class="ac-empty-icon">${icon('book')}</span><h3>${text(title)}</h3><p>${text(desc)}</p>${extra||button('home','กลับ Academy')}</section>`;}
  function renderHome(){
    const daily=progress.daily(),due=dueCount(),totalWrong=Object.keys(s.wrong).length;
    const modeTiles = ['quiz','model','match','motion',...(images.length?['image']:[]),'timed','boss'].map(m=>{
      const [name,desc,ico]=modes[m]; return button('mode',`<span class="ac-tile-icon">${icon(ico)}</span><span><b>${name}</b><small>${desc}</small></span>`,'ac-tile',`data-mode="${m}"`);
    }).join('');
    const map=lessons.map((l,i)=>{
      const open=i===0 || s.lessons[lessons[i-1].id]>0,stars=s.lessons[l.id]||0;
      return button('lesson',`<span class="ac-lesson-node">${icon(!open?'lock':stars?'check':'map')}</span><span><b>${l.name}</b><small>${open?(stars?`${stars} / 3 ดาว`:'พร้อมเข้าเรียน'):`ผ่านบท ${lessons[i-1].name} ก่อน`}</small></span>`,'ac-lesson',`data-lesson="${i}" ${open?'':'disabled'}`);
    }).join('');
    return head('Learning Academy','ฝึกอ่านโมเดล จำศัพท์ และวัดความเข้าใจกายวิภาค',false)+`
      <div class="ac-home-grid"><section class="ac-daily"><div class="ac-section-label">${icon('target')} Daily quest</div><h3>${daily.earned?'ทำภารกิจวันนี้สำเร็จ':'ตอบถูกให้ครบ 3 ข้อ'}</h3><p>รับ 30 XP และดาว 1 ดวงเมื่อทำครบ</p><div class="ac-daily-progress">${meter(dayStats(),3,'ภารกิจรายวัน')}<b>${dayStats()} / 3</b></div>${button('mode',daily.earned?'ฝึกเพิ่ม':'เริ่มฝึก','ac-btn ac-primary','data-mode="quiz"')}</section>
      <section class="ac-review"><h3>โต๊ะทบทวน</h3>${[['cards','แฟลชการ์ด',`${due} ใบถึงกำหนด`],['review','ข้อที่ตอบผิด',`${totalWrong} ข้อ`],['vocab','คลังศัพท์ส่วนตัว',`${s.saved.length} คำ`],['write','ฝึกเขียนภาษาจีน','Apple Pencil / สัมผัส']].map(([id,title,sub])=>button('mode',`<span>${icon(modes[id][2])}${title}</span><small>${sub}</small>`,'ac-row',`data-mode="${id}"`)).join('')}</section></div>
      <section class="ac-section"><h3>สนามฝึก</h3><div class="ac-tiles">${modeTiles}</div></section>
      <section class="ac-section"><h3>แผนที่บทเรียน</h3><p class="ac-muted">ตอบถูกอย่างน้อย 60% เพื่อปลดล็อกบทถัดไป</p><div class="ac-map">${map}</div></section>
      <section class="ac-section"><h3>ความสำเร็จ</h3><div class="ac-achievements">${achievements.map(([title,earned,detail])=>`<div class="ac-badge ${earned(s)?'ac-earned':''}">${icon(earned(s)?'shield':'lock')}<span><b>${title}</b><small>${detail}</small></span></div>`).join('')}</div></section>`;
  }
  function preferences(group='quiz') {
    const keys=group==='quiz'? [['คำถาม','qPy','qTh'],['ตัวเลือก','oPy','oTh']]:[['คำถาม','qPy','qTh']];
    return `<details class="ac-prefs" ${quiz?.showPrefs||cards?.showPrefs?'open':''}><summary>ภาษาและตัวช่วย</summary><div class="ac-pref-grid">${keys.map(([title,py,th])=>`<div><span>${title}</span>${[[py,'พินอิน'],[th,'แปลไทย']].map(([key,label])=>`<label><input type="checkbox" data-pref="${key}" ${s.prefs[key]?'checked':''}>${label}</label>`).join('')}</div>`).join('')}${group==='quiz'?`<label class="ac-select-label">ระดับตัวลวง<select data-difficulty><option value="mixed" ${s.prefs.difficulty==='mixed'?'selected':''}>คละระบบ</option><option value="similar" ${s.prefs.difficulty==='similar'?'selected':''}>ชื่อในระบบใกล้กัน</option></select></label>`:''}</div></details>`;
  }
  function questionText(q){return `<div class="ac-stem"><h3 lang="zh-Hans">${text(q.zh)}</h3>${s.prefs.qPy?`<p class="ac-pinyin" lang="zh-Latn">${text(q.py)}</p>`:''}${s.prefs.qTh?`<p lang="th">${text(q.th)}</p>`:''}</div>`;}
  function optionRows(q){return `<div class="ac-options">${q.options.map((id,i)=>{const t=by.get(id);const graded=!!quiz.answer;return button('answer',`<span class="ac-letter">${String.fromCharCode(65+i)}</span><span class="ac-option-text"><b lang="zh-Hans">${text(t.zh)}</b>${s.prefs.oPy?`<small class="ac-pinyin">${text(t.py)}</small>`:''}${s.prefs.oTh?`<small>${text(t.th)}</small>`:''}</span>`,'ac-option'+(graded && id===q.target?' ac-correct':graded && id===quiz.answer.selected?' ac-wrong':''),`data-id="${text(id)}" ${graded?'disabled':''}`);}).join('')}</div>`;}
  function matching(q){return `<div class="ac-pairs">${[['th','ชื่อภาษาไทย',q.thaiOrder],['en','English name',q.englishOrder]].map(([lang,title,order])=>`<fieldset><legend>${title}</legend>${order.map(id=>button('pair',text(by.get(id)[lang]),'ac-pair'+(quiz.pair[lang]===id?' ac-selected':'')+(quiz.answer && q.target===id?' ac-correct':''),`data-id="${text(id)}" data-lang="${lang}" aria-pressed="${quiz.pair[lang]===id}" ${quiz.answer?'disabled':''}`)).join('')}</fieldset>`).join('')}</div>${quiz.answer?'':button('checkpair','ตรวจคู่คำ','ac-btn ac-primary',quiz.pair.th && quiz.pair.en?'':'disabled')}`;}
  function flashWord(t){return `${text(t.zh)} <span class="ac-pinyin">${text(t.py)}</span> · ${text(t.th)} · ${text(t.en)}`;}
  function penArea(){return `<section class="ac-pen"><div class="ac-pen-head"><strong>${icon('pen')} กระดานเขียน</strong><span>${button('undo','ย้อนเส้น','ac-link')}${button('clear','ล้าง','ac-link')}</span></div><canvas aria-label="พื้นที่เขียนภาษาจีนด้วยปากกาหรือนิ้ว"></canvas><small>บันทึกลายเส้นบนเครื่อง คุณเทียบลายมือกับเฉลยได้หลังตอบ</small></section>`;}
  function results(q){
    const a=quiz.answer,t=by.get(q.target),source=sources[q.source],seen=[...new Set([q.target,...(q.kind==='model'?[a.selected]:q.options)].filter(id=>by.has(id)))];
    const how=q.kind==='match'&&a.selected==='mixed'?`<p>คู่ที่เลือก · ${text(by.get(quiz.pair.th)?.th)} / ${text(by.get(quiz.pair.en)?.en)}</p>`:'';
    return `<section class="ac-feedback ${a.ok?'is-right':'is-wrong'}" tabindex="-1"><div class="ac-feedback-title">${icon(a.ok?'check':'target')}<b>${a.ok?'ตอบถูก · +20 XP':a.selected==='timeout'?'หมดเวลา':'ทบทวนคำตอบ'}</b></div><h4>${flashWord(t)}</h4>${how}<p>${text(t.desc)}</p><details class="ac-rationale" open><summary>เหตุผลของแต่ละคำตอบ</summary>${seen.map(id=>{const row=by.get(id);return `<p><strong>${id===q.target?'ถูก':'ผิด'} · ${text(row.zh)} (${text(row.py)})</strong> ${q.kind==='word'||q.kind==='match'?`${text(row.en)} หมายถึง ${text(row.th)}. `:''}${text(q.why?.[id] || row.desc)}</p>`;}).join('')}</details><div class="ac-cue"><b>หลักจำ</b> ${text(q.cue)}</div>${source?`<a class="ac-source" href="${source[1]}" target="_blank" rel="noopener noreferrer">${text(source[0])}</a>`:''}<div class="ac-actions">${button('next',quiz.index===quiz.deck.length-1?'ดูผลการฝึก':'ข้อต่อไป','ac-btn ac-primary')}${button('save',icon('save')+(s.saved.includes(t.id)?'บันทึกแล้ว':'บันทึกคำนี้'),'ac-btn',`data-id="${text(t.id)}" aria-pressed="${s.saved.includes(t.id)}"`)}</div></section>`;
  }
  function quizView(){
    const mode=quiz?.mode||'quiz';let out=head(quiz?.lesson?lessons.find(l=>l.id===quiz.lesson)?.name:modes[mode][0],modes[mode][1]);
    if(!quiz?.deck.length) return out+empty(mode==='review'?'ยังไม่มีข้อที่ต้องแก้':mode==='model'?'ยังไม่มีชิ้นส่วนพร้อมให้ทดสอบบนโมเดลนี้':'ไม่มีคำถามในชุดนี้',mode==='review'?'คำถามที่ตอบผิดจะเก็บไว้จนกว่าจะกลับมาตอบถูก':mode==='model'?'เปิด Atlas และรอให้โมเดลโหลด หรือเลือกแบบฝึกจากสนามฝึกได้':'เลือกหมวดอื่นเพื่อฝึกต่อ');
    if(quiz.done) return out+`<section class="ac-complete"><span class="ac-award">${icon(quiz.mode==='boss'?'shield':'star')}</span><h3>${quiz.mode==='boss'?(quiz.finish.bossWon?'ผ่าน Anatomy Boss':'จบการท้าบอส'):'จบการฝึก'}</h3><div class="ac-score">${quiz.hits}<span> / ${quiz.deck.length}</span></div><p>ได้ดาว ${quiz.finish.stars} ดวง · ตอบถูก ${Math.round(100*quiz.hits/quiz.deck.length)}%</p><div class="ac-actions">${button('home','กลับ Academy','ac-btn ac-primary')}${button('mode','ทบทวนข้อผิด','ac-btn','data-mode="review"')}</div></section>`;
    const q=quiz.current,clock=mode==='timed'&&!quiz.answer;
    out+=`<section class="ac-study"><div class="ac-runline"><span>ข้อ ${quiz.index+1} / ${quiz.deck.length}</span><span>${quiz.hits} ถูก${clock?' · <b data-clock></b>':''}</span></div>${meter(quiz.index+(quiz.answer?1:0),quiz.deck.length,'ความคืบหน้าชุดคำถาม')}${preferences()}${questionText(q)}`;
    if(q.photo){const src=new URL(q.photo.file,import.meta.url).href;out+=`<figure class="ac-plate"><img src="${text(src)}" loading="eager" alt="ภาพฉายของโครงสร้างกายวิภาคสำหรับข้อสอบ"><figcaption>${text(q.photo.credit)}</figcaption></figure>`;}
    if(q.kind==='match') out+=matching(q);
    else if(q.kind==='model') out+=quiz.answer?'':button('pick',`${icon('model')} เปิดโมเดลแล้วแตะคำตอบ`,'ac-btn ac-primary',picking?'disabled':'');
    else out+=optionRows(q);
    if(quiz.answer)out+=results(q);else out+=`<div class="ac-ink-toggle">${button('pen',`${icon('pen')}${quiz.ink?'ปิดกระดานเขียน':'จดคำตอบด้วยปากกา'}`,'ac-link',`aria-pressed="${quiz.ink}"`)}</div>${quiz.ink?penArea():''}`;
    return out+'</section>';
  }
  function deckForCards(){let pool=terms;if(cards.scope==='saved')pool=pool.filter(t=>s.saved.includes(t.id));if(cards.scope==='due')pool=pool.filter(t=>s.reviews[t.id]?.due<=Date.now());return availableCards(pool,s).slice(0,12);}
  function cardsView(){
    const name=cards.write?'write':'cards';const remaining=cards.deck.length-cards.index;
    let out=head(modes[name][0],modes[name][1]);
    out+=`<div class="ac-card-filter"><label>ชุดคำศัพท์ <select data-card-scope>${[['all','ครบกำหนดและคำใหม่'],['due','เฉพาะคำที่ถึงกำหนด'],['saved','คำที่บันทึกและถึงรอบ / คำใหม่']].map(([v,l])=>`<option value="${v}" ${cards.scope===v?'selected':''}>${l}</option>`).join('')}</select></label></div>`;
    if(!remaining)return out+empty(cards.deck.length?'จบรอบทบทวนแล้ว':'ไม่มีคำถึงกำหนดในชุดนี้','กำหนดรอบต่อไปตามผลที่คุณประเมิน เลือกชุดคำใหม่หรือกลับมาเมื่อถึงกำหนด');
    const t=cards.deck[cards.index];out+=`<section class="ac-study"><div class="ac-runline"><span>${cards.index+1} / ${cards.deck.length}</span><span>${s.reviews[t.id]?'ทบทวน':'คำใหม่'}</span></div>${meter(cards.index,cards.deck.length,'จำนวนบัตรทบทวน')}${preferences('cards')}`;
    if(cards.write)out+=questionText({zh:'请写出这个结构的中文名称。',py:'Qǐng xiěchū zhège jiégòu de Zhōngwén míngchēng.',th:'เขียนชื่อโครงสร้างนี้เป็นภาษาจีน'})+`<p class="ac-targetword">${text(t.en)}</p>${penArea()}`;
    else out+=`<div class="ac-card-face"><b lang="zh-Hans">${text(t.zh)}</b>${s.prefs.qPy?`<p class="ac-pinyin">${text(t.py)}</p>`:''}${s.prefs.qTh?`<p>${text(t.th)}</p>`:''}</div>`;
    if(cards.revealed)out+=`<div class="ac-card-answer"><b>${flashWord(t)}</b><p>${text(t.desc)}</p>${button('save',icon('save')+(s.saved.includes(t.id)?'บันทึกแล้ว':'เก็บศัพท์'),'ac-link',`data-id="${text(t.id)}"`)}</div><h4>คุณจำคำนี้ได้แค่ไหน?</h4><div class="ac-ratings">${[['again','อีกครั้ง','10 นาที'],['hard','ยาก','≥1 วัน'],['good','จำได้','≥1 วัน'],['easy','ง่าย','≥4 วัน']].map(([id,label,next])=>button('grade',`<b>${label}</b><small>${next}</small>`,'ac-btn',`data-rating="${id}"`)).join('')}</div>`;
    else out+=button('flip',icon('flip')+'เปิดเฉลย','ac-btn ac-primary');
    return out+'</section>';
  }
  function vocabList(){
    const norm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
    const found=s.saved.map(id=>by.get(id)).filter(Boolean).filter(t=>[t.en,t.zh,t.py,t.th].some(v=>norm(v).includes(norm(vocabSearch))));
    return found.length?found.map(t=>`<article class="ac-vocab-row"><div><b>${flashWord(t)}</b><p>${text(t.desc)}</p></div><div>${onExplore?button('explore','ดูใน Atlas','ac-link',`data-id="${text(t.id)}"`):''}${button('save','นำออก','ac-link',`data-id="${text(t.id)}"`)}</div></article>`).join(''):`<p class="ac-muted">${s.saved.length?'ไม่พบคำที่ค้นหา':'แตะบันทึกคำศัพท์ใน Atlas หรือหลังเฉลยเพื่อเริ่มสะสม'}</p>`;
  }
  function render(){
    clearPen();if(!active)return;
    let content='';
    if(view==='home')content=renderHome();else if(view==='quiz')content=quizView();else if(view==='cards')content=cardsView();
    else if(view==='vocab')content=head('คลังศัพท์ส่วนตัว',`${s.saved.length} คำที่บันทึกไว้`)+`<section class="ac-study"><label class="ac-search-label">ค้นหาคำศัพท์<input data-vocab-search type="search" value="${text(vocabSearch)}" placeholder="จีน · พินอิน · ไทย · English"></label><div data-vocab-list>${vocabList()}</div></section>`;
    const storageMessage=progress.stats().persisted?'':'บันทึกลงเครื่องไม่สำเร็จ ความคืบหน้าครั้งนี้เก็บได้ระหว่างเปิดหน้าเว็บ';
    host.innerHTML=`<div class="ac-shell">${content}<p class="ac-note" role="status">${text(note||storageMessage)}</p></div>`;
    const canvas=host.querySelector('.ac-pen canvas');
    if(canvas){const tag=view==='cards'?'card/'+cards.deck[cards.index].id:quiz.current.key;pen=attachPen(canvas,s.ink[tag]||[],lines=>progress.storeInk(tag,lines));}
    updateClock();
  }
  function updateClock(){if(!quiz?.end || quiz.answer || view!=='quiz' || quiz.done)return;const n=Math.max(0,Math.ceil((quiz.end-Date.now())/1000));const el=host.querySelector('[data-clock]');if(el){el.textContent=n+' วินาที';el.classList.toggle('ac-urgent',n<=5);}if(n===0)submit(false,'timeout');}
  function clockStart(seconds=30){timerStop();if(quiz?.mode!=='timed'||quiz.answer||quiz.done)return;quiz.end=Date.now()+seconds*1000;timer=setInterval(updateClock,250);}
  function newQ(){quiz.current=materialize(quiz.deck[quiz.index],terms,by,s.prefs.difficulty);quiz.answer=null;quiz.pair={};quiz.ink=false;quiz.end=null;clockStart();}
  function begin(mode,opts={}){
    timerStop();cancelPick();note='';cards=null;quiz=null;
    if(mode==='home'||mode==='vocab') view=mode;
    else if(mode==='cards'||mode==='write'){view='cards';cards={write:mode==='write',scope:'all',index:0,revealed:false,showPrefs:false};cards.deck=deckForCards();}
    else{view='quiz';quiz={mode,lesson:opts.lesson,deck:makeDeck(mode,terms,getMeshes(),s.wrong,opts),index:0,hits:0,showPrefs:false,done:false};if(quiz.deck.length)newQ();}
    render();if(host.scrollTo)host.scrollTo(0,0);
  }
  function submit(ok,selected){
    if(!quiz?.current||quiz.answer||quiz.done)return;
    timerStop();quiz.answer={ok,selected};quiz.ink=false;if(ok)quiz.hits++;
    progress.recordAnswer({...quiz.current,chosen:selected},ok);render();host.querySelector('.ac-feedback')?.focus({preventScroll:false});
  }
  function next(){if(!quiz?.answer||quiz.done)return;if(quiz.index+1===quiz.deck.length){quiz.done=true;quiz.finish=progress.finish(quiz.mode,quiz.hits,quiz.deck.length,quiz.lesson);}else{quiz.index++;newQ();}note='';render();host.querySelector('.ac-study,.ac-complete')?.scrollIntoView({block:'nearest'});}
  async function pick(){
    if(!startPick||!getMeshes().includes(quiz.current.target)){announce('ชิ้นส่วนนี้ยังไม่พร้อมในโมเดลปัจจุบัน กรุณาเปิด Atlas แล้วโหลดระบบนี้');return;}
    if(picking)return;picking=true;const epoch=++pickerEpoch;const q=quiz.current;
    function close(){picking=false;cancelPicker=null;active=true;}
    try{
      const cleanup=await startPick({targetId:q.target,allowIds:getMeshes(),onPick:id=>{if(epoch!==pickerEpoch||quiz?.current!==q||quiz.answer)return;close();submit(id===q.target,id);},onCancel:()=>{if(epoch!==pickerEpoch)return;close();render();announce('กลับจากโมเดลแล้ว คุณเริ่มค้นหาใหม่ได้');}});
      if(epoch===pickerEpoch&&picking)cancelPicker=cleanup;
    }catch{if(epoch===pickerEpoch){close();render();announce('เปิดโมเดลไม่สำเร็จ กรุณาลองใหม่');}}
  }
  function onClick(e){const b=e.target.closest('button[data-ac]');if(!b||b.disabled||!host.contains(b))return;
    const a=b.dataset.ac,id=b.dataset.id;note='';
    if(a==='home')begin('home');
    else if(a==='mode'&&availableModes().includes(b.dataset.mode))begin(b.dataset.mode);
    else if(a==='lesson'){const i=Number(b.dataset.lesson),l=lessons[i];if(l && (!i||s.lessons[lessons[i-1].id]>0))begin(l.mode,{lesson:l.id,system:l.system});}
    else if(a==='answer'&&quiz.current.options.includes(id))submit(id===quiz.current.target,id);
    else if(a==='pair'&&!quiz.answer){quiz.pair[b.dataset.lang]=id;render();host.querySelector(`[data-lang="${b.dataset.lang}"][data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true});}
    else if(a==='checkpair'&&quiz.pair.th&&quiz.pair.en)submit(quiz.pair.th===quiz.current.target&&quiz.pair.en===quiz.current.target,quiz.pair.th===quiz.pair.en?quiz.pair.en:'mixed');
    else if(a==='pick')pick();else if(a==='next')next();
    else if(a==='pen'){quiz.ink=!quiz.ink;render();}
    else if(a==='undo')pen?.undo();else if(a==='clear')pen?.clear();
    else if(a==='save'&&by.has(id)){const saved=progress.toggleSaved(id);render();announce(saved?'บันทึกคำศัพท์แล้ว':'นำคำนี้ออกจากคลังศัพท์แล้ว');}
    else if(a==='explore'&&by.has(id))onExplore?.(id);
    else if(a==='flip'&&cards){cards.revealed=true;render();}
    else if(a==='grade'&&cards?.revealed&&['again','hard','good','easy'].includes(b.dataset.rating)){progress.review(cards.deck[cards.index].id,b.dataset.rating);cards.index++;cards.revealed=false;render();}
  }
  function onChange(e){
    const t=e.target;
    if(t.matches('[data-pref]')){progress.preference(t.dataset.pref,t.checked);render();host.querySelector(`[data-pref="${t.dataset.pref}"]`)?.focus({preventScroll:true});}
    if(t.matches('[data-difficulty]')){progress.preference('difficulty',t.value);if(!quiz.answer&&quiz.current?.kind==='word')quiz.current=materialize(quiz.deck[quiz.index],terms,by,t.value);render();}
    if(t.matches('[data-card-scope]')){cards.scope=t.value;cards.index=0;cards.revealed=false;cards.deck=deckForCards();render();}
  }
  function onInput(e){if(e.target.matches('[data-vocab-search]')){vocabSearch=e.target.value;host.querySelector('[data-vocab-list]').innerHTML=vocabList();}}
  function onToggle(e){if(e.target.matches('.ac-prefs')){if(view==='quiz'&&quiz)quiz.showPrefs=e.target.open;if(view==='cards'&&cards)cards.showPrefs=e.target.open;}}
  host.addEventListener('click',onClick);host.addEventListener('change',onChange);host.addEventListener('input',onInput);host.addEventListener('toggle',onToggle,true);
  const api={
    open(mode){active=true;if(picking && (!mode||mode==='home')){render();return;}if(!mode&&lastScreen){lastScreen=null;if(quiz?.mode==='timed'&&!quiz.answer&&!quiz.done)clockStart(quiz.remainder??30);render();return;}begin(mode&&availableModes().includes(mode)?mode:'home');lastScreen=null;},
    leave(){active=false;lastScreen=view;if(quiz?.mode==='timed'&&quiz.end&&!quiz.answer)quiz.remainder=Math.max(0,(quiz.end-Date.now())/1000);timerStop();clearPen();},
    isSaved(id){return s.saved.includes(id);},toggleSaved(id){if(!by.has(id))return false;const added=progress.toggleSaved(id);if(active)render();return added;},
    stats:progress.stats,
    destroy(){api.leave();cancelPick();host.removeEventListener('click',onClick);host.removeEventListener('change',onChange);host.removeEventListener('input',onInput);host.removeEventListener('toggle',onToggle,true);host.replaceChildren();}
  };
  return api;
}
