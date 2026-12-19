/* MVN homepage conversion layer. Load with defer BEFORE app.js.
 * Uses the existing /api/retail/catalog and mvn:finder-add cart event.
 * No local cart, invented stock, altered product photography or checkout bypass.
 */
(() => {
  'use strict';
  if (!document.body.classList.contains('mvn-showcase-home')) return;
  const byId = id => document.getElementById(id);
  const originalHero = byId('mvn-dual-holiday') || byId('mvnEditorial');
  const originalOffers = byId('mvn-christmas-offers');
  const originalCombos = byId('unicorn-combo-offer');
  const originalBest = document.querySelector('.mvn-preview-best');
  if (!originalHero || !originalOffers || !originalCombos || !originalBest || byId('mvn-clean-home')) return;

  const END = Date.parse('2027-01-01T00:00:00+05:30');
  const active = Date.now() < END;
  const rupees = paise => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:0}).format(paise/100);
  const element = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const link = (text, href, primary=false) => {
    const a = element('a', `mvn-clean-btn mvn-clean-${primary?'primary':'secondary'}`, text);
    a.href = href; return a;
  };
  const photo = (src, alt, eager=false) => {
    const img = element('img'); img.src=src; img.alt=alt;
    img.loading=eager?'eager':'lazy'; img.decoding='async';
    if(eager) img.fetchPriority='high';
    return img;
  };
  // Preserve the original product and gift art, including the original SVG photo crops.
  const clonePhoto = node => {
    if (!node) return null;
    const copy = node.cloneNode(true);
    copy.removeAttribute('class'); copy.removeAttribute('style');
    if (copy.tagName.toLowerCase()==='img') {
      copy.loading='lazy'; copy.decoding='async'; copy.removeAttribute('fetchpriority');
    }
    if (copy.tagName.toLowerCase()==='svg' && /yellow Unicorn Pro Series shaker/i.test(copy.getAttribute('aria-label')||'')) {
      const shaker=element('span','mvn-clean-yellow-shaker');
      shaker.setAttribute('role','img');
      shaker.setAttribute('aria-label','Original yellow Unicorn Pro Series shaker');
      return shaker;
    }
    return copy;
  };
  const offerCards = [...originalOffers.querySelectorAll('.mvn-xmas-pack')];
  const comboCards = [...originalCombos.querySelectorAll('.mvn-combo-teaser-card')];
  const offerMedia = i => {
    const source = offerCards[i];
    return [clonePhoto(source?.querySelector('.mvn-xmas-jar')),
      clonePhoto(source?.querySelector('.mvn-xmas-shaker-cut'))];
  };
  const comboMedia = i => {
    const figures = [...(comboCards[i]?.querySelectorAll('.mvn-combo-photo-stage figure') || [])];
    return figures.map(figure=>clonePhoto(figure.querySelector('img,svg'))).filter(Boolean);
  };
  // NEW, distinct seasonal SKU IDs. These must be registered with the stated
  // prices, exact gift labels and allocated stock in the existing catalogue.
  // Never map a seasonal combo to a standard single-product SKU.
  const seasonal = [
    {family:'globtech-creatine',brand:'Globe-Tech Nutrition',name:'Creatine Monohydrate',pack:'400 g · Unflavored',price:169900,mrp:249900,base:'globtech-creatine-unflavored',sku:'xmas26-globtech-creatine',gift:'Free shaker × 1',giftLabel:'free shaker',media:offerMedia(0)},
    {family:'globtech-crea-pump',brand:'Globe-Tech Nutrition',name:'Crea Pump',pack:'300 g · Pineapple Charge',price:179900,mrp:299900,base:'globtech-crea-pump-pineapple',sku:'xmas26-globtech-crea-pump',gift:'Free shaker × 1',giftLabel:'free shaker',media:offerMedia(1)},
    {family:'globtech-amino',brand:'Globe-Tech Nutrition',name:'Amino Lean Edge',pack:'300 g · Tropical Guava',price:259900,mrp:399900,base:'globtech-amino-guava',sku:'xmas26-globtech-amino',gift:'Free shaker × 1',giftLabel:'free shaker',media:offerMedia(2)},
    {family:'globtech-force-1',brand:'Globe-Tech Nutrition',name:'Force 1 Pre-Workout',pack:'400 g',price:259900,mrp:419900,gift:'Free shaker × 1',giftLabel:'free shaker',media:offerMedia(3),variants:[
      {sku:'xmas26-force-pineapple',base:'globtech-force-pineapple',pack:'400 g · Pineapple Voltage',image:'/assets/globtech-f1-2-official.webp'},
      {sku:'xmas26-force-berry',base:'globtech-force-berry',pack:'400 g · Red Fusion Berry',image:'/assets/globtech-force-1-red-official.webp'}]},
    {family:'potency-whey',brand:'Unicorn Pro Series',name:'Potency Whey Combo',pack:'5 lb · Coffee · 70 servings',price:499900,base:'whey-coffee',sku:'xmas26-whey-coffee-combo',gift:'Free creatine 100 g + shaker + MB oats 50 g + MB protein bar (20 g protein)',giftLabel:'free creatine 100 g + shaker + mb oats 50 g + mb protein bar',media:comboMedia(0)},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass 3 kg Combo',pack:'Double Rich Chocolate',price:209900,mrp:429900,base:'mass-3kg',sku:'xmas26-mass-3kg-combo',gift:'Free Musclevite multivitamin + shaker',giftLabel:'free musclevite multivitamin + shaker',media:comboMedia(1)},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass 5 kg Combo',pack:'Double Rich Chocolate',price:309900,mrp:658000,base:'mass-5kg',sku:'xmas26-mass-5kg-combo',gift:'Free MB protein bar (20 g protein) + MB oats 50 g',giftLabel:'free mb protein bar + mb oats 50 g',media:comboMedia(2)}
  ];
  const root=element('div'); root.id='mvn-clean-home';
  originalHero.before(root);
  // Remove redundant artwork and legacy carousel target so it cannot reinsert extra CTAs.
  [byId('mvn-dual-holiday'),byId('mvn-force-landscape'),byId('mvn-unicorn-festive-banner'),
    byId('mvnEditorial'),document.querySelector('.mvn-home-trustline'),originalOffers,originalCombos,originalBest]
    .forEach(node=>node?.remove());

  const hero=element('section','mvn-clean-hero');
  hero.setAttribute('aria-labelledby','mvn-clean-hero-title');
  const heroCopy=element('div');
  const h1=element('h1','', 'Fuel your training.');h1.id='mvn-clean-hero-title';
  heroCopy.append(element('p','mvn-clean-eyebrow',active?'CHRISTMAS & NEW YEAR 2026':'MAX VOLUME NUTRITION'),h1,
    element('p','',active?'Shop selected festive offers and free gifts through 31 December.':'Explore sports nutrition with clear prices and pack details.'),
    link(active?'SHOP OFFERS':'SHOP THE COLLECTION',active?'#mvn-christmas-offers':'/shop.html',true));
  const heroFigure=element('figure');
  heroFigure.append(photo('/assets/sturdy-watermelon-front-card.webp','Original Unicorn Pro Series Sturdy Pre-Workout Watermelon 250 g',true),element('figcaption','','Featured range: Sturdy Pre-Workout'));
  hero.append(heroCopy,heroFigure);root.append(hero);
  // Owner-approved original artwork: one linked, uncropped responsive banner.
  const festiveLink=element('a','mvn-clean-festive-link');
  festiveLink.href='#mvn-christmas-offers';
  const festiveArt=photo('/assets/mvn-christmas-no-logo-20261218.webp','Max Volume Nutrition · Unicorn Pro Series and Glob-Tech · Christmas Crazy Deals · Limited-time offers end 31 December · Shop the deals',true);
  festiveArt.width=1536;festiveArt.height=1024;
  festiveLink.append(festiveArt);
  const restoreHero=()=>{festiveLink.remove();hero.classList.remove('mvn-clean-festive');heroCopy.hidden=false;heroFigure.hidden=false;hero.setAttribute('aria-labelledby','mvn-clean-hero-title');hero.removeAttribute('aria-label');};
  if(active){
    hero.classList.add('mvn-clean-festive');
    heroCopy.hidden=true;heroFigure.hidden=true;
    hero.removeAttribute('aria-labelledby');
    hero.setAttribute('aria-label','Christmas Crazy Deals');
    festiveArt.addEventListener('error',restoreHero,{once:true});
    hero.append(festiveLink);
  }
  const trust=element('nav','mvn-clean-trust');trust.setAttribute('aria-label','Shop with confidence');
  for(const [label,href] of [['Unicorn distributor certificate','/certificate.html'],['Globe-Tech distributor certificate','/globtech-certificate.html'],['Order support','/support.html']]){
    const a=element('a','',label);a.href=href;trust.append(a);
  }
  root.append(trust);
  const section = (id,title,description,viewAll,combos=false) => {
    const s=element('section','mvn-clean-section');s.id=id;
    const heading=element('div','mvn-clean-section-head');const text=element('div');
    const h=element('h2','',title);h.id=id+'-title';s.setAttribute('aria-labelledby',h.id);
    text.append(h,element('p','',description));heading.append(text);
    if(viewAll) heading.append(link('VIEW ALL',viewAll));
    const grid=element('div','mvn-clean-grid'+(combos?' mvn-clean-combos':''));
    s.append(heading,grid);root.append(s);return {s,grid};
  };

  let catalog=[];
  const records = new Map();
  const getCatalog = async () => {
    const response=await fetch('/api/retail/catalog',{cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('Unable to verify the current catalogue.');
    const data=await response.json();
    if(data.tier!=='retail'||!Array.isArray(data.products))throw Error('Retail catalogue not available.');
    return data.products;
  };
  const indexCatalog = products => {
    catalog=products;records.clear();
    for(const p of catalog)for(const v of p.variants||[])records.set(v.id,{p,v});
  };
  const norm = s => String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
  const validPrice = value => Number.isSafeInteger(value)&&value>0;
  const cardRefreshers=[];
  function selectedRecord(item,selected) {
    const hit=records.get(selected.sku);
    if(!hit||!validPrice(hit.v.pricePaise))return null;
    if(item.gift){
      if(Date.now()>=END||hit.v.pricePaise!==item.price||!norm(hit.v.label).includes(norm(item.giftLabel)))return null;
    }
    return hit;
  }
  function drawCard(item,grid){
    const card=element('article','mvn-clean-card');
    const media=element('div','mvn-clean-media');
    if(item.gift) card.classList.add('mvn-clean-offer-card');
    if(item.sku==='xmas26-mass-3kg-combo') card.classList.add('mvn-clean-mass-3kg');
    const [main,...gifts]=(item.media||[]).filter(Boolean);
    if(main){main.classList.add('mvn-clean-main');media.append(main);}
    media.dataset.giftCount=String(gifts.length);
    if(gifts.length===1){gifts[0].classList.add('mvn-clean-gift-photo');media.append(gifts[0]);}
    else if(gifts.length){const group=element('div','mvn-clean-gift-group');group.append(...gifts);media.append(group);}
    const body=element('div','mvn-clean-card-body');
    const name=element('h3','mvn-clean-name',item.name);
    const pack=element('p','mvn-clean-pack',item.pack);
    body.append(element('span','mvn-clean-brand',item.brand),name,pack);
    const options=item.variants||[{sku:item.sku,base:item.base,pack:item.pack}];
    let current=options[0];
    let select=null;
    if(options.length>1){
      select=element('select','mvn-clean-variant');select.setAttribute('aria-label',item.name+' flavour / pack');
      for(const option of options){const o=element('option','',option.pack);o.value=option.sku;select.append(o);}
      body.append(select);
    }
    const priceBox=element('div','mvn-clean-pricing');
    const giftsText=element('div','mvn-clean-gift',item.gift||'');
    if(!item.gift) giftsText.setAttribute('aria-hidden','true');
    const button=element('button','mvn-clean-btn mvn-clean-primary','ADD TO CART');button.type='button';button.disabled=true;
    const availability=link('CHECK AVAILABILITY','/support.html');availability.hidden=true;
    const status=element('p','mvn-clean-status','Checking price and stock…');status.setAttribute('role','status');
    body.append(priceBox,giftsText,button,availability,status);card.append(media,body);grid.append(card);
    let ready=false;
    const setStatus=(message,error=false)=>{status.textContent=message;status.hidden=!message;status.dataset.error=String(error);};
    const update=()=>{
      if(select){current=options.find(v=>v.sku===select.value)||options[0];pack.textContent=current.pack;}
      if(current.image&&main?.tagName.toLowerCase()==='img'){main.removeAttribute('srcset');main.src=current.image;main.alt=item.name+' · '+current.pack;}
      const hit=selectedRecord(item,current);
      const price=item.gift?item.price:hit?.v.pricePaise;
      // Only display a verified catalogue MRP for the exact whey pack.
      const mrp=item.gift?(item.mrp ?? records.get(current.base)?.v.mrpPaise):hit?.v.mrpPaise;
      priceBox.replaceChildren();
      const row=element('div','mvn-clean-price-row');
      row.append(element('strong','',validPrice(price)?rupees(price):'Price to confirm'));
      if(validPrice(price)&&validPrice(mrp)&&mrp>price)row.append(element('del','',(item.family==='potency-whey'?'Whey MRP ':'MRP ')+rupees(mrp)));
      priceBox.append(row);
      const saving=element('div','mvn-clean-savings');
      if(validPrice(price)&&validPrice(mrp)&&mrp>price){
        saving.append(element('span','mvn-clean-off',Math.floor((mrp-price)*100/mrp)+'% OFF'),element('span','mvn-clean-save','Save '+rupees(mrp-price)));
      }
      if(saving.childElementCount)priceBox.append(saving);
      const canBuy=!!hit&&Number.isSafeInteger(hit.v.stock)&&hit.v.stock>0;
      button.hidden=ready&&!canBuy&&hit?.v.stock!==0;
      availability.hidden=!button.hidden;
      button.disabled=!canBuy;
      button.textContent=ready&&hit?.v.stock===0?'OUT OF STOCK':'ADD TO CART';
      if(!ready)setStatus('Checking price and stock…');
      else if(canBuy)setStatus('');
      else if(hit?.v.stock===0)setStatus('Currently out of stock.');
      else setStatus(item.gift?'Offer stock pending confirmation.':'Current availability needs confirmation.');
    };
    if(select)select.addEventListener('change',update);
    button.addEventListener('click',async()=>{
      const initial=selectedRecord(item,current);
      if(!initial)return;
      const wanted=current.sku;
      button.disabled=true;if(select)select.disabled=true;setStatus('Verifying your selection…');
      let completed=false;
      try{
        indexCatalog(await getCatalog());
        const fresh=selectedRecord(item,current);
        if(!fresh||!(fresh.v.stock>0)||fresh.v.pricePaise!==initial.v.pricePaise)throw Error('Price or availability changed. Please review the card.');
        // Existing app.js listener validates again, updates mvn-cart-v2, and opens its drawer.
        // A completion timeout prevents a stuck UI if the original listener was removed.
        const message=await new Promise(resolve=>{
          const timeout=setTimeout(()=>resolve('Cart could not be confirmed. Check your cart before trying again.'),20000);
          document.dispatchEvent(new CustomEvent('mvn:finder-add',{detail:{variantId:wanted,pricePaise:fresh.v.pricePaise,complete:error=>{clearTimeout(timeout);resolve(error||'');}}}));
        });
        completed=!message;
        if(message)throw Error(message);
      }catch(error){
        if(select)select.disabled=false;update();setStatus(error.message||'Could not add the pack.',true);return;
      }
      if(select)select.disabled=false;update();if(completed)setStatus('Added to cart.');
    });
    cardRefreshers.push(()=>{ready=true;update();});update();
  }
  if(active){
    const offers=section('mvn-christmas-offers','Christmas offers','Globe-Tech · Free shaker with each eligible offer · Ends 31 December 2026');
    seasonal.slice(0,4).forEach(item=>drawCard(item,offers.grid));
    offers.s.append(element('p','mvn-clean-terms','Retail offers only. Product and gift availability must be confirmed before payment.'));
    const combos=section('unicorn-combo-offer','Christmas combo offers','Unicorn Pro Series · Free gifts included · Ends 31 December 2026',null,true);
    seasonal.slice(4).forEach(item=>drawCard(item,combos.grid));
  }
  const best=section('mvnBestSellersClean','Best sellers','Explore more of the MVN collection.','/shop.html');
  const regularPhoto = (p,v) => {
    const value=({'whey-coffee':'assets/mvn-owner-potency-whey-coffee-5lb.webp','musclevite-pack':'assets/mvn-owner-musclevite-60-tabs.webp'})[v.id]||v.image||p.image;
    if(typeof value!=='string'||!/^\/?assets\/[a-z0-9_.\/-]+$/i.test(value)||value.includes('..'))return null;
    return photo(value.startsWith('/')?value:'/'+value,p.name+' · '+v.label);
  };
  const renderBest=()=>{
    const excluded=new Set(active?['potency-whey','nitro-mass','globtech-creatine','globtech-crea-pump','globtech-amino','globtech-force-1','sturdy-pre']:['sturdy-pre']);
    const excludedNames=new Set(active?['potency whey','nitro mass','nitro mass gainer','creatine monohydrate','crea pump','amino lean edge','force 1 pre-workout','sturdy pre-workout']:['sturdy pre-workout']);
    const seen=new Set();
    for(const p of catalog){
      if(excluded.has(p.id)||excludedNames.has(norm(p.name))||p.id.startsWith('xmas26-')||/combo|christmas/i.test(p.name))continue;
      if(seen.has(norm(p.name)))continue;
      const variants=(p.variants||[]).filter(v=>!v.id.startsWith('xmas26-')&&validPrice(v.pricePaise));
      const v=variants.find(v=>v.stock>0&&regularPhoto(p,v))||variants.find(v=>regularPhoto(p,v));
      if(!v)continue;
      seen.add(norm(p.name));
      drawCard({brand:p.brand||'Max Volume Nutrition',name:p.name,pack:v.label,sku:v.id,media:[regularPhoto(p,v)],variants:[v,...variants.filter(other=>other.id!==v.id)].filter(v=>regularPhoto(p,v)).map(v=>({sku:v.id,pack:v.label,image:regularPhoto(p,v).getAttribute('src')}))},best.grid);
      if(seen.size===4)break;
    }
    if(!seen.size){
      best.grid.append(element('p','mvn-clean-terms','More packs are available in the collection.'));
      best.grid.append(link('VIEW COLLECTION','/shop.html'));
    }
  };
  getCatalog().then(products=>{indexCatalog(products);renderBest();cardRefreshers.forEach(refresh=>refresh());})
    .catch(()=>{cardRefreshers.forEach(refresh=>refresh());best.grid.append(link('VIEW COLLECTION','/shop.html'));});

  // Keep one customer-facing WhatsApp support link, not a purchase shortcut.
  // The existing cart checkout still uses WhatsApp for order confirmation.
  for(const a of document.querySelectorAll('footer a[href^="https://wa.me/"]')){
    a.href='/support.html';a.textContent='Order support';
  }
  const floating=element('a');floating.id='mvn-support-float';floating.href='https://wa.me/917708830513?text='+encodeURIComponent('Hi Max Volume Nutrition, I need help with an order.');
  floating.target='_blank';floating.rel='noopener noreferrer';floating.setAttribute('aria-label','WhatsApp customer support');
  const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(ns,'path');path.setAttribute('fill','currentColor');path.setAttribute('d','M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 1.9a8.1 8.1 0 1 1-4.5 14.8l-.3-.2-2.7.7.7-2.6-.2-.4A8.1 8.1 0 0 1 12 3.9Zm-3.3 4c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.8 2.2.9 2.6.7 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3-1.7-.8c-.3-.1-.5-.2-.7.2l-.8 1c-.1.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.5-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.6l-.8-1.7Z');svg.append(path);floating.append(svg);document.body.append(floating);
  // Re-evaluate expiration if a visitor leaves the page open over midnight.
  if(active){const delay=END-Date.now();if(delay>0&&delay<2147483647)setTimeout(()=>{byId('mvn-christmas-offers')?.remove();byId('unicorn-combo-offer')?.remove();heroCopy.querySelector('.mvn-clean-eyebrow').textContent='MAX VOLUME NUTRITION';heroCopy.querySelector('p:not(.mvn-clean-eyebrow)').textContent='Explore sports nutrition with clear prices and pack details.';restoreHero();const cta=heroCopy.querySelector('a');cta.href='/shop.html';cta.textContent='SHOP THE COLLECTION';},delay+1000);}
})();
