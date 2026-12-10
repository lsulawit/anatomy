import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import handler from '../../api/member.mjs';

const db=new DatabaseSync(':memory:');
for(const file of ['0000_members','0001_google'])db.exec(readFileSync(new URL('../drizzle/'+file+'.sql',import.meta.url),'utf8'));
Object.assign(process.env,{CF_ACCOUNT_ID:'account',D1_DATABASE_ID:'sandbox',D1_API_TOKEN:'fixture',FIREBASE_PROJECT_ID:'lab',FIREBASE_API_KEY:'fixture',STORE_OWNER_EMAIL:'owner@example.test'});
delete process.env.STRIPE_SECRET_KEY;
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk=await crypto.subtle.exportKey('jwk',key.publicKey);
const now=Math.floor(Date.now()/1000);
const b64=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
async function sign(sub){
 const head=b64({alg:'RS256',kid:'test'}),payload=b64({iss:'https://securetoken.google.com/lab',aud:'lab',sub,email:sub+'@example.test',email_verified:true,iat:now,auth_time:now,exp:now+600,firebase:{sign_in_provider:'google.com'}});
 const text=head+'.'+payload;
 return text+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,Buffer.from(text))).toString('base64url');
}
let unavailable=false;
globalThis.fetch=async(url,init)=>{
 if(url.includes('googleapis.com/service_accounts'))return Response.json({keys:[{...jwk,kid:'test'}]});
 if(url.includes('accounts:lookup')){
  const sub=JSON.parse(Buffer.from(JSON.parse(init.body).idToken.split('.')[1],'base64url')).sub;
  return Response.json({users:[{localId:sub,createdAt:String(now*1000)}]});
 }
 assert.ok(url.startsWith('https://api.cloudflare.com/'));
 assert.equal(init.headers.Authorization,'Bearer fixture');
 if(unavailable)return Response.json({success:false},{status:403});
 const {sql,params}=JSON.parse(init.body),stmt=db.prepare(sql);
 const results=stmt.all(...params);
 return Response.json({success:true,result:[{success:true,results,meta:{changes:db.prepare('SELECT changes() n').get().n}}]});
};
async function request(route,token,body){
 const req={method:body?'POST':'GET',headers:{host:'example.test',origin:'https://example.test',authorization:token?'Bearer '+token:undefined},query:{route},body};
 const res={setHeader(){},status(s){this.code=s;return this},json(value){return {status:this.code,data:value}}};
 return handler(req,res);
}
const student=await sign('student'),admin=await sign('owner');
const first=await request('plans',student);
assert.equal(first.status,200);assert.equal(first.data.tier,'pro');assert.equal(first.data.trialUntil,(now+3*86400)*1000);
assert.deepEqual((await request('plans',await sign('student'))).data,first.data);
assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,1);
assert.equal((await request('plan-lesson',student,{id:'eye',tier:'premium'})).status,403);
assert.equal((await request('plan-lesson',student,{id:'shoulder',answer:'scapula'})).data.correct,true);
assert.deepEqual((await request('plans',student)).data.completed,['shoulder']);
assert.equal((await request('plan-admin',student,{action:'search'})).status,403);
const uid='firebase/lab/student';
db.prepare('UPDATE member_access SET trial_end=? WHERE uid=?').run(now-1,uid);
assert.equal((await request('plans',student)).data.tier,'free');
assert.equal((await request('plan-structure',student,{id:'pectoralis',tier:'pro'})).status,403);
db.prepare('UPDATE members SET until_ts=? WHERE uid=?').run(now+86400,uid);
assert.equal((await request('plans',student)).data.tier,'pro');
assert.equal((await request('plan-admin',admin,{action:'grant',uid,tier:'premium',until:now+600,suspended:false})).status,200);
assert.ok((await request('plan-clinical',student,{})).data.cases.length>0);
assert.equal((await request('plan-admin',admin,{action:'policy',days:7})).status,200);
assert.equal((await request('plans',await sign('new'))).data.trialUntil,(now+7*86400)*1000);
assert.equal((await request('plans',student)).data.trialUntil,(now-1)*1000);
assert.equal((await request('plan-admin',admin,{action:'grant',uid,tier:'free',until:0,suspended:true})).status,200);
assert.equal((await request('plans',student)).status,403);
assert.equal((await request('plans')).data.tier,'free');
assert.equal((await request('plans','invalid')).status,401);
assert.equal((await request('order?x',admin,{})).status,404);
unavailable=true;
assert.equal((await request('plans',admin)).status,503);
console.log('PASS Vercel handler, verified UID, D1 REST fixture, trial persistence, paid rights, admin, clinical, progress, failure states');
const {validSignature,applyCheckoutEvent}=await import('../../api/stripe-event.mjs');
const {createHmac}=await import('node:crypto');
const raw=Buffer.from('test body');
const sig='t='+now+',v1='+createHmac('sha256','fixture').update(now+'.').update(raw).digest('hex');
assert.ok(validSignature(raw,sig,'fixture',now));
assert.equal(validSignature(Buffer.from('different body'),sig,'fixture',now),false);
assert.equal(validSignature(raw,sig,'fixture',now+301),false);
const ledger={prepare:sql=>({bind:(...params)=>({first:()=>db.prepare(sql).get(...params),run:()=>db.prepare(sql).run(...params)})})};
db.prepare('INSERT INTO checkout_orders(session,uid,choice,currency,amount,created,updated) VALUES(?,?,?,?,?,?,?)').run('session_fixture',uid,'pro_month','thb',100,now,now);
const event={type:'checkout.session.completed',created:now,data:{object:{object:'checkout.session',id:'session_fixture',mode:'subscription',subscription:'sub_fixture',payment_status:'paid'}}};
await applyCheckoutEvent(event,ledger);await applyCheckoutEvent(event,ledger);
await applyCheckoutEvent({...event,type:'checkout.session.expired'},ledger);
assert.equal(db.prepare('SELECT state FROM checkout_orders WHERE session=?').get('session_fixture').state,'confirmed');
console.log('PASS signed webhook fixture, timestamp, duplicate and out-of-order settlement');

unavailable=false;
const originalFetch=globalThis.fetch;
Object.assign(process.env,{STRIPE_SECRET_KEY:'sk_test_fixture',STRIPE_PRICE_PRO_MONTH:'price_fixture'});
let paid=false,refunded=false;
globalThis.fetch=async(url,init)=>{
 if(!url.startsWith('https://api.stripe.com/'))return originalFetch(url,init);
 const path=new URL(url).pathname;
 if(path.startsWith('/v1/prices/'))return Response.json({id:path.split('/').at(-1),active:true,unit_amount:9900,currency:'thb',recurring:{interval:'month',interval_count:1}});
 if(path==='/v1/subscriptions/search')return Response.json({data:paid?[{id:'sub1',customer:'cus1',status:'active',items:{data:[{price:{id:'price_fixture'}}]}}]:[]});
 if(path==='/v1/checkout/sessions')return Response.json({id:'checkout1',url:'https://checkout.stripe.test/session',created:now});
 if(path==='/v1/invoices')return Response.json({data:[{number:'test-invoice',created:now,status:'paid',amount_paid:9900,charge:{refunded},lines:{data:[{price:{id:'price_fixture'},amount:9900,period:{end:now+86400}}]}}]});
 throw Error('unexpected Stripe route');
};
const buyer=await sign('subscriber');
await request('plans',buyer);
db.prepare('UPDATE member_access SET trial_end=0 WHERE uid=?').run('firebase/lab/subscriber');
assert.equal((await request('plan-checkout',buyer,{choice:'pro_month',amount:1,tier:'premium'})).status,200);
assert.equal((await request('plans',buyer)).data.tier,'free');
assert.equal(db.prepare("SELECT amount FROM checkout_orders WHERE session='checkout1'").get().amount,9900);
paid=true;
assert.equal((await request('plans',buyer)).data.tier,'pro');
refunded=true;
assert.equal((await request('plans',buyer)).data.tier,'free');
paid=false;
assert.equal((await request('plan-admin',admin,{action:'catalog',choice:'pro_month',price:'price_new',promotion:'test',enabled:true})).status,200);
assert.equal((await request('plans')).data.promotions.pro_month,'test');
process.env.STRIPE_SECRET_KEY='sk_live_fixture';delete process.env.STRIPE_LIVE_APPROVED;
assert.equal((await request('plan-checkout',buyer,{choice:'pro_month'})).status,409);
console.log('PASS provider fixtures for checkout, price override, pending access, paid invoice, refund and live approval gate');
