// Optional secure checkout. The server must explicitly report payment readiness.
// Provider credentials and payment verification stay on the backend.
(()=>{
 const form=document.getElementById('checkoutFields'),preference=document.getElementById('paymentPreference');
 if(!form||!preference)return;
 const option=document.createElement('option');option.value='secure-online';option.textContent='Pay securely online with Razorpay';
 const fields=document.createElement('fieldset');fields.hidden=true;fields.className='secure-payment-fields';
 const legend=document.createElement('legend');legend.textContent='Secure online payment';
 const emailLabel=document.createElement('label');emailLabel.textContent='Email for your order *';
 const email=document.createElement('input');email.type='email';email.autocomplete='email';email.maxLength=199;email.required=true;email.disabled=true;email.id='paymentEmail';emailLabel.append(email);
 const termsLabel=document.createElement('label'),terms=document.createElement('input');terms.type='checkbox';terms.required=true;terms.disabled=true;terms.id='paymentTerms';terms.style.width='auto';
 termsLabel.append(terms,document.createTextNode(' I accept the '));
 for(const [index,[label,href]] of [['Terms','terms.html'],['Shipping policy','shipping.html'],['Returns policy','returns.html']].entries()){
  if(index)termsLabel.append(document.createTextNode(' · '));const a=document.createElement('a');a.textContent=label;a.href=href;a.target='_blank';a.rel='noopener noreferrer';termsLabel.append(a);
 }
 const requiredHint=document.createElement('p');requiredHint.className='mvn-required-hint';requiredHint.textContent='* Required fields';form.querySelector('.checkout-heading')?.after(requiredHint);
 for(const label of form.querySelectorAll('label')){const control=label.querySelector('input[required]:not([type=checkbox]),textarea[required],select[required]');if(control&&!label.firstChild?.textContent.includes('*'))label.insertBefore(document.createTextNode(' * '),control);}
 const note=document.createElement('p'),review=document.createElement('div');note.id='securePaymentMessage';note.setAttribute('role','status');review.id='securePaymentReview';
 const reviewPrefs=document.createElement('div');reviewPrefs.className='mvn-review-checkout';reviewPrefs.style.cssText='border-top:1px solid #ddd;padding-top:12px;margin-top:12px';
 const reviewHeading=document.createElement('strong');reviewHeading.textContent='Review requests (optional)';
 const reviewInfo=document.createElement('p');reviewInfo.textContent='After delivery, MVN may ask for an honest review of a purchase linked to your account. You can turn requests off in My Account.';
 reviewPrefs.append(reviewHeading,reviewInfo);
 const reviewChannels={};for(const [channel,label] of [['whatsapp','WhatsApp review requests'],['sms','SMS review requests']]){const wrapper=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.style.width='auto';wrapper.style.cssText='display:flex;align-items:center;gap:8px;min-height:36px';wrapper.append(input,document.createTextNode(label));reviewPrefs.append(wrapper);reviewChannels[channel]=input;}
 const reviewChoices=()=>({whatsapp:reviewChannels.whatsapp.checked,sms:reviewChannels.sms.checked});
 fields.append(legend,emailLabel,termsLabel,reviewPrefs);preference.parentElement.after(fields);
 const send=document.getElementById('send'),originalLabel=send.textContent,consent=document.getElementById('leadConsent'),consentText=consent?.nextSibling,originalConsent=consentText?.textContent;
 const notice=form.querySelector('.checkout-message'),noticeSmall=notice?.nextElementSibling;
 let ready=false,busy=false,attempt=null;
 // Keep the submit button locked even if the cart is redrawn during a request.
 function setBusy(value){
  busy=value;
  if(value){send.dataset.checkoutBusy='true';send.disabled=true;}
  else{delete send.dataset.checkoutBusy;send.disabled=!Object.keys(cart).length||Object.entries(cart).some(([key,quantity])=>{const item=getItem(key);return !item||quantity>cartLimit(item.v);});}
 }
 function checkoutCustomer(){
  const customer=Object.fromEntries([['name','customerName'],['phone','customerPhone'],['address','customerAddress'],['city','customerCity'],['state','customerState'],['pincode','customerPincode']].map(([key,id])=>[key,document.getElementById(id).value.trim()]));
  customer.email=email.value.trim();return customer;
 }
 // Keep checkout action visible while cart and delivery details scroll independently.
 const drawer=document.getElementById('drawer'),items=document.getElementById('items'),foot=form.closest('.drawerfoot');
 if(drawer&&items&&foot&&items.parentElement===drawer&&foot.parentElement===drawer){
  const scroll=document.createElement('div');scroll.id='mvnCheckoutScroll';
  Object.assign(scroll.style,{flex:'1 1 0%',minHeight:'0',minWidth:'0',overflowY:'auto',overflowX:'hidden',overscrollBehavior:'contain',paddingBottom:'12px'});
  const bar=document.createElement('div');bar.id='mvnCheckoutAction';
  Object.assign(bar.style,{flex:'0 0 auto',minWidth:'0',background:'#fff',borderTop:'1px solid #dedede',padding:'12px 0 max(12px, env(safe-area-inset-bottom))',boxShadow:'0 -6px 18px rgba(0,0,0,.07)',zIndex:'10',maxHeight:'45dvh',overflowY:'auto'});
  drawer.insertBefore(scroll,items);scroll.append(items,foot);
  const header=drawer.querySelector('.dhead');if(header)header.style.flexShrink='0';
  Object.assign(drawer.style,{overflow:'hidden',flexDirection:'column'});
  send.setAttribute('form',form.id);
  Object.assign(send.style,{width:'100%',minHeight:'48px',display:'flex',alignItems:'center',justifyContent:'center',background:'#111',color:'#fff',margin:'0'});
  Object.assign(note.style,{margin:'0',fontSize:'13px',overflowWrap:'anywhere'});
  Object.assign(review.style,{fontSize:'13px',overflowWrap:'anywhere'});
  const reassurance=document.createElement('p');reassurance.className='mvn-payment-reassurance';reassurance.append(document.createTextNode('Secure payment via Razorpay · '));const support=document.createElement('a');support.href='/support.html';support.textContent='Need help?';reassurance.append(support);bar.append(note,send,reassurance,review);drawer.append(bar);
 }else send.after(note,review);
 note.setAttribute('aria-live','polite');
 function reveal(element){element.scrollIntoView({block:'nearest'});}
 form.addEventListener('invalid',event=>{note.textContent='Please complete '+(event.target.closest('label')?.textContent.trim().slice(0,80)||'the required checkout details')+'.';},true);
 const stateInput=document.getElementById('customerState');
 function setStates(states){if(!Array.isArray(states)||!states.length||stateInput.tagName==='SELECT'||!stateInput.isConnected)return;const select=document.createElement('select');select.id=stateInput.id;select.required=true;select.autocomplete='address-level1';const empty=document.createElement('option');empty.value='';empty.textContent='Select delivery state';select.append(empty);for(const name of states){const option=document.createElement('option');option.value=name;option.textContent=name;select.append(option);}const match=states.find(name=>name.toLowerCase()===stateInput.value.trim().toLowerCase());select.value=match||'';stateInput.replaceWith(select);}
 const phone=document.getElementById('customerPhone');phone.pattern='[6-9][0-9]{9}';document.getElementById('customerName').minLength=2;document.getElementById('customerAddress').minLength=8;document.getElementById('customerCity').minLength=2;
 const waChoice=document.getElementById('orderWhatsappChoice');if(waChoice){waChoice.remove();}
 const lead=document.getElementById('leadConsent');if(lead){lead.required=false;lead.closest('label').hidden=true;lead.closest('label').style.display='none';}
 termsLabel.append(document.createTextNode(' and understand my order and delivery details are saved to process my purchase.'));
 preference.replaceChildren(option);preference.value=option.value;
 const online=()=>preference.value==='secure-online';
 function mode(){fields.hidden=!online();email.disabled=terms.disabled=!online();send.textContent=online()?'CONTINUE TO PAYMENT →':originalLabel;if(notice)notice.hidden=online();if(noticeSmall?.tagName==='SMALL')noticeSmall.hidden=online();if(consentText&&originalConsent)consentText.textContent=online()?' I understand Max Volume Nutrition will save my order and delivery details to process this purchase. This does not subscribe me to marketing messages.':originalConsent;review.replaceChildren();}
 preference.addEventListener('change',mode);mode();
 form.addEventListener('input',()=>review.replaceChildren());
 const format=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100);
 async function api(path,body,headers={}){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});const b=await r.json();if(!r.ok)throw Error(b.error||'Request failed.');return b;}
 function sdk(){if(window.Razorpay)return Promise.resolve();return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('Secure payment could not load. Your cart is saved.'));};document.head.append(script);});}
 function remember(order){try{localStorage.setItem('mvn-order',JSON.stringify({id:order.id,token:order.token}));}catch{}}
 async function openPayment(order,customer,snapshot,unchanged){
  setBusy(true);const retry=review.querySelector('button');if(retry)retry.disabled=true;note.textContent='Opening Razorpay. Enter payment details only inside the secure provider window.';
  const unlock=()=>{setBusy(false);const button=review.querySelector('button');if(button)button.disabled=false;};
  try{
   await sdk();
   if(!unchanged()){review.replaceChildren();throw Error('Your cart or delivery details changed. Review your updated checkout before paying.');}
   const payment=new window.Razorpay({key:order.key,amount:order.amount,currency:order.currency,order_id:order.providerOrderId,name:'Max Volume Nutrition',description:order.id,prefill:{name:customer.name,email:customer.email,contact:customer.phone},theme:{color:'#BF9964'},
    handler:async response=>{
     try{const verified=await api('/api/verify',{id:order.id,token:order.token,...response});if(verified.status!=='paid')throw Error('Payment confirmation is pending. Contact the store before paying again.');
      for(const [key,quantity] of Object.entries(snapshot)){if(cart[key]){cart[key]-=quantity;if(cart[key]<=0)delete cart[key];}}persist();review.replaceChildren();note.textContent='Payment verified. Order '+order.id+'. Delivery updates will appear in your account or can be requested from the store.';attempt=null;try{sessionStorage.removeItem('mvn-payment-attempt');}catch{}
     }catch(error){note.textContent=error.message+' Order '+order.id+'. Do not start another payment until this is resolved.';review.replaceChildren();}
     finally{unlock();}
    },modal:{ondismiss:()=>{note.textContent='Payment window closed. Order '+order.id+' remains available for reconciliation; no success has been assumed.';unlock();}}});
   payment.on('payment.failed',()=>{note.textContent='Payment was not completed. Check your payment status before retrying. Order '+order.id;unlock();});payment.open();
  }catch(error){note.textContent=error.message+' Order '+order.id;unlock();}
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();event.stopImmediatePropagation();if(busy||!form.reportValidity())return;
  if(document.getElementById('offerCode').value.trim()){note.textContent='Remove the offer code to continue with Razorpay. Product sale prices and included gifts still apply.';reveal(note);return;}
  let openingPayment=false;setBusy(true);review.replaceChildren();note.textContent='Checking current prices, stock and delivery charges…';
  try{
   const response=await fetch('/api/retail/catalog',{cache:'no-store'});if(!response.ok)throw Error('Current payment readiness could not be checked.');const current=await response.json();setStates(current.serviceStates);if(!form.reportValidity())throw Error('Select your delivery state and complete the required fields.');if(current.paymentReady!==true)throw Error('Online payments are unavailable. No payment has been taken.');
   await refreshRetailPrices();drawCart();
   if(Object.entries(cart).some(([key,quantity])=>{const item=getItem(key);return !item||quantity>cartLimit(item.v);}))throw Error('An item is unavailable or exceeds available stock. Remove or reduce that item in your cart.');
   const snapshot=Object.fromEntries(Object.entries(cart));
   const items=Object.entries(snapshot).map(([key,quantity])=>{const [id,index]=key.split('|');return {variantId:retailVariantIds[id]?.[Number(index)],quantity};});if(!items.length)throw Error('Add products to your cart first.');
   const customer=checkoutCustomer(),reviewRequests=reviewChoices();
   const signature=cartSignature(),shipping=retailShippingPaise;
   const unchanged=()=>cartSignature()===signature&&retailShippingPaise===shipping&&JSON.stringify(checkoutCustomer())===JSON.stringify(customer)&&terms.checked&&JSON.stringify(reviewChoices())===JSON.stringify(reviewRequests)&&!document.getElementById('offerCode').value.trim();
   const payload={items,customer,acceptedTerms:terms.checked,pricing:'retail',reviewRequests};
   const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload))))].map(n=>n.toString(16).padStart(2,'0')).join('');
   if(!attempt){try{attempt=JSON.parse(sessionStorage.getItem('mvn-payment-attempt')||'null');}catch{}}
   // Keep the existing valid request key verbatim so retries reconcile the same
   // order; discard malformed session data before sending it to the server.
   if(!attempt||attempt.digest!==digest||typeof attempt.key!=='string'||!/^[a-f0-9-]{32,64}$/i.test(attempt.key))attempt={digest,key:crypto.randomUUID()};
   try{sessionStorage.setItem('mvn-payment-attempt',JSON.stringify(attempt));}catch{}
   if(!unchanged())throw Error('Your cart or delivery details changed. Review your updated checkout before paying.');
   const order=await api('/api/checkout',payload,{'Idempotency-Key':attempt.key});remember(order);
   if(!unchanged())throw Error('Your cart or delivery details changed. Order '+order.id+' was prepared, but payment has not been opened. Review your updated checkout.');
   const summary=document.createElement('p');summary.textContent='Server-confirmed total: '+format(order.amount)+' including the configured delivery charge and applicable taxes. Review this total before continuing.';
   const button=document.createElement('button');button.type='button';button.textContent='Continue to Razorpay · '+format(order.amount);
   button.className='primary send';button.onclick=()=>{if(busy)return;if(!unchanged()){review.replaceChildren();note.textContent='Your cart or delivery details changed. Review your updated checkout before paying.';return;}openPayment(order,customer,snapshot,unchanged);};review.append(summary,button);note.textContent='Order '+order.id+' is prepared. Payment has not been taken.';openingPayment=true;await openPayment(order,customer,snapshot,unchanged);
  }catch(error){note.textContent=error.message;reveal(note);}
  finally{if(!openingPayment)setBusy(false);}
 },true);
 fetch('/api/retail/catalog',{cache:'no-store'}).then(async response=>{if(!response.ok)return;const data=await response.json();setStates(data.serviceStates);if(data.paymentReady===true)ready=true;}).catch(()=>{});
 fetch('/api/session',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(data?.user){email.value=data.user.email;email.readOnly=true;}}).catch(()=>{});
})();
