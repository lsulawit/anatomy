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
 const headers={Authorization:'Bearer '+env.STRIPE_SECRET_KEY};
 if(key)headers['Idempotency-Key']=key;
 const form=new URLSearchParams(params);
 const r=await fetch('https://api.stripe.com/v1/'+path+(post?'':'?'+form),{method:post?'POST':'GET',headers,body:post?form:undefined});
 if(!r.ok)fail('เชื่อมต่อระบบชำระเงินไม่สำเร็จ กรุณาลองใหม่',503);
 return r.json();
}
export function trialExpiry(createdAt){return Number(createdAt)+3*86400000}
export async function plans({env,route,user,token,body,method,origin,db}){
 const prices=Object.fromEntries(choices.map(k=>[k,env['STRIPE_PRICE_'+names[k]]]));
 const options=Object.fromEntries(choices.map(k=>[k,Boolean(prices[k]&&env.STRIPE_SECRET_KEY)]));
 const state={tier:'free',trialUntil:null,paid:false,options,lessons:summaries,email:user?.email||null};
 if(!user){if(route==='plans')return state;fail('กรุณาเข้าสู่ระบบด้วย Google',401)}
 const uid=user.id.split('/').at(-1);
 const account=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_API_KEY),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token.slice(7)})});
 if(!account.ok)fail('ตรวจบัญชีสมาชิกไม่สำเร็จ',503);
 const profile=(await account.json()).users?.[0];
 if(profile?.localId!==uid||!Number(profile.createdAt))fail('ข้อมูลบัญชีไม่ครบ',403);
 state.trialUntil=trialExpiry(profile.createdAt);
 if(Date.now()<state.trialUntil)state.tier='premium';
 let customer=null;
 if(env.STRIPE_SECRET_KEY){
  const escaped=user.id.replaceAll('\\','\\\\').replaceAll("'","\\'");
  const subs=await stripe(env,'subscriptions/search',{query:"metadata['lucky_uid']:'"+escaped+"'",limit:'100'});
  for(const sub of subs.data){
   if(!['active','trialing','past_due'].includes(sub.status))continue;
   customer=sub.customer;
   if(sub.status==='past_due')continue;
   const choice=choices.find(k=>prices[k]&&sub.items.data.some(i=>i.price.id===prices[k]));
   if(choice){state.paid=true;const tier=choice.split('_')[0];if(tiers.indexOf(tier)>tiers.indexOf(state.tier))state.tier=tier}
  }
 }
 if(db){const old=await db.prepare('SELECT until_ts FROM members WHERE uid=?').bind(user.id).first();if(old?.until_ts>Date.now()/1000&&state.tier==='free')state.tier='pro'}
 state.manage=!!customer;
 if(route==='plans')return state;
 if(route==='plan-structure'){
  if(!['pro','premium'].includes(state.tier))fail('รายละเอียดนี้สำหรับ Pro และ Premium',403);
  const id=body?.id;
  if(typeof id!=='string'||!Object.hasOwn(muscleDetails,id))fail('ยังไม่มีบทละเอียดของโครงสร้างนี้',404);
  return {detail:muscleDetails[id],validUntil:Math.min(Date.now()+300000,state.trialUntil>Date.now()&&!state.paid?state.trialUntil:Infinity)};
 }
 if(route==='plan-lesson'){
  const i=catalog.findIndex(c=>c.id===body?.id);if(i<0)fail('ไม่พบบทเรียน',404);
  if(tiers.indexOf(state.tier)<tiers.indexOf(summaries[i].tier))fail('บทนี้ล็อกอยู่ในแพ็กเกจ '+summaries[i].tier,403);
  const {th,steps,question,ids,answer}=catalog[i];
  return {th,steps,question,ids,...(ids.includes(body.answer)?{correct:body.answer===answer}:{})};
 }
 const home=origin+'/member.html';
 if(method!=='POST')fail('Method not allowed',405);
 if(route==='plan-portal'){if(!customer)fail('ไม่พบแพ็กเกจที่จัดการได้');const session=await stripe(env,'billing_portal/sessions',{customer,return_url:home},true);return {url:session.url}}
 const choice=body?.choice;
 if(!choices.includes(choice)||!options[choice])fail('แพ็กเกจนี้ยังไม่เปิดจำหน่าย',409);
 if(customer)fail('กรุณาจัดการแพ็กเกจเดิมก่อน',409);
 const sess=await stripe(env,'checkout/sessions',{mode:'subscription','line_items[0][price]':prices[choice],'line_items[0][quantity]':'1',customer_email:user.email,'subscription_data[metadata][lucky_uid]':user.id,success_url:home+'?payment=complete',cancel_url:home},true,'lucky-'+encodeURIComponent(uid)+'-'+choice+'-'+Math.floor(Date.now()/1800000));
 return {url:sess.url};
}
