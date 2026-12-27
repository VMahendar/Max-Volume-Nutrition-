// Preserve the approved free-gift metadata when owner edits a pack, and restore
// missing legacy metadata without changing its product prices, stock or labels.
export function preservePackGifts(result, previous) {
 if(Array.isArray(previous?.gifts)) result.gifts=previous.gifts;
 return result;
}
export function restoreMissingSeasonalGifts(product, approved) {
 if(product.id!==approved.id)return false;
 let changed=false;
 for(const pack of product.variants||[]){
  const reference=approved.variants.find(v=>v.id===pack.id);
  if(!Array.isArray(pack.gifts)&&Array.isArray(reference?.gifts)){
   pack.gifts=reference.gifts;
   changed=true;
  }
 }
 return changed;
}
