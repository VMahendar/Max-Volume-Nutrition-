import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('public/app.js','utf8');
const body=source.slice(source.indexOf('function isChristmasPack('),source.indexOf('function card(p){'));
let clock=Date.parse('2026-12-21T00:00:00+05:30');
const sandbox={Date:{now:()=>clock,parse:Date.parse},isFullShop:true,document:{body:{classList:{contains:()=>false}}},money:n=>'₹'+Number(n).toLocaleString('en-IN'),packFacts:(p,i)=>p.variants[i].facts||'',safe:x=>String(x),retailOfferMarkup:()=>'',priceMarkup:v=>v.price===null?'Coming soon':'fallback'};
vm.createContext(sandbox);vm.runInContext(body,sandbox);
test('shop pricing uses exact variant MRP, discount and known servings',()=>{
 const p={variants:[{price:5500,mrp:8599,facts:'Pack label: 24 g protein · 70 servings per pack'},{price:3499,facts:'Pack label: 50 servings per pack'},{price:null}]};
 const first=sandbox.shopCardPrice(p,0);
 assert.match(first,/<div class="shop-price-line">.*₹5,500.*MRP ₹8,599.*36% OFF.*<\/div>/);assert.match(first,/₹5,500/);assert.match(first,/MRP ₹8,599/);assert.match(first,/36% OFF/);assert.match(first,/mvn-card-savings">Save ₹3,099/);assert.match(first,/₹79\/serving/);
 assert.match(sandbox.shopCardFacts(p,0),/shop-fact-pill/);
 const second=sandbox.shopCardPrice(p,1);assert.match(second,/₹70\/serving/);assert.doesNotMatch(second,/mrp-value|discount-value/);
 assert.equal(sandbox.shopCardPrice(p,2),'Coming soon');
});
test('shop and source mirrors use new price presentation',()=>{
 assert.equal(readFileSync('shop.html','utf8'),readFileSync('public/shop.html','utf8'));
 assert.equal(readFileSync('app.js','utf8'),source);
 assert.match(readFileSync('public/shop.html','utf8'),/mvn-shop-price-forward-20261124\.css/);
 assert.match(source,/shopCardPrice\(p,s\.value\)/);
});

test('Christmas gift and savings only apply to the distinct seasonal pack before expiry',()=>{const p={id:'catalog-xmas26-creatine',brand:'Globe-Tech Nutrition',variants:[{label:'400 g · Free shaker',price:1999,mrp:2499}]};const html=sandbox.shopCardPrice(p,0);assert.match(html,/LIMITED-TIME CHRISTMAS OFFER/);assert.match(html,/20% OFF/);assert.match(html,/Save ₹500/);assert.match(html,/FREE SHAKER/i);assert.doesNotMatch(sandbox.shopCardPrice({...p,id:'globtech-creatine'},0),/LIMITED-TIME CHRISTMAS OFFER|FREE SHAKER/i);clock=Date.parse('2027-01-01T00:00:00+05:30');assert.doesNotMatch(sandbox.shopCardPrice(p,0),/LIMITED-TIME CHRISTMAS OFFER|FREE SHAKER/i);});
