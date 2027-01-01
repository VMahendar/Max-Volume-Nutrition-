// Public retail-only index and exact-pack pages. No checkout, stock or catalogue writes.
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = value => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
const slug = value => typeof value === 'string' && /^[a-z0-9-]{1,80}$/.test(value);
const price = v => Number.isSafeInteger(v.pricePaise) && v.pricePaise > 0;
export const packPath = id => '/products/'+id;
export function photoUrl(src, origin) {
  if(typeof src !== 'string' || !src || src.includes('..')) return null;
  try {
    const url = new URL(src, origin+'/');
    if(url.protocol!=='https:' || url.username || url.password || url.hash) return null;
    if(url.origin===origin && !url.pathname.startsWith('/assets/')) return null;
    return /\.(?:png|jpe?g|webp|avif)$/i.test(url.pathname) ? url.href : null;
  } catch { return null; }
}
export function packPhotos(v, origin) {
  const entries = [{src:v.image,label:'Front pack'},...(Array.isArray(v.images)?v.images:[])];
  const seen = new Set();
  return entries.flatMap(e=>{
    const url=photoUrl(e?.src,origin);
    if(!url||seen.has(url))return [];
    seen.add(url);
    return [{url,label:String(e.label||'Product photograph').slice(0,100)}];
  });
}
export function publicPacks(catalogue, origin) {
  const seen=new Set();
  return (Array.isArray(catalogue)?catalogue:[]).flatMap(p=>{
    // Seasonal promos and the hidden standalone gift SKU stay out of the new index.
    if(!slug(p.id)||p.id==='musclevite'||p.id.startsWith('xmas26-'))return [];
    return (p.variants||[]).flatMap(v=>{
      if(!slug(v.id)||seen.has(v.id)||v.id.startsWith('xmas26-')||!price(v))return [];
      seen.add(v.id);
      const brand=p.brand==='Britpro'?'Britpro London':String(p.brand||'');
      const name=[brand,p.name,v.label].filter(Boolean).join(' · ');
      return [{id:v.id,productId:p.id,brand,name,description:String(p.description||p.subtitle||p.name||''),label:String(v.label||''),pricePaise:v.pricePaise,stock:Number.isSafeInteger(v.stock)&&v.stock>=0?v.stock:null,photos:packPhotos(v,origin),url:origin+packPath(v.id)}];
    });
  });
}
export function stockSchema(stock) {
  return Number.isSafeInteger(stock)&&stock>=0?'https://schema.org/'+(stock>0?'InStock':'OutOfStock'):undefined;
}
export function productData(p) {
  const availability=stockSchema(p.stock);
  return {'@context':'https://schema.org','@type':'Product',name:p.name,description:p.description,sku:p.id,url:p.url,
    ...(p.brand?{brand:{'@type':'Brand',name:p.brand}}:{}),
    ...(p.photos.length?{image:p.photos.map(x=>x.url)}:{}),
    offers:{'@type':'Offer',url:p.url,priceCurrency:'INR',price:(p.pricePaise/100).toFixed(2),...(availability?{availability}:{}),seller:{'@type':'Organization',name:'Max Volume Nutrition'}}};
}
export function catalogueSitemap(base, packs, origin) {
  // Retain previously indexed URLs. Refresh their image associations only from exact public pack data.
  const allImages=[...new Set(packs.flatMap(p=>p.photos.map(x=>x.url)))];
  const imageTags=images=>images.map(url=>'<image:image><image:loc>'+safe(url)+'</image:loc></image:image>').join('');
  let result=base.replace(/(<url><loc>[^<]+\/shop\.html<\/loc>)[\s\S]*?<\/url>/,(_,prefix)=>prefix+imageTags(allImages)+'</url>');
  // Avoid advertising URLs for no-longer-priced or hidden seasonal entries.
  return result.replace('</urlset>',packs.map(p=>'  <url><loc>'+safe(p.url)+'</loc>'+imageTags(p.photos.map(x=>x.url))+'</url>').join('\n')+'\n</urlset>');
}
export function productDocument(p, origin) {
  const title=p.name+' | Max Volume Nutrition Chennai';
  const description=(p.description+' Shop at Max Volume Nutrition, Kelambakkam, OMR Chennai.').slice(0,300);
  const images=p.photos.map((photo,i)=>'<figure><img src="'+safe(photo.url)+'" alt="'+safe(p.name+' — '+photo.label)+'" '+(i===0?'loading="eager" fetchpriority="high"':'loading="lazy"')+' decoding="async"><figcaption>'+safe(p.name+' — '+photo.label)+'</figcaption></figure>').join('');
  const stock=p.stock===null?'Contact MVN to confirm availability':p.stock>0?'In stock':'Out of stock';
  const priceText=(p.pricePaise/100).toLocaleString('en-IN',{style:'currency',currency:'INR'});
  const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'},{'@type':'ListItem',position:2,name:'Shop',item:origin+'/shop.html'},{'@type':'ListItem',position:3,name:p.name,item:p.url}]};
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(title)+'</title><meta name="description" content="'+safe(description)+'"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="'+safe(p.url)+'"><meta property="og:type" content="product"><meta property="og:title" content="'+safe(title)+'"><meta property="og:description" content="'+safe(description)+'"><meta property="og:url" content="'+safe(p.url)+'">'+(p.photos.length?'<meta property="og:image" content="'+safe(p.photos[0].url)+'"><meta property="og:image:alt" content="'+safe(p.name)+'">':'')+'<link rel="icon" href="/icons/app-192.png"><link rel="stylesheet" href="/catalogue-seo.css"><script type="application/ld+json">'+json([productData(p),breadcrumb])+'</script></head><body><header><a href="/" aria-label="Max Volume Nutrition home"><img src="/mvn-app-header-logo.webp" alt="Max Volume Nutrition" width="180"></a><nav><a href="/shop.html">Shop</a><a href="/dealer.html">Wholesale</a><a href="/certificate.html">Verify authenticity</a></nav></header><main><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/shop.html">Shop</a> / '+safe(p.brand)+'</nav><article><div class="pack-photos">'+(images||'<p>Exact pack photograph pending verification.</p>')+'</div><div class="pack-details"><p class="brand">'+safe(p.brand)+'</p><h1>'+safe(p.name)+'</h1><p>'+safe(p.description)+'</p><p class="price">'+safe(priceText)+'</p><p>'+safe(stock)+'</p><a class="action" href="/shop.html?pack='+encodeURIComponent(p.id)+'">View product &amp; purchase options</a><p>Confirm ingredients, allergens and directions against the current manufacturer pack.</p><h2>Buy from Max Volume Nutrition</h2><p>Retail and wholesale sports nutrition in Kelambakkam, OMR Chennai, Tamil Nadu. Delivery availability and charges are confirmed for your PIN code.</p><p><a href="/certificate.html">Verify authenticity</a> · <a href="/contact.html">Contact MVN</a> · <a href="/shipping.html">Delivery</a> · <a href="/returns.html">Returns</a></p></div></article></main><footer><a href="/shop.html">Browse all supplements</a> · <a href="/dealer.html">Wholesale enquiries</a> · <a href="/contact.html">Contact MVN</a></footer></body></html>';
}
