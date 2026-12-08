import {palette} from './pivot-skin.js';
// One vertex array and one draw per anatomical region in the common full-body path.
// Each vertex retains its structure ID, including in the hardware picking pass.
import {createProgram,atlasVS,atlasFS,floorVS,floorFS} from './shaders.js';
import {skinFor} from './rig.js';
import {roleColors,roleFor} from './motions.js';
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
function color(hex){
 if(Array.isArray(hex))return hex.slice(0,3);
 const c=String(hex||'#cccccc').replace(/^#/,'');return [0,2,4].map(i=>linear(parseInt(c.slice(i,i+2),16)/255));
}
const colors=Object.fromEntries(Object.entries(roleColors).map(([id,hex])=>[id,color(hex)]));
const selection=color('#61d8ca');
export class AtlasGPU{
 constructor(gl){
   this.gl=gl;this.program=createProgram(gl,atlasVS,atlasFS);this.floorProgram=createProgram(gl,floorVS,floorFS);
   this.a=Object.fromEntries(['aPosition','aNormal','aColor','aSkin','aEntry'].map(k=>[k,gl.getAttribLocation(this.program,k)]));
   this.u=Object.fromEntries(['uVP','uRot[0]','uFlex','uPivot[0]','uBones[0]','uAnimated','uReflection','uEye','uClip','uPicking','uInk','uCoach','uTable'].map(k=>[k,gl.getUniformLocation(this.program,k)]));
   this.table=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.table);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   this.floorVAO=gl.createVertexArray();gl.bindVertexArray(this.floorVAO);this.floorBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.floorBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
   const loc=gl.getAttribLocation(this.floorProgram,'aCorner');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);this.floorVP=gl.getUniformLocation(this.floorProgram,'uVP');gl.bindVertexArray(null);
   this.pickTarget=gl.createFramebuffer();this.pickColor=gl.createRenderbuffer();this.pickDepth=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.pickTarget);
   for(const [buffer,format,attachment] of [[this.pickColor,gl.RGBA8,gl.COLOR_ATTACHMENT0],[this.pickDepth,gl.DEPTH_COMPONENT16,gl.DEPTH_ATTACHMENT]]){
     gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);gl.renderbufferStorage(gl.RENDERBUFFER,format,1,1);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,buffer);
   }gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
 }
 initializeTable(entries){
   this.count=Math.max(1,entries.length);this.pixels=new Float32Array(this.count*16);this.tableValid=false;
 }
 updateTable(viewer){
   const gl=this.gl,data=this.pixels;if(!data)return;const stride=this.count*4;
   for(let i=0;i<viewer.entries.length;i++){
     const e=viewer.entries[i], b=i*4, b1=b+stride,b2=b1+stride,b3=b2+stride;
     const tint=e.vertexColors?[1,1,1]:e.baseColor||(e.baseColor=color(e.color));
     for(let j=0;j<3;j++)data[b+j]=tint[j]; data[b+3]=e.system==='muscular'?.46:.59;
     const role=viewer.showRoles&&roleFor(e,viewer.motion), chosen=viewer.selection.has(e.id);
     const high=role?colors[role]:selection;data.set(high,b1);data[b1+3]=role?.83:chosen?.40:0;
     data.set(viewer.offset(e),b2);data[b2+3]=viewer.visible(e)?viewer.entryAlpha(e):0;
     const pectoral=/pectoral|serratus/i.test(e.name);const sx=e.center[0]>=0?1:-1;data[b3]=pectoral?.38*sx:1.;data[b3+1]=pectoral?1.:.09*sx;data[b3+2]=.54;data[b3+3]=e.system==='muscular'?1:0;
   }
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.table);
   if(this.tableValid)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,this.count,4,gl.RGBA,gl.FLOAT,data);
   else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,this.count,4,0,gl.RGBA,gl.FLOAT,data);
   this.tableValid=true;
 }
 createBatch(parts,byId,anchors){
   const gl=this.gl,valid=parts.map(p=>[p,byId.get(p.name)]).filter(pair=>pair[1]);
   if(!valid.length)throw Error('No matching anatomical mesh IDs in region');
   const count=valid.reduce((n,[p])=>n+p.positions.length/3,0),nIndices=valid.reduce((n,[p])=>n+p.indices.length,0);
   const pos=new Float32Array(3*count),norm=new Int8Array(3*count),col=new Uint8Array(3*count),skin=new Uint8Array(4*count),structure=new Uint16Array(count),Index=count<65536?Uint16Array:Uint32Array,indices=new Index(nIndices);
   let base=0,idx=0;const spans=[];
   for(const [p,e] of valid){
     const n=p.positions.length/3;
     pos.set(p.positions,base*3);norm.set(p.normals,base*3);if(p.colors)col.set(p.colors,base*3);else col.fill(255,base*3,(base+n)*3);
     if(p.colors)e.vertexColors=true;
     skin.set(skinFor(p.positions,e,anchors,p.shoulderWeights),base*4);structure.fill(e.index,base,base+n);
     for(let i=0;i<p.indices.length;i++)indices[idx+i]=p.indices[i]+base;
     spans.push({entry:e,first:idx,count:p.indices.length});idx+=p.indices.length;base+=n;
   }
   const vao=gl.createVertexArray(),buffers=[];gl.bindVertexArray(vao);
   for(const [key,array,width,type,normalized] of [['aPosition',pos,3,gl.FLOAT,false],['aNormal',norm,3,gl.BYTE,true],['aColor',col,3,gl.UNSIGNED_BYTE,true],['aSkin',skin,4,gl.UNSIGNED_BYTE,false],['aEntry',structure,1,gl.UNSIGNED_SHORT,false]]){
     const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW);gl.enableVertexAttribArray(this.a[key]);gl.vertexAttribPointer(this.a[key],width,type,normalized,0,0);
   }
   const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);gl.bindVertexArray(null);
   return {vao,buffers,spans,count:nIndices,bytes:Index.BYTES_PER_ELEMENT,type:Index===Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,visible:[],commands:[]};
 }
 updateCommands(batch,viewer){
   batch.visible=batch.spans.filter(s=>viewer.visible(s.entry));
   const run=[],transparent=[];let previous=null;
   for(const span of batch.visible){if(viewer.entryAlpha(span.entry)<.996){transparent.push(span);previous=null;continue;}
     if(previous&&previous.first+previous.count===span.first)previous.count+=span.count;
     else{previous={first:span.first,count:span.count};run.push(previous);}
   }
   // A shader-side visibility rejection reduces driver overhead for dense per-layer selections.
   const dense=run.length>12&&batch.visible.length>batch.spans.length*.45&&!transparent.length;
   batch.commands=dense?[{first:0,count:batch.count}]:run;batch.transparent=transparent;
 }
 draw(viewer,vp,eye,pick){
   const gl=this.gl,batches=[...viewer.loaded.values()];
   if(viewer.materialDirty){this.updateTable(viewer);for(const b of batches)this.updateCommands(b,viewer);viewer.materialDirty=false;}
   gl.useProgram(this.program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.table);gl.uniform1i(this.u.uTable,0);gl.uniformMatrix4fv(this.u.uVP,false,vp);
   gl.uniform1i(this.u.uCoach,viewer.specimen?.id==='coach'?1:0);gl.uniform1i(this.u.uInk,viewer.ink?1:0);gl.uniform3fv(this.u.uEye,eye);gl.uniform1i(this.u.uPicking,pick?1:0);gl.uniform1i(this.u.uAnimated,viewer.motion==='rest'&&!viewer.transition?0:1);
   if(viewer.bones){const p=palette(viewer);gl.uniformMatrix4fv(this.u['uBones[0]'],false,p.m);gl.uniform4fv(this.u['uRot[0]'],p.q);gl.uniform2fv(this.u.uFlex,p.flex);gl.uniform3fv(this.u['uPivot[0]'],p.pivot);}gl.uniform4fv(this.u.uClip,viewer.plane());
   const draw=(batch,spans)=>{gl.bindVertexArray(batch.vao);for(const s of spans)gl.drawElements(gl.TRIANGLES,s.count,batch.type,s.first*batch.bytes);};
   gl.uniform1i(this.u.uReflection,0);gl.disable(gl.BLEND);gl.depthMask(true);
   for(const b of batches)draw(b,b.commands);
   if(pick){for(const b of batches)draw(b,b.transparent||[]);return;}
   gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   const translucent=[];for(const batch of batches)for(const span of batch.transparent||[])translucent.push([batch,span]);
   const dist=e=>e.center.reduce((sum,v,i)=>sum+(v-eye[i])**2,0);translucent.sort((a,b)=>dist(b[1].entry)-dist(a[1].entry));
   for(const [batch,span] of translucent)draw(batch,[span]);
   if(viewer.stage&&!viewer.isolated.size){
     if(viewer.quality==='ultra'&&eye[1]>0&&viewer.motion==='rest'){
       gl.uniform1i(this.u.uReflection,1);for(const b of batches)if(b.visible.some(s=>s.entry.region==='foot'))draw(b,b.commands);
     }
     gl.useProgram(this.floorProgram);gl.uniformMatrix4fv(this.floorVP,false,vp);gl.bindVertexArray(this.floorVAO);gl.drawArrays(gl.TRIANGLES,0,6);
   }
   gl.depthMask(true);gl.bindVertexArray(null);gl.disable(gl.BLEND);
 }
 pick(viewer,coord,vp,eye,w,h){
   const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,this.pickTarget);gl.viewport(-coord[0],-coord[1],w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DITHER);this.draw(viewer,vp,eye,true);
   const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.enable(gl.DITHER);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,viewer.canvas.width,viewer.canvas.height);
   return px[0]+256*px[1]+65536*px[2]-1;
 }
 releaseBatch(b){const gl=this.gl;gl.deleteVertexArray(b.vao);for(const v of b.buffers)gl.deleteBuffer(v);}
 dispose(){
   const gl=this.gl;gl.deleteTexture(this.table);gl.deleteBuffer(this.floorBuffer);gl.deleteVertexArray(this.floorVAO);gl.deleteProgram(this.program);gl.deleteProgram(this.floorProgram);gl.deleteFramebuffer(this.pickTarget);gl.deleteRenderbuffer(this.pickColor);gl.deleteRenderbuffer(this.pickDepth);
 }
}
