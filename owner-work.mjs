import {randomUUID} from 'node:crypto';
import {clean,fail} from './commerce.mjs';

export const workContext={repository:'VMahendar/Max-Volume-Nutrition-',workspace:'Max Volume Nutrition',workspaceId:'tea-dbjqt8nlk1mc73a26c10',connection:'manual-handoff'};
export function initializeOwnerWork(C){
 C.db.exec('CREATE TABLE IF NOT EXISTS owner_work(id TEXT PRIMARY KEY,request_key TEXT UNIQUE NOT NULL,actor TEXT NOT NULL,request TEXT NOT NULL,created TEXT NOT NULL); CREATE TABLE IF NOT EXISTS owner_work_decisions(id TEXT PRIMARY KEY REFERENCES owner_work(id),status TEXT NOT NULL CHECK(status IN (\'pending\',\'approved\',\'rejected\')),updated TEXT NOT NULL,actor TEXT NOT NULL)');
}
export function saveOwnerWork(C,user,b){
 const request=clean(b.request,6000),requestKey=clean(b.requestKey,80);
 if(!/^[a-f0-9-]{36}$/i.test(requestKey))fail(400,'Invalid request reference.');
 return C.tx(()=>{
  const old=C.db.prepare('SELECT id,request,created,actor FROM owner_work WHERE request_key=?').get(requestKey);
  if(old){if(old.actor!==user.id||old.request!==request)fail(409,'This reference belongs to a different request.');return getOwnerWork(C,old.id);}
  const entry={id:randomUUID(),request,created:new Date().toISOString()};
  C.db.prepare('INSERT INTO owner_work VALUES(?,?,?,?,?)').run(entry.id,requestKey,user.id,request,entry.created);
  C.audit(user.id,'owner-work.save',entry.id);
  return getOwnerWork(C,entry.id);
 });
}

const workSelect="SELECT w.id,w.request,w.created,COALESCE(d.status,'pending') AS status,COALESCE(d.updated,w.created) AS updated FROM owner_work w LEFT JOIN owner_work_decisions d ON d.id=w.id";
function getOwnerWork(C,id){return C.db.prepare(workSelect+' WHERE w.id=?').get(id);}
export function listOwnerWork(C){return C.db.prepare(workSelect+' ORDER BY w.rowid DESC LIMIT 100').all();}
export function decideOwnerWork(C,user,b){
 const id=clean(b.id,36);
 if(!['pending','approved','rejected'].includes(b.status)||!['pending','approved','rejected'].includes(b.expectedStatus))fail(400,'Invalid request decision.');
 return C.tx(()=>{
  const entry=getOwnerWork(C,id);if(!entry)fail(404,'Request not found.');
  if(entry.status===b.status)return entry;
  if(entry.status!==b.expectedStatus)fail(409,'This request changed elsewhere. Refresh before deciding.');
  if(entry.status!=='pending'&&b.status!=='pending')fail(409,'Reopen the request before changing its decision.');
  C.db.prepare('INSERT INTO owner_work_decisions(id,status,updated,actor) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,updated=excluded.updated,actor=excluded.actor').run(id,b.status,new Date().toISOString(),user.id);
  C.audit(user.id,'owner-work.'+b.status,id);
  return getOwnerWork(C,id);
 });
}
