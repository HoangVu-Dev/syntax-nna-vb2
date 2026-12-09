/* ---------- ĐĂNG NHẬP: email + mã OTP, phiên lưu trên máy, kiểm tra khoá định kỳ ---------- */
{
const $=id=>document.getElementById(id);
const CFG=window.APP_CONFIG||{};
const TK='syn-token',EM='syn-email';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
let me=null,resendTimer=null,pingTimer=null;
const configured=()=>/^https:\/\/script\.google\.com\/.+\/exec$/.test(CFG.API_URL||'');

async function api(action,data={}){
  if(!configured())return {ok:false,code:'config',msg:'Chưa cấu hình API_URL trong js/config.js'};
  try{
    const r=await fetch(CFG.API_URL,{method:'POST',body:JSON.stringify(Object.assign({action,token:ls.get(TK)||''},data)),redirect:'follow'});
    const j=await r.json();
    if(j&&!j.ok&&['auth','locked','pending'].includes(j.code)&&!['requestOtp','verifyOtp','googleLogin','publicConfig'].includes(action))kick(j);
    return j||{ok:false,code:'server',msg:'Không có phản hồi'};
  }catch(err){return {ok:false,code:'net',msg:'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'}}
}
window.api=api;

function msg(t,kind){const m=$('gmsg');m.textContent=t||'';m.className='gmsg'+(kind?' '+kind:'')}
function busy(btn,on,label){btn.disabled=on;if(label)btn.textContent=on?'Đang xử lý…':label}
function showGate(text,kind){document.body.classList.add('locked-out');setupGoogle();$('gate').hidden=false;$('uchip').hidden=true;$('fbbtn').hidden=true;
  const em=ls.get(EM);if(em&&!$('gemail').value)$('gemail').value=em;step(1);msg(text||'',kind)}
function hideGate(){document.body.classList.remove('locked-out');$('gate').hidden=true}
function step(n){$('gform1').hidden=n!==1;$('gform2').hidden=n!==2;if(n===1)setTimeout(()=>$('gemail').focus(),50);else setTimeout(()=>$('gcode').focus(),50)}
function startResend(sec){let t=sec;const b=$('gresend');b.disabled=true;clearInterval(resendTimer);
  const tick=()=>{b.textContent=t>0?`Gửi lại mã (${t}s)`:'Gửi lại mã';b.disabled=t>0;t--;if(t<-1)clearInterval(resendTimer)};tick();resendTimer=setInterval(tick,1000)}
const TEXT={locked:'Tài khoản này đã bị quản trị viên khoá.',pending:'Tài khoản đang chờ quản trị viên duyệt. Bạn sẽ dùng được sau khi được duyệt.',not_invited:'Email này chưa được quản trị viên mời. Liên hệ quản trị viên để được thêm.',auth:'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'};

async function sendCode(ev){ev&&ev.preventDefault();const email=$('gemail').value.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){msg('Email chưa đúng định dạng.','err');return}
  const b=$('gsend');busy(b,true,'Gửi mã xác thực');msg('');
  const j=await api('requestOtp',{email});busy(b,false,'Gửi mã xác thực');
  if(!j.ok){msg(TEXT[j.code]||j.msg||'Không gửi được mã.','err');if(j.wait)startResend(j.wait);return}
  ls.set(EM,email);$('ginfo').innerHTML=`Đã gửi mã đến <b>${email.replace(/[<>&"]/g,'')}</b>. Kiểm tra cả mục Spam/Quảng cáo.`;$('gcode').value='';step(2);startResend(60);msg('')}
async function verify(ev){ev.preventDefault();const code=$('gcode').value.replace(/\D/g,'');
  if(code.length!==6){msg('Mã gồm 6 chữ số.','err');return}
  const b=$('gverify');busy(b,true,'Đăng nhập');
  const j=await api('verifyOtp',{email:ls.get(EM)||$('gemail').value.trim().toLowerCase(),code,ua:navigator.userAgent.slice(0,180)});busy(b,false,'Đăng nhập');
  if(!j.ok){msg(TEXT[j.code]||j.msg||'Mã không đúng.','err');if(j.code==='locked'||j.code==='pending'||j.code==='not_invited')step(1);return}
  ls.set(TK,j.token);signedIn(j.user)}
async function signedIn(user){me=user;hideGate();
  $('uemail').textContent=user.email;$('uav').textContent=(user.email[0]||'?').toUpperCase();$('uadmin').hidden=user.role!=='admin';$('uchip').hidden=false;$('fbbtn').hidden=false;
  window.dispatchEvent(new CustomEvent('auth:in',{detail:user}));
  const d=await api('data');
  if(d.ok&&window.setExams)window.setExams(d.exams);
  else if(!d.ok&&d.code==='net')toast('Chưa tải được phần Luyện thi: '+d.msg);
  clearInterval(pingTimer);pingTimer=setInterval(ping,10*60*1000)}
async function ping(){if(!ls.get(TK)||document.hidden)return;const j=await api('me');if(j.ok&&j.user){me=j.user;$('uadmin').hidden=me.role!=='admin'}}
function kick(j){ls.del(TK);me=null;clearInterval(pingTimer);if(window.setExams)window.setExams([]);showGate(TEXT[j.code]||j.msg,'err');if(location.hash==='#admin')location.hash='home'}
async function logout(){await api('logout');ls.del(TK);me=null;clearInterval(pingTimer);if(window.setExams)window.setExams([]);showGate('Bạn đã đăng xuất.');if(location.hash==='#admin')location.hash='home'}
function toast(t){let b=$('qtoast');if(!b){b=document.createElement('div');b.id='qtoast';b.className='qtoast';document.body.appendChild(b)}b.textContent=t;b.hidden=false;clearTimeout(b._t);b._t=setTimeout(()=>b.hidden=true,4000)}

/* ===== Đăng nhập bằng Google (bật khi Config có GOOGLE_CLIENT_ID) ===== */
let gInit=false;
async function setupGoogle(){if(gInit)return;const c=await api('publicConfig');if(!c.ok||!c.googleClientId)return;gInit=true;
  const go=()=>{try{google.accounts.id.initialize({client_id:c.googleClientId,callback:onGoogle,ux_mode:'popup',auto_select:false,use_fedcm_for_prompt:true});
    $('ggoo').hidden=false;google.accounts.id.renderButton($('ggbtn'),{type:'standard',theme:'outline',size:'large',text:'continue_with',shape:'pill',logo_alignment:'center',width:Math.min(320,$('ggbtn').clientWidth||320),locale:'vi'})}catch(e){gInit=false}};
  if(window.google&&google.accounts)return go();
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=go;s.onerror=()=>{gInit=false};document.head.appendChild(s)}
async function onGoogle(r){msg('Đang đăng nhập bằng Google…');
  const j=await api('googleLogin',{credential:r.credential,ua:navigator.userAgent.slice(0,180)});
  if(!j.ok){msg(TEXT[j.code]||j.msg||'Đăng nhập Google không được.','err');return}
  ls.set(TK,j.token);ls.set(EM,j.user.email);signedIn(j.user)}
window.__onGoogle=onGoogle;

$('gform1').addEventListener('submit',sendCode);
$('gform2').addEventListener('submit',verify);
$('gresend').onclick=()=>sendCode();
$('gback').onclick=()=>{step(1);msg('')};
$('gcode').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);if(e.target.value.length===6)$('gform2').requestSubmit()});
$('ulogout').onclick=logout;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&me)ping()});
window.AUTH={me:()=>me,logout,toast};

document.addEventListener('DOMContentLoaded',async()=>{
  if(!configured()){showGate('Chưa cấu hình: mở js/config.js và dán URL Web App của Apps Script.','err');return}
  if(!ls.get(TK)){showGate('');return}
  msg('Đang kiểm tra phiên đăng nhập…');
  const j=await api('me');
  if(j.ok&&j.user)signedIn(j.user);
  else if(j.code==='net')showGate(j.msg,'err');
  else showGate(TEXT[j.code]||'',j.code?'err':'');
});
}
