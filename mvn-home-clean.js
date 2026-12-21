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
  // Display exact owner-approved images; cart gift records and prices stay server-owned.
  const imagePath = value => typeof value==='string' && /^\/?assets\/[a-z0-9_.\/-]+$/i.test(value) && !value.includes('..') ? '/'+value.replace(/^\//,'') : null;
  const ownerGift = (name,src) => ({name,src});
  const shaker=ownerGift('Shaker','/assets/mvn-globtech-owner-shaker-hd-300.webp');
  const oats=ownerGift('MB Oats 50 g','/assets/mvn-owner-mb-oats-50g.webp');
  const massOats=ownerGift('MB Oats 50 g','/assets/mvn-mb-oats-50g-cutout-300.webp');
  const bar=ownerGift('MB Protein Bar · 20 g protein','/assets/mvn-mb-protein-bar-cutout-300.webp');
  const multi=ownerGift('Musclevite Multivitamin','/assets/musclevite-front-20261116.webp');
  const creatineGift=ownerGift('Unicorn Pro Creatine 100 g','/assets/mvn-owner-pro-creatine-blueberry-100g.png');
  const combos=[
    {family:'potency-whey',brand:'Unicorn Pro Series',name:'Potency Whey Combo',pack:'5 lb · Coffee · 70 servings',sku:'xmas26-whey-coffee-combo',base:'whey-coffee',image:'/assets/mvn-owner-potency-whey-coffee-5lb.webp',gift:[creatineGift,shaker,oats,bar],mrp:859900},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass Gainer 3 kg Combo',pack:'3 kg · Double Rich Chocolate',sku:'xmas26-mass-3kg-combo',image:'/assets/unicorn-pro-series-nitro-mass-3kg-double-rich-chocolate-cutout.webp',gift:[multi,shaker,massOats,bar]},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass Gainer 5 kg Combo',pack:'5 kg · Double Rich Chocolate',sku:'xmas26-mass-5kg-combo',image:'/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp',gift:[multi,shaker,massOats,bar]}
  ];
  const globtech=[
    {family:'globtech-creatine',name:'Creatine Monohydrate',pack:'400 g · Unflavored',sku:'xmas26-globtech-creatine',image:'/assets/globtech-creatine-monohydrate-official.webp',gift:[shaker]},
    {family:'globtech-crea-pump',name:'Crea Pump',pack:'300 g · Pineapple Charge',sku:'xmas26-globtech-crea-pump',image:'/assets/globtech-crea-pump-official.webp',gift:[shaker,oats,bar]},
    {family:'globtech-amino',name:'Amino Lean Edge',pack:'300 g · Tropical Guava',sku:'xmas26-globtech-amino',image:'/assets/globtech-amino-lean-edge-official.webp',gift:[shaker,oats,bar]},
    {family:'globtech-force-1',name:'Force 1 Pineapple Voltage',pack:'400 g · Pineapple Voltage',sku:'xmas26-force-pineapple',image:'/assets/globtech-f1-2-official.webp',gift:[shaker,oats,bar]},
    {family:'globtech-force-1',name:'Force 1 Red Fusion Berry',pack:'400 g · Red Fusion Berry',sku:'xmas26-force-berry',image:'/assets/globtech-force-1-red-official.webp',gift:[shaker,oats,bar]}
  ].map(item=>({...item,brand:'Globe-Tech Nutrition'}));
  const root=element('div'); root.id='mvn-clean-home';
  originalHero.before(root);
  // Remove obsolete banner, carousel, category and teaser nodes, never the cart drawer.
  [byId('mvn-dual-holiday'),byId('mvn-force-landscape'),byId('mvn-unicorn-festive-banner'),
    byId('mvnEditorial'),document.querySelector('.mvn-home-trustline'),originalOffers,originalCombos,originalBest,
    document.querySelector('.mvn-category-home'),document.querySelector('.mvn-goal-section'),
    document.querySelector('.mvn-home-stack'),document.querySelector('.mvn-home-brands')]
    .forEach(node=>node?.remove());

  const whatsapp = message => 'https://wa.me/917708830513?text='+encodeURIComponent(message);
  const waLink = (label,message) => {const a=link(label,whatsapp(message));a.target='_blank';a.rel='noopener noreferrer';return a;};
  const hero=element('section','mvn-clean-hero');
  hero.setAttribute('aria-labelledby','mvn-clean-hero-title');
  const heroCopy=element('div');
  const h1=element('h1','',active?'CHRISTMAS & NEW YEAR SPECIAL':'Fuel your training.');h1.id='mvn-clean-hero-title';
  const heroText=element('p','',active?'Authentic supplements + up to 4 FREE GIFTS · Valid through 31 Dec 2026':'Explore authentic supplements, current prices and pack details.');
  const heroActions=element('div','mvn-hero-actions');
  const heroShop=link(active?'SHOP FESTIVE COMBOS':'SHOP THE COLLECTION',active?'#christmas-combos':'#full-collection',true);
  heroActions.append(heroShop,waLink('WHATSAPP NOW','Hi Max Volume Nutrition, I would like to enquire about '+(active?'your Christmas & New Year offers.':'your supplements.')));
  heroCopy.append(h1,heroText,heroActions);
  const heroFigure=element('figure','mvn-hero-pack');
  heroFigure.append(photo('/assets/mvn-owner-potency-whey-coffee-5lb.webp','Unicorn Pro Series Potency Whey 5 lb Coffee',true));
  hero.append(heroCopy,heroFigure);root.append(hero);
  if(active)hero.classList.add('mvn-clean-seasonal');

  const categorySection=element('section','mvn-clean-section mvn-visual-categories');
  categorySection.id='shop-by-category';categorySection.setAttribute('aria-labelledby','mvn-category-title');
  const categoryHeading=element('h2','','SHOP BY GOAL / CATEGORY');categoryHeading.id='mvn-category-title';
  const categoryGrid=element('div','mvn-category-tiles');
  const categories=[
    ['whey','Whey Protein','/assets/mvn-owner-potency-whey-coffee-5lb.webp'],
    ['mass','Mass Gainers','/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp'],
    ['creatine','Creatine','/assets/globtech-creatine-monohydrate-official.webp'],
    ['pre','Pre-Workout','/assets/globtech-crea-pump-official.webp']
  ];
  for(const [key,label,src] of categories){
    const tile=element('a','mvn-category-tile');
    tile.href='/shop.html?cat='+key;tile.dataset.category=key;
    tile.append(photo(src,label),element('span','',label));
    categoryGrid.append(tile);
  }
  categorySection.append(categoryHeading,categoryGrid);root.append(categorySection);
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
      if(Date.now()>=END||!hit.v.id.startsWith('xmas26-')||!Array.isArray(hit.v.gifts)||hit.v.gifts.length!==item.gift.length)return null;
    }
    return hit;
  }
  function drawCard(item,grid){
    const card=element('article','mvn-clean-card');
    const media=element('div','mvn-clean-media');
    if(item.gift) card.classList.add('mvn-clean-offer-card');
    let main=null;
    const drawMain = (src, label) => {
      main=src?photo(src,label):element('div','mvn-pack-pending','Pack photograph unavailable');
      main.classList.add('mvn-clean-main');
      main.setAttribute('aria-label',label);
      if(src){const currentImage=main;main.addEventListener('error',()=>{if(main!==currentImage)return;const fallback=element('div','mvn-clean-main mvn-pack-pending','Pack photograph unavailable');currentImage.replaceWith(fallback);main=fallback;},{once:true});}
      media.replaceChildren(main);
    };
    drawMain(imagePath(item.image),item.name+' · '+item.pack);
    const body=element('div','mvn-clean-card-body');
    const name=element('h3','mvn-clean-name',item.name);
    const pack=element('p','mvn-clean-pack',item.pack);
    body.append(element('span','mvn-clean-brand',item.brand),name,pack);
    const options=item.variants||[{sku:item.sku,base:item.base,pack:item.pack,image:item.image}];
    let current=options[0];
    let select=null;
    if(options.length>1){
      select=element('select','mvn-clean-variant');select.setAttribute('aria-label',item.name+' flavour / pack');
      for(const option of options){const o=element('option','',option.pack);o.value=option.sku;select.append(o);}
      body.append(select);
    }
    const priceBox=element('div','mvn-clean-pricing');
    const giftsText=element('div','mvn-clean-gift','');
    if(!item.gift) giftsText.setAttribute('aria-hidden','true');
    const button=element('button','mvn-clean-btn mvn-clean-primary','ADD TO CART');button.type='button';button.disabled=true;
    const availability=waLink('WHATSAPP NOW','Hi Max Volume Nutrition, I would like to enquire about '+item.name+' '+item.pack+'.');
    availability.classList.add('mvn-card-whatsapp');
    const status=element('p','mvn-clean-status','Checking price and stock…');status.setAttribute('role','status');
    body.append(priceBox,giftsText,button,availability,status);card.append(media,body);grid.append(card);
    let ready=false;
    const setStatus=(message,error=false)=>{status.textContent=message;status.hidden=!message;status.dataset.error=String(error);};
    const update=()=>{
      if(select){current=options.find(v=>v.sku===select.value)||options[0];pack.textContent=current.pack;}
      drawMain(imagePath(current.image),item.name+' · '+current.pack);
      body.querySelector('.mvn-clean-gift-group')?.remove();
      const hit=selectedRecord(item,current);
      if(item.gift&&hit){
        const group=element('div','mvn-clean-gift-group');
        // These are the owner's requested homepage images, not modifications to the order SKU.
        for(const g of item.gift){
          const figure=element('figure');
          const image=photo(g.src,g.name);
          image.addEventListener('error',()=>image.remove(),{once:true});
          figure.append(image,element('figcaption','',g.name));group.append(figure);
        }
        group.dataset.giftCount=String(item.gift.length);
        group.append(element('div','mvn-gift-heading','INCLUDED FREE · '+item.gift.length+' GIFT'+(item.gift.length===1?'':'S')));
        group.prepend(group.lastElementChild);
        body.insertBefore(group,button);
        card.dataset.giftCount=String(item.gift.length);
      }
      const price=hit?.v.pricePaise;
      // Whey bundle MRP is the exact same 5 lb Coffee base pack MRP, verified live.
      const baseMrp=item.base?records.get(item.base)?.v.mrpPaise:null;
      const mrp=hit?.v.mrpPaise ?? (item.mrp===baseMrp?baseMrp:null);
      priceBox.replaceChildren();
      const row=element('div','mvn-clean-price-row');
      row.append(element('strong','',validPrice(price)?rupees(price):'Price to confirm'));
      if(validPrice(price)&&validPrice(mrp)&&mrp>price)row.append(element('del','',(item.family==='potency-whey'?'Whey MRP ':'MRP ')+rupees(mrp)));
      priceBox.append(row);
      const saving=element('div','mvn-clean-savings');
      if(validPrice(price)&&validPrice(mrp)&&mrp>price){
        saving.append(element('span','mvn-clean-off',Math.round((mrp-price)*100/mrp)+'% OFF'),element('span','mvn-clean-save','Save '+rupees(mrp-price)));
      }
      if(saving.childElementCount)priceBox.append(saving);
      giftsText.hidden=true;
      const canBuy=!!hit&&(hit.v.stock===null||hit.v.stock>0);
      button.hidden=false;
      availability.href=whatsapp('Hi Max Volume Nutrition, I would like to enquire about '+item.name+' · '+current.pack+(validPrice(price)?' · '+rupees(price):'')+'.');
      button.disabled=!canBuy;
      button.textContent=ready&&hit?.v.stock===0?'OUT OF STOCK':'ADD TO CART';
      if(!ready)setStatus('Checking price and stock…');
      else if(canBuy)setStatus(hit.v.stock===null?'Stock and included gifts confirmed before acceptance.':'In stock');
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
        if(!fresh||fresh.v.stock===0||fresh.v.pricePaise!==initial.v.pricePaise)throw Error('Price or availability changed. Please review the card.');
        // Existing app.js listener validates again, updates mvn-cart-v2, and opens its drawer.
        // A completion timeout prevents a stuck UI if the original listener was removed.
        const message=await new Promise(resolve=>{
          const timeout=setTimeout(()=>resolve('Cart could not be confirmed. Check your cart before trying again.'),20000);
          document.dispatchEvent(new CustomEvent('mvn:finder-add',{detail:{variantId:wanted,pricePaise:fresh.v.pricePaise,allowUnknown:true,complete:error=>{clearTimeout(timeout);resolve(error||'');}}}));
        });
        completed=!message;
        if(message)throw Error(message);
      }catch(error){
        if(select)select.disabled=false;update();setStatus(error.message||'Could not add the pack.',true);return;
      }
      if(select)select.disabled=false;update();if(completed)setStatus('Added to cart.');
    });
    const refresh=()=>{ready=true;update();};cardRefreshers.push(refresh);update();return {card,refresh};
  }
  if(active){
    const comboSection=section('christmas-combos','FEATURED CHRISTMAS COMBO STACKS','Four included gifts with every Unicorn combo. Valid through 31 Dec 2026.','/shop.html?brand=unicorn',true);
    for(const item of combos)drawCard(item,comboSection.grid);
    const campaign=section('mvn-christmas-offers','GLOBE-TECH NUTRITION · CANADIAN IMPORT OFFERS','Authentic Canadian imports · Festive savings through 31 Dec 2026.','/shop.html?brand=globtech');
    for(const item of globtech)drawCard(item,campaign.grid);
  }
  const collection=section('full-collection','SHOP THE FULL COLLECTION','Browse regular catalogue packs by category, brand or name.','/shop.html');
  const filterBar=element('div','mvn-collection-filters');
  const makeFilter=(label,options)=>{
    const field=element('label');field.append(element('span','',label));
    const select=element('select');
    for(const [value,text] of options){const option=element('option','',text);option.value=value;select.append(option);}
    field.append(select);filterBar.append(field);return select;
  };
  const categoryFilter=makeFilter('Category',[['all','All categories'],...categories.map(([key,label])=>[key,label]),['amino','Amino acids'],['vitamins','Vitamins']]);
  const brandFilter=makeFilter('Brand',[['all','All brands'],['unicorn','Unicorn Pro Series'],['globtech','Globe-Tech Nutrition']]);
  const queryLabel=element('label');queryLabel.append(element('span','','Search'));
  const query=element('input');query.type='search';query.placeholder='Search supplements';queryLabel.append(query);filterBar.append(queryLabel);
  const count=element('p','mvn-collection-count','Loading current catalogue…');count.setAttribute('role','status');
  collection.grid.before(filterBar,count);
  const regularCards=[];
  function categoryOf(p){
    const cat=norm(p.category);
    if(cat==='protein'||cat==='whey')return 'whey';
    if(cat.includes('mass'))return 'mass';
    if(cat==='pre'||cat.includes('pre-workout'))return 'pre';
    return cat;
  }
  const regularImage=(p,v)=>imagePath(({'whey-coffee':'assets/mvn-owner-potency-whey-coffee-5lb.webp','musclevite-pack':'assets/mvn-owner-musclevite-60-tabs.webp'})[v.id]||v.image);
  function applyFilters(){
    let shown=0;
    for(const {product,card} of regularCards){
      const brand=norm(product.brand).includes('globe')?'globtech':'unicorn';
      const matches=(categoryFilter.value==='all'||categoryOf(product)===categoryFilter.value)&&(brandFilter.value==='all'||brand===brandFilter.value)&&norm([product.name,product.brand,...product.variants.map(v=>v.label)].join(' ')).includes(norm(query.value));
      card.hidden=!matches;if(matches)shown++;
    }
    count.textContent=shown+' product'+(shown===1?'':'s')+' found';
  }
  for(const input of [categoryFilter,brandFilter,query])input.addEventListener(input===query?'input':'change',applyFilters);
  for(const tile of categoryGrid.querySelectorAll('a'))tile.addEventListener('click',event=>{
    if(!regularCards.length||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();categoryFilter.value=tile.dataset.category;brandFilter.value='all';query.value='';applyFilters();collection.s.scrollIntoView({behavior:'smooth',block:'start'});categoryFilter.focus({preventScroll:true});
  });
  const renderCollection=()=>{
    for(const p of catalog){
      if(p.id.startsWith('xmas26-'))continue;
      const variants=(p.variants||[]).filter(v=>!v.id.startsWith('xmas26-')&&validPrice(v.pricePaise));
      if(!variants.length)continue;
      const v=variants.find(v=>v.stock>0&&regularImage(p,v))||variants.find(v=>regularImage(p,v))||variants[0];
      const result=drawCard({brand:p.brand||'Max Volume Nutrition',name:p.name,pack:v.label,sku:v.id,image:regularImage(p,v),variants:[v,...variants.filter(other=>other.id!==v.id)].map(v=>({sku:v.id,pack:v.label,image:regularImage(p,v)}))},collection.grid);
      regularCards.push({product:p,card:result.card});
    }
    applyFilters();
  };
  getCatalog().then(products=>{indexCatalog(products);renderCollection();cardRefreshers.forEach(refresh=>refresh());})
    .catch(()=>{cardRefreshers.forEach(refresh=>refresh());count.textContent='Live catalogue unavailable. Please try the shop.';collection.grid.append(link('VIEW COLLECTION','/shop.html'));});

  // Keep existing educational and certificate/support content in the requested order.
  const education=document.querySelector('.mvn-learn-home');
  if(education)root.append(education);
  const certificates=document.querySelector('.mvn-shop-guide');
  if(certificates)root.append(certificates);
  const reviews=byId('mvnHomeReviews');
  if(reviews){
    root.append(reviews);reviews.hidden=false;
    const reviewGrid=reviews.querySelector('.mvn-home-review-grid');
    const reviewStatus=element('p','','Read verified customer reviews or leave a review after purchase.');
    const reviewLink=link('VIEW REVIEWS','/reviews.html');
    reviews.append(reviewStatus,reviewLink);
    Promise.allSettled(['potency-whey','nitro-mass','sturdy-pre','globtech-creatine'].map(async id=>{
      const response=await fetch('/api/reviews?productId='+encodeURIComponent(id),{signal:AbortSignal.timeout(5000)});
      if(!response.ok)return null;
      const data=await response.json();
      return data.reviews?.find(r=>r.verifiedPurchase&&r.body);
    })).then(results=>{
      for(const result of results){
        if(result.status!=='fulfilled'||!result.value)continue;
        const r=result.value;
        const article=element('article');article.append(element('blockquote','',r.body.slice(0,240)),element('p','','★ '+r.rating+' / 5 · '+r.author+' · Verified purchase'));reviewGrid.append(article);
      }
    });
  }

  // Keep one customer-facing WhatsApp support link, not a purchase shortcut.
  // The existing cart checkout still uses WhatsApp for order confirmation.
  for(const a of document.querySelectorAll('footer a[href^="https://wa.me/"]')){
    a.href='/support.html';a.textContent='Order support';
  }
  const floating=element('a');floating.id='mvn-support-float';floating.href='https://wa.me/917708830513?text='+encodeURIComponent('Hi Max Volume Nutrition, I need help with an order.');
  floating.target='_blank';floating.rel='noopener noreferrer';floating.setAttribute('aria-label','WhatsApp customer support');
  const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(ns,'path');path.setAttribute('fill','currentColor');path.setAttribute('d','M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 1.9a8.1 8.1 0 1 1-4.5 14.8l-.3-.2-2.7.7.7-2.6-.2-.4A8.1 8.1 0 0 1 12 3.9Zm-3.3 4c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.8 2.2.9 2.6.7 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3-1.7-.8c-.3-.1-.5-.2-.7.2l-.8 1c-.1.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.5-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.6l-.8-1.7Z');svg.append(path);floating.append(svg);document.body.append(floating);
  // Stop festive sales at midnight IST, including already-open tabs.
  if(active){const delay=END-Date.now();if(delay>0&&delay<2147483647)setTimeout(()=>{
    byId('christmas-combos')?.remove();byId('mvn-christmas-offers')?.remove();
    hero.classList.remove('mvn-clean-seasonal');h1.textContent='Fuel your training.';
    heroText.textContent='Explore authentic supplements, current prices and pack details.';
    heroShop.textContent='SHOP THE COLLECTION';heroShop.href='#full-collection';
    heroActions.lastElementChild.href=whatsapp('Hi Max Volume Nutrition, I would like to enquire about your supplements.');
  },delay+1000);}
})();
