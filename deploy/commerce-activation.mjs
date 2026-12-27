// Fail closed: the public enquiry storefront remains available until explicitly
// requested live commerce passes every existing production readiness check.
import {readLaunchStatus} from './launch-readiness.mjs';

export function configureProductionCommerce(env=process.env,audit=readLaunchStatus){
  const requested=env.MVN_COMMERCE_ACTIVATION==='true';
  let blocked=[];
  if(requested){
    try{
      const report=audit(env);
      if(report.ready===true && report.total>0 && report.passed===report.total &&
         report.checks.length===report.total && report.checks.every(c=>c.ready===true)){
        return {active:true,blocked:[]};
      }
      blocked=report.checks.filter(c=>!c.ready).map(c=>c.id);
      if(!blocked.length)blocked=['readiness_report_invalid'];
    }catch{
      blocked=['readiness_audit_unavailable'];
    }
  }else blocked=['activation_not_requested'];
  env.PAYMENTS_ENABLED='false';
  env.SHIPROCKET_ENABLED='false';
  env.PAYMENT_MODE='test';
  env.LIVE_PAYMENTS_APPROVED='false';
  return {active:false,blocked};
}
