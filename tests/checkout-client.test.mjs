import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';

const source=readFileSync(new URL('../public/secure-payments.js',import.meta.url),'utf8');
const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8');
// Keep the client contract tied to the real server's validation expression.
const keyPattern=new RegExp(server.match(/requestKey&&!\/(.*?)\/i\.test\(requestKey\)/)[1],'i');

function fixture({hold=false,storedAttempt=null}={}){
 const nodes={},requests=[],payments=[],session=new Map();
 if(storedAttempt)session.set('mvn-payment-attempt',JSON.stringify(storedAttempt));
 function element(tag='div'){
  const handlers={};
  return {tagName:tag.toUpperCase(),dataset:{},style:{},children:[],value:'',textContent:'',isConnected:true,hidden:false,
   parentElement:{after(){}},addEventListener(type,fn){handlers[type]=fn},handlers,
   append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},
   after(){},setAttribute(){},querySelectorAll(){return[]},querySelector(selector){return this.children.find(child=>child?.tagName===selector.toUpperCase())||null},
   closest(){return null},scrollIntoView(){},reportValidity(){return true}};
 }
 for(const id of ['checkoutFields','paymentPreference','send','customerName','customerPhone','customerAddress','customerCity','customerState','customerPincode','offerCode','priceMessage']){
  nodes[id]=element(id==='customerState'?'select':'input');
 }
 const values={customerName:'Test Buyer',customerPhone:'9876543210',customerAddress:'12 Test Street',customerCity:'Chennai',customerState:'Tamil Nadu',customerPincode:'603103'};
 for(const [id,value] of Object.entries(values))nodes[id].value=value;
 const created=[];
 const document={getElementById:id=>nodes[id]||created.find(node=>node.id===id)||null,createElement:tag=>{const node=element(tag);created.push(node);return node},createTextNode:text=>({textContent:text}),head:element('head')};
 const cart={'whey|0':1},variant={price:100,stock:4};
 const window={Razorpay:class{constructor(options){this.options=options}on(){}open(){payments.push(this.options)}}};
 let release,requested;
 const arrived=new Promise(resolve=>{requested=resolve});
 const wait=hold?new Promise(resolve=>{release=resolve}):Promise.resolve();
 const response=data=>({ok:true,json:async()=>data});
 const context={document,window,cart,crypto:webcrypto,TextEncoder,Intl,retailShippingPaise:500,retailVariantIds:{whey:['whey-coffee']},getItem:()=>({v:variant}),
  cartLimit:v=>v.stock,cartSignature:()=>JSON.stringify(Object.entries(cart).sort().map(([k,q])=>[k,q,variant.price])),
  refreshRetailPrices:async()=>{},drawCart:()=>{},persist:()=>{},
  sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},localStorage:{setItem(){}},
  fetch:async(path,options)=>{
   if(path==='/api/retail/catalog')return response({paymentReady:true,serviceStates:[]});
   if(path==='/api/session')return response({});
   assert.equal(path,'/api/checkout');
   const key=options.headers['Idempotency-Key'];assert.match(key,keyPattern);
   requests.push({key,payload:JSON.parse(options.body)});requested();await wait;
   return response({id:'MV-fixture',token:'test',amount:10500,key:'rzp_test_fixture',currency:'INR',providerOrderId:'order_fixture'});
  }
 };
 runInNewContext(source,context);
 document.getElementById('paymentEmail').value='buyer@example.test';
 document.getElementById('paymentTerms').checked=true;
 const submit=()=>nodes.checkoutFields.handlers.submit({preventDefault(){},stopImmediatePropagation(){}});
 return {nodes,cart,variant,requests,payments,session,arrived,release,submit,note:()=>document.getElementById('securePaymentMessage').textContent};
}

test('checkout sends a valid request key and reuses it on retry',async()=>{
 const f=fixture();await f.submit();
 assert.equal(f.requests.length,1);assert.equal(f.payments.length,1);
 const key=f.requests[0].key;assert.match(key,keyPattern);
 assert.equal(f.nodes.send.dataset.checkoutBusy,'true');
 f.payments[0].modal.ondismiss();
 assert.equal(f.nodes.send.dataset.checkoutBusy,undefined);
 await f.submit();
 assert.equal(f.requests[1].key,key);
 assert.equal(f.payments[1].order_id,'order_fixture');
 const stored=JSON.parse(f.session.get('mvn-payment-attempt'));assert.ok(!JSON.stringify(stored).includes('buyer@example.test'));
 // Preserve a valid saved UUID verbatim to reconcile the same order.
 const recovered=fixture({storedAttempt:{digest:stored.digest,key:'12345678-1234-1234-1234-123456789012'}});
 await recovered.submit();assert.equal(recovered.payments.length,1);assert.equal(recovered.requests[0].key,'12345678-1234-1234-1234-123456789012');
 const malformed=fixture({storedAttempt:{digest:stored.digest,key:'invalid'}});
 await malformed.submit();assert.equal(malformed.payments.length,1);assert.match(malformed.requests[0].key,keyPattern);
});

test('checkout cannot open payment after cart changes during the order request',async()=>{
 const f=fixture({hold:true});
 const task=f.submit();await f.arrived;
 assert.equal(f.nodes.send.disabled,true);
 await f.submit();assert.equal(f.requests.length,1);
 f.cart['whey|0']=2;f.release();await task;
 assert.equal(f.payments.length,0);assert.match(f.note(),/cart or delivery details changed/i);
 assert.equal(f.nodes.send.disabled,false);
 assert.equal(f.cart['whey|0'],2);
});

test('checkout cannot open payment after address changes during the order request',async()=>{
 const f=fixture({hold:true});
 const task=f.submit();await f.arrived;
 f.nodes.customerAddress.value='99 Different Street';f.release();await task;
 assert.equal(f.payments.length,0);assert.match(f.note(),/payment has not been opened/i);
 assert.equal(f.nodes.send.dataset.checkoutBusy,undefined);
});
