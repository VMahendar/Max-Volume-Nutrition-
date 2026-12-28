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
  await page.waitForSelector('#grid article.card [data-tool="save"]:enabled');
  const item=page.locator('#grid article.card').first();
  await item.locator('[data-tool="save"]').click();await page.getByRole('button',{name:'Saved (1)',exact:true}).click();
  await page.locator('.mvn-tool-pack').first().waitFor({state:'visible'});assert.equal(await page.locator('.mvn-tool-pack').count(),1);
  await item.locator('[data-tool="compare"]').click();await page.getByRole('button',{name:'Compare (1/3)',exact:true}).click();
  assert.equal(await page.locator('.mvn-tool-pack').count(),1);
  await page.screenshot({path:'reports/visual-qa/commerce-shop-'+viewport.width+'.png',fullPage:true});
  await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Saved (1)',exact:true}).waitFor();
  const add=page.locator('#grid button.add:enabled:visible').first();await add.click();await page.waitForFunction(()=>document.getElementById('drawer').classList.contains('open'));
  assert.ok(Number(await page.locator('#count').innerText())>=1);await page.locator('#close').click();
  await page.goto(origin+'/',{waitUntil:'networkidle'});
  await page.locator('#mvn-clean-home').waitFor({state:'visible'});
  await page.locator('#mvnBestSellersClean .mvn-clean-card').first().waitFor({state:'visible'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+3),'Home must fit viewport');
  // The owner requested one floating WhatsApp support control instead of the old header chat.
  const support=page.getByRole('link',{name:'WhatsApp customer support',exact:true});
  await support.waitFor({state:'visible'});
  assert.equal(await support.count(),1);
  const supportURL=new URL(await support.getAttribute('href'));
  assert.equal(supportURL.origin,'https://wa.me');
  assert.equal(supportURL.pathname,'/917708830513');
  assert.ok(supportURL.searchParams.get('text'));
  await page.screenshot({path:'reports/visual-qa/commerce-home-'+viewport.width+'.png',fullPage:true});
  // Verify the promised returns advice through the actual policy, without sending WhatsApp messages.
  assert.equal((await page.goto(origin+'/returns.html',{waitUntil:'networkidle'})).status(),200);
  assert.match(await page.locator('body').innerText(),/damaged parcel or wrong product within 48 hours/i);
  assert.deepEqual(errors,[]);console.log('MVN commerce verified at width '+viewport.width);await page.close();
 }
}finally{await browser?.close();app.kill();await delay(250);rmSync(folder,{recursive:true,force:true})}
