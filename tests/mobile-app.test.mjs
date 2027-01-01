import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('mobile offline fallback never replays orders or returns cached account data',async()=>{
 const handlers={};
 vm.runInNewContext(readFileSync('public/sw.js','utf8'),{
  self:{addEventListener:(name,fn)=>handlers[name]=fn},
  fetch:async()=>{throw Error('offline');},Response
 });
 for(const request of [{method:'POST',mode:'navigate'},{method:'GET',mode:'cors'}]){
  handlers.fetch({request,respondWith:()=>assert.fail('must not intercept writes or API requests')});
 }
 let response;
 handlers.fetch({request:{method:'GET',mode:'navigate'},respondWith:p=>{response=p;}});
 const r=await response;
 assert.equal(r.status,503);
 assert.equal(r.headers.get('Cache-Control'),'no-store');
 assert.match(await r.text(),/Orders cannot be submitted offline/);
});

test('browser app entry and install transport stay enabled and network-only',()=>{
 const html=readFileSync('public/mobile-app.html','utf8');
 assert.match(html,/<link rel="manifest" href="\/manifest\.webmanifest">/);
 assert.doesNotMatch(html,/<meta http-equiv="refresh"/);
 const manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'));
 assert.equal(manifest.start_url,'/mobile-app.html');assert.equal(manifest.scope,'/');assert.equal(manifest.display,'standalone');
 const install=readFileSync('public/install-app.js','utf8');
 assert.match(install,/serviceWorker\.register\('\/sw\.js'/);
 assert.match(install,/beforeinstallprompt/);assert.match(install,/userChoice/);
});
