(() => {
  const root = document.querySelector('[data-mvn-product-order]');
  if (!root) return;
  if(!document.getElementById('mvn-purchase-review-css')){const link=document.createElement('link');link.id='mvn-purchase-review-css';link.rel='stylesheet';link.href='/mvn-purchase-review.css?v=1';document.head.append(link);}
  document.body.classList.add('mvn-purchase-v2');
  const fields = Object.fromEntries([...root.querySelectorAll('[data-order-field]')].map(el => [el.dataset.orderField, el]));
  const image = document.querySelector('main .grid .media img');
  const primaryPhoto = image?.getAttribute('src');
  const photoCaption = document.querySelector('main .grid .media > small');
  const primaryCaption = photoCaption?.textContent;
  const productHeading = document.querySelector('main h1');
  const pendingPhoto = image ? document.createElement('p') : null;
  if (pendingPhoto) {
    pendingPhoto.className = 'mvn-pending-pack-photo';
    pendingPhoto.hidden = true;
    image.after(pendingPhoto);
  }
  const gallery=image?document.createElement('div'):null;
  if(gallery){gallery.className='mvn-inline-gallery';gallery.setAttribute('aria-label','Pack photographs');gallery.hidden=true;(photoCaption||pendingPhoto).after(gallery);}
  let photoVariant=null,photoIndex=0,packPhotos=[];
  function drawPhotos(){
    if(!image||!gallery)return;
    const photo=packPhotos[photoIndex];
    image.hidden=!photo;pendingPhoto.hidden=Boolean(photo);fields.photoNote.hidden=Boolean(photo);
    image.closest('.media')?.classList.toggle('has-pending-pack-photo',!photo);
    pendingPhoto.textContent=productName+' · '+selected.label+'\nExact pack photo pending.';
    if(photo){image.src=photo.src;image.alt=productName+' · '+selected.label+' · '+photo.label;}
    else image.removeAttribute('src');
    if(photoCaption){photoCaption.hidden=!photo;photoCaption.textContent=photo?selected.label+' · '+photo.label:'';}
    gallery.hidden=!packPhotos.length;
    gallery.replaceChildren(...packPhotos.map((item,i)=>{const button=document.createElement('button'),img=document.createElement('img');button.type='button';button.setAttribute('aria-label','View '+item.label);button.setAttribute('aria-current',String(i===photoIndex));img.src=item.src;img.alt='';img.loading='lazy';button.append(img);button.onclick=()=>{photoIndex=i;drawPhotos();gallery.children[i]?.focus({preventScroll:true});};return button;}));
  }
  if(image)image.addEventListener('error',()=>{if(!packPhotos.length)return;packPhotos.splice(photoIndex,1);photoIndex=Math.max(0,Math.min(photoIndex,packPhotos.length-1));drawPhotos();});
  const format = new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
  const money = paise => format.format(paise / 100);
  const orderKey = 'mvn-inline-order-v1';
  let quantity = 1;
  let selected;
  let productName = root.dataset.productName;
  let productBrand = '';
  let variants = [];

  function packInfo(variant) {
    const label = String(variant.label || '');
    const match = label.match(/\b\d+(?:\.\d+)?\s*(?:lbs?|kg|g|tablets|capsules|servings)\b/i);
    const size = match ? match[0].replace(/(\d)([A-Za-z])/, '$1 $2') : label;
    const flavor = match ? label.replace(match[0], '').replace(/^[\s·/–—-]+|[\s·/–—-]+$/g,'') : '';
    return {...variant,size,flavor:flavor || 'Standard pack'};
  }

  function options(items, key, label, value) {
    return items.map(item => {
      const option = document.createElement('option');
      option.value = item[key];
      option.textContent = item[label];
      option.selected = item[key] === value;
      return option;
    });
  }

  function update() {
    fields.price.textContent = money(selected.pricePaise);
    fields.mrp.hidden = !(Number.isSafeInteger(selected.mrpPaise) && selected.mrpPaise > selected.pricePaise);
    fields.mrp.textContent = fields.mrp.hidden ? '' : money(selected.mrpPaise);
    fields.discount.hidden = fields.mrp.hidden;
    fields.discount.textContent = fields.mrp.hidden ? '' : `${Math.floor(100 * (selected.mrpPaise - selected.pricePaise) / selected.mrpPaise)}% off`;
    fields.quantity.textContent = String(quantity);
    fields.minus.disabled = quantity <= 1;
    const available=Number.isSafeInteger(selected.stock)?Math.max(0,selected.stock):0;
    quantity=Math.min(quantity,Math.max(1,available));
    fields.quantity.textContent=String(quantity);
    fields.minus.disabled=quantity<=1;
    fields.plus.disabled=quantity>=Math.min(99,available);
    fields.add.disabled=available<quantity;
    fields.whatsapp.setAttribute('aria-disabled',String(available<quantity));
    fields.whatsapp.hidden=false;
    fields.status.textContent=selected.stock===0?'Out of stock':!Number.isSafeInteger(selected.stock)?'Temporarily unavailable':'In stock';
    fields.total.textContent = money(selected.pricePaise * quantity);
    if(image&&photoVariant!==selected.id){
      photoVariant=selected.id;photoIndex=0;
      const primary=selected.image||(selected.id===root.dataset.primaryVariant?primaryPhoto:'');
      const listed=(Array.isArray(selected.images)?selected.images:[]).map(item=>typeof item==='string'?{src:item,label:'Product photo'}:{src:item?.src,label:item?.label||'Product photo'}).filter(item=>item.src);
      if(primary&&!listed.some(item=>item.src===primary))listed.unshift({src:primary,label:'Original front pack'});
      const seen=new Set();packPhotos=listed.filter(item=>{if(seen.has(item.src))return false;seen.add(item.src);return true});
      drawPhotos();
    }
    if(root.dataset.mvnProductOrder==='potency-whey'&&productHeading)productHeading.textContent=(productBrand?productBrand+' ':'')+productName+' – '+selected.label;
    for (const card of document.querySelectorAll('.nitro-pack-card')) {
      const active = card.id === 'nitro-' + selected.id.replace(/^mass-/, '');
      const actual=variants.find(v=>card.id==='nitro-'+v.id.replace(/^mass-/,''));
      if(actual)card.querySelector('.nitro-pack-price').textContent=money(actual.pricePaise);
      card.classList.toggle('is-selected', active);
      const link = card.querySelector('.nitro-pack-choose');
      if (active) link?.setAttribute('aria-current','true');
      else link?.removeAttribute('aria-current');
      const choice = card.querySelector('.nitro-pack-select');
      if (choice) choice.textContent = active ? 'Selected pack' : 'View this pack';
    }
    fields.whatsapp.removeAttribute('target');
    fields.whatsapp.removeAttribute('rel');
    fields.whatsapp.textContent='Buy it now';
    fields.whatsapp.href='/shop.html?open=cart';
  }

  function updateFlavors(size, variantId) {
    const available = variants.filter(v => v.size === size);
    selected = available.find(v => v.id === variantId) || available[0];
    fields.flavor.replaceChildren(...options(available, 'id', 'flavor', selected.id));
    update();
  }

  fields.size.addEventListener('change', () => updateFlavors(fields.size.value));
  fields.flavor.addEventListener('change', () => {
    selected = variants.find(v => v.id === fields.flavor.value);
    if (selected) update();
  });
  fields.minus.addEventListener('click', () => { if (quantity > 1) { quantity--; update(); } });
  fields.plus.addEventListener('click', () => { if (quantity < 99) { quantity++; update(); } });
  function addToCart(event) {
    event.preventDefault();
    if (!selected || fields.add.disabled) return;
    try {
      sessionStorage.setItem(orderKey, JSON.stringify({ id:selected.id, quantity }));
      location.assign('/shop.html?open=cart');
    } catch {
      fields.status.textContent = 'Your browser blocked the cart. Open the shop and add the item again.';
    }
  }
  fields.add.addEventListener('click',addToCart);
  fields.whatsapp.addEventListener('click',addToCart);

  async function init() {
    const response = await fetch('/api/retail/catalog', { cache:'no-store', signal:AbortSignal.timeout(8000) });
    if (!response.ok) return;
    const data = await response.json();
    const product = data.products?.find(p => p.id === root.dataset.mvnProductOrder);
    variants = (product?.variants || []).filter(v => typeof v.id === 'string' && Number.isSafeInteger(v.pricePaise) && v.pricePaise > 0).map(packInfo);
    if (!variants.length) return;
    if (typeof product.name === 'string' && product.name.trim()) productName = product.name;
    if (typeof product.brand === 'string') productBrand = product.brand;
    const pack = new URLSearchParams(location.search).get('pack');
    selected = (pack && variants.find(v => v.id === 'mass-' + pack)) || variants.find(v => v.id === root.dataset.primaryVariant) || variants[0];
    const sizes = [...new Map(variants.map(v => [v.size, v])).values()];
    fields.size.replaceChildren(...options(sizes, 'size', 'size', selected.size));
    updateFlavors(selected.size, selected.id);
    document.querySelector('[data-mvn-order-fallback]')?.setAttribute('hidden','');
    root.hidden = false;
  }
  init().catch(() => {});
})();

