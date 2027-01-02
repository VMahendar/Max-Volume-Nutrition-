import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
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
 assert.equal(c.server.url,'https://maxvolumenutriton.shop/');
 assert.equal(c.server.cleartext,false);
 assert.equal(c.appId,'com.maxvolumenutrition.store.preview');
 assert.match(read('mobile/www/index.html'),/href="https:\/\/maxvolumenutriton\.shop\/"/);
});

test('existing installed apps are routed to the live storefront while browser installation remains available',()=>{
 assert.equal(read('public/app-entry-sync.js'),read('app-entry-sync.js'));
 for(const path of ['mobile-app.html','public/mobile-app.html'])assert.match(read(path),/src="\/app-entry-sync\.js\?v=20270102-live-store"/);
 const run=({standalone=false,native=false,ua='',hash='',ios=false}={})=>{
  let dest=null;
  vm.runInNewContext(read('public/app-entry-sync.js'),{
   window:{matchMedia:()=>({matches:standalone}),Capacitor:{isNativePlatform:()=>native}},
   navigator:{userAgent:ua,standalone:ios},location:{hash,replace:p=>{dest=p;}}
  });
  return dest;
 };
 assert.equal(run(),null);
 assert.equal(run({native:true}),'/');
 assert.equal(run({standalone:true}),'/');
 assert.equal(run({ios:true}),'/' );
 assert.equal(run({ua:'Mozilla Android; wv Chrome'}),'/');
 assert.equal(run({ua:'Mozilla Android Chrome'}),null);
 assert.equal(run({native:true,hash:'#offers'}),'/offers.html');
 assert.equal(run({standalone:true,hash:'#shop'}),'/#shop');
 assert.equal(run({native:true,hash:'#brands'}),'/shop.html');
 assert.equal(run({native:true,hash:'#certificate'}),'/about.html#certificate');
});
