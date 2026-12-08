import {motions as legacy,pose as legacyPose,transforms} from './motion-v3.js';
import {boneNames} from './rig.js';
import {clamp,identity} from './math.js';
const radians=d=>d*Math.PI/180;
const extra={
  run:['Run cycle','วิ่ง','跑步','pǎobù',.90,'สังเกตการแกว่งแขนสลับกับขาในช่วงก้าว'],
  plank:['Forearm plank','แพลงก์','平板支撑','píngbǎn zhīchēng',3.2,'สังเกตแนวไหล่ สะโพก และเข่าที่คงตำแหน่ง'],
  situp:['Curl-up','ซิตอัปแบบงอลำตัว','卷腹','juǎnfù',3.2,'สังเกตการงอลำตัวและตำแหน่งเข่าขณะยกลำตัว'],
  pullup:['Pull-up','ดึงข้อ','引体向上','yǐntǐ xiàngshàng',3.2,'รอบการดึงตัวแสดงการงอศอกและหุบข้อไหล่ โดยไม่มีแบบจำลองบาร์'],
  kick:['Front kick','เตะขาไปด้านหน้า','前踢腿','qián tī tuǐ',2.15,'ยกต้นขา เหยียดเข่า แล้วพับขากลับ'],
  boxing:['Boxing jab','ชกมวยสลับแขน','交替出拳','jiāotì chūquán',1.65,'สังเกตการเหยียดศอกของแขนที่ชก'],
  dance:['Side-step dance','เต้นก้าวข้าง','侧步舞','cèbù wǔ',2.25,'ถ่ายน้ำหนักจากข้างหนึ่งไปอีกข้าง พร้อมสลับท่าแขน'],
  bench:['Bench press','เบนช์เพรส','卧推','wòtuī',3,'ช่วงดันขึ้นแสดงการเหยียดข้อศอกและหุบแขนแนวราบโดยประมาณ'],
  deadlift:['Hip hinge / deadlift','เดดลิฟต์','硬拉','yìnglā',3.6,'ดูการเหยียดสะโพกเมื่อกลับมายืนตรง'],
  press:['Shoulder press','ดันแขนเหนือศีรษะ','肩上推举','jiānshàng tuījǔ',3,'ช่วงดันแขนขึ้นใช้การยกไหล่ร่วมกับเหยียดศอก'],
  neck:['Neck rotation','หมุนคอ','颈部旋转','jǐngbù xuánzhuǎn',4.0,'มองตามการหมุนศีรษะไปทางซ้ายและขวา'],
  tree:['Tree pose','โยคะท่าต้นไม้','树式','shùshì',4.3,'สังเกตการทรงตัวบนขาข้างเดียว'],
  sidebend:['Standing side stretch','ยืดลำตัวด้านข้าง','体侧伸展','tǐ cè shēnzhǎn',4.2,'กางแขนขึ้นแล้วเอียงลำตัวในระนาบหน้าผาก'],
  heelwalk:['Ankle dorsiflexion','กระดกข้อเท้า','踝背屈','huái bèiqū',2.4,'กระดกปลายเท้าเข้าหาหน้าแข้งโดยให้ขาข้างนั้นยกจากพื้นเล็กน้อย'],
  row:['Bent-over row','ดึงศอกไปด้านหลัง','俯身划船','fǔshēn huáchuán',3,'ช่วงดึงมีการเหยียดข้อไหล่และงอข้อศอก'],
  abduction:['Standing hip abduction','กางขาด้านข้าง','站立髋外展','zhànlì kuān wàizhǎn',3,'สังเกตการกางขาซ้ายออกโดยให้ลำตัวนิ่ง'],
  extension:['Knee extension','เหยียดเข่า','伸膝','shēn xī',2.6,'ต้นขางออยู่ด้านหน้า แล้วเหยียดข้อเข่าซ้าย'],
  hamcurl:['Standing hamstring curl','งอเข่าด้านหลัง','站姿屈膝','zhàn zī qū xī',2.8,'สังเกตส้นเท้าซ้ายยกไปด้านหลังตามการงอข้อเข่า'],
  reach:['Overhead reach','เอื้อมแขนเหนือศีรษะ','举臂伸展','jǔ bì shēnzhǎn',3.4,'สังเกตการยกแขนทั้งสองข้างและตำแหน่งลำตัว'],
  warrior:['Warrior II','โยคะท่านักรบสอง','战士二式','zhànshì èr shì',4.2,'สังเกตท่าถ่ายน้ำหนักและการกางแขน'],
  shrug:['Shoulder girdle drill','ฝึกยกแขนช่วงสั้น','肩部练习','jiānbù liànxí',2.0,'ยกแขนช่วงสั้นและลดลง เพื่อสำรวจกล้ามเนื้อรอบไหล่'],
};
const muscleSets={
  elbowFlex:[['biceps'],['triceps'],['brachialis','brachioradialis'],['deltoid']],elbowExtend:[['triceps'],['biceps','brachialis'],['anconeus'],['deltoid']],
  armPress:[['pectoralis','triceps'],['biceps','postdeltoid'],['deltoid'],['serratus','rectus']],
  overhead:[['deltoid','triceps'],['latissimus','biceps'],['trapezius','serratus'],['supraspinatus','infraspinatus']],
  shoulderOut:[['deltoid'],['latissimus','pectoralis'],['supraspinatus'],['serratus','trapezius']],
  kneeExtend:[['quadriceps'],['hamstrings'],[],['gluteus','erector']],kneeFlex:[['hamstrings'],['quadriceps'],['gastro'],['glutemed']],
  hipFlex:[['iliopsoas'],['gluteus'],['rectfem','sartorius'],['oblique','rectus']],hipExtend:[['gluteus'],['iliopsoas'],['hamstrings'],['erector','rectus']],
  hipOut:[['glutemed','glutemin'],['adductor'],['tfl'],['oblique']],calf:[['gastro','soleus'],['tibant'],['tibpost'],['glutemed']],
  toeUp:[['tibant'],['soleus','gastro'],['edl'],['glutemed']],curlUp:[['rectus'],['erector'],['oblique'],[]],
  backPull:[['latissimus','biceps'],['triceps','deltoid'],['brachialis','rhomboid'],['erector','rectus']],
  neck:[['scm'],[],['splenius'],['trapezius']],trunk:[['oblique'],[],['multifidus'],['erector','rectus']],
  static:[[],[],[],['rectus','oblique','erector','glutemed']], balance:[[],[],[],['glutemed','soleus','oblique']]
};
const groupFor={idle:'balance',jump:'kneeExtend',squat:'kneeExtend',lunge:'kneeExtend',walk:'hipFlex',run:'hipFlex',pushup:'armPress',sixseven:'elbowFlex',wave:'shoulderOut',flex:'elbowFlex',jack:'shoulderOut',curl:'elbowFlex',raise:'shoulderOut',knee:'hipFlex',twist:'trunk',calf:'calf',plank:'static',situp:'curlUp',pullup:'backPull',kick:'kneeExtend',boxing:'elbowExtend',dance:'hipOut',bench:'armPress',deadlift:'hipExtend',press:'overhead',neck:'neck',tree:'balance',sidebend:'trunk',heelwalk:'toeUp',row:'backPull',abduction:'hipOut',extension:'kneeExtend',hamcurl:'kneeFlex',reach:'shoulderOut',warrior:'balance',shrug:'shoulderOut'};
const focusFor={hipFlex:'ช่วงยกต้นขา',kneeExtend:'ช่วงเหยียดเข่า',elbowExtend:'ช่วงเหยียดศอก',elbowFlex:'ช่วงงอศอก',hipExtend:'ช่วงเหยียดสะโพก',shoulderOut:'ช่วงกางแขน',overhead:'ช่วงดันแขนขึ้น',armPress:'ช่วงดันออก',backPull:'ช่วงดึง',trunk:'ช่วงลำตัวเคลื่อน',neck:'ช่วงหมุนศีรษะ',balance:'ช่วงทรงตัว',static:'ช่วงค้างท่า',calf:'ช่วงยกส้นเท้า',toeUp:'ช่วงกระดกเท้า',hipOut:'ช่วงกางสะโพก',kneeFlex:'ช่วงงอเข่า',curlUp:'ช่วงงอลำตัว'};
export const roleColors={agonist:'#ff8066',antagonist:'#64a7ff',synergist:'#e9bd67',stabilizer:'#ae8cf6'};
const raw={...legacy};for(const [id,[en,th,zh,py,duration,tip]] of Object.entries(extra))raw[id]={en,th,zh,py,duration,tip};
export const motionLibrary=Object.fromEntries(Object.entries(raw).map(([id,entry])=>{
 const group=groupFor[id],groups=muscleSets[group];
 return [id,{...entry,id,phaseNote:focusFor[group],roles:Object.fromEntries(Object.keys(roleColors).map((k,i)=>[k,groups[i]]))}];
}));
const aliases={biceps:/biceps brachii|^biceps$/,triceps:/triceps brachii|^triceps$/,brachialis:/brachialis/,brachioradialis:/brachioradialis/,anconeus:/anconeus/,pectoralis:/pectoralis major|^pectoralis$/,deltoid:/deltoid/,postdeltoid:/posterior deltoid/,serratus:/serratus anterior/,supraspinatus:/supraspinatus/,infraspinatus:/infraspinatus/,trapezius:/trapezius/,latissimus:/latissimus/,quadriceps:/quadriceps|rectus femoris|vastus/,hamstrings:/hamstring|biceps femoris|semitendinosus|semimembranosus/,gastro:/gastrocnemius|^gastro$/,soleus:/soleus/,tibant:/tibialis anterior|^tibant$/,tibpost:/tibialis posterior/,gluteus:/gluteus maximus|^gluteus$/,glutemed:/gluteus medius|^glutemed$/,glutemin:/gluteus minimus/,iliopsoas:/iliopsoas|iliacus|psoas major/,rectfem:/rectus femoris/,sartorius:/sartorius/,oblique:/oblique (?:muscle )?(?:of |abdom)|abdominal oblique|internal oblique|external oblique|^oblique$/,rectus:/rectus abdominis|^rectus$/,erector:/erector spinae|longissimus|iliocostalis|^erector$/,adductor:/adductor (?:magnus|brevis|longus)|^adductor$/,tfl:/tensor fascia/,edl:/extensor digitorum longus/,scm:/sternocleidomastoid|^scm$/,splenius:/splenius/,rhomboid:/rhomboid/,multifidus:/multifidus/};
export function roleFor(entry,motion){
  if(entry.system!=='muscular'||!motionLibrary[motion])return null;
  const text=(entry.name+' '+entry.id).toLowerCase().replace(/[_-]+/g,' ');
  for(const [role,terms] of Object.entries(motionLibrary[motion].roles))for(const id of terms)if(entry.termId===id||aliases[id]?.test(text))return role;
  return null;
}
function extraPose(id,t){
 const duration=motionLibrary[id].duration,a=2*Math.PI*t/duration,s=Math.sin(a),c=Math.cos(a),q=(1-c)*.5,r={},move=[0,0,0];
 const set=(k,x=0,y=0,z=0)=>r[k]=[radians(x),radians(y),radians(z)];
 for(const side of ['L','R']){
   const sign=side==='L'?1:-1,v=s*sign;
   switch(id){
    case 'run': set(side+'leg',-9+42*v);set(side+'shin',18+69*Math.max(0,-v));set(side+'foot',8-22*v);set(side+'arm',-50*v);set(side+'fore',-74+18*v);move[1]=.025*Math.cos(2*a);break;
    case 'plank':set('root',86);move[1]=-.36;set(side+'arm',-83,0,sign*5);set(side+'fore',-89);set(side+'foot',-69);set('neck',-9);break;
    case 'situp':set('root',-78);move[1]=-.403;set('spine',33*q);set('neck',9*q);set(side+'leg',-54);set(side+'shin',86);set(side+'foot',-16);set(side+'arm',-26-22*q,0,sign*12);set(side+'fore',-86);break;
    case 'pullup':set(side+'arm',-12,0,sign*(151-75*q));set(side+'fore',-10-83*q,0,sign*27*q);set(side+'shin',15+11*q);move[1]=.15*q;break;
    case 'kick':if(side==='L'){set('Lleg',-67*q);set('Lshin',81*q*(1-Math.pow(q,3)));set('Lfoot',12*q);}set(side+'arm',-36,0,sign*10);set(side+'fore',-75);break;
    case 'boxing':{const f=(v+1)/2;set(side+'arm',-44-44*f,sign*9*f,sign*14);set(side+'fore',-98+90*f);set(side+'leg',-7-sign*9);set(side+'shin',17);set('spine',5,13*s);move[1]=-.015;}break;
    case 'dance':set(side+'leg',-9+8*v,sign*6,sign*(7+9*Math.max(0,v)));set(side+'shin',15+18*Math.max(0,v));set(side+'arm',-10+25*v,sign*18,sign*(22+18*Math.max(0,-v)));set(side+'fore',-62+20*v);set('spine',0,12*s,-4*s);move[0]=.035*s;move[1]=.009*Math.cos(2*a);break;
    case 'bench':set('root',-90);move[1]=-.26;set(side+'arm',-55-36*q,0,sign*(50-41*q));set(side+'fore',-88+82*q);set(side+'leg',-40);set(side+'shin',86);break;
    case 'deadlift':set('spine',34*q);set(side+'arm',-32*q);set(side+'leg',-48*q);set(side+'shin',58*q);set(side+'foot',-10*q);move[1]=-.077*q;break;
    case 'press':set(side+'arm',-10,0,sign*(72+77*q));set(side+'fore',-20,0,sign*(76-70*q));break;
    case 'neck':set('neck',0,23*s);set('head',0,12*s);break;
    case 'tree':set('Lleg',-28-4*q,15,27);set('Lshin',107);set('Lfoot',-15);set(side+'arm',-29,0,sign*34);set(side+'fore',-48,0,-sign*35);move[0]=-.031;break;
    case 'sidebend':set('spine',0,0,18*s);set(side+'arm',-8,0,sign*(35+105*Math.max(0,sign*s)));break;
    case 'heelwalk':set('Lleg',-19);set('Lshin',16);set('Lfoot',-22*q);break;
    case 'row':set('spine',30);set(side+'leg',-18);set(side+'shin',27);set(side+'arm',-36+47*q);set(side+'fore',-7-84*q);move[1]=-.027;break;
    case 'abduction':set('Lleg',-2,0,35*q);set('spine',0,0,-3*q);break;
    case 'extension':set('Lleg',-67);set('Lshin',77-75*q);set('Lfoot',-4);break;
    case 'hamcurl':set('Lshin',85*q);set('Lfoot',-4*q);break;
    case 'reach':set(side+'arm',-12*q,0,sign*(8+133*q));set(side+'fore',-9*q);break;
    case 'warrior':set(side+'arm',0,0,sign*(83+2*q));set('Lleg',-31,12,24);set('Lshin',52);set('Lfoot',-16);set('Rleg',4,0,-20);set('head',0,26);move[1]=-.039;break;
    case 'shrug':set(side+'arm',0,0,sign*(8+15*q));set(side+'fore',-5*q);break;
   }
 }
 return {r,move,phase:(t%duration)/duration};
}
function plantFoot(p,anchors,s){
 const hip=anchors[s+'leg'], knee=anchors[s+'shin'], foot=anchors[s+'foot'];
 const l1=Math.hypot(knee[1]-hip[1],knee[2]-hip[2]),l2=Math.hypot(foot[1]-knee[1],foot[2]-knee[2]);
 const d=hip[1]+p.move[1]-foot[1],f=foot[2]-hip[2]-p.move[2];
 const kneeAngle=Math.acos(clamp((d*d+f*f-l1*l1-l2*l2)/(2*l1*l2),-1,1));
 const thigh=Math.atan2(-f,d)-Math.atan2(l2*Math.sin(kneeAngle),l1+l2*Math.cos(kneeAngle));
 const restA=Math.atan2(hip[2]-knee[2],hip[1]-knee[1]),restB=Math.atan2(knee[2]-foot[2],knee[1]-foot[1]);
 const a=thigh-restA,b=kneeAngle-(restB-restA);
 p.r[s+'leg']=[a,0,0];p.r[s+'shin']=[b,0,0];p.r[s+'foot']=[-a-b,0,0];
}
export function getPose(id,time,anchors){
 if(!id||id==='rest'||!motionLibrary[id])return {r:{},move:[0,0,0],phase:0};
 const pose=extra[id]?extraPose(id,time):legacyPose(id,time);
 if(!extra[id])pose.move=pose.move.map(v=>v/8.55);
 if(id==='squat'||id==='deadlift')for(const side of ['L','R'])plantFoot(pose,anchors,side);
 return pose;
}
export function skinMatrices(pose,anchors){const mats=transforms(pose,anchors),flat=new Float32Array(boneNames.length*16);for(let i=0;i<boneNames.length;i++)flat.set(mats[boneNames[i]]||identity(),i*16);return {flat,mats};}
export function blendPose(previous,next,t){
 const mix=(a,b)=>a.map((v,i)=>v+(b[i]-v)*t),zero=[0,0,0],keys=new Set([...Object.keys(previous.r),...Object.keys(next.r)]),r={};
 for(const key of keys)r[key]=mix(previous.r[key]||zero,next.r[key]||zero);
 return {r,move:mix(previous.move,next.move),phase:next.phase};
}
