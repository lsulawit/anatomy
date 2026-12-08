// Exercise the shipped worker's lifecycle and message protocol with the browser boundaries in memory.
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const scope='https://example.test/repository/';
const nativeFetch=globalThis.fetch;
class WorkerContext {static [Symbol.hasInstance](x){return x===globalThis;}}
globalThis.ServiceWorkerGlobalScope=WorkerContext;
globalThis.self=globalThis;
globalThis.registration={scope};
if(!globalThis.crypto) globalThis.crypto=webcrypto;
const handlers={},stores=new Map();
const key = input => typeof input==='string' ? input : input.url||String(input);
globalThis.addEventListener=(kind,fn)=>{handlers[kind]=fn;};
globalThis.clients={claim:async()=>{}};
class LocalCache {
  records=new Map();
  async match(uri){return this.records.get(key(uri))?.clone();}
  async put(uri,body){this.records.set(key(uri),body.clone());}
  async keys(){return [...this.records.keys()].map(url=>({url}));}
}
globalThis.caches={open:async name=>{if(!stores.has(name))stores.set(name,new LocalCache());return stores.get(name);},keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name)};
const hash=s=>createHash('sha256').update(s).digest('hex');
const sw=await readFile(new URL('../dist/sw.js',import.meta.url),'utf8');
const version=sw.match(/const RELEASE = '([0-9a-f]{24})'/)[1];
const payloads={'index.html':'<!doctype html><title>Offline test</title>','app.js':'export const present = true;','models/a.glb':'fixture A (cache mechanics only)','models/b.glb':'fixture B (cache mechanics only)'};
const files=Object.entries(payloads).map(([path,v])=>({path,sha256:hash(v),bytes:Buffer.byteLength(v),shell:!path.endsWith('.glb')}));
payloads['cache-index.json']=JSON.stringify({version,files,bytes:files.reduce((n,f)=>n+f.bytes,0)});payloads['sw.js']=sw;
let connected=true,corrupt=false,calls=0;
globalThis.fetch=async input=>{calls++;if(!connected)throw Error('offline');const url=key(input);assert.ok(url.startsWith(scope));const file=url.slice(scope.length);
 if(!(file in payloads))return new Response('missing',{status:404});
 return new Response(corrupt&&file==='models/b.glb'?'x'.repeat(Buffer.byteLength(payloads[file])):payloads[file]);};
await import('../dist/sw.js');
async function lifecycle(kind) {let task;handlers[kind]({waitUntil:p=>{task=p;}});await task;}
async function pageFetch(path){let task;handlers.fetch({request:new Request(scope+path),respondWith:p=>{task=p;}});assert.ok(task);return task;}
async function message(type){const log=[];let task;handlers.message({data:{type},ports:[{postMessage:v=>log.push(v)}],waitUntil:p=>{task=p;}});await task;return log;}
await lifecycle('install');assert.equal(stores.size,1);
const other='lucky-anatomy:/other-project/:test';await caches.open(other);await caches.open('lucky-anatomy:/repository/:stale');
await lifecycle('activate');assert.deepEqual([...stores.keys()].sort(),[other,'lucky-anatomy:/repository/:'+version].sort());
let status=(await message('CACHE_STATUS')).at(-1);assert.equal(status.completed,2);assert.equal(status.total,4);
connected=false;assert.equal(await (await pageFetch('')).text(),payloads['index.html']);assert.equal((await pageFetch('models/a.glb')).status,503);
connected=true;const previous=calls;const responses=await Promise.all([pageFetch('models/a.glb'),pageFetch('models/a.glb')]);assert.equal(calls-previous,1);assert.equal(await responses[0].text(),payloads['models/a.glb']);
corrupt=true;assert.equal((await message('DOWNLOAD_ALL')).at(-1).type,'OFFLINE_ERROR');status=(await message('CACHE_STATUS')).at(-1);assert.equal(status.completed,3);
corrupt=false;const resumed=await message('DOWNLOAD_ALL');assert.equal(resumed.at(-1).type,'OFFLINE_READY');assert.equal(resumed.at(-1).completed,4);
connected=false;assert.equal(await (await pageFetch('models/b.glb')).text(),payloads['models/b.glb']);assert.equal((await message('CACHE_STATUS')).at(-1).completed,4);
let intercepted=false;handlers.fetch({request:new Request('https://elsewhere.test/file'),respondWith:()=>{intercepted=true;}});assert.equal(intercepted,false);
globalThis.fetch=nativeFetch;
console.log('Worker protocol passed: subpath install, scope isolation, offline shell, on-demand fetch, coalescing, integrity failure, resumable download and offline model read.');
