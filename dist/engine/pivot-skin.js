// Interpolate rotation around the common joint instead of averaging scaled axes.
import {boneNames} from './rig.js';
const palettes=new WeakMap();
export function palette(viewer){
 const pose=viewer.bones;if(!pose)return null;
 if(palettes.has(pose))return palettes.get(pose);
 const q=new Float32Array(boneNames.length*4),pivot=new Float32Array(boneNames.length*3);
 boneNames.forEach((name,i)=>{
  const m=pose.flat.subarray(16*i,16*i+16),trace=m[0]+m[5]+m[10],v=[0,0,0,0];
  if(trace>0){const t=2*Math.sqrt(1+trace);v[3]=t/4;v[0]=(m[6]-m[9])/t;v[1]=(m[8]-m[2])/t;v[2]=(m[1]-m[4])/t}
  else{const a=m[0]>m[5]&&m[0]>m[10]?0:m[5]>m[10]?1:2,b=(a+1)%3,c=(a+2)%3,t=2*Math.sqrt(1+m[a*5]-m[b*5]-m[c*5]);v[a]=t/4;v[b]=(m[a*4+b]+m[b*4+a])/t;v[c]=(m[a*4+c]+m[c*4+a])/t;v[3]=(m[b*4+c]-m[c*4+b])/t}
  q.set(v,i*4);pivot.set(viewer.anchors[name],i*3);
 });
 const flex=['R','L'].map(side=>{const a=boneNames.indexOf(side+'arm')*4,b=boneNames.indexOf(side+'fore')*4;const dot=q.subarray(a,a+4).reduce((v,n,i)=>v+n*q[b+i],0);return Math.max(0,1-dot*dot)});
 const p={q,flex,pivot,m:pose.flat,rigid:boneNames.map((_,i)=>pose.flat.subarray(i*16,i*16+16)),cache:new Map()};palettes.set(pose,p);return p;
}
export function jointMatrix(p,i,j,byte){
 if(byte===0||i===j)return p.rigid[i];
 if(byte===255)return p.rigid[j];
 const key=(i*16+j)*256+byte;if(p.cache.has(key))return p.cache.get(key);
 const a=p.q.subarray(i*4,i*4+4),b=p.q.subarray(j*4,j*4+4),w=byte/255,sign=a.reduce((s,x,k)=>s+x*b[k],0)<0?-1:1;
 const q=a.map((x,k)=>x*(1-w)+sign*b[k]*w),len=Math.hypot(...q);
 const [x,y,z,r]=q.map(n=>n/len),m=new Float32Array([1-2*(y*y+z*z),2*(x*y+r*z),2*(x*z-r*y),0,2*(x*y-r*z),1-2*(x*x+z*z),2*(y*z+r*x),0,2*(x*z+r*y),2*(y*z-r*x),1-2*(x*x+y*y),0,0,0,0,1]);
 const pivot=p.pivot.subarray(3*Math.max(i,j),3*Math.max(i,j)+3);
 for(let k=0;k<3;k++){
  const at=id=>p.m[id*16+12+k]+pivot.reduce((s,n,h)=>s+n*p.m[id*16+h*4+k],0);
  m[12+k]=at(i)*(1-w)+at(j)*w-pivot.reduce((s,n,h)=>s+n*m[h*4+k],0);
 }
 p.cache.set(key,m);return m;
}
