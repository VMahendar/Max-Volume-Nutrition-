import {fail} from './commerce.mjs';

const categories = {
 protein: ['whey', 'protein'],
 'mass gainer': ['mass', 'mass gainer'],
 creatine: ['creatine'],
 'pre-workout': ['pre', 'pre-workout']
};

const shopCategories = {protein:'whey','mass gainer':'mass',creatine:'creatine','pre-workout':'pre'};
const goalLabels = {protein:'daily protein','mass gainer':'weight gain',creatine:'strength training','pre-workout':'pre-workout'};
const brandMatches = (product, preference) => preference === 'any' || product.brand?.toLowerCase().startsWith(preference);
const categoryMatches = (product, goal) => categories[goal]?.includes(product.category?.toLowerCase());
const budgets = [150000,300000,450000];
const pairs = products => products.flatMap(product=>product.variants.map(variant=>({product,variant})));

export function initializeShoppingJourney(C) {
 C.db.exec(`CREATE TABLE IF NOT EXISTS shopping_profiles (
   user_id TEXT PRIMARY KEY REFERENCES users(id),
   goal TEXT NOT NULL,
   brand TEXT NOT NULL,
   variant_id TEXT NOT NULL,
   updated TEXT NOT NULL,
   budget_paise INTEGER
 );`);
 if (!C.db.prepare('PRAGMA table_info(shopping_profiles)').all().some(column=>column.name==='budget_paise')) {
  C.db.exec('ALTER TABLE shopping_profiles ADD COLUMN budget_paise INTEGER');
 }
}

export function getShoppingProfile(C, userId) {
 return C.db.prepare('SELECT goal,brand,variant_id,updated,budget_paise FROM shopping_profiles WHERE user_id=?').get(userId) || null;
}

export function saveShoppingProfile(C, userId, input, now) {
 const {goal,brand,variantId,budgetPaise=null} = input || {};
 if (typeof goal !== 'string' || !Object.hasOwn(categories,goal) ||
     !['any','unicorn','globe-tech'].includes(brand) || typeof variantId !== 'string' || (budgetPaise!==null&&!budgets.includes(budgetPaise))) {
  fail(400,'Run the supplement quiz again to save a valid match.');
 }
 const valid = C.catalogue(null).some(product=>categoryMatches(product,goal) &&
  brandMatches(product,brand) && product.variants.some(variant=>variant.id===variantId));
 if (!valid) fail(409,'This match changed. Run the supplement quiz again.');
 C.db.prepare(`INSERT INTO shopping_profiles(user_id,goal,brand,variant_id,updated,budget_paise) VALUES(?,?,?,?,?,?)
  ON CONFLICT(user_id) DO UPDATE SET goal=excluded.goal,brand=excluded.brand,variant_id=excluded.variant_id,updated=excluded.updated,budget_paise=excluded.budget_paise
  WHERE goal<>excluded.goal OR brand<>excluded.brand OR variant_id<>excluded.variant_id OR budget_paise IS NOT excluded.budget_paise`).run(userId,goal,brand,variantId,now,budgetPaise);
}

export function clearShoppingProfile(C,userId) {
 if (!C.db.prepare('DELETE FROM shopping_profiles WHERE user_id=?').run(userId).changes) return;
 C.db.prepare(`UPDATE marketing_outbox SET status='cancelled' WHERE user_id=? AND status='queued'
  AND (kind='journey' OR (kind='reorder' AND json_extract(payload,'$.journeyVersion') IS NOT NULL))`).run(userId);
}

function latestPurchase(C,userId) {
 const {db} = C;
 return db.prepare(`
  SELECT source,id,lines,productId,delivered FROM (
   SELECT 'whatsapp' AS source,l.id,l.detail AS lines,NULL AS productId,
    (SELECT MIN(a.created) FROM audit a WHERE a.target=l.id AND a.action='lead.review'
      AND json_extract(a.detail,'$.orderStatus')='delivered') AS delivered
   FROM lead_inbox l WHERE l.user_id=? AND l.kind='retail' AND l.order_status='delivered'
   UNION ALL
   SELECT 'online',o.id,o.payload,NULL,
    (SELECT MAX(a.created) FROM audit a WHERE a.target=o.id AND a.action='order.delivered')
   FROM orders o WHERE o.user_id=? AND o.status='paid' AND o.fulfilment='delivered'
   UNION ALL
   SELECT 'receipt',r.id,NULL,r.product_id,r.delivered || 'T00:00:00.000Z'
   FROM review_purchases r WHERE r.user_id=? AND r.revoked IS NULL
  ) WHERE delivered IS NOT NULL ORDER BY delivered DESC,id DESC LIMIT 1`).get(userId,userId,userId);
}

export function shoppingFollowUp(C,userId,profile = getShoppingProfile(C,userId)) {
 if (!profile) return null;
 const purchase = latestPurchase(C,userId);
 if (!purchase) return null;
 const products = C.catalogue(null);
 const packs = pairs(products);
 const purchasedVariants = new Set(purchase.lines ? (JSON.parse(purchase.lines).lines || []).map(line=>line.variantId) : []);
 const purchasedPacks = packs.filter(({variant})=>purchasedVariants.has(variant.id));
 const refillPack = purchasedPacks.find(({variant})=>variant.id===profile.variant_id) ||
  purchasedPacks.find(({product})=>categoryMatches(product,profile.goal)) || purchasedPacks[0];
 const refillProduct = refillPack?.product || products.find(product=>product.id===purchase.productId);
 if (!refillProduct) return null;
 const purchasedProductIds = new Set([refillProduct.id,...purchasedPacks.map(({product})=>product.id)]);
 const offer = packs
  .filter(({product,variant})=>categoryMatches(product,profile.goal) && brandMatches(product,profile.brand) &&
   variant.stock>0 && Number.isSafeInteger(variant.pricePaise) && variant.pricePaise>0 &&
   (profile.budget_paise==null || variant.pricePaise<=profile.budget_paise) &&
   !purchasedVariants.has(variant.id) && (!purchasedProductIds.has(product.id) || purchasedVariants.size>0))
  .sort((a,b)=>Number(purchasedProductIds.has(a.product.id))-Number(purchasedProductIds.has(b.product.id)) ||
   a.variant.pricePaise-b.variant.pricePaise)[0];
 const hrefFor = (product,category) => '/shop.html?' + new URLSearchParams({
  ...(category?{cat:category}:{}),q:product.name
 });
 return {
  key: purchase.source+':'+purchase.id, delivered: purchase.delivered, goal: goalLabels[profile.goal],
  bought: {name:refillProduct.name,pack:refillPack?.variant.label||'',href:hrefFor(refillProduct)},
  next: offer ? {name:offer.product.name,pack:offer.variant.label,pricePaise:offer.variant.pricePaise,
   href:hrefFor(offer.product,shopCategories[profile.goal])} : null
 };
}
