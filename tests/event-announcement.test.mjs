import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {meetGreetActive,meetGreetPosterSource,renderMeetGreetHero,renderMeetGreetAnnouncement,renderMeetGreetPage} from '../event-announcement.mjs';
const day1=Date.parse('2027-01-01T00:00:00+05:30'),day13=Date.parse('2027-01-13T00:00:00+05:30');
const home='<html><head></head><body><div class="announce" role="region" aria-label="Store announcement"><span>Original strip</span></div><header>Header</header><main>Existing New Year campaign</main></body></html>';
const shop='<html><head></head><body><header>Shop header</header><main>Products</main></body></html>';
test('event is visible exactly Jan 1 through Jan 12 IST',()=>{
 assert.equal(meetGreetActive(day1-1),false);assert.equal(meetGreetActive(day1),true);
 assert.equal(meetGreetActive(day13-1),true);assert.equal(meetGreetActive(day13),false);
 assert.equal(renderMeetGreetAnnouncement(home,day1-1),home);assert.equal(renderMeetGreetAnnouncement(home,day13),home);
});
test('uses the existing strip and preserves New Year campaign and header',()=>{
 const markup=renderMeetGreetAnnouncement(home,day1);
 assert.match(markup,/JOHN LUCAS MEET &amp; GREET/);assert.match(markup,/12 JAN 2027 · 6 PM · KELAMBAKKAM, CHENNAI/);
 assert.match(markup,/href="\/john-lucas-meet-greet.html"/);assert.match(markup,/Existing New Year campaign/);
 assert.doesNotMatch(markup,/Original strip/);assert.match(markup,/position:relative!important;inset:auto!important;transform:none!important/);assert.ok(markup.indexOf('<div id="mvn-meet-greet-announcement"')<markup.indexOf('<header>'));
 assert.equal(renderMeetGreetAnnouncement(markup,day1),markup);
 const collection=renderMeetGreetAnnouncement(shop,day1);
 assert.ok(collection.indexOf('<div id="mvn-meet-greet-announcement"')<collection.indexOf('<header>'));assert.match(collection,/Products/);
});
test('direct event page accurately indicates expiration',()=>{
 assert.match(renderMeetGreetPage('<!-- MVN_EVENT_STATUS -->',day1),/12 January 2027 · 6:00 PM IST/);
 assert.match(renderMeetGreetPage('<!-- MVN_EVENT_STATUS -->',day13),/ended/);
});

const heroHome='<html><head></head><body><header>Existing header</header><div id="main-content" role="main"><h1>New Year offer</h1><section id="mvnSaleHero">Existing sale video</section></div></body></html>';
const poster='data:image/webp;base64,UklGRg==';
test('homepage event banner uses original photo in a wide landscape crop and preserves sale',()=>{
 const markup=renderMeetGreetHero(heroHome,poster,day1);
 assert.equal((markup.match(/<h1>/g)||[]).length,1);
 assert.match(markup,/id="mvn-meet-greet-hero"/);
 assert.match(markup,/John Lucas/);
 assert.match(markup,/12 JAN 2027 · TUE/);
 assert.match(markup,/6:00 PM IST/);
 assert.match(markup,/VB Fitness and Supplements/);
 assert.match(markup,/Kelambakkam, Chennai/);
 assert.match(markup,/href="\/john-lucas-meet-greet.html"/);
 assert.ok(markup.includes('src="'+poster+'"'));
 assert.match(markup,/aspect-ratio:3\/2/);
 assert.match(markup,/object-fit:cover/);
 assert.match(markup,/object-position:50% 67%/);
 assert.match(markup,/id="mvn-meet-greet-announcement"/);
 const client=readFileSync(new URL('../public/mvn-home-clean.js',import.meta.url),'utf8');
 assert.match(client,/root\.append\(hero\);[\s\S]*?if\(meetGreet\)hero\.after\(meetGreet\)/);
 assert.match(markup,/Existing sale video/);
 assert.equal(renderMeetGreetHero(markup,poster,day1),markup);
});
test('banner runs January 1–12 IST only; invalid poster safely falls back to announcement',()=>{
 assert.equal(renderMeetGreetHero(heroHome,poster,day1-1),heroHome);
 assert.match(renderMeetGreetHero(heroHome,poster,day13-1),/id="mvn-meet-greet-hero"/);
 assert.equal(renderMeetGreetHero(heroHome,poster,day13),heroHome);
 assert.match(renderMeetGreetHero(heroHome,'broken',day1),/id="mvn-meet-greet-announcement"/);
 assert.equal(meetGreetPosterSource('<img class="poster" src="'+poster+'">'),poster);
 assert.equal(meetGreetPosterSource('<img class="poster" src="https://example.com/image.webp">'),'');
});
