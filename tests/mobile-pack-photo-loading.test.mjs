import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('explicit pack photo selection starts eager loading while photo is hidden',()=>{
 const s=readFileSync('public/app.js','utf8');assert.equal(s,readFileSync('app.js','utf8'));
 const start=s.indexOf('function swapPhoto('),end=s.indexOf('function bestRetailOffer(',start);
 assert.ok(start>=0&&end>start);
 const c={hideFailedPackPhoto(){}};vm.runInNewContext(s.slice(start,end),c);
 const placeholder={hidden:true};let requested;const img={loading:'lazy',hidden:false,complete:false,naturalWidth:0,removeAttribute(){},set src(v){requested=v;assert.equal(this.loading,'eager');}};
 const host={querySelector:q=>q==='img'?img:placeholder};
 c.swapPhoto(host,'assets/potency-whey-coffee-5lb.webp','Coffee');assert.equal(requested,'assets/potency-whey-coffee-5lb.webp');assert.equal(img.hidden,true);
 img.onload();assert.equal(img.hidden,false);assert.equal(placeholder.hidden,true);
 c.swapPhoto(host,'','Chocolate');assert.equal(img.hidden,true);assert.equal(placeholder.hidden,false);
});
