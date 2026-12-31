import test from 'node:test';
import assert from 'node:assert/strict';
import {publicPacks, productData, productDocument, catalogueSitemap, packPhotos} from '../catalogue-seo.mjs';
import {readFileSync} from 'node:fs';
const origin='https://maxvolumenutriton.shop';
const catalogue=[...JSON.parse(readFileSync(new URL('../public/catalog.json',import.meta.url))),...JSON.parse(readFileSync(new URL('../data/atn-products-20261230.json',import.meta.url)))];
test('exact variants cover the 14 published product families without hidden or seasonal products',()=>{
 const packs=publicPacks(catalogue,origin);
 assert.equal(new Set(packs.map(p=>p.productId)).size,14);
 assert.equal(packs.length,new Set(packs.map(p=>p.id)).size);
 for(const p of packs){
  const original=catalogue.find(c=>c.id===p.productId).variants.find(v=>v.id===p.id);
  assert.equal(p.pricePaise,original.pricePaise);
  assert.deepEqual(p.photos,packPhotos(original,origin));
  const data=productData(p),html=productDocument(p,origin);
  assert.equal(data.sku,p.id);
  assert.equal(data.offers.price,(original.pricePaise/100).toFixed(2));
  assert.ok(html.includes('rel="canonical" href="'+p.url+'"'));
  assert.ok(html.includes('/shop.html?pack='+p.id));
  assert.ok(html.includes('application/ld+json'));
  if(original.stock===null)assert.equal(data.offers.availability,undefined);
 }
 assert.equal(packs.find(p=>p.id==='whey-chocolate').photos.length,0);
 assert.equal(packs.find(p=>p.id==='creatine-cranberry-100g').photos.length,0);
});
test('sitemap contains every pack URL and escapes image query strings',()=>{
 const packs=publicPacks(catalogue,origin);
 const sitemap=catalogueSitemap(readFileSync(new URL('../public/sitemap.xml',import.meta.url),'utf8'),packs,origin);
 for(const p of packs)assert.ok(sitemap.includes('<loc>'+p.url+'</loc>'));
 assert.ok(sitemap.includes('<image:image>'));
 assert.match(sitemap,/&amp;width=/);
 assert.ok(!sitemap.includes('/products/musclevite-pack'));
});
test('private prices and malicious markup never enter public product documents',()=>{
 const [p]=publicPacks([{id:'safe',brand:'<script>bad</script>',name:'Test',description:'<script>bad</script>',variants:[{id:'pack',pricePaise:10000,prices:{wholesale:1},stock:0,image:'javascript:bad'}]}],origin);
 const html=productDocument(p,origin);
 assert.ok(!html.includes('<script>bad</script>'));
 assert.ok(!html.includes('wholesale":1'));
 assert.equal(productData(p).offers.availability,'https://schema.org/OutOfStock');
 assert.equal(p.photos.length,0);
});
