import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveCommerceLaunch} from '../deploy/commerce-launch.mjs';
import {evaluateLaunch} from '../deploy/launch-readiness.mjs';

const original={MVN_PUBLIC_COMMERCE_LAUNCH:'true',NODE_ENV:'production',STAGING_MODE:'false',RENDER:'true',RENDER_SERVICE_ID:'srv-dbk8a33bc2fs73enbmf0',RENDER_GIT_BRANCH:'main',PAYMENTS_ENABLED:'true',SHIPROCKET_ENABLED:'true',PAYMENT_MODE:'live',LIVE_PAYMENTS_APPROVED:'true',POLICIES_APPROVED:'true',RAZORPAY_TESTED:'true',SHIPROCKET_TESTED:'true',ACCOUNT_EMAIL_VERIFICATION_TESTED:'true',PASSWORD_RESET_TESTED:'true',RAZORPAY_KEY_ID:'rzp_live_fixture',RAZORPAY_KEY_SECRET:'fixture-secret',RAZORPAY_WEBHOOK_SECRET:'fixture-secret',SHIPROCKET_EMAIL:'fixture@example.test',SHIPROCKET_PASSWORD:'fixture',SHIPROCKET_PICKUP:'Home',PUBLIC_ORIGIN:'https://maxvolumenutriton.shop',CUSTOM_DOMAIN:'maxvolumenutriton.shop',DATA_DIR:'/var/data/live',OFFSITE_BACKUP_CONFIGURED:'true',BACKUP_RESTORE_TESTED:'true',PERSISTENT_STORAGE_VERIFIED:'true'};
const products=Array.from({length:8},(_,i)=>({name:'fixture'+i,hsn:'2106',gstRateBps:500,image:'fixture.png',variants:[{id:'fixture'+i,label:'fixture',pricePaise:100,stock:1,images:[{label:'front'},{label:'back'},{label:'ingredients'}]}]}));
const store={address:'Fixture',supportEmail:'fixture@example.test',shippingPaise:0,serviceStates:['Tamil Nadu']};
const tax={enabled:true,approved:true,sellerGstin:'33ABCDE1234F1Z5',legalName:'Fixture',address:'Fixture'};
const audit=env=>evaluateLaunch({env,products,store,tax,databaseExists:true});
const assertOff=x=>{assert.equal(x.enabled,false);assert.equal(x.flags.PAYMENTS_ENABLED,'false');assert.equal(x.flags.SHIPROCKET_ENABLED,'false');};
test('requires explicit activation, original service and all existing launch checks',()=>{
 const copy={...original}; const r=resolveCommerceLaunch(copy,audit);
 assert.equal(r.enabled,true);assert.equal(r.flags.PAYMENT_MODE,'live'); assert.deepEqual(copy,original);
 for(const [key,value] of [['MVN_PUBLIC_COMMERCE_LAUNCH','false'],['RENDER_SERVICE_ID','other'],['RENDER_GIT_BRANCH','feature'],['IS_PULL_REQUEST','true'],['STAGING_MODE','true'],['PAYMENTS_ENABLED','false'],['SHIPROCKET_ENABLED','false'],['SHIPROCKET_TESTED','false'],['RAZORPAY_TESTED','false'],['POLICIES_APPROVED','false'],['PASSWORD_RESET_TESTED','false']])assertOff(resolveCommerceLaunch({...original,[key]:value},audit));
});
test('missing tax, actual stock or gallery blocks checkout; no sensitive values exposed',()=>{
 for(const patch of [{tax:{...tax,enabled:false}},{products:products.map((p,i)=>i===0?{...p,variants:[{...p.variants[0],stock:null}]}:p)},{products:products.map((p,i)=>i===0?{...p,variants:[{...p.variants[0],images:[]}]}:p)}]){
  const r=resolveCommerceLaunch(original,env=>evaluateLaunch({env,products,store,tax,databaseExists:true,...patch}));assertOff(r);assert.ok(r.blocked.length);assert.ok(!JSON.stringify(r).includes('fixture-secret'));
 }
});
test('audit error and incomplete or malformed audit fail closed',()=>{
 assertOff(resolveCommerceLaunch(original,()=>{throw Error('fixture-secret')}));
 assertOff(resolveCommerceLaunch(original,()=>({ready:true,total:0,passed:0,checks:[]})));
});
