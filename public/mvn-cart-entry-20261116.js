(async () => {
 const params=new URLSearchParams(location.search);
 if(params.get('open')!=='cart'||typeof openBag!=='function')return;
 const key='mvn-inline-order-v1';
 try{
  const pending=JSON.parse(sessionStorage.getItem(key)||'null');
  sessionStorage.removeItem(key);
  if(Array.isArray(pending?.items)&&pending.items.length<=20){
   await refreshRetailPrices();let skipped=0;
   for(const item of pending.items){
    const pack=purchasedPack(item.variantId);
    if(!pack||!Number.isFinite(pack.v.price)||pack.v.price<=0||!Number.isSafeInteger(item.quantity)||item.quantity<1){skipped++;continue;}
    const quantity=Math.min(item.quantity,Math.max(0,cartLimit(pack.v)-packCartQuantity(item.variantId)));
    if(quantity<item.quantity)skipped++;if(quantity){const key=pack.p.id+'|'+pack.i;cart[key]=(cart[key]||0)+quantity;}
   }
   persist();render();openBag();const message=document.getElementById('priceMessage');if(message)message.textContent=skipped?'Some packs changed or are unavailable. Review your cart.':'Previous packs added at current prices. Review your cart.';
  }else if(pending&&typeof pending.id==='string'&&Number.isSafeInteger(pending.quantity)&&pending.quantity>0&&pending.quantity<=99){
   await addVerifiedPack(pending.id,pending.quantity);
  }else openBag();
 }catch(error){openBag();const message=document.getElementById('priceMessage');if(message)message.textContent=error.message;}
 params.delete('open');history.replaceState(history.state,'','/shop.html'+(params.size?'?'+params.toString():''));
})();
