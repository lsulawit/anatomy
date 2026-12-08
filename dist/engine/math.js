// Column-major WebGL matrices. Anatomical coordinates are +L, +S, +A.
export const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
export const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
export const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
export const scale = (a,t) => [a[0]*t, a[1]*t, a[2]*t];
export const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export const unit = a => scale(a,1/(Math.hypot(...a)||1));
export const midpoint = (a,b) => scale(add(a,b),.5);
export const identity = () => new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export function multiply(a,b){
  const out=new Float32Array(16);
  for(let col=0;col<4;col++)for(let row=0;row<4;row++)
    out[4*col+row]=a[row]*b[4*col]+a[4+row]*b[4*col+1]+a[8+row]*b[4*col+2]+a[12+row]*b[4*col+3];
  return out;
}
export function perspective(fov,aspect,near,far){
  const t=1/Math.tan(fov*.5), inv=1/(near-far);
  return new Float32Array([t/aspect,0,0,0,0,t,0,0,0,0,(far+near)*inv,-1,0,0,2*far*near*inv,0]);
}
export function lookAt(eye,target){
  const z=unit(sub(eye,target)), x=unit(cross([0,1,0],z)), y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
export function transform(m,p,w=1){
  return [0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]*w);
}
export function composeTRS(t=[0,0,0],q=[0,0,0,1],s=[1,1,1]){
  const [x,y,z,w]=q, xx=x*x, yy=y*y, zz=z*z, xy=x*y, xz=x*z, yz=y*z, wx=w*x, wy=w*y, wz=w*z;
  return new Float32Array([(1-2*(yy+zz))*s[0],2*(xy+wz)*s[0],2*(xz-wy)*s[0],0,2*(xy-wz)*s[1],(1-2*(xx+zz))*s[1],2*(yz+wx)*s[1],0,2*(xz+wy)*s[2],2*(yz-wx)*s[2],(1-2*(xx+yy))*s[2],0,...t,1]);
}
export function projectPoint(m,p){
  const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];
  if(w<=0)return null;
  const q=transform(m,p);
  if(q[2]/w < -1 || q[2]/w > 1)return null;
  return [(1+q[0]/w)*50,(1-q[1]/w)*50];
}
