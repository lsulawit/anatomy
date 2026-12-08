// Local UI fixture. Fixed demo identities on loopback only. Never use as a production auth server.
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import app from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0000_members.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('../drizzle/0001_google.sql',import.meta.url),'utf8'));
const port=Number(process.env.PORT||4356),origin='http://127.0.0.1:'+port;
const demo=process.env.DEMO_ROLE||'guest';
const env={STORE_OWNER_EMAIL:'owner@example.test',DB:{prepare:q=>({bind:(...v)=>({first:()=>db.prepare(q).get(...v),all:()=>({results:db.prepare(q).all(...v)}),run:()=>({meta:db.prepare(q).run(...v)})})})}};
http.createServer(async(req,res)=>{try{const url=new URL(req.url,origin);const h=new Headers();for(const k of ['origin','content-type'])if(req.headers[k])h.set(k,req.headers[k]);if(['buyer','owner'].includes(demo)){h.set('oai-authenticated-user-id',demo);h.set('oai-authenticated-user-email',demo+'@example.test')}let chunks=[];for await(const c of req)chunks.push(c);const r=await app.fetch(new Request(url,{method:req.method,headers:h,body:req.method==='POST'?Buffer.concat(chunks):undefined}),env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch{res.writeHead(500);res.end()}}).listen(port,'127.0.0.1',()=>console.log(origin+' · '+demo+' demo'));
