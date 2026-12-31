import {api} from './commerce-api.js?v=20261231-owner-status';
const form=document.getElementById('automationForm'),status=document.getElementById('automationStatus'),preview=document.getElementById('previewAutomation'),draft=document.getElementById('draftBrandUpdate'),save=form.querySelector('button[type=submit],button:not([type])');
let busy=false,loaded=false,dirty=false;
function lock(value){busy=value;save.disabled=value||!loaded;preview.disabled=value||!loaded;draft.disabled=value||!loaded;}
async function load(){
 const data=await api('/api/admin/marketing/automation');
 if(!dirty){form.elements.enabled.checked=data.config.enabled===true;form.elements.announcements.value=JSON.stringify(data.config.announcements||[],null,2);}
 const enabled=data.config.enabled===true,ready=data.readiness.ready===true;
 const summary='Saved schedule: '+(enabled?'Enabled':'Paused')+' · Actual automatic delivery: '+(enabled&&ready?'Active':'Not active')+'. '+(ready?'WhatsApp connection ready.':(data.readiness.reasons||[]).join(' '));
 status.textContent=summary;
 document.getElementById('automationCounts').textContent=(data.counts||[]).map(row=>row.status+': '+row.count).join(' · ')||'No messages queued.';
 document.getElementById('automationHistory').replaceChildren(...(data.recent||[]).map(job=>{const line=document.createElement('p');line.textContent='WhatsApp · '+job.kind+' · '+job.status+(job.error?' · '+job.error:'');return line;}));
 loaded=true;form.hidden=false;return summary;
}
form.addEventListener('input',()=>{dirty=true;});
async function reload(){if(busy)return;lock(true);try{await load();}catch(e){if(e.status===401||e.status===403)form.hidden=true;status.textContent='Unable to load automation: '+e.message;}finally{lock(false);}}
form.onsubmit=async event=>{
 event.preventDefault();if(busy||!loaded)return;lock(true);let saved=false;
 try{const announcements=JSON.parse(form.elements.announcements.value||'[]');if(!Array.isArray(announcements))throw Error('Announcements must be a JSON list.');await api('/api/admin/marketing/automation',{enabled:form.elements.enabled.checked,announcements});saved=true;dirty=false;await load();status.textContent='Settings saved. '+status.textContent;}
 catch(error){status.textContent=saved?'Settings saved, but the current status could not refresh. Use Refresh automation.':error.message;}
 finally{lock(false);}
};
preview.onclick=async()=>{if(busy||!loaded)return;if(!confirm('Prepare due messages in the queue? No message is sent by this action, but an active delivery scheduler may send queued messages later.'))return;lock(true);let result;try{result=await api('/api/admin/marketing/preview',{});await load();status.textContent+=' Queue prepared: '+result.added+' new entries; this action sent 0 messages.';}catch(error){status.textContent=result?'Queue prepared; status refresh failed. No messages were sent by the preview.':error.message;}finally{lock(false);}};
draft.onclick=()=>{if(busy||!loaded)return;let list;try{list=JSON.parse(form.elements.announcements.value||'[]');if(!Array.isArray(list))throw Error();}catch{status.textContent='Fix the current announcement JSON before adding a draft.';return;}list.push({id:'brand-update-'+Date.now(),title:'Glob Tech at Max Volume Nutrition',text:'Discover the latest Glob Tech performance nutrition updates at Max Volume Nutrition. Check current product availability on our website.',startsAt:new Date().toISOString(),endsAt:new Date(Date.now()+7*86400000).toISOString(),enabled:false});form.elements.announcements.value=JSON.stringify(list,null,2);dirty=true;status.textContent='Draft added, not saved. Review text and dates before saving.';};
document.getElementById('refreshAutomation').onclick=reload;
document.addEventListener('mvn:admin-ready',()=>void reload());
reload();
