import {plans} from '../members/server/plans.mjs';
import worker from '../members/dist/server/index.js';
const deny=(message,status)=>{throw Object.assign(new Error(message),{status})};
// Firebase manages the Google popup, token refresh and sign-out. Verify its short-lived
// signed token per request. The stable project/subject tuple identifies the Google member.
let trustedKeys=null;
async function googleIdentity(token,project){
 const unauthorized=()=>deny('กรุณาเข้าสู่ระบบด้วย Google อีกครั้ง',401);
 if(!project||token.length>14000)return unauthorized();
 const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 let header,claims,sig,parts;try{parts=token.split('.');if(parts.length!==3)return unauthorized();header=JSON.parse(new TextDecoder().decode(decode(parts[0])));claims=JSON.parse(new TextDecoder().decode(decode(parts[1])));sig=decode(parts[2])}catch{return unauthorized()}
 const now=Math.floor(Date.now()/1000);
 if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.aud!==project||claims.iss!=='https://securetoken.google.com/'+project||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>128||typeof claims.email!=='string'||claims.email_verified!==true||claims.firebase?.sign_in_provider!=='google.com'||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+30||!Number.isFinite(claims.auth_time)||claims.auth_time>now+30)return unauthorized();
 if(!trustedKeys||trustedKeys.until<=now){const res=await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');if(!res.ok)deny('ตรวจบัญชี Google ไม่สำเร็จชั่วคราว',503);const json=await res.json();trustedKeys={keys:json.keys,until:now+Math.min(3600,Number(/max-age=(\d+)/i.exec(res.headers.get('cache-control')||'')?.[1]||300))}}
 const jwk=trustedKeys.keys.find(k=>k.kid===header.kid&&k.kty==='RSA');if(!jwk)return unauthorized();
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,sig,new TextEncoder().encode(parts[0]+'.'+parts[1])))return unauthorized();
 return {id:'firebase/'+project+'/'+claims.sub,email:claims.email};
}

function database(config, env){
 return {prepare:sql=>({bind:(...params)=>{
  async function run(){
   const url='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(env.CF_ACCOUNT_ID)+'/d1/database/'+encodeURIComponent(env.D1_DATABASE_ID)+'/query';
   const resp=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+env.D1_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({sql,params})});
   const data=await resp.json();
   if(!resp.ok||!data.success||!data.result?.[0]?.success)throw Error('Database request failed');
   return data.result[0];
  }
  return {run,all:run,first:async()=>sql==='SELECT project,api_key FROM google_config WHERE id=1'?{project:config.projectId,api_key:config.apiKey}:(await run()).results[0]||null};
 }})};
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 try{
 const route=req.query.route,env=process.env;
 const projectId=env.FIREBASE_PROJECT_ID?.trim(),apiKey=env.FIREBASE_API_KEY?.trim();
 const config=projectId&&apiKey?{projectId,apiKey,authDomain:projectId+'.firebaseapp.com'}:null;
 if(route==='google/config')return res.status(200).json(config);
 if(typeof route!=='string'||!['plans','plan-structure','plan-lesson','plan-checkout','plan-portal','home','register','order','cancel','check','admin/shop','admin/resolve','lesson'].includes(route.split('?')[0]))return res.status(404).json({error:'ไม่พบรายการ'});
 const origin='https://'+req.headers.host;
 if(req.method==='POST'&&req.headers.origin!==origin)return res.status(403).json({error:'คำขอไม่ถูกต้อง'});
 const token=req.headers.authorization;
 const user=token?await googleIdentity(token.startsWith('Bearer ')?token.slice(7):'',projectId):null;
 const dbReady=env.CF_ACCOUNT_ID&&env.D1_DATABASE_ID&&env.D1_API_TOKEN;
 if(['plans','plan-structure','plan-lesson','plan-checkout','plan-portal'].includes(route)){
  if(route!=='plans' && req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  return res.status(200).json(await plans({env,user,token,route,method:req.method,origin,body:req.body,db:dbReady?database(config,env):null}));
 }
 if(!config||!dbReady){
  if(route!=='home'||req.method!=='GET')return res.status(503).json({error:'ร้านกำลังเชื่อมระบบ Pro'});
  return res.status(200).json({authenticated:!!user,viaGoogle:!!user,googleEmail:user?.email,member:user?{email:user.email,pro:false}:null,atlasURL:'/',admin:false,orders:[],completed:[],chapters:[],offer:null});
 }
 const headers=new Headers();
 if(user){headers.set('Authorization',token);headers.set('oai-authenticated-user-id',user.id);headers.set('oai-authenticated-user-email',user.email)}
 for(const k of ['origin','content-type'])if(req.headers[k])headers.set(k,req.headers[k]);
 const body=req.method==='POST'?(typeof req.body==='string'?req.body:JSON.stringify(req.body)):undefined;
 const upstream=await worker.fetch(new Request(origin+'/api/'+route,{method:req.method,headers,body}),{DB:database(config,env),STORE_OWNER_EMAIL:env.STORE_OWNER_EMAIL});
 return res.status(upstream.status).json(await upstream.json());
 }catch(e){return res.status(e.status||503).json({error:e.status?e.message:'เชื่อมระบบสมาชิกไม่สำเร็จ'})}
}

