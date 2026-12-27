import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createPaymentPilot} from '../payment-pilot.mjs';
const owner={id:'owner',role:'admin'},other={id:'other',role:'admin'};
function fixture(extra={}){
 const db=new DatabaseSync(':memory:');let creates=0;
 const payment={id:'pay_Captured',order_id:'order_Pilot',amount:100,currency:'INR',status:'captured'};
 const env={MVN_OWNER_PAYMENT_TEST_ENABLED:'true',NODE_ENV:'production',STAGING_MODE:'false',RENDER_SERVICE_ID:'srv-dbk8a33bc2fs73enbmf0',PAYMENTS_ENABLED:'false',LIVE_PAYMENTS_APPROVED:'false',RAZORPAY_KEY_ID:'rzp_live_fake',RAZORPAY_KEY_SECRET:'fake',RAZORPAY_WEBHOOK_SECRET:'fake',...extra};
 const pilot=createPaymentPilot({db,env,origin:'https://maxvolumenutriton.shop',fail:(status,message)=>{throw Object.assign(Error(message),{status})},signatureMatches:(_m,s)=>s==='valid',razor:async(path,b)=>{if(path==='orders'){creates++;return {...b,id:'order_Pilot'}}if(path==='payments/pay_Captured')return payment;throw Error('unexpected request')}});
 return {db,pilot,payment,creates:()=>creates};
}
test('default-off or public payments on prevents creation',async()=>{for(const flags of [{MVN_OWNER_PAYMENT_TEST_ENABLED:'false'},{PAYMENTS_ENABLED:'true'},{LIVE_PAYMENTS_APPROVED:'true'},{STAGING_MODE:'true'},{RAZORPAY_KEY_ID:'rzp_test_fake'}]){const {pilot,creates}=fixture(flags);assert.equal(pilot.view(owner).enabled,false);await assert.rejects(pilot.create(owner,{confirmed:true}));assert.equal(creates(),0)}});
test('admin confirmation required, one diagnostic order only',async()=>{const {pilot,creates,db}=fixture();assert.throws(()=>pilot.view({role:'customer'}));await assert.rejects(pilot.create(owner,{}));const j=await pilot.create(owner,{confirmed:true});assert.equal(j.amount,100);assert.equal(j.state,'pending');await pilot.create(owner,{confirmed:true});assert.equal(creates(),1);assert.throws(()=>pilot.view(other));assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x=>x.name),['payment_pilot'])});
test('unrelated webhook untouched; captured callback and authentic webhook reconciled independently',async()=>{const {pilot,payment}=fixture();await pilot.create(owner,{confirmed:true});assert.equal(pilot.webhook({...payment,order_id:'order_Else'}),false);assert.throws(()=>pilot.webhook({...payment,amount:101}));await assert.rejects(pilot.verify(owner,{razorpay_order_id:payment.order_id,razorpay_payment_id:payment.id,razorpay_signature:'invalid'}));const j=await pilot.verify(owner,{razorpay_order_id:payment.order_id,razorpay_payment_id:payment.id,razorpay_signature:'valid'});assert.equal(j.callbackVerified,true);assert.equal(j.webhookVerified,false);assert.equal(pilot.webhook(payment),true);assert.equal(pilot.webhook(payment),true);assert.equal(pilot.view(owner).webhookVerified,true);assert.throws(()=>pilot.webhook({...payment,id:'pay_Conflict'}));});
