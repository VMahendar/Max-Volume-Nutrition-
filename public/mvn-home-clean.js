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
  const updateNav = () => {for(const a of document.querySelectorAll('.mvn-festive-combo-link,.mvn-emblem-panel a[href="/#christmas-combos"]')){a.href=active?'#christmas-combos':'/shop';if(!active)a.textContent='Shop offers';}};updateNav();
  const mobileMenu=document.querySelector('.mvn-festive-mobile-nav');
  if(mobileMenu)for(const a of mobileMenu.querySelectorAll('a'))a.addEventListener('click',()=>{mobileMenu.open=false;});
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
  const shaker=ownerGift('Glob-Tech Shaker','/assets/mvn-globtech-owner-shaker-hd-300.webp');
  const unicornShaker=ownerGift('Unicorn Shaker','/assets/unicorn-pro-series-shakers-cutout.png');
  const oats=ownerGift('MB Oats 50 g','/assets/mvn-owner-mb-oats-50g.webp');
  const massOats=ownerGift('MB Oats 50 g','/assets/mvn-mb-oats-50g-cutout-300.webp');
  const bar=ownerGift('MB Protein Bar · 20 g protein','/assets/mvn-mb-protein-bar-cutout-300.webp');
  const multi=ownerGift('Musclevite Multivitamin','/assets/mvn-owner-musclevite-60-tabs.webp');
  const creatineGift=ownerGift('Unicorn Pro Creatine 100 g','/assets/mvn-owner-pro-creatine-blueberry-100g.png');
  const combos=[
    {family:'potency-whey',brand:'Unicorn Pro Series',name:'Potency Whey Combo',pack:'5 lb · Coffee · 70 servings',sku:'xmas26-whey-coffee-combo',base:'whey-coffee',image:'/assets/mvn-owner-potency-whey-coffee-5lb.webp',gift:[creatineGift,unicornShaker,oats,bar],mrp:859900},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass Gainer 3 kg Combo',pack:'3 kg · Double Rich Chocolate',sku:'xmas26-mass-3kg-combo',image:'/assets/unicorn-pro-series-nitro-mass-3kg-double-rich-chocolate-cutout.webp',gift:[multi,unicornShaker,massOats,bar]},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass Gainer 5 kg Combo',pack:'5 kg · Double Rich Chocolate',sku:'xmas26-mass-5kg-combo',image:'/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp',gift:[multi,unicornShaker,massOats,bar]}
  ];
  const globtech=[
    {family:'globtech-creatine',name:'Creatine Monohydrate',pack:'400 g · Unflavored',sku:'xmas26-globtech-creatine',image:'/assets/globtech-creatine-monohydrate-official.webp',gift:[shaker]},
    {family:'globtech-crea-pump',name:'Crea Pump',pack:'300 g · Pineapple Charge',sku:'xmas26-globtech-crea-pump',image:'/assets/globtech-crea-pump-official.webp',gift:[shaker,oats,bar]},
    {family:'globtech-amino',name:'Amino Lean Edge',pack:'300 g · Tropical Guava',sku:'xmas26-globtech-amino',image:'/assets/globtech-amino-lean-edge-official.webp',gift:[shaker,oats,bar]},
    {family:'globtech-force-1',name:'Force 1 Pineapple Voltage',pack:'400 g · Pineapple Voltage',sku:'xmas26-force-pineapple',image:'/assets/globtech-f1-2-official.webp',gift:[shaker,oats,bar]},
    {family:'globtech-force-1',name:'Force 1 Red Fusion Berry',pack:'400 g · Red Fusion Berry',sku:'xmas26-force-berry',image:'/assets/globtech-force-1-red-official.webp',gift:[shaker,oats,bar]}
  ].map(item=>({...item,brand:'Globe-Tech Nutrition'}));
  const finderTrigger=document.querySelector('[data-mvn-finder-start]');
  const stackTrigger=byId('mvnOpenCollection');
  const root=element('div'); root.id='mvn-clean-home';
  originalHero.before(root);
  // Remove obsolete banner, carousel, category and teaser nodes, never the cart drawer.
  [byId('mvn-dual-holiday'),byId('mvn-force-landscape'),byId('mvn-unicorn-festive-banner'),
    byId('mvnEditorial'),document.querySelector('.mvn-home-trustline'),originalOffers,originalCombos,originalBest,
    document.querySelector('.mvn-category-home'),document.querySelector('.mvn-goal-section'),
    document.querySelector('.mvn-home-stack'),document.querySelector('.mvn-home-brands'),
    document.querySelector('.mvn-learn-home'),byId('mvnHomeReviews'),byId('mvn-static-festive')]
    .forEach(node=>node?.remove());

  const whatsapp = message => 'https://wa.me/917708830513?text='+encodeURIComponent(message);
  const waLink = (label,message) => {const a=link(label,whatsapp(message));a.target='_blank';a.rel='noopener noreferrer';return a;};
  const hero=element('section','mvn-clean-hero mvn-hero-four');
  hero.setAttribute('aria-labelledby','mvn-clean-hero-title');
  const heroCopy=element('div','mvn-hero-copy');
  const h1=element('h1','',active?'CHRISTMAS & NEW YEAR SPECIAL':'FUEL YOUR TRAINING.');h1.id='mvn-clean-hero-title';
  const heroText=element('p','',active?'Authentic supplements + up to 4 FREE GIFTS · Valid through 31 Dec 2026':'Authentic supplements from Unicorn Pro Series and Glob-Tech Nutrition.');
  const heroActions=element('div','mvn-hero-actions');
  const heroShop=link(active?'SHOP FESTIVE COMBOS':'SHOP THE COLLECTION',active?'#christmas-combos':'/shop.html',true);
  heroActions.append(heroShop,link('SHOP ALL','/shop.html'));
  heroCopy.append(h1,heroText,heroActions);
  const heroFigure=element('div','mvn-hero-tiles');heroFigure.setAttribute('aria-label','Featured products');
  for(const [label,src,href] of [
    ['Potency Whey','/assets/mvn-owner-potency-whey-coffee-5lb.webp','/shop.html?cat=whey'],
    ['Nitro Mass','/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp','/shop.html?cat=mass'],
    ['Creatine','/assets/globtech-creatine-monohydrate-official.webp','/shop.html?cat=creatine'],
    ['Force 1','/assets/globtech-f1-2-official.webp','/shop.html?cat=pre']
  ]){
    const tile=element('a','mvn-hero-tile');tile.href=href;
    tile.append(photo(src,label,true),element('span','',label));heroFigure.append(tile);
  }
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
  categorySection.append(categoryHeading,categoryGrid);
  const tools=element('div','mvn-category-tools');
  if(finderTrigger){finderTrigger.textContent='Find my supplement';tools.append(finderTrigger);}
  if(stackTrigger){stackTrigger.textContent='Build your stack';tools.append(stackTrigger);}
  if(tools.childElementCount)categorySection.append(tools);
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
    const ribbon=element('span','mvn-xmas-ribbon','');ribbon.hidden=true;card.append(ribbon);if(item.gift)card.classList.add('mvn-clean-offer-card');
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
    const availability=waLink('Order on WhatsApp','Hi Max Volume Nutrition, I would like to enquire about '+item.name+' '+item.pack+'.');
    availability.classList.add('mvn-card-whatsapp');
    const status=element('p','mvn-clean-status','Checking price and stock…');status.setAttribute('role','status');
    body.append(priceBox,giftsText,button,status);card.append(media,body);grid.append(card);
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
          const image=photo(g.src,g.name);if(g===unicornShaker)image.classList.add('mvn-unicorn-single-shaker');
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
        ribbon.textContent=Math.floor((mrp-price)*100/mrp)+'% OFF';ribbon.hidden=false;
        saving.append(element('span','mvn-clean-save','Save '+rupees(mrp-price)));
      }
      if(!saving.childElementCount){ribbon.textContent=item.gift?'XMAS DEAL':'';ribbon.hidden=!item.gift;}
      if(saving.childElementCount)priceBox.append(saving);
      giftsText.hidden=true;
      const canBuy=!!hit&&(hit.v.stock===null||hit.v.stock>0);
      button.hidden=false;
      button.disabled=!canBuy;
      button.textContent=ready&&hit?.v.stock===0?'OUT OF STOCK':'ADD TO CART';
      if(!ready)setStatus('Checking price and stock…');
      else if(canBuy)setStatus('');
      else if(hit?.v.stock===0)setStatus('Currently out of stock.');
      else setStatus('Currently unavailable.');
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
  root.append(categorySection);
  if(active){
    const comboSection=section('christmas-combos','CHRISTMAS COMBO STACKS','Four free gifts per combo · Ends 31 Dec 2026.','/shop.html?brand=unicorn',true);
    for(const item of combos)drawCard(item,comboSection.grid);
  }
  const best=section('mvnBestSellersClean','BEST SELLERS',active?'Featured Canadian supplement offers.':'Explore our featured supplements.','/shop');
  if(active){
    for(const item of globtech.slice(0,3))drawCard(item,best.grid);
    const [pineapple,berry]=globtech.slice(3);
    drawCard({...pineapple,name:'Force 1 Pre-Workout',variants:[pineapple,berry].map(v=>({sku:v.sku,pack:v.pack,image:v.image}))},best.grid);
  }
  const regularImage=(p,v)=>imagePath(({'whey-coffee':'assets/mvn-owner-potency-whey-coffee-5lb.webp','mass-5kg':'assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp','musclevite-pack':'assets/mvn-owner-musclevite-60-tabs.webp'})[v.id]||v.image);
  const renderRegularBest=()=>{
    for(const id of ['potency-whey','nitro-mass','pro-creatine','sturdy-pre']){
      const p=catalog.find(p=>p.id===id);if(!p)continue;
      const variants=(p.variants||[]).filter(v=>validPrice(v.pricePaise));
      const v=variants.find(v=>v.stock>0&&regularImage(p,v))||variants.find(v=>regularImage(p,v))||variants[0];if(!v)continue;
      drawCard({brand:p.brand,name:p.name,pack:v.label,sku:v.id,image:regularImage(p,v),variants:[v,...variants.filter(other=>other.id!==v.id)].map(v=>({sku:v.id,pack:v.label,image:regularImage(p,v)}))},best.grid);
    }
  };
  getCatalog().then(products=>{indexCatalog(products);if(!active)renderRegularBest();cardRefreshers.forEach(refresh=>refresh());})
    .catch(()=>{cardRefreshers.forEach(refresh=>refresh());});
  const brand=element('section','mvn-clean-section mvn-origin-highlight');
  brand.setAttribute('aria-labelledby','mvn-origin-title');
  const brandCopy=element('div');const brandTitle=element('h2','','GLOB-TECH NUTRITION · CANADA');brandTitle.id='mvn-origin-title';
  brandCopy.append(brandTitle,element('p','','Explore the Canadian performance nutrition range.'),link('SHOP GLOB-TECH','/shop.html?brand=globtech',true));
  brand.append(brandCopy);root.append(brand);
  const oldTrust=document.querySelector('.mvn-shop-guide');if(oldTrust)oldTrust.remove();
  const trust=element('section','mvn-clean-section mvn-authenticity-strip');
  trust.id='verify-authenticity';
  trust.append(element('h2','','OFFICIAL DISTRIBUTOR CERTIFICATES'));
  const trustLinks=element('div','mvn-authenticity-links');
  for(const [label,href] of [['Unicorn Pro Series · Verify certificate','/certificate.html'],['Globe-Tech Nutrition · Verify certificate','/globtech-certificate.html'],['Know your supplement · Read the blog','/blog']]){
    const a=element('a','',label);a.href=href;trustLinks.append(a);
  }
  trust.append(trustLinks);root.append(trust);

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
    byId('christmas-combos')?.remove();best.grid.replaceChildren();const bestCopy=best.s.querySelector('p');if(bestCopy)bestCopy.textContent='Explore our featured supplements.';renderRegularBest();cardRefreshers.forEach(refresh=>refresh());
    hero.classList.remove('mvn-clean-seasonal');h1.textContent='Fuel your training.';
    heroText.textContent='Explore authentic supplements, current prices and pack details.';
    heroShop.textContent='SHOP THE COLLECTION';heroShop.href='/shop.html';for(const a of document.querySelectorAll('.mvn-festive-combo-link')){a.href='/shop';a.textContent='Shop offers';}
    for(const a of document.querySelectorAll('.mvn-emblem-panel a[href="/#christmas-combos"]')){a.href='/shop.html';a.textContent='Shop offers';}
  },delay+1000);}
})();
