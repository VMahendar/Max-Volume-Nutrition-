import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openCommerce} from '../commerce.mjs';
const offers=JSON.parse(readFileSync('deploy/seasonal-products-20261214.json','utf8'));
test('approved bundle gifts, original local images and persistent catalogue migration',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mvn-gifts-')); let c;
 try {
  c=openCommerce(dir);
  for(const p of offers){
   for(const v of p.variants){assert.equal(v.gifts.length,v.id==='xmas26-globtech-creatine'?1:p.brand==='Globe-Tech Nutrition'?3:4);assert.ok(v.gifts.every(g=>g.name&&existsSync('public/'+g.image)));assert.ok(v.gifts.every(g=>v.label.includes(g.name)));}
   const old={...p,variants:p.variants.map(v=>{const copy={...v,label:v.label.split(' · Free ')[0]+' · Free shaker'};delete copy.gifts;return copy})};
   c.db.prepare('INSERT INTO products VALUES(?,?)').run(p.id,JSON.stringify(old));
   for(const v of p.variants)c.db.prepare('INSERT INTO inventory(variant_id,on_hand) VALUES(?,?)').run(v.id,7);
  }
  c.db.prepare("DELETE FROM settings WHERE key='mvn-approved-retail-gifts-20261221'").run();
  c.db.close();c=openCommerce(dir);
  for(const p of offers)for(const v of p.variants){
   const actual=c.catalogue(null,true).find(x=>x.id===p.id).variants.find(x=>x.id===v.id);
   assert.deepEqual(actual.gifts,v.gifts);assert.equal(actual.pricePaise,v.pricePaise);assert.equal(actual.onHand,7);
  }
  assert.equal(c.catalogue(null).find(x=>x.id==='pro-creatine').variants[0].pricePaise,44900);
 }finally{c?.db.close();rmSync(dir,{recursive:true,force:true})}
});
