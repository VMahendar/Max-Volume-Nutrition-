import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync('public/mvn-welcome-offer.js','utf8');
async function fixture({user=null,campaigns=[],seen=false,query='',sessionError=false,editing=false}={}){
 let callback,delay,dialog,marked=false;
 const elements=new Map();
 const dialogNode={id:'',innerHTML:'',setAttribute(){},querySelector(s){if(!elements.has(s))elements.set(s,{textContent:'',addEventListener(){}});return elements.get(s)},addEventListener(){},showModal(){this.open=true},remove(){},close(){this.open=false}};
 const document={body:{dataset:{mvnPage:'index',homepageEditor:editing?'true':'false'},append(v){dialog=v}},hidden:false,activeElement:{matches:()=>false},querySelector:()=>null,createElement:()=>dialogNode};
 const fetch=async url=>({ok:!(sessionError&&url==='/api/session'),json:async()=>url==='/api/session'?{user}:{campaigns}});
 const DateFixed=class extends Date{static now(){return Date.parse('2027-01-01T12:00:00+05:30')}};
 runInNewContext(source,{document,location:{search:query},URLSearchParams,sessionStorage:{getItem:()=>seen?'1':null,setItem:()=>marked=true},fetch,AbortSignal,Date:DateFixed,setTimeout:(cb,ms)=>{callback=cb;delay=ms}});
 if(callback)await callback();
 return {delay,dialog,marked,title:elements.get('h2')?.textContent};
}
test('welcome popup opens once after 3.5 seconds for an anonymous visitor without claiming an unavailable discount',async()=>{
 const d=await fixture();assert.equal(d.delay,3500);assert.ok(d.dialog.open);assert.ok(d.marked);assert.equal(d.title,'CHECK CURRENT OFFERS');assert.match(d.dialog.innerHTML,/account.html#login/);assert.match(d.dialog.innerHTML,/account.html#register/);assert.match(d.dialog.innerHTML,/Continue shopping/);
});
test('active 10 percent promotion changes headline, expired or different promotions do not',async()=>{
 const active={type:'percent',amount:10,startsAt:'2027-01-01T00:00:00+05:30',endsAt:'2027-01-03T00:00:00+05:30'};
 assert.equal((await fixture({campaigns:[active]})).title,'CHECK 10% OFFERS');
 assert.equal((await fixture({campaigns:[{...active,amount:5}]})).title,'CHECK CURRENT OFFERS');
 assert.equal((await fixture({campaigns:[{...active,endsAt:'2027-01-01T00:00:01+05:30'}]})).title,'CHECK CURRENT OFFERS');
});
test('signed-in visitors, dismissed sessions, owner previews and unknown account state do not see a prompt',async()=>{
 for(const opts of [{user:{id:'123'}},{seen:true},{query:'?visual_builder=1'},{editing:true},{sessionError:true}])assert.equal((await fixture(opts)).dialog,undefined);
});
test('root/public pages match and use the full logo and accessible concealed pause control',()=>{
 for(const path of ['index.html','shop.html']){const root=readFileSync(path,'utf8'),pub=readFileSync('public/'+path,'utf8');assert.equal(root,pub);assert.match(pub,/mvn-header-identity\.css/)}
 const css=readFileSync('public/mvn-header-identity.css','utf8');assert.match(css,/overflow:visible!important/);
 assert.match(readFileSync('public/mvn-video-banner.css','utf8'),/mvn-cinematic-pause:not\(:focus-visible\)/);
});
