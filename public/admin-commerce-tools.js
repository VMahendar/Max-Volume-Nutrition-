import {api,money} from './commerce-api.js';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const products=document.getElementById('products'),daily=document.getElementById('daily-desk');
if(products){
 const panel=el('section');panel.className='panel';
 const heading=el('h3','Globe-Tech quantity pricing'),copy=el('p','Private owner settings. Enter verified purchase cost in rupees for every pack. The approved mixed-pack quantity slabs apply only when you enable volume pricing. Existing private rates remain active until then.');
 const config=el('form'),fields=el('div'),status=el('p'),enabled=document.createElement('input');status.setAttribute('role','status');enabled.type='checkbox';
 const label=el('label','Enable verified quantity pricing');label.prepend(enabled);
 const save=el('button','Save quantity pricing');save.type='submit';save.disabled=true;
 const refresh=btn('Load pricing settings',async()=>{
  try{const data=await api('/api/admin/trade-pricing');fields.replaceChildren();enabled.checked=data.enabled;for(const v of data.variants){
   const l=el('label',v.label+' — purchase cost (₹)'),input=document.createElement('input');input.name=v.id;input.type='number';input.min='0.01';input.step='0.01';input.value=data.costs[v.id]?String(data.costs[v.id]/100):'';l.append(input);fields.append(l);
  }save.disabled=false;status.textContent='Loaded private settings.';}catch(e){status.textContent=e.message;}
 });
 const table=el('p','Approved markup: 1–4 packs 40%; 5–9 35%; 10–14 30%; 15–19 27%; 20–24 25%; 25+ 20%.');
 config.append(fields,label,save);panel.append(heading,copy,table,refresh,config,status);products.append(panel);
 config.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const costs={};for(const input of fields.querySelectorAll('input'))if(input.value.trim())costs[input.name]=Math.round(Number(input.value)*100);const data=await api('/api/admin/trade-pricing',{enabled:enabled.checked,costs});status.textContent=data.enabled?'Volume pricing activated using the verified purchase costs.':'Costs saved. Quantity pricing remains inactive.';}catch(error){status.textContent=error.message}finally{save.disabled=false}};
}
if(daily){
 const panel=el('section');panel.className='panel';panel.append(el('h3','Commerce activity'),el('p','Order enquiries are not completed sales. No payment or automatic courier booking is taken by this store.'));
 const status=el('p');status.setAttribute('role','status');const results=el('div');
 panel.append(btn('Refresh commerce summary',async()=>{try{
  const data=await api('/api/admin/commerce-summary');results.replaceChildren();
  for(const r of data.counts)results.append(el('p',r.kind+' · '+r.status+' · '+r.count+' request(s)'));
  for(const r of data.totals)results.append(el('p','Last 30 days · '+r.kind+' · '+r.count+' request(s) · '+money(r.requestedPaise)+' requested product total'));
  if(!data.counts.length)results.append(el('p','No order requests recorded yet.'));
  status.textContent='Updated from the order inbox.';
 }catch(e){status.textContent=e.message}}),results,status);
 const rewards=el('section');rewards.className='panel';rewards.append(el('h3','Loyalty & referrals — inactive'),el('p','Prepared for a future approved reward programme. No points, coupons, referral discount or customer promise is created until reward terms and accounting rules are approved.'));
 const draftForm=el('form'),loyalty=el('textarea'),referral=el('textarea'),rewardStatus=el('p'),rewardSave=el('button','Save inactive draft');
 loyalty.maxLength=referral.maxLength=3000;loyalty.rows=referral.rows=3;rewardSave.type='submit';rewardSave.disabled=true;rewardStatus.setAttribute('role','status');
 const ll=el('label','Loyalty rules (draft only)'),rl=el('label','Referral rules (draft only)');ll.append(loyalty);rl.append(referral);
 rewards.append(btn('Load inactive reward draft',async()=>{try{const {draft}=await api('/api/admin/reward-draft');loyalty.value=draft.loyalty;referral.value=draft.referral;rewardSave.disabled=false;rewardStatus.textContent='Draft loaded. Rewards remain inactive.'}catch(e){rewardStatus.textContent=e.message}}));
 draftForm.append(ll,rl,rewardSave);rewards.append(draftForm,rewardStatus);draftForm.onsubmit=async e=>{e.preventDefault();rewardSave.disabled=true;try{await api('/api/admin/reward-draft',{enabled:false,loyalty:loyalty.value,referral:referral.value});rewardStatus.textContent='Draft saved. Rewards remain inactive.'}catch(e){rewardStatus.textContent=e.message}finally{rewardSave.disabled=false}};
 daily.append(panel,rewards);
}
