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
 premium:['กรณีศึกษา Clinical Atlas','วิเคราะห์ผลและทบทวนข้อที่ตอบผิด','สิทธิ์ทั้งหมดของ Pro','เพิ่มบทเชิงกราน เข่า และตา','ฝึกครบทั้ง 6 บท']
};
function benefitsFor(tier){
 if(!state.permissionLevels)return benefits[tier];
 if(tier==='free')return benefits.free;
 const labels={reading:'พินอินและเสียงอ่าน',structure:'รายละเอียดกล้ามเนื้อ',favorites:'ซิงก์คำศัพท์ข้ามอุปกรณ์',clinical:'กรณีศึกษา Clinical Atlas',review:'วิเคราะห์ผลและทบทวนข้อผิด'};
 const includes=key=>tier==='premium'||state.permissionLevels[key]==='pro';
 return [...Object.keys(labels).filter(includes).map(k=>labels[k]),'บทฝึก '+state.lessons.filter(l=>includes(l.id)).length+' บท'];
}
function card(tier,title,desc){
 const available=state.options[tier+'_'+period];
 const rate=state.rates?.[tier+'_'+period];
 const promotion=state.promotions?.[tier+'_'+period];
 const amount=rate?'<b>'+escape(rate)+' / '+(period==='month'?'เดือน':'ปี')+'</b>':'';
 const action=tier==='free'?'<small>ฟรีตลอด</small>':available?'<button data-act="buy" data-id="'+tier+'">ดูราคา'+(period==='month'?'รายเดือน':'รายปี')+'และสมัคร</button>':'<small>ยังไม่เปิดขาย'+(period==='month'?'รายเดือน':'รายปี')+'</small>';
 return '<section class="ac-card plan-'+tier+'"><strong>'+title.toUpperCase()+(state.tier===tier?' <span class="ac-current">ปัจจุบัน</span>':'')+'</strong><p>'+desc+'</p><ul>'+benefitsFor(tier).map(t=>'<li>'+t+'</li>').join('')+'</ul>'+amount+(promotion?'<small>'+escape(promotion)+'</small>':'')+action+'</section>';
}
export async function syncFavorite(term,saved){await ensureAuth();if(auth?.currentUser){try{await api('plan-favorite',{term,saved})}catch(e){if(e.status!==403)throw e}}}
export async function clinicalRecords(){await ensureAuth();return api('plan-clinical',{})}
export async function canReadPinyin(){
 await ensureAuth();
 return !!auth?.currentUser && (await api('plans')).features.includes('reading');
}
const close='<button class="ac-close" data-act="close" aria-label="ปิด">×</button>';
const comparisonGroups=[
 ['สำรวจและทบทวน',[['หมุน ซูม และเลือกชิ้นส่วน',0],['ชื่อจีน ไทย และอังกฤษ',0],['ค้นหาและเก็บคำศัพท์',0],['พินอินบนบัตรโมเดล',1],['เสียงอ่านบนบัตรโมเดล',1]]],
 ['รายละเอียดกล้ามเนื้อที่มีบทเรียน',[['หน้าที่และการเคลื่อนไหว',1],['จุดเกาะต้นและจุดเกาะปลาย',1],['เส้นประสาทที่มาเลี้ยง',1],['เลือดที่มาเลี้ยง',1],['ความสำคัญทางคลินิก',1],['ความสัมพันธ์กับชิ้นส่วนข้างเคียง',1]]],
 ['การเรียนขั้นสูง',[['กรณีศึกษา Clinical Atlas',2],['สถิติการตอบตามบท',2],['ทบทวนบทที่ตอบผิด',2]]],
 ['บทฝึกตามบริเวณ',[['ข้อไหล่',1],['ข้อศอก',1],['ทรวงอก',1],['เชิงกราน',2],['ข้อเข่า',2],['ดวงตา',2]]]
];
function comparison(){
 const keys=[null,null,null,'reading','reading',...Array(6).fill('structure'),'clinical','review','review','shoulder','elbow','thorax','pelvis','knee','eye'];
 let pos=0;
 const groups=comparisonGroups.map(([group,rows])=>'<tbody><tr><th colspan="4">'+group+'</th></tr>'+rows.map(([name,minimum])=>{const tier=state.permissionLevels?.[keys[pos++]];if(tier)minimum=['free','pro','premium'].indexOf(tier);return '<tr><th scope="row">'+name+'</th>'+[0,1,2].map(level=>level>=minimum?'<td aria-label="รวมในแพ็กเกจ">✓</td>':'<td aria-label="ไม่มีสิทธิ์">—</td>').join('')+'</tr>'}).join('')+'</tbody>').join('');
 return '<details class="comparison"><summary>เปรียบเทียบสิทธิ์แต่ละแพ็กเกจ</summary><table><thead><tr><th>สิทธิ์การเรียน</th><th>Free</th><th>Pro</th><th>Premium</th></tr></thead>'+groups+'</table></details>';
}
let accountOnly=false;
function draw(){
 const logged=!!state.email,trial=state.tier==='pro'&&!state.paid&&!state.granted&&state.trialUntil>Date.now();
 const date=ms=>new Date(ms).toLocaleDateString('th-TH',{dateStyle:'medium'});
 const trialCopy=state.policyPending?'สมัครด้วยบัญชี Google ของคุณ':state.trialDays===0?'เริ่มต้นด้วยบัญชี Free':('ทดลอง PRO ฟรี '+(state.trialDays??3)+' วัน · ไม่ต้องใช้บัตรเครดิต');
 const brand='<div class="ac-brand"><img src="/ui/logo.svg" width="36" height="36" alt=""> Lucky Anatomy 3D</div>';
 const profile=auth?.currentUser;
 const image=profile?.photoURL&&/^https:\/\/[^/]*\.googleusercontent\.com\//.test(profile.photoURL)?'<img class="ac-avatar" alt="" referrerpolicy="no-referrer" src="'+escape(profile.photoURL)+'">':'';
 const account=logged?brand+'<section class="member-pass pass-'+state.tier+'">'+image+'<strong>'+escape(state.tier.toUpperCase())+'</strong><h2>'+escape(profile?.displayName||'บัญชีของฉัน')+'</h2><p>'+escape(state.email)+'</p><small>สมาชิกตั้งแต่ '+date(state.joined)+'</small><p>'+(trial?'ทดลองถึง '+date(state.trialUntil)+' · เหลือ '+Math.ceil((state.trialUntil-Date.now())/86400000)+' วัน':state.until?'สิทธิ์ถึง '+date(state.until):state.tier==='free'?'สมาชิกฟรีตลอด':'สิทธิ์สมาชิกปัจจุบัน')+'</p></section>'+
 '<p>'+benefitsFor(state.tier).map(escape).join(' · ')+'</p><details class="comparison"><summary>ผลการเรียนและประวัติบัญชี</summary><p>เรียนจบ '+(state.completed||[]).length+' บท</p>'+(state.favorites?.length?'<details><summary>ศัพท์ที่ซิงก์ ('+state.favorites.length+')</summary>'+state.favorites.map(id=>'<button data-act="term" data-id="'+escape(id)+'">'+escape(id)+'</button>').join(' ')+'</details>':'')+state.lessons.filter(l=>(state.completed||[]).includes(l.id)).map(l=>'<p>✓ '+escape(l.title)+'</p>').join('')+(state.review?'<h3>ผลการฝึกแต่ละบท</h3>'+(state.review.map(r=>'<p>'+escape(state.lessons.find(l=>l.id===r.lesson)?.title)+' · ถูก '+r.correct+' จาก '+r.attempts+' ครั้ง '+(!r.last_correct?'<button data-act="lesson" data-id="'+escape(r.lesson)+'">ทบทวนอีกครั้ง</button>':'')+'</p>').join('')||'<p>เริ่มทำบทฝึกเพื่อดูผลที่นี่</p>'):'')+'<p>สมัครสมาชิก '+date(state.joined)+'</p>'+(state.events||[]).map(ev=>'<p>'+date(ev.at*1000)+' · ปรับสิทธิ์สมาชิก</p>').join('')+(state.checkoutOrders?.length?'<h3>รายการซื้อแพ็กเกจ</h3>'+state.checkoutOrders.map(o=>'<p>'+date(o.created*1000)+' · '+escape(o.choice)+' · '+escape(o.state)+'</p>').join(''):'')+(state.invoices?.length?'<h3>ใบแจ้งหนี้ Stripe</h3>'+state.invoices.map(i=>'<p>'+date(i.created*1000)+' · '+escape(i.number)+' · '+escape(i.status)+'</p>').join(''):'')+'<h3>คำสั่งซื้อที่ยืนยันโดยร้าน</h3>'+((state.orders||[]).map(o=>'<p>'+date(o.created*1000)+' · '+escape(o.days)+' วัน · '+escape(o.price)+' บาท · '+escape(o.state)+'</p>').join('')||'<p>ยังไม่มีรายการ</p>')+'</details><div class="ac-row">'+(accountOnly?'<button data-act="upgrade">ดูแพ็กเกจ</button>':'')+(state.manage?'<button data-act="portal">จัดการการชำระเงิน</button>':'')+'<a href="https://myaccount.google.com/" target="_blank" rel="noopener">จัดการบัญชี Google</a><button data-act="logout">ออกจากระบบ</button>'+(state.admin?'<button data-act="admin">จัดการสมาชิก</button>':'')+'</div>':
 brand+'<div class="signin-intro"><h2>'+(mode==='login'?'ยินดีต้อนรับกลับ':'สร้างบัญชีของคุณ')+'</h2><p>เรียนชื่ออวัยวะและศัพท์แพทย์จากโมเดล 3D</p></div><div class="ac-row ac-segment"><button aria-pressed="'+(mode==='login')+'" data-act="login">เข้าสู่ระบบ</button><button aria-pressed="'+(mode==='register')+'" data-act="register">สมัครสมาชิก</button></div><p class="trial-label">'+trialCopy+'</p><button class="ac-primary" data-act="google" '+(tools?'':'disabled')+'><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" width="18" height="18" alt=""> ดำเนินการต่อด้วย Google</button><small>'+(tabSession?'เข้าสู่ระบบเฉพาะแท็บนี้ เมื่อปิดแท็บอาจต้องเลือกบัญชีอีกครั้ง':'Google จะให้คุณเลือกบัญชีและยืนยันตัวตน')+'</small>'+(setupError?'<small>'+escape(setupError)+'</small><button data-act="retry">เชื่อมต่ออีกครั้ง</button>':'');
 dialog.classList.toggle('account-only',accountOnly);dialog.classList.toggle('signed-out',!logged);
 if(accountOnly){
  dialog.innerHTML=close+account+'<p role="status"></p>';
  return;
 }
 dialog.innerHTML=close+
 '<h2>เลือกแพ็กเกจการเรียน</h2><p>'+trialCopy+'</p><div class="ac-row ac-segment"><button data-act="month" aria-pressed="'+(period==='month')+'">รายเดือน</button><button data-act="year" aria-pressed="'+(period==='year')+'">รายปี</button></div><div class="ac-cards">'+
 card('free','Free','สำหรับเริ่มสำรวจ')+card('pro','Pro','สำหรับเรียนศัพท์แพทย์จีน')+card('premium','Premium','สำหรับทบทวนหลายระบบ')+'</div>'+
 comparison()+'<button class="account-switch" data-act="account">'+(logged?'ดูบัญชีของฉัน':'เข้าสู่ระบบหรือสมัครสมาชิก')+'</button>'+
 '<p><small>ครบกำหนดทดลองกลับเป็น Free อัตโนมัติ หากซื้อก่อนครบกำหนด แพ็กเกจที่ซื้อเริ่มทันที</small></p><h3>บทฝึกสมาชิก</h3><div class="ac-lessons">'+state.lessons.map(l=>'<button data-act="lesson" data-id="'+l.id+'">'+escape(l.title)+' <small>'+((state.tier==='premium'||state.tier===l.tier)?'เปิดเรียน':'🔒 '+l.tier.toUpperCase())+'</small></button>').join('')+'</div><p role="status"></p>';
}
function within(promise,ms,message){
 let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms)});
 return Promise.race([promise,timeout]).finally(()=>clearTimeout(timer));
}
let initializing;
let tabSession=false;
try{tabSession=sessionStorage.getItem('atlas-tab-login')==='1'}catch{}

function ensureAuth(){
 if(auth && tools)return Promise.resolve();
 if(!initializing)initializing=(async()=>{
  const config=await within(api('google/config'),8000,'โหลดการตั้งค่า Google นานเกินไป');
  setupError='';
  if(config){
   let stage='โหลดระบบเข้าสู่ระบบจากเว็บไซต์ไม่ได้';
   try{
    const sdk=await within(import('../vendor/firebase-auth.mjs'),8000,stage);
    stage='เริ่มระบบบัญชี Google บนอุปกรณ์นี้ไม่ได้';
    let readyAuth=tabSession?sdk.getTabAuth(config):sdk.getConfiguredAuth(config);
    stage='ตรวจสถานะบัญชีบนอุปกรณ์นานเกินไป';
    try{
     await within(readyAuth.authStateReady(),4500,stage);
    }catch(error){
     if(tabSession)throw error;
     readyAuth=sdk.getTabAuth(config);
     await within(readyAuth.authStateReady(),3000,stage);
     tabSession=true;
     try{sessionStorage.setItem('atlas-tab-login','1')}catch{}
    }
    auth=readyAuth;tools=sdk;
   }catch(error){
    setupError=stage+(typeof error.code==='string'?' ('+error.code+')':'');
   }
  }
  if(!config)setupError='ร้านกำลังเปิดใช้ Google Login';
  if(auth)tools.onAuthStateChanged(auth,user=>{
    const button=document.querySelector('[data-account-entry]');
    if(user&&!dialog.open)api('plans').catch(()=>{if(button)button.title='ซิงก์บัญชีไม่สำเร็จ แตะเพื่อลองอีกครั้ง'});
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
 accountOnly=only;dialog.scrollTop=0;
 if(!dialog.open)dialog.showModal();const seq=++generation;dialog.classList.toggle('account-only',only);dialog.setAttribute('aria-busy','true');
 dialog.innerHTML=close+'<div class="ac-loading" role="status">กำลังโหลดข้อมูลสมาชิก…</div>';
 try{
  await within(ensureAuth(),10000,'เชื่อมต่อ Google นานเกินไป');
  if(seq!==generation)return;
  if(only&&!auth?.currentUser){
   state={tier:'free',options:{},lessons:[],policyPending:true};
   dialog.removeAttribute('aria-busy');draw();
   if(tools)within(api('plans'),10000,'โหลดสิทธิ์นานเกินไป').then(plans=>{
    if(seq!==generation||auth.currentUser||!dialog.open)return;
    state=plans;
    const label=dialog.querySelector('.trial-label');
    if(label)label.textContent=plans.trialDays===0?'เริ่มต้นด้วยบัญชี Free':'ทดลอง PRO ฟรี '+(plans.trialDays??3)+' วัน · ไม่ต้องใช้บัตรเครดิต';
   }).catch(()=>{});
   return;
  }
  const next=await within(api('plans'),12000,'โหลดข้อมูลสมาชิกนานเกินไป');if(seq!==generation)return;state=next;dialog.removeAttribute('aria-busy');draw();
 }catch{
  if(seq!==generation)return;
  dialog.removeAttribute('aria-busy');
  const message=auth?.currentUser?'เข้าสู่ระบบ Google แล้ว แต่ยังอ่านข้อมูลสมาชิกจากเซิร์ฟเวอร์ไม่ได้':'เชื่อมต่อระบบสมาชิกไม่ได้';
  dialog.innerHTML=close+'<h2>โหลดบัญชีไม่สำเร็จ</h2><p role="status">'+message+'</p><button data-act="retry">ลองอีกครั้ง</button>';
 }
}
function loginError(error){
 const messages={
  'auth/unauthorized-domain':'เพิ่ม '+location.hostname+' ใน Firebase Authentication → Settings → Authorized domains แล้วลองอีกครั้ง',
  'auth/popup-blocked':'Safari หรือเบราว์เซอร์บล็อกหน้าต่าง Google โปรดอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้แล้วลองอีกครั้ง',
  'auth/popup-closed-by-user':'หน้าต่าง Google ปิดก่อนยืนยันบัญชี แตะปุ่ม Google เพื่อเลือกบัญชีอีกครั้ง',
  'auth/network-request-failed':'เชื่อมต่อ Google ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง',
  'auth/operation-not-allowed':'ผู้ดูแลต้องเปิด Google ใน Firebase Authentication → Sign-in method'
 };
 return messages[error.code] || 'เข้าสู่ระบบ Google ไม่สำเร็จ ('+error.code+')';
}
dialog.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const act=b.dataset.act,id=b.dataset.id;
 if(act==='close'){dialog.close();return}if(busy)return;busy=true;b.disabled=true;
 try{
 if(['login','register'].includes(act)){mode=act;draw();dialog.querySelector('[data-act='+act+']').focus()}
 else if(['month','year'].includes(act)){period=act;draw();dialog.querySelector('[data-act='+act+']').focus()}
 else if(act==='account'||(act==='buy'&&!state.email)){mode=act==='buy'?'register':'login';await open(true)}
 else if(act==='retry')await open(accountOnly);
 else if(act==='google'){dialog.querySelector('[role=status]').textContent='กำลังเข้าสู่ระบบ…';await tools.openGooglePopup(auth,new tools.GoogleAuthProvider());await open(accountOnly)}
 else if(act==='logout'){await tools.signOut(auth);await open(accountOnly)}
 else if(act==='term'){dialog.close();window.dispatchEvent(new CustomEvent('atlas-open-saved',{detail:id}));}
 else if(act==='upgrade')await open(false);
 else if(act==='admin')await adminView({action:'search'});
 else if(act==='buy'||act==='portal'){if(!state.email)throw Error('เข้าสู่ระบบด้วย Google ก่อนเลือกแพ็กเกจ');const d=await api(act==='buy'?'plan-checkout':'plan-portal',{choice:id+'_'+period});location.assign(d.url)}
 else if(act==='lesson'){
  const d=await api('plan-lesson',{id});dialog.innerHTML=close+'<button data-act="back">← แพ็กเกจ</button><h2>'+escape(d.th)+'</h2><ol>'+d.steps.map(s=>'<li>'+escape(s)+'</li>').join('')+'</ol><h3>'+escape(d.question)+'</h3>'+d.ids.map(a=>'<button data-act="answer" data-id="'+id+'" data-answer="'+a+'">'+escape(a)+'</button>').join(' ')+'<p role="status"></p>';
 }else if(act==='answer'){const d=await api('plan-lesson',{id,answer:b.dataset.answer});dialog.querySelector('[role=status]').textContent=d.correct?'ถูกต้อง':'ลองอีกครั้ง'}
 else if(act==='back')draw();
 }catch(x){const el=dialog.querySelector('[role=status]');if(el)el.textContent=x.code?.startsWith('auth/')?loginError(x):x.message}finally{busy=false;b.disabled=false}
});
document.querySelectorAll('a.member-link,[data-membership]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open()}));
if(document.body.dataset.account==='open')open();

const entry=document.querySelector('[data-account-entry]');
if(entry){entry.onclick=()=>{mode='login';open(true)};ensureAuth().catch(()=>{});}

function adminSummary(data){
 const active=data.visits||[],peak=Math.max(1,...active.map(v=>v.n));
 const bars=active.map(v=>'<div class="visit-row"><time>'+new Date(v.day*86400000).toISOString().slice(5,10)+'</time><meter min="0" max="'+peak+'" value="'+v.n+'"></meter><span>'+v.n+'</span></div>').join('');
 const plans=['pro_month','pro_year','premium_month','premium_year'].map(choice=>{
   const item=data.catalog?.find(x=>x.choice===choice);
   return '<details><summary>'+choice+'</summary><form data-admin="catalog"><input type="hidden" name="choice" value="'+choice+'"><label>Stripe Price ID ที่อนุมัติแล้ว <input name="price" value="'+escape(item?.price_id)+'" required></label><label>ข้อความโปรโมชั่น <input name="promotion" maxlength="80" value="'+escape(item?.promotion)+'"></label><label><input name="enabled" type="checkbox" '+(item?.enabled?'checked':'')+'> เปิดแพ็กเกจ</label><button>บันทึกแพ็กเกจ</button></form></details>';
 }).join('');
 return '<details class="comparison"><summary>ภาพรวมสมาชิกและยอดซื้อ</summary><p>'+data.counts.map(r=>escape(r.tier.toUpperCase())+' '+r.n).join(' · ')+'</p><p>ทดลอง '+data.stats.trials+' คน · เคยซื้อ '+data.stats.buyers+' คน ('+(data.total?100*data.stats.buyers/data.total:0).toFixed(1)+'%)</p><h3>สมาชิกที่เปิดบัญชีหรืออ่านสิทธิ์แต่ละวัน</h3>'+bars+'<a href="/member-orders.html">จัดการคำสั่งซื้อที่ยืนยันโดยร้าน</a></details><details class="comparison"><summary>ราคาและโปรโมชั่นจาก Stripe</summary>'+plans+'</details>';
}
async function adminView(payload){
 const data=await api('plan-admin',payload);
 dialog.innerHTML=close+'<h2>จัดการสมาชิก</h2><p>สมาชิกทั้งหมด '+data.total+' คน</p>'+adminSummary(data)+'<form data-admin="search"><label>ค้นหาอีเมล <input name="search" maxlength="160"></label><button>ค้นหา</button></form><form data-admin="policy"><label>วันทดลองสำหรับบัญชีใหม่ <input name="days" type="number" min="0" max="90" value="'+data.trialDays+'" required></label><button>บันทึก</button></form>'+'<details class="comparison"><summary>สถิติและสิทธิ์แพ็กเกจ</summary><p>ยอดรายการยืนยันโดยร้าน 30 วัน '+escape(data.manual.sales)+' บาท · '+data.manual.orders+' รายการ</p>'+data.recent.map(r=>'<p>'+escape(r.day)+' · สมาชิกใหม่ '+r.count+'</p>').join('')+Object.entries(data.permissions).map(([feature,tier])=>'<form data-admin="permission"><input type="hidden" name="feature" value="'+escape(feature)+'"><label>'+escape(feature)+' <select name="tier"><option '+(tier==='pro'?'selected':'')+'>pro</option><option '+(tier==='premium'?'selected':'')+'>premium</option></select></label><button>บันทึกสิทธิ์</button></form>').join('')+'</details>'+data.members.map(m=>'<details class="comparison"><summary>'+escape(m.email)+'</summary><form data-admin="grant"><input type="hidden" name="uid" value="'+escape(m.uid)+'"><label>สิทธิ์ที่ผู้ดูแลมอบ <select name="tier">'+['free','pro','premium'].map(t=>'<option '+(m.grant_tier===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label>วันสุดท้าย (UTC) <input type="date" name="end" value="'+(m.grant_end?new Date(m.grant_end*1000-1).toISOString().slice(0,10):'')+'"></label><label><input name="suspended" type="checkbox" '+(m.suspended?'checked':'')+'> ระงับบัญชี</label><button>บันทึก</button></form></details>').join('')+'<button data-act="back">กลับ</button><p role="status"></p>';
}
dialog.addEventListener('submit',async e=>{
 const form=e.target;if(!form.dataset.admin)return;e.preventDefault();if(busy)return;busy=true;
 try{const values=Object.fromEntries(new FormData(form));await adminView({...values,enabled:values.enabled==='on',action:form.dataset.admin,days:Number(values.days),until:values.end?Math.floor(Date.parse(values.end+'T00:00:00Z')/1000)+86400:0,suspended:values.suspended==='on'})}
 catch(error){dialog.querySelector('[role=status]').textContent=error.message}finally{busy=false}
});
