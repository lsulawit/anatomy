"""Generate exact, sided structure names for Écorché, annotated with a curriculum relation.

The geometry's upstream English is authoritative for part identity. A curriculum ID can
describe a parent group; relation='component' distinguishes group teaching text from this part.
"""
import json
from pathlib import Path
import re
import subprocess
from pypinyin import pinyin, Style

HERE=Path(__file__).resolve().parent
APP=HERE.parents[1]
NUMS="first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth".split()
HAN="一 二 三 四 五 六 七 八 九 十 十一 十二".split()
REGIONS={"head":"ศีรษะ","neck":"คอ","thorax":"ทรวงอก","abdomen":"ช่องท้องและเอว","pelvis":"เชิงกราน","arm":"รยางค์บนและไหล่","hand":"มือและข้อมือ","leg":"รยางค์ล่าง","foot":"เท้า"}
TISSUES={"bone":"กระดูก","cartilage":"กระดูกอ่อน","tooth":"ฟัน","eye":"เนื้อเยื่อลูกตา","muscle":"กล้ามเนื้อ","fascia":"พังผืด","tendon":"เอ็นกล้ามเนื้อ"}
CURATED = {}
for line in (HERE/"names.tsv").read_text().splitlines():
    if not line or line.startswith("#"): continue
    key,zh,th,*t=line.split("|")
    CURATED[key]=(zh,th,t[0] if t else None)
terms=json.loads(subprocess.check_output(["node","--input-type=module","-e","import {atlas} from './dist/data/terms.js'; console.log(JSON.stringify(atlas));"],cwd=APP,text=True))
BYNAME={t["en"].lower():t for t in terms}
BYID={t["id"]:t for t in terms}
def ordinal(raw):
    n=NUMS.index(raw)
    return HAN[n],n+1

def names(key):
    if key in CURATED:
        z,t,id=CURATED[key]; rel="component" if id else None
        if id and (BYID[id]["en"].lower()==key or BYID[id]["zh"]==z or key in ("frontalis","infraspinatus muscle","ethmoid")): rel="exact"
        return z,t,id,rel
    if key in BYNAME:
        t=BYNAME[key]
        return t["zh"],t["th"],t["id"],"exact"
    if key.endswith(" (2)"):
        z,t,id,rel=names(key[:-4]);return z+"（第二块）",t+" (ชิ้นที่ 2 ในชุดข้อมูล)",id,"component" if id else None
    d=re.fullmatch(r'(proximal|middle|distal) phalanx of (.+)',key)
    if d:
        depth,part=d.groups()
        level={"proximal":("近节","ต้น"),"middle":("中节","กลาง"),"distal":("远节","ปลาย")}[depth]
        digit={"index finger":("示指","นิ้วชี้"),"middle finger":("中指","นิ้วกลาง"),"ring finger":("环指","นิ้วนาง"),"little finger":("小指","นิ้วก้อยมือ"),"thumb":("拇指","นิ้วหัวแม่มือ"),
             "big toe":("拇趾","นิ้วหัวแม่เท้า"),"second toe":("第二趾","นิ้วเท้าที่ 2"),"third toe":("第三趾","นิ้วเท้าที่ 3"),"fourth toe":("第四趾","นิ้วเท้าที่ 4"),"little toe":("第五趾","นิ้วก้อยเท้า")}[part]
        foot="toe" in part
        return digit[0]+level[0]+("趾骨" if foot else "指骨"),"กระดูกปล้อง"+level[1]+"ของ"+digit[1],"footphalanges" if foot else "phalanges","component"
    d=re.fullmatch(r'(\w+) (rib|costal cartilage|metacarpal bone|metatarsal bone|lumbrical of foot|plantar interosseous of foot)',key)
    if d:
        ordinal_name,kind=d.groups();h,n=ordinal(ordinal_name)
        z,t,id={"rib":("肋","กระดูกซี่โครง","rib"),"costal cartilage":("肋软骨","กระดูกอ่อนซี่โครง",None),"metacarpal bone":("掌骨","กระดูกฝ่ามือ","metacarpal"),"metatarsal bone":("跖骨","กระดูกฝ่าเท้า","metatarsal"),"lumbrical of foot":("蚓状肌（足）","กล้ามเนื้อลัมบริคัลของเท้า",None),"plantar interosseous of foot":("足底骨间肌","กล้ามเนื้อระหว่างกระดูกด้านฝ่าเท้า",None)}[kind]
        return "第"+h+z,t+"ที่ "+str(n),id,"component" if id else None
    d=re.fullmatch(r'(intervertebral disk of )?(\w+) (cervical|thoracic|lumbar) vertebra',key)
    if d or key=="intervertebral disk of axis":
        disc,ordinal_name,level=d.groups() if d else (True,"second","cervical")
        zt={"cervical":("颈","คอ","C",7),"thoracic":("胸","อก","T",12),"lumbar":("腰","เอว","L",5)}
        z,t,c,maxn=zt[level];h,n=ordinal(ordinal_name)
        if not disc: return "第"+h+z+"椎","กระดูกสันหลังส่วน"+t+"ข้อที่ "+str(n),level,"component"
        other_level={"C":"T","T":"L","L":"S"}[c] if n==maxn else c
        nextn=1 if n==maxn else n+1
        oz={"C":"颈","T":"胸","L":"腰","S":"骶"}[other_level]
        return z+h+"与"+oz+HAN[nextn-1]+"之间的椎间盘","หมอนรองกระดูกระดับ "+c+str(n)+"–"+other_level+str(nextn),"intervertebraldisc","component"
    d=re.fullmatch(r'(upper|lower) (?:(central|lateral|first|second) )?secondary (incisor|molar|premolar|canine) tooth',key)
    if d:
        jaw,index,kind=d.groups()
        upper=jaw=="upper"
        qual,thq={None:("",""),"central":("中","กลาง"),"lateral":("侧","ข้าง"),"first":("第一","ซี่ที่ 1"),"second":("第二","ซี่ที่ 2")}[index]
        word,thai={"incisor":("切牙","ฟันตัด"),"molar":("磨牙","ฟันกราม"),"premolar":("前磨牙","ฟันกรามน้อย"),"canine":("尖牙","ฟันเขี้ยว")}[kind]
        return ("上颌" if upper else "下颌")+"恒"+qual+word,thai+"แท้"+thq+"ขากรรไกร"+("บน" if upper else "ล่าง"),None,None
    raise KeyError(key)

def chinese_pinyin(zh):
    # Some single-character pronunciations in running Mandarin differ in anatomical names.
    corrections={"椎":"zhuī","薄":"bó","髌":"bìn","长":"cháng","骨":"gǔ","枕":"zhěn","夹":"jiā","髂":"qià","腘":"guó","颏":"kē","孖":"zī","降":"jiàng","腭":"è","桡":"ráo","颈":"jǐng","跖":"zhí","跗":"fū","肱":"gōng","胫":"jìng","腓":"féi","肋":"lèi","颌":"hé","喙":"huì","舌":"shé","隅":"yú","旋":"xuán","耻":"chǐ","骰":"tóu","外":"wài","豌":"wān","侧":"cè","舟":"zhōu","股":"gǔ","角":"jiǎo","颧":"quán","颅":"lú","胛":"jiǎ","棘":"jí","胯":"kuà","纤":"xiān"}
    parts=[]
    for char in zh:
        if char in "（）": continue
        parts.append(corrections.get(char) or pinyin(char,style=Style.TONE,heteronym=False)[0][0])
    return " ".join(parts)

def localize(path):
    data=json.loads(path.read_text()); specimen=data["specimens"][0]
    missing=set()
    for part in specimen["parts"]:
        name=part["label"]; key=re.sub(r'\b(left|right)\b *','',name.lower()).strip()
        try: zh,th,topic,relation=names(key)
        except KeyError as e: missing.add(str(e));continue
        side=part["side"]
        prefix={"left":"左","right":"右","midline":""}[side]
        # Upstream classifies the single, bilateral auricular cartilage object as midline.
        if key=="external ear": prefix="双侧"
        suffix={"left":"ข้างซ้าย","right":"ข้างขวา","midline":""}[side]
        part.update(zh=prefix+zh,py=chinese_pinyin(prefix+zh),th=th+(" "+suffix if suffix else ""),langStatus="localized")
        if topic:
            part["termId"]=topic
            part["topicId"]=topic
            part["termRelation"]=relation
        typ=TISSUES[part["tissue"]]
        layer={"superficial muscles":"ชั้นตื้น","deep muscles":"ชั้นลึก","skeleton":""}[part["layer"]]
        if part["tissue"]!="muscle": layer=""
        part["desc"]="ชิ้น"+typ+layer+"ในแบบจำลอง Écorché บริเวณ"+REGIONS[part["region"]]
        if topic and relation=="exact": part["desc"]=BYID[topic]["desc"]
    if missing: raise ValueError(f"{len(missing)} unmatched: "+", ".join(sorted(missing)))
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")))
    print("Localized",len(specimen["parts"]),"part labels,",sum("termId" in p for p in specimen["parts"]),"linked to curriculum.")
if __name__=="__main__":
    localize(APP/"dist/models/ecorche/manifest.json")
