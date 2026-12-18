import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
 test('Christmas Nitro Mass 3 kg offer has the correct price, pack and one shaker',()=>{
 const html=readFileSync('public/index.html','utf8');const card=html.match(/<article class="mvn-combo-teaser-card mvn-nitro-christmas-card">[\s\S]*?<\/article>/)?.[0];
 assert.ok(card);assert.match(card,/₹2,099/);assert.match(card,/MRP ₹4,299/);assert.ok(card.includes('nitro-mass-3kg-double-rich-chocolate-cutout.webp'));assert.ok(!card.includes('nitro-mass-5kg'));assert.equal((card.match(/class="mvn-single-shaker-photo"/g)||[]).length,1,'exactly one original shaker photo');assert.match(card,/FREE SHAKER × 1/);assert.ok(card.indexOf('mvn-combo-single-gift')>=0 && card.indexOf('mvn-combo-single-gift')<card.indexOf('mvn-combo-vitamin-gift'));assert.match(card,/viewBox="115 0 545 1167"/);assert.match(card,/mvn-owner-musclevite-60-tabs\.webp/);assert.ok(existsSync('public/assets/mvn-owner-musclevite-60-tabs.webp'));assert.match(card,/https:\/\/wa\.me\//);assert.ok(existsSync('public/assets/unicorn-pro-series-nitro-mass-3kg-double-rich-chocolate-cutout.webp'));
 const products=JSON.parse(readFileSync('data/products.json','utf8'));const v=products.find(p=>p.id==='nitro-mass').variants.find(v=>v.id==='mass-3kg');assert.equal(v.pricePaise,210000);assert.equal(v.mrpPaise,429900);
 });
