// Rest-space landmark rig. Hard tissue follows a segment; soft tissue blends over joints.
import {clamp} from './math.js';
import {parents,joints as original,transforms,pose as oldPose} from './motion-v3.js';
export const boneNames=Object.keys(parents);
const index=Object.fromEntries(boneNames.map((id,i)=>[id,i]));
function classify(entry){
  const name=(entry.name+' '+entry.id).toLowerCase().replace(/[_-]+/g,' '), region=entry.region||'';
  if(/clavicl|scapul|rhomboid|trapezius|pectoralis minor/.test(name))return 'shoulderBase';
  if(/pectoralis|latissimus|serratus/.test(name))return 'shoulderSheet';
  if(/deltoid|teres major|teres minor|supraspinatus|infraspinatus|subscapularis|rotator cuff/.test(name))return 'shoulderCap';
  if(/cranial|skull|cranium|mandible|maxilla|temporal bone|frontal bone|orbital|occipital bone|salivary|sphenoid|parietal|zygomatic|masseter|buccinator|frontalis|temporalis|orbicularis|nasalis/.test(name))return 'head';
  if(/sternocleidomastoid|scalene|hyoid|thyroid cartilage|splenius|neck/.test(name))return 'neck';
  if(/cervical vertebra|atlas vertebra|axis vertebra/.test(name))return 'neck';
  if(/sacrum|coccyx|hip bone|pubis|ilium|ischium|pelvic girdle|pelvis/.test(name))return 'root';
  if(/glute|psoas|iliacus|piriform|quadratus femoris|obturator|tensor fasciae/.test(name))return 'hipMuscle';
  if(/(?:extensor|flexor) digitorum longus|(?:extensor|flexor) hallucis longus/.test(name))return 'lowerLeg';
  if(/wrist|carpal|phalange.*hand|hand|thumb|finger|thenar|lumbrical.*hand|metacarp/.test(name)||region==='hand')return 'hand';
  if(/calcane|tarsal|navicular|talus|cuneiform|cuboid|phalange.*foot|metatars|toe|hallucis|digitorum brevis|foot/.test(name)||region==='foot')return 'foot';
  if(/biceps brachii|triceps brachii|brachialis|coracobrach|humerus/.test(name))return 'upperArm';
  if(/forearm|brachiorad|radius\b|ulna\b|pronator|supinator|carpi|pollicis|anconeus|palmaris|digitorum superficialis|digitorum profundus|extensor digitorum\b/.test(name))return 'forearm';
  if(/femur\b|quadriceps|vastus|rectus femoris|sartorius|gracilis|semitend|semimembr|biceps femoris|adductor|pectineus|patella/.test(name))return 'thigh';
  if(/tibia|fibula|gastrocnemius|soleus|tibialis|peroneus|fibularis|popliteus|sural|plantaris|calcaneal tendon/.test(name))return 'lowerLeg';
  if(/rectus abdominis|oblique|abdominis|erector spinae|multifidus|intercostal|vertebr|rib\b|sternum/.test(name))return 'core';
  if(/arm|upperlimb|upper.limb/.test(region))return 'armChain';
  if(/leg|lowerlimb|lower.limb/.test(region))return 'legChain';
  if(region==='head')return 'head';if(region==='neck')return 'neck';
  if(['thorax','abdomen','pelvis','trunk','torso'].includes(region))return 'core';
  if(entry.system==='integument'||/whole/.test(region)||entry.system==='cardio'||entry.system==='nervous')return 'body';
  return 'core';
}
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function zone(value,center,blur){return smooth((value-center+blur)/(blur*2));}
const originalNormalized=Object.fromEntries(Object.entries(original).map(([k,p])=>[k,p.map(a=>a/8.55)]));
export function landmarks(specimen,normalize){
  const a=Object.fromEntries(Object.entries(originalNormalized).map(([k,p])=>[k,[...p]]));
  for(const entry of specimen.joints||[]){
    const name=entry.id.toLowerCase(),side=/_l\b|left/.test(name)?'L':/_r\b|right/.test(name)?'R':null;
    const key=Object.entries({shoulder:'arm',elbow:'fore',wrist:'hand',hip:'leg',knee:'shin',ankle:'foot'}).find(([n])=>name.includes(n))?.[1];
    if(side&&key&&entry.position)a[side+key]=entry.position.map((v,j)=>(v-normalize.origin[j])/normalize.height);
  }
  // When explicit joint landmarks are absent, estimate from actual long-bone bounding boxes.
  for(const side of ['L','R'])for(const [name,prox,dist] of [['humerus','arm','fore'],['radius','fore','hand'],['femur','leg','shin'],['tibia','shin','foot']]){
    const key=side+prox;if((specimen.joints||[]).length||name==='radius'&&a[key]===undefined)continue;
    const bone=(specimen.parts||[]).find(p=>p.system==='skeletal'&&p.label?.toLowerCase().replace(/\b(left|right|l|r)\b|[()_]/g,'').trim()===name&&p.bounds&&Math.sign((p.bounds[0][0]+p.bounds[1][0])*.5-normalize.origin[0])===(side==='L'?1:-1));
    if(!bone)continue;const b=bone.bounds.map(p=>p.map((v,j)=>(v-normalize.origin[j])/normalize.height));
    const outward=side==='L'?1:-1,span=b[1][0]-b[0][0],ax=(b[0][0]+b[1][0])/2,z=(b[0][2]+b[1][2])/2;
    a[key]=[ax-(name==='humerus'||name==='radius'?span*.22*outward:0),b[1][1]-(b[1][1]-b[0][1])*.055,z];
    a[side+dist]=[ax+(name==='humerus'||name==='radius'?span*.22*outward:0),b[0][1]+(b[1][1]-b[0][1])*.05,z];
  }
  return a;
}
// Returns packed [jointA, jointB, weightB, pad] as bytes. The two influences are normalized by the shader.
export function skinFor(positions,entry,anchors,shoulderWeights){
  const out=new Uint8Array(positions.length/3*4),kind=classify(entry), rigid=entry.system==='skeletal';
  const lr=/left|[_ .-]l$|^l[_ .-]/i.test(entry.name+' '+entry.id)?'L':/right|[_ .-]r$|^r[_ .-]/i.test(entry.name+' '+entry.id)?'R':null;
  const center=entry.center;
  const belly=entry.system==='muscular'&&/biceps brachii|brachialis/i.test(entry.name);
  for(let i=0,j=0;i<positions.length;i+=3,j+=4){
    const x=rigid?center[0]:positions[i],y=rigid?center[1]:positions[i+1];
    // Some source names have reversed laterality. Bind unilateral geometry to
    // the joint on its actual side, including the paired thenar meshes.
    const sideX = entry.bounds[0][0] * entry.bounds[1][0] > 0 ? center[0] : x;
    const s=Math.abs(sideX)>.001?(sideX>0?'L':'R'):(lr||'L'), ax=Math.abs(x), shoulder=anchors[s+'arm'],elbow=anchors[s+'fore'],hand=anchors[s+'hand'],hip=anchors[s+'leg'],knee=anchors[s+'shin'],ankle=anchors[s+'foot'];
    let k=kind,a='root',b='spine',w=0;
    if(shoulderWeights){
      const armWeight=shoulderWeights[j/4]/255;
      if(armWeight===1)k='armChain';
      else if(armWeight>0){k='shoulderBlend';a='spine';b=s+'arm';w=armWeight;}
      else if(y<hip[1]-.055)k='legChain';
      else if(y<hip[1]+.045){k='pelvicBlend';a=s+'leg';b='root';w=zone(y,hip[1]-.005,.05);}
      else k=y>anchors.neck[1]-.016?'headNeck':'core';
    }else if(k==='body'){
      const armAtY=Math.abs(shoulder[0])+(Math.abs(hand[0])-Math.abs(shoulder[0]))*clamp((shoulder[1]-y)/(shoulder[1]-hand[1]),0,1);
      if(y>anchors.neck[1]-.016)k='headNeck';
      else if(y<shoulder[1]+.025&&y>hand[1]-.12&&ax>armAtY-.026)k='armChain';
      else if(y<hip[1])k='legChain';else k='core';
    }
    if(k==='upperArm'||k==='forearm'||k==='hand'||k==='armChain'){
      if(rigid&&k!=='armChain'){a=b=s+({upperArm:'arm',forearm:'fore',hand:'hand'}[k]);}
      else if(y>elbow[1]-.028){a=s+'fore';b=s+'arm';w=zone(y,elbow[1],.027);}
      else{a=s+'hand';b=s+'fore';w=zone(y,hand[1],.020);}
    }else if(k==='thigh'||k==='lowerLeg'||k==='foot'||k==='legChain'){
      if(rigid&&k!=='legChain'){a=b=s+({thigh:'leg',lowerLeg:'shin',foot:'foot'}[k]);}
      else if(y>knee[1]-.030){a=s+'shin';b=s+'leg';w=zone(y,knee[1],.03);}
      else{a=s+'foot';b=s+'shin';w=zone(y,ankle[1],.022);}
    }else if(k==='shoulderCap'||k==='shoulderSheet'){
      a='spine';b=s+'arm';w=smooth((ax-Math.abs(shoulder[0])*(k==='shoulderCap'?.69:.64))/(Math.abs(shoulder[0])*.49));
    }else if(k==='hipMuscle'){a=s+'leg';b='root';w=zone(y,hip[1],.055);}
    else if(k==='head'){a=b='head';}
    else if(k==='neck'||k==='headNeck'){a='spine';b='neck';w=zone(y,anchors.neck[1],.025);if(y>anchors.head[1]-.013){a='neck';b='head';w=zone(y,anchors.head[1],.019);}}
    else if(k==='shoulderBase'){a=b='spine';}
    else if(k==='core'){a='root';b='spine';w=rigid?Number(y>anchors.spine[1]):zone(y,anchors.spine[1],.088);}
    out[j]=index[a];out[j+1]=index[b];out[j+2]=Math.round(255*w);
    if(belly){const t=clamp((y-entry.bounds[0][1])/Math.max(.001,entry.bounds[1][1]-entry.bounds[0][1]),0,1);out[j+3]=Math.round(255*Math.sin(Math.PI*t)**2);}
  }
  return out;
}
