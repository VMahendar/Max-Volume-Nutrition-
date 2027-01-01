
const mvnDisplayPackWeight = value => String(value??'').replace(/(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?)\b/gi,(_,n)=>Number((Number(n)*0.45359237).toFixed(2))+' kg').replace(/(\d+(?:\.\d+)?\s*(?:kg|g))\s+(?:bucket|jar|tub)\b/gi,'$1');
/* Max Volume Nutrition — customer storefront and dealer enquiries.
   Prices are customer-facing INR amounts. Wholesale prices must NEVER be embedded in public JS. */
const PHONE="917708830513";
const P=[
{id:"whey",name:"Potency Whey",cat:"whey",size:"5 lbs",featuredIndex:1,variants:[{label:"Chocolate · 5 lbs",price:4600,mrp:8599,img:null},{label:"Coffee · 5 lbs",price:4600,mrp:8599,img:"assets/mvn-owner-potency-whey-coffee-5lb.webp"}],desc:"Premium whey protein for daily training and recovery.",img:""},
{id:"mass",name:"Nitro Mass",cat:"mass",featuredIndex:1,variants:[{label:"3 kg · Double Rich Chocolate",price:2100,mrp:4299,img:"assets/unicorn-pro-series-nitro-mass-3kg-double-rich-chocolate-cutout.webp"},{label:"5 kg · Bucket",price:3499,mrp:6580,img:"assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp"}],desc:"Mass gainer available in two pack sizes.",img:""},
{id:"pre",name:"Sturdy Pre-Workout",cat:"pre",variants:[{label:"Watermelon · 250 g",price:1800,mrp:2199,img:"assets/sturdy-watermelon-front.webp",images:[{src:"assets/sturdy-watermelon-front.webp",label:"Front"},{src:"assets/sturdy-watermelon-back.webp",label:"Original back label"}]}],desc:"Pre-workout formula for your training routine.",img:""},
{id:"creatine100g",name:"Pro Creatine",cat:"creatine",featuredIndex:0,variants:[{label:"Blueberry · 100 g",price:449,img:"assets/mvn-owner-pro-creatine-blueberry-100g.png"},{label:"Cranberry · 100 g",price:449,img:null}],desc:"Unicorn Pro Series Pro Creatine 100 g. Choose your exact flavour.",img:null},
{id:"vitamins",name:"Musclevite Multivitamin",cat:"vitamins",variants:[{label:"60 tablets",price:400,img:"assets/mvn-owner-musclevite-60-tabs.webp",images:[{src:"assets/mvn-owner-musclevite-60-tabs.webp",label:"Front of bottle",alt:"Unicorn Pro Series Musclevite Multivitamin 60 tablets front bottle"},{src:"assets/musclevite-facts-20261116.webp",label:"Supplement facts",alt:"Original Musclevite 60-tablet supplement facts panel"},{src:"assets/musclevite-back.webp",label:"Directions and batch label",alt:"Original Musclevite directions, batch and printed MRP label"}]}],desc:"Multivitamin and multimineral supplement. Each bottle contains 60 tablets.",img:""}
];

P.push(...[{"id": "catalog-globtech-creatine", "name": "Creatine Monohydrate", "brand": "Globe-Tech Nutrition", "cat": "creatine", "desc": "Globe-Tech Creatine Monohydrate, Unflavored, 400 g. Refer to the current pack for ingredients and serving directions.", "img": "assets/globtech-creatine-monohydrate-official.webp", "variants": [{"label": "400 g · Unflavored", "price": 1999, "img": "assets/globtech-creatine-monohydrate-official.webp", "images": [{"src": "assets/globtech-creatine-monohydrate-official.webp", "label": "Official front pack", "alt": "Globe-Tech 400 g · Unflavored official product pack"}], "mrp": 2499}]},{"id": "catalog-globtech-crea-pump", "name": "Crea Pump", "brand": "Globe-Tech Nutrition", "cat": "creatine", "desc": "Globe-Tech Crea Pump, Pineapple Charge, 300 g. A creatine, amino and electrolyte formula. Confirm the current pack label before ordering.", "img": "assets/globtech-crea-pump-official.webp", "variants": [{"label": "300 g · Pineapple Charge", "price": 1800, "img": "assets/globtech-crea-pump-official.webp", "images": [{"src": "assets/globtech-crea-pump-official.webp", "label": "Official front pack", "alt": "Globe-Tech 300 g · Pineapple Charge official product pack"}], "mrp": 2999}]},{"id": "catalog-globtech-amino", "name": "Amino Lean Edge", "brand": "Globe-Tech Nutrition", "cat": "amino", "desc": "Globe-Tech Amino Lean Edge, Tropical Guava, 300 g. An amino acid and electrolyte supplement. Check the current pack for ingredients and directions.", "img": "assets/globtech-amino-lean-edge-official.webp", "variants": [{"label": "300 g · Tropical Guava", "price": 2600, "img": "assets/globtech-amino-lean-edge-official.webp", "images": [{"src": "assets/globtech-amino-lean-edge-official.webp", "label": "Official front pack", "alt": "Globe-Tech 300 g · Tropical Guava official product pack"}], "mrp": 3999}]},{"id": "catalog-globtech-force-1", "name": "Force 1 Pre-Workout", "brand": "Globe-Tech Nutrition", "cat": "pre", "desc": "Globe-Tech Force 1 pre-workout in Pineapple Voltage or Red Fusion Berry, 400 g. Check caffeine, ingredients and serving guidance on the current pack.", "img": "assets/globtech-f1-2-official.webp", "variants": [{"label": "400 g · Pineapple Voltage", "price": 2600, "img": "assets/globtech-f1-2-official.webp", "images": [{"src": "assets/globtech-f1-2-official.webp", "label": "Official front pack", "alt": "Globe-Tech 400 g · Pineapple Voltage official product pack"}], "mrp": 4199}, {"label": "400 g · Red Fusion Berry", "price": 2600, "img": "assets/globtech-force-1-red-official.webp", "images": [{"src": "assets/globtech-force-1-red-official.webp", "label": "Official front pack", "alt": "Globe-Tech 400 g · Red Fusion Berry official product pack"}], "mrp": 4199}]}]);

// Keep Globe-Tech first in the default all-brands product listing.
P.sort((a,b)=>Number(b.brand==='Globe-Tech Nutrition')-Number(a.brand==='Globe-Tech Nutrition'));
/* The eight invoice-verified packs only; current stock remains subject to confirmation. */
const retailVariantIds={whey:['whey-chocolate','whey-coffee'],mass:['mass-3kg','mass-5kg'],pre:['pre-watermelon'],creatine100g:['creatine-blueberry-100g','creatine-cranberry-100g'],vitamins:['musclevite-pack']};
Object.assign(retailVariantIds,{"catalog-globtech-creatine": ["globtech-creatine-unflavored"], "catalog-globtech-crea-pump": ["globtech-crea-pump-pineapple"], "catalog-globtech-amino": ["globtech-amino-guava"], "catalog-globtech-force-1": ["globtech-force-pineapple", "globtech-force-berry"]});
let retailShippingPaise=null;
async function refreshRetailPrices(){
 const response=await fetch('/api/retail/catalog',{cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Current prices are unavailable. Please reconnect and try again.');
 const data=await response.json();
 if(!Array.isArray(data.products)||data.tier!=='retail')throw Error('Current retail prices could not be verified.');
 let changed=retailShippingPaise!==data.shippingPaise;
 retailShippingPaise=Number.isSafeInteger(data.shippingPaise)&&data.shippingPaise>=0?data.shippingPaise:null;
 const mappedIds=new Set(Object.entries(retailVariantIds).filter(([id])=>!id.startsWith('catalog-')).flatMap(([,ids])=>ids));
 for(const product of data.products){
  const packs=(product.variants||[]).filter(v=>v.pricePaise===null||(Number.isSafeInteger(v.pricePaise)&&v.pricePaise>0));
  if(!packs.length)continue;
  const core=P.find(p=>!p.id.startsWith('catalog-')&&packs.some(v=>retailVariantIds[p.id]?.includes(v.id)));
  if(core){if(core.name!==product.name||core.brand!==product.brand)changed=true;core.name=product.name;core.brand=product.brand;for(const [i,v] of core.variants.entries()){const current=packs.find(pack=>pack.id===retailVariantIds[core.id][i]);const exact=current?.image||'';if(v.img!==exact)changed=true;v.img=exact;v.images=current?.images||[];}}
  if(packs.every(v=>mappedIds.has(v.id)))continue;
  const id='catalog-'+product.id;if(!/^[a-z0-9-]+$/.test(id))continue;
  let item=P.find(p=>p.id===id);if(!item){item={id,name:product.name,brand:product.brand,cat:({'protein':'whey','mass gainer':'mass','pre-workout':'pre','multivitamin':'vitamins','vitamins':'vitamins','whey':'whey','mass':'mass','pre':'pre','creatine':'creatine','amino':'amino'})[String(product.category).toLowerCase()]||'other',desc:product.description||product.subtitle||'',img:product.image||'',variants:[]};P.push(item);changed=true;}
  if(item.name!==product.name||item.brand!==product.brand||item.desc!==(product.description||product.subtitle||'')||item.img!==(product.image||''))changed=true;
  item.name=product.name;item.brand=product.brand==='Britpro'?'Britpro London':product.brand;item.desc=product.description||product.subtitle||'';item.img=product.image||'';
  const previous=new Map(item.variants.map((v,i)=>[retailVariantIds[id]?.[i],v]));
  changed=true;
  const ids=[...(retailVariantIds[id]||[])];for(const v of packs)if(!ids.includes(v.id))ids.push(v.id);
  item.variants=ids.map(variantId=>{const v=packs.find(x=>x.id===variantId);return v?{...previous.get(v.id),label:v.label,price:v.pricePaise===null?null:v.pricePaise/100,img:v.image||'',images:v.images||[],...(Number.isSafeInteger(v.mrpPaise)?{mrp:v.mrpPaise/100}:{})}:{...previous.get(variantId),label:previous.get(variantId)?.label||'Unavailable',price:null,stock:0,img:'',images:[]};});retailVariantIds[id]=ids;
 }
 const variants=new Map(data.products.flatMap(p=>p.variants||[]).map(v=>[v.id,v]));
 const updates=P.flatMap(p=>p.variants.map((v,index)=>{const current=variants.get(retailVariantIds[p.id][index]);if(!current||(current.pricePaise!==null&&(!Number.isSafeInteger(current.pricePaise)||current.pricePaise<=0)))return {v,current:{pricePaise:null,stock:0,label:v.label}};return {v,current}}));
 for(const {v,current} of updates){
  const price=current.pricePaise===null?null:current.pricePaise/100;
  const actualMrp=Number.isSafeInteger(current.mrpPaise)&&current.mrpPaise>current.pricePaise?current.mrpPaise/100:null;
  const comparison=actualMrp===null&&price!==null&&current.referencePriceSource==='All Time Nutrition regular website price'&&Number.isSafeInteger(current.referencePricePaise)&&current.referencePricePaise>current.pricePaise;
  const mrp=actualMrp??(comparison?current.referencePricePaise/100:null);
  if(v.price!==price||(v.mrp??null)!==mrp||Boolean(v.atnComparison)!==comparison)changed=true;
  v.atnComparison=comparison;
  const stock=Number.isSafeInteger(current.stock)&&current.stock>=0?current.stock:null;
  if(v.stock!==stock||v.catalogLabel!==current.label)changed=true;
  v.stock=stock;v.catalogLabel=current.label||v.label;v.gifts=Array.isArray(current.gifts)?current.gifts:[];
  v.price=price;delete v.mrp;if(mrp!==null)v.mrp=mrp;
 }
 return changed;
}
const $=id=>document.getElementById(id);
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>"₹"+Number(n).toLocaleString("en-IN");
let cat="all",q="",cart={},mode="retail";
const isShowcaseHome=document.body.classList.contains('mvn-showcase-home');
const isFullShop=document.body.classList.contains('mvn-full-shop');
const shopRouteParams=isFullShop?new URLSearchParams(location.search):null;
if(isFullShop){
 const requestedCat=shopRouteParams.get('cat');
 if(['all','whey','mass','pre','creatine','vitamins','amino'].includes(requestedCat))cat=requestedCat;
 q=(shopRouteParams.get('q')||'').slice(0,120);
}
const brandNames={unicorn:"Unicorn Pro Series",globtech:"Globe-Tech Nutrition",britpro:"Britpro London",international:"International Protein"};
let brandFilter=Object.hasOwn(brandNames,shopRouteParams?.get("brand"))?shopRouteParams.get("brand"):"all";
let shopGoal="",priceRange="all",recent=[],appliedOffer=null,availableOffers=[];
const offerSurface=document.body.classList.contains("app-store")?"app":"web";
const cartSignature=()=>JSON.stringify(Object.entries(cart).sort().map(([key,qty])=>[key,qty,getItem(key)?.v.price]));
const categoryNames={all:"ALL PRODUCTS",whey:"WHEY PROTEIN",mass:"MASS GAINERS",pre:"PRE-WORKOUT",creatine:"CREATINE",vitamins:"VITAMINS",amino:"AMINO & INTRA-WORKOUT"};
const priceLabels={all:"All prices",under1000:"Under ₹1,000","1000to3000":"₹1,000 – ₹3,000",over3000:"Over ₹3,000"};
function matchesPrice(v){return priceRange==="all"||(Number.isFinite(v.price)&&((priceRange==="under1000"&&v.price<1000)||(priceRange==="1000to3000"&&v.price>=1000&&v.price<=3000)||(priceRange==="over3000"&&v.price>3000)))}
const finder=$("supplementFinder");
const finderCategory=$("finderCategory");
const finderBudget=$("finderBudget");
const finderFlavour=$("finderFlavour");
const finderSize=$("finderSize");
const finderAvailability=$("finderAvailability");
let finderLive=false;

function finderPackFacts(v){
 const parts=(v.catalogLabel||v.label).split('·').map(part=>part.trim());
 const sizePattern=/^(\d+(?:\.\d+)?)\s*(kg|g|lbs?|tablets?|capsules?|servings?)(?:\s+(?:bucket|box|pouch|bottle|jar))?$/i;
 const sizePart=parts.find(part=>sizePattern.test(part));
 const sizeMatch=sizePart?.match(sizePattern);
 const size=sizeMatch?sizeMatch[1]+' '+sizeMatch[2].toLowerCase().replace(/^lbs$/,'lb'):'';
 const flavour=parts.find(part=>part!==sizePart&&!/^(?:bucket|box|pouch|bottle|jar)$/i.test(part))||'';
 return {size,flavour};
}
function finderStock(v){return v.stock===0?'out':v.stock>0&&Number.isFinite(v.price)?'stock':'confirm'}
function finderStockLabel(v){return !finderLive?(Number.isSafeInteger(v.stock)?(v.stock>0?'In stock':'Out of stock'):'Checking stock…'):({stock:'In stock',out:'Out of stock',confirm:'Temporarily unavailable'})[finderStock(v)]}
function matchesFinder(p,v){
 if(!finder)return true;
 const budget=finderBudget.valueAsNumber;
 const {flavour,size}=finderPackFacts(v);
 const stockStatus=finderStock(v);
 const goalCategories={muscle:['whey','creatine'],gain:['mass'],performance:['creatine','pre','amino'],daily:['whey','vitamins']};
 if(shopGoal&&!goalCategories[shopGoal]?.includes(p.cat))return false;
 const query=q.trim().toLowerCase().split(/\s+/);
 const searchable=(p.name+' '+(p.brand||'')+' '+p.cat+' '+(v.catalogLabel||v.label)).toLowerCase();
 return query.every(word=>searchable.includes(word))
  && (!Number.isFinite(budget)||(finderLive&&budget>0&&Number.isFinite(v.price)&&v.price<=budget))
  && (!finderFlavour.value||flavour===finderFlavour.value)
  && (!finderSize.value||size===finderSize.value)
  && (!finderAvailability.value||(finderLive&&stockStatus===finderAvailability.value));
}
function finderOptions(select,label,values){
 const selected=select.value;
 select.replaceChildren(new Option(label,''),...values.map(value=>new Option(value,value)));
 select.value=values.includes(selected)?selected:'';
}
function syncFinder(){
 if(!finder)return;
 const packs=P.flatMap(product=>visiblePackOptions(product).map(({v})=>finderPackFacts(v)));
 const values=key=>[...new Set(packs.map(pack=>pack[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 finderOptions(finderFlavour,'Any flavour',values('flavour'));
 finderOptions(finderSize,'Any size',values('size'));
 finderCategory.value=cat;
}
function finderOptionsFor(p){
 const options=visiblePackOptions(p);
 return finder?options.filter(({v})=>matchesPrice(v)&&matchesFinder(p,v)):options;
}
if(finder){
 finderCategory.replaceChildren(...Object.entries(categoryNames).map(([value,label])=>new Option(label.charAt(0)+label.slice(1).toLowerCase(),value)));
 finderBudget.disabled=true;
 $("finderStatus").textContent='Checking current prices and stock…';
 finderCategory.onchange=()=>{cat=finderCategory.value;render()};
 for(const control of [finderBudget,finderFlavour,finderSize,finderAvailability])control.addEventListener('input',render);
 $("finderReset").onclick=resetFilters;
 finder.hidden=false;
}

const failedPackPhotos=new Set();
function visiblePackOptions(p){
 if(p.id==='vitamins')return []; // Owner requested hiding standalone Unicorn multivitamin; keep inventory and combo gifts.
 // A missing or broken photograph must not hide a real, priced supplement.
 // Keep exact-size/flavour product photos optional; never substitute another pack.
 if(document.body.dataset.mvnPage==="shop"&&p.id.startsWith("catalog-xmas26-"))return [];
 return p.variants.map((v,i)=>({v,i})).filter(({v})=>v.price===null?(!p.id.startsWith("catalog-xmas26-")&&v.stock!==0):(Number.isFinite(v.price)&&v.price>0));
}
function displayVariant(p){
 const options=visiblePackOptions(p),matching=finderOptionsFor(p).filter(({v})=>matchesPrice(v));
 return (matching.find(({i})=>i===(p.featuredIndex||0))??matching[0]??options[0])?.i;
}
function hideFailedPackPhoto(img){
 const src=img.getAttribute('src');
 if(!src||failedPackPhotos.has(src))return;
 failedPackPhotos.add(src);
 render();
 renderPurchasedPacks();
 renderPurchasedPromos();
 renderRecent();
}
try{const saved=JSON.parse(localStorage.getItem("mvn-recent-v1")||"[]");if(Array.isArray(saved))recent=[...new Set(saved.filter(id=>P.some(p=>p.id===id)))].slice(0,4)}catch{}
function renderRecent(){
 const section=$("recentSection");if(!section)return;
 const products=recent.map(id=>P.find(item=>item.id===id)).filter(p=>p&&visiblePackOptions(p).length);
 section.hidden=!products.length;
 $("recentProducts").replaceChildren(...products.map(p=>{
  const id=p.id,index=displayVariant(p),v=p.variants[index],button=document.createElement("button");
  button.type="button";button.className="recent-product";
  const image=coverImage(p,index);
  if(image){const img=document.createElement("img");img.src=image;img.alt="";img.loading="lazy";img.onerror=()=>img.hidden=true;button.append(img)}
  const name=document.createElement("strong");name.textContent=p.name;
  const price=document.createElement("span");price.textContent=v.label+" · "+(v.price===null?"Price on WhatsApp":money(v.price));
  button.append(name,price);button.onclick=()=>showDetail(id);return button;
 }));
}
try{const v=JSON.parse(localStorage.getItem("mvn-cart-v2")||"{}");if(v&&typeof v==="object")cart=v}catch(e){}
function getItem(k){if(!/^[a-z0-9-]+\|[0-9]+$/.test(k))return null;const [id,i]=k.split("|");const p=P.find(x=>x.id===id),v=p&&p.variants[Number(i)];return p&&v&&Number.isFinite(v.price)&&v.price>0?{p,v}:null}
cart=Object.fromEntries(Object.entries(cart).filter(([k,v])=>/^[a-z0-9-]+\|[0-9]+$/.test(k)&&Number.isSafeInteger(v)&&v>0&&v<=999));
function persist(){try{localStorage.setItem("mvn-cart-v2",JSON.stringify(cart))}catch{}drawCart()}
function packCartQuantity(variantId){return Object.entries(cart).reduce((sum,[key,qty])=>{const [id,i]=key.split('|');return sum+(retailVariantIds[id]?.[Number(i)]===variantId?qty:0)},0)}
function cartLimit(v){return Number.isSafeInteger(v.stock)?Math.min(99,Math.max(0,v.stock)):0}
async function addVerifiedPack(variantId,quantity=1,expectedPrice){
 await refreshRetailPrices();
 const pack=purchasedPack(variantId);
 if(!pack||!Number.isFinite(pack.v.price)||pack.v.price<=0)throw Error('This pack is unavailable. Please select another pack.');
 if(expectedPrice!==undefined&&Math.round(pack.v.price*100)!==expectedPrice)throw Error('Price updated. Please review the current price and try again.');
 if(!Number.isSafeInteger(quantity)||quantity<1||packCartQuantity(variantId)+quantity>cartLimit(pack.v))throw Error('Requested quantity exceeds available stock or the 100-pack enquiry limit.');
 const key=pack.p.id+'|'+pack.i;cart[key]=(cart[key]||0)+quantity;
 persist();render();openBag();return pack;
}
function coverImage(p,i){return p.variants[Number(i)]?.img||""}
function swapPhoto(host,src,name){
 if(!host)return;
 let img=host.querySelector("img"),placeholder=host.querySelector(".placeholder");
 if(!placeholder){placeholder=document.createElement("div");placeholder.className="placeholder";placeholder.textContent="Verified pack photo coming soon";host.appendChild(placeholder)}
 if(!src){if(img)img.hidden=true;placeholder.hidden=false;return}
 if(!img){img=document.createElement("img");img.loading="lazy";img.alt=name;host.insertBefore(img,placeholder)}
 img.onerror=()=>{img.hidden=true;placeholder.hidden=false;hideFailedPackPhoto(img)};
 img.onload=()=>{img.hidden=false;placeholder.hidden=true};
 // A hidden lazy image may never load; this is an explicit pack selection, not a grid preload.
 img.loading="eager";img.hidden=true;placeholder.hidden=false;img.removeAttribute("srcset");img.src=src;if(img.complete&&img.naturalWidth>0){img.hidden=false;placeholder.hidden=true;}
}
function bestRetailOffer(v){
 const subtotal=Math.round(v.price*100);let best=null;
 for(const campaign of availableOffers){if(Date.parse(campaign.endsAt)<=Date.now()||subtotal<campaign.minimumPaise||!/^[A-Z0-9-]{3,30}$/.test(campaign.code))continue;let discount=campaign.type==='percent'?Math.floor(subtotal*campaign.amount/100):campaign.amount;if(campaign.capPaise>0)discount=Math.min(discount,campaign.capPaise);discount=Math.min(discount,subtotal);if(!best||discount>best.discount)best={campaign,discount};}
 return best;
}
function retailOfferMarkup(v){
 const subtotal=Math.round(v.price*100),best=bestRetailOffer(v);
 return best?'<div class="retail-offer-price"><span class="limited-deal-label">LIMITED '+(best.campaign.occasion?.toLowerCase().includes('diwali')?'DIWALI':'RETAIL')+' OFFER</span><strong>'+money((subtotal-best.discount)/100)+'</strong><span>Code '+best.campaign.code+' at checkout</span><span>Valid through '+new Date(Date.parse(best.campaign.endsAt)-1).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'})+'</span></div>':'';
}
function enquiryURL(p,v,qty=1){return "https://wa.me/"+PHONE+"?text="+encodeURIComponent("Hello Max Volume Nutrition, I would like to order "+(p.brand||"Unicorn Pro Series")+" "+p.name+" — "+v.label+". Quantity: "+qty+"."+(v.price!==null?" Listed price: "+money(v.price)+".":"")+(isChristmasPack(p,v)?" Please confirm the Christmas offer and free gifts.":" Please confirm availability."));}
function priceMarkup(v){
 if(v.price===null)return '<div class="price-main"><b class="selling-price quote-price">Price on WhatsApp</b></div><small class="selling-caption">Message us for current price and order details</small>';
 const hasMrp=Number.isSafeInteger(v.mrp)&&v.mrp>v.price;
 const percent=hasMrp?(v.atnComparison?Math.floor:Math.round)((v.mrp-v.price)*100/v.mrp):0;
 return '<div class="price-main"><b class="selling-price">'+money(v.price)+'</b>'+
 (hasMrp?'<del class="mrp-value">'+(v.atnComparison?'Regular price ':'MRP ')+money(v.mrp)+'</del>':'')+
 '</div>'+(hasMrp?'<span class="discount-value" style="background:#e6f7eb!important;color:#087637!important">'+percent+(v.atnComparison?'% LESS · SAVE ':'% OFF · SAVE ')+money(v.mrp-v.price)+'</span>':'')+
 '<small class="selling-caption">Regular retail price</small>'+retailOfferMarkup(v);
}
function appPriceMarkup(v){
 if(v.price===null)return '<strong class="price-current">Price on WhatsApp</strong>';
 const offer=bestRetailOffer(v),regular=Math.round(v.price*100);
 if(offer){const end=new Date(Date.parse(offer.campaign.endsAt)-1).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'});return '<span class="app-price-offer-label">'+safe(offer.campaign.occasion||'Retail offer')+'</span><strong class="price-current price-current--promo">'+money((regular-offer.discount)/100)+'</strong><span class="price-original">Regular <del>'+money(v.price)+'</del></span><span class="price-note">With code '+safe(offer.campaign.code)+' at checkout · through '+safe(end)+'</span>';}
 return '<strong class="price-current">'+money(v.price)+'</strong>'+(Number.isSafeInteger(v.mrp)&&v.mrp>v.price?'<span class="price-original">'+(v.atnComparison?'Regular price ':'MRP ')+'<del>'+money(v.mrp)+'</del></span>':'')+'<span class="price-note">Regular selling price</span>';
}
function purchasedPack(variantId){for(const p of P){const i=retailVariantIds[p.id]?.indexOf(variantId);if(i!==undefined&&i>=0&&p.variants[i])return {p,i,v:p.variants[i]};}return null;}
// Only the small retail grid uses reduced photo derivatives; the product detail
// gallery and zoom still display the owner's full-resolution original artwork.
const smallCardImages={
 'assets/sturdy-watermelon-front.webp':'assets/sturdy-watermelon-front-card.webp',
 'assets/mvn-hero-whey-cutout.png':'assets/mvn-hero-whey-cutout-card.webp?v=20261124-intact-cap',
 'assets/mvn-hero-nitro-cutout.png':'assets/mvn-hero-nitro-cutout-card.webp'
};
/* Crawlable product-detail links complement the existing quick-detail modal and cart. */
const packLabelFacts=Object.freeze({
 'creatine-blueberry-100g':'33 servings per pack',
 'whey-coffee':'24 g protein · 5.5 g BCAAs · 70 servings per pack',
 'mass-3kg':'30 servings per pack',
 'mass-5kg':'50 servings per pack',
 'musclevite-pack':'60 tablets per bottle',
 "globtech-creatine-unflavored":"5 g creatine monohydrate · 80 servings per pack",
 "globtech-crea-pump-pineapple":"5 g creatine monohydrate · 30 servings per pack",
 "globtech-amino-guava":"6 g EAA/BCAA matrix · 30 servings per pack",
 "globtech-force-pineapple":"40 half / 20 full servings · 400 g",
 "globtech-force-berry":"40 half / 20 full servings · 400 g"
});
const seoProductDetailUrls=Object.freeze({whey:'potency-whey.html',mass:'nitro-mass.html',pre:'sturdy-pre-workout.html',creatine100g:'pro-creatine.html',vitamins:'musclevite-multivitamin.html'});
const globtechBrochureNutrition=Object.freeze({"globtech-creatine-unflavored":{"serving":"5 g (1 rounded teaspoon) · 80 servings per container","columns":["Ingredient","Per 5 g"],"rows":[["Creatine Monohydrate","5 g"]],"note":"Other ingredients: None, as stated in the brochure."},"globtech-crea-pump-pineapple":{"serving":"1 scoop (10 g) · 30 servings per container","columns":["Active ingredient","Per 10 g (approx.)","Per 100 g (approx.)"],"rows":[["Creatine Monohydrate","5 g","50 g"],["Citrulline DL-Malate","3 g","30 g"],["L-Arginine","0.850 g","8.500 g"],["Dicalcium Phosphate","0.175 g","1.750 g"],["Trimagnesium Phosphate","0.175 g","1.750 g"],["Dipotassium Phosphate","0.175 g","1.750 g"],["Natural & Artificial Flavours","0.500 g","5.000 g"],["Coconut Water Powder","0.120 g","1.200 g"]],"note":"The brochure groups citrulline and arginine under the nitric oxide precursor matrix and the three phosphates under the electrolyte complex."},"globtech-amino-guava":{"serving":"1 scoop (10 g) · 30 servings per container","columns":["Active ingredient","Per 10 g (approx.)","Per 100 g (approx.)"],"rows":[["9 EAA / BCAA Performance Matrix","6 g","60 g"],["Muscle Recovery Complex","3.5 g","35 g"],["Electrolyte Complex","0.525 g","5.25 g"],["Dicalcium Phosphate","0.175 g","1.7 g"],["Trimagnesium Phosphate","0.175 g","1.7 g"],["Dipotassium Phosphate","0.175 g","1.7 g"]],"note":"Muscle Recovery Complex lists L-Carnitine L-Tartrate, Taurine and mTOR-X Growth Complex™; separate quantities are not stated. Values follow the brochure."},"globtech-force-pineapple":{"serving":"10 g half serving / 20 g full serving · 40 / 20 servings per container","columns":["Active ingredient","Per 10 g","Per 20 g"],"rows":[["L-Citrulline (fermented)","4000 mg","8000 mg"],["Beta-Alanine","1600 mg","3200 mg"],["Betaine Anhydrous","1250 mg","2500 mg"],["Creatine Monohydrate","2000 mg","4000 mg"],["L-Tyrosine","500 mg","1000 mg"],["Caffeine Anhydrous","200 mg","400 mg"],["L-Theanine","90 mg","180 mg"],["Theobromine","50 mg","100 mg"],["AstraGin®","25 mg","50 mg"],["Pink Salt","150 mg","300 mg"]],"note":"Contains caffeine. The quantities above reproduce the brochure; they are not a dosage recommendation. Follow the current pack warnings and directions."},"globtech-force-berry":{"serving":"10 g half serving / 20 g full serving · 40 / 20 servings per container","columns":["Active ingredient","Per 10 g","Per 20 g"],"rows":[["L-Citrulline (fermented)","4000 mg","8000 mg"],["Beta-Alanine","1600 mg","3200 mg"],["Betaine Anhydrous","1250 mg","2500 mg"],["Creatine Monohydrate","2000 mg","4000 mg"],["L-Tyrosine","500 mg","1000 mg"],["Caffeine Anhydrous","200 mg","400 mg"],["L-Theanine","90 mg","180 mg"],["Theobromine","50 mg","100 mg"],["AstraGin®","25 mg","50 mg"],["Pink Salt","150 mg","300 mg"]],"note":"Contains caffeine. The quantities above reproduce the brochure; they are not a dosage recommendation. Follow the current pack warnings and directions."}});
function globtechNutritionMarkup(p,index){
 const data=globtechBrochureNutrition[retailVariantIds[p.id]?.[Number(index)]];if(!data)return '';
 return '<p>'+safe(data.serving)+'</p><div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:12px;text-align:left"><thead><tr>'+data.columns.map(x=>'<th scope="col" style="padding:7px;border-bottom:1px solid #ccc">'+safe(x)+'</th>').join('')+'</tr></thead><tbody>'+data.rows.map(row=>'<tr>'+row.map(x=>'<td style="padding:7px;border-bottom:1px solid #ddd">'+safe(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p>'+safe(data.note)+'</p><small>Source: supplied Glob-Tech product brochure. Confirm the current physical label before use.</small>';
}
function packFacts(p,index){const fact=packLabelFacts[retailVariantIds[p.id]?.[Number(index)]];return fact?"Pack label: "+fact:"";}

/* Exact selected pack, current retail price, verified MRP and serving count. */
function isChristmasPack(p,v){return Date.now()<Date.parse('2027-01-01T00:00:00+05:30')&&p.id?.startsWith('catalog-xmas26-')&&/free /i.test(v.label||'');}
function giftListMarkup(v,quantity=1){
 const gifts=Array.isArray(v.gifts)?v.gifts:[];
 if(!gifts.length)return '';
 return '<div class="mvn-included-gifts"><b>Included free gifts</b><ul>'+gifts.map(g=>'<li><img src="'+safe(g.image)+'" alt="'+safe(g.name)+'" width="48" height="48"><span>'+safe(g.name)+(quantity>1?' × '+quantity:'')+'</span><strong>FREE ₹0</strong></li>').join('')+'</ul></div>';
}
function shopCardPrice(p,index){
 const v=p.variants[Number(index)];
 if(!isFullShop||document.body.classList.contains('app-store')||!Number.isFinite(v.price)||v.price<=0){const servings=packFacts(p,index).match(/(\d+) servings per pack/i);const amount=servings&&Number(servings[1])>0?Math.round(v.price/Number(servings[1])):null;return priceMarkup(v)+(amount!==null?'<span class="shop-per-serving" style="display:inline-flex;margin-top:6px;padding:4px 8px;border-radius:999px;background:#e6f7eb;color:#087637;font-weight:700">'+money(amount)+'/serving</span>':'');}
 const hasMrp=Number.isFinite(v.mrp)&&v.mrp>v.price;
 const off=hasMrp?Math.floor((v.mrp-v.price)*100/v.mrp):0;
 const servings=packFacts(p,index).match(/(\d+) servings per pack/i);
 const perServing=servings&&Number(servings[1])>0?'<span class="shop-per-serving">'+money(Math.round(v.price/Number(servings[1])))+'/serving</span>':'';
 return (isChristmasPack(p,v)?'<span class="mvn-seasonal-deal">LIMITED-TIME CHRISTMAS OFFER</span>':'')+'<div class="shop-price-cluster"><div class="shop-price-line"><b class="selling-price">'+money(v.price)+'</b>'+
 (hasMrp?'<del class="mrp-value">'+(v.atnComparison?'Regular price ':'MRP ')+money(v.mrp)+'</del><span class="mvn-card-percent" style="background:#e6f7eb!important;color:#087637!important">'+off+(v.atnComparison?'% LESS':'% OFF')+'</span>':'')+'</div><div class="mvn-card-price-extras">'+
 (hasMrp?'<span class="mvn-card-savings">Save '+money(v.mrp-v.price)+'</span>':'')+'<small class="mvn-card-tax">Inclusive of all taxes</small></div>'+perServing+'</div>'+(isChristmasPack(p,v)?'<span class="mvn-card-freegift">'+safe(v.label.match(/free .+/i)?.[0]||'See included gifts')+'</span>'+giftListMarkup(v):'')+retailOfferMarkup(v);
}
function shopCardFacts(p,index){
 const facts=packFacts(p,index);
 if(!isFullShop||document.body.classList.contains('app-store'))return safe(facts);
 return facts.replace(/^Pack label: /,'').split(' · ').filter(Boolean).map(fact=>'<span class="shop-fact-pill">'+safe(fact)+'</span>').join('');
}

function card(p){
const featured=displayVariant(p);const originalCover=coverImage(p,featured);const cover=failedPackPhotos.has(originalCover)?'':originalCover;const thumbnail=smallCardImages[cover]||cover;const pic=cover?'<img loading="lazy" decoding="async" src="'+safe(thumbnail)+'"'+(thumbnail!==cover?' srcset="'+safe(thumbnail)+' 1x, '+safe(cover)+' 2x"':'')+' alt="'+safe([p.brand||'Unicorn Pro Series',p.name,p.variants[featured]?.catalogLabel||p.variants[featured]?.label].filter(Boolean).join(' · '))+'"><div class="placeholder" hidden><b>'+safe(p.name)+'</b>Photo coming soon</div>':'<div class="placeholder"><b>'+safe(p.name)+'</b>Correct pack photo being verified</div>';
return '<article class="card"><div class="photo '+(p.brand==='Globe-Tech Nutrition'?'gt-pack':'')+'">'+pic+'</div><div class="info"><small>'+safe(p.brand||'Unicorn Pro Series')+'</small><h3>'+(seoProductDetailUrls[p.id]?'<a href="'+safe(seoProductDetailUrls[p.id])+'">'+safe(p.name)+'</a>':(typeof retailVariantIds[p.id]?.[featured]==='string'&&!p.id.startsWith('catalog-xmas26-')&&p.variants[featured]?.price>0?'<a href="/products/'+safe(retailVariantIds[p.id][featured])+'">'+safe(p.name)+'</a>':safe(p.name)))+'</h3><p>'+safe(p.desc)+'</p><label class="variant-label" for="v-'+p.id+'">FLAVOUR / PACK SIZE</label><select id="v-'+p.id+'" class="variant">'+finderOptionsFor(p).map(({v,i})=>'<option value="'+i+'"'+(i===featured?' selected':'')+'>'+safe(mvnDisplayPackWeight(v.label))+'</option>').join("")+'</select><div class="price" id="price-'+p.id+'">'+shopCardPrice(p,featured)+'</div>'+'<p class="finder-stock">'+(finderStockLabel(p.variants[featured])||'Checking stock…')+'</p>'+'<p class="pack-label-facts">'+shopCardFacts(p,featured)+'</p><button class="details-link" type="button" data-detail="'+p.id+'">VIEW PRODUCT DETAILS →</button><button class="add" data-id="'+p.id+'"'+(p.variants[featured].price===null?' hidden':'')+(p.variants[featured].stock===0?' disabled':'')+'>'+ (p.variants[featured].stock===0?'OUT OF STOCK':'ADD TO CART')+'</button><a class="quote-action" href="'+safe(enquiryURL(p,p.variants[featured]))+'" target="_blank" rel="noopener noreferrer"'+(p.variants[featured].price===null?'':' hidden')+'>'+'ASK FOR PRICE ON WHATSAPP ↗'+'</a></div></article>';
}

function installCategoryShortcuts(){
 if(document.getElementById('mvn-quick-categories'))return;
 const shop=$('shop');if(!shop)return;
 const nav=document.createElement('nav');nav.className='mvn-quick-categories';nav.id='mvn-quick-categories';
 nav.setAttribute('aria-label','Browse by supplement category');
 nav.innerHTML=window.mvnSafeHTML('<div class="mvn-quick-caption"><strong>SHOP BY CATEGORY</strong><span>Find your supplements fast</span></div><div class="mvn-quick-track">'+[
 ['all','All'],['whey','Whey'],['mass','Mass Gainers'],['creatine','Creatine'],['pre','Pre-workout'],['vitamins','Vitamins'],['amino','Amino']
 ].map(([id,label])=>'<button type="button" data-cat="'+id+'">'+label+'</button>').join('')+'</div>');
 shop.before(nav);
 nav.querySelectorAll('[data-cat]').forEach(button=>button.onclick=()=>setCat(button.dataset.cat));
}

/* Render every invoice-listed variant as an independent, priced pack tile above
   the traditional variant selectors. Both use the same cart key and live API price. */
function renderPurchasedPacks(){
 if(!document.body.classList.contains('app-store'))return;
 let section=$('mvn-purchased-packs');
 if(!section){
  section=document.createElement('section');section.id='mvn-purchased-packs';
  section.className='mvn-purchased-section';
  section.innerHTML=window.mvnSafeHTML('<div class="mvn-purchased-heading"><div><span class="mvn-label">MAX VOLUME NUTRITION · SUPPLEMENT COLLECTION</span><h2>SHOP YOUR EXACT PACK.</h2><p>Browse individual packs with matching photos. Stock is confirmed before fulfilment.</p></div><a href="tel:+917708830513" aria-label="Call Max Volume Nutrition">CALL OUR TEAM ↗</a></div><div id="mvn-purchased-grid" class="mvn-purchased-grid"></div>');
  const title=$('shop').querySelector('.section-title');
  if(title)title.after(section);else $('shop').prepend(section);
 }
 const layout=$('shop').querySelector('.shopping-layout');
 layout.after(section);
 section.querySelector('h2').textContent='Shop supplements';
 section.querySelector('.mvn-purchased-heading p').textContent='Choose your pack and flavour.';
 const all=P.filter(p=>p.id!=='vitamins').flatMap(p=>p.variants.map((v,i)=>({p,v,i}))).filter(({p,v})=>!p.id.startsWith('catalog-xmas26-')||isChristmasPack(p,v)&&Number.isFinite(v.price)&&v.price>0);
 const filtered=all.filter(({p,v})=>(cat==='all'||p.cat===cat)&&matchesPrice(v)&&(p.name+' '+v.label).toLowerCase().includes(q.toLowerCase()));
 const sort=$('sort')?.value||'default';
 if(sort==='low')filtered.sort((a,b)=>a.v.price-b.v.price);
 else if(sort==='high')filtered.sort((a,b)=>b.v.price-a.v.price);
 else if(sort==='name')filtered.sort((a,b)=>(a.p.name+' '+a.v.label).localeCompare(b.p.name+' '+b.v.label));
 const cards=filtered.map(({p,v,i})=>{
  const image=coverImage(p,i),src=failedPackPhotos.has(image)?'':image,label=[p.brand||'Unicorn Pro Series',p.name,v.label].join(' · ');
  const photo=src?'<img src="'+safe(src)+'" alt="'+safe(label)+ ' — product photograph" loading="lazy"><div class="mvn-hd-placeholder" hidden><strong>'+safe(p.name)+'</strong><span>Correct high-resolution pack photo requested</span></div>':'<div class="mvn-hd-placeholder"><span>UNICORN PRO SERIES</span><strong>'+safe(p.name)+'</strong><em>'+safe(mvnDisplayPackWeight(v.label))+'</em><small>1080 × 1080 product photo pending</small></div>';
  const text='Hello Max Volume Nutrition, please confirm the exact pack, current stock and delivery for '+label+'.';
  return {cat:p.cat,markup:'<article class="mvn-purchased-card product-card" data-purchase-pack="'+safe(retailVariantIds[p.id]?.[i]||'')+'"><div class="mvn-purchased-photo '+(p.brand==='Globe-Tech Nutrition'?'gt-pack':'')+'">'+photo+'</div><div class="mvn-purchased-details"><span class="mvn-purchased-brand product-series">'+safe(p.brand||'Unicorn Pro Series')+'</span><h3 class="product-name">'+safe(p.name)+'</h3><p class="product-variant">'+safe(mvnDisplayPackWeight(v.label))+'</p><div class="mvn-purchased-price product-prices">'+appPriceMarkup(v)+'</div><div class="mvn-purchased-actions product-actions"><button type="button" '+(v.price===null?'hidden':'')+' class="product-button product-button--cart" data-pack-add="'+safe(p.id)+'" data-index="'+i+'" data-add="'+safe(retailVariantIds[p.id]?.[i]||'')+'" aria-label="Add '+safe(label)+' to cart">Add to Cart</button><button type="button" class="mvn-detail-btn product-button product-button--details" data-pack-details="'+safe(p.id)+'" data-index="'+i+'" data-details="'+safe(retailVariantIds[p.id]?.[i]||'')+'" aria-label="Details for '+safe(label)+'">Details</button></div><div class="mvn-purchased-secondary"><a href="https://wa.me/'+PHONE+'?text='+encodeURIComponent(text)+'" rel="noopener noreferrer" target="_blank" aria-label="Ask on WhatsApp about '+safe(label)+'">WhatsApp enquiry ↗</a><a href="tel:+917708830513" aria-label="Call about '+safe(label)+'">Call ↗</a></div></div></article>'};
 });
 const html=cat==='all'
  ? Array.from(new Set(['whey','mass','creatine','pre','vitamins',...cards.map(item=>item.cat)]))
   .map(group=>{
    const grouped=cards.filter(item=>item.cat===group);
    if(!grouped.length)return '';
    const titles={whey:'Whey Protein',mass:'Mass Gainers',creatine:'Creatine',pre:'Pre-Workout',vitamins:'Vitamins'};
    const title=titles[group]||'More Supplements';
    const note=group==='mass'?'Nitro Mass 3 kg and 5 kg — choose each pack separately.':group==='whey'?'Choose your whey flavour and exact pack.':'Browse the available packs below.';
    return '<section class="mvn-product-group" data-group="'+safe(group)+'" aria-label="'+safe(title)+'"><header class="mvn-product-group-heading"><span>MAX VOLUME NUTRITION</span><h2>'+safe(title)+'</h2><p>'+safe(note)+'</p></header><div class="mvn-product-group-grid">'+grouped.map(item=>item.markup).join('')+'</div></section>';
   }).join('')
  : cards.map(item=>item.markup).join('');
 section.querySelector('#mvn-purchased-grid').innerHTML=window.mvnSafeHTML(html||'<p class="mvn-empty-packs">No purchased variants match this filter.</p>');
 document.body.classList.toggle('app-catalog-ready',all.length>0);
 section.querySelectorAll('[data-add]').forEach(b=>b.onclick=async()=>{const pack=purchasedPack(b.dataset.add);if(!pack||pack.v.price===null)return;b.disabled=true;try{await addVerifiedPack(b.dataset.add,1,Math.round(pack.v.price*100))}catch(error){alert(error.message);b.disabled=false}});
 section.querySelectorAll('[data-details]').forEach(b=>b.onclick=()=>{const pack=purchasedPack(b.dataset.details);if(pack)showDetail(pack.p.id,pack.i)});
 section.querySelectorAll('.mvn-purchased-photo img').forEach(img=>img.addEventListener('error',()=>hideFailedPackPhoto(img)));
}
function renderPurchasedPromos(){
 const section=$('mvn-purchased-packs')||$('shop');
 const heading=section?.querySelector('.mvn-purchased-heading, .section-title');
 if(!heading)return;
 let host=section.querySelector('.mvn-purchased-promo');
 if(!availableOffers.length){if(host)host.remove();return;}
 if(!host){host=document.createElement('div');host.className='mvn-purchased-promo';heading.after(host)}
 host.innerHTML=window.mvnSafeHTML(availableOffers.filter(c=>Date.parse(c.endsAt)>Date.now()&&Date.parse(c.startsAt)<=Date.now()).map(c=>'<div class="mvn-promo-item"><span>'+safe(c.occasion||'RETAIL OFFER')+'</span><strong>'+safe(c.code)+'</strong><small>'+safe(c.description)+' · One code per cart · Apply at checkout</small><button type="button" data-promo-code="'+safe(c.code)+'">USE OFFER ↗</button></div>').join(''));
 host.querySelectorAll('[data-promo-code]').forEach(b=>b.onclick=()=>{openBag();appliedOffer=null;$('offerCode').value=b.dataset.promoCode;drawCart();$('offerMessage').textContent='Apply the offer code to check your cart discount.';$('offerCode').focus()});
}

// The app feature uses the same pack indexes, pricing and cart as the catalogue.
const appFeaturePacks=['whey-coffee','mass-3kg','mass-5kg','creatine-blueberry-100g'];
let appFeatureSelection=appFeaturePacks[0];
function renderAppProduct(){
 const stage=$("appProductStage");
 if(!stage)return;
 if(document.body.classList.contains('catalogue-app')){stage.hidden=true;return;}
 const packs=P.flatMap(p=>visiblePackOptions(p).map(({v,i})=>({p,v,i,key:retailVariantIds[p.id]?.[i]})))
  .filter(({key})=>appFeaturePacks.includes(key))
  .sort((a,b)=>appFeaturePacks.indexOf(a.key)-appFeaturePacks.indexOf(b.key));
 const selected=packs.find(({key})=>key===appFeatureSelection)??packs[0];
 stage.hidden=!selected||cat!=="all"||!!q.trim()||priceRange!=="all";
 if(stage.hidden)return;
 const {p,v,i,key}=selected;
 stage.innerHTML=window.mvnSafeHTML(`
  <div class="app-product-art" data-family="${safe(p.cat)}">
   <span class="app-product-edition">UNICORN PRO SERIES</span>
   <span class="app-product-type" aria-hidden="true">${safe(p.cat==="mass"?"MASS":p.cat==="creatine"?"CREATINE":"WHEY")}</span>
   <img src="${safe(coverImage(p,i))}" alt="${safe([p.brand||"Unicorn Pro Series",p.name,v.label].join(" · "))}" fetchpriority="high">
  </div>
  <div class="app-product-summary">
   <p class="app-product-kicker">FEATURED COLLECTION</p>
   <h1>${safe(p.name)}</h1>
   <p class="app-product-pack">${safe(mvnDisplayPackWeight(v.label))}</p>
   <div class="app-product-price">${priceMarkup(v)}</div>
   <div class="app-product-picker" role="group" aria-label="Choose a featured pack">
    ${packs.map(item=>`<button type="button" data-feature-pack="${safe(item.key)}" aria-pressed="${item.key===key}"><img src="${safe(coverImage(item.p,item.i))}" alt=""><span>${safe(item.p.name)}<small>${safe(item.v.label)}</small></span></button>`).join("")}
   </div>
   <div class="app-product-actions">
    <button class="app-product-add" type="button">Add to cart <span>${money(v.price)}</span></button>
    <button class="app-product-details" type="button">View product details</button>
   </div>
  </div>`);
 stage.querySelector(".app-product-art img").addEventListener("error",e=>hideFailedPackPhoto(e.currentTarget));
 stage.querySelectorAll("[data-feature-pack]").forEach(button=>button.onclick=()=>{
  appFeatureSelection=button.dataset.featurePack;
  renderAppProduct();
  stage.querySelector('[aria-pressed="true"]')?.focus();
 });
 stage.querySelector(".app-product-add").onclick=async()=>{try{await addVerifiedPack(retailVariantIds[p.id][i],1,Math.round(v.price*100))}catch(error){alert(error.message)}};
 stage.querySelector(".app-product-details").onclick=()=>showDetail(p.id,i);
}


/* Distinct product-first website landing; mobile app retains its own layout. */
let spotlightProduct='whey',spotlightVariant=null,spotlightQty=1;
function renderSpotlight(){
 const section=$('mvnSpotlight');if(!section)return;
 const items=['whey','mass','creatine100g'].map(id=>P.find(p=>p.id===id)).filter(p=>p&&visiblePackOptions(p).some(({i})=>{const src=coverImage(p,i);return src&&!failedPackPhotos.has(src)}));
 if(!items.length){section.hidden=true;return}
 section.hidden=false;
 const p=items.find(p=>p.id===spotlightProduct)||items[0];spotlightProduct=p.id;
 const options=visiblePackOptions(p).filter(({i})=>{const src=coverImage(p,i);return src&&!failedPackPhotos.has(src)});
 if(!options.some(item=>item.i===spotlightVariant))spotlightVariant=options.find(({i})=>i===(p.featuredIndex||0))?.i??options[0]?.i;
 const item=options.find(item=>item.i===spotlightVariant)||options[0];
 if(!item)return;
 const v=item.v,img=$('mvnSpotlightImage'),src=coverImage(p,item.i);
 if(img.getAttribute('src')!==src)img.src=src;
 img.alt=p.name+' '+v.label;
 img.onerror=()=>hideFailedPackPhoto(img);
 $('mvnSpotlightTitle').textContent=p.name;
 $('mvnSpotlightDescription').textContent=p.desc||'Choose your correct pack and order through WhatsApp.';
 $('mvnSpotlightPrice').innerHTML=window.mvnSafeHTML(priceMarkup(v));
 $('mvnSpotlightQty').textContent=spotlightQty;
 $('mvnSpotlightAdd').textContent='ADD TO CART · '+money(v.price*spotlightQty);
 $('mvnSpotlightTabs').innerHTML=window.mvnSafeHTML(items.map(product=>{
  const i=displayVariant(product),photo=coverImage(product,i);
  return '<button type="button" data-mvn-product="'+safe(product.id)+'" aria-pressed="'+String(product.id===p.id)+'">'+
    (photo?'<img src="'+safe(photo)+'" alt="" loading="lazy">':'')+'<span>'+safe(product.name)+'</span></button>';
 }).join(''));
 $('mvnSpotlightTabs').querySelectorAll('[data-mvn-product]').forEach(button=>button.onclick=()=>{spotlightProduct=button.dataset.mvnProduct;spotlightVariant=null;spotlightQty=1;renderSpotlight()});
 $('mvnSpotlightVariants').innerHTML=window.mvnSafeHTML(options.map(({v,i})=>'<button type="button" data-mvn-variant="'+i+'" aria-pressed="'+String(i===item.i)+'"><span>'+safe(mvnDisplayPackWeight(v.label))+'</span><b>'+money(v.price)+'</b></button>').join(''));
 $('mvnSpotlightVariants').querySelectorAll('[data-mvn-variant]').forEach(button=>button.onclick=()=>{spotlightVariant=Number(button.dataset.mvnVariant);spotlightQty=1;renderSpotlight()});
 $('mvnSpotlightMinus').onclick=()=>{spotlightQty=Math.max(1,spotlightQty-1);renderSpotlight()};
 $('mvnSpotlightPlus').onclick=()=>{spotlightQty=Math.min(99,spotlightQty+1);renderSpotlight()};
 $('mvnSpotlightAdd').onclick=async()=>{try{await addVerifiedPack(retailVariantIds[p.id][item.i],spotlightQty,Math.round(v.price*100))}catch(error){alert(error.message)}};
 $('mvnSpotlightDetails').onclick=()=>showDetail(p.id,item.i);
}


/* Compact shop: a single expandable filter panel, with existing controls and handlers. */
function compactShopFilters(){
 if(!isFullShop||document.body.classList.contains('app-store')||!finder||$('mvnShopFilters'))return;
 const shop=$('shop'),bar=shop?.querySelector('.productbar'),brand=shop?.querySelector('.gt-brand-filter'),cats=shop?.querySelector('.cats');
 if(!bar||!brand||!cats)return;
 const panel=document.createElement('details');panel.id='mvnShopFilters';panel.className='mvn-single-filter';
 const summary=document.createElement('summary');summary.textContent='Filter & sort';
 const content=document.createElement('div');content.className='mvn-filter-content';
 panel.append(summary,content);
 const layout=shop.querySelector('.shopping-layout'),results=layout?.querySelector('.collection-results');
 if(!layout||!results)return;
 layout.insertBefore(panel,results);
 const sort=bar.querySelector('.sort-label'),range=$('priceRange'),rangeLabel=shop.querySelector('label[for="priceRange"]');
 content.append(brand,finder);
 const extra=document.createElement('div');extra.className='mvn-filter-extra';
 if(range){const field=document.createElement('label');field.textContent=rangeLabel?.textContent||'Price per pack';field.append(range);extra.append(field);if(rangeLabel)rangeLabel.hidden=true;}
 if(sort)extra.append(sort);
 const goal=document.createElement('label');goal.textContent='Training goal';const goalSelect=document.createElement('select');goalSelect.id='shopGoal';for(const [value,label] of [['','All goals'],['muscle','Build muscle'],['gain','Weight gain'],['performance','Training performance'],['daily','Daily nutrition']])goalSelect.append(new Option(label,value));goalSelect.value=shopGoal;goalSelect.addEventListener('change',()=>{shopGoal=goalSelect.value;render()});goal.append(goalSelect);extra.append(goal);
 content.append(extra);
 const done=document.createElement('button');done.type='button';done.className='mvn-filter-done';done.textContent='Show products';done.addEventListener('click',()=>{panel.open=false;summary.focus();});content.append(done);
 // The category selector in the finder replaces redundant category chips.
 cats.hidden=true;const quick=$('mvn-quick-categories');if(quick)quick.hidden=true;
 const aside=shop.querySelector('.collection-filters');if(aside)aside.hidden=true;
 shop.classList.add('mvn-compact-filters-ready');
}
const compactCardReviewCache=new Map();
function shopReviewProductId(rangeId){
 return ({whey:'potency-whey',mass:'nitro-mass',pre:'sturdy-pre',creatine100g:'pro-creatine',vitamins:'musclevite'})[rangeId]||(rangeId.startsWith('catalog-')?rangeId.slice(8):null);
}
function openShopReviews(p){
 const productId=shopReviewProductId(p.id);if(!productId||!/^[a-z0-9-]+$/.test(productId))return;
 document.getElementById('mvnShopReviewDialog')?.remove();
 const dialog=document.createElement('dialog');dialog.id='mvnShopReviewDialog';dialog.setAttribute('aria-labelledby','mvnShopReviewTitle');
 dialog.innerHTML=window.mvnSafeHTML('<div class="mvn-review-modal-head"><h2 id="mvnShopReviewTitle">Customer reviews</h2><button type="button" data-review-close aria-label="Close reviews">×</button></div><p data-review-product></p><p data-review-summary>Loading reviews…</p><div data-review-list></div><div class="mvn-review-entry"><h3>Write a review</h3><p>Share your own product experience. No website purchase is required.</p><p data-review-login hidden><a>Sign in or create an account to write a review</a></p><form data-review-form hidden><label>Rating<select data-review-field="rating" required><option value="">Select stars</option><option value="5">★★★★★ 5 stars</option><option value="4">★★★★ 4 stars</option><option value="3">★★★ 3 stars</option><option value="2">★★ 2 stars</option><option value="1">★ 1 star</option></select></label><label>Review title<input data-review-field="title" maxlength="120" required></label><label>Your review<textarea data-review-field="body" minlength="20" maxlength="3000" rows="4" required></textarea></label><label class="mvn-review-confirm"><input type="checkbox" data-review-field="experienceConfirmed" required> This review is based on my own product experience.</label><button type="submit">SUBMIT REVIEW</button><button type="button" data-review-delete hidden>Delete my review</button></form><p data-review-status role="status" aria-live="polite"></p></div>');
 document.body.append(dialog);
 const query=s=>dialog.querySelector(s),form=query('[data-review-form]'),status=query('[data-review-status]'),summary=query('[data-review-summary]'),login=query('[data-review-login]'),list=query('[data-review-list]'),submit=form.querySelector('[type=submit]'),del=query('[data-review-delete]');
 // DOMPurify can strip clobbering form names such as title and body. Use stable data attributes.
 const field=name=>form.querySelector('[data-review-field="'+name+'"]');
 query('[data-review-product]').textContent=p.brand+' · '+p.name;
 login.querySelector('a').href='/account.html?reviewProduct='+encodeURIComponent(productId);
 query('[data-review-close]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 const request=async (url,options)=>{const res=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});const data=await res.json();if(!res.ok)throw Error(data.error||'Please try again.');return data;};
 const load=async()=>{
  const info=await request('/api/reviews?productId='+encodeURIComponent(productId));
  summary.textContent=info.count?Number(info.average).toFixed(1)+' / 5 · '+info.count+' review'+(info.count===1?'':'s'):'No reviews yet. Be the first to share your experience.';
  list.replaceChildren();
  for(const item of info.reviews||[]){
   const article=document.createElement('article'),heading=document.createElement('strong'),meta=document.createElement('p'),body=document.createElement('p');
   heading.textContent='★ '+item.rating+'/5 · '+item.title;meta.textContent=item.author+' · '+(item.verifiedPurchase?'Verified purchase':'Purchase not verified');body.textContent=item.body;article.append(heading,meta,body);list.append(article);
  }
  if(info.myReview){field('rating').value=String(info.myReview.rating);field('title').value=info.myReview.title;field('body').value=info.myReview.body;del.hidden=false;status.textContent=info.myReview.status==='pending'?'Your review is awaiting approval.':info.myReview.status==='approved'?'Your review is published.':'Your previous review was not published. You can update it.';}
 };
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!form.reportValidity())return;submit.disabled=true;status.textContent='Submitting review…';
  try{await request('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId,rating:Number(field('rating').value),title:field('title').value.trim(),body:field('body').value.trim(),experienceConfirmed:field('experienceConfirmed').checked})});status.textContent='Thank you. Your review is awaiting approval.';del.hidden=false;compactCardReviewCache.delete(productId);}catch(error){status.textContent=error.message;}finally{submit.disabled=false;}
 });
 del.onclick=async()=>{if(!confirm('Delete your product review?'))return;del.disabled=true;try{await request('/api/reviews',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId})});form.reset();del.hidden=true;compactCardReviewCache.delete(productId);await load();status.textContent='Your review was deleted.';}catch(error){status.textContent=error.message;}finally{del.disabled=false;}};
 dialog.showModal();
 load().catch(()=>{summary.textContent='Reviews could not be loaded. Please try again.';});
 request('/api/session').then(data=>{form.hidden=!data.user;login.hidden=Boolean(data.user);}).catch(()=>{status.textContent='Could not check sign-in. Please try again.';});
}


function addCompactCardReview(card,select){
 const reviewIds={whey:'potency-whey',mass:'nitro-mass',pre:'sturdy-pre',creatine100g:'pro-creatine',vitamins:'musclevite'};
 const rangeId=select.id.slice(2);
 const id=reviewIds[rangeId]||(rangeId.startsWith('catalog-')?rangeId.slice(8):null);
 if(!id||card.querySelector('.mvn-card-rating'))return;
 const rating=document.createElement('button');rating.type='button';rating.className='mvn-card-rating mvn-card-rating--empty mvn-card-review-trigger';rating.setAttribute('aria-label','Read customer reviews');rating.addEventListener('click',()=>showDetail(rangeId,Number(select.value),true));
 rating.textContent='Checking reviews…';
 const title=card.querySelector('.info>h3');if(!title)return;
 title.after(rating);
 if(!compactCardReviewCache.has(id)){
  compactCardReviewCache.set(id,fetch('/api/reviews?productId='+encodeURIComponent(id),{signal:AbortSignal.timeout(5000)})
    .then(response=>response.ok?response.json():null).catch(()=>null));
 }
 compactCardReviewCache.get(id).then(data=>{
  if(!card.isConnected)return;
  if(data?.count===0){rating.textContent='☆ No reviews yet · Write review';return;}
  if(!data||!Number.isInteger(data.count)||data.count<1||!Number.isFinite(data.average)||data.average<1||data.average>5){rating.textContent='Reviews unavailable';return;}
  rating.className='mvn-card-rating mvn-card-review-trigger';rating.textContent='★ '+data.average.toFixed(1)+' / 5 ('+data.count+' review'+(data.count===1?'':'s')+') · Review';
 });
}
function compactShopCards(){
 if(!isFullShop||document.body.classList.contains('app-store'))return;
 for(const card of document.querySelectorAll('#grid>article.card')){
  const photo=card.querySelector('.photo'),details=card.querySelector('.details-link'),select=card.querySelector('select.variant'),label=card.querySelector('.variant-label');
  if(!photo||!details||!select)continue;
  card.classList.add('mvn-compact-shop-card');
  const name=card.querySelector('h3')?.textContent||'product';
  details.textContent='View '+name;details.setAttribute('aria-label','View '+name+' details');photo.append(details);
  photo.addEventListener('click',event=>{if(!event.target.closest('button,a'))showDetail(select.id.slice(2),Number(select.value));});
  const title=card.querySelector('.info>h3');if(title){let target=title.querySelector('a');if(!target){target=document.createElement('button');target.type='button';target.textContent=title.textContent;title.replaceChildren(target);}target.classList.add('mvn-product-title-trigger');target.addEventListener('click',event=>{event.preventDefault();showDetail(select.id.slice(2),Number(select.value));});}
  const pack=document.createElement('p');pack.className='mvn-single-pack';pack.textContent=select.selectedOptions[0]?.textContent||'';select.before(pack);
  select.addEventListener('change',()=>{pack.textContent=select.selectedOptions[0]?.textContent||'';});
  if(select.options.length===1){select.hidden=true;if(label)label.hidden=true;}
  else if(label){label.classList.add('mvn-visually-hidden');}
  addCompactCardReview(card,select);
 }
}

function render(){
 renderSpotlight();
 renderPurchasedPacks();
 renderAppProduct();
// The website uses this product-family grid. The app displays the individual packs.
syncFinder();
const items=P.filter(p=>p.id!=='vitamins'&&(brandFilter==="all"||p.brand===brandNames[brandFilter])
 &&(cat==="all"||p.cat===cat)
 &&(finder?finderOptionsFor(p).length>0:visiblePackOptions(p).some(({v})=>matchesPrice(v))&&((p.name+" "+(p.brand||"")+" "+visiblePackOptions(p).map(({v})=>v.label).join(" ")).toLowerCase().includes(q.toLowerCase()))));
if($("sort").value==="default")items.sort((a,b)=>Number(Boolean(coverImage(b,b.featuredIndex||0)))-Number(Boolean(coverImage(a,a.featuredIndex||0))));
if($("sort").value==="name")items.sort((a,b)=>a.name.localeCompare(b.name));
if($("sort").value==="low")items.sort((a,b)=>(a.variants[displayVariant(a)].price??Infinity)-(b.variants[displayVariant(b)].price??Infinity));
if($("sort").value==="high")items.sort((a,b)=>(b.variants[displayVariant(b)].price??-Infinity)-(a.variants[displayVariant(a)].price??-Infinity));
$("grid").innerHTML=window.mvnSafeHTML(items.length?items.map(card).join(""):'<div class="no-products"><h3>No matching products</h3><p>Try clearing your search and filters.</p><button type="button" id="emptyReset">View all products</button></div>');
if($("emptyReset"))$("emptyReset").onclick=resetFilters;
if($("collectionTitle"))$("collectionTitle").textContent=brandFilter!=="all"&&cat==="all"?brandNames[brandFilter].toUpperCase():categoryNames[cat];
 document.querySelectorAll("[data-brand]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.brand===brandFilter)));
document.querySelectorAll("[data-cat]").forEach(button=>{const active=button.dataset.cat===cat;button.classList.toggle("active",active);if(button.tagName==="BUTTON")button.setAttribute("aria-pressed",String(active));});
const filters=$("activeFilters");if(filters){filters.replaceChildren();for(const [label,clear] of [[shopGoal&&$("shopGoal")?"Goal: "+$("shopGoal").selectedOptions[0].textContent:"",()=>{shopGoal="";$("shopGoal").value="";}],[q?"Search: "+q:"",()=>{q="";$("q").value="";}],[priceRange!=="all"?priceLabels[priceRange]:"",()=>{priceRange="all";$("priceRange").value="all";}]]){if(!label)continue;const button=document.createElement("button");button.type="button";button.textContent=label+" ×";button.setAttribute("aria-label","Clear "+label);button.onclick=()=>{clear();render()};filters.append(button)}filters.hidden=!filters.childElementCount;}
 document.querySelectorAll(".photo img").forEach(img=>img.addEventListener("error",()=>hideFailedPackPhoto(img)));
$("resultText").textContent=items.length+" product range"+(items.length===1?"":"s")+" · choose pack and flavour";
document.querySelectorAll(".variant").forEach(s=>s.addEventListener("change",()=>{const p=P.find(x=>x.id===s.id.slice(2));$("price-"+p.id).innerHTML=window.mvnSafeHTML(shopCardPrice(p,s.value));const facts=s.closest(".card").querySelector(".pack-label-facts");if(facts)facts.innerHTML=window.mvnSafeHTML(shopCardFacts(p,s.value));swapPhoto(s.closest(".card").querySelector(".photo"),coverImage(p,s.value),p.name);const v=p.variants[Number(s.value)],card=s.closest(".card");const availability=card.querySelector(".finder-stock");if(availability)availability.textContent=finderStockLabel(v);const add=card.querySelector('.add');add.hidden=v.price===null;add.disabled=v.stock===0;add.textContent=v.stock===0?'OUT OF STOCK':'ADD TO CART';const quote=card.querySelector(".quote-action");quote.hidden=v.price!==null;quote.href=enquiryURL(p,v)}));
compactShopCards();
document.querySelectorAll(".details-link").forEach(b=>b.addEventListener("click",()=>showDetail(b.dataset.detail,Number($("v-"+b.dataset.detail).value))));
document.querySelectorAll("#grid button.add").forEach(b=>b.addEventListener("click",async()=>{const id=b.dataset.id,i=Number($("v-"+id).value),v=P.find(p=>p.id===id)?.variants[i];if(!v)return;b.disabled=true;
 const status=b.closest('.card').querySelector('.finder-stock');
 try{await addVerifiedPack(retailVariantIds[id][i],1,Math.round(v.price*100));}catch(error){if(status)status.textContent=error.message;b.disabled=v.stock===0;}}));
 document.dispatchEvent(new Event("mvn:catalog-render"));
}
function setCat(c){if(!Object.hasOwn(categoryNames,c))return;cat=c;document.querySelectorAll(".cats [data-cat],.mvn-quick-track [data-cat]").forEach(b=>b.classList.toggle("active",b.dataset.cat===c));render();$("shop").scrollIntoView({behavior:"smooth"})}
function totals(){let n=0,subtotal=0;for(const [k,qty] of Object.entries(cart)){const item=getItem(k);if(!item)continue;const quantity=Math.min(999,Math.max(0,Number(qty)||0));n+=quantity;subtotal+=item.v.price*quantity;}const discount=appliedOffer?.signature===cartSignature()&&appliedOffer.campaign.code===$("offerCode").value.trim().toUpperCase()&&Date.parse(appliedOffer.campaign.endsAt)>Date.now()?appliedOffer.discountPaise/100:0;return{n,subtotal,discount,total:subtotal-discount}}
function drawCart(){
const {n,subtotal,discount,total}=totals();$("count").textContent=n;if($("floatingCount"))$("floatingCount").textContent=n;if($("floatingCart"))$("floatingCart").hidden=!n;
let html=n?"":'<p class="empty-cart">Your cart is empty. Choose your supplements to get started.</p>';
let mrpSavings=0;
for(const [k,qty] of Object.entries(cart)){
 const item=getItem(k);
 if(!item){html+='<div class="row"><div><b>Unavailable pack</b><small>Remove this pack or reconnect to refresh the catalogue.</small></div><button type="button" data-remove-invalid="'+safe(k)+'">Remove</button></div>';continue;}
 const {p,v}=item;
 const image=coverImage(p,k.split('|')[1]);
 const photo=image?'<img class="cart-pack-photo" src="'+safe(image)+'" alt="" width="64" height="64" style="flex:none;object-fit:contain">':'';
 const hasPrice=Number.isFinite(v.price)&&v.price>0;
 const hasMrp=hasPrice&&Number.isFinite(v.mrp)&&v.mrp>v.price;
 const lineSavings=hasMrp?Math.round((v.mrp-v.price)*qty*100)/100:0;
 mrpSavings+=lineSavings;
 html+='<div class="row mvn-cart-line"><div class="mvn-cart-product">'+photo+
  '<div class="mvn-cart-details"><b>'+safe(p.name)+'</b><small>'+safe(mvnDisplayPackWeight(v.catalogLabel||v.label))+'</small><div class="mvn-cart-unit-price">'+(hasMrp?'<del>'+(v.atnComparison?'Regular price ':'MRP ')+money(v.mrp)+'</del> ':'')+'<strong>'+(hasPrice?money(v.price)+' / pack':'Price unavailable')+'</strong></div><small>'+safe(v.stock===0?'Out of stock':v.stock===null||v.stock===undefined?'Temporarily unavailable':qty>cartLimit(v)?'Reduce quantity to available stock':'In stock')+'</small></div></div>'+giftListMarkup(v,qty)+
  '<div class="mvn-cart-line-actions"><div class="qty"><button type="button" data-minus="'+safe(k)+'" aria-label="Decrease quantity of '+safe(p.name+' '+mvnDisplayPackWeight(v.catalogLabel||v.label))+'">−</button><span>'+qty+
  '</span><button type="button" data-plus="'+safe(k)+'" aria-label="Increase quantity of '+safe(p.name+' '+mvnDisplayPackWeight(v.catalogLabel||v.label))+'"'+(qty>=cartLimit(v)?' disabled':'')+'>+</button></div><strong class="mvn-cart-line-total">'+(hasPrice?money(v.price*qty):'—')+'</strong></div><div class="mvn-cart-line-bottom">'+(lineSavings?'<span class="mvn-cart-saving">You save '+money(lineSavings)+'</span>':'<span></span>')+'<button class="mvn-cart-remove" type="button" data-remove-invalid="'+safe(k)+'" aria-label="Remove '+safe(p.name)+'">Remove</button></div></div>';
}
const items=$("items");
const active=document.activeElement;
const activeAction=items.contains(active)&&['minus','plus','removeInvalid'].find(action=>active.dataset?.[action]);
const activeKey=activeAction&&active.dataset[activeAction];
items.innerHTML=window.mvnSafeHTML(html);
if(activeAction){
 const buttons=[...items.querySelectorAll('button[data-minus],button[data-plus],button[data-remove-invalid]')].filter(b=>!b.disabled);
 const exact=buttons.find(b=>b.dataset[activeAction]===activeKey);
 const sameLine=buttons.find(b=>Object.values(b.dataset).includes(activeKey));
 (exact||sameLine||buttons[0]||$("close"))?.focus({preventScroll:true});
}
for(const img of items.querySelectorAll(".cart-pack-photo")){
 img.addEventListener("error",()=>img.remove(),{once:true});
 if(img.complete&&!img.naturalWidth)img.remove();
}
const savings=Math.round((mrpSavings+discount)*100)/100;
const shipping=Number.isSafeInteger(retailShippingPaise)?(retailShippingPaise===0?'Free delivery':money(retailShippingPaise/100)):'Confirmed before payment';
const cartTotals=$("cart-totals");
cartTotals.setAttribute('role','status');
cartTotals.setAttribute('aria-live','polite');
cartTotals.setAttribute('aria-atomic','true');
const totalsMarkup=window.mvnSafeHTML(n?'<div><span>Products subtotal</span><b>'+money(subtotal)+'</b></div>'+(discount?'<div><span>Offer code savings</span><b>−'+money(discount)+'</b></div><div><span>Products total</span><b>'+money(total)+'</b></div>':'')+'<div><span>Delivery</span><b>'+shipping+'</b></div>'+(savings?'<div class="mvn-cart-saving"><span>You save</span><b>'+money(savings)+'</b></div>':'')+'<small class="mvn-cart-delivery-note">Final total confirmed before payment.</small>':'<small class="mvn-cart-delivery-note">Cart total: ₹0</small>');
if(cartTotals.innerHTML!==String(totalsMarkup))cartTotals.innerHTML=totalsMarkup;
$("send").disabled=$("send").dataset?.checkoutBusy==='true'||!n||Object.entries(cart).some(([k,qty])=>{const item=getItem(k);return !item||qty>cartLimit(item.v)});
document.querySelectorAll("[data-remove-invalid]").forEach(b=>b.onclick=()=>{delete cart[b.dataset.removeInvalid];persist()});
document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>{const k=b.dataset.minus;cart[k]-=1;if(cart[k]<=0)delete cart[k];persist()});
document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>{const k=b.dataset.plus;const item=getItem(k);if(item&&cart[k]<cartLimit(item.v)){cart[k]++;persist()}});
}
let bagOpener=null,bagCloseTimer;
function openBag(){
 const drawer=$("drawer");
 if(drawer.classList.contains("open"))return;
 clearTimeout(bagCloseTimer);
 bagOpener=document.activeElement;
 for(const el of document.body.children){
  if(!["drawer","shade"].includes(el.id)&&!['SCRIPT','SVG'].includes(el.tagName)){
   el.dataset.bagInert=String(el.inert);el.inert=true;
  }
 }
 drawer.hidden=false;drawer.inert=false;drawer.setAttribute("aria-hidden","false");
 $("shade").hidden=false;
 // Establish the off-screen position before starting the entrance transition.
 drawer.getBoundingClientRect();drawer.classList.add("open");
 document.body.classList.add("cart-open");$("close").focus();
}
function closeBag(){
 const drawer=$("drawer");
 if(!drawer.classList.contains("open"))return;
 drawer.classList.remove("open");$("shade").hidden=true;
 document.body.classList.remove("cart-open");
 document.querySelectorAll("[data-bag-inert]").forEach(el=>{el.inert=el.dataset.bagInert==="true";delete el.dataset.bagInert});
 (bagOpener?.isConnected?bagOpener:$("bag")).focus();
 // Remove all drawer controls from keyboard navigation immediately; let it slide out.
 drawer.inert=true;drawer.setAttribute("aria-hidden","true");
 bagCloseTimer=setTimeout(()=>{drawer.hidden=true;},300);
}
async function quoteOffer(){
 const code=$("offerCode").value.trim();
 const requestItems=Object.entries(cart).filter(([key])=>getItem(key)).map(([key,quantity])=>{const [id,index]=key.split('|');return {variantId:retailVariantIds[id][Number(index)],quantity}});
 const signature=cartSignature();
 const response=await fetch('/api/promotion-quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,items:requestItems,surface:offerSurface}),signal:AbortSignal.timeout(8000)});
 const data=await response.json();
 if(!response.ok){appliedOffer=null;drawCart();throw Error(data.error||'This offer is unavailable.');}
 if(signature!==cartSignature())throw Error('Your cart changed. Apply the code again.');
 if(!Number.isSafeInteger(data.discountPaise)||data.discountPaise<0||data.discountPaise>Math.round(totals().subtotal*100))throw Error('Offer could not be verified.');
 appliedOffer={...data,signature};$("offerMessage").textContent='Applied '+data.campaign.code+' · Save '+money(data.discountPaise/100);$("removeOffer").hidden=false;
}
$("offerCode").oninput=()=>{appliedOffer=null;$("offerMessage").textContent="";$("removeOffer").hidden=true;drawCart()};
$("applyOffer").onclick=async()=>{const button=$("applyOffer");button.disabled=true;try{await refreshRetailPrices();await quoteOffer();drawCart()}catch(error){$("offerMessage").textContent=error.message}finally{button.disabled=false}};
$("removeOffer").onclick=()=>{appliedOffer=null;$("offerCode").value='';$("offerMessage").textContent='';$("removeOffer").hidden=true;drawCart()};
let offerExpiryTimer;
const defaultOfferMarkup=$("offerCards").innerHTML;
async function loadOffers(){
 try{const response=await fetch('/api/promotions?surface='+offerSurface,{cache:'no-store'});if(!response.ok)return;const {campaigns}=await response.json();availableOffers=campaigns||[];clearTimeout(offerExpiryTimer);if(availableOffers.length){const next=Math.min(...availableOffers.map(c=>Date.parse(c.endsAt)));offerExpiryTimer=setTimeout(()=>void loadOffers(),Math.max(1000,Math.min(86400000,next-Date.now()+500)));}document.querySelectorAll('.variant').forEach(select=>{const p=P.find(item=>item.id===select.id.slice(2));$("price-"+p.id).innerHTML=window.mvnSafeHTML(priceMarkup(p.variants[Number(select.value)]))});
 renderPurchasedPacks();renderPurchasedPromos();renderAppProduct();
 const shortcut=$("appOfferShortcut");
 if(shortcut){
  shortcut.querySelector("span").textContent=availableOffers.map(c=>c.title).join(" · ")||"See current offers and festival updates";
 }
  if(!availableOffers.length){$("offerCards").innerHTML=window.mvnSafeHTML(defaultOfferMarkup);return;}
 $("offerCards").replaceChildren(...availableOffers.map(c=>{const card=document.createElement('article');card.className='offer-card';
 for(const [tag,text] of [['span',c.occasion||'MVN SPECIAL'],['h3',c.title],['p',c.description],['small','Retail customers only · Ends '+new Date(Date.parse(c.endsAt)-1).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST']]){const el=document.createElement(tag);el.textContent=text;card.append(el)}
 const terms=document.createElement('details'),summary=document.createElement('summary'),copy=document.createElement('p');summary.textContent='Offer terms';copy.textContent=c.terms;terms.append(summary,copy);card.append(terms);
 const button=document.createElement('button');button.type='button';button.textContent='Use '+c.code;button.onclick=()=>{openBag();appliedOffer=null;$("offerCode").value=c.code;drawCart();$("offerMessage").textContent='Add your products, then apply this code.';$("offerCode").focus()};card.append(button);return card;}));
 }catch{} }
loadOffers();
window.addEventListener("focus",()=>void loadOffers());
$("bag").onclick=openBag;if($("floatingCart"))$("floatingCart").onclick=openBag;$("close").onclick=closeBag;$("shade").onclick=closeBag;
document.querySelectorAll("[data-cat]").forEach(x=>x.onclick=e=>{
 e.preventDefault();
 if(isShowcaseHome){
  const category=['all','whey','mass','pre','creatine','vitamins','amino'].includes(x.dataset.cat)?x.dataset.cat:'all';
  location.assign('shop.html?cat='+encodeURIComponent(category));
  return;
 }
 setCat(x.dataset.cat);
});
$("sort").onchange=render;
$("search").onsubmit=e=>{
 e.preventDefault();
 if(isShowcaseHome){location.assign('shop.html?q='+encodeURIComponent($("q").value.trim()));return;}
 q=$("q").value;cat="all";render();$("shop").scrollIntoView({behavior:"smooth"});
};
if(isFullShop&&q)$("q").value=q;
$("q").oninput=e=>{if(isShowcaseHome)return;q=e.target.value;render()};
for(const id of ['customerName','customerAddress','customerCity','customerState'])$(id).addEventListener('input',()=>$(id).setCustomValidity(''));
$("checkoutFields").onsubmit=e=>{e.preventDefault();$("priceMessage").textContent='Secure checkout is loading. Please refresh if this message persists.';};
document.querySelectorAll("[data-brand]").forEach(b=>b.onclick=()=>{brandFilter=b.dataset.brand;render()});
function resetFilters(){shopGoal='';if($('shopGoal'))$('shopGoal').value='';if(finder)for(const control of [finderBudget,finderFlavour,finderSize,finderAvailability])control.value="";brandFilter="all";cat="all";q="";priceRange="all";$("q").value="";if($("priceRange"))$("priceRange").value="all";$("sort").value="default";render()}
if($("priceRange"))$("priceRange").onchange=e=>{priceRange=e.target.value;render()};
if($("resetFilters"))$("resetFilters").onclick=resetFilters;
if($("clearRecent"))$("clearRecent").onclick=()=>{recent=[];try{localStorage.removeItem("mvn-recent-v1")}catch{}renderRecent()};
document.addEventListener("keydown",e=>{
 if(!$("drawer").classList.contains("open"))return;
 if(e.key==="Escape"){e.preventDefault();closeBag()}
 if(e.key==="Tab"){const controls=[...$("drawer").querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),a[href],select:not(:disabled),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length&&!el.closest('[hidden],[inert]'));const first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
});

/* Homepage cards use the same verified retail catalogue and cart as the shop.
   Keep crawlable detail links as the fallback if live prices are unavailable. */
/* Desktop campaign purchase panel: uses exact public catalogue variants and the existing cart. */
document.addEventListener('mvn:finder-add',async ({detail})=>{
 const {variantId,pricePaise,complete,allowUnknown=false,quantity=1}=detail;
 try{
  await refreshRetailPrices();
  const pack=purchasedPack(variantId);
  if(!pack||!(pack.v.stock>0))throw Error('This pack is unavailable now. Please check stock.');
  if(Math.round(pack.v.price*100)!==pricePaise)throw Error('The price changed. Rerun the quiz for the current price.');
  const key=pack.p.id+'|'+pack.i;
  const otherQuantity=Object.entries(cart).reduce((total,[item,quantity])=>{
   const [product,index]=item.split('|');
   return total+(retailVariantIds[product]?.[Number(index)]===variantId?quantity:0);
  },0);
  if(!Number.isSafeInteger(quantity)||quantity<1||otherQuantity+quantity>cartLimit(pack.v))throw Error('Requested quantity exceeds available stock or the enquiry limit.');
  cart[key]=(cart[key]||0)+quantity;
  persist();complete();openBag();
 }catch(error){complete(error.message);}
});

function enhanceHomeBestSellers(){
 if(!isShowcaseHome)return;
 const allLink=document.querySelector('.mvn-preview-best-head>a[href="/shop.html"]');
 const count=new Set(P.filter(p=>visiblePackOptions(p).length).map(p=>p.name)).size;
 if(allLink&&count>0)allLink.textContent='View all '+count+' products →';
 const mapping={'/potency-whey.html':'whey','/nitro-mass.html':'mass','/sturdy-pre-workout.html':'pre','/pro-creatine.html':'creatine100g'};
 const reviewProducts=Object.fromEntries(P.map(p=>[p.id,shopReviewProductId(p.id)]));
 const create=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
 const reviewCards=[];
 for(const link of document.querySelectorAll('.mvn-preview-best-grid>a.mvn-best-product')){
  const p=P.find(item=>item.id===(link.dataset.homeProduct||mapping[link.getAttribute('href')]));
  if(!p)continue;
  const options=p.variants.map((v,i)=>({v,i})).filter(({v})=>Number.isFinite(v.price)&&v.price>0);
  if(!options.length)continue;
  const shell=create('article','mvn-home-buy-card');
  const controls=create('div','mvn-home-buy-controls');
  const label=create('label','mvn-home-variant-label','Flavour / pack size');
  const select=create('select','mvn-home-variant');
  select.id='home-variant-'+p.id;label.htmlFor=select.id;
  for(const {v,i} of options){const option=create('option','',mvnDisplayPackWeight(v.catalogLabel||v.label));option.value=String(i);select.append(option);}
  select.value=String(options.find(x=>x.i===(p.featuredIndex||0))?.i??options[0].i);
  const prices=create('div','mvn-home-live-price');
  const facts=create('div','mvn-home-pack-facts');
  const add=create('button','mvn-home-add','ADD TO CART');add.type='button';
  const status=create('p','mvn-home-buy-status');status.setAttribute('role','status');
  const info=link.querySelector('.mvn-best-product-info');
  const details=link.querySelector('.mvn-best-action');
  const pack=link.querySelector('.mvn-best-pack');
  const photo=link.querySelector('.mvn-best-product-photo');
  const img=photo?.querySelector('img');
  if(!info||!details||!pack||!photo||!img)continue;
  const originalIndex=Number(select.value),originalSrc=img.getAttribute('src');
  const inStock=options.find(({v})=>v.stock>0);
  if(p.variants[originalIndex].stock===0&&inStock)select.value=String(inStock.i);
  const placeholder=create('span','mvn-home-photo-note','Pack photo not available');placeholder.hidden=true;photo.append(placeholder);
  const update=()=>{
   const i=Number(select.value),v=p.variants[i];
   const valid=Number.isFinite(v?.price)&&v.price>0;
   prices.replaceChildren();
   if(valid){
    const row=create('div','mvn-home-price-row');
    row.append(create('strong','mvn-home-price',money(v.price)));
    if(Number.isFinite(v.mrp)&&v.mrp>v.price){
     const off=Math.floor((v.mrp-v.price)*100/v.mrp);
     row.append(create('del','mvn-home-mrp',(v.atnComparison?'Regular price ':'MRP ')+money(v.mrp)));
     if(off>0){const badge=create('span','mvn-home-discount',off+(v.atnComparison?'% less':'% off'));badge.style.setProperty('color','#087637','important');badge.style.setProperty('background','#e6f7eb','important');row.append(badge);}
    }
    prices.append(row);
    const verifiedServings=packFacts(p,i).match(/(\d+) servings per pack/i);
    if(verifiedServings&&Number(verifiedServings[1])>0){
     prices.append(create('span','mvn-home-per-serving',''+money(Math.round(v.price/Number(verifiedServings[1])))+'/serving'));
    }
   }else prices.append(create('span','','Price confirmation required'));
   pack.textContent=mvnDisplayPackWeight(v?.catalogLabel||v?.label||'');
   const verifiedFacts=packFacts(p,i).replace(/^Pack label: /,'').split(' · ').filter(Boolean);
   facts.textContent=verifiedFacts.filter(fact=>!/BCAAs/i.test(fact)).map(fact=>fact).join(' · ');
   facts.hidden=!verifiedFacts.length;
   const src=coverImage(p,i)||"";
   if(p.id.startsWith("catalog-")&&retailVariantIds[p.id]?.[i])link.href="/shop.html?pack="+encodeURIComponent(retailVariantIds[p.id][i]);
   img.hidden=!src;placeholder.hidden=!!src;
   if(src){img.src=src;img.alt=p.name+' — '+(v.catalogLabel||v.label);}
   add.disabled=!valid||!(v.stock>0);
   add.textContent=v.stock===0?'OUT OF STOCK':v.stock>0?'ADD TO CART':'CHECK AVAILABILITY';
  };
  img.addEventListener('error',()=>{img.hidden=true;placeholder.hidden=false;});
  select.addEventListener('change',()=>{status.textContent='';update();});
  add.addEventListener('click',async()=>{
   const selected=Number(select.value);
   const selectedId=retailVariantIds[p.id]?.[selected],previousPrice=p.variants[selected]?.price;
   add.disabled=true;select.disabled=true;status.textContent='Checking current price…';
   try{
    await refreshRetailPrices();
    const match=purchasedPack(selectedId);
    if(!match||!Number.isFinite(match.v.price)||match.v.price<=0||!(match.v.stock>0)){
     status.textContent='This pack is unavailable. Please choose another pack.';return;
    }
    select.value=String(match.i);
    if(match.v.price!==previousPrice){status.textContent='Price updated. Please review and add again.';return;}
    const key=match.p.id+'|'+match.i;
    if((cart[key]||0)>=Math.min(999,match.v.stock)){status.textContent='You already have the available quantity in your cart.';return;}
    cart[key]=(cart[key]||0)+1;persist();status.textContent='Added to cart.';openBag();
   }catch(error){status.textContent=error.message||'Could not verify the current price. Please try again.';}
   finally{select.disabled=false;update();}
  });
  details.hidden=true;
  if(options.length===1){label.hidden=true;select.hidden=true;}
  shell.classList.toggle('mvn-home-has-options',options.length>1);
  link.before(shell);shell.append(link,controls);controls.append(facts,prices,label,select,add,status);update();
  if(reviewProducts[p.id])reviewCards.push({productId:reviewProducts[p.id],name:p.name,href:link.href,info});
 }
 loadHomeReviews(reviewCards,create);
}

function loadHomeReviews(cards,create){
 const section=$('mvnHomeReviews'),grid=section?.querySelector('.mvn-home-review-grid');
 if(!grid||!cards.length)return;
 const load=async()=>{
  const results=await Promise.allSettled(cards.map(async card=>{
   const response=await fetch('/api/reviews?productId='+encodeURIComponent(card.productId),{signal:AbortSignal.timeout(5000)});
   if(!response.ok)return null;
   const data=await response.json();
   if(data.count>0&&data.average>=1&&data.average<=5){
    card.info.append(create('span','mvn-home-rating','★ '+data.average.toFixed(1)+' / 5 ('+data.count+')'));
   }else if(data.count===0){card.info.append(create('span','mvn-home-rating','No reviews yet'));}
   const review=data.reviews?.find(item=>item.verifiedPurchase&&item.body);
   return review?{card,review}:null;
  }));
  for(const result of results){
   if(result.status!=='fulfilled'||!result.value)continue;
   const {card,review}=result.value;
   const item=create('article');
   const product=create('a','',card.name);product.href=card.href;
   const quote=review.body.length>240?review.body.slice(0,237).trimEnd()+'…':review.body;
   item.append(product,create('blockquote','',quote),create('p','','★ '+review.rating+' / 5 · '+review.author+' · Verified purchase'));
   grid.append(item);
  }
  section.hidden=!grid.childElementCount;
 };
 const featured=document.querySelector('.mvn-home-featured');
 if(!featured||!('IntersectionObserver'in window)){load();return;}
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return;
  observer.disconnect();load();
 },{rootMargin:'250px'});
 observer.observe(featured);
}

installCategoryShortcuts();compactShopFilters();render();drawCart();renderRecent();
refreshRetailPrices().then(changed=>{
 enhanceHomeBestSellers();
 if(finder){
  finderLive=true;
  finderBudget.disabled=false;
  finderAvailability.disabled=false;
  $("finderStatus").textContent='';
 }
 if(changed||finder){render();drawCart();renderRecent()}
 if(isFullShop){const reviewProduct=shopRouteParams?.get('reviewProduct');if(reviewProduct){const p=P.find(x=>shopReviewProductId(x.id)===reviewProduct);if(p)openShopReviews(p);return;}const exact=shopRouteParams?.get('pack');if(exact&&/^[a-z0-9-]+$/.test(exact)){const pack=purchasedPack(exact);if(pack)showDetail(pack.p.id,pack.i,shopRouteParams?.get('reviews')==='1');}}
}).catch(error=>{
 if(finder)$("finderStatus").textContent='Live prices and stock are unavailable. You can still browse by supplement type, flavour and pack size.';
 if($("priceMessage"))$("priceMessage").textContent=error.message;
});


/* Product-detail descriptions: factual catalogue copy, not dosage or health promises.
   Seasonal variants reuse the underlying product description; the selected pack is live data. */
const mvnDetailDescriptions=Object.freeze({
 'whey':'Potency Whey by Unicorn Pro Series is a whey protein powder for adding dietary protein to a training nutrition routine. It contains milk ingredients. Review the current pack for the nutrition panel, full ingredients and allergens.',
 'mass':'Nitro Mass by Unicorn Pro Series is a protein and carbohydrate mass-gainer powder in Double Rich Chocolate. Choose the jar or larger bucket for your preferred pack size. Check the selected pack for its nutrition panel and ingredients.',
 'pre':'Sturdy Pre-Workout by Unicorn Pro Series is a Watermelon-flavoured pre-workout powder. Read the exact product label for ingredient amounts, caffeine information, directions and warnings before use.',
 'creatine100g':'Unicorn Pro Series Pro Creatine is a creatine supplement offered in Blueberry and Cranberry flavours. The 100 g format is available in separate flavour variants. Refer to the selected pack for its ingredient list and directions.',
 'vitamins':'Musclevite is a multivitamin and multimineral tablet supplement from Unicorn Pro Series. Each bottle contains 60 tablets. The original pack photographs show the available supplement facts and directions.',
 'catalog-globtech-creatine':'Globe-Tech Nutrition Creatine Monohydrate is an unflavoured creatine powder in a 400 g pack. Review the available product information and the current label for ingredients and directions.',
 'catalog-globtech-crea-pump':'Globe-Tech Nutrition Crea Pump combines creatine, amino acids and electrolytes in a Pineapple Charge powder. The selected pack contains 300 g. Check the nutrition information and current label for the full formula.',
 'catalog-globtech-amino':'Globe-Tech Nutrition Amino Lean Edge is a Tropical Guava amino acid and electrolyte powder in a 300 g pack. View the available nutrition information for its amino acid and electrolyte formula.',
 'catalog-globtech-force-1':'Globe-Tech Nutrition Force 1 is a caffeinated pre-workout powder available in Pineapple Voltage and Red Fusion Berry. Check the current pack for caffeine content, complete ingredients, directions and warnings.',
 'catalog-britpro-multivitamin':'Britpro London Multivitamin & Multi-Mineral is a vitamin and mineral tablet supplement in a 90-tablet bottle. Read the product label for the individual nutrient amounts, directions and precautions.',
 'catalog-britpro-zma':'Britpro London ZMA is a tablet supplement containing zinc, magnesium and vitamin B6. The bottle contains 60 tablets. Check the original pack label for the exact nutrient amounts, directions and precautions.',
 'catalog-britpro-l-arginine':'Britpro London L-Arginine 800 mg is an L-arginine hydrochloride supplement in a 120-tablet bottle. Check the original label to confirm the amount per tablet and serving, directions and precautions.',
 'catalog-international-vms-testo-booster':'International Protein VMS Testo Booster is a tablet supplement formulated with botanical extracts, amino acids, vitamins and minerals. Review the current manufacturer label for the full ingredient list, pack count and cautions. The product name does not establish a hormone-related effect.',
 'catalog-international-mass-5kg':'International Protein Heavy Weight Mass Gainer is a protein and carbohydrate powder in a 5 kg pack, offered in Chocolate and Kesar Rabri. Contains milk and soy; check the chosen pack for nutrition values and allergens.',
 'catalog-international-mass-3kg':'International Protein Heavy Weight Mass Gainer is a protein and carbohydrate powder in a 3 kg pack, offered in Chocolate and Kesar Rabri. Contains milk and soy; check the chosen pack for nutrition values and allergens.'
});
const mvnSeasonalDetailProducts=Object.freeze({
 'catalog-xmas26-globtech-creatine':'catalog-globtech-creatine','catalog-xmas26-globtech-crea-pump':'catalog-globtech-crea-pump',
 'catalog-xmas26-globtech-amino':'catalog-globtech-amino','catalog-xmas26-force-1':'catalog-globtech-force-1',
 'catalog-xmas26-whey':'whey','catalog-xmas26-mass-3kg':'mass','catalog-xmas26-mass-5kg':'mass'
});
function mvnDetailDescription(p){
 return mvnDetailDescriptions[mvnSeasonalDetailProducts[p.id]||p.id]||String(p.desc||'').trim()||p.name+' — view the selected pack and check its manufacturer label for ingredients, directions and precautions.';
}
function mvnDetailOverview(p,v){
 return '<section class="mvn-detail-overview" aria-label="Product description"><h3>Product description</h3><p>'+safe(mvnDetailDescription(p))+'</p><dl class="mvn-detail-specs"><div><dt>Brand</dt><dd>'+safe(p.brand||'Unicorn Pro Series')+'</dd></div><div><dt>Selected pack</dt><dd data-mvn-selected-pack>'+safe(mvnDisplayPackWeight(v.catalogLabel||v.label))+'</dd></div></dl></section>';
}
function mvnDetailCategory(p){
 return ({whey:'Whey protein powder',mass:'Mass gainer powder',pre:'Pre-workout supplement',creatine:'Creatine supplement',vitamins:'Vitamin & mineral supplements',amino:'Amino acid supplement'})[p.cat]||'';
}

/* Website-only premium product detail. The installed app intentionally retains its own layout. */
function showWebsiteProductDetail(p,options,initialIndex,dlg,root){
 let current=initialIndex,quantity=1,photoIndex=0;
 // Exact variant photos only. No training pictures, family fallbacks, promotional artwork
 // or unverified supplier gallery images. Keep explicitly identified original pack labels.
 const productPhotos=index=>{
  const variant=p.variants[index],primary=coverImage(p,index);
  if(!primary)return [];
  const images=(Array.isArray(variant?.images)?variant.images:[]).map(photo=>typeof photo==='string'?{src:photo,label:'Product photo'}:photo).filter(photo=>photo?.src&&(photo.src===primary||/original back|back label|supplement facts|directions and batch|front of/i.test(photo.label||'')));
  const front=images.find(photo=>photo.src===primary)||{src:primary,label:'Original front pack',alt:p.name+' '+variant.label};
  const seen=new Set();return [front,...images].filter(photo=>{if(seen.has(photo.src))return false;seen.add(photo.src);return true;}).slice(0,4);
 };
 const photoCopy=(photo,variant)=>{
  const label=String(photo.label||'').toLowerCase();
  if(/fact|supplement|nutrition/.test(label))return 'Original pack information for this product. Read the printed ingredients and serving details directly from the label.';
  if(/back|direction|label/.test(label))return 'Original back-of-pack view. Check the ingredients, directions and precautions printed on this selected pack.';
  if(/front|official|pack/.test(label))return 'Front view of the selected pack.';
  return 'Original photograph of the selected pack.';
 };
 const optionButtons=options.map(({v,i})=>'<button type="button" class="mvn-pack-choice" data-mvn-pack="'+i+'" aria-pressed="'+(i===initialIndex)+'"><span>'+safe(mvnDisplayPackWeight(v.label))+'</span><strong>'+money(v.price)+'</strong></button>').join('');
 root.innerHTML=window.mvnSafeHTML('<div class="mvn-detail-layout mvn-detail-enhanced"><section class="mvn-detail-gallery" aria-label="Product photographs"><div class="mvn-detail-stage mvn-product-story-stage" aria-live="polite"></div><div class="mvn-detail-thumbnails" aria-label="Original product photos"></div><p class="mvn-detail-gallery-note"></p></section><section class="mvn-detail-content"><span class="mvn-detail-brand">'+safe(p.brand||'Unicorn Pro Series')+'</span><h2>'+safe(p.name)+'</h2><p class="mvn-detail-description">'+safe(mvnDetailCategory(p))+'</p><div class="mvn-detail-price price" id="detail-price">'+priceMarkup(p.variants[initialIndex])+'</div><p class="pack-label-facts" id="detail-pack-facts"'+(packFacts(p,initialIndex)?'':' hidden')+'>'+safe(packFacts(p,initialIndex))+'</p><div class="mvn-detail-step"><span>SELECT FLAVOUR / PACK SIZE</span></div><div class="mvn-pack-choices" aria-label="Choose the exact product pack">'+optionButtons+'</div><div class="mvn-detail-step"><span>QUANTITY</span></div><div class="mvn-quantity-row"><div class="mvn-quantity" aria-label="Quantity"><button type="button" data-mvn-qty="-1" aria-label="Decrease quantity">−</button><output id="mvn-detail-quantity" aria-live="polite">1</output><button type="button" data-mvn-qty="1" aria-label="Increase quantity">+</button></div><span>Availability checked automatically</span></div><button type="button" class="mvn-detail-cart" id="detail-add">ADD TO CART · '+money(p.variants[initialIndex].price)+'</button><button type="button" class="mvn-detail-checkout" id="detail-buy">BUY NOW</button><p class="mvn-detail-order-note">Review your cart and pay securely with Razorpay.</p><details class="mvn-detail-accordion" id="mvn-globtech-nutrition" hidden><summary>Ingredients &amp; nutrition information</summary><div class="mvn-globtech-nutrition-content"></div></details></section>'+mvnDetailOverview(p,p.variants[initialIndex])+'</div>');
 const stage=root.querySelector('.mvn-detail-stage'),packButtons=[...root.querySelectorAll('[data-mvn-pack]')],photoHost=root.querySelector('.mvn-detail-thumbnails'),note=root.querySelector('.mvn-detail-gallery-note');
 const update=()=>{
  const variant=p.variants[current],photos=productPhotos(current);
  const slides=photos.map(photo=>({tag:String(photo.label||'Product photo').toUpperCase(),title:/front|official|pack/i.test(photo.label||'')&&!/back|facts|directions|nutrition/i.test(photo.label||'')?'Front of pack':photo.title||photo.label||'Product photo',copy:photo.copy||photoCopy(photo,variant),image:photo.src,alt:photo.alt||p.name+' '+variant.label+' '+(photo.label||'product photo')}));
  if(!slides.length)slides.push({tag:'VERIFIED PACK PHOTO',title:'Product photo unavailable',copy:'A verified photo of this exact pack is not on file yet.',image:'',alt:p.name+' '+variant.label+' product photo unavailable'});
  photoIndex=Math.min(photoIndex,slides.length-1);
  const slide=slides[photoIndex],facts=packFacts(p,current);
  stage.innerHTML=window.mvnSafeHTML('<figure class="mvn-product-story-card"><div class="mvn-product-story-visual">'+(slide.image?'<img src="'+safe(slide.image)+'" alt="'+safe(slide.alt)+'" loading="eager">':'<div class="placeholder" role="status">Original pack photo pending</div>')+'</div><figcaption class="mvn-product-story-copy"><h3>'+safe(slide.title)+'</h3>'+(!/front of pack/i.test(slide.title)?'<p>'+safe(slide.copy)+'</p>':'')+(facts?'<ul><li>'+safe(facts)+'</li></ul>':'')+'</figcaption></figure>');
  root.querySelector('#detail-price').innerHTML=window.mvnSafeHTML(priceMarkup(variant));
  root.querySelector('[data-mvn-selected-pack]').textContent=mvnDisplayPackWeight(variant.catalogLabel||variant.label);
  const factsNode=root.querySelector('#detail-pack-facts');factsNode.textContent=facts;factsNode.hidden=!facts;
  const nutrition=root.querySelector('#mvn-globtech-nutrition'),nutritionMarkup=globtechNutritionMarkup(p,current);nutrition.hidden=!nutritionMarkup;nutrition.querySelector('.mvn-globtech-nutrition-content').innerHTML=window.mvnSafeHTML(nutritionMarkup);
  root.querySelector('#mvn-detail-quantity').textContent=quantity;root.querySelector('#detail-add').textContent='ADD TO CART · '+money(variant.price*quantity);
  packButtons.forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.mvnPack)===current)));
  photoHost.hidden=photos.length<2;
  photoHost.innerHTML=window.mvnSafeHTML(photos.length<2?'':slides.map((item,i)=>'<button type="button" class="mvn-story-choice" data-mvn-photo="'+i+'" aria-current="'+(i===photoIndex)+'" aria-label="View photo '+(i+1)+': '+safe(item.title)+'"><img src="'+safe(item.image)+'" alt="" loading="lazy"><span>'+safe(item.title)+'</span></button>').join(''));
  note.hidden=photos.length<2;note.textContent=photos.length>1?'Choose an original photo of this exact pack.':'';
  photoHost.querySelectorAll('[data-mvn-photo]').forEach(button=>button.onclick=()=>{photoIndex=Number(button.dataset.mvnPhoto);update()});
 };
 packButtons.forEach(button=>button.addEventListener('click',()=>{current=Number(button.dataset.mvnPack);photoIndex=0;update()}));
 root.querySelectorAll('[data-mvn-qty]').forEach(button=>button.addEventListener('click',()=>{quantity=Math.max(1,Math.min(99,quantity+Number(button.dataset.mvnQty)));update()}));
 const addToOrder=async review=>{const variant=p.variants[current],button=root.querySelector('#detail-add');button.disabled=true;try{await addVerifiedPack(retailVariantIds[p.id][current],quantity,Math.round(variant.price*100));dlg.close();if(review)$('#customerName')?.focus()}catch(error){root.querySelector('.mvn-detail-order-note').textContent=error.message;button.disabled=false}};
 root.querySelector('#detail-add').onclick=()=>addToOrder(false);root.querySelector('#detail-buy').onclick=()=>addToOrder(true);
 update();if(typeof dlg.showModal==='function')dlg.showModal();else dlg.setAttribute('open','');
}

function modalReviewId(p){return ({whey:'potency-whey',mass:'nitro-mass',pre:'sturdy-pre',creatine100g:'pro-creatine',vitamins:'musclevite'})[p.id]||(p.id.startsWith('catalog-')?p.id.slice(8):null);}
function mountModalReviews(p,root,focusReviews){
 const productId=modalReviewId(p);if(!productId)return;
 const section=document.createElement('section');section.className='mvn-modal-reviews';section.id='mvnModalReviews';section.tabIndex=-1;
 const heading=document.createElement('h3');heading.textContent='Customer ratings & reviews';section.append(heading);
 const summary=document.createElement('p');summary.className='mvn-modal-review-summary';summary.setAttribute('role','status');summary.textContent='Loading published reviews…';section.append(summary);
 const list=document.createElement('div');list.className='mvn-modal-review-list';section.append(list);
 const host=root.querySelector('.mvn-detail-enhanced')||root.querySelector('.mvn-detail-content')||root.querySelector('.gt-quote-detail section')||root;host.append(section);
 const write=document.createElement('button');write.type='button';write.className='mvn-detail-review-button';write.textContent='Write a review';write.onclick=()=>{document.getElementById('productDialog')?.close();openShopReviews(p);};section.append(write);
 if(focusReviews)requestAnimationFrame(()=>{section.focus({preventScroll:true});section.scrollIntoView({block:'start'});});
 fetch('/api/reviews?productId='+encodeURIComponent(productId),{cache:'no-store',signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)throw Error('Reviews unavailable');return r.json();}).then(data=>{
  if(!section.isConnected)return;
  if(!Number.isInteger(data.count)||data.count<0)throw Error('Reviews unavailable');
  if(!data.count){summary.textContent='No published customer reviews yet.';return;}
  summary.textContent='★ '+Number(data.average).toFixed(1)+' / 5 · '+data.count+' published review'+(data.count===1?'':'s');
  for(const review of (Array.isArray(data.reviews)?data.reviews:[])){
   const card=document.createElement('article');const title=document.createElement('strong');title.textContent=review.title||'Customer review';
   const meta=document.createElement('p');meta.className='mvn-modal-review-meta';meta.textContent='★ '+review.rating+' / 5 · '+(review.author||'Customer')+(review.verifiedPurchase?' · Verified purchase':' · Purchase not verified');
   const body=document.createElement('p');body.textContent=review.body||'';card.append(title,meta,body);list.append(card);
  }
 }).catch(()=>{if(section.isConnected)summary.textContent='Reviews could not be loaded. Please try again.';});
}
function showDetail(id,chosenIndex,focusReviews=false){
 const p=P.find(x=>x.id===id);if(!p)return;
 recent=[id,...recent.filter(value=>value!==id)].slice(0,4);try{localStorage.setItem("mvn-recent-v1",JSON.stringify(recent))}catch{}renderRecent();
 const dlg=$("productDialog"),root=$("productDetail");
 const selected=Number(chosenIndex ?? $("v-"+id)?.value ?? displayVariant(p));
 const options=document.body.classList.contains('app-store')||p.id.startsWith('catalog-xmas26-')?p.variants.map((v,i)=>({v,i})).filter(({v})=>v.price!==null||v.stock!==0):visiblePackOptions(p);
 const initialIndex=options.some(({i})=>i===selected)?selected:options[0]?.i;
 if(initialIndex===undefined)return;
 if(p.variants[initialIndex].price===null){showQuoteProductDetail(p,options,initialIndex,dlg,root);if(!document.body.classList.contains('app-store'))mountModalReviews(p,root,focusReviews);return;}
 if(!document.body.classList.contains('app-store')){showWebsiteProductDetail(p,options,initialIndex,dlg,root);mountModalReviews(p,root,focusReviews);return;}
 const cover=coverImage(p,initialIndex);const photo=cover?'<img src="'+safe(cover)+'" alt="'+safe(p.name)+'" loading="lazy"><div class="placeholder" hidden>Verified product image pending</div>':'<div class="placeholder"><b>'+safe(p.name)+'</b>Verified product image pending</div>';
 root.innerHTML=window.mvnSafeHTML('<div class="detail-layout"><div class="detail-photo">'+photo+'</div><div class="detail-copy"><span class="eyebrow dark">'+safe(p.brand||'Unicorn Pro Series')+'</span><h2>'+safe(p.name)+'</h2><p>'+safe(p.desc)+'</p><p class="detail-note">Product pack and flavour availability are confirmed before fulfilment. Front/back pack-label and ingredient photos will be added after verification; please request the current label when ordering.</p><label for="detail-variant">FLAVOUR / PACK SIZE</label><select id="detail-variant">'+options.map(({v,i})=>'<option value="'+i+'"'+(i===initialIndex?' selected':'')+'>'+safe(mvnDisplayPackWeight(v.label))+'</option>').join("")+'</select><div class="price detail-price" id="detail-price">'+priceMarkup(p.variants[initialIndex])+'</div><button class="primary" id="detail-add">ADD TO CART +</button></div></div>');
 swapPhoto(root.querySelector(".detail-photo"),coverImage(p,initialIndex),p.name);
 const sel=$("detail-variant");sel.onchange=()=>{$("detail-price").innerHTML=window.mvnSafeHTML(priceMarkup(p.variants[Number(sel.value)]));swapPhoto(root.querySelector(".detail-photo"),coverImage(p,sel.value),p.name)};
 $("detail-add").onclick=async()=>{const i=Number(sel.value);try{await addVerifiedPack(retailVariantIds[p.id][i],1,Math.round(p.variants[i].price*100));dlg.close()}catch(error){alert(error.message)}};
 if(typeof dlg.showModal==="function")dlg.showModal();else dlg.setAttribute("open","");
}
$("detailClose").onclick=()=>$("productDialog").close();

document.querySelectorAll(".hero-visual img,.detail-photo img").forEach(img=>img.addEventListener("error",()=>{img.hidden=true}));

function showQuoteProductDetail(p,options,initialIndex,dlg,root){
 root.innerHTML=window.mvnSafeHTML('<div class="gt-quote-detail"><div class="gt-pack"><img alt="'+safe(p.brand+' '+p.name)+'"></div><section><span class="gt-kicker">'+safe(p.brand)+'</span><h2>'+safe(p.name)+'</h2><p>'+safe(p.desc)+'</p><label for="gt-quote-variant">CHOOSE YOUR PACK</label><select id="gt-quote-variant">'+options.map(({v,i})=>'<option value="'+i+'"'+(i===initialIndex?' selected':'')+'>'+safe(mvnDisplayPackWeight(v.label))+'</option>').join('')+'</select><div class="price">'+priceMarkup(p.variants[initialIndex])+'</div><a class="quote-action" target="_blank" rel="noopener noreferrer">ASK FOR PRICE ON WHATSAPP ↗</a><p class="fine">Globe-Tech products are available now. Message us on WhatsApp for current prices and order details.</p>'+mvnDetailOverview(p,p.variants[initialIndex])+'</section></div>');
 const select=root.querySelector('select'),image=root.querySelector('img'),link=root.querySelector('a');
 const update=()=>{const v=p.variants[Number(select.value)];swapPhoto(image.parentElement,coverImage(p,Number(select.value)),p.brand+' '+p.name+' — '+v.label);link.href=enquiryURL(p,v);root.querySelector('[data-mvn-selected-pack]').textContent=mvnDisplayPackWeight(v.catalogLabel||v.label);};
 select.onchange=update;update();if(typeof dlg.showModal==='function')dlg.showModal();else dlg.setAttribute('open','');
}
