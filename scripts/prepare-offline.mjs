import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');
const template = await readFile(join(root,'scripts','sw-template.js'),'utf8');
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    if (entry.name.startsWith('.')) continue;
    const path = join(dir,entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.isFile()) files.push(relative(dist,path).split(sep).join('/'));
  }
  return files;
}
const digest = data => createHash('sha256').update(data).digest('hex');
const files = [];
for (const path of (await walk(dist)).sort()) {
  if (['cache-index.json','sw.js'].includes(path)) continue;
  const data = await readFile(join(dist,path));
  files.push({path, bytes:data.byteLength, sha256:digest(data), shell:!(/\.(glb|gltf|bin|ktx2)$/i.test(path))});
}
const version = digest(template + '\n' + JSON.stringify(files)).slice(0,24);
const index = {version,bytes:files.reduce((sum,f)=>sum+f.bytes,0),files};
const output = new Map([['cache-index.json',JSON.stringify(index,null,2)+'\n'],['sw.js',template.replace('__RELEASE__',version)]]);
for (const [file,contents] of output) {
  if (process.argv.includes('--check')) {
    if (await readFile(join(dist,file),'utf8') !== contents) throw Error(`Stale ${file}. Run npm run prepare:offline.`);
  } else await writeFile(join(dist,file),contents);
}
console.log(`Offline ${version}: ${files.filter(f=>f.shell).length} shell files; ${files.filter(f=>!f.shell).length} on-demand assets; ${(index.bytes/1e6).toFixed(2)} MB total.`);
