import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('festive campaign displays both brands, direct WhatsApp links and December 31 end date',()=>{
 const html=readFileSync('public/index.html','utf8'),server=readFileSync('server.mjs','utf8');
 const banner=html.match(/<section id="mvn-dual-holiday"[\s\S]*?<\/section>/)?.[0];
 assert.ok(banner);assert.match(banner,/GLOB-TECH NUTRITION/);assert.match(banner,/UNICORN PRO SERIES/);assert.match(banner,/31 DEC 2026/);assert.equal((banner.match(/https:\/\/wa\.me\//g)||[]).length,2);assert.match(server,/2027-01-01T00:00:00\+05:30/);assert.equal(readFileSync('index.html','utf8'),html);
});
