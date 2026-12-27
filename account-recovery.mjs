import {randomBytes,createHash} from 'node:crypto';
const digest=s=>createHash('sha256').update(s).digest('hex');
const validToken=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
export const recoveryConfigured=(env=process.env)=>env.STAGING_MODE!=='true'&&env.ACCOUNT_EMAIL_ENABLED==='true'&&!!env.RESEND_API_KEY&&!!env.ACCOUNT_EMAIL_FROM;
export async function sendRecoveryEmail({to,subject,text},env=process.env){
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.ACCOUNT_EMAIL_FROM,to:[to],subject,text}),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Email provider rejected the request');
 const result=await response.json();if(typeof result.id!=='string'||!result.id)throw Error('Email acceptance not confirmed');
}
export function createAccountRecovery({db,tx,audit,fail,origin,send=sendRecoveryEmail,now=Date.now,configured=recoveryConfigured}){
 db.exec(`CREATE TABLE IF NOT EXISTS customer_email_proofs(user_id TEXT PRIMARY KEY REFERENCES users(id),email TEXT NOT NULL,verified_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS customer_account_tokens(user_id TEXT NOT NULL REFERENCES users(id),purpose TEXT NOT NULL,token_hash TEXT UNIQUE NOT NULL,email TEXT NOT NULL,password_fingerprint TEXT NOT NULL,issued INTEGER NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(user_id,purpose));`);
 const customer=id=>db.prepare("SELECT * FROM users WHERE id=? AND role='customer'").get(id);
 const verified=user=>!!(user&&db.prepare('SELECT 1 FROM customer_email_proofs WHERE user_id=? AND email=?').get(user.id,user.email));
 function status(user){return {configured:configured(),signedIn:!!user,eligible:user?.role==='customer',verified:verified(user)};}
 function issue(account,purpose){
  const issued=now(), previous=db.prepare('SELECT issued FROM customer_account_tokens WHERE user_id=? AND purpose=?').get(account.id,purpose);
  if(previous&&issued-previous.issued<60000)return;
  const token=randomBytes(32).toString('hex');
  const expiry=issued+(purpose==='verify'?60:30)*60000;
  db.prepare('INSERT INTO customer_account_tokens VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,purpose) DO UPDATE SET token_hash=excluded.token_hash,email=excluded.email,password_fingerprint=excluded.password_fingerprint,issued=excluded.issued,expires=excluded.expires').run(account.id,purpose,digest(token),account.email,digest(account.password),issued,expiry);
  const link=origin+'/account-recovery.html#'+purpose+'='+token;
  const subject=purpose==='verify'?'Verify your Max Volume Nutrition email':'Reset your Max Volume Nutrition password';
  const message={to:account.email,subject,text:subject+'\n\n'+link+'\n\nThis single-use link expires in '+(purpose==='verify'?60:30)+' minutes. If you did not request it, ignore this email.'};
  // Keep the response identical for existing and absent reset accounts. Never log tokens or recipients.
  void Promise.resolve().then(()=>send(message)).catch(()=>{console.warn('Account email delivery could not be confirmed.');});
 }
 function requestVerification(user){
  if(!configured())fail(503,'Email delivery is not configured. Contact store support.');
  const account=user&&customer(user.id);
  if(!account)fail(403,'Sign in with a customer account.');
  if(!verified(account))issue(account,'verify');
  return {ok:true};
 }
 function requestReset(mail){
  if(!configured())fail(503,'Email delivery is not configured. Contact store support.');
  const account=db.prepare("SELECT * FROM users WHERE email=? AND role='customer'").get(mail);
  if(account&&verified(account))issue(account,'reset');
  return {ok:true};
 }
 function lookup(token,purpose){
  if(!validToken(token))fail(400,'Invalid or expired link.');
  const row=db.prepare('SELECT * FROM customer_account_tokens WHERE token_hash=? AND purpose=?').get(digest(token),purpose);
  const account=row&&customer(row.user_id);
  if(!account||row.expires<=now()||row.email!==account.email||row.password_fingerprint!==digest(account.password))fail(400,'Invalid or expired link.');
  return {row,account};
 }
 function verify(user,token){
  return tx(()=>{
   const {account}=lookup(token,'verify');
   if(user?.id!==account.id)fail(403,'Sign in to the customer account that requested this link.');
   db.prepare('INSERT INTO customer_email_proofs VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email,verified_at=excluded.verified_at').run(account.id,account.email,now());
   db.prepare("DELETE FROM customer_account_tokens WHERE user_id=? AND purpose='verify'").run(account.id);
   audit(account.id,'account.email.verified',account.id);return {ok:true};
  });
 }
 async function reset(token,password,passwordHash){
  lookup(token,'reset');
  const pass=await passwordHash(password);
  return tx(()=>{
   const {account}=lookup(token,'reset');
   if(!verified(account))fail(400,'Invalid or expired link.');
   db.prepare('UPDATE users SET password=? WHERE id=?').run(pass,account.id);
   db.prepare('DELETE FROM sessions WHERE user_id=?').run(account.id);
   db.prepare('DELETE FROM customer_account_tokens WHERE user_id=?').run(account.id);
   audit(account.id,'account.password.reset',account.id);return {ok:true};
  });
 }
 return {status,requestVerification,requestReset,verify,reset};
}
