/* ---------- CÔNG CỤ VẼ CÂY KÉO THẢ ----------
   TreeEditor.open({mode:'practice'|'admin', title, sentence, initial, answer, notation:'book'|'key', onChange(br), onSave(br)})
   Ký hiệu ngoặc giống phần đáp án: [Nhãn {đặc điểm} con …], Nhãn^ = tam giác, a~b = một lá nhiều chữ. */
{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lab=l=>String(l||'').replace(/''/g,'″').replace(/'/g,'′');
const VT=[['trans','V trans'],['intrans','V intrans'],['intens','V intens'],['ditrans','V ditrans'],['complex','V complex'],['prep','V prep']];
const NOTE={book:{'Trợ động từ & thì':'Phủ định: sách không có nút riêng — <i>not / n\'t</i> gắn chung vào trợ động từ có thì (vd <b>MOD</b> → <i>would not</i>, <b>TENSE</b> → <i>did not</i>, tr. 128–129). Kéo cả hai chữ vào cùng một nút.'}};
const GROUPS={
  book:[
    ['Cấp câu (mệnh đề)',['S',"S'","S''",'C']],
    ['Cụm từ',['NP','VP','AP','AdvP','PP','NOM']],
    ['Động từ chính trong VP',VT.map(([f,t])=>['V',f,t])],
    ['Từ loại (head)',['N','V','A','Adv','P','pronoun','name','Prt']],
    ['Mạo từ / định từ trong NP',['DET','ART','DEM','POSS','Q','PRE-DET','QA','DEG','PartP','V-part']],
    ['Trợ động từ & thì',['TENSE','MOD','PERF','PROG','PASS','to']]],
  key:[
    ['Cấp câu (mệnh đề)',['S','S̄','S̿','COMP']],
    ['Cụm từ',['NP','VP','VGrp','AP','AdvP','PP','NOM']],
    ['Động từ chính trong VP',VT.map(([f,t])=>['V',f,t])],
    ['Từ loại (head)',['N','V','A','Adv','P','PRO','PN']],
    ['Mạo từ / định từ trong NP',['DET','ART','POSS','DEM','Q','PREDET']],
    ['Trợ động từ & thì',['AUX','TENSE','MOD','PERF','PROG','PASS']],
    ['Phủ định',['NEG']]]};
const PAL={
  book:{labels:[...new Set(GROUPS.book.flatMap(g=>g[1].filter(x=>typeof x==='string')))],gaps:['•','•₁','•₂','Ø']},
  key:{labels:[...new Set(GROUPS.key.flatMap(g=>g[1].filter(x=>typeof x==='string')))],gaps:['Ø','Ø₁','Ø₂']}};
const FEATS=['trans','intrans','ditrans','intens','complex','prep','phrasal','past','pres','-tense'];
const FGROUPS=[['Loại động từ',['trans','intrans','ditrans','intens','complex','prep','phrasal']],['Thì',['past','pres','-tense']]];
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
     <div class="te-hb"><button type="button" class="te-b" id="te-undo" title="Hoàn tác (Ctrl+Z)">↶ Hoàn tác</button><button type="button" class="te-b" id="te-clear">Xoá hết</button><button type="button" class="te-b" id="te-br" title="Xem / sửa dạng ngoặc">[ ]</button>
     <button type="button" class="te-b" id="te-check">Kiểm tra</button><button type="button" class="te-b" id="te-show">Xem đáp án</button><button type="button" class="te-b pri" id="te-save">Lưu cây</button><button type="button" class="te-b" id="te-close" aria-label="Đóng">Đóng</button></div></div>
   <div class="te-body">
     <aside class="te-pal" id="te-pal"></aside>
     <div class="te-main">
       <div class="te-words" id="te-words"></div>
       <div class="te-tip" id="te-tip"></div>
       <div class="te-res" id="te-res" hidden></div>
       <div class="te-brbox" id="te-brbox" hidden><textarea id="te-brt" spellcheck="false"></textarea><div class="te-brrow"><button type="button" class="te-b" id="te-brapply">Áp dụng ngoặc</button><span id="te-brerr" class="te-err"></span></div></div>
       <div class="te-work"><div class="te-canvas" id="te-canvas"><div class="te-tree" id="te-tree"></div></div><div class="te-side" id="te-side" aria-label="Thao tác với nút đang chọn"></div></div>
       <div class="te-ans" id="te-ans" hidden></div>
     </div>
   </div>
   <div class="te-trash" id="te-trash" hidden>🗑 Thả vào đây để xoá nhánh</div>
  </div>`;document.body.appendChild(m);return m}
const $=id=>document.getElementById(id);
let S=null; // state
function open(opt){if(!M){M=build();wire()}
  S={opt,root:null,sel:null,edit:null,fix:false,undo:[],words:tokens(opt.sentence),cmp:null};
  try{S.root=parse(opt.initial)}catch(e){S.root=null}
  if(S.root)S.sel=S.root.id;
  $('te-title').textContent=opt.title||(opt.mode==='admin'?'Sửa cây đáp án':'Tự vẽ cây');
  $('te-sent').innerHTML=opt.sentence?esc(String(opt.sentence).replace(/<[^>]+>/g,'')):'';
  $('te-check').hidden=$('te-show').hidden=opt.mode!=='practice'||!opt.answer;
  $('te-save').hidden=opt.mode!=='admin';
  $('te-res').hidden=true;$('te-ans').hidden=true;$('te-brbox').hidden=true;$('te-show').textContent='Xem đáp án';
  M.hidden=false;document.body.classList.add('te-open');render();const cv=$('te-canvas');cv.scrollTo(Math.max(0,(cv.scrollWidth-cv.clientWidth)/2),0)}
function close(){if(!M)return;M.hidden=true;document.body.classList.remove('te-open');S=null}
function snap(){S.undo.push(ser(S.root));if(S.undo.length>80)S.undo.shift()}
function changed(){S.cmp=null;$('te-res').hidden=true;render();if(S.opt.onChange)S.opt.onChange(ser(S.root))}
function used(){const w=[];if(S.root)(function go(n){if(n.leaf!==undefined)String(n.leaf).split(/\s+/).forEach(x=>w.push(x.toLowerCase()));else n.kids.forEach(go)})(S.root);return w}
const selNode=()=>{const f=S.sel&&find(S.root,S.sel);return f?f.n:null};

/* bảng nhãn + đặc điểm (trái) và dải chữ trong câu (trên cây) */
function palette(){const nt=S.opt.notation==='key'?'key':'book';const sn=selNode();const host=sn&&sn.leaf===undefined?sn:null;
  const chip=x=>{if(typeof x==='string')return `<button type="button" class="te-c lab" data-kind="label" data-v="${esc(x)}">${esc(lab(x))}</button>`;
    return `<button type="button" class="te-c lab vt" data-kind="label" data-v="${esc(x[0])}" data-f="${x[1]}" title="Động từ ${x[1]} (nhãn V kèm đặc điểm [${x[1]}])">V <small>[${x[1]}]</small></button>`};
  $('te-pal').innerHTML=(S.fix?`<div class="te-fixnote">Đang <b>sửa</b> nút đã chọn — bấm một nhãn bên dưới để thay vào. <button type="button" class="te-b sm" data-op="fixoff">Huỷ</button></div>`:'')+
   GROUPS[nt].map(([h,list])=>`<h3>${h}</h3><div class="te-chips">${list.map(chip).join('')}</div>${NOTE[nt]&&NOTE[nt][h]?`<p class="te-note">${NOTE[nt][h]}</p>`:''}`).join('')+
   `<form class="te-own" id="te-own"><input id="te-ownv" placeholder="Nhãn khác…" aria-label="Nhãn khác"><button class="te-b sm">Thêm</button></form>`+
   FGROUPS.map(([h,list])=>`<h3>${h} <small>(bật/tắt cho nút đang chọn)</small></h3><div class="te-chips">${list.map(f=>`<button type="button" class="te-c ft${host&&host.feat.includes(f)?' on':''}" data-kind="feat" data-v="${f}">[${f}]</button>`).join('')}</div>`).join('');
  $('te-pal').classList.toggle('fixing',!!S.fix);
  $('te-own').onsubmit=e=>{e.preventDefault();const v=$('te-ownv').value.trim();if(!v)return;applyChip('label',v);$('te-ownv').value=''}}
function wordsBar(){const p=PAL[S.opt.notation==='key'?'key':'book'];const u=used();const cnt={};u.forEach(w=>cnt[w]=(cnt[w]||0)+1);const seen={};
  $('te-words').innerHTML=`<span class="te-wl">Chữ trong câu</span>${S.words.map(w=>{const k=w.toLowerCase();seen[k]=(seen[k]||0)+1;const usedUp=(cnt[k]||0)>=seen[k];return `<button type="button" class="te-c wd${usedUp?' used':''}" data-kind="word" data-v="${esc(w)}" title="${usedUp?'Đã dùng trên cây':'Kéo vào cây hoặc bấm để thêm dưới nút đang chọn'}">${esc(w)}</button>`}).join('')}
   <span class="te-wsep"></span>${p.gaps.map(g=>`<button type="button" class="te-c wd gap" data-kind="word" data-v="${g}" title="Chỗ trống (gap)">${g}</button>`).join('')}
   <form class="te-own w" id="te-ownw"><input id="te-ownwv" placeholder="chữ khác…" aria-label="Chữ khác"></form>`;
  $('te-ownw').onsubmit=e=>{e.preventDefault();const v=$('te-ownwv').value.trim();if(!v)return;applyChip('word',v);$('te-ownwv').value='';setTimeout(()=>$('te-ownwv')&&$('te-ownwv').focus(),0)}}
function tip(){const t=$('te-tip');const n=selNode();
  if(!S.root){t.innerHTML='Bấm <b>S</b> (hoặc nhãn khác) ở bảng bên trái để bắt đầu cây.';return}
  if(!n){t.innerHTML='Bấm vào một nút trên cây để chọn nó.';return}
  if(S.fix){t.innerHTML=n.leaf!==undefined?`<span class="te-fixt">Đang sửa chữ <b>${esc(n.leaf)}</b></span> — bấm một chữ ở dải trên để thay vào (hoặc ✎ để gõ).`:`<span class="te-fixt">Đang sửa nút <b>${esc(lab(n.label)||'?')}</b></span> — bấm một nhãn ở bảng bên trái để thay vào, các nhánh con giữ nguyên.`;return}
  if(n.leaf!==undefined){t.innerHTML=`Đang chọn chữ <b>${esc(n.leaf)}</b> — bấm một nhãn để đặt nhãn ngay trên chữ này.`;return}
  t.innerHTML=n.label?`Đang chọn <b>${esc(lab(n.label))}</b> — bấm hoặc kéo nhãn / chữ để thêm <b>nhánh dưới ${esc(lab(n.label))}</b>. Bấm nút khác để chọn nút đó.`:'Nút mới chưa có nhãn — bấm một nhãn ở bảng bên trái để đặt tên.'}

/* ===== bố cục giống cây đáp án: một con thì thẳng xuống, nhiều con thì chia đều ===== */
let ctx2=null;const meas=(t,f)=>{if(!ctx2)ctx2=document.createElement('canvas').getContext('2d');ctx2.font=f;return ctx2.measureText(String(t)).width};
const F_LAB='700 14px "Be Vietnam Pro",sans-serif',F_FT='500 11px "Be Vietnam Pro",sans-serif',F_LF='italic 15px Georgia,serif';
const GAP=20,ROW=46,PADX=40,TOP=64;
function lay(n,d,rows){n._d=d;
  if(n.leaf!==undefined){n._w=meas(n.leaf||'•',F_LF)+18;n._h=28;rows[d]=Math.max(rows[d]||0,n._h);n._W=n._w;return n._W}
  n._w=Math.max(40,meas(lab(n.label)||'?',F_LAB)+22,...n.feat.map(f=>meas('['+f+']',F_FT)+16));n._h=26+14*n.feat.length;rows[d]=Math.max(rows[d]||0,n._h);
  if(n.tri){const words=n.kids.map(k=>k.leaf!==undefined?k.leaf:ser(k)).join(' ')||'…';n._tw=meas(words,F_LF)+28;n._words=words;rows[d+1]=Math.max(rows[d+1]||0,28);n._W=Math.max(n._w,n._tw,70);return n._W}
  let s=0;n.kids.forEach((k,i)=>{s+=lay(k,d+1,rows)+(i?GAP:0)});n._W=Math.max(n._w,s);return n._W}
function place(n,x){n._x=x+n._W/2;if(n.leaf!==undefined||n.tri)return;
  const s=n.kids.reduce((a,k,i)=>a+k._W+(i?GAP:0),0);let cx=x+(n._W-s)/2;n.kids.forEach(k=>{place(k,cx);cx+=k._W+GAP});
  if(n.kids.length===1)n._x=n.kids[0]._x;else if(n.kids.length>1)n._x=(n.kids[0]._x+n.kids[n.kids.length-1]._x)/2}
function side(){const n=selNode(),leaf=n&&n.leaf!==undefined,no=!n;
  const B=(op,ic,tx,cls,dis,title)=>`<button type="button" data-op="${op}" class="${cls||''}"${dis?' disabled':''} title="${title}"><span class="ic">${ic}</span><span class="tx">${tx}</span></button>`;
  $('te-side').innerHTML=`<div class="te-sh">${no?'Chưa chọn nút':leaf?'Chữ: <b>'+esc(n.leaf)+'</b>':'Nút: <b>'+esc(lab(n.label)||'?')+'</b>'}</div>`+
   B('child','＋','Thêm nhánh','',no||leaf,'Thêm một nhánh con trống dưới nút đang chọn')+
   B('fix','⟲','Sửa',S.fix?'fix on':'fix',no,'Bấm rồi chọn nhãn / chữ trong bảng để thay vào nút đang chọn')+
   B('edit','✎','Gõ lại','',no,'Gõ lại nhãn / chữ (bấm đúp cũng được)')+
   B('del','✕','Xoá','del',no,'Xoá nút đang chọn và mọi nhánh bên dưới (phím Delete)')+'<i></i>'+
   B('left','◀','Sang trái','',no,'Đổi chỗ sang trái')+B('right','▶','Sang phải','',no,'Đổi chỗ sang phải')+
   B('tri','△','Tam giác',n&&n.tri?'on':'',no||leaf,'Vẽ tam giác (không phân tích bên trong)')+
   B('wrap','⤒','Bọc nút cha','',no,'Thêm một nút cha trống bên trên')+B('up','⤓','Gỡ nút','',no||leaf,'Gỡ nút này, giữ các nhánh con')}
function render(){const t=$('te-tree');palette();wordsBar();tip();side();
  if(!$('te-brbox').hidden)$('te-brt').value=ser(S.root);
  if(!S.root){t.style.width='';t.style.height='';t.innerHTML=`<div class="te-start" data-drop="root"><p>Chưa có cây. Kéo hoặc bấm một nhãn ở bảng bên trái — thường là <b>S</b> — để bắt đầu.</p><button type="button" class="te-b pri" data-start="S">Bắt đầu với S</button> <button type="button" class="te-b" data-start="NP">Bắt đầu với NP</button></div>`;return}
  const rows=[];lay(S.root,0,rows);const Y=[TOP];rows.forEach((h,i)=>Y[i+1]=Y[i]+h+ROW);
  const cv=$('te-canvas');const W=Math.max(S.root._W+PADX*2,cv.clientWidth-2),H=Y[rows.length]+40;
  place(S.root,(W-S.root._W)/2);
  let els='',ln='';
  (function go(n){const y=Y[n._d];const g=S.cmp&&n.leaf===undefined?(S.cmp.good.has(n.id)?' ok':' bad'):'';const sel=S.sel===n.id?(S.fix?' sel fixing':' sel'):'';
    if(n.leaf!==undefined){els+=`<div class="te-leaf${sel}" data-id="${n.id}" data-drag="move" style="left:${n._x}px;top:${y}px">${S.edit===n.id?`<input class="te-in" id="te-in" value="${esc(n.leaf)}" size="${Math.max(3,n.leaf.length)}">`:esc(n.leaf)||'•'}</div>`;return}
    els+=`<div class="te-lab${sel}${n.label?'':' empty'}${g}" data-id="${n.id}" data-drag="move" tabindex="0" style="left:${n._x}px;top:${y}px">${S.edit===n.id?`<input class="te-in" id="te-in" value="${esc(n.label)}" size="${Math.max(3,n.label.length)}" list="te-dl">`:(n.label?esc(lab(n.label)):'?')}${n.feat.map(f=>`<span class="te-ft">[${esc(f)}]</span>`).join('')}</div>`;
    const by=y+n._h+1;
    if(n.tri){const ty=Y[n._d+1];ln+=`<path d="M${n._x} ${by}L${n._x-n._tw/2+6} ${ty}H${n._x+n._tw/2-6}Z"/>`;els+=`<div class="te-trib" data-id="${n.id}" style="left:${n._x}px;top:${ty+2}px">${esc(n._words)}</div>`;return}
    n.kids.forEach(k=>{ln+=`<line x1="${n._x}" y1="${by}" x2="${k._x}" y2="${Y[k._d]-1}"/>`;go(k)})})(S.root);
  t.style.width=W+'px';t.style.height=H+'px';
  t.innerHTML=`<svg class="te-lines" width="${W}" height="${H}">${ln}</svg>${els}<datalist id="te-dl">${PAL[S.opt.notation==='key'?'key':'book'].labels.map(l=>`<option value="${esc(l)}">`).join('')}</datalist>`;
  const inp=$('te-in');if(inp){inp.focus();inp.select();
    const commit=()=>{if(!S||S.edit===null)return;const n=find(S.root,S.edit);S.edit=null;if(n){const v=inp.value.trim();if(n.n.leaf!==undefined){if(v!==n.n.leaf){snap();n.n.leaf=v||'•'}}else if(v!==n.n.label){snap();n.n.label=v}}changed()};
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit()}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();S.edit=null;render()}};inp.onblur=commit;inp.onpointerdown=e=>e.stopPropagation()}}
function scrollToSel(){const el=S&&S.sel&&$('te-tree').querySelector(`[data-id="${S.sel}"]`);if(el)el.scrollIntoView({block:'nearest',inline:'nearest'})}

/* ===== thao tác ===== */
const mk=(v,f)=>({id:nid(),label:v,feat:f?[...f]:[],tri:false,kids:[]});
function applyChip(kind,v,targetId,feats){feats=feats?String(feats).split(',').filter(Boolean):[];
  if(!S.root){if(kind==='label'){snap();S.root=mk(v,feats);S.sel=S.root.id;changed()}else window.AUTH&&window.AUTH.toast('Bắt đầu bằng một nhãn (vd S) trước.');return}
  const f=find(S.root,targetId||S.sel||S.root.id);if(!f)return;const n=f.n;
  if(kind==='feat'){const host=n.leaf!==undefined?f.p:n;if(!host)return;snap();const i=host.feat.indexOf(v);if(i>=0)host.feat.splice(i,1);else host.feat.push(v);changed();return}
  if(S.fix&&!targetId){ // chế độ Sửa: thay nhãn / chữ của nút đang chọn
    if(kind==='label'&&n.leaf===undefined){snap();n.label=v;if(feats.length)n.feat=n.feat.filter(x=>!FGROUPS[0][1].includes(x)).concat(feats);S.fix=false;changed();return}
    if(kind==='word'&&n.leaf!==undefined){snap();n.leaf=v;S.fix=false;changed();return}
    if(kind==='word'&&n.leaf===undefined){window.AUTH&&window.AUTH.toast('Đang sửa một nút nhãn — hãy chọn nhãn ở bảng bên trái.');return}
    if(kind==='label'&&n.leaf!==undefined){window.AUTH&&window.AUTH.toast('Đang sửa một chữ — hãy chọn chữ ở dải trên cây.');return}}
  snap();
  if(kind==='label'){
    if(n.leaf!==undefined){const w=mk(v,feats);w.kids=[n];f.p.kids[f.p.kids.indexOf(n)]=w;S.sel=w.id}
    else if(!n.label){n.label=v;if(feats.length)n.feat=[...new Set([...n.feat,...feats])]}
    else{n.kids.push(mk(v,feats));S.sel=n.id}}
  else if(kind==='word'){if(n.leaf!==undefined){f.p.kids.splice(f.p.kids.indexOf(n)+1,0,{id:nid(),leaf:v})}else n.kids.push({id:nid(),leaf:v})}
  changed()}
function moveNode(id,targetId){if(id===targetId)return;const f=find(S.root,id),t=find(S.root,targetId);if(!f||!t||!f.p)return;
  if(contains(f.n,targetId)){window.AUTH&&window.AUTH.toast('Không thể thả một nút vào bên trong chính nó.');return}
  snap();f.p.kids.splice(f.p.kids.indexOf(f.n),1);
  if(t.n.leaf!==undefined){t.p.kids.splice(t.p.kids.indexOf(t.n)+1,0,f.n)}else t.n.kids.push(f.n);
  S.sel=f.n.id;changed()}
function del(id){const f=find(S.root,id);if(!f)return;snap();S.fix=false;if(!f.p){S.root=null;S.sel=null}else{f.p.kids.splice(f.p.kids.indexOf(f.n),1);S.sel=f.p.id}changed()}
function op(name){if(name==='fixoff'){S.fix=false;render();return}const f=S.sel&&find(S.root,S.sel);if(!f)return;const n=f.n,p=f.p;
  if(name==='del')return del(n.id);
  if(name==='edit'){S.edit=n.id;S.fix=false;render();return}
  if(name==='fix'){S.fix=!S.fix;render();return}
  snap();
  if(name==='child'){const c=mk('');n.kids.push(c);S.sel=c.id}
  if(name==='tri')n.tri=!n.tri;
  if(name==='wrap'){const w=mk('');w.kids=[n];if(!p)S.root=w;else p.kids[p.kids.indexOf(n)]=w;S.sel=w.id}
  if((name==='left'||name==='right')&&p){const i=p.kids.indexOf(n),j=name==='left'?i-1:i+1;if(j>=0&&j<p.kids.length){p.kids[i]=p.kids[j];p.kids[j]=n}}
  if(name==='up'){if(p){p.kids.splice(p.kids.indexOf(n),1,...n.kids);S.sel=p.id}else if(n.kids.length===1&&n.kids[0].leaf===undefined){S.root=n.kids[0];S.sel=S.root.id}}
  changed()}

/* ===== kéo thả bằng con trỏ (chuột và cảm ứng) ===== */
let drag=null;
function dropTarget(x,y){const el=document.elementFromPoint(x,y);if(!el)return null;
  if(el.closest('#te-trash'))return {trash:true,el:$('te-trash')};
  const st=el.closest('[data-drop="root"]');if(st)return {el:st,kind:'root'};
  const nd=el.closest('#te-tree .te-lab,#te-tree .te-leaf,#te-tree .te-trib');if(nd)return {el:nd,id:nd.dataset.id};
  return null}
function onDown(e){if(e.button>0||!S)return;
  if(e.target.closest('input,textarea,.te-side'))return;
  const c=e.target.closest('[data-kind],[data-drag]');
  if(!c||!M.contains(c)){if(e.target.closest('#te-canvas')&&S.root&&!S.edit){S.sel=null;S.fix=false;render()}return}
  drag={src:c,x:e.clientX,y:e.clientY,on:false,kind:c.dataset.kind||'move',v:c.dataset.v,f:c.dataset.f,id:c.dataset.id}}
function onMove(e){if(!drag)return;if(!drag.on){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;drag.on=true;
    const g=document.createElement('div');g.className='te-ghost';g.textContent=(drag.src.textContent||'').trim().slice(0,30);document.body.appendChild(g);drag.g=g;
    if(drag.kind==='move')$('te-trash').hidden=false;document.body.classList.add('te-dragging')}
  e.preventDefault();drag.g.style.left=e.clientX+12+'px';drag.g.style.top=e.clientY+12+'px';
  const t=dropTarget(e.clientX,e.clientY);M.querySelectorAll('.te-over').forEach(x=>x.classList.remove('te-over'));if(t)t.el.classList.add('te-over')}
function onUp(e){if(!drag)return;const d=drag;drag=null;M.querySelectorAll('.te-over').forEach(x=>x.classList.remove('te-over'));document.body.classList.remove('te-dragging');$('te-trash').hidden=true;
  if(d.g)d.g.remove();
  if(!d.on){if(d.kind==='move'){if(S.sel!==d.id)S.fix=false;S.sel=d.id;S.edit=null;render();return}applyChip(d.kind,d.v,null,d.f);return}
  const t=dropTarget(e.clientX,e.clientY);if(!t)return;
  if(t.trash){if(d.kind==='move')del(d.id);return}
  if(t.kind==='root'){if(d.kind==='label')applyChip('label',d.v,null,d.f);return}
  if(d.kind==='move'){moveNode(d.id,t.id);return}
  if(S.fix&&t.id===S.sel){applyChip(d.kind,d.v,null,d.f);return}
  applyChip(d.kind,d.v,t.id,d.f)}
function wire(){
  M.addEventListener('pointerdown',onDown);window.addEventListener('pointermove',onMove,{passive:false});window.addEventListener('pointerup',onUp);
  M.addEventListener('click',e=>{if(!S)return;const b=e.target.closest('[data-op]');if(b){op(b.dataset.op);return}
    const st=e.target.closest('[data-start]');if(st){applyChip('label',st.dataset.start);return}});
  M.addEventListener('dblclick',e=>{const l=e.target.closest('.te-lab,.te-leaf');if(!l||!S)return;S.sel=S.edit=l.dataset.id;render()});
  M.addEventListener('keydown',e=>{if(!S)return;
    if(e.key==='Escape'){e.stopPropagation();if(S.fix){S.fix=false;render();return}close();return}
    if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('te-undo').click();return}
    if((e.key==='Delete'||e.key==='Backspace')&&S.sel){e.preventDefault();del(S.sel)}
    if((e.key==='F2'||e.key==='Enter')&&S.sel){e.preventDefault();S.edit=S.sel;render()}});
  $('te-close').onclick=close;
  $('te-undo').onclick=()=>{if(!S.undo.length)return;try{S.root=parse(S.undo.pop())}catch(e){}S.sel=S.root?S.root.id:null;S.edit=null;S.cmp=null;$('te-res').hidden=true;render();if(S.opt.onChange)S.opt.onChange(ser(S.root))};
  $('te-clear').onclick=()=>{const b=$('te-clear');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Bấm lần nữa';setTimeout(()=>{delete b.dataset.arm;b.textContent='Xoá hết'},2200);return}delete b.dataset.arm;b.textContent='Xoá hết';snap();S.root=null;S.sel=null;changed()};
  $('te-br').onclick=()=>{const b=$('te-brbox');b.hidden=!b.hidden;if(!b.hidden){$('te-brt').value=ser(S.root);$('te-brerr').textContent=''}};
  $('te-brapply').onclick=()=>{try{const r=parse($('te-brt').value);snap();S.root=r;S.sel=r?r.id:null;changed();$('te-brerr').textContent=''}catch(err){$('te-brerr').textContent=err.message}};
  $('te-check').onclick=()=>{let ans;try{ans=parse(S.opt.answer)}catch(e){return}if(!S.root){window.AUTH&&window.AUTH.toast('Chưa có cây để kiểm tra.');return}
    S.cmp=compare(S.root,ans);const c=S.cmp;render();const r=$('te-res');r.hidden=false;
    r.className='te-res '+(c.exact?'ok':'');
    r.innerHTML=c.exact?'<b>Khớp hoàn toàn với đáp án.</b>':`<b>Đúng ${c.hit}/${c.total} thành tố</b> của đáp án${c.extra?` · ${c.extra} nút sai hoặc thừa (viền đỏ)`:''}.${c.leavesOk?'':' Các chữ ở lá chưa đủ hoặc chưa đúng thứ tự.'}${c.gapsOk?'':' Số chỗ trống (gap) chưa khớp.'}`};
  $('te-show').onclick=()=>{const a=$('te-ans');a.hidden=!a.hidden;if(!a.hidden)a.innerHTML='<h3>Đáp án</h3>'+(window.tDraw?`<div class="tscroll">${window.tDraw(S.opt.answer)}</div>`:'');$('te-show').textContent=a.hidden?'Xem đáp án':'Ẩn đáp án'};
  $('te-save').onclick=async()=>{if(!S.root){window.AUTH&&window.AUTH.toast('Cây đang trống.');return}const b=$('te-save');b.disabled=true;b.textContent='Đang lưu…';
    try{await S.opt.onSave(ser(S.root));close()}catch(err){window.AUTH&&window.AUTH.toast(err.message||'Lưu không được')}finally{b.disabled=false;b.textContent='Lưu cây'}};
  window.addEventListener('resize',()=>{if(S&&!M.hidden)render()});
}
window.TreeEditor={open,close,parse,serialize:ser,tokens,compare};
}
