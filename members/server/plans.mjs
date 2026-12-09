import {clinicalCases} from './clinical.mjs';
import {accountRecord,administer,ensureSchema,permissionDefaults,permissionLevels} from './accounts.mjs';
import {muscleDetails} from './structure-notes.mjs';
const lessons=[
 ['shoulder','肩关节','jiān guānjié','ข้อไหล่และกล้ามเนื้อหมุนข้อไหล่','Shoulder', ['scapula','deltoid','supraspinatus'],['ค้นหากระดูกสะบักและหมุนไปด้านหลัง ระบุสันสะบักก่อนเปิดชั้นกล้ามเนื้อ','เปรียบเทียบตำแหน่งเดลทอยด์กับกล้ามเนื้อเหนือสันสะบัก แล้วบันทึกว่าชิ้นใดอยู่ตื้นกว่า'],'โครงสร้างกระดูกใดใช้เป็นหลักอ้างอิงในการหาตำแหน่ง supraspinatus?','scapula'],
 ['elbow','肘关节','zhǒu guānjié','ข้อศอกและกล้ามเนื้อคู่ตรงข้าม','Elbow',['humerus','biceps','triceps'],['หากระดูกต้นแขน แล้วแยกกล้ามเนื้อด้านหน้าและด้านหลังต้นแขน','สลับมุมด้านหน้าและด้านหลังเพื่อเปรียบเทียบตำแหน่งไบเซปส์กับไตรเซปส์'],'กล้ามเนื้อใดทำหน้าที่เหยียดข้อศอกเป็นหลัก?','triceps'],
 ['thorax','胸部','xiōng bù','ทรวงอกและตำแหน่งหัวใจ','Thorax',['sternum','heart','rib'],['เปิดโมเดลอวัยวะเพศชายหรือหญิง แล้วเลือกหัวใจ','สลับเปิดปิดชั้นกระดูก ดูความสัมพันธ์ระหว่างหัวใจกับกระดูกอกในมุมด้านข้าง'],'กระดูกใดอยู่ด้านหน้าหัวใจในแนวกึ่งกลางทรวงอก?','sternum'],
 ['pelvis','骨盆','gǔ pén','เชิงกรานและสะโพก','Pelvis',['sacrum','femur','gluteus'],['เปิดมุม posterior แล้วหากระดูกกระเบนเหน็บ','แยกกล้ามเนื้อก้นใหญ่แล้วกลับมาเทียบกับกระดูกต้นขาในมุมด้านข้าง'],'โครงสร้างใดเป็นกระดูกแกนกลางทางด้านหลังของเชิงกราน?','sacrum'],
 ['knee','膝关节','xī guānjié','ข้อเข่าในมุมหน้าและด้านข้าง','Knee',['patella','femur','tibia'],['ค้นหาสะบ้าแล้วเปลี่ยนระหว่าง anterior และ lateral','เปรียบเทียบตำแหน่งสะบ้ากับกระดูกต้นขาและกระดูกหน้าแข้ง'],'กระดูกใดอยู่ในเอ็นกล้ามเนื้อ quadriceps ด้านหน้าข้อเข่า?','patella'],
 ['eye','眼球','yǎn qiú','ลูกตาและทางผ่านแสง','Eye',['cornea','sclera','retina'],['ค้นกระจกตาและตาขาว แล้วสังเกตขอบเขตของสองชิ้น','อ่านหน้าที่จอตาจากคลังศัพท์ จากนั้นเรียงลำดับทางเดินของแสงจากด้านหน้าไปด้านหลัง'],'โครงสร้างใดมีเซลล์รับแสง?','retina']
];
const catalog=lessons.map(([id,zh,py,th,en,ids,steps,question,answer])=>({id,zh,py,th,en,ids,steps,question,answer}));

const tiers=['free','pro','premium'];
const choices=['pro_month','pro_year','premium_month','premium_year'];
const names={pro_month:'PRO_MONTH',pro_year:'PRO_YEAR',premium_month:'PREMIUM_MONTH',premium_year:'PREMIUM_YEAR'};
const summaries=catalog.map(({id,th},i)=>({id,title:th,tier:i<3?'pro':'premium'}));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
async function stripe(env,path,params,post=false,key){
 const headers={Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Stripe-Version':'2024-06-20'};
 if(key)headers['Idempotency-Key']=key;
 const form=new URLSearchParams(params);
 const r=await fetch('https://api.stripe.com/v1/'+path+(post?'':'?'+form),{method:post?'POST':'GET',headers,body:post?form:undefined});
 if(!r.ok)fail('เชื่อมต่อระบบชำระเงินไม่สำเร็จ กรุณาลองใหม่',503);
 return r.json();
}
export async function lookupCreated(env,user,token){
 const uid=user.id.slice(('firebase/'+env.FIREBASE_PROJECT_ID.trim()+'/').length);
 const account=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_API_KEY),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token.slice(7)})});
 if(!account.ok)fail('ตรวจบัญชีสมาชิกไม่สำเร็จ',503);
 const profile=(await account.json()).users?.[0];
 if(profile?.localId!==uid||!Number(profile.createdAt))fail('ข้อมูลบัญชีไม่ครบ',403);
 return Number(profile.createdAt);
}
export async function plans({env,route,user,token,body,method,origin,db}){
 const prices=Object.fromEntries(choices.map(k=>[k,env['STRIPE_PRICE_'+names[k]]]));
 if(db)await ensureSchema(db);
 const overrides=db?(await db.prepare('SELECT * FROM stripe_catalog').bind().all()).results:[];
 for(const item of overrides)prices[item.choice]=item.price_id;
 const options=Object.fromEntries(choices.map(k=>[k,Boolean(!overrides.some(item=>item.choice===k&&!item.enabled)&&prices[k]&&(env.STRIPE_SECRET_KEY?.startsWith('sk_test_')||env.STRIPE_LIVE_APPROVED==='true'&&env.STRIPE_SECRET_KEY))]));
 const state={tier:'free',trialUntil:null,paid:false,options,lessons:summaries,email:user?.email||null};
 state.promotions=Object.fromEntries(overrides.map(r=>[r.choice,r.promotion]));
 state.permissionLevels={...permissionDefaults,...(db?await permissionLevels(db):{})};
 state.lessons=summaries.map(l=>({...l,tier:state.permissionLevels[l.id]}));
 if(route==='plans'){
   state.rates={};
   await Promise.all(choices.filter(k=>options[k]).map(async k=>{
     const price=await stripe(env,'prices/'+encodeURIComponent(prices[k]),{});
     if(!price.active||price.unit_amount==null||price.recurring?.interval!==k.split('_')[1]||price.recurring?.interval_count!==1){state.options[k]=false;return}
     const money=new Intl.NumberFormat('th-TH',{style:'currency',currency:price.currency});
     state.rates[k]=money.format(price.unit_amount/10**money.resolvedOptions().maximumFractionDigits);
   }));
 }
 if(!user){
  if(route!=='plans')fail('กรุณาเข้าสู่ระบบด้วย Google',401);
  if(db)state.trialDays=(await db.prepare('SELECT trial_days FROM member_policy WHERE id=1').bind().first())?.trial_days??3;
  return state;
 }
 if(!db)fail('ฐานข้อมูลสมาชิกยังไม่พร้อม กรุณาลองอีกครั้ง',503);
 const row=await accountRecord(db,user,()=>lookupCreated(env,user,token));
 state.joined=row.joined*1000;
 state.trialUntil=row.trial_end*1000;
 state.trialDays=(row.trial_end-row.joined)/86400;
 state.admin=!!env.STORE_OWNER_EMAIL&&env.STORE_OWNER_EMAIL.trim().toLowerCase()===user.email.toLowerCase();
 if(route==='plan-admin'){
   if(!state.admin)fail('เฉพาะผู้ดูแล',403);
   if(body?.action==='catalog'){
     if(!choices.includes(body.choice)||typeof body.price!=='string'||!/^price_[a-zA-Z0-9_]{1,120}$/.test(body.price)||typeof body.enabled!=='boolean'||typeof body.promotion!=='string'||body.promotion.length>80)fail('ตรวจข้อมูลแพ็กเกจ',400);
     if(!env.STRIPE_SECRET_KEY)fail('ตั้งค่า Stripe สำหรับร้านก่อน',409);
     const price=await stripe(env,'prices/'+body.price,{});
     if(!price.active||price.unit_amount==null||price.recurring?.interval!==body.choice.split('_')[1]||price.recurring?.interval_count!==1)fail('ราคากับรอบชำระไม่ตรงกัน',400);
     const tier=body.choice.split('_')[0];
     const old=await db.prepare('SELECT tier FROM stripe_price_tiers WHERE price_id=?').bind(price.id).first();
     if((old&&old.tier!==tier)||choices.some(k=>k!==body.choice&&prices[k]===price.id))fail('ราคานี้ถูกผูกกับแพ็กเกจอื่น',409);
     const prior=prices[body.choice];
     if(prior)await db.prepare('INSERT OR IGNORE INTO stripe_price_tiers VALUES(?,?)').bind(prior,tier).run();
     await db.prepare("INSERT INTO membership_events(uid,actor,event,at,tier,paused,note) VALUES(?,?,'catalog',unixepoch(),?,?,?)").bind(body.choice,user.id,price.id,Number(body.enabled),body.promotion).run();
     return administer(db,user,{action:'search'},env.STORE_OWNER_EMAIL);
   }
   return administer(db,user,body||{},env.STORE_OWNER_EMAIL);
 }
 if(Date.now()<state.trialUntil)state.tier='pro';
 if(row.until_ts*1000>Date.now()){state.tier='pro';state.paid=true;state.until=row.until_ts*1000}
 if(row.grant_end*1000>Date.now()&&tiers.indexOf(row.grant_tier)>=tiers.indexOf(state.tier)){
   state.tier=row.grant_tier;state.granted=true;state.until=Math.max(state.until||0,row.grant_end*1000);
 }
 let customer=null,verifiedTier='free',verifiedUntil=0;
 if(env.STRIPE_SECRET_KEY){
  const escaped=user.id.replaceAll('\\','\\\\').replaceAll("'","\\'");
  const subs=await stripe(env,'subscriptions/search',{query:"metadata['lucky_uid']:'"+escaped+"'",limit:'100'});
  const history=(await db.prepare('SELECT price_id,tier FROM stripe_price_tiers').bind().all()).results;
  const known=new Map(history.map(p=>[p.price_id,p.tier]));for(const choice of choices)if(prices[choice])known.set(prices[choice],choice.split('_')[0]);
  for(const sub of subs.data){
   if(!['active','trialing','past_due'].includes(sub.status))continue;
   customer=sub.customer;
   if(sub.status!=='active')continue;
   const priceId=sub.items.data.find(i=>known.has(i.price.id))?.price.id;
   if(!priceId)continue;
   const invoices=await stripe(env,'invoices',{subscription:sub.id,status:'paid',limit:20,'expand[]':'data.charge'});
   for(const inv of invoices.data){
    const periods=inv.lines.data.filter(line=>(line.price?.id||line.pricing?.price_details?.price)===priceId&&line.amount>0);
    const end=Math.max(0,...periods.map(line=>(line.period?.end||0)*1000));
    if(inv.amount_paid<=0||end<=Date.now()||inv.charge?.refunded||inv.charge?.disputed)continue;
    state.paid=true;
    const tier=known.get(priceId);
    if(tiers.indexOf(tier)>=tiers.indexOf(verifiedTier)){verifiedUntil=tier===verifiedTier?Math.max(verifiedUntil,end):end;verifiedTier=tier}
    if(tiers.indexOf(tier)>=tiers.indexOf(state.tier)){
      state.until=tier===state.tier?Math.max(state.until||0,end):end;
      state.tier=tier;
    }
   }
   if(route==='plans')state.invoices=[...(state.invoices||[]),...invoices.data.map(inv=>({created:inv.created,number:inv.number,status:inv.status}))];
  }
 }
 state.manage=!!customer;
 const allowed=feature=>tiers.indexOf(state.tier)>=tiers.indexOf(state.permissionLevels[feature]);
 state.features=Object.keys(state.permissionLevels).filter(allowed);
 if(route==='plan-favorite'){
   if(!allowed('favorites'))fail('บัญชีนี้ยังไม่มีสิทธิ์ซิงก์คำศัพท์',403);
   if(typeof body?.term!=='string'||!/^[-a-zA-Z0-9_]{1,120}$/.test(body.term)||typeof body.saved!=='boolean')fail('คำศัพท์ไม่ถูกต้อง',400);
   const sql=body.saved?'INSERT INTO member_favorites VALUES(?,?) ON CONFLICT DO NOTHING':'DELETE FROM member_favorites WHERE uid=? AND term=?';
   await db.prepare(sql).bind(row.uid,body.term).run();return {saved:body.saved};
 }
 if(route==='plans'){
   const q=(sql,...params)=>db.prepare(sql).bind(...params);
   await q('INSERT OR IGNORE INTO member_visits VALUES(?,?)',row.uid,Math.floor(Date.now()/86400000)).run();
   if(env.STRIPE_SECRET_KEY)await q('INSERT INTO billing_snapshot VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET tier=excluded.tier,expiry=excluded.expiry WHERE tier<>excluded.tier OR expiry<>excluded.expiry',row.uid,verifiedTier,Math.floor(verifiedUntil/1000)).run();
   state.completed=(await q('SELECT lesson FROM progress WHERE uid=? ORDER BY updated DESC',row.uid).all()).results.map(x=>x.lesson);
   state.checkoutOrders=(await q('SELECT choice,currency,amount,state,created FROM checkout_orders WHERE uid=? ORDER BY created DESC LIMIT 20',row.uid).all()).results;
   state.orders=(await q('SELECT price,days,state,created FROM orders WHERE uid=? ORDER BY created DESC LIMIT 20',row.uid).all()).results;
   state.events=(await q('SELECT event,at FROM membership_events WHERE uid=? ORDER BY id DESC LIMIT 10',row.uid).all()).results;
   if(allowed('favorites'))state.favorites=(await q('SELECT term FROM member_favorites WHERE uid=? ORDER BY term',row.uid).all()).results.map(r=>r.term);
   if(allowed('review'))state.review=(await q('SELECT lesson,attempts,correct,last_correct FROM lesson_results WHERE uid=? ORDER BY last_correct, (1.0*correct/attempts)',row.uid).all()).results;
   return state;
 }
 if(route==='plan-clinical'){if(!allowed('clinical'))fail('กรณีศึกษานี้สำหรับ Premium',403);return {cases:clinicalCases}}
 if(route==='plan-structure'){
  if(!allowed('structure'))fail('รายละเอียดนี้สำหรับ Pro และ Premium',403);
  const id=body?.id;
  if(typeof id!=='string'||!Object.hasOwn(muscleDetails,id))fail('ยังไม่มีบทละเอียดของโครงสร้างนี้',404);
  return {detail:muscleDetails[id],validUntil:Math.min(Date.now()+300000,state.trialUntil>Date.now()&&!state.paid?state.trialUntil:Infinity)};
 }
 if(route==='plan-lesson'){
  const i=catalog.findIndex(c=>c.id===body?.id);if(i<0)fail('ไม่พบบทเรียน',404);
  if(!allowed(catalog[i].id))fail('บทนี้ล็อกอยู่ในแพ็กเกจ '+state.permissionLevels[catalog[i].id],403);
  const {th,steps,question,ids,answer}=catalog[i];
  if(body.answer!==undefined){
    if(!ids.includes(body.answer))fail('เลือกคำตอบจากตัวเลือก',400);
    const correct=Number(body.answer===answer);
    await db.prepare('INSERT INTO lesson_results VALUES(?,?,1,?,?) ON CONFLICT(uid,lesson) DO UPDATE SET attempts=attempts+1,correct=correct+excluded.correct,last_correct=excluded.last_correct').bind(row.uid,catalog[i].id,correct,correct).run();
  }
  return {th,steps,question,ids,...(ids.includes(body.answer)?{correct:body.answer===answer}:{})};
 }
 const home=origin+'/member.html';
 if(method!=='POST')fail('Method not allowed',405);
 if(route==='plan-portal'){if(!customer)fail('ไม่พบแพ็กเกจที่จัดการได้');const session=await stripe(env,'billing_portal/sessions',{customer,return_url:home},true);return {url:session.url}}
 const choice=body?.choice;
 if(!choices.includes(choice)||!options[choice])fail('แพ็กเกจนี้ยังไม่เปิดจำหน่าย',409);
 if(customer)fail('กรุณาจัดการแพ็กเกจเดิมก่อน',409);
 const price=await stripe(env,'prices/'+encodeURIComponent(prices[choice]),{});
 if(!price.active||price.unit_amount==null||price.recurring?.interval!==choice.split('_')[1]||price.recurring?.interval_count!==1)fail('ราคานี้ยังไม่เปิดใช้งาน',409);
 const sess=await stripe(env,'checkout/sessions',{mode:'subscription','metadata[application]':'lucky-anatomy','line_items[0][price]':prices[choice],'line_items[0][quantity]':'1',customer_email:user.email,'subscription_data[metadata][lucky_uid]':user.id,success_url:home+'?payment=complete',cancel_url:home},true,'lucky-'+encodeURIComponent(user.id)+'-'+choice+'-'+Math.floor(Date.now()/1800000));
 await db.prepare('INSERT INTO checkout_orders(session,uid,choice,currency,amount,created,updated) VALUES(?,?,?,?,?,?,?) ON CONFLICT(session) DO NOTHING').bind(sess.id,row.uid,choice,price.currency,price.unit_amount,sess.created,sess.created).run();
 return {url:sess.url};
}
