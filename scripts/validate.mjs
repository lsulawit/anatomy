import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,stat,readdir,access} from 'node:fs/promises';
import {dirname,join,relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {atlas,systems,termForMesh} from '../dist/data/curriculum.js';
import {motionLibrary,getPose,skinMatrices} from '../dist/engine/motions.js';
import {landmarks} from '../dist/engine/rig.js';
const dist=resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
const readJSON=async path=>JSON.parse(await readFile(join(dist,path),'utf8'));
async function walk(dir) {
  const list=[];
  for(const e of await readdir(dir,{withFileTypes:true})) {
    const p=join(dir,e.name);
    if(e.isDirectory()) list.push(...await walk(p));else if(e.isFile()) list.push(p);
  }
  return list;
}
const files=await walk(dist);
for(const file of files.filter(f=>f.endsWith('.js'))) {
  const checked=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
  assert.equal(checked.status,0,checked.stderr);
  const code=await readFile(file,'utf8');
  const imports=/\b(?:from\s*|import\s*\(\s*|import\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
  for(const match of code.matchAll(imports)) await access(resolve(dirname(file),match[1]));
}
const html=await readFile(join(dist,'index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)=["'](\.?\/?(?:ui|engine|academy|study|data)\/[^"']+|\.\/manifest\.webmanifest)["']/g)) await access(resolve(dist,match[1]));
for(const f of ['models/OPEN-ANATOMY-ATTRIBUTION.md','models/OPEN-ANATOMY-LICENSE.md','models/ecorche/UPSTREAM-ATTRIBUTION.md','models/ecorche/CC-BY-SA-4.0.txt']) await access(join(dist,f));
assert.equal(systems.length,12);
assert.equal(new Set(atlas.map(t=>t.id)).size,atlas.length);
for(const t of atlas) for(const key of ['zh','py','th','en']) assert.ok(t[key]?.trim(),`${t.id} missing ${key}`);
const regions=new Set(),distributed=new Set();
const manifests=await Promise.all(['models/manifest.json','models/ecorche/manifest.json'].map(readJSON));
const specs=manifests.flatMap(m=>m.specimens);
let globalHigh=0,globalLow=0,totalParts=0;
for(const s of specs) {
  const byId=new Map(s.parts.map(p=>[p.id,p]));
  assert.equal(byId.size,s.parts.length,s.id+' duplicate mesh ids');
  assert.ok(s.license&&s.bounds[1][1]>s.bounds[0][1]);
  for(const part of s.parts) {
    assert.equal(part.kind,'mesh'); assert.ok(part.triangles>0); assert.ok(s.chunks.some(c=>c.id===part.chunk));
    if(s.id==='male'||s.id==='female') {const term=termForMesh(part.id);assert.ok(term&&term.zh&&term.py&&term.th&&term.en,`${s.id}/${part.id} missing term`);}
  }
  const lowIDs=new Set(), highIDs=new Set();let high=0,low=0;
  for(const chunk of s.chunks) for(const lod of ['low','high']) {
    regions.add(s.id+'/'+chunk.id);
    const rel=chunk[lod],full=join(dist,rel),raw=await readFile(full),data=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
    assert.ok(raw.length<24*1024*1024,`Oversize ${rel}`);assert.equal(raw.toString('ascii',0,4),'glTF');
    assert.equal(data.getUint32(4,true),2);assert.equal(data.getUint32(8,true),raw.length);distributed.add(rel);
    const jl=data.getUint32(12,true),g=JSON.parse(raw.toString('utf8',20,20+jl));const offset=28+jl;
    assert.equal(raw.toString('ascii',16,20),'JSON');assert.equal(data.getUint32(24+jl,true),0x004e4942);
    const checksums=chunk[lod+'Stats'];
    if(checksums) assert.equal(createHash('sha256').update(raw).digest('hex'),checksums.sha256,rel);
    function array(idx) {
      const a=g.accessors[idx],view=g.bufferViews[a.bufferView],type={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
      const n={VEC3:3,SCALAR:1}[a.type];assert.ok(type&&n);assert.ok(!view.byteStride||view.byteStride===n*type.BYTES_PER_ELEMENT);
      const start=offset+(view.byteOffset||0)+(a.byteOffset||0),length=a.count*n;
      assert.ok(start+length*type.BYTES_PER_ELEMENT<=raw.length);return new type(raw.buffer,raw.byteOffset+start,length);
    }
    let num=0;
    for(const node of g.nodes.filter(n=>n.mesh!==undefined)) {
      const part=byId.get(node.name);assert.ok(part,rel+' '+node.name);assert.equal(part.chunk,chunk.id);
      const seen=lod==='high'?highIDs:lowIDs;assert.ok(!seen.has(node.name));seen.add(node.name);
      const prim=g.meshes[node.mesh].primitives;assert.equal(prim.length,1);assert.equal(prim[0].mode??4,4);
      const p=array(prim[0].attributes.POSITION),n=array(prim[0].attributes.NORMAL),i=array(prim[0].indices);
      assert.equal(p.length,n.length);assert.ok(p.every(Number.isFinite));assert.ok(n.every(Number.isFinite));assert.ok(i.every(k=>k<p.length/3));
      assert.equal(i.length%3,0);num+=i.length/3;
      assert.equal(i.length/3,lod==='high'?part.triangles:part.trianglesLow);
    }
    if(lod==='high')high+=num;else low+=num;
  }
  assert.equal(lowIDs.size,byId.size);assert.equal(highIDs.size,byId.size);assert.ok(low<high);
  for(const j of s.joints||[]) assert.ok(!byId.has(j.id),'joint landmark incorrectly indexed as mesh');
  const a=landmarks(s,{origin:[0,s.bounds[0][1],0],height:s.bounds[1][1]-s.bounds[0][1]});
  for(const [id,clip] of Object.entries(motionLibrary)) {
    for(const phase of [0,.25,.5,.75,1]) {
      const matrices=skinMatrices(getPose(id,phase*clip.duration,a),a).flat;
      assert.ok(matrices.length&&matrices.every(Number.isFinite),`Bad pose: ${id} at ${phase}`);
    }
  }
  console.log(`${s.id}: ${byId.size} pickable mesh groups, ${high.toLocaleString('en')} High / ${low.toLocaleString('en')} Low triangles.`);
  totalParts+=byId.size;globalHigh+=high;globalLow+=low;
}
assert.equal(distributed.size,files.filter(f=>f.endsWith('.glb')).length,'Orphan or duplicate geometry files');
assert.ok(Object.keys(motionLibrary).length>=30);
const maxBytes=Math.max(...await Promise.all([...distributed].map(async p=>(await stat(join(dist,p))).size)));
console.log(`Validated ${specs.length} specimens, ${totalParts} selectable groups, ${regions.size} regional packs / ${distributed.size} GLBs, ${globalHigh} high & ${globalLow} low triangles; max file ${(maxBytes/1e6).toFixed(2)} MB. ${atlas.length} four-form entries, ${Object.keys(motionLibrary).length} motion clips.`);
