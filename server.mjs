import {orderInventoryLines} from './shared-stock.mjs';
import {approvedTradeCatalogue,quoteTrade,tradePricingConfig,saveTradePricingConfig} from './trade-pricing.mjs';
import {orderMessageReady,startOrderMessageScheduler} from './order-status-messages.mjs';
import {responseSecurity,nonceTemplateScripts} from './security-headers.mjs';
import {meetGreetPosterSource,renderMeetGreetPage} from './event-announcement.mjs';
import {renderManagedWebsite} from './website-management.mjs';
import {videoLimit,videoExists,saveWebsiteVideo,serveWebsiteVideo,removeUnusedWebsiteVideos} from './website-media.mjs';
import './deploy/prepare-product-media.mjs';
import {normalizeImageDensity,normalizeEmbeddedMedia} from './deploy/image-density.mjs';
import {defaultCarousel,validateCarousel,carouselMedia,renderInitialCarousel,optimizeHomeAssets} from './homepage-carousel.mjs';
import {validateHomepageDesign,homepageOrder} from './homepage-design.mjs';
import {validateVisualBuilder,canonicalBuilderPage} from './site-builder.mjs';
import {startLocalBackupScheduler} from './deploy/local-backups.mjs';
import {startDriveBackupScheduler} from './deploy/drive-backup.mjs';
import {backupStatus,verifyDownloadedBackup} from './deploy/backup-status.mjs';
import {listCustomers,customerDetails} from './customer-directory.mjs';
import {initializeOrderAlerts,enqueueOrderAlert,orderAlertReadiness,startOrderAlertScheduler} from './order-alerts.mjs';
import {initializeReviews,reviewRows,verifiedPurchase,reviewSettings,saveReviewSettings,recordReviewPurchase,revokeReviewPurchase,reviewAdminData,moderateReview,googleReviewPanel,reviewHub} from './customer-reviews.mjs';
import {initializeReviewAutomation,reviewAutomationAdmin,saveReviewAutomation,verifyReviewWhatsapp,saveReviewConsent,captureReviewDelivery,enqueueReviewRequests,reviewRequestDetails,stopReviewRequests,receiveReviewWhatsapp,startReviewRequestScheduler} from './review-automation.mjs';
import http from 'node:http';
import {validateCampaign,activeCampaigns,campaignQuote} from './promotions.mjs';
import {validateUpdate,activeUpdates,updateConfig,initializeUpdates,whatsappUpdateReadiness,validUpdateSignature,receiveWhatsappUpdates} from './store-updates.mjs';
import {initializeOwnerDesk,recordOwnerEntry} from './owner-desk.mjs';
import {initializeOwnerWork,saveOwnerWork,listOwnerWork,decideOwnerWork,workContext} from './owner-work.mjs';
import {initializeLeadInbox,saveLead,listLeads,updateLead,saveTradeOrder,listTradeOrders,trackLeadOrder} from './lead-inbox.mjs';
import {deliverPrivyrLead} from './privyr-webhook.mjs';
import {evaluateLaunch} from './deploy/launch-readiness.mjs';
import {applySellerRegistrationDraft} from './seller-registration.mjs';
import {preservePackGifts} from './pack-gifts.mjs';
import {getShoppingProfile,saveShoppingProfile,clearShoppingProfile,shoppingFollowUp} from './shopping-journey.mjs';
import {initializeMarketing,marketingReadiness,enqueueMarketing,startMarketingScheduler,verifyUnsubscribe} from './marketing-automation.mjs';
import {stagingGate} from './staging.mjs';
import {PRODUCT_PAGE_IDS,buildProductFragments} from './product-seo.mjs';
import {publicPacks, catalogueSitemap, productDocument} from './catalogue-seo.mjs';
const allowStaging=stagingGate();
import {isIP} from 'node:net';
import {readFileSync,realpathSync,existsSync,statSync,readdirSync} from 'node:fs';
import {brotliCompressSync,gzipSync,constants as zlibConstants} from 'node:zlib';
import {resolve,extname,sep,posix} from 'node:path';
import {randomUUID,randomBytes,timingSafeEqual} from 'node:crypto';
import {signatureMatches,quote,customerValid} from './lib.mjs';
import {openCommerce,Problem,fail,hash,clean,integer,email,passwordHash,passwordMatches,taxQuote,stateCode} from './commerce.mjs';
import {razor,shippingReady,shiprocketClient,shipmentPayload} from './integrations.mjs';
import {probeShiprocketConnection} from './shiprocket-probe.mjs';
import {createAccountRecovery} from './account-recovery.mjs';
import {createPaymentPilot} from './payment-pilot.mjs';
import {courierChoices} from './courier-preference.mjs';
const origin=process.env.PUBLIC_ORIGIN||'http://localhost:3000',production=process.env.NODE_ENV==='production';
if(production&&(!origin.startsWith('https://')||process.env.PAYMENTS_ENABLED==='true'&&process.env.PAYMENT_MODE==='live'&&process.env.LIVE_PAYMENTS_APPROVED!=='true'))throw Error('Production requires HTTPS and explicit approval for live payments.');
const root=realpathSync(resolve('public')),C=openCommerce(resolve(process.env.DATA_DIR||'runtime')),db=C.db;
if(applySellerRegistrationDraft(C)||C.setting('sellerRegistrationDraftImported'))console.log('Seller GST registration draft recorded; tax activation remains separately controlled by owner settings.');
// Cache a bounded set of precompressed public assets to avoid repeat CPU cost.
const staticCompressionCache=new Map();
// First-run retail campaign configuration; later admin edits and deactivations win.
const campaignSeed=resolve('data/retail-campaigns.json');
if(C.setting('campaigns')===null&&existsSync(campaignSeed)){
 const campaigns=JSON.parse(readFileSync(campaignSeed,'utf8')).map(validateCampaign);
 C.tx(()=>{C.set('campaigns',campaigns);C.audit('system','campaigns.initialize','campaigns',{count:campaigns.length});});
}
initializeMarketing(C);
initializeUpdates(C);
initializeOwnerDesk(C);
initializeOwnerWork(C);
initializeLeadInbox(C);
initializeOrderAlerts(C);
initializeReviews(C);
initializeReviewAutomation(C);
db.exec('CREATE TABLE IF NOT EXISTS homepage_images (path TEXT PRIMARY KEY, type TEXT NOT NULL, content BLOB NOT NULL)');
const websiteVideos=resolve(process.env.DATA_DIR||'runtime','website-videos');
const previousStoreOrigin='https://max-volume-nutrition-preview.onrender.com';
const officialStoreOrigin='https://maxvolumenutriton.shop';
const publicLaunchAt=Date.parse('2026-11-08T11:00:00+05:30');
const publicLaunchHost=new URL(previousStoreOrigin).host;
const launchStorePages=new Set(['/','/index.html','/mobile-app.html','/account.html','/wholesale-account.html','/dealer.html']);
function canonicalStoreOrigin(){
  const configured=process.env.STORE_PUBLIC_URL;
  if(!configured)return officialStoreOrigin;
  let parsed;
  try{parsed=new URL(configured)}catch{throw Error('STORE_PUBLIC_URL must be a valid HTTPS origin.')}
  if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash||!parsed.hostname||parsed.port)
    throw Error('STORE_PUBLIC_URL must be a bare HTTPS domain without path, query, port or credentials.');
  return parsed.origin;
}
const storePublicUrl=canonicalStoreOrigin();
const enabled=()=>{const s=C.setting('store');const key=process.env.RAZORPAY_KEY_ID||'';return process.env.STAGING_MODE!=='true'&&process.env.PAYMENTS_ENABLED==='true'&&process.env.POLICIES_APPROVED==='true'&&process.env.RAZORPAY_TESTED==='true'&&(process.env.PAYMENT_MODE==='live'?process.env.LIVE_PAYMENTS_APPROVED==='true'&&key.startsWith('rzp_live_'):key.startsWith('rzp_test_'))&&!!s.address&&!!s.supportEmail&&!!process.env.RAZORPAY_KEY_SECRET&&!!process.env.RAZORPAY_WEBHOOK_SECRET&&Number.isSafeInteger(s.shippingPaise);};
const ship=shiprocketClient();
const accountRecovery=createAccountRecovery({db,tx:C.tx,audit:C.audit,fail,origin:storePublicUrl});
const paymentPilot=createPaymentPilot({db,razor,fail,signatureMatches,origin});
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
const limits=new Map();function rate(key,max){const now=Date.now();if(limits.size>10000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);let v=limits.get(key);if(!v||v.until<now){v={count:0,until:now+60000};limits.set(key,v);}return ++v.count<=max;}
async function body(req,max=65536){const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>max)fail(413,'Request too large.');chunks.push(chunk);}return Buffer.concat(chunks).toString('utf8');}
const cookie=(res,token)=>res.setHeader('Set-Cookie',`mvn_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${token?604800:0}${production||origin.startsWith('https:')?'; Secure':''}`);
const requireUser=user=>user||fail(401,'Please sign in.');

function businessPhone(value){
 const valueText=clean(value,25).replace(/[\s()+.-]/g,'');
 const digits=valueText.startsWith('91')&&valueText.length===12?valueText.slice(2):valueText;
 if(!/^[6-9]\d{9}$/.test(digits))fail(400,'Enter a valid 10-digit Indian mobile number.');
 return '91'+digits;
}
function businessDetails(b){
 const kind=String(b.kind||'');
 if(!['gym','wholesale','trainer'].includes(kind))fail(400,'Choose a gym/studio, trainer/coach, or supplement retailer.');
 const business=clean(b.business,200),phone=businessPhone(b.phone),city=clean(b.city,100),address=clean(b.address,350);
 const pincode=clean(b.pincode,6);
 if(!/^[1-9]\d{5}$/.test(pincode))fail(400,'Enter a valid six-digit PIN code.');
 const gstin=typeof b.gstin==='string'?b.gstin.trim().toUpperCase():'';
 if(!/^\d{2}[A-Z0-9]{13}$/.test(gstin))fail(400,'Enter the business GSTIN for trade verification.');
 const validBrands=['Unicorn Pro Series','Globe-Tech Nutrition'];
 const brands=Array.isArray(b.brands)?[...new Set(b.brands)]:[];
 if(!brands.length||brands.some(brand=>!validBrands.includes(brand)))fail(400,'Choose Unicorn Pro Series, Globe-Tech Nutrition, or both.');
 return {kind,business,phone,city,address,pincode,gstin,brands};
}

const admin=user=>{if(requireUser(user).role!=='admin')fail(403,'Administrator access required.');return user;};
const accessible=(row,user,token)=>row&&(user?.role==='admin'||row.user_id&&row.user_id===user?.id||typeof token==='string'&&row.token===token);
function invoice(row,p){if(!p.tax?.enabled)return;const local=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));const year=Number(local.year),start=Number(local.month)>=4?year:year-1;const fy=String(start).slice(-2)+String(start+1).slice(-2);const key='invoice-'+fy;db.prepare('INSERT INTO counters VALUES(?,1) ON CONFLICT(key) DO UPDATE SET value=value+1').run(key);const n=db.prepare('SELECT value FROM counters WHERE key=?').get(key).value;const number=`${p.tax.prefix}/${fy}/${String(n).padStart(6,'0')}`;if(number.length>16)fail(400,'Invoice number exceeds configured limit.');db.prepare('INSERT INTO invoices VALUES(?,?,?)').run(row.id,number,JSON.stringify({number,date:new Date().toISOString(),orderId:row.id,...p}));}
function fulfil(row,payment){return C.tx(()=>{row=db.prepare('SELECT * FROM orders WHERE id=?').get(row.id);const p=JSON.parse(row.payload);if(payment.order_id!==row.provider_id||payment.amount!==p.totalPaise||payment.currency!=='INR'||payment.status!=='captured'||!/^pay_[A-Za-z0-9]+$/.test(payment.id||''))fail(400,'Payment is not captured and verified. Contact support.');if(row.status==='paid'){if(row.payment_id!==payment.id)fail(409,'Payment reference conflict.');return C.publicOrder(row);}if(!['preparing','pending','provider_review'].includes(row.status))fail(409,'Payment requires administrator reconciliation.');for(const line of orderInventoryLines(p)){const result=db.prepare('UPDATE inventory SET on_hand=on_hand-?,version=version+1 WHERE variant_id=? AND on_hand>=?').run(line.quantity,line.variantId,line.quantity);if(result.changes!==1)fail(409,'Inventory reconciliation required.');}db.prepare("UPDATE orders SET status='paid',payment_id=? WHERE id=?").run(payment.id,row.id);invoice(row,p);C.audit('provider','payment.captured',row.id);return C.publicOrder(db.prepare('SELECT * FROM orders WHERE id=?').get(row.id));});}
function checkoutResponse(row){const p=JSON.parse(row.payload);if(row.status==='paid')fail(409,'This order is already paid. View your order history.');if(!row.provider_id)fail(409,'Payment creation needs reconciliation. Do not create another order.');if(row.status!=='pending')fail(409,'This checkout is no longer payable.');return {id:row.id,token:row.token,key:process.env.RAZORPAY_KEY_ID,providerOrderId:row.provider_id,amount:p.totalPaise,currency:'INR'};}
const server=http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');const scriptNonce=responseSecurity(res,{production});
try{if(!await allowStaging(req,res))return;const u=new URL(req.url,'http://localhost');

if(u.pathname==='/healthz')return json(res,200,{ok:true});
if(production&&u.pathname==='/index.html'&&['GET','HEAD'].includes(req.method)){
 res.writeHead(301,{'Location':'/'+u.search});
 return res.end();
}
// Provide a conventional root favicon fallback for browsers and crawlers.
if(u.pathname==='/favicon.ico'&&['GET','HEAD'].includes(req.method)){
 res.writeHead(302,{'Location':'/icons/app-192.png'});
 return res.end();
}
// The mobile web app uses the same retail, account and checkout backend.
if(posix.normalize(decodeURIComponent(u.pathname))==='/mobile-app.html')res.setHeader('X-Robots-Tag','noindex, follow');
if(u.pathname==='/owner-preview'&&['GET','HEAD'].includes(req.method)){
  // Private, no-login owner viewing uses a 256-bit environment-only bearer link.
  // The public site and its launch countdown are not changed.
  const previewUser=C.session(req);
  const supplied=u.searchParams.get('key')||'';
  const configured=process.env.OWNER_REVIEW_TOKEN||'';
  const validToken=/^[a-f0-9]{64}$/.test(supplied)&&/^[a-f0-9]{64}$/.test(configured)&&
    timingSafeEqual(Buffer.from(supplied,'hex'),Buffer.from(configured,'hex'));
  if(!validToken&&previewUser?.role!=='admin')fail(403,'Private review link required.');
  const reviewSuffix=validToken?'&key='+encodeURIComponent(supplied):'';
  const view=u.searchParams.get('view')==='app'?'app':u.searchParams.get('view')==='mobile'?'mobile':'desktop';
  const page=u.searchParams.get('page')|| (view==='app'?'mobile-app.html':'index.html');
  const allowed=new Set(['index.html','mobile-app.html','account.html','wholesale-account.html','dealer.html','support.html','admin.html']);
  if(!allowed.has(page))fail(404,'Preview page not found.');
  let html=readFileSync(resolve(root,page),'utf8');
  html=html.replace(/<script>if\(Date\.now\(\)<Date\.parse\('2026-11-08T05:30:00\.000Z'\)\)document\.documentElement\.classList\.add\('mvn-prelaunch-pending'\)<\/script>/g,'')
    .replace(/<script src="\/launch-bootstrap\.js"><\/script>/g,'')
    .replace(/<script src="\/launch-countdown\.js" defer><\/script>/g,'')
    .replace(/<link rel="stylesheet" href="\/launch-countdown\.css">/g,'');
  const previewStyles='<base href="/"><meta name="robots" content="noindex,nofollow"><style>html.mvn-prelaunch-pending body{overflow:auto!important}body>.mvn-opening-countdown{display:none!important}.mvn-owner-preview-nav{position:sticky;top:0;z-index:2147483630;display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;padding:12px;background:#141414;color:#fff;font:600 13px system-ui;box-shadow:0 2px 12px #0005}.mvn-owner-preview-nav a{color:#fff;text-decoration:none;border:1px solid #777;padding:7px 11px;border-radius:5px}.mvn-owner-preview-nav a[aria-current]{background:#fff;color:#111}.app-store .app-install-gate{display:none!important}body.app-store .native-app-header,body.app-store .native-app-search,body.app-store .app-welcome,body.app-store main,body.app-store .app-bottom-nav{display:revert}</style>';
  html=nonceTemplateScripts(html.replace('</head>',previewStyles+'</head>'),scriptNonce);
  const nav=`<nav class="mvn-owner-preview-nav" aria-label="Private owner review"><span>OWNER REVIEW · NOT PUBLIC</span><a href="/owner-preview?view=desktop${reviewSuffix}">Desktop site</a><a href="/owner-preview?view=mobile${reviewSuffix}">Mobile site</a><a href="/owner-preview?view=app${reviewSuffix}">Mobile app</a><a href="/admin.html">Admin</a></nav>`;
  html=html.replace(/<body([^>]*)>/i,(tag)=>tag.slice(0,-1)+' data-mvn-owner-preview="true">'+nav);
  html=html.replace('</body>',`<script nonce="${scriptNonce}" src="/owner-preview.js" defer></script></body>`);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'});
  return res.end(req.method==='HEAD'?undefined:html);
}
const onPublicLaunchService=origin===previousStoreOrigin||
  (process.env.RENDER_EXTERNAL_URL===previousStoreOrigin&&req.headers.host===publicLaunchHost);
const launchRemaining=onPublicLaunchService?publicLaunchAt-Date.now():0;
if(launchRemaining>0){
  const launchPath=posix.normalize(decodeURIComponent(u.pathname));
  if(['GET','HEAD'].includes(req.method)&&launchStorePages.has(launchPath)){
    const countdown=readFileSync(resolve(root,'scan.html'),'utf8')
      .replace('<html lang="en">','<html lang="en" class="mvn-prelaunch-pending">')
      .replace('<script type="module" src="/scan-codes.js"></script>','')
      .replace(/<body[\s\S]*<\/body>/,`<body class="mvn-qr-page" data-store-launch-ms="${launchRemaining}"><noscript>Max Volume Nutrition opens at 11:00 AM IST. Refresh this page at opening time.</noscript></body>`);
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':'noindex, follow'});
    return res.end(req.method==='HEAD'?undefined:nonceTemplateScripts(countdown,scriptNonce));
  }
  if(req.method==='POST'&&['/api/checkout','/api/enquiries','/api/dealer/orders'].includes(launchPath)){
    res.setHeader('Retry-After',String(Math.ceil(launchRemaining/1000)));
    return json(res,503,{error:'The store opens at 11:00 AM IST.'});
  }
}
if(u.pathname==='/assets/website-management/john-lucas.webp'&&['GET','HEAD'].includes(req.method)){
 const poster=meetGreetPosterSource(readFileSync(resolve(root,'john-lucas-meet-greet.html'),'utf8'));
 if(!poster)fail(404,'Photo not found.');
 const bytes=Buffer.from(poster.split(',')[1],'base64');
 res.writeHead(200,{'Content-Type':'image/webp','Content-Length':bytes.length,'Cache-Control':'public, max-age=86400'});return res.end(req.method==='HEAD'?undefined:bytes);
}
if(/^\/assets\/website-videos\/[a-f0-9]{64}\.mp4$/.test(u.pathname)&&['GET','HEAD'].includes(req.method)){
 if(!serveWebsiteVideo(req,res,websiteVideos,u.pathname.slice(1)))fail(404,'Video not found.');return;
}
if(/^\/assets\/homepage\/[a-f0-9]{64}\.(?:png|jpg|webp)$/.test(u.pathname)&&['GET','HEAD'].includes(req.method)){
 const image=db.prepare('SELECT type,content FROM homepage_images WHERE path=?').get(u.pathname.slice(1));
 if(!image)fail(404,'Image not found.');
 res.writeHead(200,{'Content-Type':image.type,'Cache-Control':'public, max-age=31536000, immutable'});
 // Original upload URLs are content-addressed and immutable. DPI is a distinct
 // delivery variant so owner downloads still match the stored original hash.
 return res.end(req.method==='HEAD'?undefined:(u.searchParams.get('dpi')==='300'&&process.env.STAGING_MODE!=='true'?normalizeImageDensity(image.content):image.content));
}
if(u.searchParams.get('visual_builder')==='1'){
 if(!canonicalBuilderPage(u.pathname))fail(404,'This page is not supported in the visual builder.');
 admin(C.session(req));
 res.setHeader('X-Frame-Options','SAMEORIGIN');
 res.setHeader('Content-Security-Policy',String(res.getHeader('Content-Security-Policy')).replace("frame-ancestors 'none'","frame-ancestors 'self'"));
 res.setHeader('X-Robots-Tag','noindex,nofollow,noarchive');
}
if(['/', '/index.html'].includes(u.pathname)&&u.searchParams.get('carousel_preview')==='1'){admin(C.session(req));res.setHeader('X-Robots-Tag','noindex,nofollow,noarchive');}
if(['/', '/index.html'].includes(u.pathname)&&u.searchParams.get('homepage_editor')==='1'){
 admin(C.session(req));
 res.setHeader('X-Frame-Options','SAMEORIGIN');
 res.setHeader('Content-Security-Policy',String(res.getHeader('Content-Security-Policy')).replace("frame-ancestors 'none'","frame-ancestors 'self'"));
 res.setHeader('X-Robots-Tag','noindex,nofollow');
}
if(/^\/assets\/updates\/[a-z0-9-]+\.jpg$/.test(u.pathname)&&['GET','HEAD'].includes(req.method)){
 const image=db.prepare('SELECT content FROM store_update_images WHERE path=?').get(u.pathname.slice(1));if(!image)fail(404,'Image not found.');res.writeHead(200,{'Content-Type':'image/jpeg'});return res.end(req.method==='HEAD'?undefined:normalizeImageDensity(image.content));
}
if(u.pathname.startsWith('/api/')){
const forwarded=String(req.headers['x-forwarded-for']||'').split(',').at(-1).trim();const ip=process.env.TRUST_PROXY==='true'&&isIP(forwarded)?forwarded:req.socket.remoteAddress;if(!rate('general:'+ip,240))fail(429,'Please try again in a minute.');if(['POST','DELETE'].includes(req.method)&&!['/api/webhook','/api/marketing/unsubscribe','/api/whatsapp/store-updates','/api/reviews/whatsapp-webhook'].includes(u.pathname)&&req.headers.origin!==origin)fail(403,'Request origin not allowed.');const user=C.session(req),path=u.pathname;
if(path==='/api/reviews/whatsapp-webhook'){
 if(req.method==='GET'){
  if(!process.env.REVIEW_WHATSAPP_VERIFY_TOKEN||u.searchParams.get('hub.mode')!=='subscribe'||u.searchParams.get('hub.verify_token')!==process.env.REVIEW_WHATSAPP_VERIFY_TOKEN||!/^\d{1,100}$/.test(u.searchParams.get('hub.challenge')||''))fail(403,'Invalid webhook verification.');
  res.writeHead(200,{'Content-Type':'text/plain'});return res.end(u.searchParams.get('hub.challenge'));
 }
 if(req.method!=='POST')fail(405,'Method not allowed.');return json(res,200,receiveReviewWhatsapp(C,await body(req),req.headers['x-hub-signature-256']));
}
if(path==='/api/review-request'){
 if(req.method==='GET')return json(res,200,reviewRequestDetails(C,u.searchParams.get('t')).public);
 if(req.method!=='POST')fail(405,'Method not allowed.');const b=JSON.parse(await body(req,2000));return json(res,200,stopReviewRequests(C,b.token,b.action));
}
if(path==='/api/me/review-messages'){
 requireUser(user);const current=db.prepare('SELECT * FROM review_request_consent WHERE user_id=?').get(user.id);
 if(req.method==='GET')return json(res,200,{whatsapp:!!current?.whatsapp,sms:!!current?.sms,contactConfirmed:!!current,phone:current?'••••••'+current.phone.slice(-4):''});
 if(req.method!=='POST')fail(405,'Method not allowed.');
 const b=JSON.parse(await body(req,2000));if(typeof b.whatsapp!=='boolean'||typeof b.sms!=='boolean')fail(400,'Choose review message channels.');
 if(!b.whatsapp&&!b.sms)C.tx(()=>{db.prepare("UPDATE orders SET payload=json_set(payload,'$.reviewRequests',json('{\"whatsapp\":false,\"sms\":false}')) WHERE user_id=? AND json_type(payload,'$.reviewRequests')='object' AND fulfilment<>'delivered'").run(user.id);C.audit(user.id,'reviews.checkout.optout',user.id);});
 if(!current){if(b.whatsapp||b.sms)fail(409,'Choose review requests at checkout.');return json(res,200,{ok:true});}
 return json(res,200,saveReviewConsent(C,user.id,{email:user.email,phone:current.phone,whatsapp:b.whatsapp,sms:b.sms,explicitConsent:b.explicitConsent,evidence:'Customer selected review message channels in their signed-in account.'}));
}
if(path==='/api/store-updates'&&req.method==='GET')return json(res,200,{updates:activeUpdates(updateConfig(C).posts,u.searchParams.get('surface')||'web')});
if(path==='/api/whatsapp/store-updates'){
 if(!whatsappUpdateReadiness().ready)fail(503,'WhatsApp update intake is disconnected.');
 if(req.method==='GET'){
  if(u.searchParams.get('hub.mode')!=='subscribe'||u.searchParams.get('hub.verify_token')!==process.env.WHATSAPP_UPDATES_VERIFY_TOKEN||!/^\d{1,100}$/.test(u.searchParams.get('hub.challenge')||''))fail(403,'Invalid webhook verification.');
  res.writeHead(200,{'Content-Type':'text/plain'});return res.end(u.searchParams.get('hub.challenge'));
 }
 if(req.method!=='POST')fail(405,'Method not allowed.');
 const raw=await body(req);if(!validUpdateSignature(raw,req.headers['x-hub-signature-256'],process.env.WHATSAPP_APP_SECRET))fail(403,'Invalid webhook signature.');
 receiveWhatsappUpdates(C,JSON.parse(raw));return json(res,200,{received:true});
}
if(path==='/api/catalog'&&req.method==='GET'){const s=C.setting('store');return json(res,200,{products:C.catalogue(user),store:{name:s.name,phone:s.phone,currency:s.currency,shippingPaise:s.shippingPaise,serviceStates:s.serviceStates},tier:C.pricingTier(user),paymentReady:!!enabled()});}
if(path==='/api/marketing/unsubscribe'&&req.method==='GET'){res.writeHead(302,{Location:'/unsubscribe.html?token='+encodeURIComponent(u.searchParams.get('token')||'')});res.end();return;}
if(path==='/api/marketing/unsubscribe'&&req.method==='POST'){
 let token;try{token=verifyUnsubscribe(u.searchParams.get('token'),process.env.MARKETING_LINK_SECRET);}catch(error){fail(400,error.message);}
 await body(req);
 C.tx(()=>{const now=new Date().toISOString();db.prepare("UPDATE marketing_preferences SET cadence_days=0,festival_opt_in=0,email_opt_in=0,whatsapp_opt_in=0,phone='',consented_at=NULL,updated_at=? WHERE user_id=? AND consented_at=?").run(now,token.u,token.c);db.prepare("UPDATE marketing_outbox SET status='cancelled' WHERE user_id=? AND consent=? AND status='queued'").run(token.u,token.c);if(!db.prepare('SELECT consented_at FROM marketing_preferences WHERE user_id=?').get(token.u)?.consented_at)clearShoppingProfile(C,token.u);});return json(res,200,{ok:true});
}
if(path==='/api/promotions'&&req.method==='GET')return json(res,200,{campaigns:activeCampaigns(C.setting('campaigns'),u.searchParams.get('surface')||'web')});
if(path==='/api/promotion-quote'&&req.method==='POST'){
 if(C.pricingTier(user)!=='retail')fail(403,'These offers are for retail customers. Wholesale and gym quotations have separate prices and trade schemes.');
 const b=JSON.parse(await body(req));try{return json(res,200,campaignQuote({campaigns:C.setting('campaigns'),products:C.catalogue(null),items:b.items,code:b.code,surface:b.surface}));}catch(error){fail(400,error.message);}
}
if(path==='/api/homepage-carousel'&&req.method==='GET')return json(res,200,{carousel:C.setting('homepageCarouselPublishedV1')||defaultCarousel});
if(path==='/api/retail/catalog'&&req.method==='GET')return json(res,200,{products:C.catalogue(null),tier:'retail',serviceStates:C.setting('store').serviceStates,shippingPaise:C.setting('store').shippingPaise,paymentReady:!!enabled()});
if(path==='/api/dealer/catalog'&&req.method==='GET'){requireUser(user);return json(res,200,{products:approvedTradeCatalogue(C,user),tier:C.pricingTier(user)});}
if(path==='/api/dealer/quote'&&req.method==='POST'){requireUser(user);if(!rate('dealer-quote:'+user.id,60))fail(429,'Please wait before requesting another quote.');const b=JSON.parse(await body(req,10000));return json(res,200,quoteTrade(C,user,b.items));}
if(path==='/api/account-recovery/status'&&req.method==='GET')return json(res,200,accountRecovery.status(user));
if(path.startsWith('/api/account-recovery/')&&req.method==='POST'){
 if(!rate('account-recovery:'+ip,8))fail(429,'Too many requests. Please try again later.');
 const b=JSON.parse(await body(req,4000));
 if(path==='/api/account-recovery/request-verification')return json(res,200,accountRecovery.requestVerification(user));
 if(path==='/api/account-recovery/request-reset'){
  const mail=email(b.email);if(!rate('recovery-email:'+hash(mail),3))fail(429,'Too many requests. Please try again later.');
  return json(res,200,accountRecovery.requestReset(mail));
 }
 if(path==='/api/account-recovery/verify')return json(res,200,accountRecovery.verify(user,b.token));
 if(path==='/api/account-recovery/reset'){
  const result=await accountRecovery.reset(b.token,b.password,passwordHash);
  cookie(res,'');return json(res,200,result);
 }
 fail(404,'Unknown account recovery operation.');
}
if(path==='/api/session'&&req.method==='GET')return json(res,200,{user:C.safeUser(user)});
if(path==='/api/wishlist'){
 requireUser(user);
 const valid=new Set(C.catalogue(user).flatMap(p=>p.variants.map(v=>v.id)));
 if(req.method==='POST'){
  const b=JSON.parse(await body(req));
  if(!Array.isArray(b.ids)||b.ids.length>100||b.ids.some(id=>typeof id!=='string'||!valid.has(id)))fail(400,'Choose valid products for your wishlist.');
  const ids=[...new Set(b.ids)];C.tx(()=>{db.prepare('DELETE FROM user_wishlist WHERE user_id=?').run(user.id);for(const id of ids)db.prepare('INSERT INTO user_wishlist VALUES(?,?,?)').run(user.id,id,new Date().toISOString());});
 }else if(req.method!=='GET')fail(405,'Method not allowed.');
 return json(res,200,{ids:db.prepare('SELECT variant_id FROM user_wishlist WHERE user_id=? ORDER BY created').all(user.id).map(r=>r.variant_id).filter(id=>valid.has(id))});
}
if(path==='/api/reviews'){
 if(req.method==='GET'){
  const productId=u.searchParams.get('productId');if(!db.prepare('SELECT id FROM products WHERE id=?').get(String(productId)))fail(404,'Product not found.');
  const rows=reviewRows(C,productId);
  const reviews=rows.slice(0,100).map(r=>({id:r.id,rating:r.rating,title:r.title,body:r.body,created:r.created,verifiedPurchase:r.verifiedPurchase,author:r.name.trim().split(/\s+/)[0]||'Customer'}));
  const summary=db.prepare("SELECT COUNT(*) count,AVG(rating) average FROM product_reviews WHERE product_id=? AND status='approved'").get(productId);
  const own=user?db.prepare('SELECT id,rating,title,body,status,updated FROM product_reviews WHERE product_id=? AND user_id=?').get(productId,user.id):null;
  return json(res,200,{reviews,count:summary.count,average:summary.average||0,myReview:own?{...own,verifiedPurchase:verifiedPurchase(C,user.id,productId),moderationReason:db.prepare('SELECT reason FROM review_moderation WHERE review_id=?').get(own.id)?.reason||null}:null});
 }
 if(req.method==='DELETE'){requireUser(user);const b=JSON.parse(await body(req));C.tx(()=>{db.prepare('DELETE FROM product_reviews WHERE product_id=? AND user_id=?').run(String(b.productId),user.id);C.audit(user.id,'review.delete',String(b.productId));});return json(res,200,{ok:true});}
 if(req.method!=='POST')fail(405,'Method not allowed.');requireUser(user);if(!rate('review:'+user.id,8))fail(429,'Please wait before updating your review.');
 const b=JSON.parse(await body(req)),productId=clean(b.productId,80),rating=integer(b.rating,1,5),title=clean(b.title,120),text=clean(b.body,3000);
 if(b.experienceConfirmed!==true)fail(400,'Confirm this review is based on your own product experience.');
 if(text.length<20)fail(400,'Please write at least 20 characters.');if(!db.prepare('SELECT id FROM products WHERE id=?').get(productId))fail(404,'Product not found.');
 const now=new Date().toISOString();C.tx(()=>{db.prepare("INSERT INTO product_reviews VALUES(?,?,?,?,?,?,'pending',?,?) ON CONFLICT(product_id,user_id) DO UPDATE SET rating=excluded.rating,title=excluded.title,body=excluded.body,status='pending',updated=excluded.updated").run(randomUUID(),productId,user.id,rating,title,text,now,now);C.audit(user.id,'review.submit',productId);});
 return json(res,200,{ok:true,status:'pending',message:'Your review is awaiting approval.'});
}

if(path==='/api/me/marketing'&&req.method==='GET'){
 requireUser(user);
 const row=db.prepare('SELECT * FROM marketing_preferences WHERE user_id=?').get(user.id);
 const profile=getShoppingProfile(C,user.id);
 return json(res,200,{personalizationConfigured:!!profile,shoppingFollowUp:profile?shoppingFollowUp(C,user.id,profile):null,automatedWhatsApp:marketingReadiness().ready&&C.setting('marketingAutomation')?.enabled===true,preferences:row?{cadenceDays:row.cadence_days,festivalUpdates:!!row.festival_opt_in,
  emailOptIn:!!row.email_opt_in,whatsappOptIn:!!row.whatsapp_opt_in,phone:row.phone,updatedAt:row.updated_at}
  :{cadenceDays:0,festivalUpdates:false,emailOptIn:false,whatsappOptIn:false,phone:'',updatedAt:null}});
}
if(path==='/api/me/marketing'&&req.method==='POST'){
 requireUser(user);
 if(!rate('marketing-pref:'+user.id,12))fail(429,'Too many changes. Try again later.');
 const b=JSON.parse(await body(req)),cadenceDays=Number(b.cadenceDays);
 if(![0,15,30].includes(cadenceDays))fail(400,'Choose no reminders, every 15 days, or every 30 days.');
 const emailOptIn=b.emailOptIn===true,whatsappOptIn=b.whatsappOptIn===true,festivalUpdates=b.festivalUpdates===true;
 const subscribed=(cadenceDays>0||festivalUpdates)&&(emailOptIn||whatsappOptIn);
 if((cadenceDays>0||festivalUpdates)&&!subscribed)fail(400,'Choose at least one channel for updates.');
 if(subscribed&&b.explicitConsent!==true)fail(400,'Please agree to receive the selected updates.');
 if(b.personalizeShopping===true&&(!whatsappOptIn||cadenceDays===0||b.explicitConsent!==true))fail(400,'Choose WhatsApp and a reminder frequency to save your match for follow-up.');
 const phone=whatsappOptIn?businessPhone(b.phone):'';
 const now=new Date().toISOString();
 C.tx(()=>{
   const previous=db.prepare('SELECT * FROM marketing_preferences WHERE user_id=?').get(user.id);
   const same=!!previous&&previous.cadence_days===cadenceDays&&previous.email_opt_in===Number(emailOptIn&&subscribed)&&
     previous.whatsapp_opt_in===Number(whatsappOptIn&&subscribed)&&previous.festival_opt_in===Number(festivalUpdates&&subscribed)&&previous.phone===phone;
   const consentedAt=subscribed?(same&&previous?.consented_at?previous.consented_at:now):null;
   db.prepare('INSERT INTO marketing_preferences(user_id,phone,email_opt_in,whatsapp_opt_in,cadence_days,festival_opt_in,consented_at,updated_at,last_reorder_contact_at,last_festival_contact_at) '+
     'VALUES(?,?,?,?,?,?,?,?,NULL,NULL) ON CONFLICT(user_id) DO UPDATE SET phone=excluded.phone,email_opt_in=excluded.email_opt_in,whatsapp_opt_in=excluded.whatsapp_opt_in,'+
     'cadence_days=excluded.cadence_days,festival_opt_in=excluded.festival_opt_in,consented_at=excluded.consented_at,updated_at=excluded.updated_at,'+
     'last_reorder_contact_at=CASE WHEN ? THEN marketing_preferences.last_reorder_contact_at ELSE NULL END,'+
     'last_festival_contact_at=CASE WHEN ? THEN marketing_preferences.last_festival_contact_at ELSE NULL END')
    .run(user.id,phone,Number(emailOptIn&&subscribed),Number(whatsappOptIn&&subscribed),
      subscribed?cadenceDays:0,Number(festivalUpdates&&subscribed),consentedAt,now,Number(same),Number(same));
   if(!subscribed||!whatsappOptIn||cadenceDays===0||b.personalizeShopping===false)clearShoppingProfile(C,user.id);
   else if(b.personalizeShopping===true){
     if(b.shopProfile)saveShoppingProfile(C,user.id,b.shopProfile,now);
     else if(!getShoppingProfile(C,user.id))fail(400,'Save a match from the supplement quiz first.');
   }
   C.audit(user.id,subscribed?'marketing.optin':'marketing.optout',user.id,{cadenceDays,festivalUpdates});
 });
 return json(res,200,{ok:true,subscribed});
}
if(path==='/api/me/claim-order'&&req.method==='POST'){requireUser(user);const b=JSON.parse(await body(req));C.tx(()=>{const row=db.prepare('SELECT * FROM orders WHERE id=? AND token=?').get(String(b.id),String(b.token));if(!row||row.user_id&&row.user_id!==user.id||JSON.parse(row.payload).customer.email.toLowerCase()!==user.email)fail(404,'Order not found for this account.');db.prepare('UPDATE orders SET user_id=? WHERE id=?').run(user.id,row.id);C.audit(user.id,'order.claim',row.id);});return json(res,200,{ok:true});}
if(path==='/api/me/enquiries'&&req.method==='GET'){requireUser(user);const enquiries=db.prepare('SELECT id,kind,status,order_status AS orderStatus,created,detail FROM lead_inbox WHERE user_id=? ORDER BY created DESC LIMIT 100').all(user.id).map(({detail,...row})=>{const raw=JSON.parse(detail);return {...row,...(row.kind==='retail'?{items:(raw.lines||[]).map(({variantId,quantity})=>({variantId,quantity}))}:{})};});return json(res,200,{enquiries});}
if(path==='/api/me/orders'&&req.method==='GET'){requireUser(user);return json(res,200,{orders:db.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created DESC LIMIT 100').all(user.id).map(C.publicOrder)});}
if(path==='/api/invoice'&&req.method==='POST'){const b=JSON.parse(await body(req)),row=db.prepare('SELECT * FROM orders WHERE id=?').get(String(b.id));if(!accessible(row,user,b.token))fail(404,'Order not found.');const inv=db.prepare('SELECT data FROM invoices WHERE order_id=?').get(row.id);if(!inv)fail(404,'No GST invoice issued for this order.');return json(res,200,{invoice:JSON.parse(inv.data)});}

if(path==='/api/dealer/register'&&req.method==='POST'){
 if(!rate('dealer-auth:'+ip,5))fail(429,'Too many registration attempts. Try again later.');
 const b=JSON.parse(await body(req)),mail=email(b.email),name=clean(b.name,100),details=businessDetails(b);
 if(!rate('account:'+hash(mail),8))fail(429,'Too many attempts for this email.');
 const pass=await passwordHash(b.password);
 let account;
 C.tx(()=>{
   if(db.prepare('SELECT id FROM users WHERE email=?').get(mail))fail(409,'An account already exists. Sign in to apply for business pricing.');
   const id=randomUUID(),now=new Date().toISOString();
   db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)').run(id,mail,name,pass,'customer',now);
   db.prepare("INSERT INTO dealers(user_id,kind,business,gstin,status,reviewed_by,created) VALUES(?,?,?,?, 'pending',NULL,?)").run(id,details.kind,details.business,details.gstin,now);
   db.prepare('INSERT INTO dealer_profiles(user_id,phone,city,address,pincode,notes,updated,brand_preferences) VALUES(?,?,?,?,?,?,?,?)')
     .run(id,details.phone,details.city,details.address,details.pincode,'',now,JSON.stringify(details.brands));
   C.audit(id,'dealer.register',id,{kind:details.kind});
   account=db.prepare('SELECT * FROM users WHERE id=?').get(id);
 });
 cookie(res,C.issueSession(account));
 return json(res,201,{user:C.safeUser(account),status:'pending'});
}
if(path==='/api/dealer/apply'&&req.method==='POST'){
 requireUser(user);
 if(!rate('dealer-apply:'+user.id,5))fail(429,'Please try again later.');
 const details=businessDetails(JSON.parse(await body(req)));
 C.tx(()=>{
   const previous=db.prepare('SELECT status FROM dealers WHERE user_id=?').get(user.id);
   if(previous&&previous.status!=='rejected')fail(409,'A business application is already under review.');
   const now=new Date().toISOString();
   db.prepare("INSERT INTO dealers(user_id,kind,business,gstin,status,reviewed_by,created) VALUES(?,?,?,?, 'pending',NULL,?) ON CONFLICT(user_id) DO UPDATE SET kind=excluded.kind,business=excluded.business,gstin=excluded.gstin,status='pending',reviewed_by=NULL")
     .run(user.id,details.kind,details.business,details.gstin,now);
   db.prepare('INSERT INTO dealer_profiles(user_id,phone,city,address,pincode,notes,updated,brand_preferences) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET phone=excluded.phone,city=excluded.city,address=excluded.address,pincode=excluded.pincode,updated=excluded.updated,brand_preferences=excluded.brand_preferences')
     .run(user.id,details.phone,details.city,details.address,details.pincode,'',now,JSON.stringify(details.brands));
   C.audit(user.id,'dealer.apply',user.id,{kind:details.kind});
 });
 return json(res,200,{user:C.safeUser(user),status:'pending'});
}
if(['/api/register','/api/login'].includes(path)&&req.method==='POST'){
if(!rate('auth:'+ip,10))fail(429,'Too many attempts. Try again in a minute.');const b=JSON.parse(await body(req)),mail=email(b.email);if(!rate('account:'+hash(mail),10))fail(429,'Too many attempts. Try again in a minute.');let account;
if(path==='/api/register'){if(b.acceptedTerms!==true)fail(400,'Accept the account terms and acknowledge the privacy policy to register.');const pass=await passwordHash(b.password),name=clean(b.name,100);if(db.prepare('SELECT id FROM users WHERE email=?').get(mail))fail(400,'Unable to register with these details.');const id=randomUUID();C.tx(()=>{const now=new Date().toISOString();db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)').run(id,mail,name,pass,'customer',now);C.audit(id,'account.register',id,{acceptedTerms:true,privacyAcknowledged:true});if(b.marketingEmail===true){db.prepare('INSERT INTO marketing_preferences(user_id,phone,email_opt_in,whatsapp_opt_in,cadence_days,festival_opt_in,consented_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,'',1,0,0,1,now,now);C.audit(id,'marketing.optin',id,{source:'registration',email:true,festivalUpdates:true});}});account=db.prepare('SELECT * FROM users WHERE id=?').get(id);}else{account=db.prepare('SELECT * FROM users WHERE email=?').get(mail);const dummy='0123456789abcdef0123456789abcdef:'+('0'.repeat(128));const valid=await passwordMatches(b.password,account?.password||dummy);if(!account||!valid)fail(401,'Email or password is incorrect.');}
const old=req.headers.cookie?.match(/(?:^|;\s*)mvn_session=([^;]+)/)?.[1];if(old)db.prepare('DELETE FROM sessions WHERE token=?').run(hash(old));if(path==='/api/login')C.audit(account.id,'account.login',account.id);cookie(res,C.issueSession(account));return json(res,200,{user:C.safeUser(account)});}
if(path==='/api/logout'&&req.method==='POST'){const old=req.headers.cookie?.match(/(?:^|;\s*)mvn_session=([^;]+)/)?.[1];if(old)db.prepare('DELETE FROM sessions WHERE token=?').run(hash(old));cookie(res,'');return json(res,200,{ok:true});}
if(path==='/api/password'&&req.method==='POST'){requireUser(user);if(!rate('password:'+ip,5))fail(429,'Please try again later.');const b=JSON.parse(await body(req));if(!await passwordMatches(b.currentPassword,user.password))fail(401,'Current password is incorrect.');const pass=await passwordHash(b.password);C.tx(()=>{db.prepare('UPDATE users SET password=? WHERE id=?').run(pass,user.id);db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);C.audit(user.id,'account.password',user.id);});cookie(res,'');return json(res,200,{ok:true});}
if(path==='/api/dealer'&&req.method==='POST'){requireUser(user);const b=JSON.parse(await body(req));if(!['gym','wholesale','trainer'].includes(b.kind))fail(400,'Choose gym, trainer, or wholesale.');const business=clean(b.business,200),gstin=typeof b.gstin==='string'?b.gstin.trim().toUpperCase():'';if(gstin&&!/^\d{2}[A-Z0-9]{13}$/.test(gstin))fail(400,'Invalid GSTIN format.');C.tx(()=>{const previous=db.prepare('SELECT status FROM dealers WHERE user_id=?').get(user.id);if(previous&&previous.status!=='rejected')fail(409,'An application already exists.');db.prepare("INSERT INTO dealers VALUES(?,?,?,?, 'pending',NULL,?) ON CONFLICT(user_id) DO UPDATE SET kind=excluded.kind,business=excluded.business,gstin=excluded.gstin,status='pending',reviewed_by=NULL").run(user.id,b.kind,business,gstin,new Date().toISOString());C.audit(user.id,'dealer.apply',user.id);});return json(res,200,{user:C.safeUser(user)});}
if(path==='/api/checkout'&&req.method==='POST'){
if(!enabled())fail(503,'Online checkout is awaiting store activation. No payment has been taken.');const b=JSON.parse(await body(req)),store=C.setting('store');if(b.pricing!==undefined&&b.pricing!=='retail')fail(400,'Invalid checkout pricing selection.');if(!customerValid(b.customer,store.serviceStates)||b.acceptedTerms!==true)fail(400,'Complete your delivery details and accept the store policies.');if(user&&b.customer.email.toLowerCase()!==user.email)fail(400,'Use your account email for this order.');const gstin=typeof b.customer.gstin==='string'?b.customer.gstin.toUpperCase().trim():'';if(gstin&&!/^\d{2}[A-Z0-9]{13}$/.test(gstin))fail(400,'Invalid GSTIN.');const customer=Object.fromEntries(['name','phone','email','address','city','pincode','state'].map(k=>[k,b.customer[k].trim()]));if(gstin)customer.gstin=gstin;
const reviewRequests=b.reviewRequests===undefined?undefined:b.reviewRequests;if(reviewRequests!==undefined&&(!reviewRequests||typeof reviewRequests.whatsapp!=='boolean'||typeof reviewRequests.sms!=='boolean'))fail(400,'Choose optional review contact channels.');
const requestKey=req.headers['idempotency-key'];if(requestKey&&!/^[a-f0-9-]{32,64}$/i.test(requestKey))fail(400,'Invalid checkout request key.');const key=requestKey?hash((user?.id||'guest')+':'+requestKey):null,fingerprint=hash(JSON.stringify({items:b.items,customer,terms:true,pricing:b.pricing||'account',...(reviewRequests===undefined?{}:{reviewRequests})}));let row;
C.tx(()=>{if(key){const previous=db.prepare('SELECT * FROM orders WHERE request_key=?').get(key);if(previous){if(previous.request_hash!==fingerprint)fail(409,'Checkout details changed. Start a new checkout.');row=previous;return;}}if(!rate('checkout:'+ip,5))fail(429,'Too many new checkouts. Review your existing orders before retrying.');const products=C.catalogue(b.pricing==='retail'?null:user);let order=quote(b.items,products,store.shippingPaise);order=taxQuote(order,products,customer,C.setting('tax'));order.customer=customer;if(reviewRequests!==undefined)order.reviewRequests={whatsapp:reviewRequests.whatsapp,sms:reviewRequests.sms};order.tier=b.pricing==='retail'?'retail':C.pricingTier(user);const id='MV-'+randomUUID().slice(0,18),token=randomBytes(32).toString('hex');db.prepare('INSERT INTO orders(id,token,status,payload,created,user_id,request_key,request_hash) VALUES(?,?,?,?,?,?,?,?)').run(id,token,'preparing',JSON.stringify(order),new Date().toISOString(),user?.id||null,key,fingerprint);row=db.prepare('SELECT * FROM orders WHERE id=?').get(id);});
if(row.status!=='preparing'||row.provider_id)return json(res,200,checkoutResponse(row));
// Only the request that inserted this row may call the provider. Claim it synchronously before awaiting.
if(db.prepare("UPDATE orders SET status='provider_review' WHERE id=? AND status='preparing'").run(row.id).changes!==1)fail(409,'Payment creation is in progress. Retry this checkout shortly.');const p=JSON.parse(row.payload);
try{const remote=await razor('orders',{amount:p.totalPaise,currency:'INR',receipt:row.id,notes:{reference:row.id}});if(remote.amount!==p.totalPaise||remote.currency!=='INR'||!/^order_[A-Za-z0-9]+$/.test(remote.id||''))fail(502,'Payment order mismatch. Reconciliation required.');db.prepare("UPDATE orders SET provider_id=?,status='pending' WHERE id=?").run(remote.id,row.id);}catch(e){if(e.definitive)db.prepare("UPDATE orders SET status='failed' WHERE id=?").run(row.id);throw e;}return json(res,200,checkoutResponse(db.prepare('SELECT * FROM orders WHERE id=?').get(row.id)));}
if(path==='/api/verify'&&req.method==='POST'){const b=JSON.parse(await body(req)),row=db.prepare('SELECT * FROM orders WHERE id=? AND token=?').get(String(b.id),String(b.token));if(!row)fail(404,'Order not found.');if(b.razorpay_order_id!==row.provider_id||!signatureMatches(row.provider_id+'|'+b.razorpay_payment_id,b.razorpay_signature,process.env.RAZORPAY_KEY_SECRET))fail(400,'Payment verification failed. Contact support.');if(!/^pay_[A-Za-z0-9]+$/.test(b.razorpay_payment_id))fail(400,'Invalid payment reference.');return json(res,200,fulfil(row,await razor('payments/'+b.razorpay_payment_id)));}
if(path==='/api/webhook'&&req.method==='POST'){const raw=await body(req);if(!signatureMatches(raw,req.headers['x-razorpay-signature'],process.env.RAZORPAY_WEBHOOK_SECRET))fail(400,'Invalid signature.');const b=JSON.parse(raw),p=b.payload?.payment?.entity;if(['payment.captured','order.paid'].includes(b.event)&&p){if(paymentPilot.webhook(p))return json(res,200,{received:true});const row=db.prepare('SELECT * FROM orders WHERE provider_id=?').get(p.order_id);if(!row)fail(503,'Payment order is awaiting reconciliation.');fulfil(row,p);}return json(res,200,{received:true});}
if(path==='/api/order-status'&&req.method==='POST'){const b=JSON.parse(await body(req)),row=db.prepare('SELECT * FROM orders WHERE id=?').get(String(b.id));if(!accessible(row,user,b.token))fail(404,'Order not found.');return json(res,200,C.publicOrder(row));}
if(path==='/api/order-message-availability'&&req.method==='GET')return json(res,200,{whatsapp:orderMessageReady()});
if(path==='/api/track-order'&&req.method==='POST'){
 if(!rate('order-tracking:'+ip,30))fail(429,'Please wait before checking again.');
 return json(res,200,trackLeadOrder(C,JSON.parse(await body(req,2048))));
}
if(path==='/api/dealer/orders'){
 requireUser(user);
 if(req.method==='GET')return json(res,200,{orders:listTradeOrders(C,user)});
 if(req.method==='POST'){
  if(process.env.STAGING_MODE==='true')fail(503,'Trade order requests are unavailable on this test storefront.');
  if(!rate('dealer-orders:'+user.id,10))fail(429,'Please wait before submitting another order request.');
  const order=saveTradeOrder(C,user,JSON.parse(await body(req,10000)));
  return json(res,201,order);
 }
}
if(path==='/api/enquiries'&&req.method==='POST'){
 if(process.env.STAGING_MODE==='true')fail(503,'Enquiry saving is not active on this test storefront. Please send your request through WhatsApp.');
 if(!rate('lead-ip:'+ip,8))fail(429,'Too many enquiries. Please contact us on WhatsApp.');
 const b=JSON.parse(await body(req,10000));
 if(!rate('lead-phone:'+hash(String(b.phone||'')),5))fail(429,'Please contact us on WhatsApp.');
 const lead=saveLead(C,b,user?.id||null);
 enqueueOrderAlert(C,lead);
 if(!lead.alreadyRecorded){
  try{await deliverPrivyrLead(b,lead);}
  catch(error){console.error('Privyr lead delivery failed:',error.status||error.code||error.name||'Error');}
 }
 return json(res,201,lead);
}
if(path.startsWith('/api/admin/')){admin(user);
if(path==='/api/admin/payment-pilot'&&req.method==='GET')return json(res,200,paymentPilot.view(user));
if(path==='/api/admin/payment-pilot/create'&&req.method==='POST'){if(!rate('payment-pilot:'+user.id,3))fail(429,'Please wait before retrying.');return json(res,200,await paymentPilot.create(user,JSON.parse(await body(req))));}
if(path==='/api/admin/payment-pilot/verify'&&req.method==='POST'){if(!rate('payment-pilot-verify:'+user.id,6))fail(429,'Please wait before retrying.');return json(res,200,await paymentPilot.verify(user,JSON.parse(await body(req))));}
if(path==='/api/admin/trade-pricing'&&req.method==='GET')return json(res,200,tradePricingConfig(C));
if(path==='/api/admin/trade-pricing'&&req.method==='POST')return json(res,200,saveTradePricingConfig(C,user.id,JSON.parse(await body(req,10000))));
if(path==='/api/admin/reward-draft'&&req.method==='GET')return json(res,200,{enabled:false,draft:C.setting('reward-draft-v1')||{loyalty:'',referral:''}});
if(path==='/api/admin/reward-draft'&&req.method==='POST'){
 const b=JSON.parse(await body(req,12000));if(b.enabled===true)fail(400,'Reward activation requires a separately approved implementation.');
 if(typeof b.loyalty!=='string'||typeof b.referral!=='string'||b.loyalty.length>3000||b.referral.length>3000)fail(400,'Enter draft rules of up to 3,000 characters per programme.');
 const draft={loyalty:b.loyalty.trim(),referral:b.referral.trim()};
 C.tx(()=>{C.set('reward-draft-v1',draft);C.audit(user.id,'rewards.draft.save','rewards',{enabled:false});});
 return json(res,200,{enabled:false,draft});
}
if(path==='/api/admin/commerce-summary'&&req.method==='GET'){
 const counts=db.prepare("SELECT kind,order_status AS status,COUNT(*) AS count FROM lead_inbox GROUP BY kind,order_status").all();
 const totals=db.prepare("SELECT kind,COUNT(*) AS count, COALESCE(SUM(json_extract(detail,'$.totalBeforeOffersPaise')),0) AS requestedPaise FROM lead_inbox WHERE julianday(created)>=julianday('now','-30 days') GROUP BY kind").all();
 return json(res,200,{counts,totals,rewards:{enabled:false},paymentsEnabled:!!enabled(),automatedShippingEnabled:!!shippingReady()});
}
if(path==='/api/admin/customers'&&req.method==='GET')return json(res,200,listCustomers(C,u.searchParams));
if(path==='/api/admin/customer'&&req.method==='GET')return json(res,200,customerDetails(C,String(u.searchParams.get('id')||'')));
if(path==='/api/admin/store-health'&&req.method==='GET')return json(res,200,{
 backup:backupStatus(resolve(process.env.DATA_DIR||'runtime')),
 alerts:orderAlertReadiness(),alertCounts:db.prepare('SELECT status,COUNT(*) count FROM order_alerts GROUP BY status').all()
});
if(path==='/api/admin/backup-restore-check'&&req.method==='POST'){
 if(!rate('restore-check:'+user.id,2))fail(429,'Please wait before running another restore check.');
 const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>6*1024*1024+34)fail(413,'Backup is too large.');chunks.push(chunk);}
 const result=verifyDownloadedBackup(resolve(process.env.DATA_DIR||'runtime'),Buffer.concat(chunks),u.searchParams.get('name'));
 C.audit(user.id,'backup.restore-check',result.name,{integrity:result.integrity});return json(res,200,result);
}
if(path==='/api/admin/visual-builder'){
 if(req.method==='GET')return json(res,200,{
  draft:C.setting('visualBuilderDraftV1'),
  published:C.setting('visualBuilderPublishedV1'),
  revision:C.setting('visualBuilderPublishedRevisionV1')||null
 });
 if(req.method!=='POST')fail(405,'Method not allowed.');
 if(!rate('visual-builder:'+user.id,24))fail(429,'Too many visual edits. Please try again shortly.');
 const payload=JSON.parse(await body(req,3000000));
 if(!['save','publish'].includes(payload?.action))fail(400,'Invalid visual builder action.');
 const activePage=canonicalBuilderPage(payload.page);
 if(!activePage)fail(400,'This page cannot be published from the builder.');
 let design;
 try{design=validateVisualBuilder(payload.design,value=>{
  if(/^assets\/homepage\/[a-f0-9]{64}\.(?:png|jpg|webp)$/.test(value))
   return !!db.prepare('SELECT path FROM homepage_images WHERE path=?').get(value);
  if(!/^[a-zA-Z0-9_.\/-]+\.(png|jpg|jpeg|webp)$/.test(value)||value.includes('..'))return false;
  const target=resolve(root,value);return target.startsWith(root+sep)&&existsSync(target)&&realpathSync(target).startsWith(root+sep);
 });}catch(error){fail(400,error.message);}
 const published=C.setting('visualBuilderPublishedV1')||{version:1,pages:{}};
 const lastRevision=C.setting('visualBuilderPublishedRevisionV1')||null;
 if(payload.action==='publish'&&(payload.baseRevision||null)!==lastRevision)fail(409,'Visual builder changed in another window. Reload before publishing.');
 let revision=lastRevision;
 C.tx(()=>{
  C.set('visualBuilderDraftV1',design);
  if(payload.action==='publish'){
   const next={version:1,pages:{...published.pages,[activePage]:design.pages[activePage]||[]}};
   revision=randomUUID();
   C.set('visualBuilderPublishedV1',next);
   C.set('visualBuilderPublishedRevisionV1',revision);
  }
  C.audit(user.id,'visual-builder.'+payload.action,activePage,{count:(design.pages[activePage]||[]).length});
 });
 return json(res,200,{ok:true,action:payload.action,page:activePage,design,revision});
}
if(path==='/api/admin/homepage-carousel'){
 if(req.method==='GET')return json(res,200,{draft:C.setting('homepageCarouselDraftV1'),published:C.setting('homepageCarouselPublishedV1'),defaults:defaultCarousel});
 if(req.method!=='POST')fail(405,'Method not allowed.');
 if(!rate('homepage-carousel:'+user.id,24))fail(429,'Too many banner changes. Try again shortly.');
 const input=JSON.parse(await body(req,40000));
 if(!['save','publish'].includes(input.action))fail(400,'Choose save or publish.');
 let carousel;
 try{carousel=validateCarousel(input.carousel,value=>{
  if(/^assets\/homepage\/[a-f0-9]{64}\.(?:png|jpg|webp)$/.test(value))return !!db.prepare('SELECT path FROM homepage_images WHERE path=?').get(value);
  const target=resolve(root,value);return target.startsWith(root+sep)&&existsSync(target)&&realpathSync(target).startsWith(root+sep);
 });}catch(error){fail(400,error.message);}
 const published=C.setting('homepageCarouselPublishedV1');
 if(input.action==='publish'&&(input.baseRevision||null)!==(published?.revision||null))fail(409,'The banners were published in another window. Reload before publishing.');
 carousel={...carousel,revision:randomUUID(),updatedAt:new Date().toISOString()};
 C.tx(()=>{C.set('homepageCarouselDraftV1',carousel);if(input.action==='publish')C.set('homepageCarouselPublishedV1',carousel);C.audit(user.id,'homepage-carousel.'+input.action,'homepage',{revision:carousel.revision,count:carousel.slides.length});});
 return json(res,200,{ok:true,carousel});
}
if(path==='/api/admin/homepage-design'){
 if(req.method==='GET')return json(res,200,{draft:C.setting('homepageDraftV2'),published:C.setting('homepagePublishedV2'),empty:{version:2,layout:'sale-first-v1',fields:{},order:['hero','bestsellers','categories','brands']}});
 if(req.method!=='POST')fail(405,'Method not allowed.');
 const input=JSON.parse(await body(req,30000));
 if(!['save','publish'].includes(input.action))fail(400,'Choose save or publish.');
 let design;
 try{design=validateHomepageDesign(input.design,value=>{
  if(/^assets\/homepage\/[a-f0-9]{64}\.(?:png|jpg|webp)$/.test(value))return !!db.prepare('SELECT path FROM homepage_images WHERE path=?').get(value);
  if(!/^[a-zA-Z0-9_.\/-]+\.(png|jpg|jpeg|webp)$/.test(value)||value.includes('..'))return false;
  const target=resolve(root,value);return target.startsWith(root+sep)&&existsSync(target)&&realpathSync(target).startsWith(root+sep);
 });}catch(error){fail(400,error.message);}
 const now=new Date().toISOString();
 const published=C.setting('homepagePublishedV2');
 if(input.action==='publish'&&(input.baseRevision||null)!==(published?.revision||null))fail(409,'The homepage was published from another window. Reload before publishing.');
 design={...design,revision:randomUUID(),updatedAt:now};
 C.tx(()=>{C.set('homepageDraftV2',design);if(input.action==='publish')C.set('homepagePublishedV2',design);C.audit(user.id,'homepage.'+input.action,'homepage',{revision:design.revision});});
 return json(res,200,{ok:true,design});
}
if(path==='/api/admin/homepage-images'){
 if(req.method==='GET'){
  const assets=readdirSync(resolve(root,'assets'),{recursive:true}).filter(name=>/\.(png|jpe?g|webp)$/i.test(name)).map(name=>'assets/'+name);
  const logos=readdirSync(root).filter(name=>/logo.*\.(png|jpe?g|webp)$/i.test(name));
  return json(res,200,{images:[...db.prepare('SELECT path FROM homepage_images ORDER BY rowid DESC').all().map(row=>row.path),...logos,...assets]});
 }
 if(req.method!=='POST')fail(405,'Method not allowed.');
 if(!rate('homepage-image:'+user.id,15))fail(429,'Too many uploads. Try again shortly.');
 const input=JSON.parse(await body(req,12000000));
 if(typeof input.content!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(input.content))fail(400,'Invalid image data.');
 const bytes=Buffer.from(input.content,'base64');
 if(bytes.length<16||bytes.length>8*1024*1024)fail(400,'Upload an image smaller than 8 MB.');
 const png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 const jpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const webp=bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(!png&&!jpg&&!webp)fail(400,'Choose a PNG, JPG or WebP image.');
 const extension=png?'png':jpg?'jpg':'webp',type=png?'image/png':jpg?'image/jpeg':'image/webp';
 const path='assets/homepage/'+hash(bytes)+'.'+extension;
 db.prepare('INSERT OR IGNORE INTO homepage_images VALUES(?,?,?)').run(path,type,bytes);
 C.audit(user.id,'homepage.image.upload',path);
 return json(res,201,{path});
}

if(path==='/api/admin/layout-draft'){
 if(req.method==='GET')return json(res,200,{draft:C.setting('ownerLayoutDraftV1')});
 if(req.method==='POST'){
  if(!rate('layout-draft:'+user.id,20))fail(429,'Too many layout saves. Try again shortly.');
  const submitted=JSON.parse(await body(req,30000));
  const incoming=submitted?.draft;
  if(!incoming||incoming.version!==1||!Array.isArray(incoming.sections)||incoming.sections.length!==5)fail(400,'Invalid layout draft format.');
  const ids=new Set(['collection','banner','products','highlights','wholesale']);
  const images=new Set(['assets/mvn-homepage-banner-20261115.webp','assets/mvn-hero-whey-cutout-card.webp','assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp']);
  const seen=new Set();
  const sections=incoming.sections.map(section=>{
   if(!section||typeof section!=='object'||!ids.has(section.id)||seen.has(section.id))fail(400,'Invalid or duplicate layout section.');
   seen.add(section.id);
   if(typeof section.title!=='string'||section.title.length>90||
      typeof section.subtitle!=='string'||section.subtitle.length>240||
      typeof section.cta!=='string'||section.cta.length>48||
      typeof section.visible!=='boolean'||!images.has(section.image))fail(400,'Invalid layout section content.');
   return {id:section.id,visible:section.visible,title:clean(section.title,90),subtitle:clean(section.subtitle,240),cta:clean(section.cta,48),image:section.image};
  });
  const theme=incoming.theme;
  if(!theme||typeof theme!=='object')fail(400,'Invalid layout theme.');
  const color=value=>typeof value==='string'&&/^#[a-fA-F0-9]{6}$/.test(value);
  const ranged=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
  if(!color(theme.navy)||!color(theme.accent)||!color(theme.paper)||
     !ranged(theme.spacing,0,48)||!ranged(theme.radius,0,28)||!ranged(theme.logo,65,150))fail(400,'Invalid layout colours or dimensions.');
  const draft={version:1,theme:{navy:theme.navy,accent:theme.accent,paper:theme.paper,spacing:theme.spacing,radius:theme.radius,logo:theme.logo},sections,updatedAt:new Date().toISOString()};
  C.tx(()=>{C.set('ownerLayoutDraftV1',draft);C.audit(user.id,'layout.draft.save','shop-layout');});
  return json(res,200,{ok:true,draft});
 }
 fail(405,'Method not allowed.');
}

if(path==='/api/admin/shipping-setup'&&req.method==='GET'){
 const productionMode=process.env.STAGING_MODE!=='true'&&process.env.NODE_ENV==='production';
 const apiCredentialsPresent=!!process.env.SHIPROCKET_EMAIL&&!!process.env.SHIPROCKET_PASSWORD;
 const pickupNamePresent=!!process.env.SHIPROCKET_PICKUP;
 // Pickup draft is owner-only and lives in private Render environment settings, not public source or catalogue.
 // Do not treat a saved address as a pickup location confirmed by Shiprocket.
 const pickupDraft=process.env.MVN_PICKUP_DRAFT_PIN?{
  locationName:process.env.MVN_PICKUP_DRAFT_NAME||'',
  address:process.env.MVN_PICKUP_DRAFT_ADDRESS||'',
  landmark:process.env.MVN_PICKUP_DRAFT_LANDMARK||'',
  city:process.env.MVN_PICKUP_DRAFT_CITY||'',
  state:process.env.MVN_PICKUP_DRAFT_STATE||'',
  pincode:process.env.MVN_PICKUP_DRAFT_PIN||'',
  country:'India',
  contactPhone:process.env.MVN_PICKUP_DRAFT_PHONE||'',
  verifiedInShiprocket:false
 }:null;
 return json(res,200,{provider:'Shiprocket',productionMode,apiCredentialsPresent,pickupNamePresent,pickupApiVerified:process.env.SHIPROCKET_TESTED==='true'&&productionMode,bookingEnabled:!!shippingReady(),pickupScheduledByOwner:true,pickupDraft,note:'Private pickup draft is NOT a registered Shiprocket address; this endpoint never makes a courier booking or exposes API secrets.'});
}
if(path==='/api/admin/launch-readiness'&&req.method==='GET'){
 const products=C.catalogue(user,true),store=C.setting('store'),tax=C.setting('tax');
 const report=evaluateLaunch({env:process.env,products,store,tax,databaseExists:true});
 return json(res,200,{...report,mode:process.env.STAGING_MODE==='true'?'staging':'production',paymentsCurrentlyEnabled:!!enabled(),shippingCurrentlyEnabled:!!shippingReady(),note:'Read-only. Does not activate billing, payments, shipping, messaging, advertising or production.'});
}
if(path==='/api/admin/leads'&&req.method==='GET')return json(res,200,{...listLeads(C),orderWhatsappReady:orderMessageReady(),orderMessageCounts:db.prepare('SELECT status,COUNT(*) AS count FROM order_status_messages GROUP BY status').all()});
if(path==='/api/admin/leads'&&req.method==='POST'){
 if(!rate('lead-review:'+user.id,30))fail(429,'Please wait before saving another change.');
 return json(res,200,updateLead(C,user,JSON.parse(await body(req))));
}
if(path==='/api/admin/my-work'&&req.method==='GET')return json(res,200,{...workContext,requests:listOwnerWork(C)});
if(path==='/api/admin/my-work/status'&&req.method==='POST'){if(!rate('owner-work-decision:'+user.id,30))fail(429,'Please wait before deciding another request.');return json(res,200,{request:decideOwnerWork(C,user,JSON.parse(await body(req)))});}
if(path==='/api/admin/my-work'&&req.method==='POST'){if(!rate('owner-work:'+user.id,20))fail(429,'Please wait before adding another request.');return json(res,200,{request:saveOwnerWork(C,user,JSON.parse(await body(req))),...workContext});}
if(path==='/api/admin/owner-desk'&&req.method==='GET')return json(res,200,{products:C.catalogue(user,true),entries:db.prepare('SELECT payload FROM owner_entries ORDER BY created DESC LIMIT 100').all().map(r=>{const {request,...entry}=JSON.parse(r.payload);return entry;})});
if(path==='/api/admin/owner-desk'&&req.method==='POST')return json(res,200,{entry:recordOwnerEntry(C,user,JSON.parse(await body(req)))});
if(path==='/api/admin/store-update-image'&&req.method==='POST'){
 if(!rate('update-image:'+user.id,5))fail(429,'Please wait before uploading another photo.');
 const b=JSON.parse(await body(req,2100000));if(typeof b.jpeg!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(b.jpeg))fail(400,'Upload a JPEG photo.');
 const content=Buffer.from(b.jpeg.split(',')[1],'base64');if(content.length>1500000||content.length<20||content[0]!==255||content[1]!==216||content[2]!==255||content.at(-2)!==255||content.at(-1)!==217)fail(400,'Use a valid photo smaller than 1.5 MB.');
 const path='assets/updates/'+randomUUID()+'.jpg';C.tx(()=>{db.prepare('INSERT INTO store_update_images VALUES(?,?)').run(path,content);C.audit(user.id,'store-update.image',path);});return json(res,200,{path});
}
if(path==='/api/admin/website-video'&&req.method==='POST'){
 if(!rate('website-video:'+user.id,4))fail(429,'Please wait before uploading another video.');
 if(req.headers['content-type']!=='video/mp4')fail(400,'Choose an MP4 video.');
 const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>videoLimit)fail(413,'Choose an MP4 smaller than 16 MB.');chunks.push(chunk);}
 let uploaded;try{uploaded=saveWebsiteVideo(websiteVideos,Buffer.concat(chunks));}catch(error){fail(400,error.message);}
 C.audit(user.id,'website.video.upload',uploaded);return json(res,201,{path:uploaded});
}
if(path==='/api/admin/website-video/cleanup'&&req.method==='POST'){
 await body(req,1024);const removed=removeUnusedWebsiteVideos(websiteVideos,updateConfig(C).posts);
 C.audit(user.id,'website.video.cleanup','website',{removed});return json(res,200,{removed});
}
if(path==='/api/admin/store-updates'&&req.method==='GET')return json(res,200,{...updateConfig(C),whatsapp:whatsappUpdateReadiness()});
if(path==='/api/admin/store-updates'&&req.method==='POST'){
 const b=JSON.parse(await body(req,200000));
 if(!Array.isArray(b.posts)||b.posts.length>50)fail(400,'Keep up to 50 updates; remove old drafts when full.');
 let posts;try{posts=b.posts.map(validateUpdate);}catch(error){fail(400,error.message);}
 if(new Set(posts.map(p=>p.id)).size!==posts.length)fail(400,'Update IDs must be unique.');
 for(const p of posts){
  if(p.video&&!videoExists(websiteVideos,p.video))fail(400,'Upload the video before saving: '+p.title);
  if(p.image&&p.image!=='assets/website-management/john-lucas.webp'){
   const ok=/^assets\/homepage\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(p.image)?!!db.prepare('SELECT path FROM homepage_images WHERE path=?').get(p.image):/^assets\/updates\/[a-z0-9-]+\.jpg$/.test(p.image)?!!db.prepare('SELECT path FROM store_update_images WHERE path=?').get(p.image):(()=>{const target=resolve(root,p.image);return target.startsWith(root+sep)&&existsSync(target)&&realpathSync(target).startsWith(root+sep);})();
   if(!ok)fail(400,'Upload or clear the missing photo: '+p.title);
  }
 }
 C.tx(()=>{const current=updateConfig(C);if(b.revision!==current.revision)fail(409,'Updates changed elsewhere. Reload updates before saving.');C.set('storeUpdates',{revision:current.revision+1,websiteManaged:true,posts});C.audit(user.id,'store-updates.save','store-updates',{count:posts.length});});return json(res,200,{ok:true});
}
if(path==='/api/admin/marketing/automation'&&req.method==='GET')return json(res,200,{config:C.setting('marketingAutomation'),readiness:marketingReadiness(),counts:db.prepare('SELECT status,COUNT(*) count FROM marketing_outbox GROUP BY status').all(),recent:db.prepare('SELECT id,kind,status,created,accepted,error FROM marketing_outbox ORDER BY created DESC LIMIT 30').all()});
if(path==='/api/admin/marketing/automation'&&req.method==='POST'){
 const b=JSON.parse(await body(req));if(!Array.isArray(b.announcements)||b.announcements.length>30)fail(400,'Provide up to 30 announcements.');
 const announcements=b.announcements.map(a=>{const id=clean(a.id,60),title=clean(a.title,120),text=clean(a.text,1000),startsAt=String(a.startsAt||''),endsAt=String(a.endsAt||'');if(!/^[a-z0-9-]+$/.test(id)||!Number.isFinite(Date.parse(startsAt))||!Number.isFinite(Date.parse(endsAt))||Date.parse(startsAt)>=Date.parse(endsAt)||!/(?:Z|[+-]\d\d:\d\d)$/.test(startsAt)||!/(?:Z|[+-]\d\d:\d\d)$/.test(endsAt))fail(400,'Use valid IDs and timezone-aware notification dates.');return {id,title,text,startsAt,endsAt,enabled:a.enabled===true}});
 if(new Set(announcements.map(a=>a.id)).size!==announcements.length)fail(400,'Announcement IDs must be unique.');
 C.tx(()=>{C.set('marketingAutomation',{enabled:b.enabled===true,announcements});C.audit(user.id,'marketing.automation.configure','marketing',{enabled:b.enabled===true,announcements:announcements.length});});return json(res,200,{ok:true,readiness:marketingReadiness()});
}
if(path==='/api/admin/marketing/preview'&&req.method==='POST'){const added=enqueueMarketing(C);return json(res,200,{added,sent:0});}
if(path==='/api/admin/marketing/audience'&&req.method==='GET'){
 const members=db.prepare('SELECT u.id,u.name,u.email,m.phone,m.email_opt_in,m.whatsapp_opt_in,'+
 'm.cadence_days,m.festival_opt_in,m.consented_at,m.last_reorder_contact_at,m.last_festival_contact_at '+
 'FROM marketing_preferences m JOIN users u ON u.id=m.user_id '+
 'WHERE m.consented_at IS NOT NULL AND (m.email_opt_in=1 OR m.whatsapp_opt_in=1) '+
 'ORDER BY u.created DESC LIMIT 500').all();
 const now=Date.now();
 return json(res,200,{automaticSending:marketingReadiness().ready&&C.setting('marketingAutomation')?.enabled===true,subscribers:members.map(m=>{
 const last=m.last_reorder_contact_at||m.consented_at;
 const nextDue=m.cadence_days>0?new Date(Date.parse(last)+m.cadence_days*86400000).toISOString():null;
 return {id:m.id,name:m.name,email:m.email,phone:m.phone,emailOptIn:!!m.email_opt_in,
 whatsappOptIn:!!m.whatsapp_opt_in,cadenceDays:m.cadence_days,festivalUpdates:!!m.festival_opt_in,
 nextDue,reorderDue:nextDue?Date.parse(nextDue)<=now:false};
 })});
}
if(path==='/api/admin/marketing/mark'&&req.method==='POST'){
 const b=JSON.parse(await body(req));
 if(!['reorder','festival'].includes(b.kind))fail(400,'Unknown contact category.');
 const person=db.prepare('SELECT * FROM marketing_preferences WHERE user_id=?').get(String(b.userId||''));
 if(!person?.consented_at||(!person.email_opt_in&&!person.whatsapp_opt_in))fail(409,'No active permission to contact this customer.');
 if((b.kind==='reorder'&&!person.cadence_days)||(b.kind==='festival'&&!person.festival_opt_in))
   fail(409,'Customer has not consented to this message type.');
 const col=b.kind==='reorder'?'last_reorder_contact_at':'last_festival_contact_at';
 C.tx(()=>{
  db.prepare('UPDATE marketing_preferences SET '+col+'=? WHERE user_id=?').run(new Date().toISOString(),b.userId);
  C.audit(user.id,'marketing.manual_contact_recorded',b.userId,{kind:b.kind});
 });
 return json(res,200,{ok:true});
}
if(path==='/api/admin/promotions'&&req.method==='GET')return json(res,200,{campaigns:C.setting('campaigns')||[]});
if(path==='/api/admin/review-automation'&&req.method==='GET')return json(res,200,reviewAutomationAdmin(C));
if(path==='/api/admin/customer-reviews'&&req.method==='GET')return json(res,200,reviewAdminData(C));
if(path==='/api/admin/overview'&&req.method==='GET')return json(res,200,{products:C.catalogue(user,true),dealers:db.prepare('SELECT d.*,u.email,u.name,dp.phone,dp.city,dp.address,dp.pincode,dp.brand_preferences FROM dealers d JOIN users u ON u.id=d.user_id LEFT JOIN dealer_profiles dp ON dp.user_id=d.user_id ORDER BY d.created DESC LIMIT 100').all(),orders:db.prepare('SELECT * FROM orders ORDER BY created DESC LIMIT 100').all().map(C.publicOrder),store:C.setting('store'),tax:C.setting('tax'),shippingReady:!!shippingReady(),paymentReady:!!enabled(),reviews:db.prepare('SELECT r.*,u.name FROM product_reviews r JOIN users u ON u.id=r.user_id ORDER BY r.updated DESC LIMIT 100').all(),audit:db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 100').all()});
if(req.method!=='POST')fail(405,'Method not allowed.');const b=JSON.parse(await body(req));
if(path==='/api/admin/promotions'){
 if(!Array.isArray(b.campaigns)||b.campaigns.length>30)fail(400,'Provide up to 30 campaigns.');
 let campaigns;try{campaigns=b.campaigns.map(validateCampaign);}catch(error){fail(400,error.message);}
 if(new Set(campaigns.map(c=>c.id)).size!==campaigns.length||new Set(campaigns.map(c=>c.code)).size!==campaigns.length)fail(400,'Campaign IDs and codes must be unique.');
 C.tx(()=>{C.set('campaigns',campaigns);C.audit(user.id,'campaigns.save','campaigns',{count:campaigns.length});});return json(res,200,{ok:true});
}
if(path==='/api/admin/review-automation')return json(res,200,saveReviewAutomation(C,user.id,b));
if(path==='/api/admin/review-automation/verify')return json(res,200,await verifyReviewWhatsapp(C));
if(path==='/api/admin/review-automation/preview')return json(res,200,{...enqueueReviewRequests(C),sent:0});
if(path==='/api/admin/review-consent')return json(res,200,saveReviewConsent(C,user.id,b));
if(path==='/api/admin/customer-reviews')return json(res,200,saveReviewSettings(C,user.id,b));
if(path==='/api/admin/review-purchase'){const result=recordReviewPurchase(C,user.id,b);captureReviewDelivery(C,'offline',result.purchaseId);return json(res,200,result);}
if(path==='/api/admin/review-purchase-revoke')return json(res,200,revokeReviewPurchase(C,user.id,b.id));
if(path==='/api/admin/review')return json(res,200,moderateReview(C,user.id,b));
if(path==='/api/admin/dealer'){if(!['approved','rejected'].includes(b.status))fail(400,'Invalid approval status.');C.tx(()=>{const d=db.prepare('SELECT * FROM dealers WHERE user_id=?').get(String(b.userId));if(!d)fail(404,'Application not found.');if(d.status===b.status)return;if(b.expectedStatus!==undefined&&d.status!==b.expectedStatus)fail(409,'Application changed elsewhere. Refresh before deciding.');db.prepare('UPDATE dealers SET status=?,reviewed_by=? WHERE user_id=?').run(b.status,user.id,b.userId);C.audit(user.id,'dealer.'+b.status,b.userId);});return json(res,200,{ok:true});}
if(path==='/api/admin/product'){const id=clean(b.id,80);if(!/^[a-z0-9-]+$/.test(id))fail(400,'Invalid product ID.');const existing=db.prepare('SELECT data FROM products WHERE id=?').get(id);const old=existing?JSON.parse(existing.data):null;const p={id,name:clean(b.name,100),brand:b.brand?clean(b.brand,100):old?.brand||(['potency-whey','nitro-mass','pro-creatine','sturdy-pre','musclevite'].includes(id)?'Unicorn Pro Series':'Brand to confirm'),category:clean(b.category,80),subtitle:clean(b.subtitle,200),description:clean(b.description,4000),image:validImage(b.image),hsn:b.hsn?clean(b.hsn,8):null,gstRateBps:b.gstRateBps===null||b.gstRateBps===undefined?null:integer(b.gstRateBps,0,2800)};if(Object.hasOwn(b,'images'))p.images=validImages(b.images);else if(Object.hasOwn(old||{},'images'))p.images=old.images;if(p.hsn&&!/^(?:\d{4}|\d{6}|\d{8})$/.test(p.hsn))fail(400,'Invalid HSN.');if(!Array.isArray(b.variants)||!b.variants.length||b.variants.length>30)fail(400,'Add between 1 and 30 variants.');const ids=new Set();p.variants=b.variants.map(v=>{const vid=clean(v.id,80);if(!/^[a-z0-9-]+$/.test(vid)||ids.has(vid))fail(400,'Invalid or duplicate variant ID.');ids.add(vid);const other=db.prepare('SELECT data FROM products WHERE id!=?').all(id).some(r=>JSON.parse(r.data).variants.some(v=>v.id===vid));if(other)fail(409,'Variant belongs to another product.');const prices={};for(const tier of ['gym','wholesale'])if(v.prices?.[tier]!==undefined&&v.prices[tier]!==null)prices[tier]=integer(v.prices[tier],1);const result={id:vid,label:clean(v.label,200),pricePaise:v.pricePaise===null?null:integer(v.pricePaise,1),prices};const previous=old?.variants.find(x=>x.id===vid);if(Object.hasOwn(v,'mrpPaise')||Object.hasOwn(previous||{},'mrpPaise')){const mrp=Object.hasOwn(v,'mrpPaise')?v.mrpPaise:previous.mrpPaise;result.mrpPaise=mrp===null?null:integer(mrp,1);if(result.mrpPaise!==null&&result.mrpPaise<Math.max(result.pricePaise||0,...Object.values(prices)))fail(400,'MRP cannot be lower than a selling price.');}if(Object.hasOwn(v,'image'))result.image=validImage(v.image);if(Object.hasOwn(v,'images'))result.images=validImages(v.images);else if(Object.hasOwn(previous||{},'images'))result.images=previous.images;return preservePackGifts(result,previous);});if(old&&old.variants.some(v=>!ids.has(v.id)))fail(400,'Existing variants cannot be deleted; set stock to zero instead.');C.tx(()=>{db.prepare('INSERT INTO products VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(id,JSON.stringify(p));for(const v of p.variants)db.prepare('INSERT OR IGNORE INTO inventory(variant_id,on_hand) VALUES(?,NULL)').run(v.id);C.audit(user.id,'product.save',id);});return json(res,200,{ok:true});}
if(path==='/api/admin/inventory'){const id=clean(b.variantId,80),quantity=integer(b.onHand),version=integer(b.version),reason=clean(b.reason,300);C.tx(()=>{const v=C.catalogue(user,true).flatMap(p=>p.variants).find(v=>v.id===id);if(!v)fail(404,'Variant not found.');if(quantity<v.reserved)fail(409,'Stock cannot be lower than active reservations.');if(db.prepare('UPDATE inventory SET on_hand=?,version=version+1 WHERE variant_id=? AND version=?').run(quantity,id,version).changes!==1)fail(409,'Inventory changed. Refresh before saving.');C.audit(user.id,'inventory.adjust',id,{quantity,reason});});return json(res,200,{ok:true});}
if(path==='/api/admin/store'){const s=C.setting('store');s.address=clean(b.address,500);s.supportEmail=email(b.supportEmail);s.shippingPaise=integer(b.shippingPaise);if(!Array.isArray(b.serviceStates)||!b.serviceStates.length||b.serviceStates.some(x=>!stateCode(x)))fail(400,'Use supported delivery states.');s.serviceStates=b.serviceStates;C.tx(()=>{C.set('store',s);C.audit(user.id,'store.update','store');});return json(res,200,{ok:true});}
if(path==='/api/admin/tax'){const tax={enabled:b.enabled===true,approved:b.approved===true,sellerStateCode:clean(b.sellerStateCode,2),sellerGstin:typeof b.sellerGstin==='string'?b.sellerGstin.toUpperCase():'',legalName:typeof b.legalName==='string'?b.legalName.trim():'',address:typeof b.address==='string'?b.address.trim():'',shippingRateBps:integer(b.shippingRateBps,0,2800),invoicePrefix:clean(b.invoicePrefix,4)};if(!/^[A-Z0-9]{1,4}$/.test(tax.invoicePrefix))fail(400,'Use up to four letters or digits for invoice prefix.');if(tax.enabled&&(!tax.approved||!/^\d{2}[A-Z0-9]{13}$/.test(tax.sellerGstin)||!tax.legalName||!tax.address||tax.sellerGstin.slice(0,2)!==tax.sellerStateCode))fail(400,'Complete and approve GST setup.');C.tx(()=>{C.set('tax',tax);C.audit(user.id,'tax.update','tax');});return json(res,200,{ok:true});}
if(path==='/api/admin/fulfilment'){const row=db.prepare('SELECT * FROM orders WHERE id=?').get(String(b.id));if(!row)fail(404,'Order not found.');const transitions={unfulfilled:['processing'],processing:['shipped'],shipped:['delivered']};if(row.status!=='paid'||!transitions[row.fulfilment]?.includes(b.status))fail(409,'Invalid fulfilment transition.');const tracking=b.status==='shipped'?clean(b.tracking,200):null;C.tx(()=>{db.prepare('UPDATE orders SET fulfilment=? WHERE id=?').run(b.status,row.id);if(tracking){const old=db.prepare('SELECT * FROM shipments WHERE order_id=?').get(row.id);db.prepare('INSERT INTO shipments VALUES(?,?,?) ON CONFLICT(order_id) DO UPDATE SET data=excluded.data').run(row.id,'shipped',JSON.stringify({...old?JSON.parse(old.data):{},trackingReference:tracking}));}C.audit(user.id,'order.'+b.status,row.id,{tracking});});if(b.status==='delivered')captureReviewDelivery(C,'order',row.id);return json(res,200,{ok:true});}
if(path==='/api/admin/recover-order'){const row=db.prepare('SELECT * FROM orders WHERE id=?').get(String(b.id));if(!row||row.provider_id||row.status!=='provider_review')fail(409,'Order does not need recovery.');if(!/^order_[A-Za-z0-9]+$/.test(b.providerOrderId||''))fail(400,'Invalid provider order ID.');const remote=await razor('orders/'+b.providerOrderId),p=JSON.parse(row.payload);if(remote.receipt!==row.id||remote.amount!==p.totalPaise||remote.currency!=='INR')fail(409,'Provider order does not match this receipt and amount.');C.tx(()=>{db.prepare("UPDATE orders SET provider_id=?,status='pending' WHERE id=? AND provider_id IS NULL").run(b.providerOrderId,row.id);C.audit(user.id,'order.recover',row.id,{providerOrderId:b.providerOrderId});});return json(res,200,{ok:true});}
if(path==='/api/admin/reconcile'){const row=db.prepare('SELECT * FROM orders WHERE id=?').get(String(b.id));if(!row?.provider_id)fail(409,'Unknown provider outcome. Reconcile receipt in Razorpay dashboard; stock remains held.');const remote=await razor('orders/'+row.provider_id+'/payments');const payment=remote.items?.find(x=>x.status==='captured');if(payment){const paid=fulfil(row,payment);C.audit(user.id,'order.reconcile',row.id);return json(res,200,paid);}return json(res,200,{status:row.status,message:'No captured payment found. Reservation retained because this provider order may still be paid.'});}
if(path==='/api/admin/shipping-rates'){if(!shippingReady())fail(503,'Shiprocket is disabled.');const row=db.prepare('SELECT * FROM orders WHERE id=?').get(String(b.id));if(!row)fail(404,'Order not found.');if(!/^[1-9]\d{5}$/.test(b.pickupPostcode||'')||typeof b.weight!=='number'||b.weight<=0||b.weight>1000)fail(400,'Enter a pickup PIN code and packed weight in kg.');const result=await ship.serviceability({pickup_postcode:b.pickupPostcode,delivery_postcode:JSON.parse(row.payload).customer.pincode,cod:'0',weight:String(b.weight)});return json(res,200,{rates:result,courierOptions:courierChoices(result)});}
if(path==='/api/admin/shipping-operation'){if(!shippingReady())fail(503,'Shiprocket is disabled.');const op=b.operation;if(!['awb','pickup','label','manifest'].includes(op))fail(400,'Invalid shipping operation.');let shipment;C.tx(()=>{const row=db.prepare('SELECT * FROM shipments WHERE order_id=?').get(String(b.id));shipment=row?JSON.parse(row.data):null;if(!shipment?.shipmentId)fail(409,'Create a provider shipment first.');shipment.operations ||= {};if(Object.values(shipment.operations).some(v=>!v.completed))fail(409,'A shipping operation is in progress or needs reconciliation.');if(shipment.operations[op])fail(409,'Operation already completed or needs provider reconciliation.');if(op!=='awb'&&!shipment.awb)fail(409,'Assign an AWB first.');if(op==='manifest'&&!shipment.operations.pickup?.completed)fail(409,'Schedule pickup first.');if(op==='awb'&&b.courierId!==undefined)integer(b.courierId,1);shipment.operations[op]={started:new Date().toISOString()};db.prepare('UPDATE shipments SET data=? WHERE order_id=?').run(JSON.stringify(shipment),b.id);});try{const result=await ship[op](shipment.shipmentId,b.courierId);if(op==='awb'){if(result.awb_assign_status!==1||!result.response?.data?.awb_code)fail(502,'AWB result requires reconciliation.');shipment.awb=String(result.response.data.awb_code);}if(op==='pickup'&&result.pickup_status!==1)fail(502,'Pickup result requires reconciliation.');if(op==='label'&&(result.label_created!==1||typeof result.label_url!=='string'||!result.label_url.startsWith('https://')))fail(502,'Label result requires reconciliation.');if(op==='manifest'&&(typeof result.manifest_url!=='string'||!result.manifest_url.startsWith('https://')))fail(502,'Manifest result requires reconciliation.');shipment=JSON.parse(db.prepare('SELECT data FROM shipments WHERE order_id=?').get(b.id).data);if(op==='awb')shipment.awb=String(result.response.data.awb_code);shipment.operations[op]={completed:true,result};db.prepare('UPDATE shipments SET status=?,data=? WHERE order_id=?').run(op+'_completed',JSON.stringify(shipment),b.id);C.audit(user.id,'shipment.'+op,b.id);return json(res,200,{ok:true,result});}catch(e){shipment.operations[op]={review:true};db.prepare("UPDATE shipments SET status='provider_review',data=? WHERE order_id=?").run(JSON.stringify(shipment),b.id);throw e;}}
if(path==='/api/admin/shipment'){if(!shippingReady())fail(503,'Shiprocket is disabled pending credentials and completed testing.');const row=db.prepare('SELECT * FROM orders WHERE id=?').get(String(b.id));if(row?.status!=='paid')fail(409,'Only paid orders can be shipped.');const payload=shipmentPayload(row,b);C.tx(()=>{if(db.prepare('SELECT 1 FROM shipments WHERE order_id=?').get(row.id))fail(409,'Shipment already exists or needs reconciliation.');db.prepare('INSERT INTO shipments VALUES(?,?,?)').run(row.id,'creating','{}');});try{const result=await ship.create(payload);if(!Number.isSafeInteger(result.shipment_id)||!Number.isSafeInteger(result.order_id))fail(502,'Shipping result requires reconciliation.');db.prepare('UPDATE shipments SET status=?,data=? WHERE order_id=?').run('created',JSON.stringify({shipmentId:result.shipment_id,providerOrderId:result.order_id}),row.id);C.audit(user.id,'shipment.create',row.id);return json(res,200,{ok:true});}catch(e){db.prepare("UPDATE shipments SET status='provider_review' WHERE order_id=?").run(row.id);throw e;}}
if(path==='/api/admin/tracking'){const row=db.prepare('SELECT * FROM shipments WHERE order_id=?').get(String(b.id));const shipment=row?JSON.parse(row.data):null;if(!shipment?.shipmentId)fail(409,'No provider shipment to track.');const tracking=await ship.track(shipment.shipmentId);C.tx(()=>{const latest=JSON.parse(db.prepare('SELECT data FROM shipments WHERE order_id=?').get(b.id).data);db.prepare('UPDATE shipments SET data=? WHERE order_id=?').run(JSON.stringify({...latest,tracking}),b.id);});return json(res,200,{tracking});}
fail(404,'Endpoint not found.');}
fail(404,'Endpoint not found.');}
if(u.pathname==='/visual-builder.html'){
 res.setHeader('X-Robots-Tag','noindex,nofollow,noarchive');
 res.setHeader('Content-Security-Policy',String(res.getHeader('Content-Security-Policy')).replace("frame-src https://*.razorpay.com","frame-src 'self' https://*.razorpay.com"));
}
if(u.pathname==='/layout-editor.html'){
 // The editor shell has its own owner sign-in; private APIs still require admin access.
 res.setHeader('X-Robots-Tag','noindex,nofollow,noarchive');
 res.setHeader('Content-Security-Policy',String(res.getHeader('Content-Security-Policy')).replace("frame-src https://*.razorpay.com","frame-src 'self' https://*.razorpay.com"));
}
if(['GET','HEAD'].includes(req.method)&&['/shop','/blog'].includes(u.pathname)){res.writeHead(308,{Location:u.pathname+'.html'+u.search});return res.end();}
if(['GET','HEAD'].includes(req.method)&&process.env.STAGING_MODE!=='true'&&(u.pathname==='/sitemap.xml'||/^\/products\/[a-z0-9-]{1,80}$/.test(u.pathname))){
 const packs=publicPacks(C.catalogue(null),storePublicUrl);
 let result,type;
 if(u.pathname==='/sitemap.xml'){
  const base=readFileSync(resolve(root,'sitemap.xml'),'utf8').replaceAll(officialStoreOrigin,storePublicUrl);
  result=catalogueSitemap(base,packs,storePublicUrl);type='application/xml; charset=utf-8';
 }else{
  const pack=packs.find(item=>item.id===u.pathname.slice('/products/'.length));
  if(!pack)fail(404,'Product not found.');
  result=nonceTemplateScripts(renderManagedWebsite(productDocument(pack,storePublicUrl),updateConfig(C).posts),scriptNonce);type='text/html; charset=utf-8';
 }
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
 return res.end(req.method==='HEAD'?undefined:result);
}
if(!['GET','HEAD'].includes(req.method))fail(405,'Method not allowed.');const path=resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!path.startsWith(root+sep))fail(403,'Forbidden');let file;try{if(!realpathSync(path).startsWith(root+sep))fail(403,'Forbidden');file=readFileSync(path);
if(extname(path)==='.html'){
 // Refresh checkout-critical assets for browsers that cached the prior stock flow.
 const html=file.toString('utf8').replace(/((?:src|href)=["']\/?(?:app\.js|secure-payments\.js|mvn-home-clean\.js|mvn-inline-product-20261116\.js|mvn-cart-entry-20261116\.js|commerce\.css))(?:\?[^"']*)?(["'])/g,'$1?v=20261230-festive-final$2');
 // Apply a single versioned presentation layer to public storefront pages only.
 // The distinct URL refreshes cached CSS without touching private admin tools.
 const storefrontPaths=new Set(['/','/index.html','/shop.html','/dealer.html','/wholesale-account.html','/account.html','/account-recovery.html','/track-order.html','/support.html','/about.html','/contact.html','/certificate.html','/brands.html','/offers.html','/blog.html','/shipping.html','/returns.html','/privacy.html','/terms.html','/reviews.html','/review-request.html']);
 const storefront=storefrontPaths.has(u.pathname)||Object.hasOwn(PRODUCT_PAGE_IDS,u.pathname);
 const themed=storefront
  ?html.replace(/<html\b/i,'<html data-mvn-storefront="20261230"').replace(/<\/head>/i,'<link rel="stylesheet" href="/mvn-storefront-20261230.css?v=10-athletic"></head>')
  :html;
 // Desktop navigation is separate from the approved mobile menu. Its base
 // display is none; only the >=1024px stylesheet makes it visible.
 const desktopNav='<nav class="mvn-desktop-navigation" aria-label="Desktop store navigation" style="display:none"><a href="/shop.html">Shop</a><a href="/#christmas-combos">Combos &amp; offers</a><a href="/dealer.html">Wholesale</a><a href="/certificate.html">Verify authenticity</a></nav>';
 const presentation=['/','/index.html','/shop.html'].includes(u.pathname)
  ?themed.replace('<div class="head-actions">',desktopNav+'<div class="head-actions">')
  :themed;
 const eventPage=u.pathname==='/john-lucas-meet-greet.html';
 const eventStorefront=['/','/index.html','/shop.html','/brands.html','/offers.html'].includes(u.pathname)||Object.hasOwn(PRODUCT_PAGE_IDS,u.pathname);
 const eventHome=['/','/index.html'].includes(u.pathname);
 const eventPreview=['visual_builder','homepage_editor','carousel_preview'].some(key=>u.searchParams.has(key));
 let eventHtml=presentation;
 if(eventPage)eventHtml=renderMeetGreetPage(presentation);
 else if(eventStorefront&&!eventPreview)eventHtml=renderManagedWebsite(presentation,updateConfig(C).posts,{home:eventHome});
 file=Buffer.from(nonceTemplateScripts(eventHtml,scriptNonce));
}
if(['/', '/index.html'].includes(u.pathname)){
 const design=C.setting('homepagePublishedV2');
 const serialized=JSON.stringify(design).replace(/</g,'\\u003c');
 const publishedCarousel=C.setting('homepageCarouselPublishedV1');
 const carousel=u.searchParams.get('carousel_preview')==='1'?(C.setting('homepageCarouselDraftV1')||publishedCarousel||defaultCarousel):(publishedCarousel||defaultCarousel);
 const mediaCarousel=carouselMedia(carousel);
 const editing=u.searchParams.get('homepage_editor')==='1';
 if(!editing&&u.searchParams.get('visual_builder')!=='1'&&u.searchParams.get('carousel_preview')!=='1'&&Array.isArray(mediaCarousel.slides)){
  const essentials=mediaCarousel.slides.find(slide=>slide.id==='globtech-essentials');
  const forceOne=mediaCarousel.slides.find(slide=>slide.id==='force-one');
  if(essentials){
   // Keep the current seasonal campaign visible on the first public slide.
   const now=new Date();
   if(now.getTime()<Date.parse('2027-01-01T00:00:00+05:30')&&now.getTime()>=Date.parse('2026-12-01T00:00:00+05:30')){
    const original=carouselMedia(defaultCarousel).slides.find(slide=>slide.id==='globtech-essentials');
    if(original)essentials.images=original.images;
    essentials.name='Globe-Tech Christmas Offers';
    essentials.eyebrow='CHRISTMAS SPECIAL · CANADIAN BRAND';
    essentials.title='CHRISTMAS';
    essentials.highlight='SPECIAL.';
    essentials.description='Limited-time Christmas offers. One free shaker with every Globe-Tech product.';
    essentials.button='VIEW CHRISTMAS OFFERS';
    essentials.href='/#mvn-christmas-offers';
   }
   const globtechIndex=mediaCarousel.slides.indexOf(essentials);
   if(globtechIndex>0)mediaCarousel.slides.unshift(mediaCarousel.slides.splice(globtechIndex,1)[0]);
  }
 }
 const carouselJSON=JSON.stringify(mediaCarousel).replace(/</g,'\\u003c');
 let html=file.toString('utf8').replace('</body>',`<script nonce="${scriptNonce}" type="application/json" id="mvnCarouselState">${carouselJSON}</script><script nonce="${scriptNonce}" type="application/json" id="mvnHomepageDesign">${serialized}</script><script nonce="${scriptNonce}" src="/homepage-design.js?v=20261229-sale-editor" defer></script></body>`);
 if(editing)html=html.replace('<body ','<body data-homepage-editor="true" ');
 if(!editing&&u.searchParams.get('visual_builder')!=='1'&&u.searchParams.get('carousel_preview')!=='1'){
  const time=Date.now(),start=Date.parse('2026-12-01T00:00:00+05:30'),end=Date.parse('2027-01-01T00:00:00+05:30');
  html=html.replace('<body ','<body data-mvn-holiday="'+(time>=start&&time<end?'active':time>=end?'ended':'inactive')+'" ');
 }
 if(!editing)html=optimizeHomeAssets(renderInitialCarousel(html,mediaCarousel));
 file=Buffer.from(html);
}
// Safe visual presentation layer: draft in owner iframe, published presentation on public pages.
const builderPage=canonicalBuilderPage(u.pathname);
if(builderPage){
 const builderPreview=u.searchParams.get('visual_builder')==='1';
 const config=builderPreview
  ?(C.setting('visualBuilderDraftV1')||C.setting('visualBuilderPublishedV1'))
  :C.setting('visualBuilderPublishedV1');
 if(builderPreview||(config?.pages?.[builderPage]?.length)){
  const serialized=JSON.stringify(config||{version:1,pages:{}}).replace(/</g,'\\u003c');
  let html=file.toString('utf8');
  if(builderPreview)html=html.replace(/<html\b/i,'<html data-mvn-visual-builder="edit"');
  html=html.replace('</body>','<script nonce="'+scriptNonce+'" type="application/json" id="mvnVisualBuilderConfig">'+serialized+'</script><script nonce="'+scriptNonce+'" src="/site-builder-runtime.js?v=20261229-sale-editor" defer></script></body>');
  file=Buffer.from(html,'utf8');
 }
}
if(u.pathname==='/review-request.html'){res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex,nofollow,noarchive');}
if(u.pathname==='/reviews.html')file=Buffer.from(file.toString('utf8').replace('<!-- MVN_REVIEW_HUB -->',reviewHub(C)));
if(PRODUCT_PAGE_IDS[u.pathname]){
 const productId=PRODUCT_PAGE_IDS[u.pathname].id;
 const approved=reviewRows(C,productId);
 const productHtml=buildProductFragments(u.pathname,C.catalogue(null),approved,{selectedPack:u.searchParams.get('pack')});
 if(productHtml){
  const html=file.toString('utf8')
    .replace('<!-- MVN_PRODUCT_SEO -->',nonceTemplateScripts(productHtml.schema,scriptNonce))
    .replace('<!-- MVN_NITRO_GALLERY -->',productHtml.gallery||'')
    .replace('<!-- MVN_PRODUCT_DETAILS -->',productHtml.content+googleReviewPanel(C));
  file=Buffer.from(html,'utf8');
 }
}
if(storePublicUrl!==previousStoreOrigin&&['/','/index.html','/robots.txt','/sitemap.xml'].includes(u.pathname))file=Buffer.from(file.toString('utf8').replaceAll(previousStoreOrigin,storePublicUrl).replaceAll(officialStoreOrigin,storePublicUrl));// Keep the staging status visible to operators, away from customer pages.
if(process.env.STAGING_MODE==='true'&&u.pathname==='/admin.html'){
 const banner='PRIVATE STAGING · TEST DATA ONLY · PAYMENTS AND SHIPPING DISABLED';
 file=Buffer.from(file.toString('utf8').replace(/<body(?:\s[^>]*)?>/i,openTag=>`${openTag}<div class="staging-banner owner-preview-status" role="status" title="${banner}" aria-label="${banner}">Preview</div>`));
}}catch(e){if(e instanceof Problem)throw e;fail(404,'Page not found.');}const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.woff2':'font/woff2','.svg':'image/svg+xml','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8'};// Static files only: HTML, authenticated responses, generated review data,
// API routes and owner previews remain no-store. Product media may be replaced,
// so only dated media/icons get the longest cache period.
const extension=extname(path);
// Versioned, same-origin campaign media: support browser byte-range requests
// without changing product-image or authenticated response handling.
if(extension==='.mp4'&&/^\/assets\/mvn-campaign\/(?:new-year|regular)-(?:desktop|mobile)-20261231\.mp4$/.test(u.pathname)){
 const size=file.length,range=req.headers.range;
 const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'public, max-age=31536000, immutable'};
 if(range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  let start=match&&match[1]?Number(match[1]):null,end=match&&match[2]?Number(match[2]):null;
  if(match&&start===null&&end>0){start=Math.max(0,size-end);end=size-1;}
  else if(start!==null)end=end===null?size-1:Math.min(end,size-1);
  if(!match||start===null||end===null||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start){
   res.writeHead(416,{...headers,'Content-Range':'bytes */'+size});return res.end();
  }
  res.writeHead(206,{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1});return res.end(req.method==='HEAD'?undefined:file.subarray(start,end+1));
 }
 res.writeHead(200,{...headers,'Content-Length':size});return res.end(req.method==='HEAD'?undefined:file);
}

if(process.env.STAGING_MODE!=='true'){
 if(['/secure-payments.js','/app.js','/mvn-inline-product-20261116.js','/mvn-cart-entry-20261116.js','/mvn-home-clean.js','/admin-updates.js','/admin-layout.js','/store-updates.js'].includes(u.pathname)){
  res.setHeader('Cache-Control','no-store');
 }else if(extension==='.woff2'){
  res.setHeader('Cache-Control','public, max-age=604800, must-revalidate');
 }else if(['.css','.js'].includes(extension)){
  const versioned=u.searchParams.has('v')||/mvn-shopping-bundle-\d+\.css$/.test(u.pathname);
  res.setHeader('Cache-Control',versioned?'public, max-age=604800, must-revalidate':'public, max-age=86400, must-revalidate');
 }else if(/\.(?:png|jpe?g|webp|avif|svg|ico)$/.test(u.pathname)&&
   /^(?:\/assets\/|\/icons\/|\/mvn-|\/max-volume-)/.test(u.pathname)){
  const dated=/20\d{6}/.test(u.pathname)||u.pathname.startsWith('/icons/');
  res.setHeader('Cache-Control',dated?'public, max-age=2592000, must-revalidate':'public, max-age=604800, must-revalidate');
 }
}
// Compress text assets; never recompress existing WebP, AVIF, PNG or JPEG.
// The Vary header keeps CDN/browser variants separate and correctly reusable.
// Private staging is an exact source preview. Production delivers the 300 DPI
// metadata standard; originals remain byte-exact for owner verification.
if(process.env.STAGING_MODE!=='true'){
 if(['.png','.jpg','.jpeg','.webp'].includes(extension))file=normalizeImageDensity(file);
 else if(['.html','.svg'].includes(extension)&&file.includes('data:image/'))file=Buffer.from(normalizeEmbeddedMedia(file.toString('utf8')));
 if(extension==='.html'&&!u.searchParams.has('homepage_editor')&&!u.searchParams.has('visual_builder')&&!u.searchParams.has('carousel_preview')&&file.includes('assets/homepage/')){
  file=Buffer.from(file.toString('utf8').replace(/(\/?assets\/homepage\/[a-f0-9]{64}\.(?:png|jpg|webp))(?![?a-zA-Z0-9.])/g,'$1?dpi=300'));
 }
}
let payload=file;
if(['.css','.js','.svg','.json','.xml'].includes(extension)&&file.length>1024&&
   ['GET','HEAD'].includes(req.method)){
 const accepts=String(req.headers['accept-encoding']||'');
 const algorithm=/\bbr\b/.test(accepts)?'br':/\bgzip\b/.test(accepts)?'gzip':null;
 if(algorithm){
  const cacheKey=path+'|'+algorithm;
  const modified=statSync(path).mtimeMs;
  const cached=staticCompressionCache.get(cacheKey);
  if(cached&&cached.modified===modified){
   payload=cached.payload;
  }else{
   payload=algorithm==='br'
    ?brotliCompressSync(file,{params:{[zlibConstants.BROTLI_PARAM_QUALITY]:4}})
    :gzipSync(file,{level:6});
   staticCompressionCache.delete(cacheKey);
   if(staticCompressionCache.size>=96)staticCompressionCache.delete(staticCompressionCache.keys().next().value);
   staticCompressionCache.set(cacheKey,{modified,payload});
  }
  res.setHeader('Content-Encoding',algorithm);
 }
 res.setHeader('Vary','Accept-Encoding');
}
res.writeHead(200,{'Content-Type':mime[extension]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:payload);
}catch(e){if(!(e instanceof Problem)&&!(e instanceof SyntaxError))console.error('Request failed:',e.code||e.name);json(res,e instanceof Problem?e.status:e instanceof SyntaxError?400:500,{error:e instanceof Problem?e.message:e instanceof SyntaxError?'Invalid request.':'Request could not be completed. Contact support before retrying.'});}});
function validImages(value){
 if(value===null)return [];
 if(!Array.isArray(value)||value.length>20)fail(400,'Add up to 20 product photos.');
 const seen=new Set();
 return value.flatMap((entry,index)=>{
  const src=validImage(typeof entry==='string'?entry:entry?.src);
  if(!src)fail(400,'Each product photo needs an approved image path.');
  if(seen.has(src))return [];seen.add(src);
  return [{src,label:typeof entry==='object'&&entry?.label?clean(entry.label,80):'View '+(index+1),alt:typeof entry==='object'&&entry?.alt?clean(entry.alt,300):''}];
 });
}
function validImage(value){
 if(value===undefined||value===null||value==='')return null;
 value=clean(value,500);
 const local=/^assets\/[a-zA-Z0-9_.\/-]+\.(png|jpg|jpeg|webp)$/.test(value);
 const legacy=/^https:\/\/revakanya\.com\/assets\/imgs\/[^<>"']+$/.test(value);
 const official=/^https:\/\/(?:www\.)?unicornproseries\.com\/wp-content\/uploads\/\d{4}\/\d{2}\/[a-zA-Z0-9_.\/-]+\.(?:png|jpe?g|webp)$/.test(value);
 const atn=/^https:\/\/(?:cdn\.shopify\.com\/s\/files\/1\/0721\/6073\/9467\/files\/|alltimenutrition\.in\/cdn\/shop\/files\/)[a-zA-Z0-9_.-]+\.(?:png|jpe?g|webp)(?:\?v=\d+(?:&width=\d+)?)?$/.test(value);
 if((!local&&!legacy&&!official&&!atn)||value.includes('..'))fail(400,'Use an approved local asset or manufacturer image.');
 return value;
}
startLocalBackupScheduler();
const stopMarketing=startMarketingScheduler(C);
const stopReviewRequestsScheduler=startReviewRequestScheduler(C);
const stopDriveBackup=startDriveBackupScheduler(resolve(process.env.DATA_DIR||'runtime'));
const stopOrderAlerts=startOrderAlertScheduler(C);
const stopOrderMessages=startOrderMessageScheduler(C);
server.requestTimeout=30000;server.headersTimeout=15000;const portArg=process.argv.indexOf('--port');server.listen(Number(portArg>=0?process.argv[portArg+1]:process.env.PORT)||3000,process.env.HOST||'0.0.0.0',()=>{console.log('Store running at '+origin);if(process.env.SHIPROCKET_PROBE_ENABLED==='true'&&process.env.STAGING_MODE!=='true'&&process.env.NODE_ENV==='production'&&origin==='https://maxvolumenutriton.shop')void probeShiprocketConnection().then(result=>console.log('Shiprocket read-only probe: '+JSON.stringify(result))).catch(()=>console.log('Shiprocket read-only probe: unexpected failure'));});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{stopMarketing();stopReviewRequestsScheduler();stopDriveBackup?.();stopOrderAlerts();stopOrderMessages();server.close(()=>{db.close();process.exit(0);});});
