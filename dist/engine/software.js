// Software fallback for real GLB geometry. Each visible source triangle is projected and
// depth-tested. The same per-pixel structure ID buffer serves pointer picking.
import {skinFor} from './rig.js';
import {roleColors,roleFor} from './motions.js';
import {projectPoint} from './math.js';
const bytesToLinear=new Float32Array(256),film=new Uint8Array(4096);
for(let i=0;i<256;i++){const v=i/255;bytesToLinear[i]=v<.04045?v/12.92:((v+.055)/1.055)**2.4;}
for(let i=0;i<film.length;i++)film[i]=Math.round(255*(1-Math.exp(-1.68*i/1024))**(1/2.2));
const toByte=v=>film[Math.min(4095,Math.max(0,Math.round(v*1024)))];
const linearColor=hex=>{const s=(hex||'#b0aaaa').slice(1);return [0,2,4].map(i=>bytesToLinear[parseInt(s.slice(i,i+2),16)]);};
const roleTints=Object.fromEntries(Object.entries(roleColors).map(([k,v])=>[k,linearColor(v)]));const selectedTint=linearColor('#61d8ca');
export class SoftwareAtlas{
 constructor(canvas){
   this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});
   if(!this.ctx)throw Error('The browser could not create a graphics surface');
   this.surface=document.createElement('canvas');this.surfaceCtx=this.surface.getContext('2d',{alpha:true});this.passes=[];this.maxPixels=520000;this.software=true;
 }
 initializeTable(){this.passes=[];}updateTable(){}updateCommands(){}
 createBatch(parts,byId,anchors){
   const spans=[];
   for(const p of parts){const e=byId.get(p.name);if(!e)continue;const n=p.positions.length/3;
     const soft={...p,skin:skinFor(p.positions,e,anchors),base:linearColor(e.color),projected:new Float32Array(n*4),shaded:new Uint8Array(n*3)};
     spans.push({entry:e,count:p.indices.length,soft});
   }if(!spans.length)throw Error('No source triangles match the anatomical index');return {spans,count:spans.reduce((sum,s)=>sum+s.count,0)};
 }
 releaseBatch(){}dispose(){this.passes=[];this.surface.width=1;this.surface.height=1;}
 prepare(viewer,w,h,columns){
   this.ctx.clearRect(0,0,w,h);const viewWidth=Math.floor(w/columns),budget=viewer.playing?230000:this.maxPixels,shrink=Math.min(1,Math.sqrt(budget/(w*h)));
   const tw=Math.max(2,Math.round(viewWidth*shrink)),th=Math.max(2,Math.round(h*shrink));
   if(this.surface.width!==tw||this.surface.height!==th){this.surface.width=tw;this.surface.height=th;this.passes=[];}
 }
 draw(viewer,vp,eye,column,w,h){
   const width=this.surface.width,height=this.surface.height,length=width*height;
   let pass=this.passes[column];if(!pass||pass.depth.length!==length){const image=this.surfaceCtx.createImageData(width,height);pass={image,rgba:new Uint32Array(image.data.buffer),depth:new Float32Array(length),ids:new Uint16Array(length)};this.passes[column]=pass;}
   pass.depth.fill(0);pass.ids.fill(0);pass.rgba.fill(0);const clip=viewer.plane();const translucent=[];
   const direction=[eye[0]-viewer.target[0],eye[1]-viewer.target[1],eye[2]-viewer.target[2]],len=Math.hypot(...direction);for(let j=0;j<3;j++)direction[j]/=len;
   const drawSpan=(span,alpha)=>{this.projectMesh(span,viewer,vp,width,height,clip,direction);this.raster(span,alpha,pass,width,height,!!viewer.section);};
   for(const batch of viewer.loaded.values())for(const span of batch.spans){
     const e=span.entry;if(!viewer.visible(e))continue;const alpha=viewer.entryAlpha(e);if(alpha>=.996)drawSpan(span,1);else translucent.push([span,alpha]);
   }
   const dist=e=>(e.center[0]-eye[0])**2+(e.center[1]-eye[1])**2+(e.center[2]-eye[2])**2;
   translucent.sort((a,b)=>dist(b[0].entry)-dist(a[0].entry));for(const [span,alpha] of translucent)drawSpan(span,alpha);
   this.surfaceCtx.putImageData(pass.image,0,0);
   if(viewer.stage&&eye[1]>.012&&!viewer.isolated.size)this.drawStage(vp,column*w,w,h);
   this.ctx.drawImage(this.surface,column*w,0,w,h);
 }
 drawStage(vp,offset,w,h){
  const ctx=this.ctx;ctx.save();ctx.translate(offset,0);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  for(const [radius,opacity] of [[.183,.14],[.245,.40],[.253,.14]]){
    ctx.strokeStyle=`rgba(93,174,179,${opacity})`;ctx.lineWidth=.75;ctx.beginPath();for(let j=0;j<=112;j++){const angle=j*Math.PI/56,xy=projectPoint(vp,[radius*Math.cos(angle),-.004,radius*Math.sin(angle)]);if(!xy)continue;if(j===0)ctx.moveTo(xy[0]*w/100,xy[1]*h/100);else ctx.lineTo(xy[0]*w/100,xy[1]*h/100);}ctx.stroke();
  }ctx.restore();
 }
 projectMesh(span,viewer,m,width,height,clip,view){
  const s=span.soft,e=span.entry,p=s.positions,n=s.normals,c=s.colors,t=s.projected,rgb=s.shaded,sk=s.skin,offset=viewer.offset(e),bones=viewer.bones?.flat;
  const role=viewer.showRoles?roleFor(e,viewer.motion):null, highlight=role?roleTints[role]:viewer.selection.has(e.id)?selectedTint:null, f=role?.83:highlight?.40:0;
  const hx=-.345+view[0],hy=.528+view[1],hz=.774+view[2],hlen=1/(Math.hypot(hx,hy,hz)||1);
  for(let i=0,j=0;i<p.length;i+=3,j+=4){
    let x=p[i],y=p[i+1],z=p[i+2],nx=n[i]/127,ny=n[i+1]/127,nz=n[i+2]/127;
    if(bones){const a=sk[j]*16,b=sk[j+1]*16,k=sk[j+2]/255,l=1-k;
      const m0=bones[a]*l+bones[b]*k,m1=bones[a+1]*l+bones[b+1]*k,m2=bones[a+2]*l+bones[b+2]*k,m4=bones[a+4]*l+bones[b+4]*k,m5=bones[a+5]*l+bones[b+5]*k,m6=bones[a+6]*l+bones[b+6]*k,m8=bones[a+8]*l+bones[b+8]*k,m9=bones[a+9]*l+bones[b+9]*k,m10=bones[a+10]*l+bones[b+10]*k;
      const tx=m0*x+m4*y+m8*z+bones[a+12]*l+bones[b+12]*k,ty=m1*x+m5*y+m9*z+bones[a+13]*l+bones[b+13]*k;
      z=m2*x+m6*y+m10*z+bones[a+14]*l+bones[b+14]*k;x=tx;y=ty;
      const vx=m0*nx+m4*ny+m8*nz,vy=m1*nx+m5*ny+m9*nz;nz=m2*nx+m6*ny+m10*nz;nx=vx;ny=vy;
    }
    x+=offset[0];y+=offset[1];z+=offset[2];const cw=m[3]*x+m[7]*y+m[11]*z+m[15],iw=cw>.001?1/cw:0;
    t[j]=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*iw)*width*.5;t[j+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*iw)*height*.5;t[j+2]=iw;t[j+3]=clip[3]-clip[0]*x-clip[1]*y-clip[2]*z;
    const key=Math.max(0,nx*-.37+ny*.56+nz*.742),fill=Math.max(0,nx*.65+ny*.18+nz*.72),back=Math.max(0,nx*.64+ny*.45-nz*.63),v=Math.max(0,nx*view[0]+ny*view[1]+nz*view[2]);
    const spec=.056*(Math.max(0,(nx*hx+ny*hy+nz*hz)*hlen)**25),rim=.21*back*(1-v)*(1-v),ambient=.28+.15*(ny*.5+.5);
    const r=c?c[i]/255:s.base[0],g=c?c[i+1]/255:s.base[1],b=c?c[i+2]/255:s.base[2];
    let cr=r*(ambient*.94+1.24*key+.34*fill)+spec+rim*.15,cg=g*(ambient+1.06*key+.42*fill)+spec*.9+rim*.35,cb=b*(ambient*1.08+.92*key+.48*fill)+spec*.8+rim*.44;
    if(highlight){const ill=.47+.59*key+.16*fill;cr=cr*(1-f)+highlight[0]*ill*f;cg=cg*(1-f)+highlight[1]*ill*f;cb=cb*(1-f)+highlight[2]*ill*f;}
    if(viewer.ink){
     const band=.40+(key>.16?.29:0)+(key>.55?.43:0)+(key>.84?.15:0),light=Math.min(1,Math.max(0,(key-.16)/.48)),edge=.26+.74*Math.min(1,Math.max(0,(v-.045)/.145));
     cr=((highlight?r*(1-f)+highlight[0]*f:r)*band*(.62+.84*light)+.022*(1-key))*edge;
     cg=((highlight?g*(1-f)+highlight[1]*f:g)*band*(.61+.47*light)+.018*(1-key))*edge;
     cb=((highlight?b*(1-f)+highlight[2]*f:b)*band*(.99-.04*light)+.075*(1-key))*edge;
    }
    rgb[i]=toByte(cr);rgb[i+1]=toByte(cg);rgb[i+2]=toByte(cb);
  }
 }
 raster(span,alpha,pass,w,h,clipping){
  const p=span.soft.projected,c=span.soft.shaded,idx=span.soft.indices,depth=pass.depth,ids=pass.ids,rgba=pass.rgba,id=span.entry.index+1;
  for(let f=0;f<idx.length;f+=3){
   const i0=idx[f],i1=idx[f+1],i2=idx[f+2],a=i0*4,b=i1*4,d=i2*4;
   const x=p[a],y=p[a+1],u=p[b]-x,v=p[b+1]-y,s=p[d]-x,t=p[d+1]-y,iw=p[a+2],iw1=p[b+2],iw2=p[d+2];if(!iw||!iw1||!iw2)continue;
   const area=u*t-v*s;if(Math.abs(area)<.035)continue;
   const l=Math.max(0,Math.ceil(x+Math.min(0,u,s)-.5)),r=Math.min(w-1,Math.floor(x+Math.max(0,u,s)-.5));if(r<l)continue;
   const top=Math.max(0,Math.ceil(y+Math.min(0,v,t)-.5)),bottom=Math.min(h-1,Math.floor(y+Math.max(0,v,t)-.5));if(bottom<top)continue;
   const q0=p[a+3],q1=p[b+3],q2=p[d+3],cut=clipping&&(q0<0||q1<0||q2<0);if(cut&&q0<0&&q1<0&&q2<0)continue;
   const inv=1/area,dbx=t*inv,dcx=-v*inv,dby=-s*inv,dcy=u*inv;
   let by=(l+.5-x)*dbx+(top+.5-y)*dby,cy=(l+.5-x)*dcx+(top+.5-y)*dcy;
   const r0=c[i0*3],g0=c[i0*3+1],b0=c[i0*3+2],r1=c[i1*3]-r0,g1=c[i1*3+1]-g0,b1=c[i1*3+2]-b0,r2=c[i2*3]-r0,g2=c[i2*3+1]-g0,b2=c[i2*3+2]-b0,z1=iw1-iw,z2=iw2-iw;
   for(let py=top;py<=bottom;py++,by+=dby,cy+=dcy){let bW=by,cW=cy;
     for(let px=l,offset=py*w+l;px<=r;px++,offset++,bW+=dbx,cW+=dcx){
       if(bW<-.000001||cW<-.000001||bW+cW>1.000001)continue;
       const z=iw+bW*z1+cW*z2;if(z<=depth[offset])continue;
       if(cut&&q0*(1-bW-cW)*iw+q1*bW*iw1+q2*cW*iw2<0)continue;
       let R=r0+bW*r1+cW*r2,G=g0+bW*g1+cW*g2,B=b0+bW*b1+cW*b2,A=255;
       if(alpha<.996){const old=rgba[offset],ba=(old>>>24)/255*(1-alpha),fa=alpha+ba;R=(R*alpha+(old&255)*ba)/fa;G=(G*alpha+((old>>>8)&255)*ba)/fa;B=(B*alpha+((old>>>16)&255)*ba)/fa;A=255*fa;}
       rgba[offset]=(A<<24)|(B<<16)|(G<<8)|R;depth[offset]=z;ids[offset]=id;
     }
   }
  }
 }
 pickAt(column,u,v){const p=this.passes[column];if(!p)return -1;const w=this.surface.width,h=this.surface.height,x=Math.max(0,Math.min(w-1,Math.floor(u*w))),y=Math.max(0,Math.min(h-1,Math.floor(v*h)));return p.ids[y*w+x]-1;}
}
