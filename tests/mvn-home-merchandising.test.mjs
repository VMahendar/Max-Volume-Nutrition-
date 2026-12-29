import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {optimizeHomeAssets} from '../homepage-carousel.mjs';
const source=readFileSync('public/mvn-home-clean.js','utf8');
const raw=[...JSON.parse(readFileSync('data/products.json','utf8')),...JSON.parse(readFileSync('deploy/seasonal-products-20261214.json','utf8'))];
const products=raw.map(p=>({...p,variants:p.variants.map(v=>({...v,stock:null}))}));
class El {
 constructor(tag,cls='',id=''){this.tagName=tag.toUpperCase();this.className=cls;this.id=id;this.children=[];this.dataset={};this.attrs={};this.listeners={};this._text='';this.hidden=false;this.value='';this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.classList.contains(c))this.className+=' '+c;},remove:c=>{this.className=this.className.split(' ').filter(x=>x!==c).join(' ');}};}
 get childElementCount(){return this.children.length;} get lastElementChild(){return this.children.at(-1);}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('');} set textContent(v){this._text=String(v);this.replaceChildren();}
 append(...els){for(const e of els){e.remove();e.parent=this;this.children.push(e);if(this.tagName==='SELECT'&&this.children.length===1)this.value=e.value;}}
 prepend(...els){for(const e of els.reverse()){e.remove();e.parent=this;this.children.unshift(e);}}
 remove(){if(this.parent){const i=this.parent.children.indexOf(this);if(i>=0)this.parent.children.splice(i,1);this.parent=null;}}
 replaceChildren(...els){for(const e of [...this.children])e.remove();this.append(...els);}
 before(...els){for(const e of els)this.parent.insertBefore(e,this);}
 insertBefore(e,node){e.remove();e.parent=this;this.children.splice(this.children.indexOf(node),0,e);}
 replaceWith(e){this.parent.insertBefore(e,this);this.remove();}
 setAttribute(k,v){this.attrs[k]=String(v);}
 addEventListener(k,fn){this.listeners[k]=fn;}
 matches(q){if(q[0]==='#')return this.id===q.slice(1);if(q[0]==='.')return this.classList.contains(q.slice(1));return this.tagName.toLowerCase()===q;}
 querySelectorAll(q){if(q.includes(' ')||q.includes('['))return [];return this.children.flatMap(c=>[...(c.matches(q)?[c]:[]),...c.querySelectorAll(q)]);}
 querySelector(q){return this.querySelectorAll(q)[0]||null;}
 scrollIntoView(){} focus(){}
}
function fixture(now,unavailable=false){
 const liveProducts=products.map(p=>({...p,variants:p.variants.map(v=>({...v,stock:unavailable==='zero'?0:unavailable?null:10}))}));
 const body=new El('body','mvn-showcase-home');
 for(const id of ['mvn-dual-holiday','mvn-force-landscape','mvn-unicorn-festive-banner','mvnEditorial','mvn-christmas-offers','unicorn-combo-offer'])body.append(new El('section','',id));
 for(const cls of ['mvn-preview-best','mvn-home-trustline','mvn-category-home','mvn-goal-section','mvn-home-stack','mvn-home-brands','mvn-learn-home','mvn-shop-guide'])body.append(new El('section',cls));
 const reviews=new El('section','','mvnHomeReviews');reviews.append(new El('div','mvn-home-review-grid'));body.append(reviews,new El('footer'));
 const events=[];
 const document={body,createElement:t=>new El(t),createElementNS:(_n,t)=>new El(t),getElementById:id=>body.querySelector('#'+id),querySelector:q=>body.querySelector(q),querySelectorAll:q=>body.querySelectorAll(q),dispatchEvent:e=>{events.push(e);e.detail.complete('');}};
 class Clock extends Date{static now(){return now;}}
 runInNewContext(source,{document,Date:Clock,Intl,AbortSignal,CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},fetch:async url=>({ok:true,json:async()=>url.includes('/api/reviews')?{reviews:[]}:{tier:'retail',products:liveProducts}}),setTimeout:()=>1,clearTimeout:()=>{}});
 return {document,events,body};
}
test('sale-first homepage: one hero, seven combos, four regular cards and one cart event per selection',async()=>{
 const {document,events}=fixture(Date.parse('2026-12-21T12:00:00+05:30'));
 await new Promise(resolve=>setImmediate(resolve));
 const root=document.getElementById('mvn-clean-home');
 assert.deepEqual(root.children.map(x=>x.id),['mvnSaleHero','mvnHomeSearch','mvnStoreTrust','mvnBestSellersClean','christmas-combos','','shop-by-category','mvnHomeGoals','mvnTopBrands','mvnHomeReviews','mvnHomeDelivery']);
 assert.equal(document.getElementById('mvnStoreTrust').querySelectorAll('a').length,4);
 assert.equal(document.getElementById('mvnTopBrands').querySelector('h2').textContent,'TOP BRANDS');
 assert.equal(document.getElementById('mvnTopBrands').querySelectorAll('.mvn-brand-entry').length,2);
 assert.equal(root.querySelector('h1').textContent,'WHEY & GAINER SALE');
 assert.equal(root.querySelectorAll('.mvn-category-shortcut').length,6);
 const combos=document.getElementById('christmas-combos').querySelectorAll('.mvn-clean-card');
 const imports=document.getElementById('mvnBestSellersClean').querySelectorAll('.mvn-clean-card');
 assert.equal(combos.length,7);assert.equal(imports.length,4);
 const cards=[...combos,...imports];
 assert.equal(cards.every(c=>c.querySelectorAll('figure').length===0),true);
 // Two clean, full-pack images replace the five heavyweight/rough-edged hero photos.
 const heroPhotos=root.querySelector('.mvn-sale-scene').querySelectorAll('img');
 assert.deepEqual(heroPhotos.map(img=>img.src),['/assets/mvn-owner-potency-whey-coffee-5lb.webp','/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp']);
 assert.equal(heroPhotos[0].fetchPriority,'high');
 assert.equal(heroPhotos[1].fetchPriority,'auto');
 assert.ok(heroPhotos.every(img=>img.loading==='eager'&&img.width>0&&img.height>0));
 assert.ok(heroPhotos.reduce((sum,img)=>sum+readFileSync('public'+img.src).length,0)<220000,'hero image payload stays under 220 KB');
 assert.equal(combos[0].querySelector('.mvn-festive-gift-checklist').querySelectorAll('li').length,4);
 assert.deepEqual(combos.map(c=>c.dataset.giftCount),['4','4','4','1','3','3','3']);
 assert.equal(root.querySelector('#mvnBestSellersClean').querySelector('h2').textContent,'BEST SELLERS');
 assert.match(combos[0].textContent,/₹4,600.*₹8,599/);assert.match(root.querySelector('.mvn-sale-values').textContent,/MRP ₹8,599Now ₹4,600Save ₹3,999/);
 assert.match(combos[1].textContent,/₹2,099.*₹4,299/);
 assert.match(combos[2].textContent,/₹3,099.*₹6,580/);
 assert.match(combos[2].textContent,/52% OFF/);
 for(const card of cards){assert.equal(card.querySelector('button').textContent,'ADD TO CART');assert.equal(card.querySelector('button').disabled,false);assert.equal(card.querySelector('.mvn-card-whatsapp'),null);assert.equal(card.querySelector('.mvn-clean-status').hidden,true);}
 for(const img of root.querySelectorAll('img')){assert.ok(img.src,'no empty src');assert.ok(existsSync('public'+img.src),img.src);}
 const force=imports[3].querySelector('select');force.value='globtech-force-berry';force.listeners.change();
 assert.match(imports[3].textContent,/Red Fusion Berry/);
 const buy=imports[3].querySelector('button');await buy.listeners.click();
 assert.equal(events[0].type,'mvn:finder-add');assert.equal(events[0].detail.variantId,'globtech-force-berry');assert.equal(events[0].detail.pricePaise,260000);
 await combos[0].querySelector('button').listeners.click();
 assert.equal(events.length,2);assert.equal(events[1].detail.variantId,'xmas26-whey-coffee-combo');assert.equal(events[1].detail.pricePaise,460000);
 assert.equal(document.getElementById('full-collection'),null);
 assert.equal(document.getElementById('mvn-christmas-offers'),null);
 assert.equal(document.getElementById('mvn-force-landscape'),null);
 assert.equal(root.querySelector('.mvn-learn-home'),null);
});
test('festive sections are absent from the new year; four regular best sellers remain',async()=>{
 const {document}=fixture(Date.parse('2027-01-01T00:00:00+05:30'));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(document.getElementById('christmas-combos'),null);
 assert.equal(document.getElementById('mvnSaleHero').querySelector('h1').textContent,'PERFORMANCE NUTRITION');
 assert.equal(document.getElementById('mvnSaleHero').querySelector('.mvn-clean-btn').href,'/shop.html');
 assert.equal(document.getElementById('mvn-christmas-offers'),null);
 assert.equal(document.getElementById('mvnBestSellersClean').querySelectorAll('.mvn-clean-card').length,4);
});
test('closed dialogs and one-row header are guarded by the homepage CSS, and education is on the blog',()=>{
 const css=readFileSync('public/mvn-festive-declutter.css','utf8');
 const html=readFileSync('public/index.html','utf8');
 assert.match(css,/dialog:not\(\[open\]\)/);
 assert.match(css,/#drawer\[hidden\]/);
 assert.match(css,/flex-wrap:nowrap!important/);
 assert.match(html,/mvn-festive-main-nav/);
 assert.match(html,/mvn-festive-mobile-nav/);
 assert.match(readFileSync('public/blog.html','utf8'),/Know your supplement/i);
 assert.equal(html,readFileSync('index.html','utf8'));
});

test('unknown stock cannot be added to an online cart',async()=>{
 const {document,events}=fixture(Date.parse('2026-12-21T12:00:00+05:30'),true);
 await new Promise(resolve=>setImmediate(resolve));
 const combo=document.getElementById('christmas-combos').querySelector('.mvn-clean-card');
 assert.equal(combo.querySelector('button').disabled,true);
 assert.equal(combo.querySelector('button').textContent,'STOCK TO CONFIRM');
 assert.match(combo.textContent,/Gift stock confirmation required/);
 assert.equal(events.length,0);
});

test('confirmed zero stock remains sold out',async()=>{
 const {document,events}=fixture(Date.parse('2026-12-29T12:00:00+05:30'),'zero');
 await new Promise(resolve=>setImmediate(resolve));
 const combo=document.getElementById('christmas-combos').querySelector('.mvn-clean-card');
 assert.equal(combo.querySelector('button').disabled,true);
 assert.equal(combo.querySelector('button').textContent,'OUT OF STOCK');
 assert.equal(events.length,0);
});

test('sale home preloads the two lightweight current packs instead of old banner artwork',()=>{
 const html='<head><link rel="preload" as="image" href="/assets/old.png" fetchpriority="high"></head><body class="mvn-showcase-home"><img class="original-brand-logo" src="logo.webp"><img src="/assets/old.png" loading="eager" fetchpriority="high"></body>';
 const optimized=optimizeHomeAssets(html);
 assert.match(optimized,/<link rel="preload" as="image" href="\/assets\/mvn-owner-potency-whey-coffee-5lb\.webp" fetchpriority="high">/);
 assert.match(optimized,/<link rel="preload" as="image" href="\/assets\/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout\.webp">/);
 assert.doesNotMatch(optimized,/<link[^>]+old\.png/);
 assert.match(optimized,/<img src="\/assets\/old\.png" loading="lazy" fetchpriority="low">/);
 assert.match(optimized,/<img class="original-brand-logo" src="logo\.webp">/);
});
