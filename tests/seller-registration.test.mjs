import test from 'node:test';
import assert from 'node:assert/strict';
import {applySellerRegistrationDraft} from '../seller-registration.mjs';
const env={NODE_ENV:'production',STAGING_MODE:'false',MVN_PRODUCTION_LAUNCH:'true',MVN_GST_DRAFT_ENABLED:'true',MVN_GST_DRAFT_GSTIN:'33ABCDE1234F1Z5',MVN_GST_DRAFT_LEGAL_NAME:'Example Seller',MVN_GST_DRAFT_ADDRESS:'Example registered office'};
function fixture(overrides={}) {
 const settings=new Map([['tax',{enabled:false,approved:false,sellerStateCode:'33',sellerGstin:'',legalName:'',address:'',shippingRateBps:0,invoicePrefix:'MV',...overrides}]]);
 const audit=[];
 const C={tx:f=>f(),setting:k=>settings.get(k),set:(k,v)=>settings.set(k,v),audit:(...args)=>audit.push(args)};
 return {C,settings,audit};
}
test('first production registration import preserves tax disabled and invoice settings',()=>{
 const f=fixture();assert.equal(applySellerRegistrationDraft(f.C,env),true);
 assert.deepEqual(f.settings.get('tax'),{enabled:false,approved:false,sellerStateCode:'33',sellerGstin:env.MVN_GST_DRAFT_GSTIN,legalName:env.MVN_GST_DRAFT_LEGAL_NAME,address:env.MVN_GST_DRAFT_ADDRESS,shippingRateBps:0,invoicePrefix:'MV'});
 assert.equal(f.audit.length,1);
 f.settings.set('tax',{...f.settings.get('tax'),legalName:'Owner edit'});assert.equal(applySellerRegistrationDraft(f.C,env),false);assert.equal(f.settings.get('tax').legalName,'Owner edit');
});
test('staging, invalid fields and prior owner edits are untouched',()=>{
 for(const e of [{...env,STAGING_MODE:'true'},{...env,NODE_ENV:'test'},{...env,MVN_PRODUCTION_LAUNCH:'false'},{...env,MVN_GST_DRAFT_GSTIN:'invalid'},{...env,MVN_GST_DRAFT_ADDRESS:''}]){
   const f=fixture();assert.equal(applySellerRegistrationDraft(f.C,e),false);assert.equal(f.audit.length,0);
 }
 for(const original of [{approved:true},{enabled:true},{sellerGstin:'already there'},{legalName:'Owner edit'},{address:'Existing address'}]){
   const f=fixture(original);assert.equal(applySellerRegistrationDraft(f.C,env),false);assert.equal(f.audit.length,0);
 }
});
