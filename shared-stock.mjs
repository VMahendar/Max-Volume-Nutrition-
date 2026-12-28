// Seasonal offers consume the existing physical SKU inventory, not duplicate stock.
const bundles=Object.freeze({
 'xmas26-whey-coffee-combo':['whey-coffee','creatine-blueberry-100g'],
 'xmas26-mass-3kg-combo':['mass-3kg','musclevite-pack'],
 'xmas26-mass-5kg-combo':['mass-5kg','musclevite-pack'],
 'xmas26-globtech-creatine':['globtech-creatine-unflavored'],
 'xmas26-globtech-crea-pump':['globtech-crea-pump-pineapple'],
 'xmas26-globtech-amino':['globtech-amino-guava'],
 'xmas26-force-pineapple':['globtech-force-pineapple'],
 'xmas26-force-berry':['globtech-force-berry']
});
export const isStockBundle=id=>Object.hasOwn(bundles,id);
export const physicalIds=id=>bundles[id]||[id];
export function availableBundleStock(id,stockOf){
 const counts=physicalIds(id).map(stockOf);
 return counts.some(n=>!Number.isSafeInteger(n)||n<0)?null:Math.min(...counts);
}
export function inventoryRequirements(lines){
 const result=new Map();
 for(const {variantId,quantity} of lines)for(const id of physicalIds(variantId))result.set(id,(result.get(id)||0)+quantity);
 return [...result].map(([variantId,quantity])=>({variantId,quantity}));
}
// Old orders keep their original reservations and capture behavior.
export const orderInventoryLines=order=>order.inventoryLines||order.lines;
