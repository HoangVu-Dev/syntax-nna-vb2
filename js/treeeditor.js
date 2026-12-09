/* ---------- CÔNG CỤ VẼ CÂY KÉO THẢ ----------
   TreeEditor.open({mode:'practice'|'admin', title, sentence, initial, answer, notation:'book'|'key', onChange(br), onSave(br)})
   Ký hiệu ngoặc giống phần đáp án: [Nhãn {đặc điểm} con …], Nhãn^ = tam giác, a~b = một lá nhiều chữ. */
{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lab=l=>String(l||'').replace(/''/g,'″').replace(/'/g,'′');
const PAL={
  book:{labels:['S',"S'","S''",'NP','VP','AP','AdvP','PP','NOM','N','V','A','Adv','P','DET','PRE-DET','QA','deg','pronoun','name','C','MOD','PERF','PROG','PASS','to','tense'],gaps:['•','•₁','•₂','Ø']},
  key:{labels:['S','S̄','S̿','NP','VP','VGrp','AUX','AP','AdvP','PP','NOM','N','V','A','Adv','P','DET','ART','POSS','DEM','Q','PREDET','PRO','PN','COMP','TENSE','MOD','PERF','PROG','PASS','NEG'],gaps:['Ø','Ø₁','Ø₂']}};
const FEATS=['trans','intrans','ditrans','intens','complex','prep','past','pres','-tense'];
let uid=0;const nid=()=>'n'+(++uid);

/* ===== mô hình ===== */
function parse(src){src=String(src||'').trim();if(!src)return null;
  const tk=src.match(/\[|\]|[^\s\[\]]+/g)||[];let i=0;if(tk[0]!=='[')throw new Error('Cây phải bắt đầu bằng [');i=1;
  function node(){let label=tk[i]!=='['&&tk[i]!==']'&&!/^\{.*\}$/.test(tk[i]||'')?tk[i++]:'_';
    const tri=label.endsWith('^');if(tri)label=label.slice(0,-1);if(label==='_')label='';
    const n={id:nid(),label,feat:[],tri,kids:[]};
    while(i<tk.length&&tk[i]!==']'){const t=tk[i];
      if(t==='['){i++;n.kids.push(node())}
      else{i++;if(/^\{.*\}$/.test(t))n.feat.push(t.slice(1,-1));else n.kids.push({id:nid(),leaf:t.replace(/~/g,' ')})}}
    if(tk[i]!==']')throw new Error('Thiếu dấu ]');i++;return n}
  return node()}
function ser(n){if(!n)return '';if(n.leaf!==undefined)return n.leaf.replace(/\s+/g,'~')||'•';
  const L=(n.label||'_')+(n.tri?'^':'');return '['+[L,...n.feat.map(f=>'{'+f+'}'),...n.kids.map(ser)].join(' ')+']'}
const clone=n=>JSON.parse(JSON.stringify(n));
function find(root,id,parent=null){if(!root)return null;if(root.id===id)return {n:root,p:parent};if(root.kids)for(const k of root.kids){const r=find(k,id,root);if(r)return r}return null}
function contains(a,id){if(!a)return false;if(a.id===id)return true;return (a.kids||[]).some(k=>contains(k,id))}
function tokens(sentence){const t=String(sentence||'').replace(/<[^>]+>/g,'').replace(/[“”"]/g,'').split(/\s+/).map(w=>w.replace(/^[(\[]+|[.,?!;:)\]]+$/g,'')).filter(Boolean);
  const out=[];t.forEach(w=>{let m;
    if(/^can't$/i.test(w)){out.push(w.slice(0,2),"n't");return}
    if((m=w.match(/^(.+?)(n't)$/i))){out.push(m[1],m[2]);return}
    if(/^cannot$/i.test(w)){out.push(w.slice(0,3),'not');return}
    if((m=w.match(/^(.+?)('s|'m|'re|'ve|'ll|'d)$/i))){out.push(m[1],m[2]);return}
    if((m=w.match(/^(.+s)'$/))){out.push(m[1],"'");return}
    out.push(w)});return out}

/* ===== so sánh với đáp án ===== */
const isGap=w=>/^[•Ø0]/.test(w);
const normLab=l=>lab(l).replace(/[₀-₉0-9]/g,'').replace(/S̄/g,"S′").replace(/S̿/g,'S″').trim().toUpperCase();
function spans(root){const out=[];let k=0;
  (function go(n){if(n.leaf!==undefined){String(n.leaf).split(/\s+/).filter(Boolean).forEach(w=>{if(!isGap(w))k++});return}
    const s=k;n.kids.forEach(go);out.push({id:n.id,key:normLab(n.label)+'|'+[...n.feat].sort().join(',')+'|'+s+'-'+k})})(root);return out}
const leafWords=root=>{const w=[];(function go(n){if(n.leaf!==undefined){String(n.leaf).split(/\s+/).filter(Boolean).forEach(x=>w.push(isGap(x)?'•':x.toLowerCase()))}else n.kids.forEach(go)})(root);return w};
function compare(stu,ans){if(!stu)return null;const A=spans(ans),S=spans(stu);const aset=new Map();A.forEach(a=>aset.set(a.key,(aset.get(a.key)||0)+1));
  const good=new Set();S.forEach(s=>{const c=aset.get(s.key)||0;if(c>0){good.add(s.id);aset.set(s.key,c-1)}});
  const lw=leafWords(stu).filter(w=>w!=='•').join(' '),la=leafWords(ans).filter(w=>w!=='•').join(' ');
  const gs=leafWords(stu).filter(w=>w==='•').length,ga=leafWords(ans).filter(w=>w==='•').length;
  return {good,total:A.length,hit:good.size,extra:S.length-good.size,leavesOk:lw===la,gapsOk:gs===ga,exact:good.size===A.length&&S.length===A.length&&lw===la&&gs===ga}}

/* ===== giao diện ===== */
let M=null;
function build(){const m=document.createElement('div');m.className='te-modal';m.id='te-modal';m.hidden=true;
  m.innerHTML=`<div class="te-win" role="dialog" aria-modal="true" aria-labelledby="te-title">
   <div class="te-head"><div class="te-ht"><h2 id="te-title"></h2><p class="te-sent" id="te-sent"></p></div>
     <div class="te-hb"><button type="button" class="te-b" id="te-undo" title="Hoàn tác (Ctrl+Z)">Hoàn tác</button><button type="button" class="te-b" id="te-clear">Xoá hết</button><button type="button" class="te-b" id="te-br">Ngoặc</button>
     <button type="button" class="te-b" id="te-check">Kiểm tra</button><button type="button" class="te-b" id="te-show">Xem đáp án</button><button type="button" class="te-b pri" id="te-save">Lưu cây</button><button type="button" class="te-b" id="te-close" aria-label="Đóng">Đóng</button></div></div>
   <div class="te-body">
     <aside class="te-pal" id="te-pal"></aside>
     <div class="te-main">
       <div class="te-res" id="te-res" hidden></div>
       <div class="te-brbox" id="te-brbox" hidden><textarea id="te-brt" spellcheck="false"></textarea><div class="te-brrow"><button type="button" class="te-b" id="te-brapply">Áp dụng ngoặc</button><span id="te-brerr" class="te-err"></span></div></div>
       <div class="te-canvas" id="te-canvas"><svg class="te-lines" id="te-lines"></svg><div class="te-tree" id="te-tree"></div></div>
       <div class="te-ans" id="te-ans" hidden></div>
     </div>
     <aside class="te-prop" id="te-prop"></aside>
   </div>
   <div class="te-foot">Kéo nhãn vào ô <b>+</b> để thêm nhánh, thả lên nhãn để đổi nhãn, thả lên một chữ để đặt nhãn ngay trên chữ đó. Kéo chữ trong câu vào ô <b>+</b> hoặc lên nhãn. Có thể chọn một nút rồi bấm vào chip. Bấm đúp vào nhãn để gõ.</div>
   <div class="te-trash" id="te-trash" hidden>Thả vào đây để xoá</div>
  </div>`;document.body.appendChild(m);return m}
const $=id=>document.getElementById(id);
let S=null; // state
function open(opt){if(!M){M=build();wire()}
  S={opt,root:null,sel:null,undo:[],words:tokens(opt.sentence),cmp:null};
  try{S.root=parse(opt.initial)}catch(e){S.root=null}
  $('te-title').textContent=opt.title||(opt.mode==='admin'?'Sửa cây đáp án':'Tự vẽ cây');
  $('te-sent').innerHTML=opt.sentence?esc(String(opt.sentence).replace(/<[^>]+>/g,'')):'';
  $('te-check').hidden=$('te-show').hidden=opt.mode!=='practice'||!opt.answer;
  $('te-save').hidden=opt.mode!=='admin';
  $('te-res').hidden=true;$('te-ans').hidden=true;$('te-brbox').hidden=true;
  palette();render();M.hidden=false;document.body.classList.add('te-open')}
function close(){if(!M)return;M.hidden=true;document.body.classList.remove('te-open');S=null}
function snap(){S.undo.push(ser(S.root));if(S.undo.length>80)S.undo.shift()}
function changed(){S.cmp=null;$('te-res').hidden=true;render();if(S.opt.onChange)S.opt.onChange(ser(S.root))}
function used(){const w=[];if(S.root)(function go(n){if(n.leaf!==undefined)String(n.leaf).split(/\s+/).forEach(x=>w.push(x.toLowerCase()));else n.kids.forEach(go)})(S.root);return w}
function palette(){const p=PAL[S.opt.notation==='key'?'key':'book'];const u=used();const cnt={};u.forEach(w=>cnt[w]=(cnt[w]||0)+1);const seen={};
  $('te-pal').innerHTML=`<h3>Nhãn</h3><div class="te-chips">${p.labels.map(l=>`<button type="button" class="te-c lab" data-kind="label" data-v="${esc(l)}">${esc(lab(l))}</button>`).join('')}</div>
   <form class="te-own" id="te-own"><input id="te-ownv" placeholder="Nhãn khác…" aria-label="Nhãn khác"><button class="te-b sm">+</button></form>
   <h3>Đặc điểm</h3><div class="te-chips">${FEATS.map(f=>`<button type="button" class="te-c ft" data-kind="feat" data-v="${f}">[${f}]</button>`).join('')}</div>
   <h3>Chữ trong câu</h3><div class="te-chips">${S.words.map(w=>{const k=w.toLowerCase();seen[k]=(seen[k]||0)+1;const usedUp=(cnt[k]||0)>=seen[k];return `<button type="button" class="te-c wd${usedUp?' used':''}" data-kind="word" data-v="${esc(w)}">${esc(w)}</button>`}).join('')}</div>
   <h3>Chỗ trống</h3><div class="te-chips">${p.gaps.map(g=>`<button type="button" class="te-c wd" data-kind="word" data-v="${g}">${g}</button>`).join('')}</div>`;
  $('te-own').onsubmit=e=>{e.preventDefault();const v=$('te-ownv').value.trim();if(!v)return;applyChip('label',v);$('te-ownv').value=''}}
function nodeHTML(n){if(n.leaf!==undefined)return `<div class="te-leaf${S.sel===n.id?' sel':''}" data-id="${n.id}" data-drag="move">${esc(n.leaf)||'•'}</div>`;
  const g=S.cmp?(S.cmp.good.has(n.id)?' ok':' bad'):'';
  const lb=`<div class="te-lab${S.sel===n.id?' sel':''}${n.label?'':' empty'}${g}" data-id="${n.id}" data-drop="label" data-drag="move" tabindex="0">${n.label?esc(lab(n.label)):'?'}${n.feat.map(f=>`<span class="te-ft">[${esc(f)}]</span>`).join('')}</div>`;
  if(n.tri){const words=n.kids.map(k=>k.leaf!==undefined?k.leaf:'('+ser(k)+')').join(' ');
    return `<div class="te-n tri" data-id="${n.id}">${lb}<div class="te-trib" data-id="${n.id}" data-drop="add">${esc(words)||'…'}</div></div>`}
  return `<div class="te-n" data-id="${n.id}">${lb}<div class="te-kids">${n.kids.map(nodeHTML).join('')}<div class="te-add" data-id="${n.id}" data-drop="add" title="Thả vào đây để thêm nhánh">+</div></div></div>`}
function render(){const t=$('te-tree');
  t.innerHTML=S.root?nodeHTML(S.root):`<div class="te-start" data-drop="root"><p>Kéo một nhãn (thường là <b>S</b> hoặc <b>NP</b>) vào đây để bắt đầu,</p><button type="button" class="te-b pri" data-start="S">Bắt đầu với S</button> <button type="button" class="te-b" data-start="NP">Bắt đầu với NP</button></div>`;
  palette();props();requestAnimationFrame(lines);if(!$('te-brbox').hidden)$('te-brt').value=ser(S.root)}
function lines(){if(!S)return;const cv=$('te-canvas'),svg=$('te-lines'),tr=$('te-tree');const cb=cv.getBoundingClientRect();
  const W=Math.max(tr.scrollWidth,cv.clientWidth),H=Math.max(tr.scrollHeight+20,cv.clientHeight);svg.setAttribute('width',W);svg.setAttribute('height',H);
  let out='';const pos=el=>{const r=el.getBoundingClientRect();return {x:r.left-cb.left+cv.scrollLeft,y:r.top-cb.top+cv.scrollTop,w:r.width,h:r.height}};
  tr.querySelectorAll('.te-n').forEach(nEl=>{const L=nEl.querySelector(':scope>.te-lab');if(!L)return;const a=pos(L);const x1=a.x+a.w/2,y1=a.y+a.h;
    if(nEl.classList.contains('tri')){const b=pos(nEl.querySelector(':scope>.te-trib'));out+=`<path d="M${x1} ${y1+2}L${b.x+4} ${b.y}H${b.x+b.w-4}Z"/>`;return}
    nEl.querySelectorAll(':scope>.te-kids>.te-n>.te-lab, :scope>.te-kids>.te-leaf').forEach(c=>{const p=pos(c);out+=`<line x1="${x1}" y1="${y1+2}" x2="${p.x+p.w/2}" y2="${p.y-2}"/>`})});
  svg.innerHTML=out}
function props(){const box=$('te-prop');const f=S.sel&&find(S.root,S.sel);
  if(!f){box.innerHTML=`<h3>Nút đang chọn</h3><p class="te-hint">Bấm vào một nhãn hoặc một chữ trên cây để chọn và sửa.</p>${S.opt.mode==='practice'&&S.opt.answer?'<p class="te-hint">Vẽ xong bấm <b>Kiểm tra</b>: nút đúng hiện viền xanh, nút sai viền đỏ.</p>':''}`;return}
  const n=f.n;
  if(n.leaf!==undefined){box.innerHTML=`<h3>Chữ (lá)</h3><label class="te-l">Nội dung<input id="te-pv" value="${esc(n.leaf)}"></label>
    <div class="te-row"><button type="button" class="te-b" data-op="left">←</button><button type="button" class="te-b" data-op="right">→</button><button type="button" class="te-b danger" data-op="del">Xoá</button></div>`;
    $('te-pv').oninput=e=>{snap();n.leaf=e.target.value;renderKeep()};return}
  box.innerHTML=`<h3>Nút</h3><label class="te-l">Nhãn<input id="te-pv" value="${esc(n.label)}" placeholder="vd: NP"></label>
   <div class="te-chips">${FEATS.map(x=>`<button type="button" class="te-c ft${n.feat.includes(x)?' on':''}" data-tf="${x}">[${x}]</button>`).join('')}</div>
   <label class="te-chk"><input type="checkbox" id="te-tri" ${n.tri?'checked':''}> Vẽ tam giác (không phân tích bên trong)</label>
   <div class="te-row"><button type="button" class="te-b" data-op="child">+ Nhánh con</button><button type="button" class="te-b" data-op="wrap">Bọc bằng nút cha</button></div>
   <label class="te-l">Thêm chữ gõ tay<input id="te-pw" placeholder="gõ rồi Enter"></label>
   <div class="te-row"><button type="button" class="te-b" data-op="left">←</button><button type="button" class="te-b" data-op="right">→</button><button type="button" class="te-b" data-op="up">Gỡ nút, giữ con</button><button type="button" class="te-b danger" data-op="del">Xoá nhánh</button></div>`;
  $('te-pv').onchange=e=>{snap();n.label=e.target.value.trim();changed()};
  $('te-pv').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};
  $('te-tri').onchange=e=>{snap();n.tri=e.target.checked;changed()};
  $('te-pw').onkeydown=e=>{if(e.key==='Enter'&&e.target.value.trim()){e.preventDefault();snap();n.kids.push({id:nid(),leaf:e.target.value.trim()});e.target.value='';changed();setTimeout(()=>$('te-pw')&&$('te-pw').focus(),0)}}}
function renderKeep(){const a=document.activeElement&&document.activeElement.id;const pos=a&&document.activeElement.selectionStart;render();if(a&&$(a)){$(a).focus();try{$(a).setSelectionRange(pos,pos)}catch(e){}}if(S.opt.onChange)S.opt.onChange(ser(S.root))}

/* ===== thao tác ===== */
function applyChip(kind,v,targetId,where){const tid=targetId||S.sel;
  if(!S.root){if(kind==='label'){snap();S.root={id:nid(),label:v,feat:[],tri:false,kids:[]};S.sel=S.root.id;changed()}return}
  const f=tid&&find(S.root,tid);if(!f){window.AUTH&&window.AUTH.toast('Chọn một nút trên cây trước.');return}
  const n=f.n;snap();
  if(kind==='label'){
    if(n.leaf!==undefined){const w={id:nid(),label:v,feat:[],tri:false,kids:[n]};f.p.kids[f.p.kids.indexOf(n)]=w;S.sel=w.id}
    else if(where==='add'){const c={id:nid(),label:v,feat:[],tri:false,kids:[]};n.kids.push(c);S.sel=c.id}
    else n.label=v}
  else if(kind==='feat'){const host=n.leaf!==undefined?f.p:n;const i=host.feat.indexOf(v);if(i>=0)host.feat.splice(i,1);else host.feat.push(v)}
  else if(kind==='word'){const host=n.leaf!==undefined?f.p:n;host.kids.push({id:nid(),leaf:v})}
  changed()}
function moveNode(id,targetId){if(id===targetId)return;const f=find(S.root,id),t=find(S.root,targetId);if(!f||!t)return;
  if(contains(f.n,targetId)){window.AUTH&&window.AUTH.toast('Không thể thả một nút vào bên trong chính nó.');return}
  snap();const host=t.n.leaf!==undefined?t.p:t.n;
  if(!f.p){return}f.p.kids.splice(f.p.kids.indexOf(f.n),1);host.kids.push(f.n);S.sel=f.n.id;changed()}
function del(id){const f=find(S.root,id);if(!f)return;snap();if(!f.p)S.root=null;else f.p.kids.splice(f.p.kids.indexOf(f.n),1);S.sel=null;changed()}
function op(name){const f=S.sel&&find(S.root,S.sel);if(!f)return;const n=f.n,p=f.p;
  if(name==='del')return del(n.id);
  snap();
  if(name==='child'){const c={id:nid(),label:'',feat:[],tri:false,kids:[]};n.kids.push(c);S.sel=c.id}
  if(name==='wrap'){const w={id:nid(),label:'',feat:[],tri:false,kids:[n]};if(!p)S.root=w;else p.kids[p.kids.indexOf(n)]=w;S.sel=w.id}
  if((name==='left'||name==='right')&&p){const i=p.kids.indexOf(n),j=name==='left'?i-1:i+1;if(j>=0&&j<p.kids.length){p.kids[i]=p.kids[j];p.kids[j]=n}}
  if(name==='up'&&p){const i=p.kids.indexOf(n);p.kids.splice(i,1,...n.kids);S.sel=null}
  else if(name==='up'&&!p&&n.kids.length===1&&n.kids[0].leaf===undefined){S.root=n.kids[0];S.sel=null}
  changed()}

/* ===== kéo thả bằng con trỏ (chuột và cảm ứng) ===== */
let drag=null;
function dropTarget(x,y){const el=document.elementFromPoint(x,y);if(!el)return null;
  if(el.closest('#te-trash'))return {trash:true,el:$('te-trash')};
  const d=el.closest('[data-drop]');if(d&&d.closest('#te-canvas'))return {el:d,kind:d.dataset.drop,id:d.dataset.id};
  const lf=el.closest('.te-leaf');if(lf&&lf.closest('#te-canvas'))return {el:lf,kind:'label',id:lf.dataset.id};
  return null}
function onDown(e){if(e.button>0||!S)return;const c=e.target.closest('[data-kind],[data-drag]');if(!c||!M.contains(c))return;
  if(e.target.closest('input,textarea'))return;
  drag={src:c,x:e.clientX,y:e.clientY,on:false,kind:c.dataset.kind||'move',v:c.dataset.v,id:c.dataset.id}}
function onMove(e){if(!drag)return;if(!drag.on){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;drag.on=true;
    const g=document.createElement('div');g.className='te-ghost';g.textContent=drag.kind==='move'?(drag.src.textContent||'').slice(0,30):(drag.src.textContent);document.body.appendChild(g);drag.g=g;
    if(drag.kind==='move')$('te-trash').hidden=false;document.body.classList.add('te-dragging')}
  e.preventDefault();drag.g.style.left=e.clientX+12+'px';drag.g.style.top=e.clientY+12+'px';
  const t=dropTarget(e.clientX,e.clientY);M.querySelectorAll('.te-over').forEach(x=>x.classList.remove('te-over'));if(t)t.el.classList.add('te-over')}
function onUp(e){if(!drag)return;const d=drag;drag=null;M.querySelectorAll('.te-over').forEach(x=>x.classList.remove('te-over'));document.body.classList.remove('te-dragging');$('te-trash').hidden=true;
  if(d.g)d.g.remove();
  if(!d.on){ // bấm, không kéo
    if(d.kind==='move'){S.sel=d.id;render();return}
    applyChip(d.kind,d.v);return}
  const t=dropTarget(e.clientX,e.clientY);if(!t)return;
  if(t.trash){if(d.kind==='move')del(d.id);return}
  if(t.kind==='root'){if(d.kind==='label')applyChip('label',d.v);return}
  if(d.kind==='move'){moveNode(d.id,t.id);return}
  applyChip(d.kind,d.v,t.id,t.kind)}
function wire(){
  M.addEventListener('pointerdown',onDown);window.addEventListener('pointermove',onMove,{passive:false});window.addEventListener('pointerup',onUp);
  M.addEventListener('click',e=>{if(!S)return;const b=e.target.closest('[data-op]');if(b){op(b.dataset.op);return}
    const tf=e.target.closest('[data-tf]');if(tf){applyChip('feat',tf.dataset.tf);return}
    const st=e.target.closest('[data-start]');if(st){applyChip('label',st.dataset.start);return}});
  M.addEventListener('dblclick',e=>{const l=e.target.closest('.te-lab,.te-leaf');if(!l||!S)return;S.sel=l.dataset.id;render();const i=$('te-pv');if(i){i.focus();i.select()}});
  M.addEventListener('keydown',e=>{if(!S)return;
    if(e.key==='Escape'){e.stopPropagation();close();return}
    if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('te-undo').click()}
    if((e.key==='Delete'||e.key==='Backspace')&&S.sel){e.preventDefault();del(S.sel)}
    if(e.key==='Enter'&&e.target.classList.contains('te-lab')){S.sel=e.target.dataset.id;render()}});
  $('te-close').onclick=close;
  $('te-undo').onclick=()=>{if(!S.undo.length)return;try{S.root=parse(S.undo.pop())}catch(e){}S.sel=null;S.cmp=null;$('te-res').hidden=true;render();if(S.opt.onChange)S.opt.onChange(ser(S.root))};
  $('te-clear').onclick=()=>{const b=$('te-clear');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Bấm lần nữa';setTimeout(()=>{delete b.dataset.arm;b.textContent='Xoá hết'},2200);return}delete b.dataset.arm;b.textContent='Xoá hết';snap();S.root=null;S.sel=null;changed()};
  $('te-br').onclick=()=>{const b=$('te-brbox');b.hidden=!b.hidden;if(!b.hidden){$('te-brt').value=ser(S.root);$('te-brerr').textContent=''}};
  $('te-brapply').onclick=()=>{try{const r=parse($('te-brt').value);snap();S.root=r;S.sel=null;changed();$('te-brerr').textContent=''}catch(err){$('te-brerr').textContent=err.message}};
  $('te-check').onclick=()=>{let ans;try{ans=parse(S.opt.answer)}catch(e){return}if(!S.root){window.AUTH&&window.AUTH.toast('Chưa có cây để kiểm tra.');return}
    S.cmp=compare(S.root,ans);const c=S.cmp;render();const r=$('te-res');r.hidden=false;
    r.className='te-res '+(c.exact?'ok':'');
    r.innerHTML=c.exact?'<b>Khớp hoàn toàn với đáp án.</b>':`<b>Đúng ${c.hit}/${c.total} thành tố</b> của đáp án${c.extra?` · ${c.extra} nút sai hoặc thừa (viền đỏ)`:''}.${c.leavesOk?'':' Các chữ ở lá chưa đủ hoặc chưa đúng thứ tự.'}${c.gapsOk?'':' Số chỗ trống (gap) chưa khớp.'}`};
  $('te-show').onclick=()=>{const a=$('te-ans');a.hidden=!a.hidden;if(!a.hidden)a.innerHTML='<h3>Đáp án</h3>'+(window.tDraw?`<div class="tscroll">${window.tDraw(S.opt.answer)}</div>`:'');$('te-show').textContent=a.hidden?'Xem đáp án':'Ẩn đáp án'};
  $('te-save').onclick=async()=>{if(!S.root){window.AUTH&&window.AUTH.toast('Cây đang trống.');return}const b=$('te-save');b.disabled=true;b.textContent='Đang lưu…';
    try{await S.opt.onSave(ser(S.root));close()}catch(err){window.AUTH&&window.AUTH.toast(err.message||'Lưu không được')}finally{b.disabled=false;b.textContent='Lưu cây'}};
  $('te-canvas').addEventListener('scroll',()=>requestAnimationFrame(lines));window.addEventListener('resize',()=>S&&requestAnimationFrame(lines));
}
window.TreeEditor={open,close,parse,serialize:ser,tokens,compare};
}
