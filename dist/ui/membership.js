const dialog=document.createElement('dialog');
dialog.className='account-dialog';
dialog.setAttribute('aria-label','บัญชีและแพ็กเกจ');
document.body.append(dialog);
const css=document.createElement('link');css.rel='stylesheet';css.href='/ui/membership.css';document.head.append(css);
let auth,tools,state,period='month',mode='login',busy=false,setupError='',generation=0;
const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
async function api(route,body){
 const headers={};if(auth?.currentUser)headers.Authorization='Bearer '+await auth.currentUser.getIdToken();
 if(body)headers['Content-Type']='application/json';
 const r=await fetch('/api/member?route='+encodeURIComponent(route),{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,cache:'no-store'});
 const d=await r.json();if(!r.ok)throw Object.assign(Error(d.error||'โหลดไม่สำเร็จ'),{status:r.status});return d;
}
const benefits={
 free:['หมุนและซูมโมเดล 3D','ชื่อจีน ไทย และอังกฤษ'],
 pro:['พินอินและเสียงอ่านบนบัตรโมเดล','จุดเกาะ เส้นประสาท และหน้าที่','บทฝึกไหล่ ศอก และทรวงอก'],
 premium:['สิทธิ์ทั้งหมดของ Pro','เพิ่มบทเชิงกราน เข่า และตา','ฝึกครบทั้ง 6 บท']
};
function card(tier,title,desc){
 const available=state.options[tier+'_'+period];
 const action=tier==='free'?'<small>ฟรีตลอด</small>':available?'<button data-act="buy" data-id="'+tier+'">ดูราคา'+(period==='month'?'รายเดือน':'รายปี')+'และสมัคร</button>':'<small>ยังไม่เปิดขาย'+(period==='month'?'รายเดือน':'รายปี')+'</small>';
 return '<section class="ac-card plan-'+tier+'"><strong>'+title.toUpperCase()+'</strong><p>'+desc+'</p><ul>'+benefits[tier].map(t=>'<li>'+t+'</li>').join('')+'</ul>'+action+'</section>';
}
export async function canReadPinyin(){
 await ensureAuth();
 return !!auth?.currentUser && ['pro','premium'].includes((await api('plans')).tier);
}
const close='<button class="ac-close" data-act="close" aria-label="ปิด">×</button>';
const comparisonGroups=[
 ['สำรวจและทบทวน',[['หมุน ซูม และเลือกชิ้นส่วน',0],['ชื่อจีน ไทย และอังกฤษ',0],['ค้นหาและเก็บคำศัพท์',0],['พินอินบนบัตรโมเดล',1],['เสียงอ่านบนบัตรโมเดล',1]]],
 ['รายละเอียดกล้ามเนื้อที่มีบทเรียน',[['หน้าที่และการเคลื่อนไหว',1],['จุดเกาะต้นและจุดเกาะปลาย',1],['เส้นประสาทที่มาเลี้ยง',1],['เลือดที่มาเลี้ยง',1],['ความสำคัญทางคลินิก',1],['ความสัมพันธ์กับชิ้นส่วนข้างเคียง',1]]],
 ['บทฝึกตามบริเวณ',[['ข้อไหล่',1],['ข้อศอก',1],['ทรวงอก',1],['เชิงกราน',2],['ข้อเข่า',2],['ดวงตา',2]]]
];
function comparison(){
 const groups=comparisonGroups.map(([group,rows])=>'<tbody><tr><th colspan="4">'+group+'</th></tr>'+rows.map(([name,minimum])=>'<tr><th scope="row">'+name+'</th>'+[0,1,2].map(level=>level>=minimum?'<td aria-label="รวมในแพ็กเกจ">✓</td>':'<td aria-label="ไม่มีสิทธิ์">—</td>').join('')+'</tr>').join('')+'</tbody>').join('');
 return '<details class="comparison"><summary>เปรียบเทียบสิทธิ์ทั้ง 17 รายการ</summary><table><thead><tr><th>สิทธิ์การเรียน</th><th>Free</th><th>Pro</th><th>Premium</th></tr></thead>'+groups+'</table></details>';
}
let accountOnly=false;
function draw(){
 const logged=!!state.email,trial=state.trialUntil>Date.now();
 const account='<h2>'+(logged?'บัญชีของฉัน':mode==='login'?'เข้าสู่ระบบ':'สร้างบัญชี')+'</h2>'+
 (logged?'<p>'+escape(state.email)+' · '+escape(state.tier.toUpperCase())+'</p>'+(trial?'<p>ทดลอง Premium ถึง '+new Date(state.trialUntil).toLocaleString('th-TH')+'</p>':'')+'<button data-act="logout">ออกจากระบบ</button>':
 '<div class="ac-row"><button aria-pressed="'+(mode==='login')+'" data-act="login">เข้าสู่ระบบ</button><button aria-pressed="'+(mode==='register')+'" data-act="register">สมัครสมาชิก</button></div><p>บัญชีใหม่ทดลอง Premium 3 วัน โดยไม่ต้องใส่บัตร</p><button class="ac-primary" data-act="google" '+(tools?'':'disabled')+'>'+(mode==='login'?'เข้าสู่ระบบ':'สมัครสมาชิก')+'ด้วย Google</button>'+(setupError?'<small>'+escape(setupError)+'</small>':''));
 if(accountOnly){
  dialog.innerHTML=close+account+'<p role="status"></p>';
  return;
 }
 dialog.innerHTML=close+
 '<h2>เลือกแพ็กเกจการเรียน</h2><p>บัญชีใหม่ทดลอง Premium ฟรี 3 วัน</p><div class="ac-row"><button data-act="month" aria-pressed="'+(period==='month')+'">รายเดือน</button><button data-act="year" aria-pressed="'+(period==='year')+'">รายปี</button></div><div class="ac-cards">'+
 card('free','Free','สำหรับเริ่มสำรวจ')+card('pro','Pro','สำหรับเรียนศัพท์แพทย์จีน')+card('premium','Premium','สำหรับทบทวนหลายระบบ')+'</div>'+
 comparison()+account+(state.manage?'<button data-act="portal">จัดการแพ็กเกจและการต่ออายุ</button>':'')+
 '<p><small>ครบ 3 วันกลับเป็น Free อัตโนมัติ หากซื้อก่อนครบกำหนด แพ็กเกจที่ซื้อเริ่มทันที</small></p><h3>บทฝึกสมาชิก</h3><div class="ac-lessons">'+state.lessons.map(l=>'<button data-act="lesson" data-id="'+l.id+'">'+escape(l.title)+' <small>'+((state.tier==='premium'||state.tier===l.tier)?'เปิดเรียน':'🔒 '+l.tier.toUpperCase())+'</small></button>').join('')+'</div><p role="status"></p>';
}
let initializing;
function ensureAuth(){
 if(auth)return Promise.resolve();
 if(!initializing)initializing=(async()=>{
  const config=await api('google/config');
  if(config&&!auth){try{const base='https://www.gstatic.com/firebasejs/11.10.0/';const [app,sdk]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js')]);auth=sdk.getAuth(app.getApps()[0]||app.initializeApp(config));await auth.authStateReady();tools=sdk}catch{setupError='เชื่อมต่อ Google ไม่สำเร็จ กรุณาโหลดใหม่'}}
  if(!config)setupError='ร้านกำลังเปิดใช้ Google Login';
  if(auth)tools.onAuthStateChanged(auth,user=>{
    const button=document.querySelector('[data-account-entry]');
    if(button)button.textContent=user?'บัญชีของฉัน':'เข้าสู่ระบบ';
    window.dispatchEvent(new Event('atlas-account-changed'));
  });
 })().finally(()=>{initializing=null});
 return initializing;
}
export async function structureDetail(id){
 await ensureAuth();
 if(!auth?.currentUser)return null;
 try{return await api('plan-structure',{id})}
 catch(error){if(error.status===401||error.status===403)return null;throw error}
}
export async function open(only=false){
 accountOnly=only;
 if(!dialog.open)dialog.showModal();const seq=++generation;state={tier:'free',options:{},lessons:[]};draw();
 try{
  await ensureAuth();
  const next=await api('plans');if(seq!==generation)return;state=next;draw();
 }catch{if(seq===generation)dialog.querySelector('[role=status]').innerHTML='โหลดบัญชีไม่สำเร็จ <button data-act="retry">ลองอีกครั้ง</button>'}
}
dialog.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const act=b.dataset.act,id=b.dataset.id;
 if(act==='close'){dialog.close();return}if(busy)return;busy=true;b.disabled=true;
 try{
 if(['login','register'].includes(act)){mode=act;draw()}
 else if(['month','year'].includes(act)){period=act;draw()}
 else if(act==='retry')await open(accountOnly);
 else if(act==='google'){await tools.signInWithPopup(auth,new tools.GoogleAuthProvider());await open(accountOnly)}
 else if(act==='logout'){await tools.signOut(auth);await open(accountOnly)}
 else if(act==='buy'||act==='portal'){if(!state.email)throw Error('เข้าสู่ระบบด้วย Google ก่อนเลือกแพ็กเกจ');const d=await api(act==='buy'?'plan-checkout':'plan-portal',{choice:id+'_'+period});location.assign(d.url)}
 else if(act==='lesson'){
  const d=await api('plan-lesson',{id});dialog.innerHTML=close+'<button data-act="back">← แพ็กเกจ</button><h2>'+escape(d.th)+'</h2><ol>'+d.steps.map(s=>'<li>'+escape(s)+'</li>').join('')+'</ol><h3>'+escape(d.question)+'</h3>'+d.ids.map(a=>'<button data-act="answer" data-id="'+id+'" data-answer="'+a+'">'+escape(a)+'</button>').join(' ')+'<p role="status"></p>';
 }else if(act==='answer'){const d=await api('plan-lesson',{id,answer:b.dataset.answer});dialog.querySelector('[role=status]').textContent=d.correct?'ถูกต้อง':'ลองอีกครั้ง'}
 else if(act==='back')draw();
 }catch(x){const el=dialog.querySelector('[role=status]');if(el)el.textContent=x.message}finally{busy=false;b.disabled=false}
});
document.querySelectorAll('a.member-link,[data-membership]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open()}));
if(document.body.dataset.account==='open')open();

const entry=document.querySelector('[data-account-entry]');
if(entry){entry.onclick=()=>{mode='login';open(true)};ensureAuth().catch(()=>{});}
