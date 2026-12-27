// The owner controls commerce activation independently from the launch checklist.
// The server and integration modules separately enforce provider credentials,
// explicit live-payment approval and payment verification at their own boundaries.
import {readLaunchStatus} from './launch-readiness.mjs';

export function configureProductionCommerce(env=process.env,audit=readLaunchStatus){
  if(env.MVN_COMMERCE_ACTIVATION==='true'){
    let blocked=[];
    try{
      const report=audit(env);
      blocked=report.checks.filter(c=>!c.ready).map(c=>c.id);
    }catch{
      blocked=['readiness_audit_unavailable'];
    }
    // Checklist issues are reported, not used to rewrite owner-approved settings.
    return {active:true,blocked};
  }
  env.PAYMENTS_ENABLED='false';
  env.SHIPROCKET_ENABLED='false';
  env.PAYMENT_MODE='test';
  env.LIVE_PAYMENTS_APPROVED='false';
  return {active:false,blocked:['activation_not_requested']};
}
