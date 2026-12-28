import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
const folder=mkdtempSync(resolve(tmpdir(),'mvn-commerce-qa-'));
const origin='http://127.0.0.1:35961';
const app=spawn(process.execPath,['server.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'35961',DATA_DIR:folder,PUBLIC_ORIGIN:origin,NODE_ENV:'test',STAGING_MODE:'false',PAYMENTS_ENABLED:'false',SHIPROCKET_ENABLED:'false'},stdio:['ignore','pipe','pipe']});
let browser,stderr='';app.stderr.on('data',v=>stderr+=v);
try{
 let ready=false;for(let i=0;i<70;i++){try{if((await fetch(origin+'/healthz')).ok){ready=true;break}}catch{}await delay(250)}
 assert.ok(ready,stderr);browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 mkdirSync('reports/visual-qa',{recursive:true});
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  assert.equal((await page.goto(origin+'/shop.html',{waitUntil:'networkidle'})).status(),200);
  await page.waitForSelector('#grid button.add:enabled:visible');
  assert.equal(await page.locator('#shop .mvn-shopping-tools:visible, #shop .mvn-card-tools:visible, #grid [data-tool="save"], #grid [data-tool="compare"]').count(),0,'Save/Compare controls must not clutter the collection');
  assert.ok(await page.getByRole('link',{name:/SHOP GLOBE-TECH/}).isVisible(),'Globe-Tech filter link is visible');
  assert.ok(await page.getByRole('link',{name:/SHOP UNICORN PRO/}).isVisible(),'Unicorn filter link is visible');
  await page.waitForFunction(()=>[...document.querySelectorAll('.mvn-shop-story-photo img')].every(img=>img.complete&&img.naturalWidth>0));
  assert.equal(await page.locator('#shop > .section-title > p, .mvn-shop-story-copy > p').count(),0,'Only necessary collection and brand content');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Shop must fit viewport');
  const footer=page.locator('.mvn-compact-footer-links a');
  assert.equal(await footer.count(),5);
  for(const link of await footer.all()){
   assert.ok(await link.isVisible(),'Policy link stays visible');
   const details=await link.evaluate(el=>({background:getComputedStyle(el).backgroundColor,height:el.getBoundingClientRect().height}));
   assert.equal(details.background,'rgba(0, 0, 0, 0)','Footer links are plain text, not black buttons');
   assert.ok(details.height>=43,'Footer links have accessible touch targets');
  }
  await page.screenshot({path:'reports/visual-qa/commerce-shop-'+viewport.width+'.png',fullPage:true});
  await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#grid button.add:enabled:visible');
  assert.equal(await page.locator('#shop .mvn-shopping-tools:visible, #shop .mvn-card-tools:visible, #grid [data-tool="save"], #grid [data-tool="compare"]').count(),0,'Removed controls must not reappear after reload');
  const add=page.locator('#grid button.add:enabled:visible').first();await add.click();await page.waitForFunction(()=>document.getElementById('drawer').classList.contains('open'));
  assert.ok(Number(await page.locator('#count').innerText())>=1);
  const cart=page.locator('#drawer');
  const remove=cart.locator('.mvn-cart-remove').first();await remove.waitFor({state:'visible'});await page.waitForFunction(()=>{const r=document.querySelector('#drawer').getBoundingClientRect();return r.left>=-2&&r.right<=innerWidth+2;});assert.equal(await remove.innerText(),'Remove');
  const size=await page.evaluate(()=>{const d=document.getElementById('drawer').getBoundingClientRect(),r=document.querySelector('.mvn-cart-remove').getBoundingClientRect(),q=document.querySelector('.mvn-cart-line .qty button').getBoundingClientRect(),s=document.getElementById('mvnCheckoutScroll').getBoundingClientRect(),a=document.getElementById('mvnCheckoutAction').getBoundingClientRect();return {drawer:{left:d.left,right:d.right},remove:{left:r.left,right:r.right,height:r.height},quantity:{width:q.width,height:q.height},action:{top:a.top},scroll:{bottom:s.bottom}};});
  assert.ok(size.remove.left>=size.drawer.left-1&&size.remove.right<=size.drawer.right+1,'Remove fits the drawer');
  assert.ok(size.quantity.width>=43&&size.quantity.height>=43,'Quantity targets fit the minimum touch area');
  assert.ok(size.scroll.bottom<=size.action.top+1,'Payment action does not cover cart content');
  assert.match(await cart.locator('#cart-totals').innerText(),/Delivery/);
  assert.equal(await cart.locator('#cart-totals').getAttribute('aria-live'),'polite');
  const plus=cart.locator('[data-plus]:enabled').first();
  if(await plus.count()){
   const key=await plus.getAttribute('data-plus'),before=Number(await page.locator('#count').innerText());
   await plus.focus();await page.keyboard.press('Enter');
   assert.equal(Number(await page.locator('#count').innerText()),before+1);
   assert.ok(await page.evaluate(key=>Object.values(document.activeElement.dataset).includes(key),key),'Keyboard focus remains on the edited cart line');
   await cart.locator('[data-minus]').first().click();
   assert.equal(Number(await page.locator('#count').innerText()),before);
  }
  assert.equal(await cart.locator('#customerState').evaluate(el=>el.tagName),'SELECT');
  await page.screenshot({path:'reports/visual-qa/commerce-cart-'+viewport.width+'.png',fullPage:true});
  console.log('MVN new cart checks passed at width '+viewport.width,JSON.stringify(size));
  await page.locator('#close').click();
  await page.goto(origin+'/',{waitUntil:'networkidle'});
  await page.locator('#mvn-clean-home').waitFor({state:'visible'});
  await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('#mvnSaleHero img')];return imgs.length>=2&&imgs.every(img=>img.complete&&img.naturalWidth>0);});
  await page.locator('#mvnBestSellersClean .mvn-clean-card').first().waitFor({state:'visible'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+3),'Home must fit viewport');
  await page.screenshot({path:'reports/visual-qa/sale-home-'+viewport.width+'.png',fullPage:true});
  const whatsapp=page.locator('#mvn-support-float');assert.ok(await whatsapp.isVisible(),'floating customer support is visible');assert.match(await whatsapp.getAttribute('href'),/^https:\/\/wa\.me\/917708830513/);
  const returns=page.locator('#mvnStoreTrust a[href="/returns.html"]');assert.ok(await returns.isVisible(),'returns policy is accessible');await returns.click();await page.waitForURL('**/returns.html');assert.match(await page.locator('body').innerText(),/48 hours/i);await page.goBack({waitUntil:'networkidle'});await page.screenshot({path:'reports/visual-qa/commerce-home-'+viewport.width+'.png',fullPage:true});
  assert.deepEqual(errors,[]);console.log('MVN commerce verified at width '+viewport.width);await page.close();
 }
}finally{await browser?.close();app.kill();await delay(250);rmSync(folder,{recursive:true,force:true})}
