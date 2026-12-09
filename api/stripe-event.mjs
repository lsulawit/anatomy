import {createHmac,timingSafeEqual} from 'node:crypto';
import {database} from '../members/server/d1.mjs';

export const config={api:{bodyParser:false}};

export function validSignature(raw,header,secret,now=Math.floor(Date.now()/1000)){
  if(typeof header!=='string'||!secret)return false;
  const fields=header.split(',').map(p=>p.trim().split('='));
  const timestamp=fields.find(([name])=>name==='t')?.[1];
  if(!/^\d+$/.test(timestamp||'')||Math.abs(now-Number(timestamp))>300)return false;
  const digest=createHmac('sha256',secret).update(timestamp+'.').update(raw).digest();
  return fields.some(([name,hex])=>name==='v1'&&/^[\da-f]{64}$/i.test(hex)&&timingSafeEqual(digest,Buffer.from(hex,'hex')));
}

export async function applyCheckoutEvent(event,db){
  const session=event.data?.object;
  const state={
    'checkout.session.expired':'cancelled',
    'checkout.session.async_payment_failed':'failed',
    'checkout.session.completed':session?.payment_status==='paid'?'confirmed':'pending',
    'checkout.session.async_payment_succeeded':session?.payment_status==='paid'?'confirmed':'pending'
  }[event.type];
  if(!state||session?.object!=='checkout.session'||session.mode!=='subscription')return;
  const q=(sql,...params)=>db.prepare(sql).bind(...params);
  const order=await q('SELECT session FROM checkout_orders WHERE session=?',session.id).first();
  // Ignore events from other shops sharing the Stripe account.
  if(!order){
    if(session.metadata?.application==='lucky-anatomy')throw Error('order pending persistence');
    return;
  }
  await q("UPDATE checkout_orders SET state=?,subscription=COALESCE(?,subscription),updated=? WHERE session=? AND state='pending' AND updated<=?",state,session.subscription||null,event.created,session.id,event.created).run();
}

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).end();
  if(!process.env.STRIPE_WEBHOOK_SECRET)return res.status(503).end();
  try{
    let size=0;const chunks=[];
    for await(const chunk of req){
      const bytes=Buffer.from(chunk);size+=bytes.length;
      if(size>600000)return res.status(413).end();
      chunks.push(bytes);
    }
    const raw=Buffer.concat(chunks);
    if(!validSignature(raw,req.headers['stripe-signature'],process.env.STRIPE_WEBHOOK_SECRET))return res.status(400).end();
    const event=JSON.parse(raw);
    if(event.livemode!==(process.env.STRIPE_SECRET_KEY||'').startsWith('sk_live_'))return res.status(400).end();
    await applyCheckoutEvent(event,database(null,process.env));
    return res.status(200).end();
  }catch{
    console.error('checkout_event_processing_failed');
    return res.status(503).end();
  }
}
