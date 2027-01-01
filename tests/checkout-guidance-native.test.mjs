import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
test('public checkout guidance reflects the gated Razorpay flow',()=>{
 for(const name of ['support','about','offers']){
  const page=read('public/'+name+'.html');
  assert.match(page,/Razorpay/);
  assert.doesNotMatch(page,/does not currently take online payment|Online payment and automatic shipping are disabled|not an online payment/);
 }
 for(const name of ['support','about'])assert.equal(read(name+'.html'),read('public/'+name+'.html'));
});
test('internal native preview uses official HTTPS domain without weakening origin controls',()=>{
 const c=JSON.parse(read('mobile/capacitor.config.json'));
 assert.equal(c.server.url,'https://maxvolumenutriton.shop/mobile-app.html');
 assert.equal(c.server.cleartext,false);
 assert.equal(c.appId,'com.maxvolumenutrition.store.preview');
 assert.match(read('mobile/www/index.html'),/https:\/\/maxvolumenutriton\.shop\/mobile-app\.html/);
});
