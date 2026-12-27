import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createPaymentPilot} from '../payment-pilot.mjs';
const owner={id:'owner',role:'admin'},other={id:'other',role:'admin'};
function fixture(extra={}){
 const db=new DatabaseSync(':memory:');let creates=0;
 const payment={id:'pay_Captured',order_id:'order_Pilot',amount:100,currency:'INR',status:'captured'};
 const payment2={...payment,id:'pay_Retest',order_id:'order_Retest'};
 const env={MVN_OWNER_PAYMENT_TEST_ENABLED:'true',NODE_ENV:'production',STAGING_MODE:'false',RENDER_SERVICE_ID:'srv-dbk8a33bc2fs73enbmf0',PAYMENTS_ENABLED:'false',LIVE_PAYMENTS_APPROVED:'false',RAZORPAY_KEY_ID:'rzp_live_fake',RAZORPAY_KEY_SECRET:'fake',RAZORPAY_WEBHOOK_SECRET:'fake',...extra};
 const pilot=createPaymentPilot({db,env,origin:'https://maxvolumenutriton.shop',fail:(status,message)=>{throw Object.assign(Error(message),{status})},signatureMatches:(_m,s)=>s==='valid',razor:async(path,b)=>{if(path==='orders'){creates++;return {...b,id:creates===1?'order_Pilot':'order_Retest'}}if(path==='payments/pay_Captured')return payment;if(path==='payments/pay_Retest')return payment2;throw Error('unexpected request')}});
 return {db,pilot,payment,payment2,env,creates:()=>creates};
}
test('default-off or public payments on prevents creation',async()=>{for(const flags of [{MVN_OWNER_PAYMENT_TEST_ENABLED:'false'},{PAYMENTS_ENABLED:'true'},{LIVE_PAYMENTS_APPROVED:'true'},{STAGING_MODE:'true'},{RAZORPAY_KEY_ID:'rzp_test_fake'}]){const {pilot,creates}=fixture(flags);assert.equal(pilot.view(owner).enabled,false);await assert.rejects(pilot.create(owner,{confirmed:true}));assert.equal(creates(),0)}});
test('admin confirmation required, one diagnostic order only',async()=>{const {pilot,creates,db}=fixture();assert.throws(()=>pilot.view({role:'customer'}));await assert.rejects(pilot.create(owner,{}));const j=await pilot.create(owner,{confirmed:true});assert.equal(j.amount,100);assert.equal(j.state,'pending');await pilot.create(owner,{confirmed:true});assert.equal(creates(),1);assert.throws(()=>pilot.view(other));assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x=>x.name),['payment_pilot'])});
test('unrelated webhook untouched; captured callback and authentic webhook reconciled independently',async()=>{const {pilot,payment}=fixture();await pilot.create(owner,{confirmed:true});assert.equal(pilot.webhook({...payment,order_id:'order_Else'}),false);assert.throws(()=>pilot.webhook({...payment,amount:101}));await assert.rejects(pilot.verify(owner,{razorpay_order_id:payment.order_id,razorpay_payment_id:payment.id,razorpay_signature:'invalid'}));const j=await pilot.verify(owner,{razorpay_order_id:payment.order_id,razorpay_payment_id:payment.id,razorpay_signature:'valid'});assert.equal(j.callbackVerified,true);assert.equal(j.webhookVerified,false);assert.equal(pilot.webhook(payment),true);assert.equal(pilot.webhook(payment),true);assert.equal(pilot.view(owner).webhookVerified,true);assert.throws(()=>pilot.webhook({...payment,id:'pay_Conflict'}));});

const callback=p=>({razorpay_order_id:p.order_id,razorpay_payment_id:p.id,razorpay_signature:'valid'});
test('retest is distinct, optional, owner-bound and capped; first payment retained',async()=>{
 const {db,pilot,payment,payment2,creates}=fixture({MVN_OWNER_PAYMENT_RETEST_ENABLED:'true'});
 assert.equal(pilot.view(owner).attempt,1);
 await assert.rejects(pilot.create(owner,{confirmed:true,confirmRetest:true}));
 await pilot.create(owner,{confirmed:true});
 assert.equal(pilot.view(owner).attempt,1);
 await pilot.verify(owner,callback(payment));
 const view=pilot.view(owner);assert.equal(view.attempt,2);assert.equal(view.state,'not_started');assert.equal(view.previous.callbackVerified,true);
 await assert.rejects(pilot.create(owner,{confirmed:true}));
 await assert.rejects(pilot.create(other,{confirmed:true,confirmRetest:true}));
 await pilot.create(owner,{confirmed:true,confirmRetest:true});
 assert.equal(pilot.view(owner).providerOrderId,payment2.order_id);assert.equal(creates(),2);
 await pilot.create(owner,{confirmed:true,confirmRetest:true});assert.equal(creates(),2);
 assert.equal(pilot.webhook(payment),true);assert.equal(pilot.view(owner).previous.webhookVerified,true);
 assert.equal(pilot.view(owner).webhookVerified,false);
 await pilot.verify(owner,callback(payment2));assert.equal(pilot.webhook(payment2),true);
 assert.equal(pilot.view(owner).callbackVerified,true);assert.equal(pilot.view(owner).webhookVerified,true);
 assert.equal(db.prepare('SELECT payment_id FROM payment_pilot').get().payment_id,payment.id);
 assert.equal(db.prepare('SELECT payment_id FROM payment_pilot_retest').get().payment_id,payment2.id);
});
test('late verified first event prevents unnecessary retest and stale consent is rejected',async()=>{
 const {pilot,payment,creates}=fixture({MVN_OWNER_PAYMENT_RETEST_ENABLED:'true'});
 await pilot.create(owner,{confirmed:true});await pilot.verify(owner,callback(payment));assert.equal(pilot.view(owner).attempt,2);
 pilot.webhook(payment);assert.equal(pilot.view(owner).attempt,1);
 await assert.rejects(pilot.create(owner,{confirmed:true,confirmRetest:true}));assert.equal(creates(),1);
});
test('retained retest cannot create after disabled, but authenticated receipt can settle',async()=>{
 const {pilot,payment,payment2,env,creates}=fixture({MVN_OWNER_PAYMENT_RETEST_ENABLED:'true'});
 await pilot.create(owner,{confirmed:true});await pilot.verify(owner,callback(payment));
 await pilot.create(owner,{confirmed:true,confirmRetest:true});env.MVN_OWNER_PAYMENT_RETEST_ENABLED='false';
 assert.equal(pilot.view(owner).enabled,false);await assert.rejects(pilot.create(owner,{confirmed:true,confirmRetest:true}));
 assert.equal(creates(),2);assert.equal(pilot.webhook(payment2),true);assert.equal(pilot.view(owner).webhookVerified,true);
});
