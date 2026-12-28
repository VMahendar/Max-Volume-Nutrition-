import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const shop=fs.readFileSync(new URL('../public/shop.html',import.meta.url),'utf8');
const server=fs.readFileSync(new URL('../server.mjs',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../public/mvn-emblem-live-20261223.css',import.meta.url),'utf8');
function cartFixture({mrp=2400,price=1900,shipping=7500,qty=2,discount=0,stock=3,busy=false,focusAction=null}={}){
 const nodes=Object.fromEntries(['count','floatingCount','floatingCart','items','cart-totals','send','close'].map(id=>[id,{attrs:{},dataset:{},querySelectorAll:()=>[],setAttribute(k,v){this.attrs[k]=v;}}]));
 const remove={dataset:{removeInvalid:'whey|0'}};
 const plus={dataset:{plus:'whey|0'}};
 const minus={dataset:{minus:'whey|0'}};
 const cart={'whey|0':qty};let persisted=0,focused=null;
 nodes.send.dataset.checkoutBusy=String(busy);
 const choices=[remove,plus,minus];plus.disabled=qty>=stock;
 for(const button of [...choices,nodes.close])button.focus=()=>{focused=button};
 const active=focusAction?choices.find(button=>button.dataset[focusAction]):null;
 nodes.items.contains=element=>!!element&&element===active;
 nodes.items.querySelectorAll=selector=>selector.startsWith('button')?choices:[];

 const context={cart,retailShippingPaise:shipping,$:id=>nodes[id],window:{mvnSafeHTML:x=>x},document:{activeElement:active,querySelectorAll:q=>q.includes('remove')?[remove]:q.includes('minus')?[minus]:[plus]},
 totals:()=>({n:cart['whey|0']||0,subtotal:price*(cart['whey|0']||0),discount,total:price*(cart['whey|0']||0)-discount}),
 getItem:()=>({p:{name:'Potency Whey'},v:{price,mrp,label:'Coffee · 5 lb',stock}}),money:n=>'₹'+Number(n).toLocaleString('en-IN'),safe:String,mvnDisplayPackWeight:String,coverImage:()=>'/assets/whey.webp',giftListMarkup:()=>'<div>Included free gifts</div>',cartLimit:v=>v.stock,persist:()=>persisted++};
 vm.runInNewContext(app.slice(app.indexOf('function drawCart(){'),app.indexOf('let bagOpener='))+'\ndrawCart();',context);
 return {nodes,remove,plus,minus,cart,persisted:()=>persisted,focused:()=>focused};
}
test('cart displays verified original price, current price and total savings with configured delivery',()=>{
 const f=cartFixture({discount:150});
 assert.match(f.nodes.items.innerHTML,/MRP ₹2,400/);
 assert.match(f.nodes.items.innerHTML,/₹1,900 \/ pack/);
 assert.match(f.nodes.items.innerHTML,/You save ₹1,000/);
 assert.match(f.nodes['cart-totals'].innerHTML,/You save<\/span><b>₹1,150/);
 assert.match(f.nodes['cart-totals'].innerHTML,/Delivery<\/span><b>₹75/);
 assert.match(f.nodes.items.innerHTML,/>Remove<\/button>/);
 assert.equal(f.nodes.send.disabled,false);
 f.remove.onclick();assert.equal(Object.keys(f.cart).length,0);assert.equal(f.persisted(),1);
});
test('cart shows free delivery only for a known zero charge and no false savings',()=>{
 const f=cartFixture({shipping:0,mrp:1900});
 assert.match(f.nodes['cart-totals'].innerHTML,/Free delivery/);
 assert.doesNotMatch(f.nodes.items.innerHTML,/MRP|You save/);
 assert.doesNotMatch(f.nodes['cart-totals'].innerHTML,/You save/);
 assert.match(cartFixture({shipping:null}).nodes['cart-totals'].innerHTML,/Confirmed before payment/);
 assert.equal(cartFixture({qty:4,stock:3}).nodes.send.disabled,true);
});
test('collection filters and mobile cart layout use the existing controls',()=>{
 assert.doesNotMatch(shop,/<script[^>]*mvn-shopping-tools\.js/,'Save and Compare controls are not inserted in collection');
 assert.match(shop,/SHOP ALL <strong>SUPPLEMENTS/);assert.match(shop,/SHOP GLOBE-TECH/);assert.match(shop,/SHOP UNICORN PRO/);
 assert.match(app,/goalCategories\[shopGoal\]/);assert.match(app,/finderAvailability/);
 assert.match(css,/\.mvn-cart-remove\{[^}]*min-height:44px/);assert.match(css,/#mvnShopFilters\{position:sticky/);
 assert.match(server,/tier:'retail',serviceStates:C.setting\('store'\).serviceStates,shippingPaise:C.setting\('store'\).shippingPaise/);
});

test('cart announcements identify the pack and checkout redraw preserves the busy lock',()=>{
 const f=cartFixture({busy:true,focusAction:'plus'});
 assert.equal(f.nodes['cart-totals'].attrs['role'],'status');
 assert.equal(f.nodes['cart-totals'].attrs['aria-live'],'polite');
 assert.equal(f.nodes['cart-totals'].attrs['aria-atomic'],'true');
 assert.match(f.nodes.items.innerHTML,/Increase quantity of Potency Whey Coffee · 5 lb/);
 assert.equal(f.nodes.send.disabled,true);
 assert.equal(f.focused(),f.plus);
 const max=cartFixture({qty:3,stock:3,focusAction:'plus'});
 assert.notEqual(max.focused(),max.plus);
 assert.ok(max.focused());
});
