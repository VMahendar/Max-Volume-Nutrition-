import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProductFragments} from '../product-seo.mjs';
import {firstCarouselHTML} from '../homepage-carousel.mjs';

test('public price display collapses only identical label and price pairs',()=>{
 const variants=[
  {id:'creatine-blueberry',label:'Blueberry · 250 g',pricePaise:89900},
  {id:'cranberry-a',label:'Cranberry · 250 g',pricePaise:89900},
  {id:'cranberry-b',label:'Cranberry · 250 g',pricePaise:89900},
  {id:'cranberry-c',label:'Cranberry · 250 g',pricePaise:99900},
  {id:'cranberry-d',label:'Cranberry · 100 g',pricePaise:35000}
 ];
 const original=JSON.stringify(variants);
 const result=buildProductFragments('/pro-creatine.html',[{id:'pro-creatine',variants}]);
 assert.equal((result.content.match(/class="mvn-retail-variant"/g)||[]).length,4);
 assert.equal((result.content.match(/Cranberry · 250 g<\/span><strong>₹899/g)||[]).length,1);
 assert.match(result.content,/Cranberry · 250 g<\/span><strong>₹999/);
 assert.match(result.content,/Cranberry · 100 g<\/span><strong>₹350/);
 assert.equal(JSON.stringify(variants),original);
});

test('Canadian banner displays origin wording once and preserves unique campaign eyebrow',()=>{
 const slide={id:'globtech-essentials',name:'Globe-Tech',eyebrow:'CANADIAN BRAND · IMPORTED RANGE',title:'CANADIAN',highlight:'PERFORMANCE.',description:'Imported range',button:'SHOP GLOBE-TECH',href:'/shop.html?brand=globtech',images:[]};
 const html=firstCarouselHTML({slides:[slide]});
 assert.equal((html.match(/CANADIAN BRAND · IMPORTED RANGE/g)||[]).length,1);
 assert.match(html,/mvn-campaign-country-badge/);
 assert.match(firstCarouselHTML({slides:[{...slide,eyebrow:'NEW ARRIVALS'}]}),/mvn-campaign-eyebrow">NEW ARRIVALS/);
 assert.match(firstCarouselHTML({slides:[{...slide,id:'unicorn',name:'Unicorn',href:'/shop.html?brand=unicorn',eyebrow:'PROTEIN'}]}),/mvn-campaign-eyebrow">PROTEIN/);
});
