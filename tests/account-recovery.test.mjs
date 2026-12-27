import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createAccountRecovery,recoveryConfigured,sendRecoveryEmail} from '../account-recovery.mjs';
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT,password TEXT,role TEXT); CREATE TABLE sessions(user_id TEXT); INSERT INTO users VALUES('u','customer@example.com','old','customer'),('admin','owner@example.com','old','admin'); INSERT INTO sessions VALUES('u'),('admin');");
 const sent=[], events=[];let time=1000;
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 const system=createAccountRecovery({db,tx,audit:(...v)=>events.push(v),fail:(status,m)=>{throw Object.assign(Error(m),{status})},origin:'https://example.com',configured:()=>true,now:()=>time,send:async m=>sent.push(m)});
 const user=db.prepare("SELECT * FROM users WHERE id='u'").get(),admin=db.prepare("SELECT * FROM users WHERE id='admin'").get();
 const token=()=>sent.at(-1).text.match(/#(?:verify|reset)=([a-f0-9]{64})/)[1];
 return {system,db,user,admin,sent,events,token,advance:n=>time+=n};
}
test('customer verification requires signed-in matching account, consumes link and stores only digest',async()=>{
 const {system,db,user,admin,sent,token}=setup();
 assert.equal(system.status(user).verified,false);system.requestVerification(user);await Promise.resolve();
 assert.equal(sent.length,1);assert.notEqual(db.prepare('SELECT token_hash FROM customer_account_tokens').get().token_hash,token());
 assert.throws(()=>system.verify(admin,token()),/Sign in/);assert.equal(system.verify(user,token()).ok,true);
 assert.equal(system.status(user).verified,true);assert.throws(()=>system.verify(user,token()),/expired/);db.close();
});
test('reset is generic for unknown, admin and unverified customer; verified password reset clears sessions and prevents replay',async()=>{
 const {system,db,user,admin,sent,token}=setup();
 for(const mail of ['absent@example.com',admin.email,user.email])assert.deepEqual(system.requestReset(mail),{ok:true});
 await Promise.resolve();assert.equal(sent.length,0);
 system.requestVerification(user);await Promise.resolve();system.verify(user,token());
 system.requestReset(user.email);await Promise.resolve();const t=token();
 assert.equal(await system.reset(t,'new password',async p=>'hashed:'+p).then(r=>r.ok),true);
 assert.equal(db.prepare('SELECT password FROM users WHERE id=?').get(user.id).password,'hashed:new password');
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').get(user.id).n,0);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').get(admin.id).n,1);
 await assert.rejects(system.reset(t,'new',async p=>p),/expired/);db.close();
});
test('expiry, resend cooldown, and changed password invalidate links',async()=>{
 const {system,db,user,sent,token,advance}=setup();
 system.requestVerification(user);system.requestVerification(user);await Promise.resolve();assert.equal(sent.length,1);
 const t=token();advance(61*60000);assert.throws(()=>system.verify(user,t),/expired/);
 system.requestVerification(user);await Promise.resolve();db.prepare("UPDATE users SET password='changed' WHERE id='u'").run();assert.throws(()=>system.verify(user,token()),/expired/);db.close();
});
test('credentials and explicit activation required; staging cannot send',()=>{
 assert.equal(recoveryConfigured({}),false);
 assert.equal(recoveryConfigured({ACCOUNT_EMAIL_ENABLED:'true',RESEND_API_KEY:'fake',ACCOUNT_EMAIL_FROM:'sender@example.com'}),true);
 assert.equal(recoveryConfigured({ACCOUNT_EMAIL_ENABLED:'true',RESEND_API_KEY:'fake',ACCOUNT_EMAIL_FROM:'sender@example.com',STAGING_MODE:'true'}),false);
});
