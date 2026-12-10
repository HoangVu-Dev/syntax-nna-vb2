{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Mục lục theo số trang in trong sách; trang PDF = trang sách + OFF (đo được trên file của bạn) */
let OFF=10; /* tự dò lại sau khi lập chỉ mục */
const CH=[
 {n:-1,t:"Contents & Prefaces",vi:"Mục lục, lời nói đầu",pdf:1,s:"i",j:[]},
 {n:0,t:"Introduction",vi:"Mở đầu",s:1,j:[]},
 {n:1,t:"Sentence structure: constituents",vi:"Thành tố",s:6,j:[["Exercises",19],["Discussion",20],["Further exercises",23]]},
 {n:2,t:"Sentence structure: functions",vi:"Chức năng",s:24,j:[["Summary",38],["Exercises",38],["Discussion",40],["Further exercises",43]]},
 {n:3,t:"Sentence structure: categories",vi:"Từ loại & cụm",s:46,j:[["Exercises",62],["Discussion",63],["Further exercises",65]]},
 {n:4,t:"The basic Verb Phrase",vi:"Cụm động từ cơ bản",s:67,j:[["Summary",79],["Exercises",80],["Discussion",82],["Further exercises",85]]},
 {n:5,t:"Adverbials and other matters",vi:"Trạng ngữ",s:87,j:[["Exercises",103],["Discussion",104],["Further exercises",109]]},
 {n:6,t:"More on verbs: auxiliary VPs",vi:"Trợ động từ",s:111,j:[["Part II",125],["Exercises",135],["Discussion",135],["Further exercises",138]]},
 {n:7,t:"The structure of Noun Phrases",vi:"Cấu trúc NP",s:141,j:[["Exercises",160],["Discussion",161],["Further exercises",163],["Appendix: one",165]]},
 {n:8,t:"Sentences within sentences",vi:"Câu trong câu",s:171,j:[["Exercises",191],["Discussion",192],["Further exercises",194]]},
 {n:9,t:"Wh-clauses",vi:"Mệnh đề wh",s:196,j:[["Relative clauses",204],["Exercises",216],["Discussion",218],["Further exercises",220]]},
 {n:10,t:"Non-finite clauses",vi:"Mệnh đề không chia",s:224,j:[["Part II",232],["Exercises",247],["Discussion",249],["Further exercises",251]]},
 {n:11,t:"Languages, sentences and grammars",vi:"Ngôn ngữ & ngữ pháp",s:254,j:[["Grammars",262]]},
 {n:12,t:"Further reading & Index",vi:"Tài liệu thêm, chỉ mục",s:269,j:[["Index",271]]}
];
const pdfOf=b=>b+OFF;
let curName='',pdf=null,N=0,texts=[],items=[],page=1,results=[],rcur=-1,fitMode='page',zoom=1,renderTask=null,thumbsDone=false;
const chStart=c=>c.pdf||pdfOf(c.s);
function chEnd(i){return i+1<CH.length?chStart(CH[i+1])-1:N}
function chOf(p){let k=0;CH.forEach((c,i)=>{if(p>=chStart(c))k=i});return k}
const bookPage=p=>p-OFF>=1?String(p-OFF):'—';

/* ---------- home cards ---------- */
function renderCards(){$('cards').innerHTML=CH.map((c,i)=>{const end=i+1<CH.length?CH[i+1].s-1:'';
  const pg=c.n<0?'sách tr. i–xiv':'sách tr. '+c.s+(end?'–'+end:'');
  const lk=c.j.filter(x=>/Exercises|Discussion/.test(x[0])).map(x=>`<button type="button" class="${x[0]==='Discussion'?'ans':''}" data-p="${pdfOf(x[1])}">${x[0]==='Discussion'?'Đáp án':esc(x[0])}</button>`).join('');
  return `<article class="ccard" role="link" tabindex="0" data-p="${chStart(c)}" aria-label="Đọc ${esc(c.t)}"><div class="no${c.n<1?' lt':''}">${c.n<0?'i':c.n}</div><div class="cb"><h2>${esc(c.t)}</h2><div class="pg">${esc(c.vi)} · ${pg}</div>${lk?`<div class="lk">${lk}</div>`:''}</div></article>`}).join('')}renderCards();
$('cards').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('ccard')){e.preventDefault();e.target.click()}});
$('cards').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;if(!pdf){$('file').click();return}location.hash='p'+b.dataset.p});
$('chsel').innerHTML=CH.map((c,i)=>`<option value="${i}">${c.n>0?c.n+'. ':''}${esc(c.t)}</option>`).join('');
$('chsel').onchange=()=>{location.hash='p'+chStart(CH[$('chsel').value])};

/* ---------- loading ---------- */
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
function setStat(t,frac){$('stat').textContent=t;const m=$('meter');if(frac==null){m.hidden=true}else{m.hidden=false;m.firstElementChild.style.width=(frac*100)+'%'}}
function idb(){return new Promise((ok,no)=>{try{const r=indexedDB.open('asr-reader',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}})}
async function saveFile(name,buf,ver){try{const db=await idb();db.transaction('f','readwrite').objectStore('f').put({name,buf,ver:ver||'local'},'pdf')}catch(e){}}
async function loadSaved(){try{const db=await idb();return await new Promise(ok=>{const r=db.transaction('f').objectStore('f').get('pdf');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)})}catch(e){return null}}
window.__book={ready:()=>!!pdf,page:n=>pdf.getPage(n),off:()=>OFF,total:()=>N};
async function openBuf(buf,name,save,ver){
  try{
    setStat('Đang mở '+name+'…',0);
    if(save)saveFile(name,buf.slice(0),ver);
    curName=name;loadAnn();
    pdf=await pdfjsLib.getDocument({data:new Uint8Array(buf.slice(0))}).promise;N=pdf.numPages;
    texts=new Array(N+1).fill('');items=new Array(N+1);thumbsDone=false;
    $('drop').hidden=true;
    route();
    drawThumbs();
    await indexAll(name);
  }catch(err){pdf=null;setStat('Không mở được file: '+(err&&err.message||err),null);$('drop').hidden=false}
}
async function indexAll(name){
  for(let p=1;p<=N;p++){
    const pg=await pdf.getPage(p);const tc=await pg.getTextContent();
    let s='',it=[];
    for(const o of tc.items){if(!('str' in o))continue;it.push({a:s.length,str:o.str,tr:o.transform,w:o.width,h:o.height});s+=o.str;if(o.hasEOL)s+=' ';else if(o.str&&!/\s$/.test(o.str))s+='';}
    texts[p]=s.replace(/[‘’]/g,"'").replace(/[“”]/g,'"');items[p]=it;
    if(p%5===0||p===N)setStat(`Đang lập chỉ mục chữ: ${p}/${N} trang`,p/N);
    if(p%10===0)await new Promise(r=>setTimeout(r));
  }
  const votes={};for(let p=1;p<=N;p++){const tk=texts[p].trim().split(/\s+/);for(const t of [tk[0],tk[tk.length-1]])if(/^\d{1,3}$/.test(t||'')){const o=p-(+t);if(o>=0&&o<60)votes[o]=(votes[o]||0)+1}}
  const best=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0];
  if(best&&best[1]>N/4&&+best[0]!==OFF){OFF=+best[0];renderCards();drawThumbs();if($('v-view').classList.contains('on'))show(page)}
  setStat(`${name} · ${N} trang · trang sách 1 = PDF ${1+OFF} · sẵn sàng tìm kiếm`,null);
  $('q').disabled=false;$('sbtn').disabled=false;$('q2').disabled=false;
}
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;openBuf(await f.arrayBuffer(),f.name,true);e.target.value=''};
const drop=$('drop');
['dragenter','dragover'].forEach(t=>document.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over')}));
['dragleave','drop'].forEach(t=>document.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('over')}));
document.addEventListener('drop',async e=>{const f=[...(e.dataTransfer?.files||[])].find(f=>/pdf$/i.test(f.name));if(f)openBuf(await f.arrayBuffer(),f.name,true)});

async function drawThumbs(){return;
  for(let i=0;i<CH.length;i++){
    const p=chStart(CH[i]);if(!pdf||p>N)continue;
    try{const pg=await pdf.getPage(p);const vp=pg.getViewport({scale:.5});const cv=$('th'+i);cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}catch(e){}
  }
  thumbsDone=true;
}

/* ---------- viewer ---------- */
function topH(){document.documentElement.style.setProperty('--toph',document.querySelector('.top').offsetHeight+'px')}
let lastP=0;
/* chuyển trang → về đầu trang PDF, dù phần cuộn là khung đọc, khung toàn màn hình hay cả trang web (điện thoại) */
function toTop(){const wrap=$('wrap');wrap.scrollTop=0;wrap.scrollLeft=Math.max(0,(wrap.scrollWidth-wrap.clientWidth)/2);
  let el=wrap.parentElement;while(el&&el!==document.body){if(el.scrollTop>0)el.scrollTop=0;el=el.parentElement}
  const top=$('stage').getBoundingClientRect().top;if(top<0||window.scrollY>0&&top>0)window.scrollTo({top:Math.max(0,window.scrollY+top),behavior:'auto'})}
async function show(p){
  if(!pdf)return;p=Math.max(1,Math.min(N,p));page=p;
  const ci=chOf(p),c=CH[ci],s=chStart(c),e=chEnd(ci);
  $('chsel').value=ci;
  $('jumps').innerHTML=`<button class="btn" data-p="${s}">Đầu chương</button>`+c.j.map(x=>`<button class="btn" data-p="${pdfOf(x[1])}">${x[0]==='Discussion'?'Discussion (đáp án)':esc(x[0])}</button>`).join('')+(window.hasExam&&window.hasExam('fx-'+c.n)?`<a class="btn fxbtn" href="#de-fx-${c.n}" title="Bài tập thêm có đáp án, tự soạn theo mẫu bài tập chương này">✎ Luyện thêm (có đáp án)</a>`:'');
  $('pinfo').innerHTML=`${c.n>0?`<span class="bd">Ch. ${c.n}</span>`:''}<span class="tx">${esc(c.t)}</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;$('zpct').textContent=Math.round(zoom*100)+'%';$('pinfo').title=(c.n>0?'Chương '+c.n+': ':'')+c.t+' · trang sách '+bookPage(p)+' (PDF '+p+')';
  $('cprog').style.width=((p-s+1)/Math.max(1,e-s+1)*100)+'%';
  $('prev').disabled=$('tprev').disabled=p<=1;$('next').disabled=$('tnext').disabled=p>=N;if(document.activeElement!==$('pgin'))$('pgin').value=p-OFF>=1?p-OFF:'';$('pgtot').textContent='/ '+(N-OFF);
  const pg=await pdf.getPage(p);const base=pg.getViewport({scale:1});
  const wrap=$('wrap');const W=wrap.clientWidth-32,H=wrap.clientHeight-32;
  let sc=fitMode==='page'?Math.min(W/base.width,(H>200?H:W*1.5)/base.height):W/base.width;sc=Math.max(.3,sc*zoom);
  const vp=pg.getViewport({scale:sc});const dpr=window.devicePixelRatio||1;
  const cv=$('cv');cv.width=Math.floor(vp.width*dpr);cv.height=Math.floor(vp.height*dpr);cv.style.width=vp.width+'px';cv.style.height=vp.height+'px';
  const sh=$('sheet');sh.style.width=vp.width+'px';if(p!==lastP){lastP=p;toTop();toTop.pending=true}sh.querySelectorAll('.hl').forEach(h=>h.remove());
  if(renderTask)try{renderTask.cancel()}catch(e){}
  renderTask=pg.render({canvasContext:cv.getContext('2d'),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null});
  try{await renderTask.promise}catch(e){return}
  if(page!==p)return;
  if(p===lastP&&toTop.pending){toTop.pending=false;toTop()}
  drawHL(p,vp);
  sizeInk(vp);drawInk();drawNotes();
}
function drawHL(p,vp){
  const it=items[p];if(!it)return;const sh=$('sheet');
  results.forEach((r,k)=>{if(r.p!==p)return;
    const a=r.i,b=r.i+r.len;
    for(const o of it){const oa=o.a,ob=o.a+o.str.length;if(ob<=a||oa>=b||!o.str.length)continue;
      const f0=(Math.max(a,oa)-oa)/o.str.length,f1=(Math.min(b,ob)-oa)/o.str.length;
      const x=o.tr[4],y=o.tr[5],h=o.h||Math.hypot(o.tr[2],o.tr[3]);
      const rc=vp.convertToViewportRectangle([x+o.w*f0,y-h*.2,x+o.w*f1,y+h*.85]);
      const d=document.createElement('div');d.className='hl'+(k===rcur?' cur':'');
      d.style.left=Math.min(rc[0],rc[2])+'px';d.style.top=Math.min(rc[1],rc[3])+'px';d.style.width=Math.abs(rc[2]-rc[0])+'px';d.style.height=Math.abs(rc[3]-rc[1])+'px';
      sh.appendChild(d);if(k===rcur)requestAnimationFrame(()=>d.scrollIntoView({block:'center',inline:'nearest'}));
    }
  });
}
$('jumps').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)location.hash='p'+b.dataset.p});
$('prev').onclick=()=>location.hash='p'+(page-1);
$('next').onclick=()=>location.hash='p'+(page+1);
$('tprev').onclick=()=>$('prev').click();$('tnext').onclick=()=>$('next').click();
$('pgin').addEventListener('keydown',e=>{if(e.key==='Enter'){const v=parseInt($('pgin').value,10);if(v>=1){location.hash='p'+Math.min(N,v+OFF)}$('pgin').blur()}});
const FITP=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>`,FITW=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/></svg>`;
$('fit').onclick=()=>{fitMode=fitMode==='page'?'width':'page';$('fit').innerHTML=fitMode==='page'?FITP:FITW;$('fit').title=fitMode==='page'?'Đang: vừa trang — bấm để vừa chiều ngang':'Đang: vừa chiều ngang — bấm để vừa trang';zoom=1;show(page)};
$('zi').onclick=()=>{zoom=Math.min(3,zoom*1.2);show(page)};
$('zo').onclick=()=>{zoom=Math.max(.4,zoom/1.2);show(page)};
document.addEventListener('keydown',e=>{if(!$('modal').hidden){if(e.key==='Escape')closeNote();return}if(!$('vpanel').hidden){if(e.key==='Escape')closeMenu(true);return}if(!$('v-view').classList.contains('on')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
  if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();$('next').click()}
  if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();$('prev').click()}});
let sx=null;$('wrap').addEventListener('touchstart',e=>{sx=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
$('wrap').addEventListener('touchend',e=>{if(tool!=='view'||sx==null||zoom>1||fitMode!=='page')return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>60)(dx<0?$('next'):$('prev')).click();sx=null});
let rt;window.addEventListener('resize',()=>{topH();clearTimeout(rt);rt=setTimeout(()=>{if($('v-view').classList.contains('on'))show(page)},150)});



const FSIN=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`,FSOUT=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>`;
function isFs(){return !!document.fullscreenElement||$('stage').classList.contains('fsx')}
function fsUI(){$('fs').innerHTML=isFs()?FSOUT:FSIN;$('fs').title=isFs()?'Thoát toàn màn hình (F / Esc)':'Toàn màn hình (F)';setTimeout(()=>show(page),80)}
async function toggleFs(){const st=$('stage');
  if(document.fullscreenElement){try{await document.exitFullscreen()}catch(e){}return}
  if(st.classList.contains('fsx')){st.classList.remove('fsx');fsUI();return}
  try{await st.requestFullscreen()}catch(e){st.classList.add('fsx');fsUI()}}
$('fs').onclick=toggleFs;
document.addEventListener('fullscreenchange',fsUI);
document.addEventListener('keydown',e=>{if(!$('v-view').classList.contains('on')||!$('modal').hidden||!$('vpanel').hidden||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
  if(e.key==='f'||e.key==='F'){e.preventDefault();toggleFs()}
  if(e.key==='Escape'&&$('stage').classList.contains('fsx')){$('stage').classList.remove('fsx');fsUI()}});

/* ---------- mục lục / kết quả / ghi chú trên slide ---------- */
function buildMenu(){const cur=chOf(page);
  $('chmenu').innerHTML=CH.map((c,i)=>{const end=i+1<CH.length?CH[i+1].s-1:'';
    const pg=c.n<0?'i–xiv':'tr. '+c.s+(end?'–'+end:'');
    const subs=c.j.length?`<div class="subs">${c.j.map(x=>`<button type="button" role="menuitem" data-p="${pdfOf(x[1])}">${x[0]==='Discussion'?'Đáp án':esc(x[0])}</button>`).join('')}</div>`:'';
    return `<div class="grp${i===cur?' cur':''}"><button type="button" class="it" role="menuitem" data-p="${chStart(c)}"><span class="n">${c.n>0?c.n:''}</span><span class="t">${esc(c.t)}</span><span class="pg">${pg}</span></button>${subs}</div>`}).join('')}
function setTab(t){document.querySelectorAll('.ptabs [role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));document.querySelectorAll('.pbody').forEach(p=>p.hidden=p.dataset.pane!==t);
  document.querySelectorAll('.ropts [data-opt]').forEach(b=>b.setAttribute('aria-pressed',$(b.dataset.opt).checked))}
function openMenu(t='toc'){buildMenu();setTab(t);$('vpanel').hidden=false;$('pinfo').setAttribute('aria-expanded',t==='toc');$('tocbtn').setAttribute('aria-expanded','true');
  if(t==='toc'){const c=$('chmenu').querySelector('.grp.cur .it');if(c){c.scrollIntoView({block:'center'});c.focus({preventScroll:true})}}}
function closeMenu(focus){if($('vpanel').hidden)return;$('vpanel').hidden=true;$('pinfo').setAttribute('aria-expanded','false');$('tocbtn').setAttribute('aria-expanded','false');if(focus)$('pinfo').focus()}
$('pinfo').onclick=()=>$('vpanel').hidden?openMenu('toc'):closeMenu();
$('tocbtn').onclick=()=>$('vpanel').hidden?openMenu('toc'):closeMenu();
$('pclose').onclick=()=>closeMenu(true);
document.querySelector('.ptabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)});
document.querySelector('.ropts').addEventListener('click',e=>{const b=e.target.closest('[data-opt]');if(!b)return;const c=$(b.dataset.opt);c.checked=!c.checked;b.setAttribute('aria-pressed',c.checked);if($('q2').value.trim()){lastQ='';doSearch($('q2').value)}});
$('chmenu').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;closeMenu();location.hash='p'+b.dataset.p});
$('mynotes').addEventListener('click',()=>closeMenu());
$('res').addEventListener('click',()=>{if(innerWidth<700)closeMenu()});
document.addEventListener('pointerdown',e=>{if(!$('vpanel').hidden&&!$('vpanel').contains(e.target)&&!$('pinfo').contains(e.target)&&!$('tocbtn').contains(e.target)&&!$('modal').contains(e.target))closeMenu();
  if(!$('tools').hidden&&!$('trayw').contains(e.target)&&!$('modal').contains(e.target)&&!$('ink').contains(e.target)&&!$('sheet').contains(e.target))trayClose()});
$('vpanel').addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu(true);return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!e.target.closest('#chmenu'))return;e.preventDefault();e.stopPropagation();const it=[...$('chmenu').querySelectorAll('button')];const k=it.indexOf(document.activeElement);const n=it[(k+(e.key==='ArrowDown'?1:-1)+it.length)%it.length];n&&n.focus()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')e.stopPropagation()});
/* khay công cụ vẽ */
function trayClose(){$('tools').hidden=true;$('penbtn').setAttribute('aria-expanded','false')}
$('penbtn').onclick=()=>{const h=$('tools').hidden;$('tools').hidden=!h;$('penbtn').setAttribute('aria-expanded',h)};
/* thanh tiến độ: bấm để nhảy trong chương */
$('vprog').addEventListener('click',e=>{if(!pdf)return;const r=$('vprog').getBoundingClientRect();const f=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));const ci=chOf(page),s0=chStart(CH[ci]),e0=chEnd(ci);location.hash='p'+Math.round(s0+f*(e0-s0))});
/* ---------- vẽ, tẩy, ghi chú ---------- */
const PEN=['#d6336c','#1c7ed6','#2b8a3e','#111111'],HLC=['#ffe14d','#8ce99a','#74c0fc','#ffa8a8'],NOTEC=['#fff3a3','#ffd8a8','#ffd6e7','#e5dbff','#d0ebff','#c3fae8','#d3f9d8','#ffffff'];
let tool='view',color=PEN[0],ann={},undoS={},vpW=1,vpH=1,drawing=null,editId=null,noteXY=null,noteC=NOTEC[0];
const annKey=()=>'asr-ann:'+curName;
function loadAnn(){try{ann=JSON.parse(localStorage.getItem(annKey())||'{}')||{}}catch(e){ann={}}undoS={};listNotes()}
function saveAnn(){try{localStorage.setItem(annKey(),JSON.stringify(ann))}catch(e){setStat('Không lưu được ghi chú (bộ nhớ trình duyệt bị chặn hoặc đầy).',null)}listNotes()}
const pa=p=>ann[p]||(ann[p]={s:[],n:[]});
function snap(p){const a=pa(p);(undoS[p]||(undoS[p]=[])).push(JSON.stringify(a));if(undoS[p].length>40)undoS[p].shift()}
function swatches(){const nt=tool==='note',set=nt?NOTEC:tool==='hl'?HLC:PEN;
  if(nt){$('swatches').innerHTML=set.map(c=>`<button class="sw nsw" style="background:${c}" data-nc="${c}" aria-label="Màu nền ghi chú" aria-pressed="${c===noteC}"></button>`).join('')}
  else{if(!set.includes(color))color=set[0];$('swatches').innerHTML=set.map(c=>`<button class="sw" style="background:${c}" data-c="${c}" aria-label="Màu ${c}" aria-pressed="${c===color}"></button>`).join('')}
  $('swatches').style.display=(tool==='pen'||tool==='hl'||nt)?'flex':'none';$('size').style.display=(tool==='pen'||tool==='hl')?'':'none'}
$('swatches').addEventListener('click',e=>{const n=e.target.closest('[data-nc]');if(n){noteC=n.dataset.nc;swatches();return}const b=e.target.closest('[data-c]');if(b){color=b.dataset.c;swatches()}});
$('tools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');if(!b)return;tool=b.dataset.tool;
  document.querySelectorAll('#tools [data-tool]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('penbtn').classList.toggle('on',tool!=='view');$('sheet').dataset.tool=tool;swatches()});
function sizeInk(vp){vpW=vp.width;vpH=vp.height;const c=$('ink'),d=window.devicePixelRatio||1;c.width=Math.floor(vpW*d);c.height=Math.floor(vpH*d)}
function strokePath(g,st){const d=window.devicePixelRatio||1;g.save();g.scale(d,d);g.lineCap='round';g.lineJoin='round';g.strokeStyle=st.c;g.lineWidth=st.w*vpW;g.globalAlpha=st.h?.38:1;g.globalCompositeOperation=st.h?'multiply':'source-over';
  g.beginPath();st.p.forEach((q,i)=>{const x=q[0]*vpW,y=q[1]*vpH;i?g.lineTo(x,y):g.moveTo(x,y)});if(st.p.length===1)g.lineTo(st.p[0][0]*vpW+.1,st.p[0][1]*vpH);g.stroke();g.restore()}
function drawInk(){const c=$('ink'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);const a=ann[page];if(a)a.s.forEach(st=>strokePath(g,st));if(drawing&&drawing.p)strokePath(g,drawing)}
function pos(e){const r=$('ink').getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
function eraseAt(q){const a=ann[page];if(!a)return false;const R=14/vpW;const before=a.s.length;
  a.s=a.s.filter(st=>!st.p.some((t,i)=>{const u=st.p[i+1]||t;const dx=u[0]-t[0],dy=(u[1]-t[1])*vpH/vpW;const L=dx*dx+dy*dy;let k=L?(((q[0]-t[0])*dx+(q[1]-t[1])*vpH/vpW*dy)/L):0;k=Math.max(0,Math.min(1,k));const ex=t[0]+k*dx-q[0],ey=(t[1]-q[1])*vpH/vpW+k*dy;return ex*ex+ey*ey<R*R}));
  return a.s.length!==before}
const ink=$('ink');let erased=false;
ink.addEventListener('pointerdown',e=>{if(!pdf||tool==='view'||tool==='note')return;e.preventDefault();ink.setPointerCapture(e.pointerId);const q=pos(e);
  if(tool==='erase'){snap(page);erased=eraseAt(q);if(!erased)undoS[page].pop();drawing={erase:1};drawInk();return}
  drawing={c:color,w:(+$('size').value)*(tool==='hl'?4:1)/vpW,h:tool==='hl'?1:0,p:[q]}});
ink.addEventListener('pointermove',e=>{if(!drawing)return;const q=pos(e);
  if(drawing.erase){if(eraseAt(q)){if(!erased){snap(page);erased=true}drawInk()}return}
  drawing.p.push([+q[0].toFixed(4),+q[1].toFixed(4)]);drawInk()});
function endDraw(){if(!drawing)return;if(drawing.erase){if(erased)saveAnn();erased=false;drawing=null;return}
  snap(page);pa(page).s.push(drawing);drawing=null;saveAnn();drawInk()}
ink.addEventListener('pointerup',endDraw);ink.addEventListener('pointercancel',endDraw);
$('undo').onclick=()=>{const u=undoS[page];if(!u||!u.length)return;ann[page]=JSON.parse(u.pop());saveAnn();drawInk();drawNotes()};
$('clearp').onclick=()=>{const a=ann[page],b=$('clearp');if(!a||(!a.s.length&&!a.n.length))return;if(b.classList.contains('arm')){snap(page);ann[page]={s:[],n:[]};saveAnn();drawInk();drawNotes();b.classList.remove('arm');b.title='Xóa mọi nét vẽ và ghi chú của trang (bấm 2 lần)'}else{b.classList.add('arm');b.title='Bấm lần nữa để xóa';setTimeout(()=>b.classList.remove('arm'),2500)}};
/* notes: hộp chữ đặt thẳng trên trang — bấm chỗ nào gõ chỗ đó */
const nfs=()=>Math.max(12,Math.min(24,vpW*.022));
function noteHTML(n){return `<div class="note" data-id="${n.id}" style="left:${n.x*100}%;top:${n.y*100}%;${n.fw?`width:${(n.w*100).toFixed(2)}%;`:''}--nb:${n.c};font-size:${nfs()}px">
  <div class="nbar"><span class="ngrip" title="Kéo để di chuyển" aria-label="Kéo để di chuyển">⠿</span>${NOTEC.map(c=>`<button type="button" class="ndot" style="background:${c}" data-nc="${c}" aria-label="Đổi màu nền"${c===n.c?' aria-pressed="true"':''}></button>`).join('')}<span class="grow"></span><button type="button" class="nx" data-nx="1" title="Xoá ghi chú" aria-label="Xoá ghi chú">✕</button></div>
  <textarea class="ntx" rows="1" placeholder="Gõ ghi chú…" spellcheck="false">${esc(n.t)}</textarea><span class="nrs" title="Kéo để đổi độ rộng · bấm đúp để tự vừa chữ" aria-hidden="true"></span></div>`}
let nctx=null;
function fitTx(t){const nt=t.closest('.note'),n=nt&&nById(nt.dataset.id);
  if(nt&&!(n&&n.fw)){if(!nctx)nctx=document.createElement('canvas').getContext('2d');const cs=getComputedStyle(t);nctx.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const lines=(t.value||t.placeholder).split('\n'),tw=Math.max(...lines.map(l=>nctx.measureText(l||' ').width)),pad=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight)+4;
    const maxW=$('sheet').clientWidth*.45;nt.style.width=Math.ceil(Math.min(maxW,Math.max(48,tw+pad)))+'px'}
  t.style.height='auto';t.style.height=t.scrollHeight+'px'}
function drawNotes(){const a=ann[page];$('notes').innerHTML=(a?a.n:[]).map(noteHTML).join('');$('notes').querySelectorAll('.ntx').forEach(fitTx)}
const nById=id=>(ann[page]&&ann[page].n||[]).find(x=>x.id===id);
let nSnap=null,nTimer=null;
function newNote(x,y){snap(page);const n={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),x:+x.toFixed(4),y:+y.toFixed(4),t:'',c:noteC};
  pa(page).n.push(n);const d=document.createElement('div');d.innerHTML=noteHTML(n);const el=d.firstElementChild;$('notes').appendChild(el);const t=el.querySelector('.ntx');fitTx(t);nSnap=n.id;t.focus()}
$('sheet').addEventListener('click',e=>{if(!pdf)return;const nt=e.target.closest('.note');
  if(nt){if(tool==='erase'){snap(page);pa(page).n=pa(page).n.filter(n=>n.id!==nt.dataset.id);saveAnn();drawNotes()}return}
  if(tool!=='note')return;const r=$('sheet').getBoundingClientRect();newNote(Math.min(.98,(e.clientX-r.left)/r.width),Math.min(.98,(e.clientY-r.top)/r.height))});
$('notes').addEventListener('focusin',e=>{const nt=e.target.closest('.note');if(!nt)return;nt.classList.add('on');if(e.target.classList.contains('ntx')&&nSnap!==nt.dataset.id){snap(page);nSnap=nt.dataset.id}});
$('notes').addEventListener('focusout',e=>{const nt=e.target.closest('.note');if(!nt)return;setTimeout(()=>{if(nt.contains(document.activeElement))return;nt.classList.remove('on');nSnap=null;
  const n=nById(nt.dataset.id);if(n&&!n.t.trim()){pa(page).n=pa(page).n.filter(x=>x!==n);nt.remove()}saveAnn()},0)});
$('notes').addEventListener('input',e=>{if(!e.target.classList.contains('ntx'))return;const n=nById(e.target.closest('.note').dataset.id);if(!n)return;n.t=e.target.value;fitTx(e.target);clearTimeout(nTimer);nTimer=setTimeout(saveAnn,500)});
$('notes').addEventListener('dblclick',e=>{const h=e.target.closest('.nrs');if(!h)return;const nt=h.closest('.note'),n=nById(nt.dataset.id);if(n){delete n.fw;delete n.w;nt.style.width='';fitTx(nt.querySelector('.ntx'));saveAnn()}});
$('notes').addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.classList.contains('ntx')){e.preventDefault();e.stopPropagation();e.target.blur()}});
$('notes').addEventListener('pointerdown',e=>{const nt=e.target.closest('.note');if(!nt)return;
  const dot=e.target.closest('[data-nc]');if(dot){e.preventDefault();const n=nById(nt.dataset.id);snap(page);n.c=noteC=dot.dataset.nc;nt.style.setProperty('--nb',n.c);nt.querySelectorAll('.ndot').forEach(d=>d.toggleAttribute('aria-pressed',d===dot));if(tool==='note')swatches();saveAnn();nt.querySelector('.ntx').focus();return}
  if(e.target.closest('[data-nx]')){e.preventDefault();snap(page);pa(page).n=pa(page).n.filter(x=>x.id!==nt.dataset.id);nt.remove();saveAnn();return}
  const grip=e.target.closest('.ngrip'),rs=e.target.closest('.nrs');if(!grip&&!rs)return;
  e.preventDefault();e.stopPropagation();const n=nById(nt.dataset.id),r=$('sheet').getBoundingClientRect(),sx=e.clientX,sy=e.clientY,ox=n.x,oy=n.y,ow=n.fw?n.w:nt.offsetWidth/r.width;snap(page);
  const mv=ev=>{if(grip){n.x=+Math.min(.98,Math.max(0,ox+(ev.clientX-sx)/r.width)).toFixed(4);n.y=+Math.min(.98,Math.max(0,oy+(ev.clientY-sy)/r.height)).toFixed(4);nt.style.left=n.x*100+'%';nt.style.top=n.y*100+'%'}
    else{n.fw=1;n.w=+Math.min(.9,Math.max(.06,ow+(ev.clientX-sx)/r.width)).toFixed(4);nt.style.width=n.w*100+'%';fitTx(nt.querySelector('.ntx'))}};
  const up=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);saveAnn();nt.querySelector('.ntx').focus()};
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)});
function listNotes(){const all=[];Object.keys(ann).map(Number).sort((a,b)=>a-b).forEach(p=>(ann[p].n||[]).forEach(n=>all.push({p,n})));
  $('ncount').textContent=all.length?`(${all.length})`:'';
  $('mynotes').innerHTML=all.length?all.map(o=>`<li><button data-p="${o.p}" data-id="${o.n.id}"><span class="rp">Trang sách ${esc(bookPage(o.p))} (PDF ${o.p})</span>${esc(o.n.t.length>90?o.n.t.slice(0,90)+'…':o.n.t)}</button></li>`).join(''):'<li class="empty">Chọn công cụ “Ghi chú” rồi bấm lên trang để thêm.</li>'}
$('mynotes').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)location.hash='p'+b.dataset.p});
swatches();

/* ---------- search ---------- */
function search(q){
  const cs=$('oCase').checked,wd=$('oWord').checked,only=$('oCh').checked;
  q=q.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
  const out=[];if(!q)return out;
  const qq=cs?q:q.toLowerCase();let p0=1,p1=N;
  if(only){const ci=chOf(page);p0=chStart(CH[ci]);p1=chEnd(ci)}
  const isW=ch=>/[A-Za-z0-9À-ɏ]/.test(ch||'');
  for(let p=p0;p<=p1;p++){
    const t=cs?texts[p]:texts[p].toLowerCase();let i=t.indexOf(qq);
    while(i>-1&&out.length<3000){
      if(!wd||(!isW(t[i-1])&&!isW(t[i+qq.length])))out.push({p,i,len:qq.length});
      i=t.indexOf(qq,i+1);
    }
  }
  return out;
}
function listResults(q){$('rcount').textContent=results.length?'('+results.length+')':'';
  $('rhead').textContent=results.length?`${results.length} kết quả cho “${q}”`:'Kết quả tìm kiếm';
  $('rnav').hidden=!results.length;
  if(!results.length){$('res').innerHTML=`<li class="empty">Không tìm thấy “${esc(q)}”. Thử bỏ “Hoa/thường” hoặc “Nguyên từ”, hoặc tìm cụm ngắn hơn.</li>`;return}
  let last=-1;
  $('res').innerHTML=results.slice(0,600).map((r,k)=>{const ci=chOf(r.p);const t=texts[r.p];const a=Math.max(0,r.i-50),b=Math.min(t.length,r.i+r.len+60);
    const g=ci!==last?`<li class="grp">${CH[ci].n>0?'Chương '+CH[ci].n+' · ':''}${esc(CH[ci].t)}</li>`:'';last=ci;
    return g+`<li><button data-k="${k}"><span class="rp">Trang sách ${esc(bookPage(r.p))} (PDF ${r.p})</span>${a>0?'…':''}${esc(t.slice(a,r.i))}<mark>${esc(t.slice(r.i,r.i+r.len))}</mark>${esc(t.slice(r.i+r.len,b))}…</button></li>`}).join('')+(results.length>600?`<li class="empty">Chỉ hiện 600 kết quả đầu; hãy tìm cụm dài hơn.</li>`:'');
}
function goRes(k){if(!results.length)return;rcur=(k+results.length)%results.length;
  $('rpos').textContent=$('rpos2').textContent=`${rcur+1}/${results.length}`;r2btns();
  document.querySelectorAll('.res button.cur').forEach(b=>b.classList.remove('cur'));
  const b=document.querySelector(`.res button[data-k="${rcur}"]`);if(b){b.classList.add('cur');b.scrollIntoView({block:'nearest'})}
  const p=results[rcur].p;if(location.hash!=='#p'+p)location.hash='p'+p;else show(p)}
function doSearch(q){if(!pdf)return;$('q').value=$('q2').value=q;
  if(results.length&&q===lastQ&&optsKey()===lastO){goRes(rcur+1);return}
  results=search(q);lastQ=q;lastO=optsKey();rcur=-1;listResults(q.trim());
  if(!$('v-view').classList.contains('on')&&results.length)location.hash='p'+results[0].p;
  if(results.length)goRes(0);else{$('rpos2').textContent=q.trim()?'0':'';r2btns();if($('v-view').classList.contains('on'))show(page);else location.hash='p'+page}}
$('sform').onsubmit=e=>{e.preventDefault();doSearch($('q').value)};
$('sform2').onsubmit=e=>{e.preventDefault();doSearch($('q2').value)};
function r2btns(){$('r2prev').disabled=$('r2next').disabled=results.length<2}
$('r2prev').onclick=()=>goRes(rcur-1);$('r2next').onclick=()=>goRes(rcur+1);
let lastQ='',lastO='';const optsKey=()=>[$('oCase').checked,$('oWord').checked,$('oCh').checked].join();
$('res').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)goRes(+b.dataset.k)});
$('rprev').onclick=()=>goRes(rcur-1);$('rnext').onclick=()=>goRes(rcur+1);

/* ---------- routing ---------- */
function route(){if(!/^#p\d+$/.test(location.hash)){if(document.fullscreenElement){try{document.exitFullscreen()}catch(e){}}const st=document.getElementById('stage');if(st&&st.classList.contains('fsx')){st.classList.remove('fsx')}if(typeof closeMenu==='function')closeMenu();if(typeof trayClose==='function')trayClose();}document.body.classList.toggle('viewing',/^#p\d+$/.test(location.hash)&&!!pdf);
  topH();window.__OFF=OFF;window.__pdfReady=!!pdf;const m=location.hash.match(/^#p(\d+)$/);
  if(/^#de-/.test(location.hash)&&window.quizRoute){const was=$('v-quiz').classList.contains('on');if(window.quizRoute(was)){document.querySelectorAll('.view').forEach(v=>v.classList.remove('on'));$('v-quiz').classList.add('on');if(!was)window.scrollTo(0,0);return}}
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('on'));
  if(m&&pdf){$('v-view').classList.add('on');show(+m[1])}
  else{$('v-home').classList.add('on')}
}
window.addEventListener('hashchange',route);
route();
let savedBook=null;
const savedP=loadSaved().then(s=>{savedBook=s;if(s&&s.buf&&!pdf){return openBuf(s.buf,s.name,false).then(()=>{if(pdf&&!$('q').disabled)setStat(`Đã mở lại ${s.name} từ lần trước · ${N} trang · trang sách 1 = PDF ${1+OFF}`,null)})}});
/* Sách đặt trong Google Drive của admin: tải tự động một lần, lưu lại trên máy; tải lại khi admin thay file */
let bookSync=false;
window.addEventListener('auth:in',async()=>{if(bookSync)return;bookSync=true;
  try{await savedP;const info=await window.api('book.info');if(!info||!info.ok||info.none)return;
    if(savedBook&&savedBook.buf&&(savedBook.ver==='local'||savedBook.ver===undefined||savedBook.ver===info.ver))return;
    const parts=[];setStat('Đang tải sách từ Google Drive… 0%',0);$('drop').hidden=true;
    for(let i=0;i<info.chunks;i++){let j=null;for(let t=0;t<3&&!(j&&j.ok);t++)j=await window.api('book.chunk',{i});
      if(!j||!j.ok)throw new Error(j&&j.msg||'Không tải được');
      const bin=atob(j.data),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);parts.push(u);
      setStat(`Đang tải sách từ Google Drive… ${Math.round((i+1)/info.chunks*100)}%`,(i+1)/info.chunks)}
    const all=new Uint8Array(parts.reduce((a,p)=>a+p.length,0));let o=0;parts.forEach(p=>{all.set(p,o);o+=p.length});
    pdf=null;await openBuf(all.buffer,info.name,true,info.ver)}
  catch(err){setStat('Không tải được sách từ Drive ('+(err.message||err)+'). Có thể chọn file trên máy.',null);if(!pdf)$('drop').hidden=false;bookSync=false}});
}
