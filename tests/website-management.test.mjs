import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validateUpdate,updateConfig,originalEvent} from '../store-updates.mjs';
import {websiteSlots,renderManagedWebsite} from '../website-management.mjs';
import {saveWebsiteVideo,videoExists,parseVideoRange,removeUnusedWebsiteVideos} from '../website-media.mjs';
const starts='2027-01-01T00:00:00+05:30',ends='2027-01-13T00:00:00+05:30',now=Date.parse('2027-01-02T10:00:00+05:30');
const html='<html><head></head><body><div class="announce" role="region" aria-label="Store announcement">Existing</div><header>Navigation</header><div id="main-content" role="main"><h1>Store</h1><section id="mvnSaleHero">Default campaign</section></div></body></html>';
const base={id:'announcement',title:'New stock',body:'Original products',kind:'news',surface:'all',image:'',imageAlt:'',startsAt:starts,endsAt:ends,enabled:true,placement:'both'};
test('original event is editable exactly once and removal is persistent',()=>{
 const C={setting:()=>null};const first=updateConfig(C);assert.equal(first.posts.length,1);assert.equal(first.posts[0].id,originalEvent.id);assert.deepEqual(validateUpdate(first.posts[0]),originalEvent);
 const saved={setting:()=>({revision:1,websiteManaged:true,posts:[]})};assert.equal(updateConfig(saved).posts.length,0);
 const old={setting:()=>({revision:2,posts:[base]})};assert.equal(updateConfig(old).posts.length,2);
});
test('public homepage displays actual saved active live announcements, not drafts or expired items',()=>{
 const p=validateUpdate(base);const result=renderManagedWebsite(html,[p,{...p,id:'draft',title:'Private draft',enabled:false}],{home:true,now});
 assert.match(result,/id="mvn-owner-announcement"/);assert.match(result,/id="mvn-managed-banners"/);assert.match(result,/New stock/);assert.doesNotMatch(result,/Private draft/);assert.match(result,/Default campaign/);
 assert.equal(renderManagedWebsite(html,[p],{home:true,now:Date.parse(ends)}),html);
 assert.equal(renderManagedWebsite(html,[p],{home:true,now:Date.parse(starts)-1}),html);
 assert.match(renderManagedWebsite(html,[p],{now}),/mvn-owner-announcement/);assert.doesNotMatch(renderManagedWebsite(html,[p],{now}),/id="mvn-managed-banners"/);
 assert.equal(renderManagedWebsite(html,[{...p,surface:'app'}],{home:true,now}),html);
});
test('opening hero, top strip and secondary banner are independently selected',()=>{
 const video='assets/website-videos/'+'a'.repeat(64)+'.mp4';
 const opening=validateUpdate({...base,id:'first',placement:'opening',video});
 const banner=validateUpdate({...base,id:'second',placement:'banner'});
 const strip=validateUpdate({...base,id:'strip',placement:'strip'});
 const slots=websiteSlots([opening,banner,strip],now);assert.equal(slots.opening.id,'first');assert.equal(slots.strip.id,'strip');assert.equal(slots.banners[0].id,'second');
 const result=renderManagedWebsite(html,[opening,banner,strip],{home:true,now});
 assert.match(result,/id="mvn-managed-opening"/);assert.match(result,/video controls muted playsinline loop/);assert.match(result,/managed-website-video.js/);
 const js=readFileSync(new URL('../public/mvn-home-clean.js',import.meta.url),'utf8');
 assert.match(js,/hero\.before\(managedOpening\)/);assert.match(js,/hero\.after\(managedBanners\)/);
});
test('safe content, media and links',()=>{
 const p=validateUpdate({...base,title:'<script>alert(1)</script>',body:'<img onerror=alert(1)>',href:'/shop.html?brand=unicorn',button:'Shop'});
 const result=renderManagedWebsite(html,[p],{home:true,now});assert.doesNotMatch(result,/<script>alert/);assert.match(result,/&lt;script&gt;/);assert.doesNotMatch(result,/<img onerror/);
 for(const href of ['javascript:alert(1)','//evil.example','https://evil.example','/../admin.html'])assert.throws(()=>validateUpdate({...base,href,button:'Open'}));
 assert.throws(()=>validateUpdate({...base,video:'assets/website-videos/../private.mp4'}));assert.throws(()=>validateUpdate({...base,placement:'opening'}));
 assert.throws(()=>validateUpdate({...base,imageFit:'event',image:'assets/other.jpg',imageAlt:'other'}));
});
test('video storage and byte ranges are bounded, referenced files retained',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mvn-video-test-'));
 try{
  const bytes=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom000000000000moovmdat0000000000')]);
  const path=saveWebsiteVideo(dir,bytes);assert.equal(path,saveWebsiteVideo(dir,bytes));assert.equal(videoExists(dir,path),true);
  assert.throws(()=>saveWebsiteVideo(dir,Buffer.from('bad')));assert.equal(videoExists(dir,'../../private'),false);
  assert.deepEqual(parseVideoRange('bytes=0-4',10),{status:206,start:0,end:4});
  assert.deepEqual(parseVideoRange('bytes=-4',10),{status:206,start:6,end:9});
  assert.equal(parseVideoRange('bytes=11-',10),null);assert.equal(parseVideoRange('bytes=1-2,3-4',10),null);
  assert.equal(removeUnusedWebsiteVideos(dir,[{video:path}]),0);assert.equal(removeUnusedWebsiteVideos(dir,[]),1);assert.equal(videoExists(dir,path),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
