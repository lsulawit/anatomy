import {dressCoach} from './coach.js';
import {SoftwareAtlas} from './software.js';
import {AtlasGPU} from './gpu.js';
import {readModel} from './gltf.js';
import {landmarks} from './rig.js';
import {getPose,skinMatrices,blendPose,motionLibrary,roleColors} from './motions.js';
import {clamp,scale,add,sub,cross,unit,midpoint,perspective,lookAt,multiply,projectPoint,transform} from './math.js';
export {motionLibrary,roleColors};
const fov=32*Math.PI/180;
const views={anterior:[0,.015],posterior:[Math.PI,.015],left:[Math.PI/2,.01],right:[-Math.PI/2,.01],superior:[0,Math.PI/2-.002],inferior:[0,-Math.PI/2+.002],oblique:[-.235,.045]};
const viewAliases={front:'anterior',back:'posterior',top:'superior',bottom:'inferior',lateral:'left'};
const reflectiveMotion=new Set(['plank','pushup','situp','bench']);
const ratios={low:1,medium:1.35,high:1.75,ultra:2.25};
const manifests=new Map();
const docURL=path=>new URL(path,new URL('../',import.meta.url)).href;
const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function manifest(path){
 if(!manifests.has(path)){
   const request=fetch(docURL(path)).then(r=>{if(!r.ok)throw Error(`Atlas index ${r.status}`);return r.json();}).catch(error=>{manifests.delete(path);throw error;});manifests.set(path,request);
 }return manifests.get(path);
}
// The two thumb flexor meshes in this source pack carry each other's IDs.
const thumbFlexors = new Map([
 ['ec_left_flexor_pollicis_brevis','ec_right_flexor_pollicis_brevis'],
 ['ec_right_flexor_pollicis_brevis','ec_left_flexor_pollicis_brevis']
]);
function partSide(p){if(p.side)return p.side;const name=p.id+' '+p.label;if(/_l\b|\bleft\b|\(l\)/i.test(name))return 'left';if(/_r\b|\bright\b|\(r\)/i.test(name))return 'right';return 'midline';}
function boundsOf(entries){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const e of entries)for(let i=0;i<3;i++){min[i]=Math.min(min[i],e.bounds[0][i]);max[i]=Math.max(max[i],e.bounds[1][i]);}return [min,max];}
export class AtlasViewer{
 constructor(canvas,callbacks={}){
   this.canvas=canvas;this.callbacks=callbacks;this.entries=[];this.byId=new Map();this.loaded=new Map();this.pending=new Map();this.failed=new Map();this.layers=new Set(['skeletal','muscular']);this.selection=new Set();this.isolated=new Set();this.hidden=new Set();this.history=[];this.opacities=new Map();this.alpha=1;this.spread=0;this.side='both';this.region=null;this.stage=true;this.tool='orbit';this.motion='rest';this.playing=false;this.speed=1;this.time=0;this.last=performance.now();this.showRoles=false;this.markers=[];this.serial=0;this.revision=0;this.status={state:'idle'};this.quality=matchMedia('(pointer:coarse)').matches?'medium':'high';this.drawQueued=false;this.split=false;this.visibleCount=0;this.triangles=0;
   this.reset(false);
   this.inputAbort=new AbortController();const signal=this.inputAbort.signal;
   this.gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
   if(this.gl){try{this.gpu=new AtlasGPU(this.gl);}catch(e){this.graphicsError=e.message;}}
   else {try{this.gpu=new SoftwareAtlas(canvas)}catch(error){this.graphicsError=error.message}}
   canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.lost=true;this.abort?.abort();this.setStatus('error','3D graphics context lost. Reopen this specimen to retry.');},{signal});
   canvas.addEventListener('webglcontextrestored',()=>{this.lost=false;this.loaded.clear();try{this.gpu=new AtlasGPU(this.gl);this.load(this.specimen?.id||'ecorche').catch(()=>{});}catch(error){this.setStatus('error',error.message);}},{signal});
   this.resizeObserver=new ResizeObserver(()=>this.invalidate());this.resizeObserver.observe(canvas);this.bindInput();
   document.addEventListener('visibilitychange',()=>{this.last=performance.now();if(!document.hidden)this.invalidate();},{signal});
 }
 setStatus(state,message,extra={}){this.status={state,message,specimen:this.specimen?.id||this.requested,count:this.entries.length,triangles:this.triangles||0,...extra};this.callbacks.onStatus?.(this.status);}
 async load(id='ecorche'){
   const epoch=++this.serial;this.abort?.abort();this.abort=new AbortController();this.requested=id;this.ready=false;
   if(!this.gpu||this.lost){const reason=this.graphicsError||'3D graphics unavailable';this.setStatus('error',reason);throw Error(reason);}
   this.clearBatches();this.entries=[];this.byId.clear();this.specimen=null;this.selection.clear();this.hidden.clear();this.isolated.clear();this.history=[];this.opacities.clear();this.region=null;this.side='both';this.alpha=1;this.section=null;this.spread=0;this.motion='rest';this.playing=false;this.transition=null;this.time=0;this.bones=null;this.reset(false);this.setStatus('loading','Loading anatomical index…');
   try{
     const json=await manifest(id==='ecorche'?'models/ecorche/manifest.json':'models/manifest.json');if(epoch!==this.serial)return false;
     const source=json.specimens.find(s=>s.id===(id==='coach'?'male':id));
     const specimen=id==='coach'&&source?{...source,id,parts:source.parts.filter(p=>p.id==='skin')}:source;if(!specimen)throw Error('Unknown anatomical specimen');this.specimen=specimen;
     const [lo,hi]=specimen.bounds;this.normalize={height:hi[1]-lo[1],origin:[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]};
     this.whole=specimen.bounds.map(p=>this.normalized(p));this.anchors=landmarks(source,this.normalize);
     this.entries=specimen.parts.map((p,index)=>{const counterpart=id==='ecorche'&&thumbFlexors.get(p.id);
       const sourceBounds=counterpart?specimen.parts.find(other=>other.id===counterpart).bounds:p.bounds;
       const bounds=sourceBounds.map(v=>this.normalized(v));return {...p,index,id:p.id,name:p.label||p.en||p.id,termId:p.termId||p.topicId||null,side:partSide(p),bounds,center:midpoint(...bounds)};});
     if(id==='coach')this.layers=new Set(['integument']);
     this.byId=new Map(this.entries.map(e=>[e.id,e]));this.partsByChunk=new Map(specimen.chunks.map(c=>[c.id,this.entries.filter(e=>e.chunk===c.id)]));this.gpu.initializeTable(this.entries);this.ready=true;this.materialDirty=true;this.invalidate();
     await this.syncChunks();if(epoch!==this.serial)return false;return this.status.state!=='error';
   }catch(error){if(epoch!==this.serial||error.name==='AbortError')return false;this.setStatus('error',String(error.message||error));throw error;}
 }
 normalized(p){return p.map((v,i)=>(v-this.normalize.origin[i])/this.normalize.height);}
 clearBatches(){for(const b of this.loaded.values())this.gpu?.releaseBatch(b);this.loaded.clear();this.pending.clear();this.failed.clear();}
 matching(key){if(!key)return[];if(Array.isArray(key)||key instanceof Set)return [...key].flatMap(id=>this.matching(id));const direct=this.byId.get(key);return direct?[direct]:this.entries.filter(e=>e.termId===key||e.topicId===key);}
 visible(e){
   if(this.hidden.has(e.id)||!this.layers.has(e.system))return false;
   if(this.isolated.size&&!this.isolated.has(e.id))return false;
   if(this.region&&this.region!=='all'&&e.region!==this.region)return false;
   if(this.side!=='both'&&e.side!=='midline'&&e.side!=='both'&&e.side!==this.side)return false;
   return this.entryAlpha(e)>.001;
 }
 entryAlpha(e){return this.opacities.get(e.id)??this.alpha;}
 offset(e){if(!this.spread)return [0,0,0];const d=sub(e.center,[0,.51,0]),v=unit([d[0]*2.05,d[1]*.55,d[2]*2.4]);return scale(v,this.spread*(.075+.13*Math.min(1,Math.hypot(...d)*1.8)));}
 plane(){if(!this.section||!this.whole)return [0,0,0,10];const k={x:0,y:1,z:2}[this.section.axis]??1,n=[0,0,0],value=clamp(this.section.value??.5,0,1),sign=this.section.flip?-1:1;n[k]=sign;return [...n,sign*(this.whole[0][k]+(this.whole[1][k]-this.whole[0][k])*value)];}
 lodFor(chunk){if(this.gpu?.software)return 'low';if(this.specimen?.id==='coach'&&chunk.high)return 'high';const high=this.quality==='ultra'||this.quality==='high'||(this.quality==='medium'&&this.isolated.size>0);return high&&chunk.high?'high':'low';}
 async syncChunks(){
   if(!this.specimen||!this.gpu)return;const epoch=this.serial,revision=++this.revision;
   const relevant=this.specimen.chunks.filter(c=>this.partsByChunk.get(c.id)?.some(e=>this.visible(e)));
   const needed=relevant.filter(c=>this.loaded.get(c.id)?.tier!==this.lodFor(c));this.materialDirty=true;this.invalidate();
   // Evict unrelated region geometry when changing region, isolating or removing a layer.
   const keep=new Set(relevant.map(c=>c.id));for(const [id,batch] of this.loaded)if(!keep.has(id)){this.gpu.releaseBatch(batch);this.loaded.delete(id);}
   if(needed.length)this.setStatus('loading','Loading anatomical surfaces…',{completed:0,total:needed.length});let i=0,done=0;
   const worker=async()=>{while(i<needed.length&&epoch===this.serial&&revision===this.revision){
     const c=needed[i++],tier=this.lodFor(c),key=c.id+'-'+tier;
     let request=this.pending.get(key);
     if(!request){
       request=this.readChunk(c,tier,epoch).finally(()=>{if(this.pending.get(key)===request)this.pending.delete(key);});this.pending.set(key,request);
     }
     try{await request;}catch(error){if(epoch===this.serial&&error.name!=='AbortError')this.failed.set(key,error.message);}
     if(epoch!==this.serial||revision!==this.revision)return;done++;if(done<needed.length)this.setStatus('loading','Loading anatomical surfaces…',{completed:done,total:needed.length});
   }};
   const jobs=Promise.all(Array.from({length:Math.min(3,needed.length)},worker));this.settling=jobs;await jobs;
   if(epoch!==this.serial||revision!==this.revision)return;
   const missing=relevant.filter(c=>!this.loaded.has(c.id));this.materialDirty=true;this.invalidate();this.updateStatistics();
   if(missing.length){this.setStatus('error',`Could not load ${missing.map(c=>c.region).join(', ')}. Retry the region or specimen.`,{missing:missing.map(c=>c.id)});}
   else this.setStatus('ready',`${this.visibleCount} visible structures`,{visibleCount:this.visibleCount});
 }
 async readChunk(chunk,tier,epoch){
   const parts=await readModel(docURL(chunk[tier]||chunk.high),this.normalize,{signal:this.abort.signal});
   if(epoch!==this.serial||this.disposed)return;await nextPaint();
   if(epoch!==this.serial||this.disposed||this.lodFor(chunk)!==tier||!this.partsByChunk.get(chunk.id)?.some(e=>this.visible(e)))return;
   if(this.specimen.id==='ecorche'&&chunk.region==='hand'){
     for(const part of parts)part.name=thumbFlexors.get(part.name)||part.name;
   }
   if(this.specimen.id==='coach'){const skin=parts.find(p=>p.name==='skin');if(skin)dressCoach(skin);}
   const batch=this.gpu.createBatch(parts,this.byId,this.anchors);batch.tier=tier;
   const old=this.loaded.get(chunk.id);if(old)this.gpu.releaseBatch(old);this.loaded.set(chunk.id,batch);this.failed.delete(chunk.id+'-'+tier);this.materialDirty=true;this.invalidate();
 }
 whenSettled(){return this.settling||Promise.resolve();}
 retry(){return this.syncChunks();}
 setLayers(layers){this.layers=new Set(layers);return this.syncChunks();}
 setRegion(region){this.region=region&&region!=='all'?region:null;return this.syncChunks();}
 setSide(side){this.side=['left','right'].includes(side)?side:'both';return this.syncChunks();}
 select(id,options={}){
   const parts=this.matching(id);this.selection=new Set(parts.map(e=>e.id));this.selected=parts[0]?.id||'';this.materialDirty=true;
   if(options.focus&&parts.length)return this.focus(id);
   this.invalidate();return Boolean(parts.length);
 }
 focus(id){const parts=this.matching(id);if(!parts.length)return false;for(const e of parts){this.layers.add(e.system);this.hidden.delete(e.id);}if(this.isolated.size&&!parts.every(e=>this.isolated.has(e.id)))this.isolated.clear();
   if(this.region&&parts.some(e=>this.region!==e.region))this.region=null;if(this.side!=='both'&&parts.some(e=>e.side!==this.side&&e.side!=='midline'))this.side='both';
   const [lo,hi]=boundsOf(parts),center=midpoint(lo,hi),width=hi[0]-lo[0],height=hi[1]-lo[1],depth=hi[2]-lo[2],aspect=this.aspect();
   const distance=clamp(Math.max(height,width/aspect,depth/aspect)*.76/Math.tan(fov/2)+depth*.55,.065,this.fullDistance());
   this.flyTo(center,distance);this.syncChunks();return true;
 }
 isolate(id){
   if(!id){this.isolated.clear();return this.syncChunks();}const parts=this.matching(id);if(!parts.length)return false;this.isolated=new Set(parts.map(e=>e.id));
   for(const e of parts){this.layers.add(e.system);this.hidden.delete(e.id);}this.region=null;this.side='both';return this.syncChunks();
 }
 hide(id){const parts=this.matching(id).filter(e=>!this.hidden.has(e.id));if(!parts.length)return false;this.history.push(parts.map(e=>e.id));for(const e of parts)this.hidden.add(e.id);this.syncChunks();return true;}
 undo(){const ids=this.history.pop();if(!ids)return false;for(const id of ids)this.hidden.delete(id);this.syncChunks();return true;}
 restore(){this.hidden.clear();this.history=[];this.isolated.clear();this.opacities.clear();this.alpha=1;return this.syncChunks();}
 opacity(value,id=null){const a=clamp(Number(value),0,1);if(!Number.isFinite(a))return;const old=this.alpha;if(id){for(const e of this.matching(id))this.opacities.set(e.id,a);}else this.alpha=a;if(a<.002||old<.002||id)this.syncChunks();else{this.materialDirty=true;this.invalidate();}}
 clip(section){this.section=section&&['x','y','z'].includes(section.axis)?section:null;this.invalidate();}
 explode(value){this.spread=clamp(Number(value)||0,0,1);this.materialDirty=true;this.invalidate();}
 setQuality(q){if(!(q in ratios))return;this.quality=q;this.invalidate();return this.syncChunks();}
 setTool(tool){this.tool=tool;}setRoles(enabled){this.showRoles=!!enabled;this.materialDirty=true;this.invalidate();}
 setView(name){name=viewAliases[name]||name;const v=views[name];if(!v)return;this.yaw=v[0];this.pitch=v[1];this.view=name;this.flight=null;this.invalidate();}
 aspect(){return Math.max(.18,(this.canvas.clientWidth||600)/(this.canvas.clientHeight||720)/(this.split?2:1));}
 fullDistance(){return Math.max(1.025,.48/this.aspect())/(2*.865*Math.tan(fov/2));}
 reset(redraw=true){this.target=[0,.49,0];this.yaw=views.oblique[0];this.pitch=views.oblique[1];this.view='oblique';this.distance=this.fullDistance();this.flight=null;this.autoFit=true;if(redraw)this.invalidate();}
 zoom(factor){if(!(factor>0))return;this.distance=clamp(this.distance*factor,.04,5);this.flight=null;this.autoFit=false;this.invalidate();}
 flyTo(target,distance){this.autoFit=false;if(matchMedia('(prefers-reduced-motion: reduce)').matches){this.target=target;this.distance=distance;this.flight=null;}else this.flight={start:performance.now(),from:[...this.target],to:target,begin:this.distance,end:distance};this.invalidate();}
 sideBySide(on){this.split=!!on;if(this.autoFit)this.distance=this.fullDistance();this.invalidate();}
 setMarkers(markers){this.markers=markers||[];this.invalidate();}
 projectedMarkers(){return this.markers.map(m=>({...m,xy:this.project(m.point)})).filter(m=>m.xy);}
 setMotion(id){if(id!=='rest'&&!motionLibrary[id])return false;
   const previous=this.anchors?getPose(this.motion,this.time,this.anchors):null;this.motion=id;this.time=0;this.playing=id!=='rest';this.transition=previous&&this.ready&&!matchMedia('(prefers-reduced-motion: reduce)').matches?{start:performance.now(),from:previous}:null;
   this.reset(false);if(reflectiveMotion.has(id)){this.yaw=-.88;this.pitch=.14;this.target=[0,id==='bench'?.23:.15,0];this.distance=.99/Math.min(1,this.aspect());this.autoFit=false;this.view='oblique';}else if(id==='pullup'||id==='jack'||id==='reach'||id==='press'){this.distance*=1.17;this.target[1]=.53;this.autoFit=false;}
   this.materialDirty=true;this.last=performance.now();this.invalidate();return true;
 }
 setPlayback(options={}){if('playing'in options)this.playing=!!options.playing&&this.motion!=='rest';if('time'in options){const n=Number(options.time);if(Number.isFinite(n))this.time=clamp(n,0,motionLibrary[this.motion]?.duration||0);this.transition=null;}if('speed'in options&&Number.isFinite(Number(options.speed)))this.speed=clamp(Number(options.speed),0.05,4);this.last=performance.now();this.invalidate();}
 project(point){if(!this.vp||!point)return null;const p=projectPoint(this.vp,point);if(p&&this.split)p[0]*=.5;return p;}
 centerFor(e){return add(e.center,this.offset(e));}
 labels(){if(!this.vp||this.motion!=='rest')return [];const plane=this.plane();return this.entries.filter(e=>this.loaded.has(e.chunk)&&this.visible(e)).map(e=>{const c=this.centerFor(e);return {id:e.id,name:e.name,system:e.system,center:c,xy:plane[0]*c[0]+plane[1]*c[1]+plane[2]*c[2]<=plane[3]?this.project(c):null};}).filter(e=>e.xy&&e.xy.every(v=>v>=0&&v<=100));}
 updateStatistics(){let n=0,t=0;for(const b of this.loaded.values())for(const span of b.spans){if(this.visible(span.entry)){n++;t+=span.count/3;}}this.visibleCount=n;this.triangles=t;}
 eyeAt(yaw=this.yaw,pitch=this.pitch){const cp=Math.cos(pitch);return add(this.target,scale([Math.sin(yaw)*cp,Math.sin(pitch),Math.cos(yaw)*cp],this.distance));}
 projection(eye,w,h){return multiply(perspective(fov,w/h,Math.max(.0007,this.distance*.006),9),lookAt(eye,this.target));}
 invalidate(){if(this.disposed||this.lost||this.drawQueued||document.hidden)return;this.drawQueued=true;this.raf=requestAnimationFrame(now=>{this.drawQueued=false;this.draw(now);});}
 draw(now=performance.now()){
   if(!this.gpu||!this.ready||this.disposed||this.lost||document.hidden)return;const cw=this.canvas.clientWidth,ch=this.canvas.clientHeight;if(!cw||!ch)return;
   const gl=this.gl,dpr=Math.min(devicePixelRatio||1,ratios[this.quality]),w=Math.max(2,Math.round(cw*dpr)),h=Math.max(2,Math.round(ch*dpr));
   if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;if(this.autoFit)this.distance=this.fullDistance();}
   const dt=clamp((now-this.last)/1000,0,.1);this.last=now;
   if(this.flight){const f=this.flight,t=clamp((now-f.start)/350,0,1),v=1-(1-t)**3;this.target=add(f.from,scale(sub(f.to,f.from),v));this.distance=f.begin+(f.end-f.begin)*v;if(t>=1)this.flight=null;}
   const duration=motionLibrary[this.motion]?.duration||0;if(this.playing&&duration)this.time=(this.time+dt*this.speed)%duration;
   let pose=getPose(this.motion,this.time,this.anchors);if(this.transition){const t=clamp((now-this.transition.start)/260,0,1);pose=blendPose(this.transition.from,pose,t*t*(3-2*t));if(t>=1)this.transition=null;}
   if(this.motion!=='rest'||this.transition)this.bones=skinMatrices(pose,this.anchors);else this.bones=null;
   const updateStats=this.materialDirty, viewWidth=this.split?Math.floor(w/2):w,eye=this.eyeAt();
   this.vp=this.projection(eye,viewWidth,h);
   if(this.gpu.software){
     this.gpu.prepare(this,w,h,this.split?2:1);this.gpu.draw(this,this.vp,eye,0,viewWidth,h);
     if(this.split){const rear=this.eyeAt(this.yaw+Math.PI);this.gpu.draw(this,this.projection(rear,viewWidth,h),rear,1,viewWidth,h);}
     this.materialDirty=false;
   }else{
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     gl.viewport(0,0,viewWidth,h);this.gpu.draw(this,this.vp,eye,false);
     if(this.split){const rear=this.eyeAt(this.yaw+Math.PI);gl.viewport(viewWidth,0,w-viewWidth,h);this.gpu.draw(this,this.projection(rear,w-viewWidth,h),rear,false);gl.viewport(0,0,w,h);}
   }
   if(updateStats)this.updateStatistics();
   const angles={};for(const [key,r] of Object.entries(pose.r)){const v=r.reduce((a,b)=>Math.abs(a)>Math.abs(b)?a:b,0);angles[key]=Math.round(v*180/Math.PI);}
   this.callbacks.onFrame?.({time:this.time,duration,playing:this.playing,angles,view:this.view,triangles:this.triangles,visibleCount:this.visibleCount});
   if(this.playing||this.transition||this.flight)this.invalidate();
 }
 pickAt(clientX,clientY){if(!this.ready||!this.gpu)return null;const rect=this.canvas.getBoundingClientRect(),w=this.canvas.width,h=this.canvas.height;if(!w||!h||!rect.width)return null;
   let px=clamp(Math.floor((clientX-rect.left)/rect.width*w),0,w-1),py=clamp(Math.floor((rect.bottom-clientY)/rect.height*h),0,h-1),vw=this.split?Math.floor(w/2):w,eye=this.eyeAt();
   if(this.split&&px>=vw){px-=vw;vw=w-vw;eye=this.eyeAt(this.yaw+Math.PI);}const vp=this.projection(eye,vw,h),hit=this.gpu.software?this.gpu.pickAt(this.split&&clientX>rect.left+rect.width/2?1:0,px/vw,1-py/h):this.gpu.pick(this,[px,py],vp,eye,vw,h),entry=this.entries[hit];if(entry&&this.visible(entry)){this.callbacks.onPick?.(entry.id,entry);return entry.id;}return null;
 }
 pan(dx,dy){const scaleY=2*this.distance*Math.tan(fov/2)/Math.max(1,this.canvas.clientHeight),dir=unit(sub(this.eyeAt(),this.target)),right=unit(cross([0,1,0],dir)),up=cross(dir,right);this.target=add(this.target,add(scale(right,-dx*scaleY),scale(up,dy*scaleY)));this.autoFit=false;}
 bindInput(){const c=this.canvas,signal=this.inputAbort.signal,pointers=new Map();let start=null,moved=false,prev=null;
   c.style.touchAction='none';c.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
   const pair=()=>{const [a,b]=[...pointers.values()];return [Math.hypot(a[0]-b[0],a[1]-b[1]),(a[0]+b[0])/2,(a[1]+b[1])/2];};
   c.addEventListener('pointerdown',e=>{if(e.button>2||this.tool==='draw')return;c.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);this.flight=null;if(pointers.size===1){start=[e.clientX,e.clientY];moved=false;}if(pointers.size===2){prev=pair();moved=true;}},{signal});
   c.addEventListener('pointermove',e=>{const last=pointers.get(e.pointerId);if(!last)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size>1){const next=pair();if(prev&&next[0]>0){this.zoom(prev[0]/next[0]);this.pan(next[1]-prev[1],next[2]-prev[2]);}prev=next;this.invalidate();return;}
     const dx=e.clientX-last[0],dy=e.clientY-last[1];if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>4)moved=true;if(!moved)return;
     if(this.tool==='pan'||e.shiftKey||e.buttons===2||e.buttons===4)this.pan(dx,dy);else{this.yaw-=dx*.008;this.pitch=clamp(this.pitch+dy*.007,-Math.PI/2+.002,Math.PI/2-.002);this.view='custom';}this.invalidate();},{signal});
   const release=e=>{if(!pointers.has(e.pointerId))return;const single=pointers.size===1;pointers.delete(e.pointerId);if(single&&!moved&&e.type==='pointerup'&&e.button===0&&this.tool!=='pan')this.pickAt(e.clientX,e.clientY);if(pointers.size<2)prev=null;};
   for(const name of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(name,release,{signal});
   c.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(clamp(e.deltaY,-150,150)*.002));},{passive:false,signal});
 }
 dispose(){this.disposed=true;this.serial++;this.abort?.abort();this.inputAbort.abort();this.resizeObserver.disconnect();cancelAnimationFrame(this.raf);this.clearBatches();this.gpu?.dispose();}
}
