import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const expected={
  "mvn-owner-potency-whey-coffee-5lb.webp": "cd286cf91588645783b33bb6598f9c4bcc7c2f90e1ae6d02b3a1e9cc4888eb87",
  "mvn-owner-pro-creatine-blueberry-100g.png": "34ae506962979642f71c342286a1553d4095325e950661a0bbc57e7e33d77c2e",
  "mvn-owner-musclevite-60-tabs.webp": "19e57c6a4354c1bd50a2cd089099e565f4435d201c75e2dd15cd40a2dc0c8e82",
  "mvn-owner-mb-oats-50g.webp": "f3bfa49b33ceadb22cd17d98e00ec44b796650861cdae52c7c3db304e4f98ba8",
  "mvn-owner-mb-bar-choco-almond.webp": "bbe57ffb225cbed690cc2f64ea5813775df46f26c746662b03d89177331683e5"
};
test('owner-approved Christmas photos are byte-exact and correctly assigned',()=>{
 const html=readFileSync('public/index.html','utf8');
 const js=readFileSync('public/mvn-home-clean.js','utf8');
 const combo=html.match(/<section class="mvn-combo-teaser" id="unicorn-combo-offer"[\s\S]*?<\/section>/)?.[0];
 assert.ok(combo);for(const [name,sha] of Object.entries(expected)){
  assert.equal(createHash('sha256').update(readFileSync('public/assets/'+name)).digest('hex'),sha);
  assert.ok(combo.includes('/assets/'+name),name+' appears in the original combo photo stage');
 }
 assert.ok(js.includes("headline.textContent=seasonal?'WHEY & GAINER SALE':'PERFORMANCE NUTRITION'"));
 assert.ok(js.includes("heroCta.href=seasonal?'#christmas-combos':'/shop.html'"));
 assert.ok(js.includes("/assets/mvn-owner-potency-whey-coffee-5lb.webp"));
 assert.ok(js.includes("/assets/mvn-owner-mb-bar-choco-almond.webp"));
 assert.match(js,/offers=section\('christmas-combos','CHRISTMAS COMBO OFFERS'/);
 assert.match(js,/mvn:finder-add/);
 assert.ok(html.includes('src="mvn-app-header-logo.webp"'));
 assert.ok(combo.includes('FREE MB BAR × 1'));
 assert.ok(combo.includes('Blueberry 100 g'));
});
