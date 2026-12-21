import test from 'node:test';
import assert from 'node:assert/strict';
import {slabMarkup,quoteTrade,saveTradePricingConfig,tradePricingConfig} from '../trade-pricing.mjs';
const p=(id,brand)=>({id,name:id,brand,variants:[{id:id+'-pack',label:'300 g',pricePaise:180000,mrpPaise:250000,stock:100}]});
function fixture(){
 const products=[p('globe-a','Globe-Tech Nutrition'),p('globe-b','Globe-Tech Nutrition'),p('other','Unicorn Pro Series')];let config;
 return {products,pricingTier:u=>u?.tier||'retail',catalogue:()=>products,setting:()=>config,set:(k,v)=>{config=v},tx:fn=>fn(),audit:()=>{},db:{prepare:()=>({get:()=>({brand_preferences:'["Globe-Tech Nutrition","Unicorn Pro Series"]'})})}};
}
const user={id:'test',tier:'wholesale'},line=(id,quantity)=>({variantId:id+'-pack',quantity});
test('all six approved quantity slab boundaries and mixed packs',()=>{
 const C=fixture();
 for(const [qty,markup] of [[1,40],[4,40],[5,35],[9,35],[10,30],[14,30],[15,27],[19,27],[20,25],[24,25],[25,20],[100,20]])assert.equal(slabMarkup(qty),markup);
 assert.equal(quoteTrade(C,user,[line('globe-a',2),line('globe-b',3)]).totalBeforeOffersPaise,900000);
 assert.throws(()=>saveTradePricingConfig(C,'owner',{enabled:true,costs:{'globe-a-pack':100000}}));
 saveTradePricingConfig(C,'owner',{enabled:true,costs:{'globe-a-pack':100000,'globe-b-pack':120000}});
 assert.equal(tradePricingConfig(C).enabled,true);
 const quote=quoteTrade(C,user,[line('globe-a',2),line('globe-b',3),line('other',20)]);
 assert.equal(quote.volumeQuantity,5);
 assert.equal(quote.lines[0].unitPricePaise,135000);assert.equal(quote.lines[1].unitPricePaise,162000);assert.equal(quote.lines[2].unitPricePaise,180000);
 assert.equal(quote.totalBeforeOffersPaise,4356000);
 assert.doesNotMatch(JSON.stringify(quote),/costs|markup|100000|120000/);
 assert.throws(()=>quoteTrade(C,{tier:'retail'},[line('globe-a',1)]));
 assert.throws(()=>quoteTrade(C,user,[line('globe-a',101)]));
 assert.throws(()=>quoteTrade(C,user,[line('globe-a',1),line('globe-a',2)]));
 assert.throws(()=>saveTradePricingConfig(C,'owner',{enabled:true,costs:{'globe-a-pack':200000,'globe-b-pack':120000}}));
});
