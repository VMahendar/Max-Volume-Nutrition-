import {api} from './commerce-api.js?v=20261231-owner-status';
const form=document.getElementById('ownerWorkForm'),message=document.getElementById('ownerWorkMessage'),history=document.getElementById('ownerWorkHistory');
let key=crypto.randomUUID();
function prompt(entry){return `Max Volume Nutrition — owner change request ${entry.id}\n\n${entry.request}\n\nRepository: VMahendar/Max-Volume-Nutrition-\nHosting: Render workspace Max Volume Nutrition (tea-dbjqt8nlk1mc73a26c10) only. My Work is an owner dashboard section, not Render's My Workspace.\nInspect the current code and implement this request without overwriting working features. Preserve retail prices, private dealer pricing, authentication, and the public launch schedule unless this request explicitly changes them. Test the result and show the reviewable changes. Report deployment status accurately; do not claim a request is implemented or deployed just because it was saved here. Keep credentials server-side.`;}
async function copy(entry,button){
 try{await navigator.clipboard.writeText(prompt(entry));button.textContent='Copied';message.textContent='Copied. Open your ChatGPT or Codex conversation and paste the request. Saving or copying does not start work automatically.';}
 catch{const area=document.createElement('textarea');area.readOnly=true;area.value=prompt(entry);area.setAttribute('aria-label','Request to copy manually');button.after(area);area.focus();area.select();message.textContent='Select and copy the request below, then paste it into ChatGPT or Codex.';}
}

const labels={pending:'Saved · awaiting decision',approved:'Approved for work · manual handoff',rejected:'Rejected'};
const refreshButton=document.getElementById('ownerWorkRefresh');
function actionButton(label,handler){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=handler;return b;}
function renderEntry(entry){
 const article=document.createElement('article'),date=document.createElement('small'),body=document.createElement('p'),actions=document.createElement('div');
 article.className='owner-work-entry';actions.className='admin-form-actions';
 date.textContent=new Date(entry.updated||entry.created).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' · '+(labels[entry.status]||labels.pending);body.textContent=entry.request;
 const reference=document.createElement('small');reference.textContent='Request: '+entry.id;article.append(date,body,reference,actions);
 async function decide(status){
  if(status==='rejected'&&!confirm('Reject this request? You can reopen it later.'))return;
  for(const b of actions.querySelectorAll('button'))b.disabled=true;
  try{const result=await api('/api/admin/my-work/status',{id:entry.id,status,expectedStatus:entry.status});article.replaceWith(renderEntry(result.request));message.textContent=status==='approved'?'Approval saved. Copy the request to start work; no code or deployment has been changed.':status==='rejected'?'Rejection saved.':'Request reopened.';}
  catch(e){message.textContent=e.message;for(const b of actions.querySelectorAll('button'))b.disabled=false;}
 }
 if(entry.status==='pending'){actions.append(actionButton('Approve for work',()=>decide('approved')),actionButton('Reject request',()=>decide('rejected')));}
 else actions.append(actionButton('Reopen request',()=>decide('pending')));
 if(entry.status!=='rejected'){const button=actionButton('Copy for ChatGPT / Codex',()=>copy(entry,button));actions.append(button);}
 return article;
}
async function load(){
 const data=await api('/api/admin/my-work');
 form.hidden=false;history.replaceChildren(...data.requests.map(renderEntry));
 if(!data.requests.length)history.textContent='Your saved requests will appear here.';
}
async function reload(){refreshButton.disabled=true;try{await load();}catch(e){if(e.status===401||e.status===403){form.hidden=true;history.replaceChildren();}message.textContent='Unable to load requests: '+e.message;}finally{refreshButton.disabled=false;}}
refreshButton.onclick=reload;
form.addEventListener('input',()=>{key=crypto.randomUUID();});
form.onsubmit=async event=>{
 event.preventDefault();const button=event.submitter||form.querySelector('[type=submit]');button.disabled=true;form.inert=true;let saved=false;
 try{await api('/api/admin/my-work',{request:form.elements.request.value,requestKey:key});saved=true;form.reset();key=crypto.randomUUID();message.textContent='Request saved privately. Approve or copy it below.';await load();}
 catch(error){message.textContent=saved?'Request saved, but the history could not refresh. Use Refresh requests.':error.message+' Your text has been kept; you can retry.';}
 finally{button.disabled=false;form.inert=false;}
};
reload();
document.addEventListener('mvn:admin-ready',()=>void reload());
addEventListener('pagehide',()=>{form.reset();history.replaceChildren();});
addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
