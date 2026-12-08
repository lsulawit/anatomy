import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
writeFileSync('dist/server/index.js','const html='+JSON.stringify(read('worker/page.html').replace('__THAI_FONT__',readFileSync('fonts/anuphan.woff').toString('base64')))+';\n'+['terms','catalog','google','handlers'].map(n=>read('worker/'+n+'.js')).join('\n'));
