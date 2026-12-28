import {api,formObject} from './commerce-api.js';
const $=id=>document.getElementById(id);
const fragment=new URLSearchParams(location.hash.slice(1));
const verify=fragment.get('verify'),reset=fragment.get('reset');
if(location.hash)history.replaceState(null,'',location.pathname);
const show=(id,on)=>{$(id).hidden=!on;};
const say=text=>{$('status').textContent=text;};
async function run(button,func){button.disabled=true;try{await func();}catch(e){say(e.message||'Unable to complete request.');}finally{button.disabled=false;}}
async function refresh(){
 const s=await api('/api/account-recovery/status');
 show('verification',s.configured&&s.eligible&&!s.verified&&!verify&&!reset);
 show('resetRequest',s.configured&&!verify&&!reset);
 show('confirmVerification',!!verify&&s.eligible);
 show('resetPassword',!!reset);
 if(verify&&!s.eligible){say('Sign in to the requesting customer account, then reopen the link from your email.');return;}
 if(verify||reset){say('Complete the requested account security action below.');return;}
 say(s.verified?'Your email address is verified.':s.configured?'Verify your email or request a password reset.':'Self-service email recovery is temporarily unavailable. Contact MVN support for help accessing your account.');
}
$('sendVerification').onclick=()=>void run($('sendVerification'),async()=>{await api('/api/account-recovery/request-verification',{});say('If verification is needed, check your inbox for the verification link.');});
$('requestReset').onsubmit=e=>{e.preventDefault();void run(e.submitter,async()=>{await api('/api/account-recovery/request-reset',formObject(e.currentTarget));say('If the address belongs to a verified customer account, check your inbox for a reset link.');});};
$('confirm').onclick=()=>void run($('confirm'),async()=>{await api('/api/account-recovery/verify',{token:verify});show('confirmVerification',false);say('Your email address is verified. You can return to your account.');});
$('reset').onsubmit=e=>{e.preventDefault();const data=formObject(e.currentTarget);void run(e.submitter,async()=>{await api('/api/account-recovery/reset',{token:reset,password:data.password});e.target.reset();show('resetPassword',false);say('Password updated. Sign in again with your new password.');});};
refresh().catch(e=>say(e.message||'Unable to load account recovery.'));
