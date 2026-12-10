import {acupoints,byId,meridians,tcmPractices,sources} from '../data/curriculum.js';
import {button,choices,el,entryTitle,frame,icon,matchesTerm,paragraph,relatedList,searchInput,selectField,sourceLink,status} from './common.js';

const sourceOf=ref=>sources[ref]?.url || ref;
const labelOf=r=>`${r.zh} · ${r.th}`;
function contentCard(title,text,accent='') {
  const card=el('section',`sp-info ${accent}`.trim());
  card.append(el('h4','sp-label',title),paragraph(text));return card;
}
function showMarker(record,api,kind,state,note) {
  if(!api.openMarker || !Array.isArray(record.anchor)) return;
  const result=api.openMarker({id:record.id,anchor:[...record.anchor],view:record.view,label:record.zh,structureIds:record.structureIds||[],kind,state});
  Promise.resolve(result).then(ok=>{if(ok===false && note?.isConnected) note.textContent='ตำแหน่งนี้มีคำอธิบายให้อ่าน โมเดลที่เปิดอยู่ยังไม่แสดงจุดอ้างอิง';}).catch(()=>{if(note?.isConnected) note.textContent='เปิดตำแหน่งบนโมเดลไม่สำเร็จ อ่านตำแหน่งอ้างอิงด้านล่างได้';});
}
function landmarkAction(record,api,kind,state,note) {
  if(!api.openMarker || !Array.isArray(record.anchor)) return document.createDocumentFragment();
  return button('แสดงตำแหน่งบนโมเดล',()=>showMarker(record,api,kind,state,note),'target','sp-action');
}
function recordBrowser(items,initialId,onPick,searchLabel,selectLabel,formatter=labelOf) {
  const group=el('div','sp-record-browser');
  const {wrapper,input}=searchInput(searchLabel);
  const slot=el('div');let selected=initialId;
  const draw=()=>{
    const subset=items.filter(item=>matchesTerm(item,input.value));
    if(!subset.length){slot.replaceChildren(paragraph('ไม่พบรายการที่ตรงกับคำค้น','sp-empty'));return;}
    const select=selectField(selectLabel,subset,subset.some(item=>item.id===selected)?selected:subset[0].id,id=>{selected=id;onPick(id);},formatter);
    // Filtering should be usable without changing the displayed record by accident.
    if(!subset.some(item=>item.id===selected)) {
      const field=select.querySelector('select');
      const placeholder=el('option','','เลือกรายการที่พบ');placeholder.value='';placeholder.disabled=true;placeholder.selected=true;field.prepend(placeholder);
    }
    slot.replaceChildren(select);
  };
  input.addEventListener('input',draw);group.append(wrapper,slot);draw();
  return {node:group,set(id){selected=id;draw();}};
}

export function mountClinical(host,api={},clinicalCases=[]) {
  const panel=frame(host,'clinical','CLINICAL ANATOMY','กายวิภาคประยุกต์');
  let selected=clinicalCases[0],stateName='normal';
  const content=el('article','sp-record');
  if(!selected){panel.append(paragraph('ยังไม่มีกรณีศึกษา'));return ()=>panel.remove();}
  const browser=recordBrowser(clinicalCases,selected.id,id=>{
    selected=clinicalCases.find(item=>item.id===id);stateName='normal';draw(true);
  },'ค้นโรค ชื่อจีน หรือ English','เลือกกรณีศึกษา');
  panel.append(browser.node,content);
  function draw(updateMarker) {
    const normal=stateName==='normal';
    const note=status('เครื่องหมาย 3D ระบุบริเวณโดยประมาณบนร่างอ้างอิง');
    const toggle=choices([['normal','โครงสร้างปกติ'],['pathology','พยาธิสภาพ']],stateName,newState=>{
      stateName=newState;draw(true);
    },'เปรียบเทียบภาวะปกติและพยาธิสภาพ');
    const annotation=contentCard(normal?'ลักษณะปกติ':'การเปลี่ยนแปลงในภาวะนี้',normal?selected.normal:selected.pathology,normal?'sp-physiology':'sp-pathology');
    const anchorInfo=el('div','sp-landmark');const mark=el('div','sp-landmark-icon');mark.append(icon('pin'));
    const body=el('div');body.append(el('h4','sp-label','ตำแหน่งอ้างอิง'),paragraph(selected.landmark));anchorInfo.append(mark,body);
    content.replaceChildren(entryTitle(selected),toggle,annotation,anchorInfo,landmarkAction(selected,api,'clinical',stateName,note),note,relatedList(selected,byId,api),sourceLink(sourceOf(selected.source)));
    if(updateMarker) showMarker(selected,api,'clinical',stateName,note);
  }
  draw(true);
  return ()=>{api.clearMarker?.();panel.remove();};
}

export function mountTCM(host,api={}) {
  const panel=frame(host,'tcm','CHINESE MEDICINE','แพทย์แผนจีน');
  const nav=el('div'), body=el('div','sp-tcm-body');
  panel.append(nav,body);
  let tab='points',point=acupoints.find(x=>x.id==='LI4')||acupoints[0],meridian=meridians.find(x=>x.id==='LI')||meridians[0],group=meridian?.group||'primary';
  let practice=tcmPractices[0];
  const selectTab=id=>{tab=id;api.clearMarker?.();draw();};
  function draw() {
    nav.replaceChildren(choices([['points','จุดฝังเข็ม'],['meridians','เส้นลมปราณ'],['practice','ศาสตร์การรักษา']],tab,selectTab,'เนื้อหาแพทย์แผนจีน'));
    body.replaceChildren();
    if(tab==='points'&&point) return drawPoints();
    if(tab==='meridians'&&meridian) return drawMeridians();
    if(tab==='practice'&&practice) return drawPractice();
    body.append(paragraph('ยังไม่มีบทเรียนในหมวดนี้'));
  }
  function drawPoints() {
    const detail=el('article','sp-record');
    const browser=recordBrowser(acupoints,point.id,id=>{point=acupoints.find(x=>x.id===id);update();},'ค้นรหัสจุด ชื่อจีน พินอิน หรือไทย','เลือกจุดฝังเข็ม',r=>`${r.id} · ${labelOf(r)}`);
    body.append(browser.node,detail);
    function update() {
      const current=meridians.find(x=>x.id===point.meridian);
      const note=status('จุดบนโมเดลเป็นตำแหน่งสาธิตโดยประมาณ');
      const chips=el('div','sp-code-line');chips.append(el('span','sp-code',point.id));
      if(current) chips.append(button(`${current.zh} · ${current.py}`,()=>{group=current.group;meridian=current;selectTab('meridians');},null,'sp-inline'));
      detail.replaceChildren(chips,entryTitle(point),contentCard('ตำแหน่งตามมาตรฐาน',point.location,'sp-tcm-tone'),landmarkAction(point,api,'acupoint','landmark',note),note,contentCard('กายวิภาคบริเวณใกล้เคียง',point.related),relatedList(point,byId,api),sourceLink(sourceOf(point.source),'เปิดมาตรฐานตำแหน่งจุด'));
      showMarker(point,api,'acupoint','landmark',note);
    }
    update();
  }
  function drawMeridians() {
    const subset=meridians.filter(x=>x.group===group);
    const categories=choices([['primary',`เส้นหลัก ${meridians.filter(x=>x.group==='primary').length}`],['extraordinary',`เส้นพิเศษ ${meridians.filter(x=>x.group==='extraordinary').length}`]],group,id=>{
      group=id;meridian=meridians.find(x=>x.group===group);draw();
    },'กลุ่มเส้นลมปราณ');
    const list=selectField('เลือกเส้นลมปราณ',subset,meridian.id,id=>{meridian=meridians.find(x=>x.id===id);update();},r=>`${r.id} · ${labelOf(r)}`);
    const detail=el('article','sp-record');body.append(categories,list,detail);
    function update() {
      const points=acupoints.filter(x=>x.meridian===meridian.id);
      const card=contentCard('แนวทางเดินตามทฤษฎีแพทย์จีน',meridian.route,'sp-tcm-tone');
      const pointList=el('div','sp-chip-wrap');
      for(const p of points) pointList.append(button(`${p.id} ${p.zh}`,()=>{point=p;selectTab('points');},'pin','sp-chip'));
      detail.replaceChildren(entryTitle(meridian),card,paragraph('เส้นลมปราณเป็นแผนที่เชิงทฤษฎีของแพทย์จีน กายวิภาคของเนื้อเยื่อใกล้เคียงดูได้ในบทจุดฝังเข็ม','sp-caption'));
      if(points.length) detail.append(el('h4','sp-label','จุดที่มีบทเรียนบนโมเดล'),pointList);
      if(meridian.source) detail.append(sourceLink(sourceOf(meridian.source)));
    }
    update();
  }
  function drawPractice() {
    const list=selectField('เลือกหัวข้อ',tcmPractices,practice.id,id=>{practice=tcmPractices.find(x=>x.id===id);update();},labelOf);
    const detail=el('article','sp-record');body.append(list,detail);
    function update() {
      detail.replaceChildren(entryTitle(practice),contentCard('ความหมายในแพทย์แผนจีน',practice.desc,'sp-tcm-tone'));
      if(practice.source) detail.append(sourceLink(sourceOf(practice.source)));
    }
    update();
  }
  draw();return ()=>{api.clearMarker?.();panel.remove();};
}
