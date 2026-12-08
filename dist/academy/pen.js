// Strokes use relative coordinates so handwriting survives rotation and zoom.
export function attachPen(canvas, initial, onChange) {
  const ctx = canvas.getContext('2d');
  let lines = initial.map(line => line.map(p=>[...p])), active = null;
  let lastPoint = null;
  function render() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width*ratio)), h = Math.max(1,Math.round(rect.height*ratio));
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    ctx.setTransform(ratio,0,0,ratio,0,0); ctx.clearRect(0,0,rect.width,rect.height);
    ctx.lineCap='round'; ctx.lineJoin='round'; ctx.fillStyle='#e9e5ff';ctx.strokeStyle='#e9e5ff';
    for (const line of lines) {
      for (let i=0;i<line.length;i++) {
        const [x,y,p] = line[i], px=x*rect.width/1000,py=y*rect.height/1000;
        const radius=.8+1.8*p/100;
        if (i===0) { ctx.beginPath();ctx.arc(px,py,radius,0,2*Math.PI);ctx.fill(); }
        else { const prev=line[i-1];ctx.lineWidth=radius*2;ctx.beginPath();ctx.moveTo(prev[0]*rect.width/1000,prev[1]*rect.height/1000);ctx.lineTo(px,py);ctx.stroke(); }
      }
    }
  }
  let scheduled = false;
  function redraw() { if (!scheduled) { scheduled=true;requestAnimationFrame(()=>{scheduled=false;render();}); } }
  function point(e) {
    const rect=canvas.getBoundingClientRect(), clamp=v=>Math.max(0,Math.min(1,v));
    return [Math.round(1000*clamp((e.clientX-rect.left)/rect.width)),Math.round(1000*clamp((e.clientY-rect.top)/rect.height)),Math.round(100*(e.pressure || .5))];
  }
  function append(e) {
    const line=lines.at(-1), p=point(e);
    if (line.length<650 && (!lastPoint || Math.abs(lastPoint[0]-p[0])+Math.abs(lastPoint[1]-p[1])>=2)) {line.push(p);lastPoint=p;}
  }
  const start=e=>{ if(active!==null || (e.button!==0 && e.pointerType==='mouse') || lines.length>=90) return;
    e.preventDefault();active=e.pointerId;canvas.setPointerCapture(e.pointerId);lastPoint=null;lines.push([]);append(e);redraw(); };
  const move=e=>{ if(active!==e.pointerId) return;e.preventDefault();for(const sample of e.getCoalescedEvents?.() || []) append(sample);append(e);redraw(); };
  const end=e=>{ if(active!==e.pointerId) return;active=null;onChange(lines); };
  canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
  const observer=new ResizeObserver(redraw);observer.observe(canvas);redraw();
  function change(next){active=null;lines=next;onChange(lines);redraw();}
  return {undo(){change(lines.slice(0,-1));},clear(){change([]);},destroy(){observer.disconnect();canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end);canvas.removeEventListener('lostpointercapture',end);}};
}
