import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const app=readFileSync('public/app.js','utf8');
const helper=app.slice(app.indexOf('const mvnDetailDescriptions='),app.indexOf('/* Website-only premium product detail.'));
const safe=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const context={safe,mvnDisplayPackWeight:String};
runInNewContext(helper+';globalThis.describe=mvnDetailDescription;globalThis.overview=mvnDetailOverview;',context);
const ids={ 'potency-whey':'whey','nitro-mass':'mass','pro-creatine':'creatine100g','sturdy-pre':'pre','musclevite':'vitamins' };
test('every existing core, supplier and seasonal product has specific factual overview copy',()=>{
 const fixtures=['data/products.json','data/atn-products-20261230.json','deploy/seasonal-products-20261214.json'].flatMap(p=>JSON.parse(readFileSync(p,'utf8')));
 for(const p of fixtures){
  const product={...p,id:ids[p.id]||'catalog-'+p.id,desc:p.description};
  const description=context.describe(product);
  assert.ok(description.length>80,p.id);
  assert.notEqual(description,p.description,p.id);
  assert.doesNotMatch(description,/guaranteed|cures|clinically proven/i,p.id);
  for(const v of p.variants) {
   const html=context.overview(product,v);
   assert.match(html,/Product description/);
   assert.ok(html.includes(safe(v.label)),p.id+' selected pack');
  }
 }
});
test('new products use supplied catalogue descriptions and safely escape HTML',()=>{
 const product={id:'catalog-new',name:'New product',brand:'Brand',desc:'Original description <b>not markup</b>'};
 assert.equal(context.describe(product),product.desc);
 assert.match(context.overview(product,{label:'120 tablets'}),/&lt;b&gt;not markup&lt;\/b&gt;/);
 assert.match(context.describe({...product,desc:''}),/New product/);
});
test('web dialog updates selected pack and keeps buy, quantity, photos and reviews',()=>{
 assert.match(app,/mvn-detail-layout mvn-detail-enhanced/);
 assert.match(app,/data-mvn-selected-pack[^\n]*textContent=mvnDisplayPackWeight/);
 assert.match(app,/addVerifiedPack\(retailVariantIds\[p.id\]\[current\],quantity/);
 assert.match(app,/mountModalReviews\(p,root,focusReviews\)/);
 assert.equal(app,readFileSync('app.js','utf8'),'root/public app mirrors must match');
});

test('shared product dialog omits the two redundant customer-facing label notices',()=>{
 assert.doesNotMatch(app,/Pack labels and availability|Always refer to the current manufacturer label/);
 assert.match(app,/Ingredients &amp; nutrition information/);
 assert.match(app,/Availability checked automatically/);
});
