/* ---------- GÓP Ý (mọi người dùng) + TRANG QUẢN TRỊ (admin) ---------- */
{
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>{if(!v)return '—';const d=new Date(v);if(isNaN(d))return esc(v);const p=n=>String(n).padStart(2,'0');return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`};
const ST={active:['Hoạt động','ok'],pending:['Chờ duyệt','warn'],locked:['Đã khoá','bad']};
const toast=t=>window.AUTH&&window.AUTH.toast(t);

/* ===== ảnh đính kèm góp ý ===== */
const MAXIMG=4;let ATT=[];
function shrink(file){return new Promise((res,rej)=>{if(!/^image\//.test(file.type))return rej(new Error('Chỉ nhận file ảnh.'));
  const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{const M=1800,k=Math.min(1,M/Math.max(im.width,im.height));
    const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
    let q=.85,d=c.toDataURL('image/jpeg',q);while(d.length>2.6e6&&q>.4){q-=.15;d=c.toDataURL('image/jpeg',q)}res(d)};
  im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('Không đọc được ảnh (định dạng HEIC hãy đổi sang JPG).'))};im.src=url})}
async function addFiles(files){for(const f of [...files]){if(ATT.length>=MAXIMG){toast('Tối đa '+MAXIMG+' ảnh.');break}
  try{ATT.push(await shrink(f))}catch(e){toast(e.message)}}drawThumbs()}
function drawThumbs(){$('fbthumbs').innerHTML=ATT.map((d,i)=>`<span class="fbth"><img src="${d}" alt="Ảnh ${i+1}"><button type="button" data-rm="${i}" aria-label="Bỏ ảnh ${i+1}">×</button></span>`).join('');
  document.querySelector('.fbadd').hidden=ATT.length>=MAXIMG}
$('fbfile').onchange=e=>{addFiles(e.target.files);e.target.value=''};
$('fbthumbs').onclick=e=>{const b=e.target.closest('[data-rm]');if(b){ATT.splice(+b.dataset.rm,1);drawThumbs()}};
$('fbtext').addEventListener('paste',e=>{const fs=[...(e.clipboardData||{}).items||[]].filter(i=>i.kind==='file'&&/^image\//.test(i.type)).map(i=>i.getAsFile());if(fs.length){e.preventDefault();addFiles(fs)}});
const fbf=$('fbform');['dragover','dragenter'].forEach(t=>fbf.addEventListener(t,e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();fbf.classList.add('drop')}}));
['dragleave','drop'].forEach(t=>fbf.addEventListener(t,e=>{fbf.classList.remove('drop')}));fbf.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();addFiles(e.dataTransfer.files)}});
/* xem ảnh đã gửi (tải qua máy chủ, chỉ admin hoặc người gửi) */
const IMGC={};
async function imgData(id){if(IMGC[id])return IMGC[id];const j=await window.api('fbImage',{id});if(j.ok)IMGC[id]=j;return j}
const thumbsHTML=ids=>ids&&ids.length?`<div class="fbimgs">${ids.map(id=>`<button type="button" class="fbimg" data-img="${esc(id)}" aria-label="Xem ảnh"><span>Đang tải ảnh…</span></button>`).join('')}</div>`:'';
async function fillThumbs(root){for(const b of root.querySelectorAll('.fbimg:not([data-done])')){b.dataset.done=1;const j=await imgData(b.dataset.img);b.innerHTML=j.ok?`<img src="${j.data}" alt="Ảnh góp ý">`:`<span>${esc(j.msg||'Lỗi ảnh')}</span>`}}
/* trình xem ảnh: phóng to / thu nhỏ / kéo / xoay / tải về */
const V={z:1,x:0,y:0,r:0,fit:1,w:0,h:0};const im=$('imgviewi'),stg=$('ivstage');
function vApply(){im.style.transform=`translate(-50%,-50%) translate(${V.x}px,${V.y}px) rotate(${V.r}deg) scale(${V.z})`;$('ivpct').textContent=Math.round(V.z*100)+'%'}
function vFit(){const sw=stg.clientWidth-24,sh=stg.clientHeight-24,rw=V.r%180?V.h:V.w,rh=V.r%180?V.w:V.h;V.fit=Math.min(1,sw/rw,sh/rh);V.z=V.fit;V.x=V.y=0;vApply()}
function vZoom(k,cx,cy){const nz=Math.min(8,Math.max(.1,V.z*k));if(cx!==undefined){const r=stg.getBoundingClientRect(),px=cx-r.left-r.width/2,py=cy-r.top-r.height/2;V.x=px-(px-V.x)*nz/V.z;V.y=py-(py-V.y)*nz/V.z}V.z=nz;vApply()}
async function openViewer(id,idx){const j=await imgData(id);if(!j.ok){toast(j.msg||'Không mở được ảnh');return}
  $('imgview').hidden=false;document.body.classList.add('te-open');V.r=0;
  const ext=(j.data.match(/^data:image\/(\w+)/)||[,'jpg'])[1].replace('jpeg','jpg');$('ivdl').href=j.data;$('ivdl').download=`gop-y-anh-${idx||1}.${ext}`;
  im.onload=()=>{V.w=im.naturalWidth;V.h=im.naturalHeight;vFit()};im.src=j.data;if(im.complete&&im.naturalWidth){V.w=im.naturalWidth;V.h=im.naturalHeight;vFit()}
  $('imgview').focus()}
function closeViewer(){$('imgview').hidden=true;document.body.classList.remove('te-open');im.removeAttribute('src')}
document.addEventListener('click',e=>{const b=e.target.closest('.fbimg');if(!b)return;const all=[...b.parentNode.querySelectorAll('.fbimg')];openViewer(b.dataset.img,all.indexOf(b)+1)});
$('imgview').tabIndex=-1;
$('imgview').addEventListener('click',e=>{const z=e.target.closest('[data-z]');if(!z)return;const k=z.dataset.z;
  if(k==='in')vZoom(1.25);else if(k==='out')vZoom(.8);else if(k==='fit')vFit();else if(k==='1'){V.z=1;V.x=V.y=0;vApply()}else if(k==='rot'){V.r=(V.r+90)%360;vFit()}});
$('imgviewx').onclick=closeViewer;
$('imgview').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeViewer()}else if(e.key==='+'||e.key==='=')vZoom(1.25);else if(e.key==='-')vZoom(.8);else if(e.key==='0')vFit();else if(e.key==='1'){V.z=1;V.x=V.y=0;vApply()}});
stg.addEventListener('wheel',e=>{e.preventDefault();vZoom(e.deltaY<0?1.15:1/1.15,e.clientX,e.clientY)},{passive:false});
stg.addEventListener('dblclick',e=>{if(Math.abs(V.z-V.fit)<.01){V.z=1;V.x=V.y=0;vApply()}else vFit()});
const P=new Map();let last=null;
stg.addEventListener('pointerdown',e=>{stg.setPointerCapture(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});last=null;stg.classList.add('grab')});
stg.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const prev=P.get(e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(P.size===1){V.x+=e.clientX-prev.x;V.y+=e.clientY-prev.y;vApply()}
  else if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(last)vZoom(d/last,(a.x+b.x)/2,(a.y+b.y)/2);last=d}});
['pointerup','pointercancel'].forEach(t=>stg.addEventListener(t,e=>{P.delete(e.pointerId);last=null;if(!P.size)stg.classList.remove('grab')}));
window.addEventListener('resize',()=>{if(!$('imgview').hidden)vFit()});

/* ===== góp ý ===== */
function where(){const h=location.hash;
  if(/^#de-/.test(h)){const id=h.slice(4);const t=window.examInfo?window.examInfo(id):id;
    const sec=[...document.querySelectorAll('.qpart')].find(s=>{const r=s.getBoundingClientRect();return r.top<innerHeight*0.5&&r.bottom>80});
    return `Luyện thi · ${t}${sec?' · '+sec.querySelector('h2').textContent.slice(0,60):''}`}
  if(/^#p\d+$/.test(h)){const pi=$('pinfo');return 'Đọc sách · '+(pi&&pi.title?pi.title:'trang PDF '+h.slice(2))}
  if(h==='#admin')return 'Trang quản trị';
  return 'Trang mục lục'}
async function loadMine(){const j=await window.api('myFeedback');const el=$('fbmine');
  if(!j.ok){el.innerHTML='<p class="anote">Không tải được.</p>';return}
  el.innerHTML=j.items.length?j.items.map(f=>`<div class="fbi"><div class="fbh"><span>${fmt(f.time)}</span><span class="pill ${f.status==='done'?'ok':'warn'}">${f.status==='done'?'Đã xử lý':'Đang chờ'}</span></div><div class="fbw">${esc(f.context)}</div><div>${esc(f.text)}</div>${thumbsHTML(f.images)}${f.reply?`<div class="fbr"><b>Phản hồi:</b> ${esc(f.reply)}</div>`:''}</div>`).join(''):'<p class="anote">Chưa có góp ý nào.</p>';fillThumbs(el)}
$('fbbtn').onclick=()=>{$('fbctx').textContent='Vị trí: '+where();$('fbstat').textContent='';drawThumbs();$('fbmodal').hidden=false;setTimeout(()=>$('fbtext').focus(),30)};
$('fbcancel').onclick=()=>$('fbmodal').hidden=true;
$('fbmodal').addEventListener('click',e=>{if(e.target===$('fbmodal'))$('fbmodal').hidden=true});
$('fbmodal').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();$('fbmodal').hidden=true}});
$('fbmodal').querySelector('details').addEventListener('toggle',e=>{if(e.target.open)loadMine()});
$('fbform').onsubmit=async e=>{e.preventDefault();const text=$('fbtext').value.trim();if(!text&&!ATT.length){$('fbstat').textContent='Hãy gõ nội dung hoặc thêm ảnh.';return}
  const b=$('fbsend');b.disabled=true;$('fbstat').textContent=ATT.length?'Đang gửi '+ATT.length+' ảnh…':'Đang gửi…';
  const j=await window.api('feedback',{text,context:where(),hash:location.hash,images:ATT});b.disabled=false;
  if(j.ok){$('fbtext').value='';ATT=[];drawThumbs();$('fbstat').textContent='Đã gửi. Cảm ơn bạn!';if($('fbmodal').querySelector('details').open)loadMine();setTimeout(()=>$('fbmodal').hidden=true,1200)}
  else $('fbstat').textContent=j.msg||'Gửi không được.'};

/* ===== quản trị ===== */
let D={users:[],feedback:[],config:{}};
const isAdmin=()=>{const m=window.AUTH&&window.AUTH.me();return m&&m.role==='admin'};
function showAdmin(){if(location.hash!=='#admin')return;
  if(!isAdmin()){location.hash='home';return}
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('on'));$('v-admin').classList.add('on');window.scrollTo(0,0);load()}
async function load(){$('astats').innerHTML='<span class="anote">Đang tải…</span>';const j=await window.api('admin.list');
  if(!j.ok){$('astats').innerHTML=`<span class="anote">${esc(j.msg||'Không tải được')}</span>`;return}D=j;render()}
const DAY=86400000;
const ago=v=>{if(!v)return 'chưa';const t=new Date(v).getTime();if(isNaN(t))return '—';const m=Math.round((Date.now()-t)/60000);
  if(m<2)return 'vừa xong';if(m<60)return m+' phút trước';const h=Math.round(m/60);if(h<24)return h+' giờ trước';const d=Math.round(h/24);if(d<31)return d+' ngày trước';return fmt(v).slice(0,10)};
function device(ua){ua=String(ua||'');if(!ua)return '';
  const os=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac OS X|Macintosh/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'Máy khác';
  const br=/Edg\//.test(ua)?'Edge':/CriOS|Chrome\//.test(ua)?'Chrome':/FxiOS|Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'';return os+(br?' · '+br:'')}
const isNew=x=>x.role!=='admin'&&Date.now()-new Date(x.created).getTime()<7*DAY&&!/^Mời/.test(String(x.note||''));
const online=x=>x.status!=='locked'&&x.lastSeen&&Date.now()-new Date(x.lastSeen).getTime()<20*60000;
let FIL='',SEL=new Set();
const FILTERS=[['','Tất cả',()=>true],['new','Mới (7 ngày)',isNew],['online','Đang dùng',online],['pending','Chờ duyệt',x=>x.status==='pending'],['active','Hoạt động',x=>x.status==='active'],['locked','Đã khoá',x=>x.status==='locked']];
function render(){
  const u=D.users,nf=D.feedback.filter(f=>f.status!=='done').length;
  $('astats').innerHTML=FILTERS.map(([k,l,fn])=>`<button type="button" class="ast${FIL===k?' on':''}${k==='new'&&u.filter(fn).length?' hot':''}${k==='pending'&&u.filter(fn).length?' hot':''}" data-fil="${k}"><b>${u.filter(fn).length}</b><span>${l}</span></button>`).join('')+`<button type="button" class="ast" data-gofb="1"><b>${nf}</b><span>Góp ý mới</span></button>`;
  $('afbn').textContent=nf?`(${nf})`:'';
  const q=$('aq').value.trim().toLowerCase(),fn=(FILTERS.find(f=>f[0]===FIL)||FILTERS[0])[2],so=$('asort').value;
  const t=v=>new Date(v).getTime()||0;
  const rows=u.filter(x=>fn(x)&&(!q||[x.email,x.name,x.note].join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(b.status==='pending')-(a.status==='pending')||(so==='email'?a.email.localeCompare(b.email):so==='seen'?t(b.lastSeen||b.lastLogin)-t(a.lastSeen||a.lastLogin):t(b.created)-t(a.created)));
  SEL.forEach(e=>{if(!u.some(x=>x.email===e))SEL.delete(e)});
  const me=window.AUTH.me().email;
  $('ulist').innerHTML=rows.map(x=>{const [lab,cls]=ST[x.status]||[x.status,''];const adm=x.role==='admin';const e=esc(x.email);
    const acts=adm?'<span class="anote">Admin · sửa trong sheet Config</span>':[
      x.status==='pending'?`<button class="qbtn sm pri" data-act="active" data-em="${e}">Duyệt</button>`:'',
      x.status==='locked'?`<button class="qbtn sm pri" data-act="active" data-em="${e}">Mở khoá</button>`:`<button class="qbtn sm danger" data-act="locked" data-em="${e}">Khoá</button>`,
      `<button class="qbtn sm" data-act="revoke" data-em="${e}" title="Buộc đăng xuất trên mọi thiết bị">Đăng xuất</button>`,
      `<button class="qbtn sm" data-act="note" data-em="${e}">Ghi chú</button>`].join('');
    return `<div class="urow ${x.status}${SEL.has(x.email)?' sel':''}">
      ${adm?'<span class="uck"></span>':`<label class="uck"><input type="checkbox" data-sel="${e}"${SEL.has(x.email)?' checked':''} aria-label="Chọn ${e}"></label>`}
      <span class="uav${online(x)?' on':''}" title="${online(x)?'Đang dùng':''}">${esc((x.name||x.email)[0].toUpperCase())}</span>
      <div class="umain"><div class="u1">${x.name?`<b>${esc(x.name)}</b> `:''}<span class="uem">${e}</span>${x.email===me?' <span class="anote">(bạn)</span>':''}</div>
        <div class="u2"><span class="pill ${cls}">${lab}</span>${adm?'<span class="tag adm">Admin</span>':''}${isNew(x)?'<span class="tag new">Mới</span>':''}${x.method==='google'?'<span class="tag">Google</span>':x.method?'<span class="tag">Mã email</span>':''}
          <span>Tạo ${ago(x.created)}</span><span>· Hoạt động ${ago(x.lastSeen||x.lastLogin)}</span><span>· ${x.logins||0} lần đăng nhập</span>${x.sessions?`<span>· ${x.sessions} thiết bị${x.ua?' ('+esc(device(x.ua))+')':''}</span>`:''}</div>
        ${x.note?`<div class="u3">${esc(x.note)}</div>`:''}</div>
      <div class="aact">${acts}</div></div>`}).join('')||'<p class="anote">Không có tài khoản phù hợp.</p>';
  $('abulk').hidden=!SEL.size;$('aseln').textContent=SEL.size+' đã chọn';$('aall').checked=rows.length&&rows.filter(x=>x.role!=='admin').every(x=>SEL.has(x.email));
  const fs=$('afs').value;
  const fb=D.feedback.filter(x=>!fs||(fs==='new'?x.status!=='done':x.status==='done')).sort((a,b)=>String(b.time).localeCompare(String(a.time)));
  $('afb').innerHTML=fb.map(x=>`<div class="fbi big"><div class="fbh"><span><b>${esc(x.email)}</b> · ${fmt(x.time)}</span><span class="pill ${x.status==='done'?'ok':'warn'}">${x.status==='done'?'Đã xử lý':'Chưa xử lý'}</span></div><div class="fbw">${esc(x.context)}${x.hash?` · <a href="${esc(x.hash)}">mở chỗ này</a>`:''}</div><div class="fbt">${esc(x.text)}</div>${thumbsHTML(x.images)}<textarea class="fbreply" data-id="${esc(x.id)}" placeholder="Phản hồi cho người gửi (tùy chọn)…">${esc(x.reply||'')}</textarea><div class="row">${x.status==='done'?`<button class="qbtn sm" data-fb="new" data-id="${esc(x.id)}">Đánh dấu chưa xử lý</button>`:''}<button class="qbtn sm pri" data-fb="done" data-id="${esc(x.id)}">Lưu phản hồi & đánh dấu xong</button></div></div>`).join('')||'<p class="anote">Không có góp ý.</p>';fillThumbs($('afb'));
  document.querySelectorAll('#amode input').forEach(r=>r.checked=r.value===(D.config.SIGNUP_MODE||'open'));
  if(document.activeElement!==$('abookv'))$('abookv').value=D.config.BOOK_FILE?'https://drive.google.com/file/d/'+D.config.BOOK_FILE+'/view':'';
  $('aadmins').innerHTML=`Email admin (sửa trong sheet <b>Config</b>, khoá ADMIN_EMAILS): ${esc(D.config.ADMIN_EMAILS||'—')}`}
document.querySelector('.atabs').addEventListener('click',e=>{const b=e.target.closest('[data-at]');if(!b)return;
  document.querySelectorAll('.atabs [data-at]').forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('.apane').forEach(p=>p.hidden=p.dataset.ap!==b.dataset.at)});
$('aq').oninput=render;$('asort').onchange=render;$('afs').onchange=render;$('arefresh').onclick=load;
$('astats').addEventListener('click',e=>{const b=e.target.closest('[data-fil],[data-gofb]');if(!b)return;
  if(b.dataset.gofb){document.querySelector('.atabs [data-at="fb"]').click();return}
  FIL=b.dataset.fil;document.querySelector('.atabs [data-at="users"]').click();render()});
$('ulist').addEventListener('change',e=>{const c=e.target.closest('[data-sel]');if(!c)return;c.checked?SEL.add(c.dataset.sel):SEL.delete(c.dataset.sel);render()});
$('aall').onchange=e=>{document.querySelectorAll('#ulist [data-sel]').forEach(c=>e.target.checked?SEL.add(c.dataset.sel):SEL.delete(c.dataset.sel));render()};
$('abclear').onclick=()=>{SEL.clear();render()};
async function bulk(status,btn){if(status==='locked'&&!btn.dataset.arm){btn.dataset.arm=1;btn.textContent=`Bấm lần nữa để khoá ${SEL.size} tài khoản`;setTimeout(()=>{if(btn.isConnected){delete btn.dataset.arm;btn.textContent='Khoá các tài khoản đã chọn'}},3000);return}
  delete btn.dataset.arm;btn.disabled=true;const j=await window.api('admin.bulkStatus',{emails:[...SEL],status});btn.disabled=false;btn.textContent=status==='locked'?'Khoá các tài khoản đã chọn':'Mở khoá';
  if(j.ok){toast((status==='locked'?'Đã khoá ':'Đã mở khoá ')+j.changed+' tài khoản');SEL.clear();load()}else toast(j.msg||'Lỗi')}
$('ablock').onclick=e=>bulk('locked',e.currentTarget);$('abopen').onclick=e=>bulk('active',e.currentTarget);
$('ulist').addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const em=b.dataset.em,act=b.dataset.act;
  if(act==='note'){const u=D.users.find(x=>x.email===em);const v=prompt('Ghi chú cho '+em+' (chỉ admin thấy):',u&&u.note||'');if(v===null)return;const j=await window.api('admin.note',{email:em,note:v});toast(j.ok?'Đã lưu ghi chú':(j.msg||'Lỗi'));if(j.ok)load();return}
  if(act==='locked'&&!b.dataset.arm){b.dataset.arm=1;b.textContent='Bấm lần nữa';setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent='Khoá'}},2500);return}
  b.disabled=true;const j=act==='revoke'?await window.api('admin.revoke',{email:em}):await window.api('admin.setStatus',{email:em,status:act});
  if(j.ok){toast(act==='revoke'?'Đã đăng xuất '+em+' trên mọi thiết bị':act==='locked'?'Đã khoá '+em:'Đã mở cho '+em);load()}else{b.disabled=false;toast(j.msg||'Lỗi')}});
$('aadd').onsubmit=async e=>{e.preventDefault();const em=$('anew').value.trim().toLowerCase();if(!em)return;const j=await window.api('admin.addUser',{email:em});
  if(j.ok){$('anew').value='';toast('Đã thêm '+em);load()}else toast(j.msg||'Lỗi')};
$('afb').addEventListener('click',async e=>{const b=e.target.closest('[data-fb]');if(!b)return;const id=b.dataset.id;const ta=document.querySelector(`.fbreply[data-id="${CSS.escape(id)}"]`);
  b.disabled=true;const j=await window.api('admin.reply',{id,status:b.dataset.fb,reply:ta?ta.value.trim():''});if(j.ok){toast('Đã lưu');load()}else{b.disabled=false;toast(j.msg||'Lỗi')}});
$('abook').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter||$('abook').querySelector('button');b.disabled=true;$('abookst').textContent='Đang kiểm tra file…';
  const j=await window.api('admin.setBook',{link:$('abookv').value});b.disabled=false;
  if(!j.ok){$('abookst').textContent=j.msg||'Lỗi';return}
  const i=j.info||{};$('abookst').textContent=i.none?'Đã bỏ file sách trên Drive. Người dùng sẽ tự chọn file trên máy.':`Đã lưu: ${i.name} · ${(i.size/1048576).toFixed(1)} MB. Người dùng sẽ tự tải sách ở lần mở trang kế tiếp.`;toast('Đã lưu file sách')});
$('amode').addEventListener('change',async e=>{const j=await window.api('admin.setMode',{mode:e.target.value});toast(j.ok?'Đã đổi chế độ đăng ký':(j.msg||'Lỗi'));if(j.ok)load()});
window.addEventListener('hashchange',showAdmin);
window.addEventListener('auth:in',()=>setTimeout(showAdmin,0));
}
