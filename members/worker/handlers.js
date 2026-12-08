const atlasURL='https://lucky-anatomy-medical-universe.siampump.chatgpt.site/';
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
const deny=(msg,status)=>{throw Object.assign(new Error(msg),{status})};
const textField=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)deny('กรุณาตรวจข้อมูลที่กรอก',400);return v.trim()};
async function api(req,env){
 const u=new URL(req.url),path=u.pathname;let uid=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email');
 const now=Math.floor(Date.now()/1000),admin=!!uid&&!!email&&!!env.STORE_OWNER_EMAIL&&email.toLowerCase()===env.STORE_OWNER_EMAIL.toLowerCase();
 const db=env.DB,sql=(s,...args)=>db.prepare(s).bind(...args);
 const post=req.method==='POST';if(!post&&req.method!=='GET')deny('Method not allowed',405);
 let b={};if(post){if(req.headers.get('origin')!==u.origin||!/^application\/json\b/i.test(req.headers.get('content-type')||''))deny('คำขอไม่ถูกต้อง',403);let raw=await req.text();if(raw.length>7500)deny('ข้อมูลยาวเกินไป',413);try{b=JSON.parse(raw)}catch{deny('Invalid JSON',400)}if(!b||typeof b!=='object')deny('Invalid JSON',400)}
 const nativeId=uid,nativeEmail=email;
 const conf=await sql('SELECT project,api_key FROM google_config WHERE id=1').first();
 if(path==='/api/google/config'&&!post)return response(conf?{projectId:conf.project,apiKey:conf.api_key,authDomain:conf.project+'.firebaseapp.com'}:null);
 if(path==='/api/admin/google'&&post){if(!admin)deny('เฉพาะเจ้าของร้าน',403);const project=textField(b.project,80),key=textField(b.key,80);
   if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)||!/^AIza[\w-]{35}$/.test(key))deny('ตรวจ Project ID และ Web API Key',400);
   if(conf&&conf.project!==project)deny('โปรเจกต์นี้เชื่อมแล้ว กรุณาติดต่อผู้ดูแลก่อนย้ายบัญชี',409);
   await sql('INSERT INTO google_config VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET api_key=excluded.api_key',project,key).run();return response({ok:true})}
 const bearer=req.headers.get('authorization');let google=null;
 if(bearer){if(!bearer.startsWith('Bearer '))deny('รูปแบบบัญชีไม่ถูกต้อง',401);
   google=await googleIdentity(bearer.slice(7),conf?.project);
   const link=await sql('SELECT uid FROM google_links WHERE identity=?',google.id).first();
   if(path==='/api/link-google'&&post){
    if(!nativeId||!nativeEmail||nativeEmail.toLowerCase()!==google.email.toLowerCase())deny('กรุณาเข้าบัญชีเดิมและเลือก Google ที่ใช้อีเมลเดียวกัน',403);
    if(!await sql('SELECT uid FROM members WHERE uid=?',nativeId).first())deny('สมัครสมาชิกในบัญชีเดิมก่อนเชื่อม',409);
    if(await sql('SELECT uid FROM members WHERE uid=?',google.id).first())deny('บัญชี Google มีสมาชิกแยกอยู่แล้ว กรุณาติดต่อร้าน',409);
    await sql('INSERT OR IGNORE INTO google_links(identity,uid) VALUES(?,?)',google.id,nativeId).run();
    if((await sql('SELECT uid FROM google_links WHERE identity=?',google.id).first())?.uid!==nativeId)deny('บัญชีนี้เชื่อมกับสมาชิกอื่นแล้ว',409);
    return response({ok:true});}
   uid=link?.uid||google.id;email=google.email;
 }
 const member=uid&&email?await sql('SELECT * FROM members WHERE uid=?',uid).first():null;
 if(path==='/api/home'&&!post){
  const offer=await sql('SELECT seller,contact,price,days,policy,enabled FROM offers WHERE id=1').first();
  return response({authenticated:!!uid&&!!email,viaGoogle:!!google,googleEmail:google?.email||null,mayLink:!!google&&!!nativeEmail&&nativeEmail.toLowerCase()===google.email.toLowerCase()&&nativeId!==uid&&!!(await sql('SELECT uid FROM members WHERE uid=?',nativeId).first()),admin,member:member?{email:member.email,until:member.until_ts,pro:member.until_ts>now}:null,offer:offer?.enabled?offer:null,chapters:catalog.map(({id,zh,py,th,en})=>({id,zh,py,th,en})),atlasURL,
   completed:member?(await sql('SELECT lesson FROM progress WHERE uid=?',uid).all()).results.map(r=>r.lesson):[],
   orders:member?(await sql('SELECT * FROM orders WHERE uid=? ORDER BY created DESC,rowid DESC LIMIT 20',uid).all()).results:[]});
 }
 if(!uid||!email)deny('กรุณาเข้าสู่ระบบ',401);
 if(path==='/api/register'&&post){if(google&&uid===google.id&&nativeId&&nativeId!==uid&&nativeEmail?.toLowerCase()===email.toLowerCase()&&await sql('SELECT uid FROM members WHERE uid=?',nativeId).first())deny('เชื่อมกับสมาชิกเดิมเพื่อรักษาสิทธิ์ Pro',409);await sql('INSERT INTO members(uid,email,joined) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET email=excluded.email',uid,email,now).run();return response({ok:true})}
 if(path.startsWith('/api/admin/')){
  if(!admin)deny('เฉพาะผู้ดูแลร้าน',403);
  if(path.endsWith('/shop')&&!post)return response({offer:await sql('SELECT * FROM offers WHERE id=1').first(),orders:(await sql("SELECT orders.*,members.email FROM orders JOIN members USING(uid) WHERE state='pending' ORDER BY created LIMIT 100").all()).results});
  if(path.endsWith('/shop')&&post){const price=Number(b.price),days=Number(b.days);if(!Number.isInteger(price)||price<1||price>1000000||!Number.isInteger(days)||days<1||days>366)deny('ตรวจราคาและจำนวนวันอีกครั้ง',400);
   await sql('INSERT INTO offers VALUES(1,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET seller=excluded.seller,contact=excluded.contact,payment=excluded.payment,policy=excluded.policy,price=excluded.price,days=excluded.days,enabled=excluded.enabled',textField(b.seller,120),textField(b.contact,250),textField(b.payment,900),textField(b.policy,1200),price,days,b.enabled===true?1:0).run();return response({ok:true})}
  if(path.endsWith('/resolve')&&post){if(!['confirmed','cancelled'].includes(b.state))deny('สถานะไม่ถูกต้อง',400);const res=await sql("UPDATE orders SET state=?,resolved=? WHERE id=? AND state='pending'",b.state,now,textField(b.id,60)).run();return response({changed:res.meta.changes>0})}
  deny('Not found',404);
 }
 if(!member)deny('กรุณาสมัครสมาชิกก่อน',403);
 if(path==='/api/order'&&post){
  const offer=await sql('SELECT * FROM offers WHERE id=1 AND enabled=1').first();if(!offer)deny('ร้านยังไม่เปิดรับคำสั่งซื้อ',409);
  if(b.price!==offer.price||b.days!==offer.days||b.policy!==offer.policy)deny('ข้อเสนอมีการเปลี่ยนแปลง กรุณาโหลดใหม่',409);
  await sql("INSERT OR IGNORE INTO orders(id,uid,price,days,seller,contact,payment,policy,created) SELECT ?,?,price,days,seller,contact,payment,policy,? FROM offers WHERE id=1 AND enabled=1 AND price=? AND days=? AND policy=?",crypto.randomUUID(),uid,now,b.price,b.days,b.policy).run();
  return response({ok:true});
 }
 if(path==='/api/cancel'&&post){await sql("UPDATE orders SET state='cancelled',resolved=? WHERE uid=? AND id=? AND state='pending'",now,uid,textField(b.id,60)).run();return response({ok:true})}
 if(member.until_ts<=now&&!admin)deny('ต้องใช้สิทธิ์ Pro ที่ยังมีอายุ',403);
 const chapter=catalog.find(x=>x.id===(post?b.lesson:u.searchParams.get('lesson')));
 if(!chapter)deny('ไม่พบบทเรียน',404);
 if(path==='/api/lesson'&&!post){const {answer,...lesson}=chapter;return response({...lesson,terms:chapter.ids.map(id=>terms[id])})}
 if(path==='/api/check'&&post){if(!chapter.ids.includes(b.answer))deny('เลือกคำตอบ',400);const correct=b.answer===chapter.answer;if(correct)await sql('INSERT INTO progress(uid,lesson,updated) VALUES(?,?,?) ON CONFLICT(uid,lesson) DO UPDATE SET updated=excluded.updated',uid,chapter.id,now).run();return response({correct,explanation:terms[correct?chapter.answer:b.answer].desc})}
 deny('Not found',404);
}
const worker={async fetch(req,env){try{const p=new URL(req.url).pathname;if(p.startsWith('/api/'))return await api(req,env);if(p==='/'&&req.method==='GET')return new Response(html,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','referrer-policy':'same-origin','x-content-type-options':'nosniff'}});return new Response('Not found',{status:404})}catch(e){return response({error:e.status?e.message:'ระบบสมาชิกไม่พร้อมชั่วคราว กรุณาลองใหม่'},e.status||500)}}};
export default worker;
