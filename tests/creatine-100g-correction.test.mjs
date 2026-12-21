import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openCommerce} from '../commerce.mjs';
const sku=['creatine-blueberry-100g','creatine-cranberry-100g'];
test('retire stale 250 g SKUs without transferring inventory, MRP or historic order references',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mvn-creatine-100g-'));let c;
 try{
  c=openCommerce(dir);
  const p=JSON.parse(c.db.prepare("SELECT data FROM products WHERE id='pro-creatine'").get().data);
  p.variants=p.variants.map((v,i)=>({...v,id:v.id.replace('-100g',''),label:'250 g · '+(i?'Cranberry':'Blueberry'),mrpPaise:149900,pricePaise:89900,image:'assets/pro-creatine.png'}));
  c.db.prepare("UPDATE products SET data=? WHERE id='pro-creatine'").run(JSON.stringify(p));
  for(const id of sku){c.db.prepare('DELETE FROM inventory WHERE variant_id=?').run(id);c.db.prepare('INSERT INTO inventory(variant_id,on_hand) VALUES(?,?)').run(id.replace('-100g',''),12);}
  c.db.prepare("DELETE FROM settings WHERE key='unicorn-creatine-100g-20261221'").run();
  c.db.prepare("DELETE FROM settings WHERE key='mvn-approved-retail-gifts-20261221'").run();
  c.db.close();c=openCommerce(dir);
  const result=c.catalogue(null).find(p=>p.id==='pro-creatine');
  assert.deepEqual(result.variants.map(v=>v.id),sku);
  assert.deepEqual(result.variants.map(v=>v.label),['100 g · Blueberry','100 g · Cranberry']);
  assert.deepEqual(result.variants.map(v=>v.stock),[null,null]);assert.deepEqual(result.variants.map(v=>v.pricePaise),[44900,44900]);
  assert.equal(result.variants[0].image,'assets/mvn-owner-pro-creatine-blueberry-100g.png');
  assert.equal(result.variants[1].image,null);assert.ok(result.variants.every(v=>!v.mrpPaise));
  assert.equal(c.db.prepare("SELECT on_hand FROM inventory WHERE variant_id='creatine-blueberry'").get().on_hand,12,'retain historical rows');
  c.db.prepare('UPDATE inventory SET on_hand=3 WHERE variant_id=?').run(sku[0]);c.db.close();c=openCommerce(dir);
  assert.equal(c.catalogue(null).find(p=>p.id==='pro-creatine').variants[0].stock,3,'subsequent actual owner stock survives restarts');
 }finally{c?.db.close();rmSync(dir,{recursive:true,force:true})}
});
test('static product page, cart SKU and images are the same corrected pack',()=>{
 const page=readFileSync('public/pro-creatine.html','utf8'),app=readFileSync('public/app.js','utf8');
 assert.match(page,/Pro Creatine 100 g/);assert.doesNotMatch(page,/250 g|official-250g/);
 assert.match(page,/data-primary-variant="creatine-blueberry-100g"/);
 assert.match(app,/id:"creatine100g",name:"Pro Creatine"/);
 assert.match(app,/creatine100g:\['creatine-blueberry-100g','creatine-cranberry-100g'\]/);
 assert.doesNotMatch(app,/mvn-creatine-blueberry-official-250g|assets\/pro-creatine\.png/);
});
