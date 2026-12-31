// A once-per-tab welcome invitation for anonymous homepage visitors.
(() => {
 'use strict';
 const preview=new URLSearchParams(location.search);
 if(document.body.dataset.mvnPage!=='index'||document.body.dataset.homepageEditor==='true'||['homepage_editor','visual_builder','carousel_preview'].some(k=>preview.has(k)))return;
 const seenKey='mvn-welcome-offer-seen-v1';
 try{if(sessionStorage.getItem(seenKey))return;}catch{}
 const request=async url=>{const res=await fetch(url,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(7000)});if(!res.ok)throw Error('Unable to check account');return res.json();};
 const session=request('/api/session').catch(()=>null);
 const offers=request('/api/promotions?surface=web').catch(()=>({campaigns:[]}));
 setTimeout(async()=>{
  const [account,promotions]=await Promise.all([session,offers]);
  // Do not prompt a signed-in user, unknown session, or visitor already using another form.
  if(!account||account.user||document.hidden||document.querySelector('dialog[open],#drawer.open,#drawer.show,#drawer[aria-hidden="false"]')||document.activeElement?.matches('input,textarea,select,button,[contenteditable="true"]'))return;
  const now=Date.now();
  const tenPercent=Array.isArray(promotions.campaigns)&&promotions.campaigns.some(c=>c.type==='percent'&&c.amount===10&&Date.parse(c.startsAt)<=now&&now<Date.parse(c.endsAt));
  const dialog=document.createElement('dialog');dialog.id='mvn-welcome-offer';dialog.setAttribute('aria-labelledby','mvn-welcome-title');
  dialog.innerHTML='<button type="button" class="mvn-welcome-close" aria-label="Close offer">×</button><img src="/mvn-app-header-logo.webp" alt="Max Volume Nutrition" width="440" height="227"><h2 id="mvn-welcome-title"></h2><p>Sign in or create an account to explore current offers and shop your favourite supplements.</p><a class="mvn-welcome-primary" href="/account.html#login">LOG IN / SIGN IN</a><a class="mvn-welcome-secondary" href="/account.html#register">CREATE ACCOUNT</a><button class="mvn-welcome-later" type="button">Continue shopping</button>';
  dialog.querySelector('h2').textContent=tenPercent?'CHECK 10% OFFERS':'CHECK CURRENT OFFERS';
  document.body.append(dialog);
  if(typeof dialog.showModal!=='function'){dialog.remove();return;}
  dialog.querySelector('.mvn-welcome-close').addEventListener('click',()=>dialog.close());
  dialog.querySelector('.mvn-welcome-later').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.showModal();
  try{sessionStorage.setItem(seenKey,'1');}catch{}
 },3500);
})();
