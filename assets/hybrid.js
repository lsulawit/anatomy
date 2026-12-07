import {Viewer} from './viewer.js';
// The original local engine stays available while optional high-detail assets load.
export class HybridViewer{
 constructor(canvas,onSelect,onStatus){this.local=new Viewer(canvas,onSelect,onStatus);this.local.layers=new Set(['skeletal','muscular']);this.local.ghost=false;this.local.sex='male';this.local.update();this.engine=location.protocol==='file:'?'local':'auto';this.onSelect=onSelect;this.onStatus=onStatus;this.hdCanvas=document.getElementById('hdBody');this.hd=null;this.active=this.local;this.loadedKind='';this.pending='';this.request=0;this.motion='rest';this.speed=1;this.playing=true;this.refresh();}
 status(s){let e=document.getElementById('engineStatus');if(e)e.textContent=s;let v=document.querySelector('.viewtag');if(v)v.textContent=this.active===this.hd?'● HD MESH':'● LOCAL ATLAS';}
 desired(){if(this.engine==='local')return 'local';if(this.engine==='detail')return 'detail';if(this.engine==='full')return this.sex;let layers=[...this.layers];if(layers.some(x=>['lymph','endocrine','sensory'].includes(x)))return 'local';if(layers.some(x=>!['skeletal','muscular'].includes(x)))return this.sex;return 'detail';}
 async refresh(){let kind=this.desired();if(kind==='local'){this.request++;this.pending='';if(this.hd){this.hd.serial++;this.hd.active=false}this.activate(this.local);this.status('LOCAL • แผนผังออฟไลน์');return}if(kind===this.loadedKind&&this.hd?.ready){if(this.active!==this.hd)this.activate(this.hd);this.status(kind==='detail'?'HD • Écorché':'HD • Open Anatomy 3D');return}if(kind===this.pending)return;let token=++this.request;this.pending=kind;this.activate(this.local);this.status('กำลังโหลดโมเดล HD • ใช้แผนผังชั่วคราว');try{if(!this.hd){let {HDViewer}=await import('./hd.js');if(token!==this.request)return;this.hd=new HDViewer(this.hdCanvas,this.onSelect,this.onStatus,info=>{let el=document.getElementById('meshInfo');el.textContent=info.name+' · ยังไม่มีคำแปลครบในคลัง';el.hidden=false;});}if(token!==this.request)return;let ok=await this.hd.load(kind);if(token!==this.request||!ok)return;this.loadedKind=kind;this.pending='';this.failedKind='';this.activate(this.hd);this.status(kind==='detail'?'HD • Écorché':'HD • Open Anatomy 3D');}catch(e){if(token!==this.request)return;this.pending='';this.failedKind=kind;this.activate(this.local);this.status('โหลด HD ไม่สำเร็จ • แผนผังยังใช้งานได้');console.warn('HD model unavailable',e);}}
 activate(engine){if(!engine)return;if(this.active&&this.active!==engine)this.savedTime=this.getTime();this.local.canvas.hidden=engine!==this.local;this.hdCanvas.hidden=engine!==this.hd;if(this.hd){this.hd.active=engine===this.hd;this.hd.layers=this.layers;this.hd.selected=this.selected;this.hd.isolate=this.isolate;this.hd.ghost=this.ghost;this.hd.spin=this.spin;this.hd.related=this.related;}let changed=this.active!==engine;this.active=engine;if(changed){engine.setMotion?.(this.motion);engine.seek?.(this.savedTime||0);engine.speed=this.speed;engine.playing=this.playing;engine.setTool?.(this.tool||'rotate');}engine.resize?.();engine.update();if(changed)document.dispatchEvent(new CustomEvent('lucky:meshCatalog'));}
 setEngine(x){this.engine=x;this.failedKind='';this.refresh();}
 get layers(){return this.local.layers}set layers(v){this.local.layers=v;}
 get shapes(){return this.active===this.hd?[...(this.local.shapes||[]),...this.hd.shapes]:this.local.shapes}
 get fallback(){return this.active===this.local&&this.local.fallback}
 get selected(){return this.local.selected}set selected(v){this.local.selected=v;if(this.hd){this.hd.selected=v;this.hd.rawSelected=-1;}}
 get isolate(){return this.local.isolate}set isolate(v){this.local.isolate=v;if(this.hd)this.hd.isolate=v;}
 get ghost(){return this.local.ghost}set ghost(v){this.local.ghost=v;if(this.hd)this.hd.ghost=v;}
 get spin(){return this.local.spin}set spin(v){this.local.spin=v;if(this.hd)this.hd.spin=v;}
 get sex(){return this.local.sex}set sex(v){this.local.sex=v;}
 update(){if(this.hd){this.hd.layers=this.layers;this.hd.update();}this.local.update();if(this.desired()!==this.failedKind)this.refresh();}
 reset(){this.active.reset()}setView(v){this.active.setView(v)}zoom(f){this.active.zoom(f)}
 focus(id){if(this.active.focus(id))return true;if(this.active!==this.local&&this.local.shapes?.some(s=>s.id===id)){this.setEngine('local');return this.local.focus(id)}return false;}
 labels(){return this.active.labels()}
 getMeshes(){return this.active===this.hd?this.hd.entries.map(e=>({index:e.index,id:e.id,name:e.name,system:e.system})):[];}
 focusMesh(index){return this.active===this.hd&&this.hd.focusMesh(index);}
 setRelated(ids){this.related=new Set(ids);this.local.related=this.related;if(this.hd)this.hd.related=this.related;this.local.update();this.hd?.update();}
 getTime(){return this.active===this.hd?this.hd?.time||0:this.local.motionTime||0;}
 seek(t){this.savedTime=t;this.active.seek?.(t);}
 setTool(t){this.tool=t;this.local.setTool?.(t);this.hd?.setTool?.(t);}
 setMotion(v){this.savedTime=0;this.motion=v;this.playing=true;this.active.setMotion?.(v);}
 setSpeed(v){this.speed=v;this.local.speed=v;if(this.hd)this.hd.speed=v;}
 setPlaying(v){this.playing=v;this.local.playing=v;if(this.hd)this.hd.playing=v;}
}
