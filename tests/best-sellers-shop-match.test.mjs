import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('homepage best sellers matches shop cards and original product photography',()=>{
 const home=readFileSync('public/index.html','utf8');
 const mirror=readFileSync('index.html','utf8');
 const shop=readFileSync('public/shop.html','utf8');
 const css=readFileSync('public/mvn-best-sellers-shop-match.css','utf8');
 assert.equal(home,mirror,'mirrored homepage must match');
 assert.match(home,/mvn-best-sellers-shop-match\.css/);
 const section=home.match(/<section class="mvn-preview-best mvn-home-featured"[\s\S]*?<\/section>/)?.[0];
 assert.ok(section,'Best Sellers section present');
 assert.equal((section.match(/class="mvn-best-product"/g)||[]).length,9);
 for(const src of ['mvn-owner-potency-whey-coffee-5lb.webp','unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp','globtech-f1-2-official.webp','globtech-crea-pump-official.webp']){
  assert.ok(section.includes(src),'homepage Best Sellers uses '+src);
  assert.ok((shop+readFileSync('public/app.js','utf8')).includes(src),'Shop All uses '+src);
 }
 for(const url of ['/potency-whey.html','/nitro-mass.html','pack=globtech-force-pineapple'])assert.ok(section.includes(url));
 const source=JSON.parse(readFileSync('data/atn-products-20261230.json','utf8'));
 for(const id of ['britpro-multivitamin','britpro-zma','britpro-l-arginine','international-vms-testo-booster','international-mass-5kg']){
  const p=source.find(x=>x.id===id);assert.ok(p,'approved product '+id);
  assert.ok(section.includes('data-home-product="catalog-'+id+'"'));
  assert.ok(section.includes(p.variants[0].image.replaceAll('&','&amp;')),'exact supplier image '+id);
 }
 for(const brand of ['unicorn','globtech','britpro','international'])assert.ok(home.includes('href="/shop.html?brand='+brand+'"'));
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/object-fit:contain/);
 assert.match(home,/assets\/mvn-owner-potency-whey-coffee-5lb\.webp/,'approved hero pack is used');
});
