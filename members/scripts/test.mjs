import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import worker from '../dist/server/index.js';
const d=new DatabaseSync(':memory:');d.exec(readFileSync('drizzle/0000_members.sql','utf8'));
d.exec(readFileSync(new URL('../drizzle/0001_google.sql',import.meta.url),'utf8'));
const env={STORE_OWNER_EMAIL:"owner@example.test",DB:{prepare:query=>({bind:(...v)=>({first:()=>d.prepare(query).get(...v),all:()=>({results:d.prepare(query).all(...v)}),run:()=>({meta:d.prepare(query).run(...v)})})})}};
const origin='https://lab.test';async function hit(user,p,data,otherOrigin){const h={'content-type':'application/json',origin:otherOrigin||origin};if(user){h['oai-authenticated-user-id']=user;h['oai-authenticated-user-email']=user+'@example.test'}const res=await worker.fetch(new Request(origin+'/api/'+p,{headers:h,method:data?'POST':'GET',body:data?JSON.stringify(data):undefined}),env);return [res.status,await res.json()]}
assert.equal((await hit(null,'home'))[1].offer,null);assert.equal((await hit(null,'register',{}))[0],401);assert.equal((await hit('buyer','register',{},'https://foreign.test'))[0],403);
for(const u of ['buyer','other'])await hit(u,'register',{});
assert.equal((await hit('buyer','admin/shop'))[0],403);assert.equal((await hit('buyer','lesson?lesson=eye'))[0],403);
const offer={seller:'Test Store',contact:'test@example.test',payment:'TEST ONLY',policy:'Example only',price:250,days:30,enabled:true};
assert.equal((await hit('owner','admin/shop',offer))[0],200);
assert.equal((await hit('buyer','order',{...offer,price:1}))[0],409);
await hit('buyer','order',offer);await hit('buyer','order',offer);
let home=(await hit('buyer','home'))[1];assert.equal(home.orders.length,1);const id=home.orders[0].id;assert.equal((await hit('other','home'))[1].orders.length,0);await hit('other','cancel',{id});assert.equal((await hit('owner','admin/shop'))[1].orders.length,1);
await hit('owner','admin/resolve',{id,state:'confirmed'});let until=(await hit('buyer','home'))[1].member.until;assert.equal((await hit('owner','admin/resolve',{id,state:'confirmed'}))[1].changed,false);assert.equal((await hit('buyer','home'))[1].member.until,until);
assert.equal((await hit('buyer','lesson?lesson=eye'))[1].answer,undefined);assert.equal((await hit('buyer','check',{lesson:'eye',answer:'cornea'}))[1].correct,false);assert.equal((await hit('buyer','check',{lesson:'eye',answer:'retina'}))[1].correct,true);assert.deepEqual((await hit('buyer','home'))[1].completed,['eye']);
await hit('buyer','order',offer);const next=(await hit('buyer','home'))[1].orders[0];await hit('owner','admin/resolve',{id:next.id,state:'confirmed'});assert.equal((await hit('buyer','home'))[1].member.until,until+30*86400);
d.exec("UPDATE members SET until_ts=1 WHERE uid='buyer'");assert.equal((await hit('buyer','lesson?lesson=eye'))[0],403);
console.log('PASS membership lifecycle, request origin, access isolation, pricing snapshot, duplicate checkout, grant once, renewal, expiry and study progress.');
const cfg={project:'test-atlas',key:'AIza'+'z'.repeat(35)};
assert.equal((await hit('buyer','admin/google',cfg))[0],403);
assert.equal((await hit('owner','admin/google',cfg))[0],200);
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['verify','sign']);
const jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);jwk.kid='test';
globalThis.fetch=async()=>Response.json({keys:[jwk]});
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const now=Math.floor(Date.now()/1000);
async function mint(change={}){
 const claims={sub:'student',aud:cfg.project,iss:'https://securetoken.google.com/'+cfg.project,email:'buyer@example.test',email_verified:true,iat:now,auth_time:now,exp:now+300,firebase:{sign_in_provider:'google.com'},...change};
 const payload=enc({kid:'test',alg:'RS256'})+'.'+enc(claims);
 return payload+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(payload))).toString('base64url');
}
async function googleApi(token,path='home',native=false,post=false){
 const headers={authorization:'Bearer '+token,origin,'content-type':'application/json'};
 if(native){headers['oai-authenticated-user-id']='buyer';headers['oai-authenticated-user-email']='buyer@example.test'}
 return worker.fetch(new Request(origin+'/api/'+path,{headers,method:post?'POST':'GET',body:post?'{}':undefined}),env);
}
for(const bad of [{aud:'wrong'},{iss:'wrong'},{exp:now-1},{email_verified:false},{firebase:{sign_in_provider:'password'}}])assert.equal((await googleApi(await mint(bad))).status,401);
const token=await mint();assert.equal((await googleApi(token.slice(0,-7)+'AAAAAAA')).status,401);
assert.equal((await (await googleApi(token,'home',true)).json()).mayLink,true);
assert.equal((await googleApi(token,'link-google',true,true)).status,200);
assert.equal((await googleApi(token,'link-google',true,true)).status,200);
assert.deepEqual((await (await googleApi(token)).json()).completed,['eye']);
console.log('PASS Google config permissions, token signature and claims, member linking, retained progress');
