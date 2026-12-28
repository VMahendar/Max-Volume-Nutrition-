import test from 'node:test';import assert from 'node:assert/strict';
import {availableBundleStock,inventoryRequirements,orderInventoryLines} from '../shared-stock.mjs';
import {quote} from '../lib.mjs';
const stocks={'mass-3kg':12,'mass-5kg':28,'musclevite-pack':40,'whey-coffee':10,'creatine-blueberry-100g':null};
const stockOf=id=>stocks[id]??null;
test('offers share confirmed physical stock; unknown tracked gifts block only their offer',()=>{
 assert.equal(availableBundleStock('xmas26-mass-3kg-combo',stockOf),12);
 assert.equal(availableBundleStock('xmas26-mass-5kg-combo',stockOf),28);
 assert.equal(availableBundleStock('xmas26-whey-coffee-combo',stockOf),null);
});
test('checkout aggregates base and bundle requirements and preserves historical orders',()=>{
 const lines=[{variantId:'mass-3kg',quantity:2},{variantId:'xmas26-mass-3kg-combo',quantity:3}];
 assert.deepEqual(inventoryRequirements(lines),[{variantId:'mass-3kg',quantity:5},{variantId:'musclevite-pack',quantity:3}]);
 assert.equal(orderInventoryLines({lines}),lines);
 const products=[{name:'Mass',variants:[{id:'mass-3kg',stock:12,pricePaise:210000,label:'3kg'}]},{name:'Multi',variants:[{id:'musclevite-pack',stock:40,pricePaise:40000,label:'60 tablets'}]},{name:'Combo',variants:[{id:'xmas26-mass-3kg-combo',stock:12,pricePaise:209900,label:'3kg + gifts'}]}];
 assert.deepEqual(quote(lines,products,0).inventoryLines,inventoryRequirements(lines));
 assert.throws(()=>quote([{variantId:'mass-3kg',quantity:10},{variantId:'xmas26-mass-3kg-combo',quantity:3}],products,0),/combined quantity/);
 assert.equal(quote([{variantId:'mass-3kg',quantity:1}],products,0).totalPaise,210000);
});
