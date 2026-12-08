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
