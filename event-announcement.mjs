// John Lucas Meet & Greet: calendar days January 1–12 inclusive, India time.
const startsAt=Date.parse('2027-01-01T00:00:00+05:30');
const endsAt=Date.parse('2027-01-13T00:00:00+05:30');
export function meetGreetActive(now=Date.now()){
 return now>=startsAt&&now<endsAt;
}
const styling='<style id="mvn-meet-greet-style">#mvn-meet-greet-announcement{display:block!important;box-sizing:border-box;background:#111;color:#fff;border-bottom:1px solid #bf9964;margin:0;width:100%;font-family:Arial,sans-serif}#mvn-meet-greet-announcement>a{display:flex;box-sizing:border-box;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px 14px;min-height:44px;padding:9px 14px;color:#fff!important;text-align:center;text-decoration:none!important;font-size:13px;line-height:1.35;font-weight:700}#mvn-meet-greet-announcement .mvn-event-title{color:#e9c793;font-weight:900;letter-spacing:.05em}#mvn-meet-greet-announcement .mvn-event-link{color:#fff;text-decoration:underline;text-underline-offset:3px}#mvn-meet-greet-announcement>a:focus-visible{outline:2px solid #e9c793;outline-offset:-3px}@media(max-width:600px){#mvn-meet-greet-announcement>a{column-gap:7px;row-gap:3px;padding:8px 10px;font-size:11px}#mvn-meet-greet-announcement .mvn-event-title{flex-basis:100%;font-size:13px}}</style>';
const strip='<aside id="mvn-meet-greet-announcement" aria-label="Upcoming event"><a href="/john-lucas-meet-greet.html"><span class="mvn-event-title">JOHN LUCAS MEET &amp; GREET</span><span>12 JAN 2027 · 6 PM · KELAMBAKKAM, CHENNAI</span><span class="mvn-event-link">View event</span></a></aside>';
export function renderMeetGreetAnnouncement(html,now=Date.now()){
 if(!meetGreetActive(now)||html.includes('id="mvn-meet-greet-announcement"'))return html;
 // On the homepage, reuse the existing announcement position. On shop/pack
 // pages without that strip, insert it directly before the existing header.
 const current=/<div class="announce" role="region" aria-label="Store announcement">[\s\S]*?<\/div>/i;
 let updated=current.test(html)?html.replace(current,strip):/<header\b/i.test(html)?html.replace(/<header\b/i,strip+'<header'):html.replace(/<body\b[^>]*>/i,tag=>tag+strip);
 return updated.replace(/<\/head>/i,styling+'</head>');
}
export function renderMeetGreetPage(html,now=Date.now()){
 const status=meetGreetActive(now)?'Tuesday, 12 January 2027 · 6:00 PM IST':now<startsAt?'Announcement opens on 1 January 2027.':'This event announcement has ended.';
 return html.replace('<!-- MVN_EVENT_STATUS -->',status);
}

// Put the scheduled event on the first screen while leaving the sale campaign
// in its existing position below it. Reuse the exact supplied poster.
const heroStyling=`<style id="mvn-meet-greet-hero-style">
#main-content #mvn-meet-greet-hero{box-sizing:border-box;display:block!important;width:100%;max-width:none;margin:0 auto 18px;padding:0;background:#100e0c;color:#fff;border-top:1px solid #967044;border-bottom:1px solid #967044;isolation:isolate}
#mvn-meet-greet-hero *{box-sizing:border-box}
#mvn-meet-greet-hero .mvn-meet-greet-panel{position:relative;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,.65fr);align-items:center;gap:clamp(24px,5vw,90px);width:100%;max-width:1200px;margin:0 auto;padding:clamp(22px,4vw,48px) clamp(24px,5vw,64px);color:#fff!important;text-decoration:none!important;background:radial-gradient(ellipse at 77% 42%,#3d2616 0%,#1b1511 40%,#100e0c 77%)}
#mvn-meet-greet-hero .mvn-event-copy{min-width:0;text-align:left}
#mvn-meet-greet-hero .mvn-event-brand{color:#edcb99;font:700 clamp(11px,1.1vw,14px)/1.35 Arial,sans-serif;letter-spacing:.13em;text-transform:uppercase;margin:0 0 15px}
#mvn-meet-greet-hero .mvn-event-lead{font:800 clamp(23px,3vw,38px)/1 'MVN Athletic','Arial Narrow',Arial,sans-serif;color:white;letter-spacing:.045em;text-transform:uppercase;margin:0 0 4px}
#mvn-meet-greet-hero h2#mvn-meet-greet-heading{display:block;font-family:'MVN Athletic','Arial Narrow',Arial,sans-serif!important;font-size:clamp(54px,8vw,112px)!important;font-weight:800!important;letter-spacing:-.01em!important;line-height:.91!important;text-transform:uppercase;color:#f2c880!important;margin:0 0 20px!important;overflow-wrap:normal}
#mvn-meet-greet-hero .mvn-event-date{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;border-top:1px solid #8f7049;border-bottom:1px solid #8f7049;width:fit-content;padding:11px 0;margin:0 0 16px;color:#fff;font:800 clamp(15px,2vw,25px)/1.2 'MVN Athletic','Arial Narrow',Arial,sans-serif;letter-spacing:.035em}
#mvn-meet-greet-hero .mvn-event-time{color:#edcb99}
#mvn-meet-greet-hero .mvn-event-venue{font:700 clamp(13px,1.5vw,18px)/1.35 Arial,sans-serif;color:white;margin:0 0 19px}
#mvn-meet-greet-hero .mvn-event-venue small{display:block;color:#c6bbaa;font:400 .85em/1.5 Arial,sans-serif}
#mvn-meet-greet-hero .mvn-event-cta{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:44px;background:#efc487;color:#111;border:1px solid #efc487;border-radius:2px;padding:11px 21px;font:800 16px/1.2 'MVN Athletic','Arial Narrow',Arial,sans-serif;letter-spacing:.055em;text-transform:uppercase}
#mvn-meet-greet-hero .mvn-event-poster{display:flex;justify-content:center;align-items:center;min-width:0;margin:0;padding:0}
#mvn-meet-greet-hero .mvn-event-poster img{display:block;width:auto;height:auto;max-width:100%;max-height:clamp(310px,35vw,445px);object-fit:contain;border:1px solid #91734f;box-shadow:0 12px 38px #0008;border-radius:3px}
#mvn-meet-greet-hero a:focus-visible{outline:2px solid #f2c880;outline-offset:-3px}
@media(max-width:700px){
 #main-content #mvn-meet-greet-hero{margin:0 auto 10px}
 #mvn-meet-greet-hero .mvn-meet-greet-panel{grid-template-columns:minmax(0,1fr) minmax(0,43%);gap:12px;padding:17px 14px;background:radial-gradient(ellipse at 76% 45%,#3d2616 0%,#19130f 59%,#100e0c 90%)}
 #mvn-meet-greet-hero .mvn-event-brand{font-size:10px;letter-spacing:.075em;margin:0 0 10px}
 #mvn-meet-greet-hero .mvn-event-lead{font-size:clamp(20px,5.8vw,31px);line-height:1.02;margin-bottom:4px}
 #mvn-meet-greet-hero h2#mvn-meet-greet-heading{font-size:clamp(37px,10.8vw,62px)!important;line-height:.94!important;margin:0 0 12px!important}
 #mvn-meet-greet-hero .mvn-event-date{font-size:clamp(13px,4.3vw,20px);gap:3px 6px;padding:8px 0;margin:0 0 10px}
 #mvn-meet-greet-hero .mvn-event-venue{font-size:12px;line-height:1.3;margin:0 0 12px}
 #mvn-meet-greet-hero .mvn-event-venue small{font-size:11px}
 #mvn-meet-greet-hero .mvn-event-cta{font-size:14px;padding:8px 10px;gap:6px;min-height:44px}
 #mvn-meet-greet-hero .mvn-event-poster img{max-height:350px;width:100%;height:auto}
}
@media(max-width:350px){
 #mvn-meet-greet-hero .mvn-meet-greet-panel{gap:9px;padding:14px 10px;grid-template-columns:minmax(0,1fr) minmax(0,40%)}
 #mvn-meet-greet-hero .mvn-event-venue{font-size:11px}
}
</style>`;
export function meetGreetPosterSource(eventPage){
 return eventPage.match(/<img\s+class="poster"\s+src="(data:image\/webp;base64,[A-Za-z0-9+/=]+)"/)?.[1]||'';
}
export function renderMeetGreetHero(html,posterSrc,now=Date.now()){
 if(!meetGreetActive(now)||html.includes('id="mvn-meet-greet-hero"'))return html;
 if(!/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(posterSrc||''))return renderMeetGreetAnnouncement(html,now);
 const slot=/<div\b[^>]*\bid="main-content"[^>]*>/i;
 if(!slot.test(html))return renderMeetGreetAnnouncement(html,now);
 const hero='<section id="mvn-meet-greet-hero" aria-labelledby="mvn-meet-greet-heading"><a class="mvn-meet-greet-panel" href="/john-lucas-meet-greet.html"><div class="mvn-event-copy"><p class="mvn-event-brand">ONE SCIENCE NUTRITION</p><p class="mvn-event-lead">Meet &amp; Greet</p><h2 id="mvn-meet-greet-heading">John Lucas</h2><div class="mvn-event-date"><time datetime="2027-01-12T18:00:00+05:30">12 JAN 2027 · TUE</time><span class="mvn-event-time">6:00 PM IST</span></div><p class="mvn-event-venue">VB Fitness and Supplements<small>Kelambakkam, Chennai</small></p><span class="mvn-event-cta">View event details <span aria-hidden="true">→</span></span></div><figure class="mvn-event-poster"><img src="'+posterSrc+'" width="958" height="1960" alt="Original John Lucas Meet and Greet poster" loading="eager" decoding="async" fetchpriority="high"></figure></a></section>';
 return html.replace(slot,tag=>tag+hero).replace(/<\/head>/i,heroStyling+'</head>');
}
