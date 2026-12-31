// John Lucas Meet & Greet: calendar days January 1–12 inclusive, India time.
const startsAt=Date.parse('2027-01-01T00:00:00+05:30');
const endsAt=Date.parse('2027-01-13T00:00:00+05:30');
export function meetGreetActive(now=Date.now()){
 return now>=startsAt&&now<endsAt;
}
const styling='<style id="mvn-meet-greet-style">#mvn-meet-greet-announcement{display:block!important;position:relative!important;inset:auto!important;transform:none!important;height:auto!important;max-height:none!important;padding:0!important;z-index:auto!important;box-sizing:border-box;background:#111;color:#fff;border-bottom:1px solid #bf9964;margin:0;width:100%;font-family:Arial,sans-serif}#mvn-meet-greet-announcement>a{display:flex;box-sizing:border-box;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px 14px;min-height:44px;padding:9px 14px;color:#fff!important;text-align:center;text-decoration:none!important;font-size:13px;line-height:1.35;font-weight:700}#mvn-meet-greet-announcement .mvn-event-title{color:#e9c793;font-weight:900;letter-spacing:.05em}#mvn-meet-greet-announcement .mvn-event-link{color:#fff;text-decoration:underline;text-underline-offset:3px}#mvn-meet-greet-announcement>a:focus-visible{outline:2px solid #e9c793;outline-offset:-3px}@media(max-width:600px){#mvn-meet-greet-announcement>a{column-gap:7px;row-gap:3px;padding:8px 10px;font-size:11px}#mvn-meet-greet-announcement .mvn-event-title{flex-basis:100%;font-size:13px}}</style>';
const strip='<div id="mvn-meet-greet-announcement" role="region" aria-label="Upcoming event"><a href="/john-lucas-meet-greet.html"><span class="mvn-event-title">JOHN LUCAS MEET &amp; GREET</span><span>12 JAN 2027 · 6 PM · KELAMBAKKAM, CHENNAI</span><span class="mvn-event-link">View event</span></a></div>';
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

// Keep the original photo intact: only the homepage framing is a landscape crop.
// The clean homepage places this panel directly after the campaign video.
const heroStyling=`<style id="mvn-meet-greet-hero-style">
#main-content #mvn-meet-greet-hero{box-sizing:border-box;display:block!important;width:100%;max-width:none;margin:0 auto 18px;padding:0;background:#100e0c;color:#fff;border-top:1px solid #967044;border-bottom:1px solid #967044;isolation:isolate}
#mvn-meet-greet-hero *{box-sizing:border-box}
#mvn-meet-greet-hero .mvn-meet-greet-panel{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(18px,4vw,56px);width:100%;max-width:1200px;margin:0 auto;padding:clamp(18px,3vw,38px);color:#fff!important;text-decoration:none!important;background:radial-gradient(ellipse at 77% 42%,#3d2616 0%,#1b1511 40%,#100e0c 77%)}
#mvn-meet-greet-hero .mvn-event-copy{min-width:0;text-align:left}
#mvn-meet-greet-hero .mvn-event-brand{color:#edcb99;font:700 clamp(10px,1.1vw,14px)/1.35 Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;margin:0 0 12px}
#mvn-meet-greet-hero .mvn-event-lead{font:800 clamp(20px,2.5vw,34px)/1 'MVN Athletic','Arial Narrow',Arial,sans-serif;color:white;letter-spacing:.045em;text-transform:uppercase;margin:0 0 4px}
#mvn-meet-greet-hero h2#mvn-meet-greet-heading{display:block;font-family:'MVN Athletic','Arial Narrow',Arial,sans-serif!important;font-size:clamp(48px,6.6vw,88px)!important;font-weight:800!important;letter-spacing:-.01em!important;line-height:.94!important;text-transform:uppercase;color:#f2c880!important;margin:0 0 14px!important;overflow-wrap:normal}
#mvn-meet-greet-hero .mvn-event-date{display:flex;align-items:center;flex-wrap:wrap;gap:5px 12px;border-top:1px solid #8f7049;border-bottom:1px solid #8f7049;width:fit-content;padding:8px 0;margin:0 0 12px;color:#fff;font:800 clamp(14px,1.8vw,22px)/1.2 'MVN Athletic','Arial Narrow',Arial,sans-serif;letter-spacing:.035em}
#mvn-meet-greet-hero .mvn-event-time{color:#edcb99}
#mvn-meet-greet-hero .mvn-event-venue{font:700 clamp(12px,1.4vw,16px)/1.35 Arial,sans-serif;color:white;margin:0 0 16px}
#mvn-meet-greet-hero .mvn-event-venue small{display:block;color:#c6bbaa;font:400 .85em/1.5 Arial,sans-serif}
#mvn-meet-greet-hero .mvn-event-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;background:#efc487;color:#111;border:1px solid #efc487;border-radius:2px;padding:10px 18px;font:800 16px/1.2 'MVN Athletic','Arial Narrow',Arial,sans-serif;letter-spacing:.055em;text-transform:uppercase}
#mvn-meet-greet-hero .mvn-event-poster{display:block;position:relative;overflow:hidden;width:100%;min-width:0;aspect-ratio:3/2;margin:0;padding:0;border:1px solid #91734f;box-shadow:0 10px 30px #0008;border-radius:3px;background:#21170f}
#mvn-meet-greet-hero .mvn-event-poster img{display:block!important;position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:cover!important;object-position:50% 67%!important;border:0}
#mvn-meet-greet-hero a:focus-visible{outline:2px solid #f2c880;outline-offset:-3px}
@media(max-width:700px){
 #main-content #mvn-meet-greet-hero{margin:0 auto 10px}
 #mvn-meet-greet-hero .mvn-meet-greet-panel{grid-template-columns:minmax(0,1fr) minmax(0,46%);gap:12px;padding:16px 12px;background:radial-gradient(ellipse at 76% 45%,#3d2616 0%,#19130f 59%,#100e0c 90%)}
 #mvn-meet-greet-hero .mvn-event-brand{font-size:9px;letter-spacing:.05em;margin:0 0 7px}
 #mvn-meet-greet-hero .mvn-event-lead{font-size:clamp(15px,4.2vw,27px);margin-bottom:3px}
 #mvn-meet-greet-hero h2#mvn-meet-greet-heading{font-size:clamp(29px,8.6vw,54px)!important;margin:0 0 8px!important}
 #mvn-meet-greet-hero .mvn-event-date{font-size:clamp(11px,3.5vw,18px);gap:3px 6px;padding:6px 0;margin:0 0 8px}
 #mvn-meet-greet-hero .mvn-event-venue{font-size:11px;line-height:1.3;margin:0 0 8px}
 #mvn-meet-greet-hero .mvn-event-venue small{font-size:10px}
 #mvn-meet-greet-hero .mvn-event-cta{font-size:12px;padding:7px 9px;gap:5px;min-height:36px}
}
@media(max-width:350px){
 #mvn-meet-greet-hero .mvn-meet-greet-panel{gap:8px;padding:12px 9px}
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
 const hero='<section id="mvn-meet-greet-hero" aria-labelledby="mvn-meet-greet-heading"><a class="mvn-meet-greet-panel" href="/john-lucas-meet-greet.html"><div class="mvn-event-copy"><p class="mvn-event-brand">ONE SCIENCE NUTRITION</p><p class="mvn-event-lead">Meet &amp; Greet</p><h2 id="mvn-meet-greet-heading">John Lucas</h2><div class="mvn-event-date"><time datetime="2027-01-12T18:00:00+05:30">12 JAN 2027 · TUE</time><span class="mvn-event-time">6:00 PM IST</span></div><p class="mvn-event-venue">VB Fitness and Supplements<small>Kelambakkam, Chennai</small></p><span class="mvn-event-cta">View event <span aria-hidden="true">→</span></span></div><figure class="mvn-event-poster"><img src="'+posterSrc+'" width="958" height="1960" alt="John Lucas seated at the Meet and Greet promotional photo shoot" loading="eager" decoding="async"></figure></a></section>';
 return renderMeetGreetAnnouncement(html.replace(slot,tag=>tag+hero).replace(/<\/head>/i,heroStyling+'</head>'),now);
}
