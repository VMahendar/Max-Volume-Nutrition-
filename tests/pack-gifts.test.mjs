import test from 'node:test';
import assert from 'node:assert/strict';
import {preservePackGifts,restoreMissingSeasonalGifts} from '../pack-gifts.mjs';
const approved={id:'offer',variants:[{id:'p',gifts:[{name:'Shaker',image:'assets/shaker.png'}]}]};
test('owner pack edits preserve approved gift metadata without trusting incoming gift fields',()=>{
 const result={id:'p',pricePaise:460000,mrpPaise:859900};
 assert.deepEqual(preservePackGifts(result,approved.variants[0]),{...result,gifts:approved.variants[0].gifts});
 assert.deepEqual(preservePackGifts({id:'other'},undefined),{id:'other'});
});
test('migration restores missing gifts, preserving existing values and is idempotent',()=>{
 const product={id:'offer',variants:[{id:'p',label:'Owner label',pricePaise:460000,mrpPaise:859900}]};
 assert.equal(restoreMissingSeasonalGifts(product,approved),true);
 assert.deepEqual(product.variants[0],{id:'p',label:'Owner label',pricePaise:460000,mrpPaise:859900,gifts:approved.variants[0].gifts});
 assert.equal(restoreMissingSeasonalGifts(product,approved),false);
 assert.equal(restoreMissingSeasonalGifts({id:'other',variants:product.variants},approved),false);
});
