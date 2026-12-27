// Private, registration-only bootstrap: no tax rate, approval or payment changes.
export function applySellerRegistrationDraft(C, env=process.env) {
  if (env.NODE_ENV !== 'production' || env.STAGING_MODE === 'true' ||
      env.MVN_PRODUCTION_LAUNCH !== 'true' || env.MVN_GST_DRAFT_ENABLED !== 'true') return false;
  const gstin=(env.MVN_GST_DRAFT_GSTIN||'').trim().toUpperCase();
  const legalName=(env.MVN_GST_DRAFT_LEGAL_NAME||'').trim();
  const address=(env.MVN_GST_DRAFT_ADDRESS||'').trim();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gstin) ||
      gstin.slice(0,2)!=='33' || !legalName || !address ||
      legalName.length>200 || address.length>500) return false;
  return C.tx(()=>{
    if (C.setting('sellerRegistrationDraftImported')) return false;
    const previous=C.setting('tax');
    // Never overwrite an owner-configured or approved tax identity.
    if (!previous || previous.enabled || previous.approved ||
        previous.sellerGstin || previous.legalName || previous.address) return false;
    C.set('tax',{...previous,enabled:false,approved:false,sellerStateCode:'33',sellerGstin:gstin,legalName,address});
    C.set('sellerRegistrationDraftImported',true);
    C.audit('system','tax.registration_draft_import','tax');
    return true;
  });
}
