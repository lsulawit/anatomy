import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {atlas,byId,systems} from '../assets/atlas.js';
import {anatomyShapes} from '../assets/model.js';
import {pose,transforms,apply,joints,region,motions} from '../assets/motion.js';
for(const f of readdirSync('assets').filter(f=>f.endsWith('.js')))execFileSync(process.execPath,['--check',`assets/${f}`]);
assert.equal(systems.length,12);assert.equal(atlas.length,254);assert.equal(new Set(atlas.map(x=>x.id)).size,atlas.length);assert.equal(Object.keys(motions).length,15);assert.equal(anatomyShapes.length,739);
for(const item of atlas)assert.ok(item.zh&&item.en&&item.py&&item.th&&item.desc);
for(const [name,m] of Object.entries(motions)){assert.ok(m.terms.every(t=>byId[t]),name);for(let i=0;i<=20;i++){let t=i*m.duration/20,mat=transforms(pose(name,t));for(let k of Object.keys(joints))assert.ok(apply(mat[k],joints[k]).every(Number.isFinite),name+' '+k);}}
assert.notDeepEqual(apply(transforms(pose('jump',0)).root,joints.root),apply(transforms(pose('jump',1.1)).root,joints.root));
assert.ok(Math.abs(apply(transforms(pose('pushup',0)).head,joints.head)[1]-1.74)<.2);
assert.equal(region([1.35,4.1,0]),'Lhand');
let html=readFileSync('index.html','utf8');for(let id of ['body','hdBody','engine','motionLab','emoteGrid','motionQuick','motionSpeed','pauseMotion','stopMotion','motionInfo','atlas','quiz','cards','timeline','angleGrid','layerSwitches','flashCard','cardSystem'])assert.ok(html.includes(`id="${id}"`),id);
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,'unique HTML IDs');
console.log(`PASS: ${atlas.length} terms, ${anatomyShapes.length} schematic pieces, ${Object.keys(motions).length} pose cycles, syntax and UI IDs`);
