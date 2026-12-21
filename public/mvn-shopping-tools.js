/* Account-scoped wishlist, device-local compare and live catalogue tools. */
(() => {
 'use strict';
 if(!document.getElementById('grid')||typeof purchasedPack!=='function')return;
 const guestKey='mvn-wishlist-guest-v1',compareKey='mvn-compare-v1';
 const read=key=>{try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&/^[a-z0-9-]{1,80}$/i.test(x)))]:[]}catch{return []}};
 const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,handler,cls)=>{const b=el('button',text,cls);b.type='button';b.onclick=handler;return b};
 const fetchJSON=async(path,payload)=>{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(8000),...(payload===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})});if(!r.ok)throw Error('Unable to sync the requested information.');return r.json()};
 let saved=read(guestKey),compared=read(compareKey).slice(0,3),account=null,sessionReady=false,busy=false;
 const toolbar=el('section',undefined,'mvn-shopping-tools'),title=el('div','Your shopping tools','mvn-shopping-tools-title');
 const actions=el('div',undefined,'mvn-shopping-tool-actions'),status=el('p',undefined,'mvn-shopping-tool-status');status.setAttribute('role','status');
 const panel=el('div',undefined,'mvn-shopping-tool-panel');panel.hidden=true;
 let shown='';
 const wish=button('Saved products',()=>open('saved')),cmp=button('Compare packs',()=>open('compare')),resume=button('Review cart',()=>openBag());
 actions.append(wish,cmp,resume);toolbar.append(title,actions,status,panel);document.getElementById('grid').before(toolbar);
 function open(kind){shown=shown===kind?'':kind;panel.hidden=!shown;draw();}
 function report(message){status.textContent=message}
 function stockText(v){return v.stock===0?'Out of stock':v.stock>0?'In stock':'Confirm availability'}
 function weight(v){const pack=String(v.catalogLabel||v.label).split('·').find(part=>/^\s*\d+(?:\.\d+)?\s*(?:lbs?|kg|g)\b/i.test(part));const m=pack?.match(/(\d+(?:\.\d+)?)\s*(lbs?|kg|g)/i);if(!m)return null;return Number(m[1])*(m[2].toLowerCase().startsWith('lb')?0.45359237:m[2].toLowerCase()==='g'?0.001:1)}
 function makePack(id,kind){
  const found=purchasedPack(id),card=el('article',undefined,'mvn-tool-pack');
  if(!found){card.append(el('strong','Pack currently unavailable'),button('Remove',()=>toggle(id,kind)));return card;}
  const {p,v,i}=found;const src=coverImage(p,i);
  if(src){const img=el('img');img.src=src;img.alt=p.name+' · '+v.label;img.loading='lazy';img.onerror=()=>img.remove();card.append(img)}
  card.append(el('small',p.brand||'Unicorn Pro Series'),el('strong',p.name),el('p',v.label),el('b',Number.isFinite(v.price)?money(v.price):'Price to confirm'),el('small',stockText(v)));
  const kg=weight(v),facts=packFacts(p,i),servings=facts.match(/(\d+) servings per pack/i);
  if(Number.isFinite(v.price)&&kg>0)card.append(el('small',money(Math.round(v.price/kg))+' / kg (approx.)'));
  if(Number.isFinite(v.price)&&servings)card.append(el('small',money(Math.round(v.price/Number(servings[1])))+' / serving'));
  if(facts)card.append(el('small',facts));
  const detail=button('View details',()=>showDetail(p.id,i));
  const add=button('Add to cart',async()=>{add.disabled=true;try{await addVerifiedPack(id,1,Math.round(v.price*100))}catch(e){report(e.message);add.disabled=false}});
  add.disabled=v.stock===0||!Number.isFinite(v.price);card.append(detail,add,button('Remove',()=>toggle(id,kind),'mvn-tool-remove'));return card
 }
 function draw(){
  wish.textContent='Saved ('+saved.length+')';cmp.textContent='Compare ('+compared.length+'/3)';
  panel.replaceChildren();if(shown){panel.append(el('h3',shown==='saved'?'Saved products':'Compare exact packs'));
   const ids=shown==='saved'?saved:compared;if(!ids.length)panel.append(el('p',shown==='saved'?'Save a product from the collection.':'Select up to three packs to compare.'));
   else {const grid=el('div',undefined,'mvn-tool-pack-grid');for(const id of ids)grid.append(makePack(id,shown));panel.append(grid);}
  }
  for(const card of document.querySelectorAll('#grid article.card')){
   const selector=card.querySelector('select.variant');if(!selector)continue;
   const id=retailVariantIds[selector.id.slice(2)]?.[Number(selector.value)];if(!id)continue;
   if(!card.querySelector('.mvn-card-tools')){
    const controls=el('div',undefined,'mvn-card-tools');
    const w=button('Save',()=>toggle(retailVariantIds[selector.id.slice(2)]?.[Number(selector.value)],'saved'));
    const c=button('Compare',()=>toggle(retailVariantIds[selector.id.slice(2)]?.[Number(selector.value)],'compare'));
    w.dataset.tool='save';c.dataset.tool='compare';controls.append(w,c);
    card.querySelector('.info').append(controls);selector.addEventListener('change',draw);
   }
   const w=card.querySelector('[data-tool="save"]'),c=card.querySelector('[data-tool="compare"]');
   w.textContent=saved.includes(id)?'Saved ✓':'Save';w.setAttribute('aria-pressed',String(saved.includes(id)));w.disabled=!sessionReady||busy;
   c.textContent=compared.includes(id)?'Selected ✓':'Compare';c.setAttribute('aria-pressed',String(compared.includes(id)));
  }
 }
 async function toggle(id,kind){
  if(!id)return;
  if(kind==='compare'){
   if(compared.includes(id))compared=compared.filter(x=>x!==id);
   else if(compared.length>=3){report('Compare up to three packs. Remove one first.');return;}
   else compared.push(id);
   write(compareKey,compared);report('');draw();return;
  }
  if(!sessionReady||busy)return;busy=true;draw();
  try{
   if(account){
    const {user}=await fetchJSON('/api/session');if(user?.id!==account)throw Error('Your account changed. Refresh the page.');
    const current=(await fetchJSON('/api/wishlist')).ids;
    const ids=current.includes(id)?current.filter(x=>x!==id):[...new Set([...current,id])].slice(0,100);
    saved=(await fetchJSON('/api/wishlist',{ids})).ids;
   }else{saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id].slice(0,100);write(guestKey,saved)}
   report('');
  }catch(e){report(e.message)}
  finally{busy=false;draw()}
 }
 document.addEventListener('mvn:catalog-render',draw);
 draw();
 fetchJSON('/api/session').then(async({user})=>{
   if(!user){sessionReady=true;return;}
   account=user.id;const current=(await fetchJSON('/api/wishlist')).ids;
   // Do not upload old device data without a customer's action or leak signed-in saved items to the guest.
   saved=current;
   if(read(guestKey).length){
    const merge=button('Merge saved packs from this device',async()=>{if(busy)return;busy=true;try{const current=(await fetchJSON('/api/wishlist')).ids;const ids=[...new Set([...current,...read(guestKey).filter(id=>purchasedPack(id))])].slice(0,100);saved=(await fetchJSON('/api/wishlist',{ids})).ids;write(guestKey,[]);merge.remove();report('Saved packs merged.')}catch(e){report(e.message)}finally{busy=false;draw()}});
    actions.append(merge);
   }
   sessionReady=true;
 }).catch(()=>{saved=[];report('Saved products unavailable; retry after reconnecting.')}).finally(draw);
})();
