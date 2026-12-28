import {api} from './commerce-api.js';
const form=document.getElementById('reviewMessagePreferences'),message=document.getElementById('reviewMessageStatus');
if(form)form.onsubmit=async e=>{e.preventDefault();const button=e.submitter||form.querySelector('button[type=submit]');button.disabled=true;try{await api('/api/me/review-messages',{whatsapp:false,sms:false,explicitConsent:false});message.textContent='Review messages are turned off.';}catch(error){message.textContent=error.message;}finally{button.disabled=false;}};
