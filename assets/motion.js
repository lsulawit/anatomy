// Educational pose demonstration; kinematic rotations, not a biomechanical simulation.
export const joints={root:[0,4.12,0],spine:[0,5.05,0],neck:[0,7.15,0],head:[0,7.60,0],
  Larm:[.79,6.65,0],Lfore:[1.10,5.37,0],Lhand:[1.35,4.39,0],Rarm:[-.79,6.65,0],Rfore:[-1.10,5.37,0],Rhand:[-1.35,4.39,0],
  Lleg:[.38,4.02,0],Lshin:[.40,2.12,0],Lfoot:[.40,.36,0],Rleg:[-.38,4.02,0],Rshin:[-.40,2.12,0],Rfoot:[-.40,.36,0]};
export const parents={root:null,spine:'root',neck:'spine',head:'neck',Larm:'spine',Lfore:'Larm',Lhand:'Lfore',Rarm:'spine',Rfore:'Rarm',Rhand:'Rfore',Lleg:'root',Lshin:'Lleg',Lfoot:'Lshin',Rleg:'root',Rshin:'Rleg',Rfoot:'Rshin'};
export const motions={idle:{th:'ยืนผ่อนคลาย',zh:'放松站立',py:'fàngsōng zhànlì',en:'Idle',duration:3,icon:'◈',terms:['diaphragm','erector'],tip:'สังเกตการขยายทรวงอกและการรักษาท่าทาง'},jump:{th:'กระโดด',zh:'跳跃',py:'tiàoyuè',en:'Jump',duration:2.2,icon:'↟',terms:['quadriceps','gluteus','gastro','soleus'],tip:'ย่อเข่าก่อนส่งตัว เหยียดสะโพก เข่า และข้อเท้า แล้วงอเข่ารับแรง'},pushup:{th:'วิดพื้น',zh:'俯卧撑',py:'fǔwòchēng',en:'Push-up',duration:3,icon:'⇅',terms:['pectoralis','triceps','deltoid','rectus'],tip:'เหยียดและงอศอก โดยกล้ามอกและไตรเซปส์ช่วยดันลำตัว'},sixseven:{th:'ท่า 67',zh:'六七手势',py:'liù qī shǒushì',en:'67 emote',duration:1.8,icon:'✌',terms:['biceps','brachialis','deltoid'],tip:'จำลองท่า 67 แบบชูฝ่ามือสลับขึ้นลง ไม่ใช่การจำลองนิ้วมือโดยละเอียด'},squat:{th:'สควอต',zh:'深蹲',py:'shēndūn',en:'Squat',duration:3,icon:'↧',terms:['quadriceps','gluteus','hamstrings'],tip:'สะโพกและเข่างอขณะย่อตัว เหยียดกลับเมื่อยืน'},walk:{th:'เดิน',zh:'行走',py:'xíngzǒu',en:'Walk cycle',duration:1.3,icon:'➜',terms:['iliopsoas','gastro','hamstrings'],tip:'แขนและขาสลับข้าง ข้อสะโพกและเข่าทำงานเป็นจังหวะ'},wave:{th:'โบกมือ',zh:'挥手',py:'huīshǒu',en:'Wave',duration:2,icon:'✋',terms:['deltoid','biceps','foreflex'],tip:'ไหล่ยกแขนและศอกงอ มือส่ายจากข้อมือ'},flex:{th:'เบ่งกล้ามแขน',zh:'屈肘展示',py:'qūzhǒu zhǎnshì',en:'Double biceps',duration:2.6,icon:'◆',terms:['biceps','deltoid','brachialis'],tip:'กางหัวไหล่และงอข้อศอกเพื่อแสดงกล้ามเนื้อต้นแขน'}};
Object.assign(motions,{
 jack:{th:'กระโดดตบ',zh:'开合跳',py:'kāihé tiào',en:'Jumping jack',duration:1.7,icon:'✶',terms:['deltoid','glutemed','adductor','gastro'],tip:'กางแขนและขาพร้อมกันแล้วหุบกลับ สังเกตการกางข้อไหล่และสะโพก'},
 lunge:{th:'ลันจ์',zh:'弓步蹲',py:'gōngbù dūn',en:'Lunge',duration:3.2,icon:'↘',terms:['quadriceps','gluteus','hamstrings'],tip:'งอสะโพกและเข่าขาหน้า เหยียดกลับสู่ท่ายืน'},
 curl:{th:'งอแขน',zh:'肱二头肌弯举',py:'gōng èrtóujī wānjǔ',en:'Biceps curl',duration:2.8,icon:'↶',terms:['biceps','brachialis','brachioradialis'],tip:'ฝึกสังเกตการงอข้อศอก โดยต้นแขนคงตำแหน่ง'},
 raise:{th:'กางแขน',zh:'肩外展',py:'jiān wàizhǎn',en:'Lateral raise',duration:3.0,icon:'↔',terms:['deltoid','trapezius','serratus'],tip:'กางข้อไหล่ในระนาบด้านหน้า กล้ามเนื้อเดลทอยด์และกล้ามเนื้อสะบักทำงานร่วมกัน'},
 knee:{th:'ยกเข่า',zh:'抬膝',py:'tái xī',en:'High knee',duration:2.1,icon:'⇧',terms:['iliopsoas','rectfem','rectus'],tip:'งอสะโพกและเข่าสลับข้าง ฝึกสังเกตกล้ามเนื้องอสะโพก'},
 twist:{th:'บิดลำตัว',zh:'躯干旋转',py:'qūgàn xuánzhuǎn',en:'Trunk rotation',duration:3.1,icon:'⟳',terms:['oblique','multifidus','erector'],tip:'หมุนลำตัวอย่างช้า ๆ โดยไม่หมุนสะโพกตามมากเกินไป'},
 calf:{th:'เขย่งปลายเท้า',zh:'提踵',py:'tí zhǒng',en:'Calf raise',duration:2.6,icon:'↥',terms:['gastro','soleus','achilles'],tip:'เหยียดข้อเท้าลง ยกส้นขึ้นโดยกล้ามเนื้อน่องและเอ็นร้อยหวาย'}
});
const rad=d=>d*Math.PI/180;
export function pose(name,t){const m=motions[name]||motions.idle,p=((t/m.duration)%1+1)%1,a=p*2*Math.PI,s=Math.sin(a),q=(1-Math.cos(a))/2;let r={},move=[0,0,0];const set=(k,x=0,y=0,z=0)=>r[k]=[rad(x),rad(y),rad(z)];
if(name==='jump'){let bend=Math.pow(Math.max(0,Math.cos(a)),2),air=Math.pow(Math.max(0,-Math.cos(a)),.8);move[1]=.92*air-.48*bend;for(let side of ['L','R']){set(side+'leg',-24*bend);set(side+'shin',54*bend);set(side+'foot',-20*bend+12*air);set(side+'arm',-38*air+18*bend,0,side==='L'?12*air:-12*air);set(side+'fore',-28*bend)}set('spine',8*bend)}
else if(name==='pushup'){set('root',90);move=[0,-2.38-.73*q,0];for(let side of ['L','R']){set(side+'arm',-77+39*q,0,side==='L'?14:-14);set(side+'fore',-10-78*q);set(side+'hand',65-20*q);set(side+'foot',-66)}set('neck',-12)}
else if(name==='sixseven'){for(let side of ['L','R']){let sign=side==='L'?1:-1;set(side+'arm',-13+10*s*sign,0,sign*13);set(side+'fore',-88+24*s*sign,0,sign*7);set(side+'hand',-12,sign*18,0)}set('spine',0,0,3*s);set('head',0,8*s,0)}
else if(name==='squat'){move[1]=-.85*q;for(let side of ['L','R']){set(side+'leg',-42*q);set(side+'shin',86*q);set(side+'foot',-38*q);set(side+'arm',-65*q);set(side+'fore',-12*q)}set('spine',16*q)}
else if(name==='walk'){move[1]=.07*Math.sin(2*a);for(let side of ['L','R']){let k=side==='L'?s:-s;set(side+'leg',25*k);set(side+'shin',35*Math.max(0,-k));set(side+'arm',-23*k);set(side+'fore',-12-10*Math.max(0,k));set(side+'foot',-10*k)}set('spine',0,4*s,0)}
else if(name==='wave'){set('Rarm',-10,0,-65);set('Rfore',-65,0,-20);set('Rhand',0,0,28*s);set('head',0,-8,2)}
else if(name==='flex'){for(let side of ['L','R']){let k=side==='L'?1:-1;set(side+'arm',-7,0,k*(67+6*q));set(side+'fore',-35,0,k*80);set(side+'hand',-12)}set('spine',-3)}
else if(name==='jack'){let v=q;move[1]=.38*Math.abs(s);for(let side of ['L','R']){let k=side==='L'?1:-1;set(side+'arm',0,0,k*146*v);set(side+'fore',-8*v);set(side+'leg',0,0,k*23*v);set(side+'shin',16*Math.abs(s));set(side+'foot',-8*Math.abs(s));}}
else if(name==='lunge'){move=[0,-.62*q,.32*q];set('Lleg',-48*q);set('Lshin',75*q);set('Lfoot',-25*q);set('Rleg',32*q);set('Rshin',66*q);set('Rfoot',-47*q);set('spine',8*q);set('Larm',12*q);set('Rarm',-22*q)}
else if(name==='curl'){for(let side of ['L','R']){set(side+'fore',-125*q);set(side+'arm',-4*q);set(side+'hand',-5*q)}}
else if(name==='raise'){for(let side of ['L','R']){let k=side==='L'?1:-1;set(side+'arm',0,0,k*78*q);set(side+'fore',-12*q)}}
else if(name==='knee'){for(let side of ['L','R']){let v=Math.max(0,side==='L'?s:-s);set(side+'leg',-85*v);set(side+'shin',96*v);set(side+'foot',-8*v);set(side+'arm',20*v);set(side+'fore',-32*v)}}
else if(name==='twist'){set('spine',0,28*s);set('neck',0,9*s);for(let side of ['L','R']){set(side+'arm',-22,0,side==='L'?25:-25);set(side+'fore',-75)}}
else if(name==='calf'){move[1]=.19*q;for(let side of ['L','R']){set(side+'foot',-26*q);set(side+'shin',3*q)}}
else {set('spine',.7*s);set('neck',-.5*s);move[1]=.015*s;}
return {r,move,phase:p};}
export const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export function multiply(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
const tr=p=>{let m=identity();m.set(p,12);return m};
function rot([x,y,z]){let a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);return multiply(multiply(new Float32Array([1,0,0,0,0,a,b,0,0,-b,a,0,0,0,0,1]),new Float32Array([c,0,-d,0,0,1,0,0,d,0,c,0,0,0,0,1])),new Float32Array([e,f,0,0,-f,e,0,0,0,0,1,0,0,0,0,1]));}
export function transforms(p,anchors=joints){const m={};for(let k of Object.keys(parents)){let pivot=anchors[k],local=multiply(multiply(tr(pivot),rot(p.r[k]||[0,0,0])),tr(pivot.map(v=>-v)));m[k]=multiply(parents[k]?m[parents[k]]:tr(p.move),local)}return m;}
export function apply(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
export function region(p,id='',anchors=joints){let [x,y]=p,side=x>=0?'L':'R',ax=Math.abs(x),arm=anchors[side+'arm'],fore=anchors[side+'fore'],hand=anchors[side+'hand'];if(y>anchors.neck[1])return y>anchors.head[1]?'head':'neck';let armCut=Math.max(.68,Math.abs(arm[0])*.83);if(ax>armCut&&y<arm[1]+.15&&y>hand[1]-.7){return side+(y<hand[1]?'hand':y<fore[1]?'fore':'arm')}if(y<anchors.root[1]-.2)return side+(y<anchors[side+'foot'][1]+.15?'foot':y<anchors[side+'shin'][1]?'shin':'leg');return y>anchors.spine[1]?'spine':'root';}
