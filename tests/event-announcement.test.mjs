import assert from 'node:assert/strict';
import test from 'node:test';
import {meetGreetActive,renderMeetGreetAnnouncement,renderMeetGreetPage} from '../event-announcement.mjs';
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
 assert.doesNotMatch(markup,/Original strip/);assert.ok(markup.indexOf('<aside')<markup.indexOf('<header>'));
 assert.equal(renderMeetGreetAnnouncement(markup,day1),markup);
 const collection=renderMeetGreetAnnouncement(shop,day1);
 assert.ok(collection.indexOf('<aside')<collection.indexOf('<header>'));assert.match(collection,/Products/);
});
test('direct event page accurately indicates expiration',()=>{
 assert.match(renderMeetGreetPage('<!-- MVN_EVENT_STATUS -->',day1),/12 January 2027 · 6:00 PM IST/);
 assert.match(renderMeetGreetPage('<!-- MVN_EVENT_STATUS -->',day13),/ended/);
});
