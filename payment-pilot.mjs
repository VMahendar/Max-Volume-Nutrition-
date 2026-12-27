import {randomBytes} from 'node:crypto';
const AMOUNT=100;
const orderPattern=/^order_[A-Za-z0-9]+$/;
const paymentPattern=/^pay_[A-Za-z0-9]+$/;
function createAttempt({db,razor,fail,signatureMatches,env=process.env,origin},retest=false){
 const table=retest?'payment_pilot_retest':'payment_pilot';
 db.exec(`CREATE TABLE IF NOT EXISTS ${table} (id INTEGER PRIMARY KEY CHECK(id=1), owner_id TEXT NOT NULL, receipt TEXT NOT NULL UNIQUE, provider_id TEXT UNIQUE, payment_id TEXT, state TEXT NOT NULL, callback_verified INTEGER NOT NULL DEFAULT 0, webhook_verified INTEGER NOT NULL DEFAULT 0)`);
 const row=()=>db.prepare(`SELECT * FROM ${table} WHERE id=1`).get();
 const ready=()=>(!retest||env.MVN_OWNER_PAYMENT_RETEST_ENABLED==='true')&&env.MVN_OWNER_PAYMENT_TEST_ENABLED==='true'&&env.NODE_ENV==='production'&&env.STAGING_MODE!=='true'&&env.RENDER_SERVICE_ID==='srv-dbk8a33bc2fs73enbmf0'&&origin==='https://maxvolumenutriton.shop'&&env.PAYMENTS_ENABLED==='false'&&env.LIVE_PAYMENTS_APPROVED==='false'&&env.RAZORPAY_KEY_ID?.startsWith('rzp_live_')&&!!env.RAZORPAY_KEY_SECRET&&!!env.RAZORPAY_WEBHOOK_SECRET;
 function authorize(user){if(user?.role!=='admin')fail(403,'Administrator access required.');}
 function own(user){authorize(user);const r=row();if(r&&r.owner_id!==user.id)fail(403,'This payment test belongs to a different administrator.');return r;}
 function view(user){const r=own(user);return {enabled:!!ready(),amount:AMOUNT,currency:'INR',state:r?.state||'not_started',providerOrderId:r?.provider_id||null,callbackVerified:!!r?.callback_verified,webhookVerified:!!r?.webhook_verified,...(ready()&&r?.state==='pending'?{key:env.RAZORPAY_KEY_ID}:{})};}
 function assertReady(){if(!ready())fail(503,'Owner payment test is not enabled. Public checkout remains separate.');}
 async function create(user,b){authorize(user);assertReady();if(b?.confirmed!==true)fail(400,'Explicit confirmation of the ₹1 real payment test is required.');const r=own(user);if(r)return view(user);
  const receipt='mvn-pilot-'+randomBytes(12).toString('hex');
  db.prepare(`INSERT INTO ${table}(id,owner_id,receipt,state) VALUES(1,?,?,'creating')`).run(user.id,receipt);
  try{const p=await razor('orders',{amount:AMOUNT,currency:'INR',receipt,notes:{purpose:'mvn_owner_payment_diagnostic_not_sale'}});
   if(!orderPattern.test(p?.id||'')||p.amount!==AMOUNT||p.currency!=='INR'||p.receipt!==receipt)fail(502,'Unexpected provider order; review in Razorpay, do not retry.');
   db.prepare(`UPDATE ${table} SET provider_id=?,state='pending' WHERE id=1 AND state='creating'`).run(p.id);
  }catch(e){db.prepare(`UPDATE ${table} SET state='provider_review' WHERE id=1 AND state='creating'`).run();throw e;}
  return view(user);
 }
 function record(r,p,source){
  if(!r||p?.order_id!==r.provider_id||p.amount!==AMOUNT||p.currency!=='INR'||p.status!=='captured'||!paymentPattern.test(p.id||''))fail(400,'Diagnostic payment is not captured and verified.');
  if(r.payment_id&&r.payment_id!==p.id)fail(409,'Diagnostic payment reference conflict.');
  const column=source==='webhook'?'webhook_verified':'callback_verified';
  const result=db.prepare(`UPDATE ${table} SET payment_id=?,state='captured',${column}=1 WHERE id=1 AND provider_id=? AND (payment_id IS NULL OR payment_id=?)`).run(p.id,r.provider_id,p.id);
  if(result.changes!==1)fail(409,'Diagnostic payment reference conflict.');
 }
 async function verify(user,b){
  authorize(user);const r=own(user);if(!r?.provider_id||b?.razorpay_order_id!==r.provider_id||!paymentPattern.test(b?.razorpay_payment_id||''))fail(400,'Invalid diagnostic payment reference.');
  if(!signatureMatches(r.provider_id+'|'+b.razorpay_payment_id,b.razorpay_signature,env.RAZORPAY_KEY_SECRET))fail(400,'Invalid diagnostic payment signature.');
  const p=await razor('payments/'+b.razorpay_payment_id);
  if(p?.id!==b.razorpay_payment_id)fail(400,'Provider payment reference mismatch.');
  record(row(),p,'callback');return view(user);
 }
 // Call only AFTER authenticating the actual webhook body in server.mjs.
 function webhook(payment){const r=row();if(!r?.provider_id||payment?.order_id!==r.provider_id)return false;record(r,payment,'webhook');return true;}
 return {view,create,verify,webhook};
}

/** A second explicitly authorized pilot uses a separate durable table.
 *  Never erase the original attempt, even after a secret rotation. */
export function createPaymentPilot(options){
 const {db,fail,env=process.env}=options;
 const first=createAttempt(options);
 const hasRetestTable=()=>!!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='payment_pilot_retest'").get();
 const second=env.MVN_OWNER_PAYMENT_RETEST_ENABLED==='true'||hasRetestTable()?createAttempt(options,true):null;
 function selected(user){
  const prior=first.view(user);
  if(!second)return {pilot:first,view:{...prior,attempt:1}};
  const next=second.view(user);
  const eligible=prior.state==='captured'&&prior.callbackVerified&&!prior.webhookVerified&&env.MVN_OWNER_PAYMENT_RETEST_ENABLED==='true';
  // A late authentic original webhook prevents an unnecessary second charge
  // unless a distinct retest has already been prepared.
  if(next.state==='not_started'&&!eligible)return {pilot:first,view:{...prior,attempt:1}};
  return {pilot:second,view:{...next,attempt:2,previous:{state:prior.state,callbackVerified:prior.callbackVerified,webhookVerified:prior.webhookVerified}}};
 }
 const view=user=>selected(user).view;
 async function create(user,b){
  const {pilot,view:v}=selected(user);
  if(v.attempt===2&&b?.confirmRetest!==true)fail(400,'Explicit confirmation of the separate second ₹1 payment is required.');
  if(v.attempt===1&&b?.confirmRetest===true)fail(409,'Retest unavailable. Refresh the diagnostic before continuing.');
  await pilot.create(user,b);return view(user);
 }
 async function verify(user,b){
  const prior=first.view(user);
  if(prior.providerOrderId&&b?.razorpay_order_id===prior.providerOrderId)await first.verify(user,b);
  else if(second)await second.verify(user,b);
  else await first.verify(user,b);
  return view(user);
 }
 function webhook(p){return first.webhook(p)||(second?second.webhook(p):false);}
 return {view,create,verify,webhook};
}
