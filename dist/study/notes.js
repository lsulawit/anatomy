import {button,el,frame,icon,paragraph,status} from './common.js';

const PREFIX='lucky.study.note.v1.';
const inkColors=[['#8ae7ff','ฟ้า'],['#ffd27b','ทอง'],['#c6a3ff','ม่วง'],['#ff949f','แดง']];
const MAX_HISTORY=32;
const uid=()=>globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

function validNote(raw) {
  return raw && typeof raw.id==='string' && typeof raw.text==='string' && typeof raw.title==='string' && Array.isArray(raw.strokes) && raw.context && typeof raw.context==='object';
}
function readNotes() {
  const records=[];
  try {
    for(let i=0;i<localStorage.length;i++) {
      const key=localStorage.key(i);
      if(!key?.startsWith(PREFIX)) continue;
      try {const item=JSON.parse(localStorage.getItem(key));if(validNote(item)) records.push(item);} catch { /* Skip a damaged entry, retaining all other cards. */ }
    }
  } catch { /* Restricted storage still permits editing during the session. */ }
  return records.sort((a,b)=>Number(b.modified)-Number(a.modified));
}
function capture(api) {
  const item=api.currentEntry?.(), context=api.getContext?.()||{};
  const c={id:context.id||item?.id||'',label:context.label||item?.th||item?.en||'ภาพรวมร่างกาย',sex:context.sex||'',view:context.view||'',...context};
  try{return JSON.parse(JSON.stringify(c));}catch{return {id:c.id,label:c.label,view:c.view,sex:c.sex};}
}
function blank(api) {return {id:uid(),context:capture(api),title:'',text:'',strokes:[],modified:Date.now()};}
function comparable(note,current) {
  for(const key of ['id','sex','view']) {
    const a=note[key],b=current[key];
    if(typeof a==='string' && typeof b==='string' && a && b && a!==b) return false;
  }
  // A camera snapshot, when supplied, identifies a camera-aligned drawing more precisely than a preset label.
  if(note.camera&&current.camera) {
    const flatten=(v)=>Array.isArray(v)?v.flatMap(flatten):v&&typeof v==='object'?Object.keys(v).sort().flatMap(k=>flatten(v[k])):typeof v==='number'?[v]:[];
    const a=flatten(note.camera),b=flatten(current.camera);
    if(a.length&&b.length&&a.length===b.length&&a.some((v,i)=>Math.abs(v-b[i])>0.025)) return false;
  }
  return true;
}
function strokeDistance(point,coords) {
  let min=Infinity;
  for(let i=0;i<coords.length;i++) {
    const a=coords[i], b=coords[Math.max(0,i-1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
    const k=d?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/d)):0;
    min=Math.min(min,Math.hypot(point[0]-a[0]-k*dx,point[1]-a[1]-k*dy));
  }
  return min;
}

export function mountNotes(host,api={}) {
  const panel=frame(host,'notes','ANNOTATION BOOK','สมุดจดบนโมเดล');
  let active=blank(api),records=readNotes(),dirty=false,writing=false,tool='pen',color=inkColors[0][0],size=2.5;
  let drawing=null,eraserBackup=null,trashPending=false,pointerId=null,paintFrame=0,saveTimer=0,repaintFrame=0,scale=1,alive=true;
  let history=[],future=[];
  const external=typeof api.noteOverlay==='function'?api.noteOverlay():api.noteOverlay;
  const embedded=!(external instanceof HTMLElement);
  const fallback=el('div','sp-notepaper');
  const board=external instanceof HTMLCanvasElement?external:el('canvas','sp-ink');
  const previousClass=board.className,priorDisplay=board.style.display;
  board.classList.add('sp-ink');board.setAttribute('aria-label','พื้นที่วาดเส้นด้วยปากกาหรือนิ้ว');board.style.display='block';
  if(!(external instanceof HTMLCanvasElement)) (embedded?fallback:external).append(board);
  const ctx=board.getContext('2d');
  const contextRow=el('div','sp-note-context');contextRow.append(icon('pin'));const contextText=el('strong');contextRow.append(contextText);
  const viewMessage=status();
  const titleWrap=el('label','sp-field');titleWrap.append(el('span','sp-label','หัวข้อบันทึก'));const title=el('input');title.type='text';title.maxLength=90;title.placeholder='เช่น จุดเกาะปลายของกล้ามเนื้อ';titleWrap.append(title);
  const bodyWrap=el('label','sp-field');bodyWrap.append(el('span','sp-label','สิ่งที่อยากจำ'));const body=el('textarea');body.rows=3;body.maxLength=8000;body.placeholder='พิมพ์ข้อความประกอบภาพที่ศึกษา…';bodyWrap.append(body);
  const write=button('',()=>setWriting(!writing),'notes','sp-action');write.dataset.noteAction='draw';const writeLabel=el('span');write.append(writeLabel);
  const restore=button('กลับมุมที่บันทึก',async()=>{
    if(api.restoreContext){setWriting(false);await api.restoreContext(active.context);if(alive){discardStatus();schedulePaint();}}
  },'target','sp-small');
  const paperTools=el('div','sp-ink-tools');
  const pen=button('ปากกา',()=>setTool('pen'),'notes','sp-small');
  const erase=button('ยางลบ',()=>setTool('erase'),'eraser','sp-small');
  const undo=button('',()=>travel(false),'undo','sp-icon-btn');undo.title='ย้อนเส้นล่าสุด';undo.setAttribute('aria-label',undo.title);
  const redo=button('',()=>travel(true),'redo','sp-icon-btn');redo.title='ทำเส้นซ้ำ';redo.setAttribute('aria-label',redo.title);
  paperTools.append(pen,erase,undo,redo);
  const palette=el('div','sp-palette');palette.setAttribute('aria-label','สีปากกา');
  const colorButtons=[];
  for(const [hex,label] of inkColors) {
    const b=button('',()=>{color=hex;setTool('pen');},null,'sp-swatch');b.style.setProperty('--ink',hex);b.title=`หมึกสี${label}`;b.setAttribute('aria-label',b.title);palette.append(b);colorButtons.push(b);
  }
  const weightLabel=el('label','sp-weight','ขนาดเส้น');const weight=el('select');for(const [v,t] of [[1.5,'เล็ก'],[2.5,'กลาง'],[4,'ใหญ่']]){const o=el('option','',t);o.value=v;weight.append(o);}weight.value=size;weight.addEventListener('change',()=>size=Number(weight.value));weightLabel.append(weight);palette.append(weightLabel);
  const actionRow=el('div','sp-note-actions');actionRow.append(write,restore);
  const noteStatus=status();const add=button('บันทึกใหม่',()=>{flush();switchTo(blank(api));},'plus','sp-small');const archive=el('section','sp-note-archive');const archiveHeading=el('div','sp-archive-heading');archiveHeading.append(el('h4','sp-label','บันทึกของฉัน'),add);const archived=el('div','sp-archived');archive.append(archiveHeading,archived);
  const trash=button('ลบบันทึกนี้',()=>{
    if(!trashPending){trashPending=true;trash.querySelector('span').textContent='ยืนยันลบบันทึก';return;}
    clearTimeout(saveTimer);try{localStorage.removeItem(PREFIX+active.id);}catch{noteStatus.textContent='ลบบันทึกจากพื้นที่จัดเก็บไม่ได้';return;}
    records=records.filter(note=>note.id!==active.id);switchTo(blank(api));noteStatus.textContent='ลบบันทึกแล้ว';
  },'trash','sp-text-button');
  panel.append(contextRow,titleWrap,bodyWrap,actionRow,paperTools,palette);
  if(embedded) panel.append(fallback);
  panel.append(viewMessage,noteStatus,trash,archive);
  const quality=Math.min(2,window.devicePixelRatio||1);
  let boxWidth=0,boxHeight=0,lastMode=null;
  function resizeBoard() {
    if(!alive)return;
    const box=board.getBoundingClientRect();if(!box.width||!box.height)return;
    boxWidth=box.width;boxHeight=box.height;scale=box.height;
    const pw=Math.round(boxWidth*quality),ph=Math.round(boxHeight*quality);
    if(pw!==board.width)board.width=pw;if(ph!==board.height)board.height=ph;
    schedulePaint();
  }
  function drawStroke(stroke) {
    const points=stroke.points;if(!Array.isArray(points)||!points.length)return;
    const width=Math.max(.8,Math.min(18,Number(stroke.widthU||.004)*scale));
    ctx.strokeStyle=stroke.color;ctx.fillStyle=stroke.color;ctx.lineCap='round';ctx.lineJoin='round';
    const x=v=>v*scale+boxWidth/2,y=v=>v*scale;
    if(points.length===1){ctx.beginPath();ctx.arc(x(points[0][0]),y(points[0][1]),width*.45,0,Math.PI*2);ctx.fill();return;}
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];ctx.lineWidth=width*(.50+.90*((a[2]+b[2])/2));ctx.beginPath();ctx.moveTo(x(a[0]),y(a[1]));ctx.lineTo(x(b[0]),y(b[1]));ctx.stroke();
    }
  }
  function inView(){return embedded||writing||comparable(active.context,capture(api));}
  function draw() {
    paintFrame=0;if(!alive||!ctx||!boxWidth||!boxHeight)return;
    ctx.setTransform(quality,0,0,quality,0,0);ctx.clearRect(0,0,boxWidth,boxHeight);
    const visible=inView();if((active.strokes.length||drawing)&&visible){for(const s of active.strokes)drawStroke(s);if(drawing)drawStroke(drawing);}
    if(lastMode!==visible){lastMode=visible;discardStatus();}
  }
  function schedulePaint(){if(!paintFrame)paintFrame=requestAnimationFrame(draw);}
  function discardStatus(){
    if(!active.strokes.length&&!writing) viewMessage.textContent='เส้นบันทึกผูกกับโครงสร้างและมุมมองขณะวาด';
    else if(!inView()) viewMessage.textContent='มุมมองเปลี่ยนแล้ว เปิดมุมที่บันทึกเพื่อดูเส้นเดิม';
    else viewMessage.textContent=writing?'กำลังเขียน · ปิดการเขียนเพื่อหมุนโมเดล':'แตะเขียนเพื่อเพิ่มเส้นในมุมที่บันทึก';
  }
  function syncControls(){
    writeLabel.textContent=writing?'เสร็จสิ้นการเขียน':(embedded?'เขียนบนกระดาษ':'เขียนบนโมเดล');write.setAttribute('aria-pressed',String(writing));
    pen.setAttribute('aria-pressed',String(tool==='pen'));erase.setAttribute('aria-pressed',String(tool==='erase'));
    colorButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(inkColors[i][0]===color)));
    undo.disabled=!history.length;redo.disabled=!future.length;restore.hidden=embedded||!api.restoreContext;trash.hidden=!records.some(v=>v.id===active.id);
    board.classList.toggle('sp-writing',writing);discardStatus();
  }
  function setTool(value){tool=value;syncControls();}
  async function setWriting(next){
    if(next&& !active.strokes.length) {active.context=capture(api);renderContext();}
    if(next&&!inView()&&api.restoreContext){await api.restoreContext(active.context);if(!alive)return;}
    if(next&&!inView()){viewMessage.textContent='กลับไปยังมุมของบันทึกนี้ หรือเริ่มบันทึกใหม่ที่มุมปัจจุบัน';return;}
    if(!next&&pointerId!==null) finish(null);
    writing=!!next;api.lockView?.(writing);syncControls();schedulePaint();
  }
  function snapshot(previous) {history=[...history.slice(-MAX_HISTORY+1),previous];future=[];syncControls();}
  function travel(isRedo){
    const stack=isRedo?future:history,opposite=isRedo?history:future;if(!stack.length)return;
    opposite.push(active.strokes);active.strokes=stack.pop();markChanged();syncControls();schedulePaint();
  }
  function point(event) {
    const box=board.getBoundingClientRect(),s=box.height||1;
    const round=v=>Math.round(v*10000)/10000;
    return [round((event.clientX-box.left-box.width/2)/s),round((event.clientY-box.top)/s),round(event.pointerType==='pen'&&event.pressure>0?event.pressure:.5)];
  }
  function eraseAt(p){
    const rad=Math.max(.009,9/Math.max(1,scale));
    active.strokes=active.strokes.filter(stroke=>strokeDistance(p,stroke.points)>rad+(stroke.widthU||0)/2);
  }
  function start(event){
    if(!writing||pointerId!==null||(event.button!==0&&event.button!==5))return;
    event.preventDefault();pointerId=event.pointerId;board.setPointerCapture?.(pointerId);const p=point(event);
    const isErase=tool==='erase'||event.button===5||Boolean(event.buttons&32);
    if(isErase){eraserBackup=active.strokes;eraseAt(p);}else{drawing={color,widthU:size/Math.max(1,scale),points:[p]};}
    schedulePaint();
  }
  function move(event){
    if(pointerId!==event.pointerId)return;event.preventDefault();
    const samples=event.getCoalescedEvents?.()||[];
    for(const sample of samples.length?samples:[event]){
      const p=point(sample);
      if(drawing){const last=drawing.points.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])>.0007&&drawing.points.length<4000)drawing.points.push(p);}
      else if(eraserBackup) eraseAt(p);
    }
    schedulePaint();
  }
  function finish(event){
    if(pointerId===null||(event&&pointerId!==event.pointerId))return;
    if(event?.type==='pointerup')move(event);
    const previous=pointerId;pointerId=null;
    if(board.hasPointerCapture?.(previous))board.releasePointerCapture(previous);
    if(drawing){const previousStrokes=active.strokes;active.strokes=[...previousStrokes,drawing];drawing=null;snapshot(previousStrokes);markChanged();}
    if(eraserBackup){if(eraserBackup.length!==active.strokes.length){snapshot(eraserBackup);markChanged();}eraserBackup=null;}
    schedulePaint();
  }
  function renderContext(){contextText.textContent=[active.context.label||'ภาพรวมร่างกาย',active.context.sex,active.context.view].filter(x=>typeof x==='string'&&x).join(' · ');}
  function archiveList(){
    archived.replaceChildren();
    if(!records.length){archived.append(paragraph('บันทึกจะปรากฏที่นี่เมื่อพิมพ์ข้อความหรือวาดเส้น','sp-empty'));return;}
    for(const item of records){
      const name=item.title.trim() || item.text.trim().slice(0,40) || item.context.label || 'บันทึกภาพ';
      const b=button('',()=>{if(item.id!==active.id){flush();switchTo(JSON.parse(JSON.stringify(item)));}});b.setAttribute('aria-current',item.id===active.id?'true':'false');
      const meta=el('span','sp-note-summary');meta.append(el('strong','',name),el('small','',[item.context.label,`${item.strokes.length} เส้น`].filter(Boolean).join(' · ')));
      b.append(icon('notes'),meta);archived.append(b);
    }
  }
  function markChanged(){dirty=true;clearTimeout(saveTimer);noteStatus.textContent='กำลังบันทึก…';saveTimer=setTimeout(flush,320);}
  function flush(){
    clearTimeout(saveTimer);
    if(!dirty)return;
    if(!active.text.trim()&&!active.title.trim()&&!active.strokes.length&&!records.some(v=>v.id===active.id)){dirty=false;noteStatus.textContent='';return;}
    active.modified=Date.now();
    try{localStorage.setItem(PREFIX+active.id,JSON.stringify(active));dirty=false;noteStatus.textContent='บันทึกบนอุปกรณ์แล้ว';}
    catch{noteStatus.textContent='พื้นที่จัดเก็บไม่พร้อม บันทึกนี้ยังเปิดดูได้ระหว่างใช้งานครั้งนี้';}
    records=[JSON.parse(JSON.stringify(active)),...records.filter(item=>item.id!==active.id)];archiveList();syncControls();
  }
  function switchTo(item){
    setWriting(false);active=item;title.value=item.title;body.value=item.text;history=[];future=[];dirty=false;trashPending=false;trash.querySelector('span').textContent='ลบบันทึกนี้';noteStatus.textContent='';
    renderContext();syncControls();archiveList();schedulePaint();
  }
  title.addEventListener('input',()=>{active.title=title.value;markChanged();});body.addEventListener('input',()=>{active.text=body.value;markChanged();});
  const listeners=[['pointerdown',start],['pointermove',move],['pointerup',finish],['pointercancel',finish],['lostpointercapture',finish]];
  for(const [type,fn] of listeners)board.addEventListener(type,fn);
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(resizeBoard):null;
  resize?.observe(board);window.addEventListener('resize',resizeBoard);
  function pageHide(){finish(null);flush();}
  const visible=()=>{if(document.hidden)pageHide();};document.addEventListener('visibilitychange',visible);window.addEventListener('pagehide',pageHide);
  const watch=setInterval(()=>{if(active.strokes.length&&!document.hidden&&!writing&&lastMode!==inView())schedulePaint();},500);
  switchTo(active);repaintFrame=requestAnimationFrame(resizeBoard);
  return ()=>{pageHide();alive=false;clearInterval(watch);clearTimeout(saveTimer);cancelAnimationFrame(paintFrame);cancelAnimationFrame(repaintFrame);resize?.disconnect();window.removeEventListener('resize',resizeBoard);window.removeEventListener('pagehide',pageHide);document.removeEventListener('visibilitychange',visible);for(const [type,fn] of listeners) board.removeEventListener(type,fn);api.lockView?.(false);
    if(external instanceof HTMLCanvasElement){ctx?.clearRect(0,0,board.width,board.height);board.className=previousClass;board.style.display=priorDisplay;}else board.remove();panel.remove();
  };
}
