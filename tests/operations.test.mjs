import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {resolve} from 'node:path';import {spawn} from 'node:child_process';import {DatabaseSync} from 'node:sqlite';import {createHmac,randomUUID} from 'node:crypto';
const customer={name:'Test Customer',phone:'9876543210',email:'customer@example.com',address:'12 Test Street',city:'Chennai',pincode:'600001',state:'Tamil Nadu',gstin:'33AAAAA0000A1Z5',brands:['Globe-Tech Nutrition']};
async function fixture(extraEnv={},attempt=0){const dir=mkdtempSync(resolve(tmpdir(),'mvn-ops-'));mkdirSync(resolve(dir,'data'));mkdirSync(resolve(dir,'public'));writeFileSync(resolve(dir,'public/index.html'),'Store fixture');writeFileSync(resolve(dir,'data/products.json'),JSON.stringify([{id:'product',name:'Product',brand:'Globe-Tech Nutrition',category:'Protein',subtitle:'Test pack',description:'Test description',hsn:'21069099',gstRateBps:1800,variants:[{id:'a',label:'Pack',pricePaise:10000,prices:{gym:9000,wholesale:8000},stock:10}]}]));writeFileSync(resolve(dir,'data/store.json'),JSON.stringify({address:'Business address',supportEmail:'store@example.com',serviceStates:['Tamil Nadu'],shippingPaise:500}));const port=35000+Math.floor(Math.random()*10000),origin='http://localhost:'+port;const child=spawn(process.execPath,['--import',resolve('tests/mock-provider.mjs'),resolve('server.mjs')],{cwd:dir,env:{...process.env,NODE_ENV:'test',STAGING_MODE:'false',PAYMENT_MODE:'test',LIVE_PAYMENTS_APPROVED:'false',PORT:String(port),PUBLIC_ORIGIN:origin,PAYMENTS_ENABLED:'true',RAZORPAY_TESTED:'true',POLICIES_APPROVED:'true',RAZORPAY_KEY_ID:'rzp_test_fixture',RAZORPAY_KEY_SECRET:'fixture-secret',RAZORPAY_WEBHOOK_SECRET:'fixture-webhook',SHIPROCKET_ENABLED:'false',SHIPROCKET_TESTED:'false',SHIPROCKET_EMAIL:'',SHIPROCKET_PASSWORD:'',SHIPROCKET_PICKUP:'',DATA_DIR:resolve(dir,'runtime'),...extraEnv},stdio:['ignore','pipe','pipe']});let stderr='';child.stderr.on('data',x=>stderr+=x);try{await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('Startup timeout '+stderr)),5000);child.stdout.once('data',()=>{clearTimeout(timer);ok();});child.once('exit',()=>{clearTimeout(timer);no(Error('Server exited '+stderr));});});}catch(error){if(child.exitCode===null&&child.signalCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited;}rmSync(dir,{recursive:true,force:true});if(/EADDRINUSE/.test(String(error))&&attempt<3)return fixture(extraEnv,attempt+1);throw error;}const db=new DatabaseSync(resolve(dir,'runtime/orders.sqlite'));
const client=()=>{let cookie='';return async(path,body,headers={})=>{const r=await fetch(origin+path,{method:body===undefined?'GET':'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)});const set=r.headers.get('set-cookie');if(set)cookie=set.split(';')[0];return {status:r.status,body:await r.json(),headers:r.headers};};};return {dir,db,client,origin,async close(){db.close();if(child.exitCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited;}rmSync(dir,{recursive:true,force:true});}};}
const password='correct-horse-test-password';
test('accounts isolate orders; dealer approval controls pricing; admin endpoints reject customers',async()=>{const f=await fixture();try{const a=f.client(),b=f.client(),admin=f.client();assert.equal((await a('/api/me/orders')).status,401);assert.equal((await a('/api/register',{acceptedTerms:true,name:'Customer',email:customer.email,password,role:'admin'})).status,200);assert.equal((await a('/api/session')).body.user.role,'customer');assert.equal((await a('/api/admin/overview')).status,403);assert.equal((await a('/api/dealer',{kind:'gym',business:'Test Gym',gstin:''})).status,200);assert.equal((await a('/api/catalog')).body.tier,'retail');assert.equal((await a('/api/catalog')).body.products[0].variants[0].prices,undefined);
await admin('/api/register',{acceptedTerms:true,name:'Admin',email:'admin@example.com',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'").run();const userId=(await a('/api/session')).body.user.id;assert.equal((await admin('/api/admin/dealer',{userId,status:'approved'})).status,200);assert.equal((await a('/api/catalog')).body.products[0].variants[0].pricePaise,9000);assert.equal((await admin('/api/admin/dealer',{userId,status:'approved',expectedStatus:'pending'})).status,200);assert.equal(f.db.prepare("SELECT COUNT(*) n FROM audit WHERE action='dealer.approved'").get().n,1);assert.equal((await admin('/api/admin/dealer',{userId,status:'rejected',expectedStatus:'pending'})).status,409);f.db.prepare("UPDATE users SET role='admin' WHERE id=?").run(userId);assert.equal((await a('/api/admin/overview')).body.products[0].variants[0].pricePaise,10000);f.db.prepare("UPDATE users SET role='customer' WHERE id=?").run(userId);
await b('/api/register',{acceptedTerms:true,name:'Other',email:'other@example.com',password});const created=await a('/api/checkout',{items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true},{'Idempotency-Key':randomUUID()});assert.equal(created.status,200,JSON.stringify(created.body));assert.equal(created.body.amount,9500);assert.equal((await a('/api/me/orders')).body.orders.length,1);assert.equal((await b('/api/me/orders')).body.orders.length,0);assert.equal((await b('/api/order-status',{id:created.body.id})).status,404);assert.equal((await a('/api/order-status',{id:created.body.id})).status,200);assert.equal((await b('/api/invoice',{id:created.body.id})).status,404);
assert.equal((await a('/api/password',{currentPassword:'wrong',password:'another-strong-password'})).status,401);assert.equal((await a('/api/password',{currentPassword:password,password:'another-strong-password'})).status,200);assert.equal((await a('/api/session')).body.user,null);assert.equal((await a('/api/login',{email:customer.email,password})).status,401);assert.equal((await a('/api/login',{email:customer.email,password:'another-strong-password'})).status,200);await a('/api/logout',{});assert.equal((await a('/api/session')).body.user,null);
}finally{await f.close();}});
test('idempotent checkout holds stock once; paid webhooks deduct once; inventory edits reject stale and reserved stock',async()=>{const f=await fixture();try{const a=f.client();const payload={items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true},headers={'Idempotency-Key':randomUUID()};const results=await Promise.all([a('/api/checkout',payload,headers),a('/api/checkout',payload,headers)]);const created=results.find(x=>x.status===200);assert.ok(created,JSON.stringify(results));const repeat=await a('/api/checkout',payload,headers);assert.equal(repeat.body.id,created.body.id);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM orders').get().n,1);assert.equal((await a('/api/catalog')).body.products[0].variants[0].stock,9);assert.equal((await a('/api/checkout',{...payload,items:[{variantId:'a',quantity:2}]},headers)).status,409);
const admin=f.client();await admin('/api/register',{acceptedTerms:true,name:'Admin',email:'admin@example.com',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'").run();assert.equal((await admin('/api/admin/inventory',{variantId:'a',onHand:0,version:0,reason:'count'})).status,409);assert.equal((await admin('/api/admin/inventory',{variantId:'a',onHand:12,version:0,reason:'restock'})).status,200);assert.equal((await admin('/api/admin/inventory',{variantId:'a',onHand:20,version:0,reason:'stale'})).status,409);
const event=JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_fixture',order_id:'order_fixture',amount:10500,currency:'INR',status:'captured'}}}});assert.equal((await a('/api/webhook',event,{'x-razorpay-signature':'bad'})).status,400);const badEvent=event.replace('10500','1'),badSig=createHmac('sha256','fixture-webhook').update(badEvent).digest('hex');assert.equal((await a('/api/webhook',badEvent,{'x-razorpay-signature':badSig})).status,400);const sig=createHmac('sha256','fixture-webhook').update(event).digest('hex');for(let i=0;i<2;i++)assert.equal((await a('/api/webhook',event,{'x-razorpay-signature':sig})).status,200);assert.equal(f.db.prepare("SELECT on_hand FROM inventory WHERE variant_id='a'").get().on_hand,11);assert.equal((await a('/api/catalog')).body.products[0].variants[0].stock,11);
assert.equal((await admin('/api/admin/fulfilment',{id:created.body.id,status:'delivered'})).status,409);assert.equal((await admin('/api/admin/fulfilment',{id:created.body.id,status:'processing'})).status,200);assert.equal((await admin('/api/admin/fulfilment',{id:created.body.id,status:'shipped',tracking:'AWB123'})).status,200);assert.equal((await admin('/api/admin/fulfilment',{id:created.body.id,status:'delivered'})).status,200);assert.equal((await admin('/api/admin/shipment',{id:created.body.id,weight:1,length:10,breadth:10,height:10})).status,503);
assert.equal((await a('/api/checkout',payload,headers)).status,409);
}finally{await f.close();}});
test('security gates reject cross-origin, private files, invalid products, unapproved tax and missing tier prices',async()=>{const f=await fixture();try{const a=f.client();assert.equal((await a('/api/register',{acceptedTerms:true,name:'User',email:customer.email,password},{Origin:'https://evil.example'})).status,403);await a('/api/register',{acceptedTerms:true,name:'Admin',email:customer.email,password});f.db.prepare("UPDATE users SET role='admin' WHERE email=?").run(customer.email);const overview=(await a('/api/admin/overview')).body;const p=overview.products[0];assert.equal((await a('/api/admin/product',{...p,image:'javascript:alert(1)'})).status,400);assert.equal((await a('/api/admin/product',{...p,variants:[]})).status,400);assert.equal((await a('/api/admin/tax',{enabled:true,approved:false,sellerStateCode:'33',sellerGstin:'',legalName:'',address:'',shippingRateBps:0,invoicePrefix:'MV'})).status,400);assert.equal((await a('/api/admin/store',{address:'Business address',supportEmail:'store@example.com',shippingPaise:0,serviceStates:['Unknown']})).status,400);
const c=f.client();await c('/api/register',{acceptedTerms:true,name:'Customer',email:'other@example.com',password});await c('/api/dealer',{kind:'wholesale',business:'Wholesale',gstin:''});const userId=(await c('/api/session')).body.user.id;await a('/api/admin/dealer',{userId,status:'approved'});p.variants[0].prices={};assert.equal((await a('/api/admin/product',p)).status,200);assert.equal((await c('/api/catalog')).body.products[0].variants[0].pricePaise,null);assert.equal((await c('/api/checkout',{items:[{variantId:'a',quantity:1}],customer:{...customer,email:'other@example.com'},acceptedTerms:true})).status,400);
assert.equal((await a('/runtime/orders.sqlite')).status,404);assert.equal((await a('/data/products.json')).status,404);assert.equal((await a('/.env')).status,404);assert.equal((await a('/api/session')).headers.get('content-security-policy').includes("object-src 'none'"),true);assert.equal((await a('/api/login',{email:customer.email,password})).headers.get('set-cookie').includes('HttpOnly; SameSite=Strict'),true);
}finally{await f.close();}});
test('concurrent distinct checkouts cannot oversell the last unit',async()=>{const f=await fixture();try{f.db.prepare("UPDATE inventory SET on_hand=1 WHERE variant_id='a'").run();const a=f.client(),p={items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true};const results=await Promise.all([a('/api/checkout',p,{'Idempotency-Key':randomUUID()}),a('/api/checkout',p,{'Idempotency-Key':randomUUID()})]);assert.equal(results.filter(x=>x.status===200).length,1);assert.equal(results.filter(x=>x.status===400).length,1);assert.equal((await a('/api/catalog')).body.products[0].variants[0].stock,0);}finally{await f.close();}});
test('definitive provider rejection releases stock; uncertain provider failure preserves reservation and blocks duplicate creation',async()=>{for(const mode of ['rejected','timeout']){const f=await fixture({FIXTURE_PROVIDER_FAILURE:mode});try{const a=f.client(),p={items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true},headers={'Idempotency-Key':randomUUID()};const result=await a('/api/checkout',p,headers);assert.equal(result.status,mode==='rejected'?502:500);assert.equal((await a('/api/catalog')).body.products[0].variants[0].stock,mode==='rejected'?10:9);assert.equal((await a('/api/checkout',p,headers)).status,409);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM orders').get().n,1);}finally{await f.close();}}});
test('GST invoices are issued once on capture and retain the original tax snapshot',async()=>{const f=await fixture();try{const a=f.client();await a('/api/register',{acceptedTerms:true,name:'Admin',email:customer.email,password});f.db.prepare("UPDATE users SET role='admin' WHERE email=?").run(customer.email);const tax={enabled:true,approved:true,sellerStateCode:'33',sellerGstin:'33AAAAA0000A1Z5',legalName:'Test Seller',address:'Test Business Address',shippingRateBps:1800,invoicePrefix:'MV'};assert.equal((await a('/api/admin/tax',tax)).status,200);const created=await a('/api/checkout',{items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true});const event=JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_fixture',order_id:'order_fixture',amount:10500,currency:'INR',status:'captured'}}}});const badEvent=event.replace('10500','1'),badSig=createHmac('sha256','fixture-webhook').update(badEvent).digest('hex');assert.equal((await a('/api/webhook',badEvent,{'x-razorpay-signature':badSig})).status,400);const sig=createHmac('sha256','fixture-webhook').update(event).digest('hex');for(let i=0;i<2;i++)assert.equal((await a('/api/webhook',event,{'x-razorpay-signature':sig})).status,200);const first=(await a('/api/invoice',{id:created.body.id})).body.invoice;assert.equal(first.totalPaise,10500);assert.equal(first.tax.seller.name,'Test Seller');assert.equal(f.db.prepare('SELECT COUNT(*) n FROM invoices').get().n,1);assert.equal(f.db.prepare('SELECT value FROM counters').get().value,1);await a('/api/admin/tax',{...tax,legalName:'Changed Seller'});assert.deepEqual((await a('/api/invoice',{id:created.body.id})).body.invoice,first);const stranger=f.client();assert.equal((await stranger('/api/invoice',{id:created.body.id})).status,404);assert.equal((await stranger('/api/invoice',{id:created.body.id,token:created.body.token})).status,200);
}finally{await f.close();}});
test('mocked Shiprocket creates one shipment and records tracking; duplicate creation is blocked',async()=>{const f=await fixture({SHIPROCKET_ENABLED:'true',SHIPROCKET_TESTED:'true',SHIPROCKET_EMAIL:'fixture@example.com',SHIPROCKET_PASSWORD:'fixture-only',SHIPROCKET_PICKUP:'Fixture'});try{const a=f.client();await a('/api/register',{acceptedTerms:true,name:'Admin',email:customer.email,password});f.db.prepare("UPDATE users SET role='admin' WHERE email=?").run(customer.email);const created=await a('/api/checkout',{items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true});assert.equal((await a('/api/admin/reconcile',{id:created.body.id})).status,200);const payload={id:created.body.id,weight:1,length:10,breadth:10,height:10};assert.equal((await a('/api/admin/shipment',payload)).status,200);assert.equal((await a('/api/admin/shipment',payload)).status,409);assert.equal((await a('/api/admin/tracking',{id:created.body.id})).status,200);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM shipments').get().n,1);assert.equal((await a('/api/admin/shipping-rates',{id:created.body.id,pickupPostcode:'600001',weight:1})).status,200);assert.equal((await a('/api/admin/shipping-operation',{id:created.body.id,operation:'pickup'})).status,409);for(const operation of ['awb','pickup','label','manifest']){assert.equal((await a('/api/admin/shipping-operation',{id:created.body.id,operation})).status,200);assert.equal((await a('/api/admin/shipping-operation',{id:created.body.id,operation})).status,409);}await a('/api/admin/fulfilment',{id:created.body.id,status:'processing'});await a('/api/admin/fulfilment',{id:created.body.id,status:'shipped',tracking:'FIXTURE123'});assert.equal((await a('/api/admin/tracking',{id:created.body.id})).status,200);}finally{await f.close();}});
test('uncertain provider reference is recovered only after receipt and amount verification',async()=>{const f=await fixture({FIXTURE_PROVIDER_FAILURE:'timeout'});try{const a=f.client();await a('/api/register',{acceptedTerms:true,name:'Admin',email:customer.email,password});f.db.prepare("UPDATE users SET role='admin' WHERE email=?").run(customer.email);const p={items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true},headers={'Idempotency-Key':randomUUID()};assert.equal((await a('/api/checkout',p,headers)).status,500);const row=f.db.prepare('SELECT * FROM orders').get();assert.equal((await a('/api/admin/recover-order',{id:row.id,providerOrderId:'order_lost'})).status,200);const retry=await a('/api/checkout',p,headers);assert.equal(retry.status,200);assert.equal(retry.body.providerOrderId,'order_lost');assert.equal(f.db.prepare('SELECT COUNT(*) n FROM orders').get().n,1);}finally{await f.close();}});
test('guest order import requires both its secret and matching account email',async()=>{const f=await fixture();try{const guest=f.client(),p={items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true};const created=await guest('/api/checkout',p);const a=f.client();await a('/api/register',{acceptedTerms:true,name:'Customer',email:customer.email,password});assert.equal((await a('/api/me/claim-order',{id:created.body.id,token:'wrong'})).status,404);assert.equal((await a('/api/me/orders')).body.orders.length,0);assert.equal((await a('/api/me/claim-order',{id:created.body.id,token:created.body.token})).status,200);assert.equal((await a('/api/me/orders')).body.orders.length,1);const b=f.client();await b('/api/register',{acceptedTerms:true,name:'Other',email:'other@example.com',password});assert.equal((await b('/api/me/claim-order',{id:created.body.id,token:created.body.token})).status,404);}finally{await f.close();}});
test('valid-shaped credentials cannot activate integrations without testing flags',async()=>{const f=await fixture({RAZORPAY_TESTED:'false',SHIPROCKET_ENABLED:'true',SHIPROCKET_TESTED:'false',SHIPROCKET_EMAIL:'fixture@example.com',SHIPROCKET_PASSWORD:'fixture-only',SHIPROCKET_PICKUP:'Fixture'});try{const a=f.client();assert.equal((await a('/api/catalog')).body.paymentReady,false);assert.equal((await a('/api/checkout',{items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true})).status,503);await a('/api/register',{acceptedTerms:true,name:'Admin',email:customer.email,password});f.db.prepare("UPDATE users SET role='admin' WHERE email=?").run(customer.email);assert.equal((await a('/api/admin/overview')).body.shippingReady,false);assert.equal((await a('/api/admin/shipping-rates',{id:'anything',pickupPostcode:'600001',weight:1})).status,503);}finally{await f.close();}});
test('product brands survive administrator edits without changing retail or trade prices',async()=>{
  const f=await fixture();
  try{
    const admin=f.client(),guest=f.client();
    await admin('/api/register',{acceptedTerms:true,name:'Admin',email:'admin@example.com',password});
    f.db.prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'").run();
    const p=(await admin('/api/admin/overview')).body.products[0];
    const originalPrices=structuredClone(p.variants);
    assert.equal((await guest('/api/admin/product',{...p,brand:'Unapproved edit'})).status,401);
    assert.equal((await admin('/api/admin/product',{...p,brand:'MuscleTech'})).status,200);
    let publicProduct=(await guest('/api/catalog')).body.products[0];
    assert.equal(publicProduct.brand,'MuscleTech');
    assert.equal(publicProduct.variants[0].pricePaise,10000);
    assert.equal(publicProduct.variants[0].prices,undefined);
    const saved=(await admin('/api/admin/overview')).body.products[0];
    assert.deepEqual(saved.variants.map(v=>({pricePaise:v.pricePaise,prices:v.prices})),originalPrices.map(v=>({pricePaise:v.pricePaise,prices:v.prices})));
    delete saved.brand;
    assert.equal((await admin('/api/admin/product',{...saved,description:'Updated pack information'})).status,200);
    publicProduct=(await guest('/api/catalog')).body.products[0];
    assert.equal(publicProduct.brand,'MuscleTech');
    assert.equal(publicProduct.description,'Updated pack information');
    assert.equal((await admin('/api/admin/product',{...saved,brand:'x'.repeat(101)})).status,400);
  }finally{await f.close();}
});
test('admin MRP edits preserve selling prices, survive omitted fields and reject prices above MRP',async()=>{
 const f=await fixture();try{
  const admin=f.client(),guest=f.client();await admin('/api/register',{acceptedTerms:true,name:'Admin',email:'admin@example.com',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'").run();
  let p=(await admin('/api/admin/overview')).body.products[0];p.variants[0].mrpPaise=15000;
  assert.equal((await guest('/api/admin/product',p)).status,401);
  assert.equal((await admin('/api/admin/product',p)).status,200);
  let v=(await guest('/api/catalog')).body.products[0].variants[0];assert.equal(v.mrpPaise,15000);assert.equal(v.pricePaise,10000);assert.equal(v.prices,undefined);
  for(const mrpPaise of [0,-1,9999,15000.5])assert.equal((await admin('/api/admin/product',{...p,variants:[{...p.variants[0],mrpPaise}]})).status,400);
  assert.equal((await admin('/api/admin/product',{...p,variants:[{...p.variants[0],prices:{gym:16000}}]})).status,400);
  p=(await admin('/api/admin/overview')).body.products[0];delete p.variants[0].mrpPaise;
  assert.equal((await admin('/api/admin/product',p)).status,200);assert.equal((await guest('/api/catalog')).body.products[0].variants[0].mrpPaise,15000);
  p.variants[0].mrpPaise=null;assert.equal((await admin('/api/admin/product',p)).status,200);
  v=(await guest('/api/catalog')).body.products[0].variants[0];assert.equal(v.mrpPaise,null);assert.equal(v.pricePaise,10000);
 }finally{await f.close();}
});
test('administrator galleries validate original image sources, preserve omitted photos and leave prices/inventory unchanged',async()=>{
 const f=await fixture();try{
  const admin=f.client(),guest=f.client();await admin('/api/register',{acceptedTerms:true,name:'Admin',email:'admin@example.com',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'").run();
  let p=(await admin('/api/admin/overview')).body.products[0];
  p.image='assets/front.jpg';p.images=[{src:'assets/front.jpg',label:'Front',alt:'Front pack'},{src:'assets/back.jpg',label:'Back'}];p.variants[0].images=[{src:'assets/pack-back.jpg',label:'Pack label'}];
  assert.equal((await guest('/api/admin/product',p)).status,401);assert.equal((await admin('/api/admin/product',p)).status,200);
  let saved=(await admin('/api/admin/overview')).body.products[0];assert.deepEqual(saved.images.map(x=>x.src),['assets/front.jpg','assets/back.jpg']);assert.equal(saved.variants[0].images[0].src,'assets/pack-back.jpg');assert.equal(saved.variants[0].pricePaise,10000);assert.equal(saved.variants[0].onHand,10);
  for(const images of [[{src:'javascript:alert(1)'}],Array(21).fill('assets/a.jpg'),[{src:'assets/../private.jpg'}],[null]])assert.equal((await admin('/api/admin/product',{...p,images})).status,400);
  assert.equal((await admin('/api/admin/product',{...p,variants:[{...p.variants[0],images:['https://evil.example/a.jpg']}]})).status,400);
  delete p.images;delete p.variants[0].images;assert.equal((await admin('/api/admin/product',p)).status,200);
  saved=(await guest('/api/catalog')).body.products[0];assert.equal(saved.images.length,2);assert.equal(saved.variants[0].images.length,1);assert.equal(saved.variants[0].pricePaise,10000);assert.equal(saved.variants[0].prices,undefined);
  assert.equal((await admin('/api/admin/product',{...p,images:[],variants:[{...p.variants[0],images:[]}]})).status,200);
  saved=(await guest('/api/catalog')).body.products[0];assert.deepEqual(saved.images,[]);assert.deepEqual(saved.variants[0].images,[]);
 }finally{await f.close();}
});


test('dealer portal rejects anonymous and unapproved users while retail catalogue stays retail after approval',async()=>{
 const f=await fixture();try{
 const guest=f.client(),dealer=f.client(),admin=f.client();
 assert.equal((await guest('/api/dealer/catalog')).status,401);
 assert.equal((await guest('/api/retail/catalog')).body.products[0].variants[0].pricePaise,10000);
 await dealer('/api/register',{acceptedTerms:true,name:'Portal Dealer',email:'portal@example.com',password:'portal-password-1234'});
 assert.equal((await dealer('/api/dealer/catalog')).status,403);
 await dealer('/api/dealer',{kind:'wholesale',business:'Portal Store',gstin:''});
 assert.equal((await dealer('/api/dealer/catalog')).status,403);
 await admin('/api/register',{acceptedTerms:true,name:'Portal Admin',email:'portal-admin@example.com',password:'portal-password-1234'});
 f.db.prepare("UPDATE users SET role='admin' WHERE email='portal-admin@example.com'").run();
 const userId=(await dealer('/api/session')).body.user.id;
 await admin('/api/admin/dealer',{userId,status:'approved'});
 const privateResult=await dealer('/api/dealer/catalog');
 assert.equal(privateResult.status,200);assert.equal(privateResult.body.products[0].variants[0].pricePaise,8000);
 assert.equal(privateResult.body.products[0].variants[0].prices,undefined);
 const retail=await dealer('/api/retail/catalog');assert.equal(retail.body.tier,'retail');assert.equal(retail.body.products[0].variants[0].pricePaise,10000);
 await dealer('/api/logout',{});assert.equal((await dealer('/api/dealer/catalog')).status,401);
 }finally{await f.close();}
});

test('official hosted pack photos are accepted only from manufacturer image paths and have browser CSP support',async()=>{
 const f=await fixture();try{
  const admin=f.client(),guest=f.client();await admin('/api/register',{acceptedTerms:true,name:'Admin',email:'admin@example.com',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'").run();
  const p=(await admin('/api/admin/overview')).body.products[0],source="https://unicornproseries.com/wp-content/uploads/2026/05/Potency-Whey-600x501-1.png";
  for(const src of [source,source.replace('https://','https://www.')]){
   assert.equal((await admin('/api/admin/product',{...p,image:src,images:[{src,label:'Pack photo'}],variants:[{...p.variants[0],image:src,images:[src]}]})).status,200);
   const response=await guest('/api/catalog'),saved=response.body.products[0],policy=response.headers.get('content-security-policy');
   assert.equal(saved.image,src);assert.equal(saved.images[0].src,src);assert.equal(saved.variants[0].images[0].src,src);assert.equal(saved.variants[0].pricePaise,10000);assert.equal(saved.variants[0].stock,10);
   assert.ok(policy.includes("img-src 'self' https://revakanya.com https://unicornproseries.com https://www.unicornproseries.com data:"));
   assert.ok(!policy.includes("connect-src 'self' https://unicornproseries.com"));
  }
  const bad=[
   'http://unicornproseries.com/wp-content/uploads/2026/05/pack.png',
   'https://unicornproseries.com.evil.example/wp-content/uploads/2026/05/pack.png',
   'https://unicornproseries.com@evil.example/wp-content/uploads/2026/05/pack.png',
   'https://unicornproseries.com/private/pack.png',
   'https://unicornproseries.com/wp-content/uploads/2026/05/../pack.png',
   'https://unicornproseries.com/wp-content/uploads/2026/05/%2e%2e/pack.png',
   'https://unicornproseries.com/wp-content/uploads/2026/05/pack.svg',
   source+'?redirect=https://evil.example'
  ];
  for(const src of bad){
   assert.equal((await admin('/api/admin/product',{...p,image:src})).status,400,src);
   assert.equal((await admin('/api/admin/product',{...p,images:[src]})).status,400,src);
  }
 }finally{await f.close();}
});

test('wishlists are account-owned and genuine reviews require authenticated submission and administrator approval',async()=>{
 const f=await fixture();try{
  const guest=f.client(),a=f.client(),b=f.client(),admin=f.client();
  assert.equal((await guest('/api/wishlist')).status,401);
  assert.equal((await guest('/api/wishlist',{ids:['a']})).status,401);
  assert.equal((await guest('/api/reviews',{productId:'product',rating:4,title:'Genuine feedback',body:'This is a detailed customer review.'})).status,401);
  await a('/api/register',{acceptedTerms:true,name:'Alice Customer',email:'alice@example.com',password});
  await b('/api/register',{acceptedTerms:true,name:'Bob Customer',email:'bob@example.com',password});
  await admin('/api/register',{acceptedTerms:true,name:'Admin',email:'admin@example.com',password});
  f.db.prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'").run();
  assert.equal((await a('/api/wishlist',{ids:['a','a'],userId:'someone-else'})).status,200);
  assert.deepEqual((await a('/api/wishlist')).body.ids,['a']);assert.deepEqual((await b('/api/wishlist')).body.ids,[]);
  assert.equal((await b('/api/wishlist',{ids:['unknown']})).status,400);
  const payload={experienceConfirmed:true,productId:'product',rating:4,title:'My product experience',body:'A real test review with enough detail.'};
  assert.equal((await guest('/api/reviews?productId=product')).body.count,0);
  assert.equal((await a('/api/reviews',{...payload,rating:6})).status,400);
  assert.equal((await a('/api/reviews',{...payload,body:'Short'})).status,400);
  assert.equal((await a('/api/reviews',{...payload,productId:'missing'})).status,404);
  assert.equal((await a('/api/reviews',payload)).body.status,'pending');
  let own=(await a('/api/reviews?productId=product')).body;assert.equal(own.myReview.status,'pending');assert.equal(own.count,0);
  assert.equal((await b('/api/reviews?productId=product')).body.myReview,null);
  assert.equal((await b('/api/admin/review',{id:own.myReview.id,status:'approved'})).status,403);
  assert.equal((await admin('/api/admin/overview')).body.reviews.length,1);
  assert.equal((await admin('/api/admin/review',{id:own.myReview.id,status:'approved'})).status,200);
  let published=(await guest('/api/reviews?productId=product')).body;assert.equal(published.count,1);assert.equal(published.average,4);assert.equal(published.reviews[0].author,'Alice');assert.equal(published.reviews[0].email,undefined);assert.equal(published.reviews[0].user_id,undefined);
  assert.equal((await a('/api/reviews',{...payload,rating:5,title:'Updated experience'})).status,200);
  assert.equal((await guest('/api/reviews?productId=product')).body.count,0);
  assert.equal(f.db.prepare('SELECT COUNT(*) count FROM product_reviews').get().count,1);
  assert.equal((await admin('/api/admin/review',{id:own.myReview.id,status:'approved'})).status,200);
  assert.equal((await guest('/api/reviews?productId=product')).body.average,5);
  const product=(await guest('/api/catalog')).body.products[0];assert.equal(product.variants[0].pricePaise,10000);assert.equal(product.variants[0].stock,10);
 }finally{await f.close();}
});

test('offer administration requires admin; app campaign quotes use server retail prices and persist settings',async()=>{
 const f=await fixture();try{const guest=f.client(),admin=f.client();
 assert.equal((await guest('/api/admin/promotions')).status,401);
 assert.equal((await guest('/api/admin/promotions',{campaigns:[]})).status,401);
 await admin('/api/register',{acceptedTerms:true,name:'Campaign Admin',email:'campaign-admin@example.com',password});
 assert.equal((await admin('/api/admin/promotions',{campaigns:[]})).status,403);
 f.db.prepare("UPDATE users SET role='admin' WHERE email='campaign-admin@example.com'").run();
 const c={id:'test-diwali',title:'Test campaign',code:'TESTAPP',surface:'app',type:'percent',amount:10,minimumPaise:0,capPaise:0,startsAt:new Date(Date.now()-60000).toISOString(),endsAt:new Date(Date.now()+60000).toISOString(),terms:'Fixture only',enabled:false};
 assert.equal((await admin('/api/admin/promotions',{campaigns:[c]})).status,200);
 assert.equal((await guest('/api/promotions?surface=app')).body.campaigns.length,0);
 assert.equal((await admin('/api/admin/promotions',{campaigns:[{...c,enabled:true,amount:101}]})).status,400);
 assert.equal((await admin('/api/admin/promotions',{campaigns:[{...c,enabled:true}]})).status,200);
 assert.equal((await admin('/api/admin/promotions')).body.campaigns[0].code,'TESTAPP');
 assert.equal((await guest('/api/promotions?surface=web')).body.campaigns.length,0);
 assert.equal((await guest('/api/promotions?surface=app')).body.campaigns.length,1);
 const request={code:'TESTAPP',surface:'app',items:[{variantId:'a',quantity:2,pricePaise:1}]};
 const q=await guest('/api/promotion-quote',request);assert.equal(q.status,200);assert.equal(q.body.subtotalPaise,20000);assert.equal(q.body.discountPaise,2000);assert.equal(q.body.totalPaise,18000);
 assert.equal((await guest('/api/promotion-quote',{...request,surface:'web'})).status,400);
 assert.equal((await guest('/api/promotion-quote',request,{Origin:'https://wrong.example'})).status,403);
 await admin('/api/dealer',{kind:'gym',business:'Fixture Gym',gstin:''});const adminId=(await admin('/api/session')).body.user.id;f.db.prepare("UPDATE dealers SET status='approved' WHERE user_id=?").run(adminId);assert.equal((await admin('/api/promotion-quote',request)).status,403);
 assert.equal((await admin('/api/admin/promotions',{campaigns:[{...c,enabled:true,endsAt:new Date(Date.now()-1).toISOString()}]})).status,200);
 assert.equal((await guest('/api/promotion-quote',request)).status,400);
 }finally{await f.close();}
});

test('automation settings are protected and signed unsubscribe stops matching consent',async()=>{
 const secret='fixture-unsubscribe-secret-32-characters',f=await fixture({MARKETING_LINK_SECRET:secret});
 try{const c=f.client(),guest=f.client();assert.equal((await guest('/api/admin/marketing/automation')).status,401);await c('/api/register',{acceptedTerms:true,name:'Test Person',email:'automation@example.com',password});assert.equal((await c('/api/admin/marketing/automation',{enabled:true,announcements:[]})).status,403);await c('/api/me/marketing',{cadenceDays:15,festivalUpdates:true,emailOptIn:false,whatsappOptIn:true,phone:'9876543210',explicitConsent:true});const person=(await c('/api/session')).body.user,row=f.db.prepare('SELECT * FROM marketing_preferences WHERE user_id=?').get(person.id);const {unsubscribeToken}=await import('../marketing-automation.mjs');const token=unsubscribeToken(person.id,row.consented_at,secret);assert.equal((await guest('/api/marketing/unsubscribe?token='+encodeURIComponent(token),{})).status,200);assert.equal(f.db.prepare('SELECT whatsapp_opt_in FROM marketing_preferences WHERE user_id=?').get(person.id).whatsapp_opt_in,0);assert.equal((await guest('/api/marketing/unsubscribe?token=wrong',{})).status,400);f.db.prepare('UPDATE users SET role=? WHERE id=?').run('admin',person.id);assert.equal((await c('/api/admin/marketing/automation',{enabled:false,announcements:[]})).status,200);assert.equal((await c('/api/admin/marketing/automation')).body.readiness.ready,false);assert.equal((await c('/api/admin/marketing/preview',{})).body.sent,0);}finally{await f.close();}
});

test('owner desk keeps purchases private, updates stock once and rejects duplicates, stale edits and overselling',async()=>{
 const f=await fixture();try{
  const a=f.client(),guest=f.client();await a('/api/register',{acceptedTerms:true,name:'Owner',email:'owner@example.com',password});
  assert.equal((await a('/api/admin/owner-desk')).status,403);f.db.prepare("UPDATE users SET role='admin' WHERE email='owner@example.com'").run();
  const purchase={requestKey:randomUUID(),kind:'purchase',variantId:'a',quantity:3,unitPaise:5000,version:0,contact:'Private supplier',reference:'SUP-001',note:'Private purchase cost',confirmed:true};
  assert.equal((await guest('/api/admin/owner-desk',purchase)).status,401);
  assert.equal((await a('/api/admin/owner-desk',{...purchase,confirmed:false})).status,400);
  const first=await a('/api/admin/owner-desk',purchase);assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(first.body.entry.totalPaise,15000);
  assert.equal((await a('/api/admin/owner-desk',purchase)).body.entry.id,first.body.entry.id);assert.equal(f.db.prepare("SELECT on_hand FROM inventory WHERE variant_id='a'").get().on_hand,13);
  assert.equal((await a('/api/admin/owner-desk',{...purchase,requestKey:randomUUID(),version:1})).status,409);
  assert.equal((await a('/api/admin/owner-desk',{...purchase,quantity:4})).status,409);
  const sale={...purchase,requestKey:randomUUID(),kind:'sale',quantity:2,unitPaise:12000,reference:'WA-001',contact:'Customer',version:1};
  assert.equal((await a('/api/admin/owner-desk',sale)).status,200);
  assert.equal((await a('/api/admin/owner-desk',{...sale,requestKey:randomUUID(),reference:'WA-002'})).status,409);
  assert.equal((await a('/api/admin/owner-desk',{...sale,requestKey:randomUUID(),reference:'WA-003',version:2,quantity:12})).status,409);
  const reserved=await guest('/api/checkout',{items:[{variantId:'a',quantity:10}],customer,acceptedTerms:true});assert.equal(reserved.status,200,JSON.stringify(reserved.body));
  assert.equal((await a('/api/admin/owner-desk',{...sale,requestKey:randomUUID(),reference:'WA-004',version:2,quantity:2})).status,409);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM owner_entries').get().n,2);assert.equal((await guest('/api/admin/owner-desk')).status,401);
  assert.doesNotMatch(JSON.stringify((await guest('/api/retail/catalog')).body),/Private supplier|Private purchase cost|SUP-001/);
 }finally{await f.close();}
});

test('store updates require admin, preserve concurrent drafts, filter public schedules and accept signed owner WhatsApp text only',async()=>{
 const secret='fixture-meta-app-secret',token='fixture-webhook-verify-token-32-characters';
 const f=await fixture({WHATSAPP_UPDATES_ENABLED:'true',WHATSAPP_APP_SECRET:secret,WHATSAPP_UPDATES_VERIFY_TOKEN:token,WHATSAPP_PHONE_NUMBER_ID:'1234567890',WHATSAPP_UPDATES_OWNER_PHONE:'919876543210'});try{
  const a=f.client(),guest=f.client();await a('/api/register',{acceptedTerms:true,name:'Owner',email:'owner@example.com',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='owner@example.com'").run();
  const post={id:'new-stock',title:'Fresh stock',body:'Customer-facing message',kind:'stock',surface:'all',image:'',imageAlt:'',startsAt:new Date(Date.now()-60000).toISOString(),endsAt:new Date(Date.now()+3600000).toISOString(),enabled:true};
  assert.equal((await guest('/api/admin/store-updates',{posts:[post],revision:0})).status,401);
  assert.equal((await a('/api/admin/store-updates',{posts:[post,{...post,id:'private',enabled:false,title:'Private draft'}],revision:0})).status,200);
  assert.equal((await a('/api/admin/store-updates',{posts:[],revision:0})).status,409);
  assert.deepEqual((await guest('/api/store-updates')).body.updates.map(p=>p.id),['new-stock']);
  assert.equal((await guest('/api/store-updates?surface=wholesale')).body.updates.length,0);
  assert.equal((await a('/api/admin/store-updates',{posts:[{...post,image:'assets/../private.jpg',imageAlt:'bad'}],revision:1})).status,400);
  const event=(from='919876543210',phone='1234567890',id='fixture-message')=>({object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:phone},messages:[{id,from,type:'text',text:{body:'MVN UPDATE\nNew launch\nOwner supplied launch announcement'}}]}}]}]});
  const send=async(payload,sig)=>{const raw=JSON.stringify(payload);return guest('/api/whatsapp/store-updates',raw,{'x-hub-signature-256':sig||'sha256='+createHmac('sha256',secret).update(raw).digest('hex'),Origin:'https://external.example'});};
  assert.equal((await send(event(),'sha256='+'0'.repeat(64))).status,403);
  assert.equal((await send(event('911111111111'))).status,200);assert.equal((await send(event(undefined,'9999999999'))).status,200);
  assert.equal((await a('/api/admin/store-updates')).body.posts.length,2);
  for(let i=0;i<2;i++)assert.equal((await send(event())).status,200);
  const config=(await a('/api/admin/store-updates')).body;assert.equal(config.posts.length,3);assert.equal(config.revision,2);assert.equal(config.posts[0].enabled,false);
  assert.doesNotMatch(JSON.stringify((await guest('/api/store-updates')).body),/New launch|Private draft|fixture/);
  assert.equal((await a('/api/admin/store-updates',{posts:[],revision:1})).status,409);
  const verifyUrl=f.origin+'/api/whatsapp/store-updates?hub.mode=subscribe&hub.challenge=12345&hub.verify_token=';
  assert.equal((await fetch(verifyUrl+'wrong')).status,403);
  const verified=await fetch(verifyUrl+token);assert.equal(verified.status,200);assert.equal(await verified.text(),'12345');
  const badImage=await a('/api/admin/store-update-image',{jpeg:'data:image/jpeg;base64,'+Buffer.from('<svg>unsafe</svg>').toString('base64')});assert.equal(badImage.status,400);
 }finally{await f.close();}
});

test('My Work is admin-only, retry-safe and keeps private change requests out of public catalogues',async()=>{
 const f=await fixture();try{
  const guest=f.client(),owner=f.client(),customerClient=f.client();
  assert.equal((await guest('/api/admin/my-work')).status,401);
  assert.equal((await guest('/api/admin/my-work',{request:'Do not publish this request',requestKey:randomUUID()})).status,401);
  await customerClient('/api/register',{acceptedTerms:true,name:'Customer',email:'my-work-customer@example.com',password});
  assert.equal((await customerClient('/api/admin/my-work')).status,403);
  assert.equal((await customerClient('/api/admin/my-work',{request:'Customer request',requestKey:randomUUID()})).status,403);
  await owner('/api/register',{acceptedTerms:true,name:'Owner',email:'my-work-owner@example.com',password});
  f.db.prepare("UPDATE users SET role='admin' WHERE email='my-work-owner@example.com'").run();
  const before=(await guest('/api/retail/catalog')).body;
  const payload={request:'Private owner request: <img src=x onerror=alert(1)> — make photos larger',requestKey:randomUUID()};
  const created=await owner('/api/admin/my-work',payload);assert.equal(created.status,200);assert.equal(created.body.connection,'manual-handoff');
  const retry=await owner('/api/admin/my-work',payload);assert.equal(retry.body.request.id,created.body.request.id);
  assert.equal((await owner('/api/admin/my-work',{...payload,request:'Different request'})).status,409);
  for(const request of ['', ' ', 'x'.repeat(6001)])assert.equal((await owner('/api/admin/my-work',{request,requestKey:randomUUID()})).status,400);
  assert.equal((await owner('/api/admin/my-work',{...payload,requestKey:'invalid'})).status,400);
  const saved=await owner('/api/admin/my-work');assert.equal(saved.status,200);assert.equal(saved.headers.get('cache-control'),'no-store');assert.equal(saved.body.requests.length,1);assert.equal(saved.body.requests[0].request,payload.request);assert.equal(saved.body.workspaceId,'tea-dbjqt8nlk1mc73a26c10');
  const id=created.body.request.id;
  assert.equal(saved.body.requests[0].status,'pending');
  assert.equal((await guest('/api/admin/my-work/status',{id,status:'approved',expectedStatus:'pending'})).status,401);
  assert.equal((await customerClient('/api/admin/my-work/status',{id,status:'approved',expectedStatus:'pending'})).status,403);
  assert.equal((await owner('/api/admin/my-work/status',{id,status:'deployed',expectedStatus:'pending'})).status,400);
  const approved=await owner('/api/admin/my-work/status',{id,status:'approved',expectedStatus:'pending'});
  assert.equal(approved.status,200);assert.equal(approved.body.request.status,'approved');
  assert.equal((await owner('/api/admin/my-work')).body.requests[0].status,'approved');
  assert.equal((await owner('/api/admin/my-work',payload)).body.request.status,'approved');
  assert.equal((await owner('/api/admin/my-work/status',{id,status:'approved',expectedStatus:'pending'})).status,200);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM audit WHERE action='owner-work.approved'").get().n,1);
  assert.equal((await owner('/api/admin/my-work/status',{id,status:'rejected',expectedStatus:'pending'})).status,409);
  assert.equal((await owner('/api/admin/my-work/status',{id,status:'rejected',expectedStatus:'approved'})).status,409);
  assert.equal((await owner('/api/admin/my-work/status',{id,status:'pending',expectedStatus:'approved'})).body.request.status,'pending');
  assert.equal((await owner('/api/admin/my-work/status',{id,status:'rejected',expectedStatus:'pending'})).body.request.status,'rejected');
  assert.equal((await owner('/api/admin/my-work')).body.requests[0].status,'rejected');
  assert.deepEqual((await guest('/api/retail/catalog')).body,before);
  assert.equal(JSON.stringify((await guest('/api/catalog')).body).includes('Private owner request'),false);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM audit WHERE action='owner-work.save'").get().n,1);
  await owner('/api/logout',{});assert.equal((await owner('/api/admin/my-work')).status,401);
 }finally{await f.close();}
});

test('retail storefront checkout keeps retail prices for an approved dealer and rejects an invented pricing tier',async()=>{
 const f=await fixture();try{
 const dealer=f.client();await dealer('/api/register',{acceptedTerms:true,name:'Retail buying dealer',email:customer.email,password});
 const user=(await dealer('/api/session')).body.user;
 f.db.prepare('INSERT INTO dealers VALUES(?,?,?,?,?,?,?)').run(user.id,'wholesale','Test business','','approved',null,new Date().toISOString());
 assert.equal((await dealer('/api/catalog')).body.tier,'wholesale');
 const payload={items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true,pricing:'retail'};
 const result=await dealer('/api/checkout',payload,{'Idempotency-Key':randomUUID()});assert.equal(result.status,200);assert.equal(result.body.amount,10500);
 const stored=JSON.parse(f.db.prepare('SELECT payload FROM orders WHERE id=?').get(result.body.id).payload);assert.equal(stored.tier,'retail');assert.equal(stored.lines[0].unitPaise,10000);
 assert.equal((await dealer('/api/checkout',{...payload,pricing:'wholesale'})).status,400);
 const overview=await dealer('/api/retail/catalog');assert.equal(overview.body.products[0].variants[0].prices,undefined);
 }finally{await f.close();}
});

test('all registered accounts and signed-in enquiries are visible only to their owner and administrators',async()=>{
 const f=await fixture({PAYMENTS_ENABLED:'false',ORDER_ALERTS_ENABLED:'false'});
 try{
  const buyer=f.client(),other=f.client(),owner=f.client(),guest=f.client();
  assert.equal((await guest('/api/admin/customers')).status,401);
  await buyer('/api/register',{acceptedTerms:true,name:'Directory Buyer',email:'directory-buyer@example.test',password});
  const buyerId=(await buyer('/api/session')).body.user.id;
  await other('/api/register',{acceptedTerms:true,name:'Other Buyer',email:'directory-other@example.test',password});
  assert.equal((await buyer('/api/admin/customers')).status,403);
  await buyer('/api/logout',{});await buyer('/api/login',{email:'directory-buyer@example.test',password});
  const enquiry={requestKey:randomUUID(),kind:'retail',name:'Directory Buyer',phone:'9876543210',city:'Chennai',state:'Tamil Nadu',address:'QA Street',pincode:'603103',items:[{variantId:'a',quantity:1}],acknowledgeStorage:true,userId:'forged-user-id'};
  const saved=await buyer('/api/enquiries',enquiry);assert.equal(saved.status,201,JSON.stringify(saved.body));
  assert.equal((await buyer('/api/enquiries',enquiry)).body.id,saved.body.id);
  assert.equal((await buyer('/api/me/enquiries')).body.enquiries.length,1);
  assert.equal((await other('/api/me/enquiries')).body.enquiries.length,0);
  assert.equal((await guest('/api/me/enquiries')).status,401);
  await owner('/api/register',{acceptedTerms:true,name:'Directory Admin',email:'directory-owner@example.test',password});
  f.db.prepare("UPDATE users SET role='admin' WHERE email='directory-owner@example.test'").run();
  const directory=await owner('/api/admin/customers?search=directory-buyer');assert.equal(directory.status,200);assert.equal(directory.body.total,1);
  const record=directory.body.customers[0];assert.equal(record.id,buyerId);assert.ok(record.lastLogin);assert.equal(record.enquiryCount,1);assert.equal(record.password,undefined);
  assert.equal((await owner('/api/admin/customer?id='+buyerId)).body.enquiries[0].id,saved.body.id);
  assert.equal((await buyer('/api/admin/customer?id='+buyerId)).status,403);
  assert.equal((await guest('/api/admin/store-health')).status,401);
  const health=await owner('/api/admin/store-health');assert.equal(health.status,200);assert.equal(health.body.alerts.enabled,false);
  assert.equal(f.db.prepare('SELECT COUNT(*) count FROM order_alerts').get().count,2,'one owner alert per channel despite retry');
  assert.equal(f.db.prepare('SELECT COUNT(*) count FROM marketing_preferences WHERE consented_at IS NOT NULL').get().count,0);
 }finally{await f.close();}
});

test('review setup is admin-only; purchase proof stays private and review deletion is account-owned',async()=>{
 const f=await fixture({ORDER_ALERTS_ENABLED:'false'});try{
  const guest=f.client(),alice=f.client(),bob=f.client(),owner=f.client();
  assert.equal((await guest('/api/admin/customer-reviews')).status,401);
  await alice('/api/register',{acceptedTerms:true,name:'Alice PrivateSurname',email:'alice-review@example.com',password});
  await bob('/api/register',{acceptedTerms:true,name:'Bob Customer',email:'bob-review@example.com',password});
  await owner('/api/register',{acceptedTerms:true,name:'Owner',email:'review-owner@example.com',password});
  f.db.prepare("UPDATE users SET role='admin' WHERE email='review-owner@example.com'").run();
  assert.equal((await alice('/api/admin/review-purchase',{email:'alice-review@example.com'})).status,403);
  assert.equal((await owner('/api/admin/customer-reviews',{googleReviewUrl:'https://evil.example/review',confirmBusiness:true})).status,400);
  assert.equal((await owner('/api/admin/customer-reviews',{googleReviewUrl:'https://g.page/r/fixture/review',confirmBusiness:true})).status,200);
  const proof={email:'alice-review@example.com',productId:'product',receipt:'PRIVATE-PROOF-441',delivered:'2026-01-01',confirmDelivered:true};
  assert.equal((await owner('/api/admin/review-purchase',proof)).status,200);
  const payload={productId:'product',rating:1,title:'My honest feedback',body:'This product did not suit my preferences.'};
  assert.equal((await alice('/api/reviews',payload)).status,400,'requires actual experience affirmation');
  assert.equal((await alice('/api/reviews',{...payload,experienceConfirmed:true,verifiedPurchase:true})).status,200);
  let own=(await alice('/api/reviews?productId=product')).body.myReview;
  assert.equal(own.verifiedPurchase,true);
  assert.equal((await owner('/api/admin/review',{id:own.id,status:'rejected',reason:'low_rating'})).status,400);
  assert.equal((await owner('/api/admin/review',{id:own.id,status:'approved'})).status,200,'1-star feedback can be published');
  const published=(await guest('/api/reviews?productId=product')).body;
  assert.equal(published.average,1);assert.equal(published.reviews[0].verifiedPurchase,true);
  for(const secret of ['PRIVATE-PROOF-441','alice-review@example.com','PrivateSurname','user_id'])assert.ok(!JSON.stringify(published).includes(secret));
  assert.equal((await bob('/api/reviews',{...payload,experienceConfirmed:true,verifiedPurchase:true})).status,200);
  assert.equal((await bob('/api/reviews?productId=product')).body.myReview.verifiedPurchase,false,'client cannot forge verified badge');
  const id=(await owner('/api/admin/customer-reviews')).body.purchases[0].id;
  assert.equal((await owner('/api/admin/review-purchase-revoke',{id})).status,200);
  assert.equal((await guest('/api/reviews?productId=product')).body.reviews[0].verifiedPurchase,false);
  // Bob can delete only his own pending review, not Alice's published review.
  const response=await fetch(f.origin+'/api/reviews',{method:'DELETE',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:JSON.stringify({productId:'product'})});
  assert.equal(response.status,403);
  const login=await fetch(f.origin+'/api/login',{method:'POST',headers:{Origin:f.origin,'Content-Type':'application/json'},body:JSON.stringify({email:'bob-review@example.com',password})});
  const cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(f.origin+'/api/reviews',{method:'DELETE',headers:{Origin:f.origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({productId:'product',userId:'alice'})})).status,200);
  assert.equal((await guest('/api/reviews?productId=product')).body.count,1);
  assert.equal((await bob('/api/reviews?productId=product')).body.myReview,null);
 }finally{await f.close();}
});

test('review automation protects owner controls, records delivery events and provides private customer opt-out links',async()=>{
 const f=await fixture({REVIEW_AUTOMATION_ENABLED:'false',REVIEW_MESSAGE_SPEND_APPROVED:'false',WHATSAPP_ACCESS_TOKEN:'',WHATSAPP_APP_SECRET:'fixture-review-secret',REVIEW_WHATSAPP_VERIFY_TOKEN:'fixture-verify'});try{
  const guest=f.client(),alice=f.client(),owner=f.client();
  assert.equal((await guest('/api/admin/review-automation')).status,401);
  assert.equal((await guest('/api/me/review-messages')).status,401);
  await alice('/api/register',{acceptedTerms:true,name:'Alice PrivateSurname',email:'review-auto-alice@example.test',password});
  await owner('/api/register',{acceptedTerms:true,name:'Owner',email:'review-auto-owner@example.test',password});
  f.db.prepare("UPDATE users SET role='admin' WHERE email='review-auto-owner@example.test'").run();
  assert.equal((await alice('/api/admin/review-automation')).status,403);
  assert.equal((await owner('/api/admin/review-automation')).body.config.enabled,false);
  assert.equal((await owner('/api/admin/review-automation',{enabled:true,dailyMax:20,monthlyMax:200})).status,409);
  assert.equal((await owner('/api/admin/review-automation/verify',{})).status,409);
  assert.equal((await alice('/api/me/review-messages',{whatsapp:true,sms:true,explicitConsent:true})).status,409);
  const proof=await owner('/api/admin/review-purchase',{email:'review-auto-alice@example.test',productId:'product',receipt:'PRIVATE-AUTO-RECEIPT',delivered:'2026-01-01',confirmDelivered:true});assert.equal(proof.status,200);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM review_request_events').get().n,1);
  assert.equal((await owner('/api/admin/review-consent',{email:'review-auto-alice@example.test',phone:'9876543210',whatsapp:true,sms:true,explicitConsent:true,evidence:'Customer agreed in order chat'})).status,200);
  const preferences=(await alice('/api/me/review-messages')).body;assert.equal(preferences.whatsapp,true);assert.equal(preferences.sms,true);assert.ok(!preferences.phone.includes('9876543210'));
  assert.equal((await owner('/api/admin/review-automation/preview',{})).body.sent,0);
  const token=f.db.prepare('SELECT token FROM review_request_events').get().token;
  const landing=await guest('/api/review-request?t='+token);assert.equal(landing.status,200);
  for(const secret of ['PRIVATE-AUTO-RECEIPT','PrivateSurname','9876543210','review-auto-alice@example.test'])assert.ok(!JSON.stringify(landing.body).includes(secret));
  assert.equal(f.db.prepare('SELECT stopped FROM review_request_events').get().stopped,null,'GET does not stop anything');
  assert.equal((await guest('/api/review-request',{token,action:'stop'},{Origin:'https://evil.example'})).status,403);
  assert.equal((await guest('/api/review-request',{token,action:'stop'})).status,200);
  assert.equal((await alice('/api/me/review-messages')).body.sms,false);assert.equal((await alice('/api/me/review-messages')).body.whatsapp,false);
  assert.equal((await guest('/api/review-request?t=forged')).status,404);
  assert.equal((await guest('/api/reviews/whatsapp-webhook',{object:'whatsapp_business_account'},{'x-hub-signature-256':'sha256=bad'})).status,403);
  const challenge=await fetch(f.origin+'/api/reviews/whatsapp-webhook?hub.mode=subscribe&hub.verify_token=fixture-verify&hub.challenge=123');assert.equal(await challenge.text(),'123');
 }finally{await f.close();}
});

test('retail checkout and approved trade requests track real owner status changes over HTTP',async()=>{
 const f=await fixture({PAYMENTS_ENABLED:'false',STAGING_MODE:'false'});
 try{
  const guest=f.client(),dealer=f.client(),admin=f.client();
  const retail=await guest('/api/enquiries',{...customer,requestKey:randomUUID(),kind:'retail',items:[{variantId:'a',quantity:1}],acknowledgeStorage:true});
  assert.equal(retail.status,201);
  const link={id:retail.body.id,token:retail.body.trackingToken};
  assert.equal((await guest('/api/track-order',link)).body.status,'received');
  assert.equal((await guest('/api/track-order',{...link,token:'0'.repeat(64)})).status,404);
  assert.equal((await guest('/api/admin/leads')).status,401);
  assert.equal((await guest('/api/order-message-availability')).body.whatsapp,false);
  await admin('/api/register',{acceptedTerms:true,name:'Owner',email:'test-owner@example.com',password});
  f.db.prepare("UPDATE users SET role='admin' WHERE email='test-owner@example.com'").run();
  assert.ok((await admin('/api/admin/leads')).body.rows.some(row=>row.id===link.id));
  assert.equal((await guest('/api/admin/reward-draft')).status,401);
  assert.equal((await admin('/api/admin/reward-draft')).body.enabled,false);
  assert.equal((await admin('/api/admin/reward-draft',{enabled:true,loyalty:'draft',referral:''})).status,400);
  assert.equal((await admin('/api/admin/reward-draft',{enabled:false,loyalty:'approval pending',referral:''})).body.enabled,false);
  assert.equal((await admin('/api/admin/reward-draft')).body.draft.loyalty,'approval pending');
  assert.ok((await admin('/api/admin/commerce-summary')).body.counts.some(row=>row.kind==='retail'&&row.count>=1));

  assert.equal((await admin('/api/admin/leads',{id:link.id,status:'converted',orderStatus:'confirmed'})).status,200);
  assert.equal((await guest('/api/track-order',link)).body.status,'confirmed');

  const registration=await dealer('/api/dealer/register',{...customer,email:'test-dealer@example.com',kind:'wholesale',business:'Test Store',password});
  assert.ok(registration.status===200 || registration.status===201,JSON.stringify(registration.body));
  const tradeRequest={requestKey:randomUUID(),items:[{variantId:'a',quantity:2}]};
  assert.equal((await dealer('/api/dealer/orders',tradeRequest)).status,403);
  const userId=(await dealer('/api/session')).body.user.id;
  assert.equal((await admin('/api/admin/dealer',{userId,status:'approved'})).status,200);
  const trade=await dealer('/api/dealer/orders',tradeRequest);
  assert.equal(trade.status,201);
  assert.equal(trade.body.detail.totalBeforeOffersPaise,16000);
  assert.equal((await dealer('/api/dealer/orders',tradeRequest)).body.id,trade.body.id);
  assert.equal((await admin('/api/admin/leads',{id:trade.body.id,status:'converted',orderStatus:'dispatched'})).status,200);
  assert.equal((await dealer('/api/dealer/orders')).body.orders[0].status,'dispatched');
  assert.equal(f.db.prepare('SELECT COUNT(*) AS count FROM orders').get().count,0);
 }finally{await f.close();}
});

test('account registration requires terms without requiring promotional consent',async()=>{const f=await fixture();try{const a=f.client(),b=f.client();const details={name:'New Customer',email:'terms@example.test',password};assert.equal((await a('/api/register',details)).status,400);assert.equal((await a('/api/register',{...details,acceptedTerms:false,marketingEmail:true})).status,400);assert.equal((await a('/api/register',{...details,acceptedTerms:true})).status,200);assert.equal((await a('/api/me/marketing')).body.preferences.emailOptIn,false);assert.equal((await b('/api/register',{...details,email:'opt-in@example.test',acceptedTerms:true,marketingEmail:true})).status,200);assert.equal((await b('/api/me/marketing')).body.preferences.emailOptIn,true);assert.equal((await b('/api/me/marketing')).body.preferences.whatsappOptIn,false);}finally{await f.close();}});

test('review choices are recorded at checkout, start only after delivery, and can be withdrawn before delivery',async()=>{const f=await fixture();try{const a=f.client(),owner=f.client();assert.equal((await a('/api/register',{acceptedTerms:true,name:'Review Buyer',email:customer.email,password})).status,200);await owner('/api/register',{acceptedTerms:true,name:'Owner',email:'review-checkout-owner@example.test',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='review-checkout-owner@example.test'").run();const id=(await a('/api/session')).body.user.id;const checkout=async reviewRequests=>(await a('/api/checkout',{items:[{variantId:'a',quantity:1}],customer,acceptedTerms:true,reviewRequests}));const created=await checkout({whatsapp:true,sms:false});assert.equal(created.status,200);assert.equal(f.db.prepare('SELECT * FROM review_request_consent WHERE user_id=?').get(id),undefined);assert.deepEqual(JSON.parse(f.db.prepare('SELECT payload FROM orders WHERE id=?').get(created.body.id).payload).reviewRequests,{whatsapp:true,sms:false});assert.equal((await owner('/api/admin/reconcile',{id:created.body.id})).status,200);assert.equal((await owner('/api/admin/fulfilment',{id:created.body.id,status:'processing'})).status,200);assert.equal((await owner('/api/admin/fulfilment',{id:created.body.id,status:'shipped',tracking:'TEST-AWB'})).status,200);assert.equal((await owner('/api/admin/fulfilment',{id:created.body.id,status:'delivered'})).status,200);assert.equal(f.db.prepare('SELECT whatsapp FROM review_request_consent WHERE user_id=?').get(id).whatsapp,1);const next=await checkout({whatsapp:false,sms:true});assert.equal(next.status,200);assert.equal((await a('/api/me/review-messages',{whatsapp:false,sms:false,explicitConsent:false})).status,200);assert.deepEqual(JSON.parse(f.db.prepare('SELECT payload FROM orders WHERE id=?').get(next.body.id).payload).reviewRequests,{whatsapp:false,sms:false});}finally{await f.close();}});

test('owner uploads a photo and publishes a new product name and retail price immediately to the public catalogue',async()=>{const f=await fixture();try{const owner=f.client(),guest=f.client();await owner('/api/register',{acceptedTerms:true,name:'Owner',email:'catalogue-publish@example.test',password});f.db.prepare("UPDATE users SET role='admin' WHERE email='catalogue-publish@example.test'").run();const image=readFileSync(resolve('public/assets/mvn-mb-oats-50g.jpg'));const uploaded=await owner('/api/admin/store-update-image',{jpeg:'data:image/jpeg;base64,'+image.toString('base64')});assert.equal(uploaded.status,200);const p={id:'fixture-new-product',name:'Fixture New Product',brand:'Fixture Brand',category:'Protein',subtitle:'Fixture pack',description:'Fixture catalogue item',image:uploaded.body.path,hsn:'21069099',gstRateBps:1800,variants:[{id:'fixture-new-pack',label:'100 g',pricePaise:49900,prices:{},image:uploaded.body.path}]};assert.equal((await owner('/api/admin/product',p)).status,200);const catalogue=(await guest('/api/retail/catalog')).body;const saved=catalogue.products.find(x=>x.id===p.id);assert.equal(saved.name,p.name);assert.equal(saved.image,p.image);assert.equal(saved.variants[0].pricePaise,49900);assert.equal((await fetch(f.origin+'/'+p.image)).status,200);}finally{await f.close();}});
