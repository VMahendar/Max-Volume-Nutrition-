import {api,formObject,orderRows,esc} from './commerce-api.js';

const $=id=>document.getElementById(id);
function pendingShopMatch(){
  try{return JSON.parse(sessionStorage.getItem('mvn-finder-match')||'null');}catch{return null;}
}

function renderShoppingFollowUp(data){
  const items=$('shoppingFollowUpItems');
  items.replaceChildren();
  $('shoppingFollowUp').hidden=!data;
  if(!data)return;
  const past=document.createElement('p');
  past.textContent='Your last delivery included '+data.bought.name+(data.bought.pack?' · '+data.bought.pack:'')+'.';
  const refill=document.createElement('a');
  refill.href=data.bought.href;
  refill.textContent='Check your refill pack';
  items.append(past,refill);
  if(data.next){
    const suggestion=document.createElement('p');
    const details=document.createElement('a');
    details.href=data.next.href;
    details.textContent=data.next.name+' · '+data.next.pack;
    const price=(data.next.pricePaise/100).toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
    suggestion.append('Also available for '+data.goal+': ',details,' · '+price);
    items.append(suggestion);
  }
}

function notice(message,state='success'){
  const box=$('message');
  box.textContent=message;
  box.dataset.state=state;
  box.hidden=false;
}
function clearNotice(){
  $('message').hidden=true;
  $('message').textContent='';
}

async function refresh(){
  const {user}=await api('/api/session');
  const reviewPages={'potency-whey':'potency-whey.html','nitro-mass':'nitro-mass.html','pro-creatine':'pro-creatine.html','sturdy-pre':'sturdy-pre-workout.html','musclevite':'musclevite-multivitamin.html'};
  const reviewPage=reviewPages[new URLSearchParams(location.search).get('review')];
  if(user&&reviewPage){location.assign('/'+reviewPage+'#mvnProductReviews');return;}
  const reviewProduct=new URLSearchParams(location.search).get('reviewProduct');
  if(user&&/^[a-z0-9-]{1,80}$/.test(reviewProduct||'')){location.assign('/shop.html?reviewProduct='+encodeURIComponent(reviewProduct));return;}
  $('anonymous').hidden=Boolean(user);
  $('signedIn').hidden=!user;
  if(!user){
    $('orders').textContent='';
    return;
  }
  document.dispatchEvent(new Event('mvn:account-ready'));
  $('welcome').textContent='Welcome, '+user.name;
  const tier={retail:'Retail customer',gym:'Approved gym account',trainer:'Approved trainer account',wholesale:'Approved wholesale account'};
  $('tier').textContent=tier[user.tier]||'Customer account';
  $('dealerStatus').textContent=user.dealer
    ?'Your '+user.dealer.kind+' application: '+user.dealer.status+'.'
    :'Apply for review to request business pricing. Retail rates apply until approval.';
  const response=await api('/api/me/marketing');
  const preferences=response.preferences;
  const form=$('marketing');
  form.elements.cadenceDays.value=String(preferences.cadenceDays);
  form.elements.emailOptIn.checked=preferences.emailOptIn;
  form.elements.whatsappOptIn.checked=preferences.whatsappOptIn;
  form.elements.phone.value=preferences.phone?.replace(/^91(?=[6-9]\d{9}$)/,'')||'';
  form.elements.festivalUpdates.checked=preferences.festivalUpdates;
  form.elements.explicitConsent.checked=false;
  const draft=pendingShopMatch();
  $('shoppingProfileOption').hidden=!(draft||response.personalizationConfigured);
  const matchLabel=draft?.label||'Your selected match is saved.';
  $('shoppingProfileMatch').textContent=matchLabel+(response.automatedWhatsApp?'':' Automated WhatsApp delivery is currently unavailable.');
  form.elements.personalizeShopping.checked=response.personalizationConfigured&&!draft;
  renderShoppingFollowUp(response.shoppingFollowUp);
  if(location.hash==='#marketingTitle'||location.hash==='#shoppingFollowUp'){
    const target=document.getElementById(location.hash.slice(1));if(target?.closest('details'))target.closest('details').open=true;target?.scrollIntoView({block:'start'});
  }

  let saved;
  try{saved=JSON.parse(localStorage.getItem('mvn-order')||'null');}catch{}
  if(saved?.id&&saved?.token){
    try{await api('/api/me/claim-order',saved);}catch{
      // A saved guest reference may have expired or already been claimed.
      // Signed-in orders can still be displayed.
    }
  }
  const result=await api('/api/me/orders');
  $('orders').innerHTML=orderRows(result.orders||[]);
  const history=await api('/api/me/enquiries');
  const heading=document.createElement('h3');heading.textContent='WhatsApp order enquiries';$('orders').append(heading);
  if(!history.enquiries.length){const empty=document.createElement('p');empty.textContent='Enquiries sent while signed in will appear here. Guest enquiries stay with their saved reference.';$('orders').append(empty);}
  for(const enquiry of history.enquiries){
   const row=document.createElement('p');row.textContent=enquiry.id+' · '+(enquiry.orderStatus||enquiry.status)+' · '+new Date(enquiry.created).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'});
   if(enquiry.kind==='retail'&&Array.isArray(enquiry.items)&&enquiry.items.length){const b=document.createElement('button');b.type='button';b.textContent='Reorder these packs';b.onclick=()=>{try{sessionStorage.setItem('mvn-inline-order-v1',JSON.stringify({items:enquiry.items}));location.assign('/shop.html?open=cart')}catch{notice('Unable to open the saved order.','error')}};row.append(' ',b);}
   $('orders').append(row);
  }
}

async function perform(button,request,successText){
  const previous=button.innerHTML;
  button.disabled=true;
  button.textContent='Please wait…';
  clearNotice();
  try{
    await request();
    await refresh();
    notice(successText);
  }catch(error){
    notice(error?.message||'Something went wrong. Please try again.','error');
  }finally{
    button.disabled=false;
    button.innerHTML=previous;
  }
}

const copy={
  login:'Signed in successfully.',
  register:'Your account has been created.',
  password:'Password changed. Please sign in again.'
};
for(const name of ['register','login','password']){
  $(name).addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const data=formObject(form);
    if(name==='register'){data.acceptedTerms=form.elements.acceptedTerms.checked;data.marketingEmail=form.elements.marketingEmail.checked;}
    const button=event.submitter||form.querySelector('button[type="submit"]');
    void perform(button,async()=>{
      await api('/api/'+name,data);
      form.reset();
    },copy[name]);
  });
}
$('marketing').addEventListener('submit',event=>{
 event.preventDefault();
 const form=event.currentTarget;
 const button=event.submitter||form.querySelector('button[type="submit"]');
 void perform(button,async()=>{
   const data=formObject(form);
   const draft=pendingShopMatch();
   const personalizeShopping=form.elements.personalizeShopping.checked;
   await api('/api/me/marketing',{
     ...(form.elements.personalizeShopping.closest('[hidden]')?{}:{personalizeShopping,shopProfile:personalizeShopping?draft:undefined}),
     cadenceDays:Number(data.cadenceDays),festivalUpdates:form.elements.festivalUpdates.checked,
     emailOptIn:form.elements.emailOptIn.checked,whatsappOptIn:form.elements.whatsappOptIn.checked,
     phone:data.phone||'',explicitConsent:form.elements.explicitConsent.checked
   });
   if(personalizeShopping)try{sessionStorage.removeItem('mvn-finder-match');}catch{}
 },'Your communication preferences have been saved. No marketing messages have been sent.');
});
$('marketingStop').addEventListener('click',event=>void perform(event.currentTarget,async()=>{
  await api('/api/me/marketing',{
    cadenceDays:0,festivalUpdates:false,emailOptIn:false,whatsappOptIn:false,
    phone:'',explicitConsent:false
  });
},'All promotional reminders and festival updates have been turned off.'));
$('logout').addEventListener('click',event=>void perform(event.currentTarget,async()=>{
  await api('/api/logout',{});
},'Signed out successfully.'));

for(const toggle of document.querySelectorAll('[data-password-for]')){
  toggle.addEventListener('click',()=>{
    const field=$(toggle.dataset.passwordFor);
    const show=field.type==='password';
    field.type=show?'text':'password';
    toggle.textContent=show?'Hide':'Show';
    toggle.setAttribute('aria-label',show?'Hide password':'Show password');
  });
}
refresh().catch(error=>notice(error.message||'Unable to load account.','error'));

