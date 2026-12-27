// Resolve production commerce flags only after the existing read-only launch audit passes.
// Never manufacture acceptance flags or reveal provider credentials.
export function resolveCommerceLaunch(env, audit){
 const disabled={PAYMENTS_ENABLED:'false',SHIPROCKET_ENABLED:'false',PAYMENT_MODE:'test',LIVE_PAYMENTS_APPROVED:'false'};
 if(env.MVN_PUBLIC_COMMERCE_LAUNCH!=='true')return {enabled:false,flags:disabled,reason:'not_requested',blocked:[]};
 if(env.NODE_ENV!=='production'||env.STAGING_MODE!=='false'||env.RENDER!=='true'||env.RENDER_SERVICE_ID!=='srv-dbk8a33bc2fs73enbmf0'||env.RENDER_GIT_BRANCH!=='main'||env.IS_PULL_REQUEST==='true')return {enabled:false,flags:disabled,reason:'wrong_service',blocked:[]};
 // Use the candidate runtime environment as-is; all existing explicit flags and
 // verified business/account checks still have to pass.
 try{
  const report=audit({...env});
  if(report?.ready!==true||report.total!==12||report.passed!==report.total||!Array.isArray(report.checks)||report.checks.length!==report.total||report.checks.some(c=>c.ready!==true))return {enabled:false,flags:disabled,reason:'readiness_incomplete',blocked:(report?.checks||[]).filter(c=>!c.ready).map(c=>c.id)};
  return {enabled:true,flags:{PAYMENTS_ENABLED:'true',SHIPROCKET_ENABLED:'true',PAYMENT_MODE:'live',LIVE_PAYMENTS_APPROVED:'true'},reason:'ready',blocked:[]};
 }catch{
  return {enabled:false,flags:disabled,reason:'audit_unavailable',blocked:[]};
 }
}
