/* ---------- LUYỆN THI: đề trắc nghiệm, điền từ, phân tích, vẽ cây ---------- */
{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ===== vẽ cây từ ký hiệu ngoặc: [Nhãn {đặc điểm} con...]  Nhãn^ = tam giác, a~b = một lá nhiều chữ ===== */
function tParse(src){
  const tk=src.match(/\[|\]|[^\s\[\]]+/g)||[];let i=1;
  if(tk[0]!=='[')throw new Error('Cây phải bắt đầu bằng [');
  function node(){
    let label=tk[i]!=='['&&tk[i]!==']'&&!/^\{.*\}$/.test(tk[i]||'')?tk[i++]:'_';
    const tri=label.endsWith('^');if(tri)label=label.slice(0,-1);
    if(label==='_')label='';
    const kids=[],feat=[];
    while(i<tk.length&&tk[i]!==']'){
      const t=tk[i];
      if(t==='['){i++;kids.push(node());}
      else{i++;if(/^\{.*\}$/.test(t))feat.push('['+t.slice(1,-1)+']');else kids.push({leaf:t.replace(/~/g,' ')});}
    }
    if(tk[i]!==']')throw new Error('Thiếu dấu ]');
    i++;return {label,tri,kids,feat};
  }
  return node();
}
const LH=60;
const tw=(t,it)=>Math.max(26,[...t].length*(it?7.6:8)+16);
function tLay(n,d){n.d=d;
  if(n.leaf!==undefined){n.W=tw(n.leaf,1);return n.W}
  const lw=Math.max(tw(n.label||' '),...(n.feat||[]).map(f=>tw(f)-8));
  if(n.tri){n.W=Math.max(lw,tw(n.kids.map(k=>k.leaf||'').join(' '),1)+12);return n.W}
  let s=0;n.kids.forEach(k=>s+=tLay(k,d+1));n.W=Math.max(lw,s);return n.W}
function tPlace(n,x){n.x=x+n.W/2;if(n.leaf!==undefined||n.tri)return;
  const s=n.kids.reduce((a,k)=>a+k.W,0);let cx=x+(n.W-s)/2;n.kids.forEach(k=>{tPlace(k,cx);cx+=k.W});
  if(n.kids.length===1)n.x=n.kids[0].x;else if(n.kids.length>1)n.x=(n.kids[0].x+n.kids[n.kids.length-1].x)/2}
function tDraw(src){
  const t=tParse(src);tLay(t,0);tPlace(t,0);let out='',maxY=0;const yOf=n=>n.d*LH+18+(n.off||0);const lab=l=>l.replace(/''/g,'″').replace(/'/g,'′');
  (function go(n){const y=yOf(n);
    if(n.leaf!==undefined){out+=`<text x="${n.x}" y="${y}" class="lf">${esc(n.leaf)}</text>`;maxY=Math.max(maxY,y);return}
    const fl=n.feat.length;
    out+=`<text x="${n.x}" y="${y}" class="nd">${esc(lab(n.label))}</text>`;
    n.feat.forEach((f,j)=>out+=`<text x="${n.x}" y="${y+15*(j+1)}" class="ft">${esc(f)}</text>`);
    const by=y+6+15*fl;
    if(n.tri){const ty=y+LH-12+15*fl,hw=n.W/2-6;out+=`<path d="M${n.x} ${by}L${n.x-hw} ${ty}H${n.x+hw}Z" class="ln"/><text x="${n.x}" y="${ty+17}" class="lf">${esc(n.kids.map(k=>k.leaf||'').join(' '))}</text>`;maxY=Math.max(maxY,ty+17);return}
    n.kids.forEach(k=>{if(fl&&k.leaf!==undefined)k.off=11*fl;const ky=yOf(k)-14;out+=`<line x1="${n.x}" y1="${by}" x2="${k.x}" y2="${ky}" class="ln"/>`;go(k)});
  })(t);
  const W=t.W,H=maxY+12;
  return `<svg viewBox="-6 0 ${W+12} ${H}" width="${W+12}" height="${H}" role="img" aria-label="Sơ đồ cây">${out}</svg>`}
window.tDraw=tDraw;

let EXAMS=[];
window.examInfo=id=>{const e=EXAMS.find(x=>x.id===id);return e?e.title:id};
window.hasExam=id=>EXAMS.some(x=>x.id===id);
window.setExams=arr=>{EXAMS=Array.isArray(arr)?arr:[];renderQCards();if(/^#de-/.test(location.hash))window.dispatchEvent(new HashChangeEvent('hashchange'))};
/* ===== nhãn ===== */
const TYPES=[['intrans','Intransitive'],['trans','Transitive'],['ditrans','Ditransitive'],['intens','Intensive'],['complex','Complex transitive'],['prep','Prepositional']];
const FUNCS=[['dO','Direct object (dO)'],['iO','Indirect object (iO)'],['sP','Subject-predicative (sP)'],['oP','Object-predicative (oP)'],['PC','Prepositional complement (PC)'],['A','Adjunct / adverbial (A)']];
const TN=Object.fromEntries(TYPES),FN=Object.fromEntries(FUNCS);
const AUTO={tf:1,fill:1,verb:1};
const L='abcdefghijklmnopqrstuvwxyz';
const num=(p,i)=>p.type==='fill'&&p.items.length>5||p.type==='tf'&&p.items.length>5||p.type==='reveal'?String(i+(p.start||1)):L[i];

/* ===== trạng thái ===== */
const KEY='asr-quiz2';
let st={};try{st=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){st={}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const S=id=>st[id]||(st[id]={a:{},done:{},try:{}});
const A=(s,pi)=>s.a[pi]||(s.a[pi]={});
const bookLink=pg=>pg?`<a class="qbook" href="#p${pg+(window.__OFF||15)}" data-pg="${pg}">Xem sách tr. ${pg}</a>`:'';
const norm=s=>String(s||'').trim().toLowerCase().replace(/[’']/g,"'").replace(/\s+/g,' ').replace(/[.]$/,'');

function score(e){const s=S(e.id);let got=0,max=0;
  e.parts.forEach((p,pi)=>{if(!AUTO[p.type]||!s.done[pi])return;const a=A(s,pi);
    p.items.forEach((q,i)=>{
      if(p.type==='tf'){max++;if(a[i]===q.a)got++}
      if(p.type==='fill'){max++;if(q.a.includes(norm(a[i])))got++}
      if(p.type==='verb'){max+=2;const v=a[i]||{};if(v.t===q.t)got++;if(v.f===q.f)got++}})});
  return {got,max}}
const autoCount=e=>e.parts.reduce((n,p)=>n+(AUTO[p.type]?p.items.length:0),0);
const treeCount=e=>e.parts.reduce((n,p)=>n+(p.type==='trees'?p.items.length:p.type==='pairs'?p.items.reduce((m,g)=>m+g.items.length,0):p.type==='ambig'?p.items.length*2:0),0);

/* ===== thẻ ở trang chủ ===== */
function renderQCards(){const el=$('qcards');if(!el)return;if(!EXAMS.length){el.innerHTML='<p class="anote">Đăng nhập để tải phần Luyện thi.</p>';return}
  const ic=e=>e.tag==='Đề thật'?'Đ':e.tag==='Đề luyện'?'L':e.tag==='Bài tập thêm'?(e.chapter||'F'):'B';
  const GRP=[['Đề thật','Đề thi các năm'],['Đề luyện','Đề luyện'],['Bài tập','Bài tập theo chủ đề'],['Bài tập thêm','Further exercises theo chương (tự soạn theo mẫu bài tập cuối chương)']];
  const card=e=>{const sc=score(e),ac=autoCount(e),tc=treeCount(e),rv=e.parts.reduce((n,p)=>n+(p.type==='reveal'?p.items.length:0),0);
    const bits=[`${e.parts.length} phần`];if(ac)bits.push(`${ac} câu tự chấm`);if(tc)bits.push(`${tc} cây`);if(rv)bits.push(`${rv} câu phân tích`);
    return `<article class="ccard" role="link" tabindex="0" data-de="${e.id}" aria-label="Mở ${esc(e.title)}"><div class="no ${e.tag==='Đề thật'?'':'lt'}">${ic(e)}</div><div class="cb"><h2>${esc(e.title)}</h2><div class="pg">${esc(e.sub)}</div><div class="lk"><span class="qtag">${esc(e.tag)}</span><span class="qtag">${bits.join(' · ')}</span>${sc.max?`<span class="qtag ok">Đã chấm ${sc.got}/${sc.max}</span>`:''}</div></div></article>`};
  const known=GRP.map(g=>g[0]);const groups=GRP.map(([t,h])=>[h,EXAMS.filter(e=>e.tag===t)]).concat([['Khác',EXAMS.filter(e=>!known.includes(e.tag))]]).filter(g=>g[1].length);
  el.innerHTML=groups.map(([h,list])=>`<h3 class="qgh">${esc(h)} <span>${list.length}</span></h3>`+list.map(card).join('')).join('')}
document.addEventListener('click',e=>{const c=e.target.closest('[data-de]');if(c&&c.closest('#qcards'))location.hash='de-'+c.dataset.de});
document.addEventListener('keydown',e=>{const c=e.target.closest&&e.target.closest('#qcards [data-de]');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();location.hash='de-'+c.dataset.de}});

/* ===== trang đề ===== */
let cur=null;
const isAdm=()=>{const m=window.AUTH&&window.AUTH.me&&window.AUTH.me();return !!(m&&m.role==='admin')};
/* căn cứ trong sách cho từng cách vẽ: [mẫu nhận diện, mô tả, trang sách] */
const REFS=[
  [/\[S \[S\^? |\[S \[S \[/,'Hai S nối nhau (co-ordination)',57],
  [/\] (and|or|but) \[|\^? (and|or|but) \[/,'Co-ordination: liên từ để trơn, không gắn nhãn',57],
  [/\[(deg|DEG) /,'deg / DEG: degree adverb bổ nghĩa A / Adv',54],
  [/\{intrans\}/,'V [intrans]',71],[/\{trans\}/,'V [trans] + dO',71],[/\{ditrans\}/,'V [ditrans] + iO + dO',72],
  [/\{intens\}/,'V [intens] + subject-predicative',75],[/\{complex\}/,'V [complex] + dO + oP',77],[/\{prep\}/,'V [prep] + PP (PC)',78],
  [/\[VP \[VP|\[VP \[AdvP|\[VP \[PP/,'Adjunct: sister của VP, nằm trong một VP lớn hơn',87],
  [/\{phrasal\}|\[Prt /,'Phrasal verb: V [phrasal] + Prt',94],
  [/\[S \[(AdvP|PP|S')/,'S-adverbial: sister của S, dưới một S lớn hơn',100],
  [/\{past\}|\{pres\}/,'Đặc điểm thì [past] / [pres] ở động từ đầu tiên',113],
  [/\[MOD /,'MOD là head của một VP',115],[/\[PERF /,'PERF have là head của một VP',116],[/\[PROG /,'PROG be là head của một VP',118],
  [/\[PASS /,'PASS be; tân ngữ thành gap • đồng chỉ số với chủ ngữ',119],
  [/\[TENSE /,'TENSE: do mang thì; not / n’t gắn chung vào nút này',128],
  [/\[S' \[C (?!that\]|whether\]|if\]|for\]|Ø\])[^\]]+\]/,'Câu hỏi: trợ động từ có thì lên C, để lại gap •',130],
  [/\[NP \[PRE-DET /,'PRE-DET + NP',145],
  [/\[DET \[(ART|DEM|POSS|Q)\^? /,'DET → ART / DEM / POSS / Q',142],
  [/\[DET\]/,'DET rỗng (không có định từ)',143],
  [/\[POSS \[NP/,'NP sở hữu: DET → POSS → NP + ’s',143],
  [/\[(pronoun|name) /,'NP → pronoun / name',146],
  [/\[NOM \[(AP|PartP) /,'AP / PartP bổ nghĩa trước, trong NOM',146],
  [/\[AP \[QA /,'QA là head của AP, đứng trước các AP khác',146],
  [/\[PartP /,'PartP → V-part',147],
  [/\[N \[N /,'Danh từ ghép: N → N N',148],
  [/\[NOM \[NOM /,'Post-modifier: sister của NOM',150],
  [/\[NOM \[N [^\]]+\] \[PP/,'PP complement của N: sister của N',150],
  [/\[C (that|whether|if)\]/,'S′: C là complementiser that / whether',174],
  [/\[S' \[C Ø\]/,'S′ với C rỗng',174],
  [/\[NP it\]/,'it rỗng nghĩa (expletive) nằm thẳng dưới NP; mệnh đề extraposed là con của S',177],
  [/\[S'' /,'S″: wh-phrase đưa lên, để lại gap đồng chỉ số',198],
  [/\[NOM \[NOM .*\[S'' /,'Mệnh đề quan hệ restrictive: sister của NOM',204],
  [/\[NOM \[N [^\]]+\] \[S' /,'Mệnh đề bổ ngữ cho N: sister của N',205],
  [/\[NP \[NP .*\] \[S'' /,'Mệnh đề quan hệ non-restrictive: sister của NP',208],
  [/\[to \{-tense\}/,'to [-tense] là head của VP; chủ ngữ ẩn •',226],
  [/\^/,'Tam giác: thành tố không phân tích bên trong',16]];
function bookRefs(t){if(!cur||cur.notation==='key'||!t)return '';const seen=new Set();
  const hits=REFS.filter(([re,l,pg])=>re.test(t)&&!seen.has(l)&&seen.add(l)).sort((a,b)=>a[2]-b[2]);
  if(!hits.length)return '';
  return `<div class="qrefs"><span class="qrh">Căn cứ trong sách:</span>${hits.map(([,l,pg])=>`<a class="qbook qref" href="#p${pg+(window.__OFF||15)}" data-pg="${pg}" title="Mở sách trang ${pg}">${esc(l)} <b>tr. ${pg}</b></a>`).join('')}</div>`}
function treeBox(t,key,s){let svg;try{svg=tDraw(t)}catch(err){svg=`<span class="qerr">Cây đáp án lỗi cú pháp: ${esc(err.message)}</span>`}
  return `<div class="qtree"><div class="qtb"><button type="button" class="qbtn show" data-tree="${key}">Xem cây đáp án</button><button type="button" class="qbtn try" data-draw="${key}">Tự vẽ (kéo thả)</button>${isAdm()?`<button type="button" class="qbtn adm" data-edtree="${key}">Sửa cây đáp án</button>`:''}</div><div class="qprev" id="prev-${key}"></div><div class="qans" id="ans-${key}" hidden><div class="tscroll">${svg}</div>${bookRefs(t)}</div></div>`}
const admBar=(pi,i)=>isAdm()?`<div class="qadm"><button type="button" class="qbtn sm adm" data-editem="${pi}-${i}">Sửa câu này</button><button type="button" class="qbtn sm danger" data-delitem="${pi}-${i}">Xoá</button></div>`:'';
function treeRef(key){const [pi,a,b]=key.split('-').map(Number);const p=cur.parts[pi];
  if(p.type==='pairs'){const it=p.items[a].items[b];return {obj:it,sent:String(it.s||'').replace(/^\([ivx]+\)\s*|^[a-z]\.\s*/i,'')}}
  if(p.type==='ambig')return {obj:p.items[a].readings[b],sent:p.items[a].s};
  return {obj:p.items[a],sent:p.items[a].s}}
function partHTML(e,p,pi,s){const a=A(s,pi);
  const head=`<h2>${p.title}</h2>${p.note?`<p class="qnote">${p.note}</p>`:''}`;
  const chk=AUTO[p.type]?`<div class="qact"><button type="button" class="qbtn pri" data-check="${pi}">Chấm phần này</button></div>`:'';
  let body='';
  if(p.type==='tf')body=p.items.map((q,i)=>`<div class="qrow" id="r-${pi}-${i}"><span class="ql">${num(p,i)}.</span><div class="qc"><div class="qq">${q.q}</div><div class="qtf">${['T','F'].map(v=>`<button type="button" data-tf="${pi}-${i}" data-v="${v}" aria-pressed="${a[i]===v}">${v==='T'?'T · True':'F · False'}</button>`).join('')}</div><div class="qfb" hidden></div>${admBar(pi,i)}</div></div>`).join('');
  if(p.type==='fill')body=p.items.map((q,i)=>{const [x,y]=q.q.split('___');return `<div class="qrow" id="r-${pi}-${i}"><span class="ql">${num(p,i)}.</span><div class="qc"><div class="qq">${x}<input class="qin" data-k="${pi}-${i}" value="${esc(a[i]||'')}" aria-label="Điền từ câu ${i+1}" autocomplete="off" spellcheck="false">${y||''}</div><div class="qfb" hidden></div>${admBar(pi,i)}</div></div>`}).join('');
  if(p.type==='verb'){const sel=(opts,v,cls,i)=>`<select class="${cls}" data-k="${pi}-${i}" aria-label="${cls==='qt'?'Loại động từ':'Chức năng'}"><option value="">— chọn —</option>${opts.map(([k,l])=>`<option value="${k}"${v===k?' selected':''}>${l}</option>`).join('')}</select>`;
    body=`<p class="qeg">e.g. Old Sam sunbathed <u>beside a stream</u>. → <b>Intransitive, adjunct (adverbial)</b></p>`+p.items.map((q,i)=>{const v=a[i]||{};return `<div class="qrow" id="r-${pi}-${i}"><span class="ql">${num(p,i)}.</span><div class="qc"><div class="qq">${q.s}</div><div class="qsel">${sel(TYPES,v.t,'qt',i)}${sel(FUNCS,v.f,'qf',i)}</div><div class="qfb" hidden></div>${admBar(pi,i)}</div></div>`}).join('')}
  if(p.type==='pairs')body=p.items.map((g,gi)=>`<div class="qgrp"><h3>${esc(g.k)}. ${esc(g.intro)}</h3>${g.items.map((it,ii)=>`<div class="qitem"><div class="qq"><b>${esc(it.s)}</b></div>${treeBox(it.tree,`${pi}-${gi}-${ii}`,s)}</div>`).join('')}<div class="qexp" id="exp-${pi}-${gi}" hidden>${g.ex} ${bookLink(g.pg)}</div><button type="button" class="qbtn" data-exp="${pi}-${gi}">Giải thích điểm khác nhau</button>${admBar(pi,gi)}</div>`).join('');
  if(p.type==='trees')body=p.items.map((q,i)=>`<div class="qgrp"><h3>${num(p,i)}. ${esc(q.s)}</h3>${treeBox(q.tree,`${pi}-${i}`,s)}<div class="qexp" id="exp-${pi}-${i}" hidden>${q.ex} ${bookLink(q.pg)}</div><button type="button" class="qbtn" data-exp="${pi}-${i}">Ghi chú phân tích</button>${admBar(pi,i)}</div>`).join('');
  if(p.type==='ambig')body=p.items.map((q,i)=>`<div class="qgrp"><h3>${num(p,i)}. ${esc(q.s)}</h3>${q.readings.map((r,ri)=>`<div class="qitem"><div class="qq"><b>Nghĩa ${ri+1}</b> <span class="qpara" id="para-${pi}-${i}-${ri}" hidden>— ${r.para}</span></div>${treeBox(r.tree,`${pi}-${i}-${ri}`,s)}</div>`).join('')}<div class="qexp" id="exp-${pi}-${i}" hidden>${q.ex} ${bookLink(q.pg)}</div><div class="qtb"><button type="button" class="qbtn" data-para="${pi}-${i}-${q.readings.length}">Xem cách diễn đạt lại (paraphrase)</button><button type="button" class="qbtn" data-exp="${pi}-${i}">Giải thích</button></div>${admBar(pi,i)}</div>`).join('');
  if(p.type==='reveal')body=`<div class="qact"><button type="button" class="qbtn" data-revall="${pi}">Hiện tất cả đáp án</button></div>`+p.items.map((q,i)=>`<div class="qrow rv" id="r-${pi}-${i}"><span class="ql">${num(p,i)}.</span><div class="qc"><div class="qq">${esc(q.s).replace(/\[([^\]]+)\]/g,'<b class="br">[$1]</b>')}</div><textarea class="qnoteu" data-k="${pi}-${i}" placeholder="Ghi câu trả lời của bạn (tùy chọn)…" rows="1">${esc(a[i]||'')}</textarea><button type="button" class="qbtn sm" data-rev="${pi}-${i}">Xem đáp án</button><div class="qexp" id="rev-${pi}-${i}" hidden>${q.a}</div>${admBar(pi,i)}</div></div>`).join('');
  return `<section class="qpart" id="qp${pi}">${head}${body}${chk}${isAdm()?`<div class="qact"><button type="button" class="qbtn adm" data-additem="${pi}">+ Thêm câu vào phần này</button></div>`:''}</section>`}
function renderExam(id){const e=EXAMS.find(x=>x.id===id);if(!e)return false;cur=e;const s=S(id);
  $('qbody').innerHTML=`
  <div class="qhead"><a class="qback" href="#home">← Mục lục</a><div><h1>${esc(e.title)}</h1><p>${esc(e.sub)}</p>${isAdm()?'<button type="button" class="qbtn sm adm" id="qedmeta">Sửa tiêu đề đề</button>':''}</div><div class="qsum" id="qsum"></div></div>
  <nav class="qnav">${e.parts.map((p,pi)=>`<a href="#de-${id}" data-go="qp${pi}">${pi+1}. ${({tf:'Đúng / Sai',fill:'Điền từ',verb:'Động từ & chức năng',pairs:'Cây so sánh',trees:'Vẽ cây',ambig:'Câu mơ hồ',reveal:'Phân tích'})[p.type]}</a>`).join('')}</nav>
  ${e.parts.map((p,pi)=>partHTML(e,p,pi,s)).join('')}
  <div class="qfoot"><button type="button" class="qbtn" id="qreset">Làm lại đề này</button><span>${e.notation==='key'?'Cây theo <b>KEY chính thức</b> của đề: <code>VGrp {trans}</code> → <code>AUX</code> + <code>V {past}</code>, <code>COMP</code>, <code>S̄</code>, <code>S̿</code>, <code>PRO</code>, <code>PN</code>, <code>DET</code> → <code>ART/POSS</code>, <code>Ø</code> chỗ trống.':'Cây theo <b>cách vẽ của sách</b> (Burton-Roberts, bản 3): <code>V {trans} {past}</code>, mỗi trợ động từ MOD/PERF/PROG/PASS là head của một VP, <code>S′</code> có <code>C</code>, <code>S″</code> cho mệnh đề wh, <code>pronoun</code>, <code>name</code>, <code>deg</code>, <code>TENSE</code> (cho <i>do</i>), gap <code>•</code>; <i>not/n’t</i> gắn chung vào trợ động từ có thì (vd <code>TENSE [past]</code> → <i>did not</i>); liên từ <i>and/or</i> không gắn nhãn.'} <code>NP^</code> = tam giác.</span></div>`;
  Object.keys(s.done).forEach(k=>s.done[k]&&check(+k,true));
  updSum();Object.entries(s.try).forEach(([k,v])=>{if(v)preview(k,v)});
  return true}
function updSum(){if(!cur)return;const sc=score(cur),ac=autoCount(cur);$('qsum').innerHTML=!ac?'<small>Tự đối chiếu đáp án</small>':sc.max?`<b>${sc.got}</b>/${sc.max}<small>điểm tự chấm</small>`:'<small>Chưa chấm</small>'}
function fb(el,ok,html){const f=el.querySelector('.qfb');f.hidden=false;f.className='qfb '+(ok?'ok':'no');f.innerHTML=html;el.classList.toggle('right',ok);el.classList.toggle('wrong',!ok)}
function check(pi,silent){const e=cur,s=S(e.id),p=e.parts[pi];if(!p||!AUTO[p.type])return;s.done[pi]=true;const a=A(s,pi);
  p.items.forEach((q,i)=>{const el=$(`r-${pi}-${i}`);
    if(p.type==='tf'){const ok=a[i]===q.a;fb(el,ok,`<b>${ok?'Đúng':'Chưa đúng'}</b> — đáp án: <b>${q.a}</b>. ${q.ex} ${bookLink(q.pg)}`)}
    if(p.type==='fill'){const ok=q.a.includes(norm(a[i]));fb(el,ok,`<b>${ok?'Đúng':'Chưa đúng'}</b> — đáp án: <b>${esc(q.a[0])}</b>${q.a.length>1?` (chấp nhận: ${q.a.slice(1).map(esc).join(', ')})`:''}. ${q.ex} ${bookLink(q.pg)}`)}
    if(p.type==='verb'){const v=a[i]||{};const o1=v.t===q.t,o2=v.f===q.f;fb(el,o1&&o2,`<b>${o1&&o2?'Đúng':o1||o2?'Đúng một nửa':'Chưa đúng'}</b> — đáp án: <b>${TN[q.t]}, ${FN[q.f]}</b>. ${q.ex} ${bookLink(q.pg)}`)}});
  if(!silent){save();updSum();renderQCards()}}
function preview(key,v){const p=$('prev-'+key);if(!p)return;if(!v||!v.trim()){p.innerHTML='';return}
  try{p.innerHTML=`<div class="qmine">Bài vẽ của bạn <button type="button" class="qbtn sm" data-draw="${key}">Vẽ tiếp</button></div><div class="tscroll mine">${tDraw(v)}</div>`}catch(err){p.innerHTML=`<span class="qerr">${esc(err.message)}</span>`}}
const tog=(el,btn,on,off)=>{el.hidden=!el.hidden;if(btn&&on)btn.textContent=el.hidden?on:off};
$('qbody').addEventListener('click',ev=>{const t=ev.target;if(!cur)return;const s=S(cur.id);
  const tf=t.closest('[data-tf]');if(tf){const [pi,i]=tf.dataset.tf.split('-');A(s,pi)[i]=tf.dataset.v;tf.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===tf));save();return}
  const ck=t.closest('[data-check]');if(ck){check(+ck.dataset.check);return}
  const tr=t.closest('[data-tree]');if(tr){tog($('ans-'+tr.dataset.tree),tr,'Xem cây đáp án','Ẩn cây đáp án');return}
  const dr=t.closest('[data-draw]');if(dr){const key=dr.dataset.draw,ref=treeRef(key);window.TreeEditor.open({mode:'practice',title:'Tự vẽ cây',sentence:ref.sent,initial:s.try[key]||'',answer:ref.obj.tree,notation:cur.notation,onChange:br=>{s.try[key]=br;save();preview(key,br)}});return}
  const et=t.closest('[data-edtree]');if(et){const key=et.dataset.edtree,ref=treeRef(key);window.TreeEditor.open({mode:'admin',title:'Sửa cây đáp án (admin)',sentence:ref.sent,initial:ref.obj.tree,notation:cur.notation,onSave:async br=>{const old=ref.obj.tree;ref.obj.tree=br;try{await saveCur('Đã lưu cây đáp án')}catch(err){ref.obj.tree=old;throw err}}});return}
  const ei=t.closest('[data-editem]');if(ei){const [pi,i]=ei.dataset.editem.split('-').map(Number);openItemEditor(pi,i);return}
  const di=t.closest('[data-delitem]');if(di){if(!di.dataset.arm){di.dataset.arm=1;di.textContent='Bấm lần nữa để xoá';setTimeout(()=>{if(di.isConnected){delete di.dataset.arm;di.textContent='Xoá'}},2500);return}
    const [pi,i]=di.dataset.delitem.split('-').map(Number);const removed=cur.parts[pi].items.splice(i,1);saveCur('Đã xoá câu').catch(err=>{cur.parts[pi].items.splice(i,0,...removed);toast(err.message)});return}
  const ad=t.closest('[data-additem]');if(ad){const pi=+ad.dataset.additem;cur.parts[pi].items.push(TEMPLATE[cur.parts[pi].type]());openItemEditor(pi,cur.parts[pi].items.length-1,true);return}
  if(t.id==='qedmeta'){openItemEditor(-1,0);return}
  const ex=t.closest('[data-exp]');if(ex){tog($('exp-'+ex.dataset.exp));return}
  const pa=t.closest('[data-para]');if(pa){const [pi,i,n]=pa.dataset.para.split('-');for(let r=0;r<+n;r++){const el=$(`para-${pi}-${i}-${r}`);if(el)el.hidden=!el.hidden}return}
  const rv=t.closest('[data-rev]');if(rv){tog($('rev-'+rv.dataset.rev),rv,'Xem đáp án','Ẩn đáp án');return}
  const ra=t.closest('[data-revall]');if(ra){const pi=ra.dataset.revall;const els=[...document.querySelectorAll(`[id^="rev-${pi}-"]`)];const show=els.some(x=>x.hidden);els.forEach(x=>x.hidden=!show);document.querySelectorAll(`[data-rev^="${pi}-"]`).forEach(b=>b.textContent=show?'Ẩn đáp án':'Xem đáp án');ra.textContent=show?'Ẩn tất cả đáp án':'Hiện tất cả đáp án';return}
  const go=t.closest('[data-go]');if(go){ev.preventDefault();$(go.dataset.go).scrollIntoView({behavior:'smooth',block:'start'});return}
  const bk=t.closest('.qbook');if(bk&&!window.__pdfReady){ev.preventDefault();toast('Hãy mở file Syntax.pdf ở trang chủ trước, rồi bấm lại để xem trang sách '+bk.dataset.pg+'.');return}
  if(t.id==='qreset'){if(t.dataset.arm){delete st[cur.id];save();renderExam(cur.id);renderQCards()}else{t.dataset.arm=1;t.textContent='Bấm lần nữa để xóa bài làm';setTimeout(()=>{if(t.isConnected){delete t.dataset.arm;t.textContent='Làm lại đề này'}},2500)}}
});
$('qbody').addEventListener('input',ev=>{const t=ev.target;if(!cur)return;const s=S(cur.id);
  if(t.classList.contains('qin')||t.classList.contains('qnoteu')){const [pi,i]=t.dataset.k.split('-');A(s,pi)[i]=t.value;save()}
});
$('qbody').addEventListener('change',ev=>{const t=ev.target;if(!cur)return;const s=S(cur.id);
  if(t.classList.contains('qt')||t.classList.contains('qf')){const [pi,i]=t.dataset.k.split('-');const a=A(s,pi);const v=a[i]||(a[i]={});v[t.classList.contains('qt')?'t':'f']=t.value;save()}});
function toast(msg){let b=$('qtoast');if(!b){b=document.createElement('div');b.id='qtoast';b.className='qtoast';document.body.appendChild(b)}b.textContent=msg;b.hidden=false;clearTimeout(b._t);b._t=setTimeout(()=>b.hidden=true,3500)}
/* ===== admin: sửa nội dung đề, lưu về Google Sheet ===== */
const TEMPLATE={tf:()=>({q:'',a:'T',ex:'',pg:''}),fill:()=>({q:'… ___ …',a:[''],ex:'',pg:''}),verb:()=>({s:'',t:'trans',f:'dO',ex:'',pg:''}),
  pairs:()=>({k:'',intro:'',items:[{s:'(i) ',tree:'[S]'},{s:'(ii) ',tree:'[S]'}],ex:'',pg:''}),trees:()=>({s:'',tree:'[S]',ex:'',pg:''}),
  ambig:()=>({s:'',readings:[{para:'',tree:'[S]'},{para:'',tree:'[S]'}],ex:'',pg:''}),reveal:()=>({s:'',a:''})};
const FIELDS={tf:[['q','Câu hỏi','area'],['a','Đáp án','tf'],['ex','Giải thích','area'],['pg','Trang sách','num']],
  fill:[['q','Câu (chỗ trống là ___)','area'],['a','Đáp án chấp nhận (cách nhau bằng dấu phẩy)','list'],['ex','Giải thích','area'],['pg','Trang sách','num']],
  verb:[['s','Câu (gạch chân bằng <u>…</u>)','area'],['t','Loại động từ','type'],['f','Chức năng','func'],['ex','Giải thích','area'],['pg','Trang sách','num']],
  pairs:[['k','Ký hiệu (a, b…)','text'],['intro','Tiêu đề cặp','text'],['subs','Các câu, mỗi dòng một câu (cây sửa bằng nút Sửa cây đáp án)','subs'],['ex','Giải thích điểm khác nhau','area'],['pg','Trang sách','num']],
  trees:[['s','Câu / cụm cần vẽ','text'],['ex','Ghi chú phân tích','area'],['pg','Trang sách','num']],
  ambig:[['s','Câu mơ hồ','text'],['para0','Diễn đạt lại – nghĩa 1','area'],['para1','Diễn đạt lại – nghĩa 2','area'],['ex','Giải thích','area'],['pg','Trang sách','num']],
  reveal:[['s','Câu (phần trong [ ] được tô đậm)','area'],['a','Đáp án','area']]};
function ieModal(){let m=$('iemodal');if(m)return m;m=document.createElement('div');m.className='modal';m.id='iemodal';m.hidden=true;
  m.innerHTML='<form class="dlg iedlg" id="ieform"><h2 id="ietitle">Sửa câu</h2><div id="iefields"></div><div class="row"><span class="grow fbstat" id="iestat"></span><button type="button" class="btn" id="iecancel">Huỷ</button><button class="btn pri" id="iesave">Lưu</button></div></form>';
  document.body.appendChild(m);$('iecancel').onclick=()=>{m.hidden=true;if(m._onCancel){m._onCancel();m._onCancel=null}};
  m.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();$('iecancel').click()}});return m}
function openItemEditor(pi,i,isNew){const m=ieModal();const meta=pi<0;const p=meta?null:cur.parts[pi];const it=meta?cur:p.items[i];
  const fields=meta?[['title','Tiêu đề đề','text'],['sub','Dòng mô tả','text'],['tag','Nhãn (Đề thật / Đề luyện / Bài tập)','text']]:FIELDS[p.type];
  const val=k=>k==='subs'?it.items.map(x=>x.s).join('\n'):/^para\d$/.test(k)?((it.readings[+k.slice(4)]||{}).para||''):Array.isArray(it[k])?it[k].join(', '):(it[k]==null?'':it[k]);
  const opt=(list,v)=>list.map(([k,l])=>`<option value="${k}"${v===k?' selected':''}>${l}</option>`).join('');
  $('ietitle').textContent=meta?'Sửa tiêu đề đề':(isNew?'Thêm câu mới':'Sửa câu')+' · '+String(p.title||'').replace(/<[^>]+>/g,'').slice(0,60);
  $('iefields').innerHTML=fields.map(([k,l,t])=>`<label class="iel">${esc(l)}${t==='area'||t==='subs'?`<textarea data-f="${k}" rows="3">${esc(val(k))}</textarea>`:t==='tf'?`<select data-f="${k}">${opt([['T','T · True'],['F','F · False']],val(k))}</select>`:t==='type'?`<select data-f="${k}">${opt(TYPES,val(k))}</select>`:t==='func'?`<select data-f="${k}">${opt(FUNCS,val(k))}</select>`:`<input data-f="${k}" value="${esc(val(k))}"${t==='num'?' inputmode="numeric"':''}>`}</label>`).join('')+(meta?'':'<p class="anote">Có thể dùng thẻ &lt;i&gt; &lt;b&gt; &lt;u&gt; trong nội dung. Cây đáp án sửa bằng nút <b>Sửa cây đáp án</b>.</p>');
  $('iestat').textContent='';m.hidden=false;const f0=m.querySelector('[data-f]');if(f0)f0.focus();
  m._onCancel=isNew?()=>{p.items.pop()}:null;
  $('ieform').onsubmit=async e=>{e.preventDefault();const backup=JSON.stringify(it);
    const restore=()=>{Object.keys(it).forEach(k=>delete it[k]);Object.assign(it,JSON.parse(backup))};
    m.querySelectorAll('[data-f]').forEach(el=>{const k=el.dataset.f,v=el.value;
      if(k==='subs'){const lines=v.split('\n').map(x=>x.trim()).filter(Boolean);lines.forEach((ln,j)=>{if(it.items[j])it.items[j].s=ln;else it.items.push({s:ln,tree:'[S]'})});it.items.length=Math.max(1,lines.length)}
      else if(/^para\d$/.test(k))it.readings[+k.slice(4)].para=v;
      else if(k==='a'&&p&&p.type==='fill')it.a=v.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
      else if(k==='pg')it.pg=v.trim()?Number(v):'';
      else it[k]=v});
    if(p&&p.type==='fill'&&!String(it.q).includes('___')){restore();$('iestat').textContent='Câu phải có ___ ở chỗ trống.';return}
    $('iesave').disabled=true;$('iestat').textContent='Đang lưu…';
    try{await saveCur(isNew?'Đã thêm câu':'Đã lưu');m._onCancel=null;m.hidden=true}catch(err){restore();$('iestat').textContent=err.message||'Lưu không được'}
    finally{$('iesave').disabled=false}}}
async function saveCur(msg){const y=window.scrollY;const j=await window.api('admin.saveExam',{exam:cur});
  if(!j||!j.ok)throw new Error((j&&j.msg)||'Lưu không được');toast(msg||'Đã lưu');renderExam(cur.id);window.scrollTo(0,y);renderQCards()}
window.quizRoute=function(keep){const m=location.hash.match(/^#de-([\w-]+)$/);if(!m)return false;if(keep&&cur&&cur.id===m[1])return true;return renderExam(m[1])};
window.renderQCards=renderQCards;
renderQCards();
if(/^#de-/.test(location.hash))window.dispatchEvent(new HashChangeEvent('hashchange'));
}
