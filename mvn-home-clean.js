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
  const formatDisplayPackWeight = label => String(label ?? '').replace(/\b(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?)\b/gi, (_,value)=>Number((Number(value)*0.45359237).toFixed(2))+' kg').replace(/\b(\d+(?:\.\d+)?)\s*(kg|g)\s*(?:bucket|jar|tub)\b/gi, '$1 $2').replace(/\b(\d+(?:\.\d+)?)\s*(kg|g)\b/gi,(_,value,unit)=>value+' '+unit.toLowerCase());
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
  const unicornShaker=ownerGift('Unicorn Shaker','/assets/unicorn-pro-series-shakers-cutout.png');
  const oats=ownerGift('MB Oats 50 g','/assets/mvn-owner-mb-oats-50g.webp');
  const massOats=ownerGift('MB Oats 50 g','/assets/mvn-mb-oats-50g-cutout-300.webp');
  const bar=ownerGift('MB Protein Bar · 20 g protein','/assets/mvn-owner-mb-bar-choco-almond.webp');
  const multi=ownerGift('Musclevite Multivitamin','/assets/mvn-owner-musclevite-60-tabs.webp');
  const creatineGift=ownerGift('Unicorn Pro Creatine 100 g','/assets/mvn-owner-pro-creatine-blueberry-100g.png');
  const combos=[
    {family:'potency-whey',brand:'Unicorn Pro Series',name:'Potency Whey Combo',pack:'5 lb · Coffee · 70 servings',sku:'xmas26-whey-coffee-combo',base:'whey-coffee',image:'/assets/mvn-owner-potency-whey-coffee-5lb.webp',gift:[creatineGift,unicornShaker,oats,bar],mrp:859900},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass Gainer 3 kg Combo',pack:'3 kg · Double Rich Chocolate',sku:'xmas26-mass-3kg-combo',image:'/assets/unicorn-pro-series-nitro-mass-3kg-double-rich-chocolate-cutout.webp',gift:[multi,unicornShaker,massOats,bar]},
    {family:'nitro-mass',brand:'Unicorn Pro Series',name:'Nitro Mass Gainer 5 kg Combo',pack:'5 kg · Double Rich Chocolate',sku:'xmas26-mass-5kg-combo',image:'/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp',gift:[multi,unicornShaker,massOats,bar]}
  ];
  const root=element('div'); root.id='mvn-clean-home';
  originalHero.before(root);
  // Remove obsolete banner, carousel, category and teaser nodes, never the cart drawer.
  [byId('mvn-dual-holiday'),byId('mvn-force-landscape'),byId('mvn-unicorn-festive-banner'),
    byId('mvnEditorial'),document.querySelector('.mvn-home-trustline'),originalOffers,originalCombos,originalBest,
    document.querySelector('.mvn-category-home'),document.querySelector('.mvn-goal-section'),
    document.querySelector('.mvn-home-stack'),document.querySelector('.mvn-home-brands'),
    document.querySelector('.mvn-learn-home'),byId('mvnHomeReviews'),byId('mvn-static-festive')]
    .forEach(node=>node?.remove());

  const categorySection=element('nav','mvn-quick-categories');
  categorySection.id='shop-by-category';categorySection.setAttribute('aria-label','Shop by category');
  for(const [key,label,src] of [
    ['whey','Whey protein','/assets/mvn-owner-potency-whey-coffee-5lb.webp'],
    ['mass','Mass gainers','/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp'],
    ['creatine','Creatine','/assets/globtech-creatine-monohydrate-official.webp'],
    ['pre','Pre-workout','/assets/globtech-f1-2-official.webp'],
    ['amino','Amino','/assets/globtech-amino-lean-edge-official.webp'],
    ['vitamins','Multivitamins','/assets/mvn-owner-musclevite-60-tabs.webp']
  ]){
    const a=element('a','mvn-category-shortcut');a.href='/shop.html?cat='+key;const visual=element('span','mvn-category-visual');visual.append(photo(src,label));a.append(visual,element('span','mvn-category-label',label));categorySection.append(a);
  }
  for(const a of document.querySelectorAll('a[href="#verify-authenticity"]'))a.href='/certificate.html';
  const section = (id,title,description,viewAll,combos=false) => {
    const s=element('section','mvn-clean-section');s.id=id;
    const heading=element('div','mvn-clean-section-head');const text=element('div');
    const h=element('h2','',title);h.id=id+'-title';s.setAttribute('aria-labelledby',h.id);
    text.append(h);if(description)text.append(element('p','',description));heading.append(text);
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
    const drawMain = (src, label, showGifts=false) => {
      if(item.heroComposition&&src){
        media.classList.add('mvn-composition-media');
        const stage=element('div','mvn-festive-composition');
        stage.setAttribute('role','img');stage.setAttribute('aria-label',label+(showGifts?' with four included gifts':''));
        const pack=photo('/assets/mvn-hero-whey-cutout.png','',true);pack.classList.add('mvn-composition-pack');stage.append(pack);
        if(showGifts){
          for(const [cls,path] of [
            ['shaker','/assets/unicorn-pro-series-shakers-cutout.png'],
            ['creatine','/assets/mvn-owner-pro-creatine-blueberry-100g.png'],
            ['oats','/assets/mvn-mb-oats-50g-cutout-300.webp'],
            ['bar','/assets/mvn-mb-protein-bar-cutout-300.webp']
          ]){
            const wrap=element('div','mvn-composition-'+cls);
            wrap.append(photo(path,'',true));stage.append(wrap);
          }
        }
        media.replaceChildren(stage);return;
      }
      main=src?photo(src,label):element('div','mvn-pack-pending','Pack photograph unavailable');
      main.classList.add('mvn-clean-main');
      main.setAttribute('aria-label',label);
      if(src){const currentImage=main;main.addEventListener('error',()=>{if(main!==currentImage)return;const fallback=element('div','mvn-clean-main mvn-pack-pending','Pack photograph unavailable');currentImage.replaceWith(fallback);main=fallback;},{once:true});}
      media.replaceChildren(main);
    };
    drawMain(imagePath(item.image),item.name+' · '+item.pack);
    const body=element('div','mvn-clean-card-body');
    const name=element('h3','mvn-clean-name',item.name);
    const pack=element('p','mvn-clean-pack',formatDisplayPackWeight(item.pack));
    body.append(element('span','mvn-clean-brand',item.brand),name);
    const packSlot=element('div','mvn-clean-pack-slot');
    body.append(packSlot);
    const options=item.variants||[{sku:item.sku,base:item.base,pack:item.pack,image:item.image}];
    let current=options[0];
    let select=null;
    if(options.length>1){
      select=element('select','mvn-clean-variant');select.setAttribute('aria-label',item.name+' flavour / pack');
      for(const option of options){const o=element('option','',formatDisplayPackWeight(option.pack));o.value=option.sku;select.append(o);}
      packSlot.append(select);
    } else {packSlot.append(pack);}
    const priceBox=element('div','mvn-clean-pricing');
    const giftsText=element('div','mvn-clean-gift','');
    if(!item.gift) giftsText.setAttribute('aria-hidden','true');
    const button=element('button','mvn-clean-btn mvn-clean-primary','ADD TO CART');button.type='button';button.disabled=true;
    
    const status=element('p','mvn-clean-status','Checking price and stock…');status.setAttribute('role','status');
    body.append(priceBox,giftsText,button,status);card.append(media,body);grid.append(card);
    let ready=false;
    const setStatus=(message,error=false)=>{status.textContent=message;status.hidden=!message;status.dataset.error=String(error);};
    const update=()=>{
      if(select){current=options.find(v=>v.sku===select.value)||options[0];pack.textContent=formatDisplayPackWeight(current.pack);}
      const hit=selectedRecord(item,current);
      drawMain(imagePath(current.image),item.name+' · '+current.pack,!!hit);
      body.querySelector('.mvn-festive-gift-checklist')?.remove();
      delete card.dataset.giftCount;
      if(item.gift&&hit){
        card.dataset.giftCount=String(item.gift.length);
        if(item.heroComposition){
          const group=element('div','mvn-festive-gift-checklist');
          group.append(element('h4','',item.gift.length+' free gifts'));
          const list=element('ul');
          for(const g of item.gift)list.append(element('li','',g.name));
          group.append(list);body.insertBefore(group,button);
        }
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
      priceBox.append(saving);
      giftsText.hidden=!(item.gift&&hit); if(item.gift&&hit)giftsText.textContent='Included free: '+item.gift.map(g=>g.name).join(' · ');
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
  // MVN's own editorial storefront, derived from the requested browsing flow.
  const hero=element('section','mvn-market-hero');hero.id='mvn-market-hero';
  const copy=element('div','mvn-market-copy');
  const title=element('h1','',active?'CHRISTMAS & NEW YEAR SPECIAL':'Your training starts here.');
  copy.append(element('p','mvn-market-eyebrow',active?'FESTIVE OFFERS · UNTIL 31 DEC':'MAX VOLUME NUTRITION'),title,
    element('p','mvn-market-desc',active?'Shop eligible Unicorn combos with included free gifts.':'Authentic sports nutrition, retail and wholesale.'));
  const heroShop=link('Shop supplements','/shop.html',true);
  let offerDetails;
  if(active){
    offerDetails=element('details','mvn-market-offers');offerDetails.id='christmas-combos';
    const summary=element('summary','mvn-market-offer-toggle','Explore Christmas offers');
    const grid=element('div','mvn-market-offer-grid mvn-clean-grid');
    offerDetails.append(summary,grid);
    for(const item of combos)drawCard(item,grid);
    copy.append(heroShop);
  } else copy.append(heroShop);
  const stage=element('div','mvn-market-stage');
  for(const [src,alt] of [
    ['/assets/mvn-owner-potency-whey-coffee-5lb.webp','Unicorn Potency Whey'],
    ['/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp','Unicorn Nitro Mass'],
    ['/assets/unicorn-pro-series-nitro-mass-3kg-double-rich-chocolate-cutout.webp','Unicorn Nitro Mass 3 kg']
  ])stage.append(photo(src,alt,true));
  hero.append(copy,stage);root.append(hero);if(offerDetails){
    root.append(offerDetails);
    // The festive nav must open the actual offer list.
    for(const a of document.querySelectorAll('a[href="#christmas-combos"],a[href="/#christmas-combos"]'))a.addEventListener('click',()=>{offerDetails.open=true;});
    if(typeof location!=='undefined'&&location.hash==='#christmas-combos')offerDetails.open=true;
  }
  // Main search is directly accessible without opening a drawer.
  const searchBlock=element('section','mvn-market-search');
  searchBlock.append(element('h2','','Find your next supplement'));
  const searchForm=element('form');searchForm.action='/shop.html';searchForm.method='get';searchForm.setAttribute('role','search');
  const input=element('input');input.name='q';input.type='search';input.placeholder='Search products, brands…';input.setAttribute('aria-label','Search products or brands');input.maxLength=120;
  const submit=element('button','','Search');submit.type='submit';searchForm.append(input,submit);searchBlock.append(searchForm);root.append(searchBlock);
  const trust=element('nav','mvn-market-trust');trust.setAttribute('aria-label','Shopping information');
  for(const [symbol,label,href] of [['✓','Authenticity','/certificate.html'],['↗','Delivery info','/support.html'],['▣','Order support','/support.html'],['⌂','Visit our store','/contact.html']]){
    const a=element('a');a.href=href;a.append(element('span','mvn-market-trust-icon',symbol),element('span','',label));trust.append(a);
  }root.append(trust);
  const categories=element('section','mvn-market-section');const catHeader=element('div','mvn-market-section-head');catHeader.append(element('h2','','Browse categories'),link('View all','/shop.html'));categories.append(catHeader,categorySection);root.append(categories);
  const brands=element('section','mvn-market-section');const brandHeader=element('div','mvn-market-section-head');brandHeader.append(element('h2','','Shop by brand'),link('All brands','/brands.html'));brands.append(brandHeader);
  const brandGrid=element('div','mvn-market-brands');
  for(const [key,name,desc] of [['unicorn','UNICORN PRO SERIES','Sports nutrition'],['globtech','GLOB-TECH','Performance nutrition']]){
    const a=element('a','mvn-market-brand');a.href='/shop.html?brand='+key;a.append(element('strong','',name),element('small','',desc+'  →'));brandGrid.append(a);
  }brands.append(brandGrid);root.append(brands);
  const goal=element('section','mvn-market-section mvn-market-goals');goal.append(element('h2','','Shop by goal'));
  const tabs=element('div','mvn-market-goal-tabs');
  const goalPanel=element('div','mvn-market-goal-panel');
  const goals=[
    ['Build muscle','Protein and creatine','Explore protein and creatine supplements.','/shop.html?cat=whey'],
    ['Gain weight','Mass gainers','Explore mass gainer pack options.','/shop.html?cat=mass'],
    ['Workout energy','Pre-workout','Explore pre-workout supplements.','/shop.html?cat=pre'],
    ['Daily nutrition','Vitamins','Explore multivitamins.','/shop.html?cat=vitamins']
  ];
  const goalButtons=[];
  function chooseGoal(i){
    const [,name,desc,href]=goals[i];goalPanel.replaceChildren(element('h3','',name),element('p','',desc),link('Shop selection',href,true));
    goalButtons.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));});
  }
  goals.forEach(([label],i)=>{const b=element('button','',label);b.type='button';b.addEventListener('click',()=>chooseGoal(i));tabs.append(b);goalButtons.push(b);});
  chooseGoal(0);goal.append(tabs,goalPanel);root.append(goal);
  const best=section('mvnBestSellersClean','Best sellers','','/shop.html');
  const onSale=section('mvnMarketSale','On sale','','/shop.html');
  const regularImage=(p,v)=>imagePath(({'whey-coffee':'assets/mvn-owner-potency-whey-coffee-5lb.webp','mass-3kg':'assets/unicorn-pro-series-nitro-mass-3kg-double-rich-chocolate-cutout.webp','mass-5kg':'assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp','musclevite-pack':'assets/mvn-owner-musclevite-60-tabs.webp'})[v.id]||v.image);
  const renderRegularBest=()=>{
    const featured=['potency-whey','nitro-mass','globtech-creatine','globtech-force-1'];
    const used=new Set();
    function renderProduct(p,grid,saleOnly=false){
      if(!p||used.has(p.id))return;
      const variants=(p.variants||[]).filter(v=>!v.id.startsWith('xmas26-')&&validPrice(v.pricePaise)&&regularImage(p,v)&&(!saleOnly||(validPrice(v.mrpPaise)&&v.mrpPaise>v.pricePaise)));
      const v=variants.find(v=>v.stock>0)||variants[0];if(!v)return;
      used.add(p.id);
      drawCard({brand:p.brand,name:p.name,pack:v.label,sku:v.id,image:regularImage(p,v),variants:[v,...variants.filter(other=>other.id!==v.id)].map(v=>({sku:v.id,pack:v.label,image:regularImage(p,v)}))},grid);
    }
    featured.forEach(id=>renderProduct(catalog.find(p=>p.id===id),best.grid));
    catalog.forEach(p=>{if(onSale.grid.childElementCount<4)renderProduct(p,onSale.grid,true);});
    if(!onSale.grid.childElementCount)onSale.s.hidden=true;
  };
  getCatalog().then(products=>{indexCatalog(products);renderRegularBest();cardRefreshers.forEach(refresh=>refresh());})
    .catch(()=>{cardRefreshers.forEach(refresh=>refresh());onSale.s.hidden=true;best.grid.append(element('p','','Catalogue temporarily unavailable. Please open Shop.'));});
  document.querySelector('.mvn-shop-guide')?.remove();
  byId('mvnApprovedWholesaleTitle')?.closest('section')?.remove();
  // All certificate, wholesale and account pages remain available through navigation.
  // Keep one customer-facing WhatsApp support link, not a purchase shortcut.
  for(const a of document.querySelectorAll('footer a[href^="https://wa.me/"]')){
    a.href='/support.html';a.textContent='Order support';
  }
  const floating=element('a');floating.id='mvn-support-float';floating.href='https://wa.me/917708830513?text='+encodeURIComponent('Hi Max Volume Nutrition, I need help with an order.');
  floating.target='_blank';floating.rel='noopener noreferrer';floating.setAttribute('aria-label','WhatsApp customer support');
  const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(ns,'path');path.setAttribute('fill','currentColor');path.setAttribute('d','M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 1.9a8.1 8.1 0 1 1-4.5 14.8l-.3-.2-2.7.7.7-2.6-.2-.4A8.1 8.1 0 0 1 12 3.9Zm-3.3 4c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.8 2.2.9 2.6.7 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3-1.7-.8c-.3-.1-.5-.2-.7.2l-.8 1c-.1.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.5-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.6l-.8-1.7Z');svg.append(path);floating.append(svg);document.body.append(floating);
  // Stop festive sales at midnight IST, including already-open tabs.
  if(active){const delay=END-Date.now();if(delay>0&&delay<2147483647)setTimeout(()=>{
    offerDetails?.remove(); title.textContent='Your training starts here.'; copy.querySelector('.mvn-market-eyebrow').textContent='MAX VOLUME NUTRITION'; copy.querySelector('.mvn-market-desc').textContent='Authentic sports nutrition, retail and wholesale.';
    for(const a of document.querySelectorAll('.mvn-festive-combo-link,.mvn-emblem-panel a[href="#christmas-combos"]')){a.href='/shop.html';a.textContent='Shop all';}
  },delay+1000);}
})();
