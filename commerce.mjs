import {isStockBundle,availableBundleStock,orderInventoryLines} from './shared-stock.mjs';
import {restoreMissingSeasonalGifts} from './pack-gifts.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomBytes,randomUUID,createHash,scrypt as scryptCallback,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback);
export class Problem extends Error {constructor(status,message){super(message);this.status=status;}}
export const fail=(status,message)=>{throw new Problem(status,message);};
export const hash=x=>createHash('sha256').update(x).digest('hex');
export const clean=(x,max=200)=>typeof x==='string'&&x.trim().length>0&&x.length<=max?x.trim():fail(400,'Invalid text field.');
export const integer=(x,min=0,max=100000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max?x:fail(400,'Invalid numeric field.');
export const email=x=>{x=clean(x,199).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x))fail(400,'Invalid email address.');return x;};
export async function passwordHash(password){if(typeof password!=='string'||password.length<12||Buffer.byteLength(password)>128)fail(400,'Use a password of 12 to 128 bytes.');const salt=randomBytes(16).toString('hex');return salt+':'+(await scrypt(password,salt,64)).toString('hex');}
export async function passwordMatches(password,stored){if(typeof password!=='string'||Buffer.byteLength(password)>128)return false;const [salt,key]=stored.split(':');const actual=await scrypt(password,salt,64);return timingSafeEqual(actual,Buffer.from(key,'hex'));}
export function openCommerce(dir){mkdirSync(dir,{recursive:true,mode:0o700});const db=new DatabaseSync(resolve(dir,'orders.sqlite'));db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,token TEXT NOT NULL,provider_id TEXT UNIQUE,payment_id TEXT UNIQUE,status TEXT NOT NULL,payload TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'customer',created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS dealers(user_id TEXT PRIMARY KEY REFERENCES users(id),kind TEXT NOT NULL,business TEXT NOT NULL,gstin TEXT NOT NULL,status TEXT NOT NULL,reviewed_by TEXT,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inventory(variant_id TEXT PRIMARY KEY,on_hand INTEGER,version INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,detail TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS invoices(order_id TEXT PRIMARY KEY REFERENCES orders(id),number TEXT UNIQUE NOT NULL,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS shipments(order_id TEXT PRIMARY KEY REFERENCES orders(id),status TEXT NOT NULL,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS counters(key TEXT PRIMARY KEY,value INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS user_wishlist(user_id TEXT NOT NULL REFERENCES users(id),variant_id TEXT NOT NULL,created TEXT NOT NULL,PRIMARY KEY(user_id,variant_id));
CREATE TABLE IF NOT EXISTS dealer_profiles(
 user_id TEXT PRIMARY KEY REFERENCES users(id),phone TEXT NOT NULL,city TEXT NOT NULL,
 address TEXT NOT NULL,pincode TEXT NOT NULL,notes TEXT NOT NULL DEFAULT '',updated TEXT NOT NULL,
 brand_preferences TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS marketing_preferences(
 user_id TEXT PRIMARY KEY REFERENCES users(id),phone TEXT NOT NULL DEFAULT '',
 email_opt_in INTEGER NOT NULL DEFAULT 0 CHECK(email_opt_in IN (0,1)),
 whatsapp_opt_in INTEGER NOT NULL DEFAULT 0 CHECK(whatsapp_opt_in IN (0,1)),
 cadence_days INTEGER NOT NULL DEFAULT 0 CHECK(cadence_days IN (0,15,30)),
 festival_opt_in INTEGER NOT NULL DEFAULT 0 CHECK(festival_opt_in IN (0,1)),
 consented_at TEXT,updated_at TEXT NOT NULL,last_reorder_contact_at TEXT,last_festival_contact_at TEXT
);
CREATE INDEX IF NOT EXISTS marketing_due ON marketing_preferences(cadence_days,consented_at);

CREATE TABLE IF NOT EXISTS product_reviews(id TEXT PRIMARY KEY,product_id TEXT NOT NULL REFERENCES products(id),user_id TEXT NOT NULL REFERENCES users(id),rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),title TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),created TEXT NOT NULL,updated TEXT NOT NULL,UNIQUE(product_id,user_id));
CREATE INDEX IF NOT EXISTS product_review_status ON product_reviews(product_id,status);

`);
const columns=new Set(db.prepare('PRAGMA table_info(orders)').all().map(x=>x.name));for(const [name,type] of [['user_id','TEXT'],['request_key','TEXT'],['request_hash','TEXT'],['fulfilment',"TEXT NOT NULL DEFAULT 'unfulfilled'"]])if(!columns.has(name))db.exec(`ALTER TABLE orders ADD COLUMN ${name} ${type}`);
const dealerProfileColumns=new Set(db.prepare('PRAGMA table_info(dealer_profiles)').all().map(x=>x.name));
if(!dealerProfileColumns.has('brand_preferences'))db.exec("ALTER TABLE dealer_profiles ADD COLUMN brand_preferences TEXT NOT NULL DEFAULT '[]'");
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS order_request ON orders(request_key); CREATE INDEX IF NOT EXISTS user_orders ON orders(user_id);');
function tx(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
const setting=key=>{const row=db.prepare('SELECT value FROM settings WHERE key=?').get(key);return row?JSON.parse(row.value):null;};
const set=(key,value)=>db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));
const audit=(actor,action,target,detail={})=>db.prepare('INSERT INTO audit(actor,action,target,detail,created) VALUES(?,?,?,?,?)').run(actor,action,target,JSON.stringify(detail),new Date().toISOString());
const seedProducts=JSON.parse(readFileSync('data/products.json'));
const approvedMassImage=seedProducts.find(p=>p.id==='nitro-mass')?.variants.find(v=>v.id==='mass-5kg')?.image;
const approvedWheyImage=seedProducts.find(p=>p.id==='potency-whey')?.image;
const approvedCoffeeImage=seedProducts.find(p=>p.id==='potency-whey')?.variants.find(v=>v.id==='whey-coffee')?.image;
const retiredWheySources=new Set([
 'assets/potency-whey.png',
 'https://unicornproseries.com/wp-content/uploads/2026/05/Potency-Whey-600x501-1.png',
 'https://static.wixstatic.com/media/1ff000_e90a0275d7d54a2faef71492a305f3f6~mv2.png'
]);
const removeOldWheyPhoto=entry=>!retiredWheySources.has(typeof entry==='string'?entry:entry?.src);

const referenceVariants=new Map(seedProducts.flatMap(p=>p.variants.map(v=>[v.id,{...v,productId:p.id}])));
if(!setting('seeded'))tx(()=>{const seed=seedProducts;for(const p of seed){p.id ||= 'product-'+randomUUID();db.prepare('INSERT INTO products VALUES(?,?)').run(p.id,JSON.stringify(p));for(const v of p.variants)db.prepare('INSERT INTO inventory(variant_id,on_hand) VALUES(?,?)').run(v.id,v.stock);}for(const row of db.prepare("SELECT payload FROM orders WHERE status='paid'").all())for(const line of JSON.parse(row.payload).lines)db.prepare('UPDATE inventory SET on_hand=MAX(0,on_hand-?) WHERE variant_id=?').run(line.quantity,line.variantId);set('store',JSON.parse(readFileSync('data/store.json')));set('tax',{enabled:false,approved:false,sellerStateCode:'33',sellerGstin:'',legalName:'',address:'',shippingRateBps:0,invoicePrefix:'MV'});set('seeded',true);});


// Add owner-requested Globe-Tech catalogue entries to persistent stores without
// overwriting existing prices, stock, media or owner edits. Null price means enquiry.
tx(()=>{
 for(const product of seedProducts.filter(p=>p.brand==='Globe-Tech Nutrition')){
  if(db.prepare('SELECT id FROM products WHERE id=?').get(product.id))continue;
  db.prepare('INSERT INTO products VALUES(?,?)').run(product.id,JSON.stringify(product));
  for(const v of product.variants)db.prepare('INSERT OR IGNORE INTO inventory(variant_id,on_hand) VALUES(?,?)').run(v.id,v.stock);
  audit('system','product.add',product.id,{brand:product.brand,pricing:'enquiry'});
 }
});

// Owner-approved ATN product upload, based on the received purchase bill.
// Add only missing products; never overwrite existing product edits or inventory.
if(process.env.NODE_ENV==='production'&&process.env.STAGING_MODE!=='true'&&!setting('atn-catalogue-20261230'))tx(()=>{
 const products=JSON.parse(readFileSync(new URL('./data/atn-products-20261230.json',import.meta.url),'utf8'));
 for(const product of products){
  if(db.prepare('SELECT id FROM products WHERE id=?').get(product.id))continue;
  if(product.variants.some(v=>db.prepare('SELECT 1 FROM inventory WHERE variant_id=?').get(v.id)))continue;
  db.prepare('INSERT INTO products VALUES(?,?)').run(product.id,JSON.stringify(product));
  for(const v of product.variants)db.prepare('INSERT INTO inventory(variant_id,on_hand) VALUES(?,?)').run(v.id,v.stock);
  audit('system','product.add',product.id,{source:'owner-approved ATN catalogue'});
 }
 set('atn-catalogue-20261230',true);
});

// Correct the flavour-neutral description of the two ATN mass gainer listings.
if(process.env.NODE_ENV==='production'&&process.env.STAGING_MODE!=='true'&&!setting('atn-description-20261230'))tx(()=>{
 for(const id of ['international-mass-3kg','international-mass-5kg']){
  const row=db.prepare('SELECT data FROM products WHERE id=?').get(id);
  if(!row)continue;
  const product=JSON.parse(row.data);
  if(product.description!=="Protein and carbohydrate powder in Chocolate flavour. Contains milk and soy; check the pack for allergens and nutritional values.")continue;
  product.description="Protein and carbohydrate powder available in Chocolate and Kesar Rabri flavours. Contains milk and soy; check the selected pack for allergens and nutritional values.";
  db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(product),id);
 }
 set('atn-description-20261230',true);
});

// Supplier website prices are comparison prices, not independently verified printed MRPs.
if(process.env.NODE_ENV==='production'&&process.env.STAGING_MODE!=='true'&&!setting('atn-comparison-prices-20261230'))tx(()=>{
 const refs=JSON.parse(readFileSync(new URL('./data/atn-products-20261230.json',import.meta.url),'utf8'));
 for(const product of refs){
  const row=db.prepare('SELECT data FROM products WHERE id=?').get(product.id);
  if(!row)continue;
  const saved=JSON.parse(row.data);
  let changed=false;
  for(const v of saved.variants){
   const reference=product.variants.find(x=>x.id===v.id);
   if(!reference||!Number.isSafeInteger(reference.referencePricePaise)||v.referencePricePaise!=null)continue;
   v.referencePricePaise=reference.referencePricePaise;
   v.referencePriceSource=reference.referencePriceSource;
   changed=true;
  }
  if(changed)db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(saved),saved.id);
 }
 set('atn-comparison-prices-20261230',true);
});

// Promo packs are separate enquiry SKUs; never allocate physical stock automatically.
if(process.env.MVN_PRODUCTION_LAUNCH==='true'&&process.env.NODE_ENV==='production'&&process.env.STAGING_MODE!=='true'&&Date.now()<Date.parse('2027-01-01T00:00:00+05:30'))tx(()=>{
 for(const product of JSON.parse(readFileSync(new URL('./deploy/seasonal-products-20261214.json',import.meta.url),'utf8'))){
  if(db.prepare('SELECT id FROM products WHERE id=?').get(product.id))continue;
  if(product.variants.some(v=>db.prepare('SELECT 1 FROM inventory WHERE variant_id=?').get(v.id)))continue;
  db.prepare('INSERT INTO products VALUES(?,?)').run(product.id,JSON.stringify(product));
  for(const v of product.variants)db.prepare('INSERT INTO inventory(variant_id,on_hand) VALUES(?,NULL)').run(v.id);
  audit('system','product.add',product.id,{source:'owner-approved-seasonal-catalogue',stock:'pending confirmation'});
 }
});

// Owner-approved Globe-Tech retail prices, MRPs and opening quantities for the
// five variants shown on the supplier document. Preserve images and descriptions.
if(!setting('globtech-pricing-stock-dec2026'))tx(()=>{
 const amounts={
  'globtech-force-pineapple':{pricePaise:349900,mrpPaise:419900,gym:245000,wholesale:220000},
  'globtech-force-berry':{pricePaise:349900,mrpPaise:419900,gym:245000,wholesale:220000},
  'globtech-crea-pump-pineapple':{pricePaise:249900,mrpPaise:299900,gym:210000,wholesale:190000},
  'globtech-amino-guava':{pricePaise:329900,mrpPaise:399900,gym:225000,wholesale:205000},
  'globtech-creatine-unflavored':{pricePaise:199900,mrpPaise:249900,gym:180000,wholesale:165000}
 };
 for(const [variantId,price] of Object.entries(amounts)){
  const row=db.prepare('SELECT id,data FROM products WHERE data LIKE ?').get(`%${variantId}%`);
  if(!row)continue;
  const product=JSON.parse(row.data),variant=product.variants?.find(v=>v.id===variantId);
  if(!variant)continue;
  variant.pricePaise=price.pricePaise;variant.mrpPaise=price.mrpPaise;
  variant.prices={...(variant.prices||{}),gym:price.gym,wholesale:price.wholesale};
  db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(product),row.id);
  db.prepare('INSERT INTO inventory(variant_id,on_hand,version) VALUES(?,NULL,0) ON CONFLICT(variant_id) DO UPDATE SET on_hand=NULL,version=inventory.version+1').run(variantId);
 }
 audit('system','globtech.pricing-stock.update','globtech',{variants:Object.keys(amounts),quantityEach:null});
 set('globtech-pricing-stock-dec2026',true);
});

// Owner-confirmed Globe-Tech opening stock: 24 units per variant.
if(!setting('globtech-stock-confirmed-dec2026'))tx(()=>{
 const variantIds=[
  'globtech-force-pineapple',
  'globtech-force-berry',
  'globtech-crea-pump-pineapple',
  'globtech-amino-guava',
  'globtech-creatine-unflavored'
 ];
 for(const variantId of variantIds){
  db.prepare('INSERT INTO inventory(variant_id,on_hand,version) VALUES(?,24,0) ON CONFLICT(variant_id) DO UPDATE SET on_hand=24,version=inventory.version+1').run(variantId);
 }
 audit('system','globtech.stock.confirmed','globtech',{variants:variantIds,quantityEach:24,source:'owner-confirmed'});
 set('globtech-stock-confirmed-dec2026',true);
});

// Owner-approved Globe-Tech trainer tier; keep it private to approved trainer accounts.
if(!setting('globtech-trainer-pricing-dec2026'))tx(()=>{
 const prices={'globtech-force-pineapple':235000,'globtech-force-berry':235000,'globtech-crea-pump-pineapple':200000,'globtech-amino-guava':215000,'globtech-creatine-unflavored':175000};
 for(const [variantId,trainer] of Object.entries(prices)){
  const row=db.prepare('SELECT id,data FROM products WHERE data LIKE ?').get(`%${variantId}%`);if(!row)continue;
  const product=JSON.parse(row.data),variant=product.variants?.find(v=>v.id===variantId);if(!variant)continue;
  variant.prices={...(variant.prices||{}),trainer};
  db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(product),row.id);
 }
 audit('system','globtech.trainer-pricing.update','globtech',{variants:Object.keys(prices)});
 set('globtech-trainer-pricing-dec2026',true);
});

// Globe-Tech is available now; replace only launch copy inherited from the original enquiry-only catalogue.
if(!setting('globtech-copy-available-dec2026'))tx(()=>{
 const copy={
  'globtech-creatine':{subtitle:'Creatine Monohydrate 400 g – Unflavored | Globe-Tech Nutrition',description:'Explore Globe-Tech Nutrition Creatine Monohydrate in the 400 g Unflavored pack at Max Volume Nutrition. Check the current selling price and pack details. Confirm stock and delivery with our team before ordering.'},
  'globtech-crea-pump':{subtitle:'Crea Pump 300 g – Pineapple Charge | Globe-Tech Nutrition',description:'Explore Globe-Tech Nutrition Crea Pump in the 300 g Pineapple Charge pack at Max Volume Nutrition. Check the current selling price and pack details. Confirm stock and delivery with our team before ordering.'},
  'globtech-amino':{subtitle:'Amino Lean Edge 300 g – Tropical Guava | Globe-Tech Nutrition',description:'Explore Globe-Tech Nutrition Amino Lean Edge in the 300 g Tropical Guava pack at Max Volume Nutrition. Check the current selling price and pack details. Confirm stock and delivery with our team before ordering.'},
  'globtech-force-1':{subtitle:'Force 1 Pre-Workout 400 g – Pineapple Voltage & Red Fusion Berry | Globe-Tech Nutrition',description:'Explore Globe-Tech Nutrition Force 1 Pre-Workout in 400 g Pineapple Voltage and Red Fusion Berry packs at Max Volume Nutrition. Check the current selling price and pack details. Confirm stock and delivery with our team before ordering.'}
 };
 for(const [id,fields] of Object.entries(copy)){
  const row=db.prepare('SELECT data FROM products WHERE id=?').get(id);if(!row)continue;
  const product=JSON.parse(row.data);if(!/coming soon|announced after launch/i.test(product.description||''))continue;
  product.subtitle=fields.subtitle;product.description=fields.description;
  db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(product),id);
 }
 audit('system','globtech.copy.available','globtech',{products:Object.keys(copy)});
 set('globtech-copy-available-dec2026',true);
});

// Owner-approved November 2026 Whey retail price change. Modify only the two
// unchanged legacy ₹4,999 prices; preserve owner custom prices, trade tiers and stock.
if(!setting('retail-whey-5500-nov2026'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='potency-whey'").get();
 if(row){
  const p=JSON.parse(row.data),changed=[];
  for(const v of p.variants||[])if(['whey-chocolate','whey-coffee'].includes(v.id)&&v.pricePaise===499900){v.pricePaise=550000;changed.push(v.id);}
  if(changed.length){db.prepare("UPDATE products SET data=? WHERE id='potency-whey'").run(JSON.stringify(p));audit('system','retail.price.update','potency-whey',{variantIds:changed,fromPaise:499900,toPaise:550000});}
 }
 set('retail-whey-5500-nov2026',true);
});

// Owner-approved 11 November 2026 Sturdy Pre-Workout retail price and MRP.
// One-time update for the persistent SQLite catalogue; preserve trade tiers, stock and media.
if(!setting('retail-sturdy-pre-1800-mrp2199-nov2026'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='sturdy-pre'").get();
 if(row){
  const p=JSON.parse(row.data),v=p.variants?.find(v=>v.id==='pre-watermelon');
  if(v&&(v.pricePaise!==180000||v.mrpPaise!==219900)){
   const previous={pricePaise:v.pricePaise,mrpPaise:v.mrpPaise??null};
   v.pricePaise=180000;
   v.mrpPaise=219900;
   db.prepare("UPDATE products SET data=? WHERE id='sturdy-pre'").run(JSON.stringify(p));
   audit('system','retail.price.mrp.update','sturdy-pre',{variantId:v.id,previous,pricePaise:180000,mrpPaise:219900});
  }
 }
 set('retail-sturdy-pre-1800-mrp2199-nov2026',true);
});

// Owner-confirmed Nitro Mass bucket MRP: INR 1,316/kg x 5 kg.
if(!setting('retail-mass-5kg-mrp6580-20261124'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='nitro-mass'").get();
 if(row){
  const p=JSON.parse(row.data),v=p.variants?.find(v=>v.id==='mass-5kg');
  if(v&&v.mrpPaise!==658000){
   const previous=v.mrpPaise??null;
   v.mrpPaise=658000;
   db.prepare("UPDATE products SET data=? WHERE id='nitro-mass'").run(JSON.stringify(p));
   audit('system','retail.price.mrp.update','nitro-mass',{variantId:v.id,previousMrpPaise:previous,mrpPaise:658000});
  }
 }
 set('retail-mass-5kg-mrp6580-20261124',true);
});

// The 3 kg MRP duplicated the owner-confirmed 5 kg MRP; remove it pending label verification.
if(!setting('retail-mass-3kg-mrp-pending-label-verification-20261213'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='nitro-mass'").get();
 if(row){
  const p=JSON.parse(row.data),v=p.variants?.find(v=>v.id==='mass-3kg');
  if(v&&Number.isSafeInteger(v.mrpPaise)){
   const previousMrpPaise=v.mrpPaise;
   delete v.mrpPaise;
   db.prepare("UPDATE products SET data=? WHERE id='nitro-mass'").run(JSON.stringify(p));
   audit('system','retail.price.mrp.clear','nitro-mass',{variantId:v.id,previousMrpPaise,reason:'duplicate MRP pending pack-label verification'});
  }
 }
 set('retail-mass-3kg-mrp-pending-label-verification-20261213',true);
});

// Owner-confirmed Nitro Mass 3 kg MRP: INR 4,299.
if(!setting('retail-mass-3kg-mrp4299-20261213'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='nitro-mass'").get();
 if(row){
  const p=JSON.parse(row.data),v=p.variants?.find(v=>v.id==='mass-3kg');
  if(v&&v.mrpPaise!==429900){
   const previousMrpPaise=v.mrpPaise??null;
   v.mrpPaise=429900;
   db.prepare("UPDATE products SET data=? WHERE id='nitro-mass'").run(JSON.stringify(p));
   audit('system','retail.price.mrp.update','nitro-mass',{variantId:v.id,previousMrpPaise,mrpPaise:429900});
  }
 }
 set('retail-mass-3kg-mrp4299-20261213',true);
});

// Owner-approved Christmas retail prices, 13 December 2026. One-time update;
// preserve trade rates, MRP, inventory, customer records and future owner edits.
if(!setting('mvn-retail-christmas-prices-20261213'))tx(()=>{
 const prices={"globtech-crea-pump-pineapple":180000,"globtech-amino-guava":260000,"globtech-force-pineapple":260000,"globtech-force-berry":260000,"musclevite-pack":40000};
 for(const row of db.prepare('SELECT id,data FROM products').all()){
  const p=JSON.parse(row.data),updated=[];
  for(const v of p.variants||[])if(Object.hasOwn(prices,v.id)&&v.pricePaise!==prices[v.id]){
   updated.push({variantId:v.id,previousPricePaise:v.pricePaise,pricePaise:prices[v.id]});
   v.pricePaise=prices[v.id];
  }
  if(updated.length){db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(p),row.id);audit('system','retail.price.update',row.id,{updated,reason:'owner-approved Christmas retail prices'});}
 }
 set('mvn-retail-christmas-prices-20261213',true);
});

// Owner-approved Christmas 3 kg Nitro Mass offer, with the confirmed printed MRP.
if(!setting('mvn-nitro-3kg-christmas-2100-20261213'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='nitro-mass'").get();
 if(row){
  const p=JSON.parse(row.data),v=p.variants?.find(v=>v.id==='mass-3kg');
  if(v&&(v.pricePaise!==210000||v.mrpPaise!==429900)){
   const previous={pricePaise:v.pricePaise,mrpPaise:v.mrpPaise??null};
   v.pricePaise=210000;v.mrpPaise=429900;
   db.prepare("UPDATE products SET data=? WHERE id='nitro-mass'").run(JSON.stringify(p));
   audit('system','retail.price.mrp.update','nitro-mass',{variantId:v.id,previous,pricePaise:210000,mrpPaise:429900,reason:'Christmas combo'});
  }
 }
 set('mvn-nitro-3kg-christmas-2100-20261213',true);
});

// Apply the new retail price once, including existing stores with a saved price.
if(!setting('mvn-whey-4600-20261219'))tx(()=>{
 for(const id of ['potency-whey','xmas26-whey']){
  const row=db.prepare('SELECT data FROM products WHERE id=?').get(id);
  if(!row)continue;
  const product=JSON.parse(row.data),updated=[];
  for(const variant of product.variants||[]){
   if(!['whey-coffee','whey-chocolate','xmas26-whey-coffee-combo'].includes(variant.id))continue;
   if(![490000,499900,550000].includes(variant.pricePaise))continue;
   updated.push({variantId:variant.id,previousPricePaise:variant.pricePaise,pricePaise:460000});
   variant.pricePaise=460000;
  }
  if(updated.length){
   db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(product),id);
   audit('system','retail.price.update',id,{updated});
  }
 }
 set('mvn-whey-4600-20261219',true);
});

// Attach the owner's actual Watermelon pack photos to existing Render SQLite stores.
// Only replace absent or retired placeholder media; do not touch prices, quantities or custom photos.
if(!setting('sturdy-watermelon-photos-20261112'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='sturdy-pre'").get();
 if(row){
  const p=JSON.parse(row.data),v=p.variants?.find(v=>v.id==='pre-watermelon');
  const front='assets/sturdy-watermelon-front.webp',back='assets/sturdy-watermelon-back.webp';
  const stale='assets/sturdy-pre-workout.png';
  let changed=false;
  if(v){
   if(!p.image||p.image===stale){p.image=front;changed=true;}
   if(!v.image||v.image===stale){v.image=front;changed=true;}
   if(!Array.isArray(v.images)||!v.images.length||v.images.every(x=>(typeof x==='string'?x:x?.src)===stale)){
    v.images=[
     {src:front,label:'Front of tub',alt:'Sturdy Pre-Workout Watermelon 250 g front tub'},
     {src:back,label:'Original back label',alt:'Original Sturdy Watermelon 250 g supplement facts and warnings'}
    ];
    changed=true;
   }
  }
  if(changed){
   db.prepare("UPDATE products SET data=? WHERE id='sturdy-pre'").run(JSON.stringify(p));
   audit('system','product.media.update','sturdy-pre',{variantId:'pre-watermelon',front,back});
  }
 }
 set('sturdy-watermelon-photos-20261112',true);
});

// Add the verified Musclevite bottle to existing catalogues without changing stock or prices.
tx(()=>{
 const key='musclevite-60-tablet-photos';
 if(setting(key))return;
 const row=db.prepare("SELECT data FROM products WHERE id='musclevite'").get();
 const product=row&&JSON.parse(row.data);
 const variant=product?.variants.find(v=>v.id==='musclevite-pack');
 if(!variant)return;
 const reference=referenceVariants.get(variant.id);
 const description=seedProducts.find(p=>p.id==='musclevite').description;
 let changed=false;
 if(!product.image){product.image=reference.image;changed=true;}
 if(!variant.image){variant.image=reference.image;changed=true;}
 if(!variant.images?.length){variant.images=reference.images;changed=true;}
 if(['Pack details to confirm','Multivitamin · 1 pack'].includes(variant.label)){
  variant.label=reference.label;
  changed=true;
 }
 if(product.description==='Unicorn Pro Series multivitamin. Confirm pack count, ingredients and availability with the store.'){
  product.description=description;
  changed=true;
 }
 if(changed){
  db.prepare("UPDATE products SET data=? WHERE id='musclevite'").run(JSON.stringify(product));
  audit('system','product.media.update','musclevite',{variantId:variant.id});
 }
 set(key,true);
});

// Move existing Musclevite catalogues to fresh URLs for the updated bottle photos.
tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='musclevite'").get();
 if(!row)return;
 const product=JSON.parse(row.data);
 const variant=product.variants.find(v=>v.id==='musclevite-pack');
 if(!variant)return;
 const replacements=new Map([
  ['assets/musclevite-front.webp','assets/musclevite-front-20261116.webp'],
  ['assets/musclevite-facts.webp','assets/musclevite-facts-20261116.webp']
 ]);
 let changed=false;
 function updateImage(target,field){
  const replacement=replacements.get(target[field]);
  if(!replacement)return;
  target[field]=replacement;
  changed=true;
 }
 for(const entry of [product,variant]){
  updateImage(entry,'image');
  for(const photo of entry.images||[])updateImage(photo,'src');
 }
 if(changed)db.prepare("UPDATE products SET data=? WHERE id='musclevite'").run(JSON.stringify(product));
});

// Owner confirmed Unicorn Pro Creatine is 100 g only. Retire stale 250 g entries
// without carrying their inventory counts or old order references to the new SKUs.
const creatine100Photo='assets/mvn-owner-pro-creatine-blueberry-100g.png';
const creatine100Description='Unicorn Pro Series Pro Creatine in 100 g packs. Choose Blueberry or Cranberry. Read the exact pack label for ingredients and directions.';
const creatine100Ids=['creatine-blueberry-100g','creatine-cranberry-100g'];
const obsoleteCreatineMedia=new Set(['assets/mvn-creatine-blueberry-official-250g.webp','assets/pro-creatine.png','assets/pro-creatine-card.webp','assets/mvn-hero-creatine-cutout.png','assets/mvn-hero-creatine-cutout-card.webp','assets/mvn-orange-creatine-20261117.webp','assets/mvn-orange-creatine-20261117-compact.webp','assets/unicorn-creatine-stock-photo.webp','assets/unicorn-creatine-flavour-lineup.jpg','assets/unicorn-pro-creatine-blueberry-promo.png']);
const isOldCreatineMedia=src=>obsoleteCreatineMedia.has(String(src||'').replace(/^\//,'').split('?')[0]);
if(!setting('unicorn-creatine-100g-20261221'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='pro-creatine'").get();
 if(!row)return;
 const p=JSON.parse(row.data),seed=seedProducts.find(x=>x.id==='pro-creatine');
 const previous=p.variants||[],newVariants=creatine100Ids.map(id=>{
  const approved=seed?.variants.find(v=>v.id===id);
  if(!approved)throw Error('Required approved 100 g creatine seed missing.');
  const existing=previous.find(v=>v.id===id);
  const legacy=previous.find(v=>v.id===id.replace(/-100g$/,''));
  // Keep an existing owner-approved selling price/tier rates; don't transfer a
  // 250 g MRP, media, or stock. Old orders and their old inventory rows survive.
  const v=existing?{...existing}:{...approved,pricePaise:legacy?.pricePaise??approved.pricePaise,prices:legacy?.prices??approved.prices,stock:null};
  v.label=approved.label;
  if(!existing){delete v.mrpPaise;delete v.images;v.image=approved.image;}
  if(!v.image||isOldCreatineMedia(v.image))v.image=id===creatine100Ids[0]?creatine100Photo:null;
  if(Array.isArray(v.images))v.images=v.images.filter(x=>!isOldCreatineMedia(x.src));
  db.prepare('INSERT OR IGNORE INTO inventory(variant_id,on_hand) VALUES(?,NULL)').run(id);
  return v;
 });
 p.description=creatine100Description;p.image=null;delete p.images;p.variants=newVariants;
 db.prepare("UPDATE products SET data=? WHERE id='pro-creatine'").run(JSON.stringify(p));
 audit('system','catalogue.pack.correct','pro-creatine',{newVariants:creatine100Ids,retiredVariants:previous.filter(v=>!creatine100Ids.includes(v.id)).map(v=>v.id),stock:'confirm quantity'});
 set('unicorn-creatine-100g-20261221',true);
});
// Apply the owner's December 21 retail and gift correction once. Do not alter
// inventory, trade tiers, historical order payloads or other prices.
if(!setting('mvn-approved-retail-gifts-20261221'))tx(()=>{
 const row=db.prepare("SELECT data FROM products WHERE id='pro-creatine'").get();
 if(row){
  const p=JSON.parse(row.data);
  for(const v of p.variants)if(creatine100Ids.includes(v.id)){v.pricePaise=44900;delete v.mrpPaise;}
  db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(p),'pro-creatine');
 }
 for(const approved of JSON.parse(readFileSync(new URL('./deploy/seasonal-products-20261214.json',import.meta.url),'utf8'))){
  const row=db.prepare('SELECT data FROM products WHERE id=?').get(approved.id);if(!row)continue;
  const p=JSON.parse(row.data);
  for(const v of p.variants){const newVariant=approved.variants.find(x=>x.id===v.id);if(!newVariant)continue;
   v.label=newVariant.label;v.gifts=newVariant.gifts;
   if(v.id==='xmas26-whey-coffee-combo'){v.image=newVariant.image;p.image=approved.image;}
  }
  db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(p),p.id);
 }
 audit('system','catalogue.retail-gifts.correct','retail',{creatinePricePaise:44900,inventory:'unchanged'});
 set('mvn-approved-retail-gifts-20261221',true);
});
// Recover only free gift metadata accidentally lost by older product edits.
if(!setting('restore-missing-seasonal-gifts-20261227'))tx(()=>{
 let count=0;
 for(const approved of JSON.parse(readFileSync(new URL('./deploy/seasonal-products-20261214.json',import.meta.url),'utf8'))){
  const row=db.prepare('SELECT data FROM products WHERE id=?').get(approved.id);if(!row)continue;
  const p=JSON.parse(row.data);if(!restoreMissingSeasonalGifts(p,approved))continue;
  db.prepare('UPDATE products SET data=? WHERE id=?').run(JSON.stringify(p),p.id);count++;
 }
 audit('system','catalogue.gifts.restore','retail',{products:count});
 set('restore-missing-seasonal-gifts-20261227',true);
});
// Update saved carousel art without wiping owner layout/other settings.
if(!setting('creatine-100g-carousel-20261221'))tx(()=>{
 for(const key of ['homepageCarouselPublishedV1','homepageCarouselDraftV1']){
  const config=setting(key);if(!config||!Array.isArray(config.slides))continue;
  let changed=false;for(const slide of config.slides){
   for(const img of slide.images||[]){if(isOldCreatineMedia(img.src)){img.src=creatine100Photo;img.alt='Unicorn Pro Series Pro Creatine Blueberry 100 g';img.format='official';changed=true;}}
  }
  if(changed)set(key,config);
 }
 set('creatine-100g-carousel-20261221',true);
});
function reserved(){const amounts=new Map();for(const row of db.prepare("SELECT payload FROM orders WHERE status IN ('preparing','pending','provider_review')").all())for(const l of orderInventoryLines(JSON.parse(row.payload)))amounts.set(l.variantId,(amounts.get(l.variantId)||0)+l.quantity);return amounts;}
function catalogue(user,admin=false){const held=reserved(),tier=pricingTier(user);const stockOf=id=>{const inv=db.prepare('SELECT on_hand FROM inventory WHERE variant_id=?').get(id);return inv?.on_hand===null?null:Math.max(0,(inv?.on_hand??0)-(held.get(id)||0));};return db.prepare('SELECT data FROM products ORDER BY rowid').all().map(row=>{const p=JSON.parse(row.data);if(p.id==='potency-whey'){if(retiredWheySources.has(p.image))p.image=null;if(Array.isArray(p.images))p.images=p.images.filter(removeOldWheyPhoto);}if(p.id==='potency-whey'&&approvedWheyImage&&p.image==='assets/potency-whey.png')p.image=approvedWheyImage;if(p.id==='nitro-mass'&&approvedMassImage&&(!p.image||p.image==='assets/nitro-mass-5kg.jpg'))p.image=approvedMassImage;if(p.id==='pro-creatine'){if(isOldCreatineMedia(p.image))p.image=null;if(Array.isArray(p.images))p.images=p.images.filter(x=>!isOldCreatineMedia(x.src));p.variants=p.variants.filter(v=>creatine100Ids.includes(v.id));}if(p.id==='sturdy-pre'&&p.image==='assets/sturdy-pre-workout.png')p.image=null;p.brand ||= ['potency-whey','nitro-mass','pro-creatine','sturdy-pre','musclevite'].includes(p.id)?'Unicorn Pro Series':'Brand to confirm';p.variants=p.variants.map(v=>{if(p.id==='potency-whey'){if(retiredWheySources.has(v.image))v={...v,image:null};if(Array.isArray(v.images))v={...v,images:v.images.filter(removeOldWheyPhoto)};}if(p.id==='pro-creatine'){
 if(v.id===creatine100Ids[0]&&(!v.image||isOldCreatineMedia(v.image)))v={...v,image:creatine100Photo};
 if(v.id===creatine100Ids[1]&&isOldCreatineMedia(v.image))v={...v,image:null};
 if(Array.isArray(v.images))v={...v,images:v.images.filter(x=>!isOldCreatineMedia(x.src))};
}

if(p.id==='sturdy-pre'&&v.id==='pre-watermelon'&&v.image==='assets/sturdy-pre-workout.png')v={...v,image:null};const reference=referenceVariants.get(v.id);if(reference?.productId===p.id&&reference.label===v.label&&reference.prices&&!Object.hasOwn(v,'prices'))v={...v,prices:{...reference.prices}};if(p.id==='potency-whey'&&approvedWheyImage&&reference?.productId===p.id&&reference.label===v.label&&v.image==='assets/potency-whey.png')v={...v,image:approvedWheyImage};if(p.id==='potency-whey'&&v.id==='whey-coffee'&&approvedCoffeeImage)v={...v,image:approvedCoffeeImage,images:[{src:approvedCoffeeImage,label:'Coffee flavour — front',alt:'Unicorn Pro Series Potency Whey Coffee 5 lb front pack'}]};if(p.id==='potency-whey'&&v.id==='whey-chocolate'&&v.image===approvedCoffeeImage)v={...v,image:null,images:[]};if(p.id==='nitro-mass'&&v.id==='mass-5kg'&&approvedMassImage&&(!v.image||v.image==='assets/nitro-mass-5kg.jpg'))v={...v,image:approvedMassImage};if(p.id==='nitro-mass'&&v.id==='mass-3kg'&&reference?.productId===p.id){
 // Update the legacy placeholder while preserving explicit owner pricing and custom media.
 if(v.label==='3 kg · Pack to confirm'){
  const legacyPrices=!Object.hasOwn(v,'prices')&&reference.prices?{prices:{...reference.prices}}:{};
  v={...v,...legacyPrices,label:reference.label};
 }
 if(!v.image||v.image===approvedMassImage)v={...v,image:reference.image,images:reference.images};
 }if(!Object.hasOwn(v,'mrpPaise')&&reference?.productId===p.id&&reference.label===v.label&&Number.isSafeInteger(reference.mrpPaise)&&reference.mrpPaise>=Math.max(v.pricePaise||0,...Object.values(v.prices||{})))v={...v,mrpPaise:reference.mrpPaise};const inv=db.prepare('SELECT * FROM inventory WHERE variant_id=?').get(v.id);let price=v.pricePaise;if(!admin&&tier!=='retail')price=v.prices?.[tier]??null;if(!admin&&v.id.startsWith('xmas26-')&&Date.now()>=Date.parse('2027-01-01T00:00:00+05:30'))price=null;const result={...v,pricePaise:price,stock:isStockBundle(v.id)?availableBundleStock(v.id,stockOf):stockOf(v.id)};if(admin)return {...result,onHand:inv?.on_hand,reserved:held.get(v.id)||0,version:inv?.version??0};delete result.prices;return result;});return p;});}
function pricingTier(user){if(!user)return 'retail';const d=db.prepare("SELECT kind FROM dealers WHERE user_id=? AND status='approved'").get(user.id);return d?.kind||'retail';}
function session(req){const raw=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('mvn_session='))?.slice(12);if(!raw)return null;return db.prepare('SELECT u.* FROM users u JOIN sessions s ON u.id=s.user_id WHERE s.token=? AND s.expires>?').get(hash(raw),Date.now())||null;}
function issueSession(user){const token=randomBytes(32).toString('hex');db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),user.id,Date.now()+7*86400000);return token;}
const safeUser=u=>u?{id:u.id,name:u.name,email:u.email,role:u.role,tier:pricingTier(u),dealer:db.prepare('SELECT kind,business,gstin,status FROM dealers WHERE user_id=?').get(u.id)||null}:null;
function publicOrder(row){const p=JSON.parse(row.payload);return {id:row.id,status:row.status,fulfilment:row.fulfilment,created:row.created,totalPaise:p.totalPaise,lines:p.lines,tax:p.tax,customer:p.customer,shipment:db.prepare('SELECT status,data FROM shipments WHERE order_id=?').get(row.id)||null,invoice:db.prepare('SELECT number FROM invoices WHERE order_id=?').get(row.id)?.number||null};}
return {db,tx,setting,set,audit,catalogue,pricingTier,session,issueSession,safeUser,publicOrder};}
export function taxQuote(order,products,customer,config){if(!config.enabled)return {...order,tax:{enabled:false,totalPaise:0}};if(!config.approved||!/^\d{2}[A-Z0-9]{13}$/.test(config.sellerGstin)||!config.legalName||!config.address)fail(400,'GST setup needs approval and seller details.');const destination=stateCode(customer.state);if(!destination)fail(400,'GST place of supply is not configured.');const intra=destination===config.sellerStateCode;let taxTotal=0,cgst=0,sgst=0,igst=0;const split=(amount,rate)=>{const t=Math.round(amount*rate/(10000+rate));const c=intra?Math.floor(t/2):0;return {taxablePaise:amount-t,taxPaise:t,cgstPaise:c,sgstPaise:intra?t-c:0,igstPaise:intra?0:t};};
const lines=order.lines.map(l=>{const p=products.find(p=>p.variants.some(v=>v.id===l.variantId));if(!/^(?:\d{4}|\d{6}|\d{8})$/.test(p.hsn||'')||!Number.isSafeInteger(p.gstRateBps))fail(400,'Product HSN and GST rate must be configured.');const t=split(l.unitPaise*l.quantity,p.gstRateBps);taxTotal+=t.taxPaise;cgst+=t.cgstPaise;sgst+=t.sgstPaise;igst+=t.igstPaise;return {...l,hsn:p.hsn,gstRateBps:p.gstRateBps,...t};});const shipping=split(order.shippingPaise,integer(config.shippingRateBps,0,2800));taxTotal+=shipping.taxPaise;cgst+=shipping.cgstPaise;sgst+=shipping.sgstPaise;igst+=shipping.igstPaise;return {...order,lines,tax:{enabled:true,inclusive:true,placeOfSupply:destination,totalPaise:taxTotal,cgstPaise:cgst,sgstPaise:sgst,igstPaise:igst,shipping,seller:{gstin:config.sellerGstin,name:config.legalName,address:config.address},prefix:config.invoicePrefix}};}
export function stateCode(state){return {'Tamil Nadu':'33','Karnataka':'29','Kerala':'32','Andhra Pradesh':'37','Telangana':'36','Maharashtra':'27','Delhi':'07','Puducherry':'34'}[state];}

