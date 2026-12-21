/* Private Globe-Tech quantity pricing. Purchase costs never enter retail/dealer responses. */
import {fail,integer} from './commerce.mjs';
const KEY='globtech-volume-pricing-v1';
export const slabMarkup=quantity=>quantity>=25?20:quantity>=20?25:quantity>=15?27:quantity>=10?30:quantity>=5?35:40;
const catalogueIds=C=>C.catalogue(null,true).filter(p=>p.brand==='Globe-Tech Nutrition'&&!p.id.startsWith('xmas26-')).flatMap(p=>p.variants.map(v=>({id:v.id,label:p.name+' · '+v.label,mrpPaise:v.mrpPaise??null})));
export function tradePricingConfig(C){
 const config=C.setting(KEY)||{enabled:false,costs:{}};
 return {enabled:config.enabled===true,costs:config.costs||{},variants:catalogueIds(C)};
}
export function saveTradePricingConfig(C,actor,input){
 if(!input||typeof input.costs!=='object'||Array.isArray(input.costs)||input.costs===null)fail(400,'Enter verified purchase costs.');
 const variants=catalogueIds(C),ids=new Set(variants.map(v=>v.id)),costs={};
 for(const [id,amount] of Object.entries(input.costs)){if(!ids.has(id))fail(400,'Unknown Globe-Tech pack.');if(amount!==null&&amount!==undefined)costs[id]=integer(amount,1,100000000);}
 if(input.enabled===true){
  if(!variants.length||variants.some(v=>!costs[v.id]))fail(400,'Enter all verified Globe-Tech purchase costs before enabling quantity pricing.');
  if(variants.some(v=>Number.isSafeInteger(v.mrpPaise)&&Math.round(costs[v.id]*1.4)>v.mrpPaise))fail(400,'A configured quantity price exceeds the listed MRP. Review the purchase cost.');
 }
 C.tx(()=>{C.set(KEY,{enabled:input.enabled===true,costs});C.audit(actor,'trade.volume-pricing.save','globtech',{enabled:input.enabled===true,configured:Object.keys(costs).length});});
 return tradePricingConfig(C);
}
export function approvedTradeCatalogue(C,user){
 if(C.pricingTier(user)==='retail')fail(403,'Dealer approval is required.');
 let brands=[];const row=C.db.prepare('SELECT brand_preferences FROM dealer_profiles WHERE user_id=?').get(user.id);
 try{brands=JSON.parse(row?.brand_preferences||'[]')}catch{}
 const products=C.catalogue(user).filter(p=>!p.id.startsWith('xmas26-'));
 return Array.isArray(brands)&&brands.length?products.filter(p=>brands.includes(p.brand)):products;
}
export function applyVolumePricing(C,user,lines){
 const products=approvedTradeCatalogue(C,user),byId=new Map(products.flatMap(p=>p.variants.map(v=>[v.id,{p,v}])));
 const config=C.setting(KEY)||{enabled:false,costs:{}};
 const globe=lines.filter(line=>byId.get(line.variantId)?.p.brand==='Globe-Tech Nutrition');
 const quantity=globe.reduce((sum,line)=>sum+line.quantity,0);
 if(lines.some(line=>!byId.has(line.variantId)))fail(403,'A selected pack is outside your approved trade catalogue.');
 if(!quantity||!config.enabled)return {lines,volumeQuantity:quantity,volumeMode:quantity?'fixed-rate':'not-applicable'};
 const percent=slabMarkup(quantity);
 const adjusted=lines.map(line=>{
  const record=byId.get(line.variantId);
  if(record.p.brand!=='Globe-Tech Nutrition')return line;
  const cost=config.costs?.[line.variantId];if(!Number.isSafeInteger(cost)||cost<=0)fail(409,'Volume pricing needs a verified purchase cost. Contact the MVN team.');
  const price=Math.round(cost*(100+percent)/100);
  if(Number.isSafeInteger(record.v.mrpPaise)&&price>record.v.mrpPaise)fail(409,'Volume pricing needs owner review.');
  return {...line,unitPricePaise:price};
 });
 return {lines:adjusted,volumeQuantity:quantity,volumeMode:'slab'};
}
export function quoteTrade(C,user,items){
 const products=approvedTradeCatalogue(C,user),ids=new Map(products.flatMap(p=>p.variants.map(v=>[v.id,{p,v}])));
 if(!Array.isArray(items)||items.length<1||items.length>20)fail(400,'Select between one and twenty trade packs.');
 const seen=new Set();const lines=items.map(item=>{
  const id=item?.variantId,quantity=integer(item?.quantity,1,100),hit=ids.get(id);
  if(seen.has(id)||!hit)fail(400,'Choose distinct packs from your approved trade catalogue.');seen.add(id);
  const {p,v}=hit;if(!Number.isSafeInteger(v.pricePaise)||v.pricePaise<=0)fail(409,'Trade price must be confirmed.');
  if(v.stock!==null&&quantity>v.stock)fail(409,'Requested quantity exceeds available stock.');
  return {variantId:id,product:p.name,pack:v.label,quantity,unitPricePaise:v.pricePaise};
 });
 const result=applyVolumePricing(C,user,lines);
 return {...result,totalBeforeOffersPaise:result.lines.reduce((sum,line)=>sum+line.quantity*line.unitPricePaise,0)};
}
