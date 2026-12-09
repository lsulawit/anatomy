export function database(config, env){
 async function execute(payload){
   const url='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(env.CF_ACCOUNT_ID)+'/d1/database/'+encodeURIComponent(env.D1_DATABASE_ID)+'/query';
   const resp=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+env.D1_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const data=await resp.json();
   if(!resp.ok||!data.success||!Array.isArray(data.result)||!data.result.length||data.result.some(item=>!item.success))throw Error('Database request failed');
   return data.result;
  }
 return {prepare:sql=>({bind:(...params)=>{
  const run=async()=>(await execute({sql,params}))[0];
  return {run,all:run,first:async()=>sql==='SELECT project,api_key FROM google_config WHERE id=1'?{project:config.projectId,api_key:config.apiKey}:(await run()).results[0]||null};
 }})};
}
