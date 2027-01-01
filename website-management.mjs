import {activeUpdates} from './store-updates.mjs';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={stock:'Fresh stock',launch:'Brand launch',deal:'Special offer',news:'From MVN',event:'Meet & Greet'};
export function websiteSlots(posts,now=Date.now()){
 const live=activeUpdates(posts,'web',now);
 const placement=p=>p.placement||'both';
 return {strip:live.find(p=>['strip','both'].includes(placement(p))),opening:live.find(p=>placement(p)==='opening'),banners:live.filter(p=>['banner','both'].includes(placement(p))).slice(0,3)};
}
const styles=`<style id="mvn-owner-website-style">
#mvn-owner-announcement{display:block!important;position:relative!important;inset:auto!important;transform:none!important;box-sizing:border-box;width:100%;height:auto!important;max-height:none!important;z-index:auto!important;margin:0;padding:0!important;border-bottom:1px solid #bf9964;background:#111;color:#fff;font:700 13px/1.35 Arial,sans-serif;text-align:center}
#mvn-owner-announcement .mvn-owner-strip-inner{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 14px;min-height:44px;padding:9px 12px;color:#fff!important;text-decoration:none!important}
#mvn-owner-announcement strong{color:#e9c793;text-transform:uppercase;letter-spacing:.045em}
#mvn-owner-announcement .mvn-owner-strip-link{text-decoration:underline;text-underline-offset:3px}
#mvn-managed-opening,#mvn-managed-banners{display:block!important;box-sizing:border-box;width:100%;max-width:none;margin:0 auto;padding:0}
#mvnSaleHero[data-mvn-managed-opening]{display:none!important}
.mvn-managed-panel{box-sizing:border-box;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(18px,4vw,56px);width:100%;padding:clamp(18px,3vw,38px);background:radial-gradient(ellipse at 77% 42%,#3d2616 0%,#1b1511 40%,#100e0c 77%);border:1px solid #967044;color:#fff;text-align:left;margin:0 0 14px}
.mvn-managed-panel.mvn-managed-text-only{grid-template-columns:1fr}
.mvn-managed-panel *{box-sizing:border-box}
.mvn-managed-copy{min-width:0}
.mvn-managed-copy .mvn-managed-eyebrow{margin:0 0 10px;color:#edcb99;font:700 clamp(10px,1.1vw,14px)/1.35 Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase}
.mvn-managed-copy .mvn-managed-title{display:block!important;font-family:'MVN Athletic','Arial Narrow',Arial,sans-serif!important;font-size:clamp(42px,6.5vw,82px)!important;font-weight:800!important;line-height:.96!important;text-transform:uppercase!important;color:#f2c880!important;letter-spacing:-.01em!important;margin:0 0 14px!important;overflow-wrap:anywhere}
.mvn-managed-copy .mvn-managed-body{font:600 clamp(12px,1.45vw,18px)/1.5 Arial,sans-serif;color:#fff;margin:0 0 16px;white-space:pre-line;overflow-wrap:anywhere}
.mvn-managed-copy .mvn-managed-cta{display:inline-flex;min-height:44px;align-items:center;background:#efc487;color:#111!important;padding:10px 18px;border:1px solid #efc487;border-radius:2px;font:800 16px/1.2 'MVN Athletic','Arial Narrow',Arial,sans-serif;text-transform:uppercase;text-decoration:none!important}
.mvn-managed-media{position:relative;display:block;width:100%;min-width:0;aspect-ratio:3/2;margin:0;overflow:hidden;border:1px solid #91734f;border-radius:3px;background:#21170f}
.mvn-managed-media img,.mvn-managed-media video{position:absolute;inset:0;display:block!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:contain;background:#21170f}
.mvn-managed-media[data-fit="cover"] img{object-fit:cover!important}
.mvn-managed-media[data-fit="event"] img{object-fit:cover!important;object-position:50% 67%!important}
#mvn-managed-opening .mvn-managed-panel{grid-template-columns:1fr;gap:12px;padding:14px}
#mvn-managed-opening .mvn-managed-media{aspect-ratio:5/2}
#mvn-managed-opening .mvn-managed-copy .mvn-managed-title{font-size:clamp(28px,4vw,52px)!important}
@media(max-width:700px){#mvn-owner-announcement .mvn-owner-strip-inner{font-size:11px;gap:3px 8px}#mvn-owner-announcement strong{font-size:12px;flex-basis:100%}.mvn-managed-panel{grid-template-columns:minmax(0,1fr) minmax(0,46%);gap:11px;padding:14px 12px}.mvn-managed-copy .mvn-managed-eyebrow{font-size:9px;letter-spacing:.05em;margin-bottom:7px}.mvn-managed-copy .mvn-managed-title{font-size:clamp(27px,8.6vw,52px)!important;margin-bottom:8px!important}.mvn-managed-copy .mvn-managed-body{font-size:11px;line-height:1.35;margin-bottom:8px}.mvn-managed-copy .mvn-managed-cta{font-size:12px;min-height:38px;padding:7px 10px}#mvn-managed-opening .mvn-managed-media{aspect-ratio:1/1}}
</style>`;
function strip(post){
 const title=post.kind==='event'?post.title+' · '+(labels.event):post.title;
 const message=post.stripText||post.body.split('\n')[0].slice(0,120);
 const contents='<strong>'+esc(title)+'</strong><span>'+esc(message)+'</span>'+(post.href?'<span class="mvn-owner-strip-link">'+esc(post.button)+'</span>':'');
 return '<div id="mvn-owner-announcement" role="region" aria-label="Store announcement">'+(post.href?'<a class="mvn-owner-strip-inner" href="'+esc(post.href)+'">'+contents+'</a>':'<div class="mvn-owner-strip-inner">'+contents+'</div>')+'</div>';
}
function panel(post,opening=false){
 const video=post.video,photo=post.image;
 const media=video?'<video controls muted playsinline loop preload="metadata" data-mvn-owner-video'+(photo?' poster="/'+esc(photo)+'"':'')+' src="/'+esc(video)+'" aria-label="'+esc(post.title)+'"></video>':photo?'<img src="/'+esc(photo)+'" alt="'+esc(post.imageAlt)+'" decoding="async" loading="'+(opening?'eager':'lazy')+'">':'';
 const figure=media?'<figure class="mvn-managed-media" data-fit="'+esc(post.imageFit||'contain')+'">'+(photo&&!video&&post.href?'<a href="'+esc(post.href)+'" aria-label="'+esc(post.button)+'">'+media+'</a>':media)+'</figure>':'';
 const copy='<div class="mvn-managed-copy"><p class="mvn-managed-eyebrow">'+esc(post.eyebrow||labels[post.kind]||'From MVN')+'</p><h2 class="mvn-managed-title">'+esc(post.title)+'</h2><p class="mvn-managed-body">'+esc(post.body)+'</p>'+(post.href?'<a class="mvn-managed-cta" href="'+esc(post.href)+'">'+esc(post.button)+' →</a>':'')+'</div>';
 return '<section class="mvn-managed-panel'+(media?'':' mvn-managed-text-only')+'" data-update-id="'+esc(post.id)+'">'+(opening?figure+copy:copy+figure)+'</section>';
}
export function renderManagedWebsite(html,posts,{home=false,now=Date.now()}={}){
 if(html.includes('id="mvn-owner-website-style"'))return html;
 const slots=websiteSlots(posts,now),hasHome=home&&(slots.opening||slots.banners.length);
 if(!slots.strip&&!hasHome)return html;
 let output=html.replace(/<\/head>/i,styles+'</head>');
 if(slots.strip){
  const announcement=strip(slots.strip),current=/<div class="announce" role="region" aria-label="Store announcement">[\s\S]*?<\/div>/i;
  output=current.test(output)?output.replace(current,announcement):/<header\b/i.test(output)?output.replace(/<header\b/i,announcement+'<header'):output.replace(/<body\b[^>]*>/i,tag=>tag+announcement);
 }
 if(hasHome){
  const markup=(slots.opening?'<div id="mvn-managed-opening">'+panel(slots.opening,true)+'</div>':'')+(slots.banners.length?'<div id="mvn-managed-banners">'+slots.banners.map(p=>panel(p)).join('')+'</div>':'');
  output=output.replace(/<div\b[^>]*\bid="main-content"[^>]*>/i,tag=>tag+markup);
  if([slots.opening,...slots.banners].some(p=>p?.video))output=output.replace(/<\/body>/i,'<script src="/managed-website-video.js?v=1" defer></script></body>');
 }
 return output;
}
