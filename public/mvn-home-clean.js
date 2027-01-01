/* MVN homepage conversion layer. Load with defer BEFORE app.js.
 * Uses the existing /api/retail/catalog and mvn:finder-add cart event.
 * No local cart, invented stock, altered product photography or checkout bypass.
 */
(() => {
  'use strict';
  if (!document.body.classList.contains('mvn-showcase-home')) return;
  const displayPack = value => String(value??'').replace(/(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?)\b/gi,(_,n)=>Number((Number(n)*0.45359237).toFixed(2))+' kg').replace(/(\d+(?:\.\d+)?\s*(?:kg|g))\s+(?:bucket|jar|tub)\b/gi,'$1');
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
  const imagePath = value => {
    if(typeof value!=='string')return null;
    if(/^\/?assets\/[a-z0-9_.\/-]+$/i.test(value)&&!value.includes('..'))return '/'+value.replace(/^\//,'');
    try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash)return null;
      if((url.hostname==='cdn.shopify.com'&&url.pathname.startsWith('/s/files/1/0721/6073/9467/files/'))||(url.hostname==='alltimenutrition.in'&&url.pathname.startsWith('/cdn/shop/files/')))return url.href;
    }catch{}return null;
  };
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
    document.querySelector('.mvn-category-home'),
    document.querySelector('.mvn-home-stack'),document.querySelector('.mvn-home-brands'),
    document.querySelector('.mvn-learn-home'),byId('mvn-static-festive')]
    .forEach(node=>node?.remove());

  const categorySection=element('nav','mvn-quick-categories mvn-conversion-categories');
  categorySection.id='shop-by-category';categorySection.setAttribute('aria-label','Shop by category');
  for(const [key,label,src] of [
    ['whey','Whey Protein','/assets/mvn-owner-potency-whey-coffee-5lb.webp'],
    ['mass','Mass Gainers','/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp'],
    ['creatine','Creatine','/assets/globtech-creatine-monohydrate-official.webp'],
    ...(active?[['gift','Protein Bars','/assets/mvn-owner-mb-bar-choco-almond.webp'],['gift','Oats','/assets/mvn-owner-mb-oats-50g.webp']]:[]),
    ['pre','Pre-workout','/assets/globtech-f1-2-official.webp']
  ]){
    const a=element('a','mvn-category-shortcut');a.href=key==='gift'?'#christmas-combos':'/shop.html?cat='+key;a.append(photo(src,label),element('span','',label));if(key==='gift'){a.dataset.seasonalGift='true';a.append(element('small','','Offer gift'));}categorySection.append(a);
  }
  for(const a of document.querySelectorAll('a[href="#verify-authenticity"]'))a.href='/certificate.html';
  const section = (id,title,description,viewAll,combos=false) => {
    const s=element('section','mvn-clean-section');s.id=id;
    const heading=element('div','mvn-clean-section-head');const text=element('div');
    const h=element('h2','',title);h.id=id+'-title';s.setAttribute('aria-labelledby',h.id);
    text.append(h);if(description)text.append(element('p','',description));heading.append(text);
    if(viewAll) heading.append(link(id==='mvnBestSellersClean'?'View All →':'VIEW ALL',viewAll));
    const grid=element('div','mvn-clean-grid'+(combos?' mvn-clean-combos':''));
    s.append(heading,grid);root.append(s);return {s,grid};
  };

  let catalog=[];
  let refreshHero=()=>{};
  const ratings=new Map();
  const benefitFor=id=>({'potency-whey':'Daily protein support','nitro-mass':'Supports calorie and muscle-gain goals','globtech-creatine':'Convenient daily creatine','globtech-force-1':'Pre-training routine'})[id]||'';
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
    refreshHero();
  };
  const norm = s => String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
  const validPrice = value => Number.isSafeInteger(value)&&value>0;
  const cardRefreshers=[];
  const referencePrice=hit=>{const v=hit?.v;return v?.referencePriceSource==='All Time Nutrition regular website price'&&validPrice(v.referencePricePaise)?v.referencePricePaise:null;};
  const recordMrp=(item,hit)=>{const baseMrp=item.base?records.get(item.base)?.v.mrpPaise:null;return validPrice(hit?.v.mrpPaise)?hit.v.mrpPaise:validPrice(baseMrp)?baseMrp:referencePrice(hit);};
  const isReference=(item,hit)=>!validPrice(hit?.v.mrpPaise)&&!validPrice(item.base?records.get(item.base)?.v.mrpPaise:null)&&validPrice(referencePrice(hit));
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
      main=src?photo(src,label):element('div','mvn-pack-pending','Pack photograph unavailable');
      main.classList.add('mvn-clean-main');
      main.setAttribute('aria-label',label);
      if(src){const currentImage=main;main.addEventListener('error',()=>{if(main!==currentImage)return;if(currentImage.getAttribute('src')==='/assets/potency-whey-coffee-5lb.webp'){currentImage.src='/assets/mvn-owner-potency-whey-coffee-5lb.webp';return;}const fallback=element('div','mvn-clean-main mvn-pack-pending','Pack photograph unavailable');currentImage.replaceWith(fallback);main=fallback;});}
      media.replaceChildren(main);
    };
    drawMain(imagePath(item.image),item.name+' · '+item.pack);
    const body=element('div','mvn-clean-card-body');
    const name=element('h3','mvn-clean-name');const titleLink=element('a','mvn-product-title-trigger',item.name);name.append(titleLink);
    const pack=element('p','mvn-clean-pack',displayPack(item.pack));
    body.append(element('span','mvn-clean-brand',item.brand),name);
    if(item.productId){const rating=element('a','mvn-card-rating mvn-card-rating--empty mvn-card-review-trigger','Checking reviews…');rating.setAttribute('aria-label','Read customer reviews for '+item.name);body.append(rating);ratings.set(item.productId,{rating,name:item.name});}
    body.append(pack);
    if(item.benefit)body.append(element('p','mvn-card-benefit',item.benefit));
    const options=item.variants||[{sku:item.sku,base:item.base,pack:item.pack,image:item.image}];
    let current=options[0];
    const detailHref=(reviews=false)=>'/shop.html?pack='+encodeURIComponent(current.sku)+(reviews?'&reviews=1':'');
    const syncDetailLinks=()=>{titleLink.href=detailHref();const rating=body.querySelector('.mvn-card-review-trigger');if(rating)rating.href=detailHref(true);};
    media.tabIndex=0;media.setAttribute('role','link');media.setAttribute('aria-label','View '+item.name+' product details');
    media.addEventListener('click',()=>location.assign(detailHref()));
    media.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();location.assign(detailHref());}});
    syncDetailLinks();
    let select=null;
    if(options.length>1){
      select=element('select','mvn-clean-variant');select.setAttribute('aria-label',item.name+' flavour / pack');
      for(const option of options){const o=element('option','',displayPack(option.pack));o.value=option.sku;select.append(o);}
      body.append(select);
    }
    const priceBox=element('div','mvn-clean-pricing');
    const giftsText=element('div','mvn-clean-gift','');
    if(!item.gift) giftsText.setAttribute('aria-hidden','true');
    const button=element('button','mvn-clean-btn mvn-clean-primary','ADD TO CART');button.type='button';button.disabled=true;
    
    const status=element('p','mvn-clean-status','Checking price and stock…');status.setAttribute('role','status');
    body.append(priceBox,giftsText,button,status);card.append(media,body);grid.append(card);
    let ready=false;
    const setStatus=(message,error=false)=>{status.textContent=message;status.hidden=!message;status.dataset.error=String(error);};
    const update=()=>{
      if(select){current=options.find(v=>v.sku===select.value)||options[0];pack.textContent=displayPack(current.pack);}
      const hit=selectedRecord(item,current);
      const cataloguePack=records.get(current.sku);drawMain(imagePath(cataloguePack?cataloguePack.v.image:current.image)||(current.sku==='whey-coffee'?'/assets/mvn-owner-potency-whey-coffee-5lb.webp':null),item.name+' · '+current.pack,!!hit);syncDetailLinks();
      body.querySelector('.mvn-festive-gift-checklist')?.remove();
      delete card.dataset.giftCount;
      if(item.gift&&hit){
        card.dataset.giftCount=String(item.gift.length);
        const group=element('div','mvn-card-gift-list mvn-festive-gift-checklist');
        group.append(element('h4','',hit.v.gifts.length+' free gifts included'));
        const list=element('ul');
        for(const g of hit.v.gifts)list.append(element('li','',g.name));
        group.append(list);body.insertBefore(group,button);
      }
      const price=hit?.v.pricePaise;
      // Whey bundle MRP is the exact same 5 lb Coffee base pack MRP, verified live.
      const mrp=recordMrp(item,hit);
      priceBox.replaceChildren();
      const row=element('div','mvn-clean-price-row');
      row.append(element('strong','',validPrice(price)?rupees(price):'Price to confirm'));
      if(validPrice(price)&&validPrice(mrp)&&mrp>price)row.append(element('del','',(isReference(item,hit)?'Regular price ':item.family==='potency-whey'?'Whey MRP ':'MRP ')+rupees(mrp)));
      priceBox.append(row);
      const saving=element('div','mvn-clean-savings');
      if(validPrice(price)&&validPrice(mrp)&&mrp>price){
        const off=Math.floor((mrp-price)*100/mrp)+(isReference(item,hit)?'% LESS':'% OFF');
        if(item.gift){ribbon.textContent=off;ribbon.hidden=false;}
        else {ribbon.hidden=true;row.append(element('span','mvn-card-percent-inline',off));}
        saving.append(element('span','mvn-clean-save','Save '+rupees(mrp-price)));
      }
      if(!saving.childElementCount){ribbon.textContent='';ribbon.hidden=true;}
      if(validPrice(price)&&!item.gift){const extras=element('div','mvn-card-price-extras');if(saving.childElementCount)extras.append(saving);extras.append(element('p','mvn-card-tax','Inclusive of all taxes'));priceBox.append(extras);}
      else if(saving.childElementCount)priceBox.append(saving);
      giftsText.hidden=true;
      const canBuy=!!hit&&hit.v.stock>0;
      button.hidden=false;
      button.disabled=!canBuy;
      const confirmedStock=Number.isInteger(hit?.v.stock)&&hit.v.stock>=0;
      button.textContent=ready&&!canBuy?(confirmedStock?'OUT OF STOCK':'STOCK TO CONFIRM'):'ADD TO CART';
      if(!ready)setStatus('Checking price and stock…');
      else if(canBuy)setStatus('');
      else if(confirmedStock)setStatus('Currently unavailable.');
      else setStatus(item.gift?'Gift stock confirmation required.':'Stock confirmation required.');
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
          document.dispatchEvent(new CustomEvent('mvn:finder-add',{detail:{variantId:wanted,pricePaise:fresh.v.pricePaise,allowUnknown:false,complete:error=>{clearTimeout(timeout);resolve(error||'');}}}));
        });
        completed=!message;
        if(message)throw Error(message);
      }catch(error){
        if(select)select.disabled=false;cardRefreshers.forEach(refresh=>refresh());setStatus(error.message||'Could not add the pack.',true);return;
      }
      if(select)select.disabled=false;cardRefreshers.forEach(refresh=>refresh());if(completed)setStatus('Added to cart.');
    });
    const refresh=()=>{ready=true;update();};cardRefreshers.push(refresh);update();return {card,refresh};
  }
  // First screen is one honest sale hero, not a fourth SKU or a combined whey+gainer product.
  const hero=element('section','mvn-sale-hero');hero.id='mvnSaleHero';
  const heroCopy=element('div','mvn-sale-copy'),heroScene=element('div','mvn-sale-scene');
  hero.append(heroCopy,heroScene);root.append(hero);
  const managedOpening=byId('mvn-managed-opening'),managedBanners=byId('mvn-managed-banners');
  if(managedOpening){hero.before(managedOpening);hero.setAttribute('data-mvn-managed-opening','true');}
  if(managedBanners)hero.after(managedBanners);
  // Keep the scheduled event in view just after the opening video, not above it.
  const meetGreet=byId('mvn-meet-greet-hero');if(meetGreet)hero.after(meetGreet);
  const headline=element('h1','','');headline.id='mvn-sale-title';hero.setAttribute('aria-labelledby',headline.id);
  const heroDetails=element('p','mvn-sale-details'),heroValues=element('div','mvn-sale-values'),heroCta=link('SHOP SALE OFFERS','#christmas-combos',true);
  heroCopy.append(headline,heroDetails,heroValues,heroCta);
  const countdown=element('p','mvn-festive-countdown');countdown.id='mvnFestiveCountdown';countdown.setAttribute('role','timer');
  const updateCountdown=()=>{const remaining=Math.max(0,Math.ceil((END-Date.now())/1000));const days=Math.floor(remaining/86400),hours=Math.floor(remaining%86400/3600),mins=Math.floor(remaining%3600/60),secs=remaining%60;countdown.textContent='Christmas sale ends in '+(days?days+'d ':'')+[hours,mins,secs].map(n=>String(n).padStart(2,'0')).join(':');countdown.hidden=remaining===0;};
  let timer=null;if(active){updateCountdown();timer=setInterval(()=>{updateCountdown();if(Date.now()>=END)clearInterval(timer);},1000);}
  const heroPhoto=(src,alt,cls,fallback)=>{const img=photo(src,alt,true);img.classList.add(...cls.split(/\s+/).filter(Boolean));img.addEventListener('error',()=>{if(fallback&&img.getAttribute('src')!==fallback){img.src=fallback;}else img.hidden=true;});return img;};
  const normalHeroPics=()=>{
    const primary=heroPhoto(combos[0].image,'Potency Whey Protein 5 lb Coffee','mvn-sale-pack','/assets/potency-whey-coffee-5lb.webp');primary.id='mvnSalePrimaryImage';
    const pics=[primary,heroPhoto(combos[2].image,'Nitro Mass Gainer 5 kg Double Rich Chocolate','mvn-sale-pack')];
    for(const [sku,alt] of [['britpro-multivitamin','Britpro London Multivitamin 90 tablets'],['international-mass-5kg-chocolate','International Protein Heavy Weight Mass Gainer 5 kg Chocolate']]){
      const src=imagePath(records.get(sku)?.v.image);if(src)pics.push(heroPhoto(src,alt,'mvn-sale-pack mvn-sale-new-brand'));
    }return pics;
  };
  let sceneKey='';
  let visualSeasonal=null;
  const drawHero=()=>{
    const seasonal=Date.now()<END;
    if(visualSeasonal!==seasonal){headline.textContent=seasonal?'WHEY & GAINER SALE':'PERFORMANCE NUTRITION';
    heroDetails.textContent=seasonal?'Choose a whey or gainer bundle. Each includes a free shaker, protein bar and oats. Ends 31 December 2026.':'Explore authentic whey, mass gainers, creatine and training essentials.';
    heroCta.textContent=seasonal?'SHOP SALE OFFERS':'SHOP ALL PRODUCTS';heroCta.href=seasonal?'#christmas-combos':'/shop.html';
    visualSeasonal=seasonal;
    }
    hero.classList.toggle('mvn-festive-ending',seasonal);
    const key=['britpro-multivitamin','international-mass-5kg-chocolate'].map(id=>imagePath(records.get(id)?.v.image)||'').join('|');
    if(!heroScene.childElementCount||sceneKey!==key){sceneKey=key;heroScene.replaceChildren(...normalHeroPics());heroScene.classList.toggle('mvn-sale-four-packs',heroScene.childElementCount===4);}
    heroValues.replaceChildren();
    if(!seasonal)return;
    updateCountdown();heroValues.append(countdown);
    for(const item of combos){
      const hit=selectedRecord(item,{sku:item.sku});
      if(!hit)continue;
      const price=hit.v.pricePaise,mrp=recordMrp(item,hit);
      const row=element('div','mvn-sale-value');
      row.append(element('span','mvn-sale-product',item.name.replace(' Combo','')));
      const amounts=element('div','mvn-sale-amounts');
      if(validPrice(mrp)&&mrp>price)amounts.append(element('del','','MRP '+rupees(mrp)));
      amounts.append(element('strong','','Now '+rupees(price)));
      if(validPrice(mrp)&&mrp>price)amounts.append(element('span','mvn-sale-saving','Save '+rupees(mrp-price)));
      row.append(amounts);
      if(!(hit.v.stock>0))row.append(element('small','mvn-sale-stock',Number.isInteger(hit.v.stock)?'Currently unavailable':'Gift stock confirmation required'));
      heroValues.append(row);
    }
    if(heroValues.childElementCount===1)heroValues.append(element('p','','Checking current offers…'));
  };
  refreshHero=drawHero;drawHero();
  const searchRow=element('form','mvn-home-search');searchRow.id='mvnHomeSearch';searchRow.setAttribute('role','search');searchRow.setAttribute('action','/shop.html');searchRow.setAttribute('method','get');
  const searchInput=element('input');searchInput.setAttribute('type','search');searchInput.setAttribute('name','q');searchInput.setAttribute('placeholder','Search supplements, brands or goals');searchInput.setAttribute('aria-label','Search supplements');searchInput.setAttribute('maxlength','120');
  const searchButton=element('button','mvn-clean-btn mvn-clean-primary','SEARCH');searchButton.type='submit';searchRow.append(searchInput,searchButton);root.append(searchRow);
  // Small trust strip and brand links; no changes to catalog or fulfilment.
  const trust=element('nav','mvn-trust-strip');trust.id='mvnStoreTrust';trust.setAttribute('aria-label','Store information');
  for(const [label,href,d] of [
    ['Authentic products','/certificate.html','M12 3 4 6v6c0 4 3.5 7 8 9 4.5-2 8-5 8-9V6L12 3Zm-4 9 3 3 5-6'],
    ['Delivery information','/shipping.html','M3 5h12v12H3zM15 9h3l3 4v4h-6M6 17v3m12-3v3'],
    ['Secure payments','/support.html','M4 6h16v13H4zM4 10h16M7 15h4'],
    ['Support & returns','/returns.html','M4 9h16L18 4H6L4 9Zm1 0v11h14V9M9 20v-7h6v7']
  ]){
    const a=element('a');a.href=href;
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
    const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);icon.append(p);a.append(icon,element('span','',label));trust.append(a);
  }
  root.append(trust);
  const best=section('mvnBestSellersClean','Best Sellers','','/shop.html');
  let offers=null;
  if(active){
    offers=section('christmas-combos','CHRISTMAS COMBO OFFERS','Choose your pack. Free gifts are listed on each offer.','',true);
    for(const item of combos)drawCard(item,offers.grid);
  }
  const catHeading=element('h2','mvn-category-heading','BROWSE CATEGORIES');root.append(catHeading,categorySection);
  const goal=element('section','mvn-home-goals');goal.id='mvnHomeGoals';goal.append(element('h2','','SHOP BY GOAL'));
  const goalLinks=element('div','mvn-goal-links');
  for(const [label,key] of [['Daily protein','whey'],['Muscle gain','mass'],['Strength training','creatine'],['Pre-workout routine','pre']])goalLinks.append(link(label,'/shop.html?cat='+key));
  goal.append(goalLinks);root.append(goal);
  const oldGoal=document.querySelector('.mvn-goal-section');if(oldGoal)oldGoal.remove();
  const brands=section('mvnTopBrands','TOP BRANDS','','/brands.html');
  for(const [label,href] of [['Unicorn Pro Series','/shop.html?brand=unicorn'],['Globe-Tech','/shop.html?brand=globtech'],['Britpro London','/shop.html?brand=britpro'],['International Protein','/shop.html?brand=international']]){
    const a=element('a','mvn-brand-entry',label);a.href=href;const arrow=element('span','','→');arrow.setAttribute('aria-hidden','true');a.append(arrow);brands.grid.append(a);
  }
  const reviewSection=byId('mvnHomeReviews');if(reviewSection){root.append(reviewSection);reviewSection.classList.add('mvn-conversion-reviews');}
  const support=element('section','mvn-home-delivery');support.id='mvnHomeDelivery';support.append(element('h2','','DELIVERY & SUPPORT'),element('p','','Delivery across Tamil Nadu and Puducherry. Check delivery coverage, returns and order support before purchase.'),link('DELIVERY INFORMATION','/shipping.html'),link('CONTACT SUPPORT','/support.html'));root.append(support);
  const regularImage=(p,v)=>imagePath(v.image);
  const renderRegularBest=()=>{
    for(const id of ['potency-whey','nitro-mass','globtech-crea-pump','globtech-force-1','britpro-multivitamin','britpro-zma','britpro-l-arginine','international-vms-testo-booster','international-mass-5kg']){
      const p=catalog.find(p=>p.id===id);if(!p)continue;
      const variants=(p.variants||[]).filter(v=>!v.id.startsWith('xmas26-')&&validPrice(v.pricePaise));
      const v=variants.find(v=>v.stock>0&&regularImage(p,v))||variants.find(v=>regularImage(p,v))||variants[0];if(!v)continue;
      drawCard({brand:p.brand==='Britpro'?'Britpro London':p.brand,name:p.name,productId:p.id,benefit:benefitFor(p.id),pack:v.label,sku:v.id,image:regularImage(p,v),variants:[v,...variants.filter(other=>other.id!==v.id)].map(v=>({sku:v.id,pack:v.label,image:regularImage(p,v)}))},best.grid);
    }
  };
  const renderAdditionalOffers=()=>{
    if(!offers)return;
    for(const id of ['xmas26-globtech-creatine','xmas26-globtech-crea-pump','xmas26-globtech-amino','xmas26-force-1']){
      const p=catalog.find(p=>p.id===id);if(!p)continue;
      const variants=(p.variants||[]).filter(v=>v.id.startsWith('xmas26-')&&Array.isArray(v.gifts)&&v.gifts.length&&validPrice(v.pricePaise));
      const v=variants.find(v=>v.stock>0)||variants[0];if(!v)continue;
      drawCard({brand:p.brand,name:p.name.replace(' · Christmas Offer',''),pack:v.label.split(' · Free ')[0],sku:v.id,image:v.image,gift:v.gifts,variants:[v,...variants.filter(other=>other.id!==v.id)].map(v=>({sku:v.id,pack:v.label.split(' · Free ')[0],image:v.image}))},offers.grid);
    }
  };
  const loadVerifiedReviews=async()=>{
    const grid=reviewSection?.querySelector('.mvn-home-review-grid');
    await Promise.allSettled([...ratings].map(async ([id,card])=>{
      const response=await fetch('/api/reviews?productId='+encodeURIComponent(id),{signal:AbortSignal.timeout(5000)}).catch(()=>null);if(!response?.ok){card.rating.textContent='Reviews unavailable';return;}
      const data=await response.json().catch(()=>null);if(!data){card.rating.textContent='Reviews unavailable';return;}
      if(Number.isFinite(data.average)&&data.average>=1&&data.average<=5&&Number.isInteger(data.count)&&data.count>0){card.rating.className='mvn-card-rating mvn-card-review-trigger';card.rating.textContent='★ '+data.average.toFixed(1)+' / 5 ('+data.count+' review'+(data.count===1?'':'s')+')';}else if(data.count===0){card.rating.textContent='☆ No reviews yet';}else{card.rating.textContent='Reviews unavailable';}
      const review=data.reviews?.find(r=>r.verifiedPurchase&&typeof r.body==='string'&&r.body.trim()&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5);
      if(review&&grid){const item=element('article','mvn-verified-review');item.append(element('h3','',card.name),element('blockquote','',review.body.slice(0,240)),element('p','','★ '+review.rating+' / 5 · Verified purchase'));grid.append(item);}
    }));
    if(grid&&reviewSection)reviewSection.hidden=!grid.childElementCount;
  };
  getCatalog().then(products=>{indexCatalog(products);renderRegularBest();renderAdditionalOffers();cardRefreshers.forEach(refresh=>refresh());loadVerifiedReviews();})
    .catch(()=>{cardRefreshers.forEach(refresh=>refresh());best.grid.append(element('p','','Catalogue temporarily unavailable. Please open Shop.'));}).finally(()=>{root.dataset.mvnReady='true';});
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
    byId('christmas-combos')?.remove();
    for(const a of categorySection.querySelectorAll('a'))if(a.dataset.seasonalGift==='true')a.remove();
    drawHero();
    for(const a of document.querySelectorAll('.mvn-festive-combo-link,.mvn-emblem-panel a[href="#christmas-combos"]')){a.href='/shop.html';a.textContent='Shop all';}
  },delay+1000);}
})();
