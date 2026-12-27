import test from 'node:test';
import assert from 'node:assert/strict';
import {configureProductionCommerce} from '../deploy/commerce-activation.mjs';
import {evaluateLaunch} from '../deploy/launch-readiness.mjs';

const ready=()=>({MVN_COMMERCE_ACTIVATION:'true',PAYMENTS_ENABLED:'true',SHIPROCKET_ENABLED:'true',PAYMENT_MODE:'live',LIVE_PAYMENTS_APPROVED:'true'});
test('without explicit opt-in the default remains enquiry-only',()=>{
 const e=ready();delete e.MVN_COMMERCE_ACTIVATION;
 assert.equal(configureProductionCommerce(e,()=>{throw Error('must not audit');}).active,false);
 assert.equal(e.PAYMENTS_ENABLED,'false');assert.equal(e.SHIPROCKET_ENABLED,'false');assert.equal(e.PAYMENT_MODE,'test');assert.equal(e.LIVE_PAYMENTS_APPROVED,'false');
});
test('owner opt-in preserves provider settings despite unrelated checklist items',()=>{
 const e=ready();const r=configureProductionCommerce(e,env=>evaluateLaunch({env}));
 assert.equal(r.active,true);assert.ok(r.blocked.includes('tax_invoice'));assert.deepEqual(e,ready());
});
test('owner opt-in never invents credentials or changes disabled provider settings',()=>{
 const e={MVN_COMMERCE_ACTIVATION:'true',PAYMENTS_ENABLED:'false',SHIPROCKET_ENABLED:'false'};
 const before={...e};configureProductionCommerce(e,()=>({checks:[]}));assert.deepEqual(e,before);
});
test('audit failure stays visible but does not silently override explicit settings',()=>{
 const e=ready();assert.deepEqual(configureProductionCommerce(e,()=>{throw Error('database unavailable');}),{active:true,blocked:['readiness_audit_unavailable']});assert.deepEqual(e,ready());
});
