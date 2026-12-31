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
