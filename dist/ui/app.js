import {AtlasViewer} from '../engine/viewer.js';
import {syncFavorite,clinicalRecords,canReadPinyin,structureDetail,open as openAccount} from './membership.js';
import {atlas,byId,systems,termForMesh,detailedTopics,sources} from '../data/curriculum.js';
import {mountClinical,mountTCM,mountTutor,mountNotes,renderVocabulary,speakChinese} from '../study/panels.js';
import {createAcademy} from '../academy/academy.js';
import {icon,iconsIn} from './icons.js';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const includes=(r,q)=>[r.zh,r.en,r.py,r.th,r.label,r.id].some(v=>norm(v).includes(q));
const btn=(id,ic,title)=>`<button id="${id}" class="tool" title="${title}" aria-label="${title}">${icon(ic,18)}</button>`;
const labels={ecorche:'กล้ามเนื้อและกระดูก',male:'อวัยวะภายใน · ชาย',female:'อวัยวะภายใน · หญิง'};
const pages={atlas:['ANATOMICAL ATLAS','สำรวจร่างกาย','หมุนดูรอบตัว แล้วแตะสิ่งที่อยากรู้'],clinical:['CLINICAL ANATOMY','Clinical Atlas','เปรียบเทียบโครงสร้างปกติกับตำแหน่งที่เกี่ยวข้องกับพยาธิสภาพ'],tcm:['TRADITIONAL CHINESE MEDICINE','Meridian Studio','ศึกษาเส้นลมปราณและตำแหน่งจุดอ้างอิงตามทฤษฎีแพทย์จีน'],academy:['LEARNING LAB','เกมฝึกจำ','ฝึกคำศัพท์ ระบุตำแหน่ง และทบทวนคำที่ถึงกำหนด'],tutor:['KNOWLEDGE BASE','Atlas Tutor','ค้นคำอธิบายจากฐานความรู้ภายในเว็บไซต์'],notes:['STUDY JOURNAL','Anatomy Notes','จดและวาดบนมุมมองที่กำลังศึกษา']};
let mode='atlas',kind='ecorche',specs={},activeLayers=new Set(['muscular','skeletal','sensory']),picked=null,record=null,clean=null,showLabels=true,marker=null;
let viewer,second=null,loadID=0,ready=false,isolated=false,frame={},lastSig='',pickGame=null,quality=innerWidth<900?'low':'medium';
let opacity=1,clipping=null,separation=0,side='both',tool='orbit',statusTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('on');clearTimeout(statusTimer);statusTimer=setTimeout(()=>$('toast').classList.remove('on'),2600)}
iconsIn();
$('orbitControls').innerHTML=btn('orbit','orbit','หมุน Orbit')+btn('pan','pan','เลื่อน Pan')+btn('closer','plus','ซูมเข้า')+btn('further','minus','ซูมออก')+btn('reset','reset','คืนมุมมอง');
$('studyControls').innerHTML=btn('toggleLabels','tag','ป้ายชื่อ')+btn('notebook','notes','วาดและจดโน้ต')+btn('tools','controls','เครื่องมือศึกษา');
$('orbit').classList.add('active');$('toggleLabels').classList.add('active');
$('moduleShelf').innerHTML=[['clinical','clinical','#78d8cf','Clinical Atlas','กายวิภาคประยุกต์'],['tcm','tcm','#e2bd78','Meridian Studio','ลมปราณและจุดฝังเข็ม'],['tutor','tutor','#8fb8fa','Atlas Tutor','ถามจากคลังความรู้']].map(([go,ic,c,en,th])=>`<button class="shelf-card" data-go="${go}" style="--card:${c}"><i class="modicon">${icon(ic,23)}</i><span><strong>${en}</strong><small>${th}</small></span><i class="next">${icon('next',13)}</i></button>`).join('');
const specimenChooser=document.createElement('div');specimenChooser.className='specimen-control';specimenChooser.innerHTML='<label class="field-label" for="specimen">เลือกโมเดล</label><select class="spec-select" id="specimen">'+Object.entries(labels).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')+'</select>';$('systemContent').append(specimenChooser);
function refFor(part){
 if(!part)return null;
 if(!part.id.startsWith('ec_'))return termForMesh(part.id);
 const id=part.termId||part.topicId||part.conceptId||part.curriculumId, base=byId[id];
 const term=part.term||part.names||part;
 return {id:base?.id||part.id,meshKey:part.id,system:part.system,zh:term.zh||base?.zh||'',py:term.py||base?.py||'',th:term.th||base?.th||'',en:part.en||part.label,desc:base?.desc||part.desc||'',termRelation:part.termRelation,topicId:base?.id,side:part.side};
}
function allRecords(){return (specs[kind]?.parts||[]).filter(p=>p.kind==='mesh').map(p=>({p,r:refFor(p)}))}
function pFor(id,body=kind){return specs[body]?.parts.find(p=>p.kind==='mesh'&&(p.id===id||refFor(p)?.id===id))}
function drawLayers(){
 const ps=specs[kind]?.parts||[];
 $('layers').innerHTML=systems.map(([id,zh,py,th,en,color])=>{const n=ps.filter(p=>p.system===id&&p.kind==='mesh').length;const on=n&&activeLayers.has(id);return `<button class="layer ${on?'active':''}" data-layer="${id}" aria-pressed="${!!on}" title="${esc(th)} · ${n} ชิ้นในชุดนี้" style="--sys:${color}"><span class="sig">${icon(id,19)}</span><span class="sname">${th}</span><span class="layerstat">${on?icon('eye',15):n?n:'–'}</span></button>`}).join('');
}
function dialog(title,html){$('dialogTitle').textContent=title;$('dialogBody').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
$('closeDialog').onclick=()=>$('modal').close();$('modal').onclick=e=>{if(e.target===$('modal')){$('modal').close()}};
function withBoth(method,...args){viewer?.[method]?.(...args);second?.[method]?.(...args)}
function closeCompare(){if(!second)return;second.dispose();second=null;$('compareHost').replaceChildren();$('compareHost').hidden=true;$('viewport').classList.remove('compare')}
function setView(v){withBoth('setView',v);$('viewSelect').value=v;lastSig='';}
function status(s){if(s.state==='error'){ready=false;$('liveText').textContent='OFFLINE DATA';$('loadingCard').hidden=false;$('loadingTitle').textContent='เปิดโมเดลไม่สำเร็จ';$('loadingSub').textContent=s.message||'ลองโหลดอีกครั้ง';if(!$('retryModel')){const b=document.createElement('button');b.id='retryModel';b.textContent='ลองอีกครั้ง';b.className='softbtn';b.onclick=()=>loadBody(kind);$('loadingCard').append(b)}}}
function drawOverlay(f){
 const holder=$('labels');if(!ready||mode==='academy'||pickGame||(!showLabels&&!marker)){if(holder.childNodes.length)holder.replaceChildren();lastSig='';return}
 let name,xy,clinical=false;
 if(marker){xy=viewer.project(marker.anchor);name=marker.label;clinical=true}
 else if(showLabels&&picked&&activeLayers.has(picked.system)){const label=viewer.labels().find(x=>x.id===picked.id);if(label){xy=label.xy;name=record?.zh||picked.label}}
 const sig=xy&&xy.every(Number.isFinite)&&xy[0]>=0&&xy[0]<=100&&xy[1]>=0&&xy[1]<=100?[name,...xy.map(n=>n.toFixed(1))].join('|'):'';
 if(sig===lastSig)return;lastSig=sig;
 holder.innerHTML=sig?`<div class="pinlabel ${xy[0]>67?'reverse':''} ${clinical?'marker':''}" style="left:${xy[0]}%;top:${xy[1]}%"><i></i><span>${esc(name)}</span></div>`:'';
}
function onFrame(f){frame=f;const oriented=['anterior','oblique','posterior'].includes(f.view);for(const el of document.querySelectorAll('.sideletter'))el.hidden=!oriented;document.querySelector('.rightmark').textContent=f.view==='posterior'?'L':'R';document.querySelector('.leftmark').textContent=f.view==='posterior'?'R':'L';drawOverlay(f)}
async function loadBody(next,initial=null){
 if(!Object.hasOwn(labels,next))next='ecorche';
 const serial=++loadID;closeCompare();kind=next;$('specimen').value=kind;ready=false;marker=null;isolated=false;separation=0;clipping=null;side='both';opacity=1;pickGame=null;picked=null;record=null;lastSig='';$('labels').replaceChildren();$('loadingCard').hidden=false;$('retryModel')?.remove();$('loadingTitle').textContent='Lucky Anatomy 3D';$('loadingSub').textContent='กำลังเปิด '+labels[next];$('liveText').textContent='LOADING';$('stageCredit').textContent=kind==='ecorche'?'Écorché · CC BY-SA 4.0':'Open Anatomy 3D · CC BY 4.0';
 activeLayers=new Set(kind==='ecorche'?['muscular','skeletal','sensory']:['skeletal','cardio','respiratory','digestive','urinary','endocrine','reproductive','nervous','lymph','sensory']);drawLayers();
 try{if(!viewer) viewer=new AtlasViewer($('bodyView'),{onPick:chooseMesh,onStatus:status,onFrame});viewer.ink=false;viewer.setQuality(quality);const loaded=await viewer.load(next);if(serial!==loadID)return;if(!loaded)throw Error(viewer.status?.message||'โหลดโครงสร้างไม่สำเร็จ');await viewer.setLayers([...activeLayers]);if(serial!==loadID)return;ready=true;viewer.setMotion('rest');viewer.reset();setView('oblique');$('liveText').textContent='LIVE 3D';$('loadingCard').hidden=true;const part=initial|| (kind==='ecorche'?'ec_sternocostal_part_of_left_pectoralis_major':'heart');chooseMesh(part,false);if(['clinical','tcm','tutor','notes'].includes(mode))mountModule();}
 catch(err){if(serial===loadID)status({state:'error',message:err.message})}
}
function selectRecord(part,r,focus){
 picked=part;record=r;marker=null;lastSig='';isolated=false;
 if(ready){viewer.isolate(false);if(part){activeLayers.add(part.system);viewer.setLayers([...activeLayers]);viewer.select(part.id,{focus:!!focus});}else viewer.select(null);}
 drawLayers();if(mode==='atlas')inspector();
}
function chooseMesh(id,focus=false){
 const p=specs[kind]?.parts.find(x=>x.id===id&&x.kind==='mesh');if(!p)return;
 const r=refFor(p)||{id:p.id,en:p.label,system:p.system};
 if(pickGame){const g=pickGame;const resolved=r.id;if(!g.allowIds.includes(resolved)){toast('เลือกชิ้นส่วนที่เป็นตัวเลือกของรอบนี้');return}endPick();g.onPick(resolved);return}
 selectRecord(p,r,focus===true);
}
const labelsForDetail={action:'หน้าที่',origin:'จุดเกาะต้น',insertion:'จุดเกาะปลาย',innervation:'เส้นประสาท',blood:'หลอดเลือด',clinical:'ความสำคัญทางคลินิก',relations:'โครงสร้างข้างเคียง'};
const regions={head:'ศีรษะ',neck:'คอ',thorax:'ทรวงอก',abdomen:'ช่องท้อง',pelvis:'เชิงกราน',arm:'แขน',leg:'ขา',hand:'มือ',foot:'เท้า',whole:'ทั่วร่างกาย'};
let detailTimer;
window.addEventListener('atlas-account-changed',()=>{if(mode==='clinical')mountModule();if(mode==='atlas'&&document.querySelector('.paid-facts,.paid-reading'))inspector()});
function inspector(){
 clearTimeout(detailTimer);clean?.();clean=null;
 $('inspectTitle').textContent='รู้จักส่วนนี้';const h=$('insBody'),r=record;
 if(!r){h.innerHTML='<p class="placeholder">แตะส่วนที่อยากรู้บนโมเดล</p>';return}
 const topic=r.topicId||r.id, hasNotes=detailedTopics.has(topic);
 const system=systems.find(s=>s[0]===r.system);
 const region=regions[picked?.region]||'';
 h.innerHTML=`<article class="spec-content"><span class="type-chip">${esc(system?.[3]||r.system)}</span>
 <div class="term-zh" lang="zh-Hans">${esc(r.zh)}</div>${r.py?'<button class="softbtn" id="readPinyin">ดูพินอิน · Pro</button>':''}<h3 lang="en">${esc(r.en)}</h3><div class="term-th">${esc(r.th||'')}</div>
 ${!hasNotes&&r.desc?'<p class="hint">'+esc(r.desc)+'</p>':''}
 ${region?'<p class="hint">บริเวณ'+esc(region)+'</p>':''}
 <div class="ctaRow">${picked?'<button class="cta" id="isolate">'+(isolated?'แสดงร่างกาย':'แยกชิ้นส่วน')+'</button>':''}<button class="softbtn" id="saveTerm">${academy.isSaved(r.id)?'บันทึกแล้ว':'เก็บศัพท์'}</button></div>
 ${hasNotes?'<section class="atlas-lock"><b>เรียนกล้ามเนื้อมัดนี้ให้ลึกขึ้น</b><p>หน้าที่ จุดเกาะ เส้นประสาท และความสำคัญทางคลินิก</p><button class="cta" id="openDetail">ดูรายละเอียด · Pro / Premium</button></section>':''}
 <div id="vocabSeg"></div></article>`;
 if($('isolate'))$('isolate').onclick=()=>{isolated=!isolated;viewer.isolate(isolated?picked.id:false);if(isolated)viewer.focus(picked.id);else viewer.reset();inspector()};
 $('saveTerm').onclick=async e=>{
  const button=e.currentTarget;button.disabled=true;
  const saved=academy.toggleSaved(r.id);
  try{await syncFavorite(r.id,saved)}catch{toast('บันทึกในเครื่องแล้ว แต่ซิงก์บัญชีไม่สำเร็จ')}
  if(button.isConnected)inspector();
 };
 const reading=$('readPinyin');
 if(reading)reading.onclick=async()=>{
  reading.disabled=true;
  try{
   const allowed=await canReadPinyin();
   if(!reading.isConnected)return;
   if(!allowed){await openAccount();return}
   reading.outerHTML='<div class="term-py paid-reading">'+esc(r.py)+'</div>';
   clean=renderVocabulary($('vocabSeg'),r);
  }catch{toast('ตรวจสิทธิ์ไม่ได้ กรุณาลองอีกครั้ง')}finally{reading.disabled=false}
 };
 const button=$('openDetail');if(!button)return;
 button.onclick=async()=>{
  button.disabled=true;
  try{
   const result=await structureDetail(topic);
   if(!button.isConnected||mode!=='atlas')return;
   if(!result){await openAccount();return}
   const groupNote=r.termRelation==='component'?'<p>รายละเอียดของกลุ่มกล้ามเนื้อที่ชิ้นนี้สังกัด</p>':'';
   button.parentElement.outerHTML='<section class="paid-facts">'+groupNote+Object.entries(labelsForDetail).filter(([key])=>result.detail[key]).map(([key,title])=>'<details class="spec-detail" '+(key==='action'?'open':'')+'><summary>'+title+'</summary><p>'+esc(result.detail[key])+'</p></details>').join('')+'</section>';
   detailTimer=setTimeout(()=>{if(mode==='atlas'&&record===r)inspector()},Math.max(0,result.validUntil-Date.now()));
  }catch{toast('ตรวจสิทธิ์ไม่ได้ กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง')}finally{button.disabled=false}
 };
}
function drawSystemInfo(id){const s=systems.find(s=>s[0]===id);const next=Object.values(specs).find(sp=>sp.id!==kind&&sp.parts.some(p=>p.system===id&&p.kind==='mesh'));dialog(s[4],`<p class="hint">${esc(s[1])} · ${esc(s[2])} · ${esc(s[3])}</p><div class="formblock"><p>ชุด ${esc(labels[kind])} ไม่มีชิ้นส่วนในชั้นนี้</p></div>${next?'<button id="switchSystem" class="cta">เปิดชุด '+esc(labels[next.id])+'</button>':''} <button class="softbtn" id="systemWords">ดูศัพท์ระบบนี้</button>`);if(next)$('switchSystem').onclick=async()=>{$('modal').close();await loadBody(next.id);if(ready){activeLayers=new Set([id]);viewer.setLayers([...activeLayers]);drawLayers();const p=next.parts.find(p=>p.kind==='mesh'&&p.system===id);chooseMesh(p.id)}};$('systemWords').onclick=()=>search('',id)}
$('layers').onclick=e=>{const b=e.target.closest('[data-layer]');if(!b)return;const id=b.dataset.layer;if(!specs[kind]?.parts.some(p=>p.system===id&&p.kind==='mesh')){drawSystemInfo(id);return}if(activeLayers.has(id))activeLayers.delete(id);else activeLayers.add(id);withBoth('setLayers',[...activeLayers]);drawLayers();lastSig='';if(!activeLayers.size)toast('ปิดทุกชั้นแล้ว เลือกชั้นเพื่อแสดงโมเดล')};
$('toggleSystems').onclick=()=>{const open=$('systemPanel').classList.toggle('expanded');$('toggleSystems').setAttribute('aria-expanded',open)};
$('specimen').onchange=e=>loadBody(e.target.value);
function meshIds(){
 return [...new Set(allRecords().filter(({p,r})=>r&&activeLayers.has(p.system)).map(({r})=>r.id))]}
let academy;
function initAcademy(){const terms=new Map(atlas.map(r=>[r.id,r]));for(const sp of Object.values(specs))for(const p of sp.parts){const r=refFor(p);if(r?.zh&&!terms.has(r.id))terms.set(r.id,r)}
 academy=createAcademy({host:$('academyHost'),terms:[...terms.values()],meshIds,startPick:async g=>{
 if(!ready)throw Error('กรุณาเปิดชุดโมเดลก่อน');pickGame=g;closeCompare();$('academyHost').hidden=true;$('lab').hidden=false;$('systemPanel').hidden=true;$('inspector').hidden=true;$('lab').classList.add('quizpick');viewer.setMotion('rest');viewer.isolate(false);viewer.select(null);viewer.reset();$('labels').replaceChildren();$('pickTask').hidden=false;$('pickTask').innerHTML='<b>แตะ '+esc(terms.get(g.targetId)?.zh||g.targetId)+'</b><button class="softbtn" id="cancelPick">กลับ</button>';$('cancelPick').onclick=()=>{endPick();g.onCancel()};return endPick;
 },onExplore:id=>focusTopic(id),onProgress:p=>{$('level').textContent='Level '+p.level}});$('level').textContent='Level '+academy.stats().level;
}
function endPick(){if(!pickGame)return;pickGame=null;$('pickTask').hidden=true;$('systemPanel').hidden=false;$('inspector').hidden=false;$('lab').classList.remove('quizpick');$('lab').hidden=mode==='academy';$('academyHost').hidden=mode!=='academy'}
async function focusTopic(id){
 go('atlas');let p=pFor(id);if(!p){const sp=Object.values(specs).find(sp=>pFor(id,sp.id));if(sp){p=pFor(id,sp.id);await loadBody(sp.id,p.id)}}
 if(p){chooseMesh(p.id,true);return true}
 const r=byId[id];if(r)selectRecord(null,r,false);return false;
}
const studyAPI={focusTopic,currentEntry:()=>record,noteOverlay:$('noteOverlay'),getContext:()=>({id:picked?.id||record?.id||'',label:record?.en||'',view:viewer?.view||$('viewSelect').value,camera:viewer?{yaw:viewer.yaw,pitch:viewer.pitch,distance:viewer.distance,target:[...viewer.target]}:null,sex:kind}),restoreContext:async c=>{if(c.sex&&c.sex!==kind)await loadBody(c.sex,c.id);if(c.id&&pFor(c.id))chooseMesh(pFor(c.id).id,false);if(c.view)setView(c.view);if(viewer&&c.camera){Object.assign(viewer,{...c.camera,target:[...c.camera.target],view:c.view,autoFit:false,flight:null});viewer.invalidate()}},lockView:on=>{$('bodyView').style.pointerEvents=on?'none':''},toast,
 openMarker(m){if(!ready)return false;viewer.setMotion('rest');viewer.isolate(false);viewer.reset();setView(m.view==='lateral'?'left':m.view||'anterior');marker={...m,label:m.label+(m.kind==='clinical'?(m.state==='normal'?' · ปกติ':' · บริเวณพยาธิสภาพ'):'')};lastSig='';drawOverlay(frame);return true},clearMarker(){marker=null;lastSig='';drawOverlay(frame)}};
let panelVersion=0;
async function mountModule(){
 const version=++panelVersion;
 clean?.();clean=null;
 const fn={clinical:mountClinical,tcm:mountTCM,tutor:mountTutor,notes:mountNotes}[mode];
 if(!fn)return;
 const host=$('insBody');host.replaceChildren();$('inspectTitle').textContent=pages[mode][1];
 if(mode!=='clinical'){clean=fn(host,studyAPI);return}
 host.textContent='กำลังเปิดกรณีศึกษา…';
 try{
  const {cases}=await clinicalRecords();
  if(version===panelVersion&&mode==='clinical')clean=mountClinical(host,studyAPI,cases);
 }catch(error){
  if(version!==panelVersion||mode!=='clinical')return;
  const locked=[401,403].includes(error.status);
  const action=document.createElement('button');action.className='softbtn';
  action.textContent=locked?'🔒 ดูแพ็กเกจ Premium':'ลองอีกครั้ง';
  action.onclick=locked?()=>openAccount():mountModule;
  host.replaceChildren(locked?'เปรียบเทียบกายวิภาคปกติกับตำแหน่งพยาธิสภาพ ': 'โหลดกรณีศึกษาไม่สำเร็จ ',action);
 }
}
function go(next,academyMode){
 if(!pages[next]||!academy)return;const prior=mode;
 if(pickGame){const g=pickGame;endPick();g.onCancel()}
 if(prior==='academy')academy.leave();clean?.();clean=null;marker=null;lastSig='';mode=next;
 [$('kicker').textContent,$('page-title').textContent,$('subtitle').textContent]=pages[mode];document.querySelectorAll('#primary button').forEach(b=>b.classList.toggle('active',b.dataset.go===next));$('lab').hidden=mode==='academy';$('academyHost').hidden=mode!=='academy';$('moduleShelf').hidden=mode==='academy';if(next==='academy'){closeCompare();academy.open(academyMode);return}
 if(mode==='atlas')inspector();else mountModule();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
function search(initial='',systemFilter=''){
 dialog('Structure library',`<label class="search-field">${icon('search')}<input id="query" placeholder="中文 / pinyin / ไทย / English" autocomplete="off"></label><div class="filters"><select id="searchSystem" class="formselect"><option value="">ทุกระบบ</option>${systems.map(s=>`<option value="${s[0]}">${s[4]}</option>`).join('')}</select><select id="searchType" class="formselect"><option value="">ทุกรายการ</option><option value="mesh">เฉพาะโมเดล 3D</option><option value="text">เฉพาะข้อมูล</option></select></div><div class="hint" id="resultCount"></div><div class="result-list" id="searchResults"></div>`);$('query').value=initial;$('searchSystem').value=systemFilter;
 const raw=[];const known=new Set();for(const sp of [specs[kind],...Object.values(specs).filter(sp=>sp.id!==kind)].filter(Boolean)){for(const p of sp.parts){if(p.kind!=='mesh'||known.has(p.id))continue;known.add(p.id);const r=refFor(p);if(r)raw.push({r,p,sp:sp.id})}}
 const meshTerm=new Set(raw.map(x=>x.r.id));const all=[...atlas.filter(r=>!meshTerm.has(r.id)).map(r=>({r})),...raw];
 function results(){const q=norm($('query').value),sys=$('searchSystem').value,type=$('searchType').value;const filtered=all.filter(x=>(!sys||x.r.system===sys)&&(!type||(type==='mesh'===!!x.p))&&(!q||includes(x.r,q)||includes(x.p||{},q)));filtered.sort((a,b)=>(b.sp===kind)-(a.sp===kind)||a.r.en.localeCompare(b.r.en));$('resultCount').textContent=filtered.length+' รายการ'+(filtered.length>80?' · แสดง 80 รายการแรก ระบุชื่อเพื่อค้นให้เจาะจง':'');$('searchResults').innerHTML=filtered.slice(0,80).map((x,i)=>`<button class="result" data-index="${i}"><span>${icon(x.r.system,18)}</span><span><b>${esc(x.r.zh)} · ${esc(x.r.en)}</b><small>${esc(x.r.py)} · ${esc(x.r.th)}</small></span><span class="kind">${x.p?'3D':'ข้อมูล'}</span></button>`).join('');$('searchResults').onclick=async e=>{const b=e.target.closest('[data-index]');if(!b)return;const x=filtered[b.dataset.index];$('modal').close();go('atlas');if(x.p){if(x.sp!==kind)await loadBody(x.sp,x.p.id);chooseMesh(x.p.id,true)}else selectRecord(null,x.r,false)}}
 results();$('query').oninput=$('searchSystem').onchange=$('searchType').onchange=results;$('query').focus();
}
$('searchBtn').onclick=()=>search();$('wordbook').onclick=()=>go('academy','vocab');document.addEventListener('keydown',e=>{if((e.key==='/'||(e.key==='k'&&(e.ctrlKey||e.metaKey)))&&!['TEXTAREA','INPUT','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();search()}if(e.key==='Escape')$('stagewrap').classList.remove('pseudo-full')});
$('viewSelect').onchange=e=>setView(e.target.value);$('expand').onclick=async()=>{const el=$('stagewrap');if(document.fullscreenElement){await document.exitFullscreen();return}if(el.classList.contains('pseudo-full')){el.classList.remove('pseudo-full');return}try{if(!el.requestFullscreen)throw Error();await el.requestFullscreen()}catch{el.classList.add('pseudo-full')}};
for(const id of ['orbit','pan'])$(id).onclick=()=>{tool=id;withBoth('setTool',id);$('orbit').classList.toggle('active',id==='orbit');$('pan').classList.toggle('active',id==='pan')};
$('closer').onclick=()=>withBoth('zoom',.80);$('further').onclick=()=>withBoth('zoom',1.25);
$('reset').onclick=()=>{isolated=false;separation=0;clipping=null;side='both';opacity=1;for(const [m,v] of [['isolate',false],['clip',null],['explode',0],['opacity',1],['setSide','both']])withBoth(m,v);withBoth('reset');setView('oblique');if(mode==='atlas')inspector()};$('notebook').onclick=()=>go('notes');
$('toggleLabels').onclick=()=>{showLabels=!showLabels;$('toggleLabels').classList.toggle('active',showLabels);lastSig='';drawOverlay(frame)};
async function compare(){
 if(second){closeCompare();return}if(!ready)return;
 if(kind==='ecorche')await loadBody('male');const other=kind==='female'?'male':'female';
 $('viewport').classList.add('compare');$('compareHost').hidden=false;const c=document.createElement('canvas'),s=document.createElement('span');s.className='compare-badge';s.textContent=labels[other];$('compareHost').replaceChildren(c,s);const v=new AtlasViewer(c,{onStatus:x=>{if(x.state==='error')toast(x.message)},onPick:id=>{const part=specs[other].parts.find(p=>p.id===id);if(part)toast(refFor(part)?.th||part.label)}});second=v;v.ink=false;try{v.setQuality('low');await v.load(other);if(second!==v)return;v.setLayers([...activeLayers]);v.setView($('viewSelect').value);toast('ซ้าย '+kind+' · ขวา '+other+' · หมุนแต่ละร่างแยกกันได้')}catch{closeCompare();toast('เปิดโมเดลเปรียบเทียบไม่สำเร็จ')}
}
function toolsDialog(){if(!ready){toast('เปิดชุดโมเดลก่อนใช้เครื่องมือ');return}dialog('Study tools',`<div class="formblock"><h3>Virtual dissection</h3><p>ซ่อนชิ้นที่เลือกเพื่อเปิดให้เห็นชั้นลึก แล้วกดย้อนคืนทีละชิ้น</p><div class="ctrlrow"><button id="hide" class="softbtn" ${!picked?'disabled':''}>ซ่อนชิ้นนี้</button><button id="undo" class="softbtn">ย้อนการซ่อน</button></div></div><label class="dialog-row">ความทึบของโมเดล<input type="range" min=".12" max="1" step=".01" id="alpha" value="${opacity}"></label><label class="dialog-row">Exploded view<input type="range" min="0" max="1" step=".01" id="exp" value="${separation}"></label><div class="formblock"><label class="dialog-row">Clipping plane<select id="clipAxis"><option value="">ปิด</option><option value="x">Sagittal (X)</option><option value="y">Transverse (Y)</option><option value="z">Coronal (Z)</option></select></label><label class="dialog-row">ตำแหน่งระนาบ<input type="range" id="plane" min="0" max="1" value="${clipping?.value??.5}" step=".01" ${clipping?'':'disabled'}></label></div><label class="dialog-row">ข้างของโครงสร้าง<select id="side"><option value="both">ทั้งสองข้าง</option><option value="left">ซ้าย</option><option value="right">ขวา</option></select></label><div class="ctrlrow"><button class="cta" id="compare">${icon('split',15)}${second?'ปิดหน้าคู่':'เทียบชาย / หญิง'}</button><button class="softbtn" id="viewModel">ดูโมเดล</button></div>`);$('hide').onclick=()=>{viewer.hide(picked.id);$('modal').close();toast('ซ่อนชิ้นส่วนแล้ว')};$('undo').onclick=()=>{viewer.undo();$('modal').close()};$('alpha').oninput=e=>{opacity=+e.target.value;withBoth('opacity',opacity)};$('exp').oninput=e=>{separation=+e.target.value;withBoth('explode',separation)};$('clipAxis').value=clipping?.axis||'';function clip(){const ax=$('clipAxis').value;$('plane').disabled=!ax;clipping=ax?{axis:ax,value:+$('plane').value}:null;withBoth('clip',clipping)}$('clipAxis').onchange=$('plane').oninput=clip;$('side').value=side;$('side').onchange=e=>{side=e.target.value;withBoth('setSide',side)};$('compare').onclick=()=>{$('modal').close();compare()};$('viewModel').onclick=()=>$('modal').close()}
$('tools').onclick=toolsDialog;
function credits(){dialog('Sources & credits',`<section class="formblock"><h3>Écorché</h3><p>โมเดลอ้างอิงชาย กล้ามเนื้อ กระดูก และชิ้นส่วนที่ระบุในรายการ สร้างจาก BodyParts3D และ Z-Anatomy ด้านขวาของกล้ามเนื้อสะท้อนจากด้านซ้ายตามชุดต้นทาง</p><a href="./models/ecorche/UPSTREAM-ATTRIBUTION.md" target="_blank" rel="noopener">Écorché attribution · CC BY-SA 4.0</a></section><section class="formblock"><h3>Open Anatomy 3D</h3><p>ประกอบจาก BodyParts3D, Human Reference Atlas และ MakeHuman อวัยวะภายในที่ใช้ร่วมกันปรับจากชุดชาย ส่วนจำเพาะเพศหญิงได้จากแหล่งที่ระบุในเครดิต</p><a href="./models/OPEN-ANATOMY-ATTRIBUTION.md" target="_blank" rel="noopener">Open Anatomy attribution · CC BY 4.0</a></section><section class="formblock"><h3>แหล่งอ้างอิงบทเรียน</h3><ul>${Object.values(sources).map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('')}</ul></section>`)}
$('credits').onclick=credits;
async function settings(){dialog('Lab settings',`<label class="dialog-row">คุณภาพภาพ<select id="quality">${['low','medium','high','ultra'].map(v=>`<option value="${v}">${v.toUpperCase()}</option>`).join('')}</select></label><section class="formblock"><h3>Offline atlas</h3><p id="cacheStatus">ไฟล์ที่เปิดแล้วจะถูกเก็บตามพื้นที่ว่างของเบราว์เซอร์</p><div class="ctrlrow"><button class="cta" id="download">${icon('download',16)}เก็บทั้งชุดเพื่อใช้ออฟไลน์</button></div></section><button id="src" class="softbtn">แหล่งข้อมูลและใบอนุญาต</button>`);$('quality').value=quality;$('quality').onchange=e=>{quality=e.target.value;withBoth('setQuality',quality);try{localStorage.setItem('lucky-quality',quality)}catch{}};$('src').onclick=credits;
 $('download').onclick=async()=>{const b=$('download'),status=$('cacheStatus');b.disabled=true;try{const sw=await import('../sw.js');await sw.registerOffline();await sw.downloadAllOffline(p=>{status.textContent='กำลังเก็บ '+p.completed+' / '+p.total+' ไฟล์'});status.textContent='บันทึกสำเนาออฟไลน์ครบแล้ว'}catch(err){status.textContent='เก็บออฟไลน์ไม่สำเร็จ · '+err.message}finally{b.disabled=false}};
}
$('settings').onclick=settings;
try{quality=localStorage.getItem('lucky-quality')||quality}catch{}
async function init(){
 try{const manifests=await Promise.all(['./models/manifest.json','./models/ecorche/manifest.json'].map(async u=>{const resp=await fetch(u);if(!resp.ok)throw Error(resp.status+' '+u);return resp.json()}));for(const m of manifests)for(const sp of m.specimens)specs[sp.id]=sp;initAcademy();await loadBody('ecorche');const topic=new URLSearchParams(location.search).get('study');if(topic&&byId[topic])await focusTopic(topic);}
 catch(e){status({state:'error',message:e.message});if(!academy)initAcademy()}
 import('../sw.js').then(m=>m.registerOffline()).catch(()=>{});
}
$('moreMenu').addEventListener('click',e=>{if(e.target.closest('button'))$('moreMenu').open=false});
document.addEventListener('click',e=>{if(!e.target.closest('#moreMenu'))$('moreMenu').open=false});
init();

window.addEventListener('atlas-open-saved',e=>focusTopic(e.detail));
