/* ---------- GÓP Ý (mọi người dùng) + TRANG QUẢN TRỊ (admin) ---------- */
{
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>{if(!v)return '—';const d=new Date(v);if(isNaN(d))return esc(v);const p=n=>String(n).padStart(2,'0');return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`};
const ST={active:['Hoạt động','ok'],pending:['Chờ duyệt','warn'],locked:['Đã khoá','bad']};
const toast=t=>window.AUTH&&window.AUTH.toast(t);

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
  el.innerHTML=j.items.length?j.items.map(f=>`<div class="fbi"><div class="fbh"><span>${fmt(f.time)}</span><span class="pill ${f.status==='done'?'ok':'warn'}">${f.status==='done'?'Đã xử lý':'Đang chờ'}</span></div><div class="fbw">${esc(f.context)}</div><div>${esc(f.text)}</div>${f.reply?`<div class="fbr"><b>Phản hồi:</b> ${esc(f.reply)}</div>`:''}</div>`).join(''):'<p class="anote">Chưa có góp ý nào.</p>'}
$('fbbtn').onclick=()=>{$('fbctx').textContent='Vị trí: '+where();$('fbstat').textContent='';$('fbmodal').hidden=false;setTimeout(()=>$('fbtext').focus(),30)};
$('fbcancel').onclick=()=>$('fbmodal').hidden=true;
$('fbmodal').addEventListener('click',e=>{if(e.target===$('fbmodal'))$('fbmodal').hidden=true});
$('fbmodal').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();$('fbmodal').hidden=true}});
$('fbmodal').querySelector('details').addEventListener('toggle',e=>{if(e.target.open)loadMine()});
$('fbform').onsubmit=async e=>{e.preventDefault();const text=$('fbtext').value.trim();if(!text)return;
  const b=$('fbsend');b.disabled=true;$('fbstat').textContent='Đang gửi…';
  const j=await window.api('feedback',{text,context:where(),hash:location.hash});b.disabled=false;
  if(j.ok){$('fbtext').value='';$('fbstat').textContent='Đã gửi. Cảm ơn bạn!';if($('fbmodal').querySelector('details').open)loadMine();setTimeout(()=>$('fbmodal').hidden=true,1200)}
  else $('fbstat').textContent=j.msg||'Gửi không được.'};

/* ===== quản trị ===== */
let D={users:[],feedback:[],config:{}};
const isAdmin=()=>{const m=window.AUTH&&window.AUTH.me();return m&&m.role==='admin'};
function showAdmin(){if(location.hash!=='#admin')return;
  if(!isAdmin()){location.hash='home';return}
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('on'));$('v-admin').classList.add('on');window.scrollTo(0,0);load()}
async function load(){$('astats').innerHTML='<span class="anote">Đang tải…</span>';const j=await window.api('admin.list');
  if(!j.ok){$('astats').innerHTML=`<span class="anote">${esc(j.msg||'Không tải được')}</span>`;return}D=j;render()}
function render(){
  const u=D.users,c=k=>u.filter(x=>x.status===k).length,nf=D.feedback.filter(f=>f.status!=='done').length;
  $('astats').innerHTML=`<div><b>${u.length}</b><span>tài khoản</span></div><div><b>${c('active')}</b><span>hoạt động</span></div><div><b>${c('pending')}</b><span>chờ duyệt</span></div><div><b>${c('locked')}</b><span>đã khoá</span></div><div><b>${nf}</b><span>góp ý mới</span></div>`;
  $('afbn').textContent=nf?`(${nf})`:'';
  const q=$('aq').value.trim().toLowerCase(),f=$('af').value;
  const rows=u.filter(x=>(!q||x.email.includes(q))&&(!f||x.status===f)).sort((a,b)=>(b.status==='pending')-(a.status==='pending')||String(b.lastLogin||'').localeCompare(String(a.lastLogin||'')));
  $('atable').tBodies[0].innerHTML=rows.map(x=>{const [lab,cls]=ST[x.status]||[x.status,''];const self=window.AUTH.me().email===x.email;
    const acts=x.role==='admin'?'<span class="anote">Admin (sửa trong sheet Config)</span>':[
      x.status==='pending'?`<button class="qbtn sm pri" data-act="active" data-em="${esc(x.email)}">Duyệt</button>`:'',
      x.status==='locked'?`<button class="qbtn sm" data-act="active" data-em="${esc(x.email)}">Mở khoá</button>`:`<button class="qbtn sm danger" data-act="locked" data-em="${esc(x.email)}">Khoá</button>`,
      `<button class="qbtn sm" data-act="revoke" data-em="${esc(x.email)}" title="Buộc đăng xuất trên mọi thiết bị">Đăng xuất</button>`].join('');
    return `<tr><td data-l="Email">${esc(x.email)}${self?' <span class="anote">(bạn)</span>':''}</td><td data-l="Trạng thái"><span class="pill ${cls}">${lab}</span></td><td data-l="Vai trò">${x.role==='admin'?'Admin':'Người dùng'}</td><td data-l="Tạo lúc">${fmt(x.created)}</td><td data-l="Đăng nhập cuối">${fmt(x.lastLogin)}</td><td data-l="Số lần">${x.logins||0}</td><td class="aact">${acts}</td></tr>`}).join('')||'<tr><td colspan="7" class="anote">Không có tài khoản phù hợp.</td></tr>';
  const fs=$('afs').value;
  const fb=D.feedback.filter(x=>!fs||(fs==='new'?x.status!=='done':x.status==='done')).sort((a,b)=>String(b.time).localeCompare(String(a.time)));
  $('afb').innerHTML=fb.map(x=>`<div class="fbi big"><div class="fbh"><span><b>${esc(x.email)}</b> · ${fmt(x.time)}</span><span class="pill ${x.status==='done'?'ok':'warn'}">${x.status==='done'?'Đã xử lý':'Chưa xử lý'}</span></div><div class="fbw">${esc(x.context)}${x.hash?` · <a href="${esc(x.hash)}">mở chỗ này</a>`:''}</div><div class="fbt">${esc(x.text)}</div><textarea class="fbreply" data-id="${esc(x.id)}" placeholder="Phản hồi cho người gửi (tùy chọn)…">${esc(x.reply||'')}</textarea><div class="row">${x.status==='done'?`<button class="qbtn sm" data-fb="new" data-id="${esc(x.id)}">Đánh dấu chưa xử lý</button>`:''}<button class="qbtn sm pri" data-fb="done" data-id="${esc(x.id)}">Lưu phản hồi & đánh dấu xong</button></div></div>`).join('')||'<p class="anote">Không có góp ý.</p>';
  document.querySelectorAll('#amode input').forEach(r=>r.checked=r.value===(D.config.SIGNUP_MODE||'open'));
  $('aadmins').innerHTML=`Email admin (sửa trong sheet <b>Config</b>, khoá ADMIN_EMAILS): ${esc(D.config.ADMIN_EMAILS||'—')}`}
document.querySelector('.atabs').addEventListener('click',e=>{const b=e.target.closest('[data-at]');if(!b)return;
  document.querySelectorAll('.atabs [data-at]').forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('.apane').forEach(p=>p.hidden=p.dataset.ap!==b.dataset.at)});
$('aq').oninput=render;$('af').onchange=render;$('afs').onchange=render;$('arefresh').onclick=load;
$('atable').addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const em=b.dataset.em,act=b.dataset.act;
  if(act==='locked'&&!b.dataset.arm){b.dataset.arm=1;b.textContent='Bấm lần nữa';setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent='Khoá'}},2500);return}
  b.disabled=true;const j=act==='revoke'?await window.api('admin.revoke',{email:em}):await window.api('admin.setStatus',{email:em,status:act});
  if(j.ok){toast(act==='revoke'?'Đã đăng xuất '+em+' trên mọi thiết bị':act==='locked'?'Đã khoá '+em:'Đã mở cho '+em);load()}else{b.disabled=false;toast(j.msg||'Lỗi')}});
$('aadd').onsubmit=async e=>{e.preventDefault();const em=$('anew').value.trim().toLowerCase();if(!em)return;const j=await window.api('admin.addUser',{email:em});
  if(j.ok){$('anew').value='';toast('Đã thêm '+em);load()}else toast(j.msg||'Lỗi')};
$('afb').addEventListener('click',async e=>{const b=e.target.closest('[data-fb]');if(!b)return;const id=b.dataset.id;const ta=document.querySelector(`.fbreply[data-id="${CSS.escape(id)}"]`);
  b.disabled=true;const j=await window.api('admin.reply',{id,status:b.dataset.fb,reply:ta?ta.value.trim():''});if(j.ok){toast('Đã lưu');load()}else{b.disabled=false;toast(j.msg||'Lỗi')}});
$('amode').addEventListener('change',async e=>{const j=await window.api('admin.setMode',{mode:e.target.value});toast(j.ok?'Đã đổi chế độ đăng ký':(j.msg||'Lỗi'));if(j.ok)load()});
window.addEventListener('hashchange',showAdmin);
window.addEventListener('auth:in',()=>setTimeout(showAdmin,0));
}
