import test from 'node:test';
import assert from 'node:assert/strict';
import {configureProductionCommerce} from '../deploy/commerce-activation.mjs';
import {evaluateLaunch} from '../deploy/launch-readiness.mjs';

const ready=()=>({MVN_COMMERCE_ACTIVATION:'true',PAYMENTS_ENABLED:'true',SHIPROCKET_ENABLED:'true',PAYMENT_MODE:'live',LIVE_PAYMENTS_APPROVED:'true'});
const report={ready:true,passed:1,total:1,checks:[{id:'fixture',ready:true}]};
const disabled=e=>{assert.equal(e.PAYMENTS_ENABLED,'false');assert.equal(e.SHIPROCKET_ENABLED,'false');assert.equal(e.PAYMENT_MODE,'test');assert.equal(e.LIVE_PAYMENTS_APPROVED,'false');};
test('defaults to enquiry-only even if provider flags are configured',()=>{
 const e=ready();delete e.MVN_COMMERCE_ACTIVATION;
 assert.equal(configureProductionCommerce(e,()=>{throw Error('must not audit');}).active,false);disabled(e);
});
test('incomplete genuine readiness keeps both providers disabled',()=>{
 const e=ready();const r=configureProductionCommerce(e,env=>evaluateLaunch({env}));
 assert.equal(r.active,false);assert.ok(r.blocked.includes('tax_invoice'));disabled(e);
});
test('explicit opt-in and every completed check preserves provider settings',()=>{
 const e=ready();assert.deepEqual(configureProductionCommerce(e,()=>report),{active:true,blocked:[]});assert.deepEqual(e,ready());
});
test('audit failure and inconsistent report never activate commerce',()=>{
 for(const audit of [()=>{throw Error('database unavailable');},()=>({...report,checks:[{id:'fixture',ready:false}]}),()=>({...report,total:0,passed:0,checks:[]})]){
  const e=ready();assert.equal(configureProductionCommerce(e,audit).active,false);disabled(e);
 }
});
