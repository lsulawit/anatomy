"""Create a self-contained local schematic edition; no internet dependency."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m.group(1)).read_text()+'</style>',html)
html=re.sub(r'<script type="importmap">.*?</script>','',html)
html=re.sub(r'<link rel="icon"[^>]*>','',html)
parts=[]
for name in ['atlas','motion','model','viewer','hybrid','app']:
    s=(root/'assets'/f'{name}.js').read_text()
    if name=='hybrid':
        s=s.replace("this.engine=location.protocol==='file:'?'local':'auto';","this.engine='local';")
        s=s.replace("setEngine(x){this.engine=x;", "setEngine(x){this.engine='local';")
        s=s.replace("let {HDViewer}=await import('./hd.js');", "throw Error('Offline schematic edition');")
    s=re.sub(r"import\s*\{([^}]+)\}\s*from\s*'\./([\w]+)\.js';",lambda m:'const {'+re.sub(r'\s+as\s+',':',m.group(1))+'} = M.'+m.group(2)+';',s)
    exports=re.findall(r'\bexport\s+(?:const|function|class)\s+(\w+)',s)
    s=re.sub(r'\bexport\s+(?=const|function|class)','',s)
    parts.append(f'M.{name}=(()=>{{\n'+s+'\nreturn {'+','.join(exports)+'};\n})();')
html=html.replace('<script type="module" src="assets/app.js"></script>', '<script>const M={};\n'+'\n'.join(parts).replace('</script','<\\/script')+'\n</script>')
html=html.replace('<option value="auto">Auto · HD ตามระบบ</option><option value="detail">Écorché · กล้ามเนื้อ HD</option><option value="full">Open Anatomy · ร่างกาย</option>','').replace('HD ต้องเชื่อมต่ออินเทอร์เน็ต · Local ใช้ได้เมื่อโหลดไม่ได้','รุ่นออฟไลน์ · แผนผัง 3D เท่านั้น ไม่ใช่โมเดล HD').replace('ULTIMATE V3</span>','OFFLINE V3</span>')
(root/'offline.html').write_text(html)
