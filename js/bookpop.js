/* ---------- Cửa sổ xem trang sách (mở từ các link "tr. …"): kéo, đổi cỡ, phóng to / thu nhỏ ---------- */
{
const $=id=>document.getElementById(id);
const LS='bkpop-geo';const st={pg:0,label:'',zoom:1,task:null,rendering:0};
const pop=document.createElement('div');pop.className='bkpop';pop.id='bkpop';pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Trang sách');
pop.innerHTML=`<div class="bkhead" id="bkhead">
  <div class="bkt"><b id="bktitle">Sách</b><span id="bklab"></span></div>
  <div class="bkbar">
    <button type="button" data-bk="prev" title="Trang trước">‹</button><button type="button" data-bk="next" title="Trang sau">›</button><i></i>
    <button type="button" data-bk="out" title="Thu nhỏ">−</button><span class="bkz" id="bkz">100%</span><button type="button" data-bk="in" title="Phóng to">+</button>
    <button type="button" data-bk="fit" class="w" title="Vừa chiều ngang cửa sổ">↔</button><i></i>
    <button type="button" data-bk="reader" class="w" title="Mở trang này trong trình đọc sách">⤢</button>
    <button type="button" data-bk="close" title="Đóng (Esc)">✕</button>
  </div></div>
  <div class="bkbody" id="bkbody"><canvas id="bkcv"></canvas><div class="bkmsg" id="bkmsg" hidden></div></div>
  <span class="bkrs" id="bkrs" title="Kéo để đổi kích thước" aria-hidden="true"></span>`;
document.body.appendChild(pop);
const mobile=()=>innerWidth<700;
function geo(){let g=null;try{g=JSON.parse(localStorage.getItem(LS))}catch(e){}
  const W=innerWidth,H=innerHeight;
  if(mobile())return {x:0,y:Math.round(H*.3),w:W,h:Math.round(H*.7)};
  g=g||{w:Math.min(620,Math.round(W*.46)),h:Math.round(H*.82)};g.w=Math.min(Math.max(320,g.w),W-16);g.h=Math.min(Math.max(260,g.h),H-16);
  if(g.x==null){g.x=W-g.w-16;g.y=Math.round((H-g.h)/2)}
  g.x=Math.min(Math.max(0,g.x),W-80);g.y=Math.min(Math.max(0,g.y),H-48);return g}
function place(g){Object.assign(pop.style,{left:g.x+'px',top:g.y+'px',width:g.w+'px',height:g.h+'px'})}
function saveGeo(){if(mobile())return;const r=pop.getBoundingClientRect();try{localStorage.setItem(LS,JSON.stringify({x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}))}catch(e){}}
function msg(t){$('bkmsg').innerHTML=t;$('bkmsg').hidden=!t;$('bkcv').style.display=t?'none':''}
let waitT=null;
async function render(){const B=window.__book;
  $('bktitle').textContent='Sách tr. '+st.pg;$('bkz').textContent=Math.round(st.zoom*100)+'%';
  if(!B||!B.ready()){msg('Chưa mở file sách. <button type="button" class="bkopen" data-bk="file">Chọn file Syntax.pdf</button><br><small>Mở một lần, lần sau trang tự nhớ file.</small>');
    clearInterval(waitT);waitT=setInterval(()=>{if(window.__book&&window.__book.ready()){clearInterval(waitT);render()}},800);return}
  msg('');st.off=B.off();const n=st.pg+st.off;if(n<1||n>B.total()){msg('Không có trang này trong file.');return}
  const my=++st.rendering;const page=await B.page(n);if(my!==st.rendering)return;
  const body=$('bkbody'),base=page.getViewport({scale:1});
  const w=Math.max(200,(body.clientWidth-2)*st.zoom),sc=w/base.width,vp=page.getViewport({scale:sc}),dpr=Math.min(2.5,window.devicePixelRatio||1);
  const cv=$('bkcv');
  if(st.task)try{st.task.cancel()}catch(e){}
  const off=document.createElement('canvas');off.width=Math.floor(vp.width*dpr);off.height=Math.floor(vp.height*dpr);
  st.task=page.render({canvasContext:off.getContext('2d'),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null});
  try{await st.task.promise}catch(e){return}
  if(my!==st.rendering)return;
  cv.width=off.width;cv.height=off.height;cv.getContext('2d').drawImage(off,0,0);cv.style.width=vp.width+'px';cv.style.height=vp.height+'px'}
function open(pg,label){const was=!pop.hidden;if(st.pg!==pg){st.pg=pg;$('bkbody').scrollTo(0,0)}st.label=label||'';
  $('bklab').textContent=st.label?' · '+st.label:'';
  if(!was){place(geo());pop.hidden=false}
  pop.classList.remove('flash');void pop.offsetWidth;pop.classList.add('flash');render()}
function close(){pop.hidden=true;clearInterval(waitT)}
function zoomTo(z,cx,cy){const body=$('bkbody'),r=body.getBoundingClientRect();const ox=(cx==null?r.width/2:cx-r.left),oy=(cy==null?r.height/2:cy-r.top);
  const fx=(body.scrollLeft+ox)/body.scrollWidth,fy=(body.scrollTop+oy)/body.scrollHeight;st.zoom=Math.min(5,Math.max(.4,z));
  render().then(()=>{body.scrollLeft=fx*body.scrollWidth-ox;body.scrollTop=fy*body.scrollHeight-oy})}
/* bấm link tr. … ở bất kỳ đâu (trừ trong trình đọc) → mở cửa sổ */
document.addEventListener('click',e=>{const a=e.target.closest('a.qbook');if(!a||!a.dataset.pg)return;
  e.preventDefault();e.stopImmediatePropagation();open(+a.dataset.pg,a.classList.contains('qref')?a.textContent.replace(/\s*tr\.\s*\d+\s*$/,''):'')},true);
pop.addEventListener('click',e=>{const b=e.target.closest('[data-bk]');if(!b)return;const k=b.dataset.bk;
  if(k==='close')close();else if(k==='prev'){st.pg--;$('bkbody').scrollTo(0,0);render()}else if(k==='next'){st.pg++;$('bkbody').scrollTo(0,0);render()}
  else if(k==='in')zoomTo(st.zoom*1.25);else if(k==='out')zoomTo(st.zoom/1.25);else if(k==='fit'){st.zoom=1;render()}
  else if(k==='reader'){const B=window.__book;if(B&&B.ready()){close();location.hash='p'+(st.pg+B.off())}}
  else if(k==='file'){const f=$('file');if(f)f.click()}});
document.addEventListener('keydown',e=>{if(!pop.hidden&&e.key==='Escape'&&!document.querySelector('.te-modal:not([hidden]),#imgview:not([hidden])')){close()}});
/* kéo cửa sổ bằng thanh tiêu đề */
$('bkhead').addEventListener('pointerdown',e=>{if(e.target.closest('button')||mobile())return;e.preventDefault();const r=pop.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
  const mv=ev=>{pop.style.left=Math.min(Math.max(-r.width+80,r.left+ev.clientX-sx),innerWidth-80)+'px';pop.style.top=Math.min(Math.max(0,r.top+ev.clientY-sy),innerHeight-48)+'px'};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);saveGeo()};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
/* đổi kích thước bằng góc phải dưới */
$('bkrs').addEventListener('pointerdown',e=>{e.preventDefault();const r=pop.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
  const mv=ev=>{if(mobile()){const h=Math.max(200,Math.min(innerHeight-40,r.height-(ev.clientY-sy)));pop.style.height=h+'px';pop.style.top=(innerHeight-h)+'px';return}
    pop.style.width=Math.max(300,Math.min(innerWidth-r.left,r.width+ev.clientX-sx))+'px';pop.style.height=Math.max(220,Math.min(innerHeight-r.top,r.height+ev.clientY-sy))+'px'};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);saveGeo();render()};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
let rsT=null;new ResizeObserver(()=>{if(pop.hidden)return;clearTimeout(rsT);rsT=setTimeout(render,120)}).observe($('bkbody'));
/* kéo để di chuyển trong trang khi phóng to; Ctrl/⌘ + lăn chuột hoặc chụm 2 ngón để phóng to */
const body=$('bkbody');const P=new Map();let pinch=null;
body.addEventListener('pointerdown',e=>{P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(e.pointerType==='mouse'&&e.button===0){body.setPointerCapture(e.pointerId);body.classList.add('grab')}
  if(P.size===2){const [a,b]=[...P.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:st.zoom,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}}});
body.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;
  if(pinch&&P.size===2){P.set(e.pointerId,{x:e.clientX,y:e.clientY});const [a,b]=[...P.values()];const k=Math.hypot(a.x-b.x,a.y-b.y)/pinch.d;$('bkcv').style.transform=`scale(${k})`;$('bkcv').style.transformOrigin='0 0';pinch.k=k;return}
  if(e.pointerType==='mouse'&&body.classList.contains('grab')){body.scrollLeft-=e.clientX-p.x;body.scrollTop-=e.clientY-p.y;P.set(e.pointerId,{x:e.clientX,y:e.clientY})}});
const endP=e=>{P.delete(e.pointerId);body.classList.remove('grab');if(pinch&&P.size<2){const k=pinch.k||1;$('bkcv').style.transform='';if(Math.abs(k-1)>.02)zoomTo(pinch.z*k,pinch.cx,pinch.cy);pinch=null}};
body.addEventListener('pointerup',endP);body.addEventListener('pointercancel',endP);
body.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();zoomTo(st.zoom*(e.deltaY<0?1.15:1/1.15),e.clientX,e.clientY)},{passive:false});
addEventListener('resize',()=>{if(!pop.hidden)place(geo())});
/* số trang lệch (trang sách → trang PDF) được dò lại sau khi lập chỉ mục: nếu đổi thì vẽ lại */
setInterval(()=>{const B=window.__book;if(!pop.hidden&&B&&B.ready()&&st.off!=null&&B.off()!==st.off)render()},1000);
window.BookPop={open,close};
}
