import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

// Emulate the form after DOMPurify removes HTML names that can clobber DOM properties.
const source=readFileSync(process.env.MVN_APP_SOURCE||new URL('../public/app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('const compactCardReviewCache=new Map();'),source.indexOf('function addCompactCardReview'));
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({existing=null,signedIn=true,serverError=false}={}){
 const nodes=new Map(),posts=[],deletes=[],handlers={};
 const node={hidden:true,textContent:'',querySelector(selector){return ensure(selector)},addEventListener(){},append(){},replaceChildren(){},remove(){},setAttribute(){}};
 function ensure(selector){if(!nodes.has(selector))nodes.set(selector,{...node});return nodes.get(selector)}
 const names=['rating','title','body','experienceConfirmed'];
 const fields=Object.fromEntries(names.map(name=>[name,ensure('[data-review-field="'+name+'"]')]));
 for(const field of Object.values(fields)){field.value='';field.checked=false}
 const form=ensure('[data-review-form]');form.elements={rating:fields.rating,experienceConfirmed:fields.experienceConfirmed};
 form.reportValidity=()=>fields.rating.value!==''&&fields.title.value.trim()!==''&&fields.body.value.length>=20&&fields.experienceConfirmed.checked;
 form.addEventListener=(type,handler)=>handlers[type]=handler;
 form.reset=()=>{for(const field of Object.values(fields)){field.value='';field.checked=false}};
 const dialog={...node,showModal(){},close(){}};
 const context=vm.createContext({window:{mvnSafeHTML:html=>{
  for(const name of names)assert.ok(html.includes('data-review-field="'+name+'"'),'stable data marker missing: '+name);
  assert.doesNotMatch(html,/name="(?:title|body)"/);
  return html;
 }},document:{getElementById:()=>null,createElement:()=>dialog,body:{append(){}}},confirm:()=>true,fetch:async(url,options={})=>{
  if(options.method==='POST'){posts.push(JSON.parse(options.body));return {ok:!serverError,json:async()=>serverError?{error:'Review service unavailable.'}:{ok:true,status:'pending'}}}
  if(options.method==='DELETE'){deletes.push(JSON.parse(options.body));existing=null;return {ok:true,json:async()=>({ok:true})}}
  return {ok:true,json:async()=>url==='/api/session'?{user:signedIn?{id:'test'}:null}:{count:0,reviews:[],myReview:existing}};
 }});
 vm.runInContext(code+'\nopenShopReviews({id:"catalog-britpro-l-arginine",brand:"Britpro London",name:"L-Arginine 800 mg"});',context);
 return {fields,posts,deletes,form,status:ensure('[data-review-status]'),login:ensure('[data-review-login]'),deleteButton:ensure('[data-review-delete]'),submitButton:ensure('[type=submit]'),submit:()=>handlers.submit({preventDefault(){}})};
}
test('shop review submits sanitized form fields, preserves consent and moderation',async()=>{
 const f=fixture();await settle();assert.equal(f.form.hidden,false);
 Object.assign(f.fields.rating,{value:'5'});f.fields.title.value='Pre-workout';f.fields.body.value='Product is excellent recommended';
 await f.submit();assert.equal(f.posts.length,0,'experience confirmation is required');
 f.fields.experienceConfirmed.checked=true;await f.submit();
 assert.deepEqual(f.posts,[{productId:'britpro-l-arginine',rating:5,title:'Pre-workout',body:'Product is excellent recommended',experienceConfirmed:true}]);
 assert.match(f.status.textContent,/awaiting approval/);assert.equal(f.submitButton.disabled,false);assert.equal(f.deleteButton.hidden,false);
 await f.deleteButton.onclick();assert.deepEqual(f.deletes,[{productId:'britpro-l-arginine'}]);assert.equal(f.fields.title.value,'');assert.match(f.status.textContent,/deleted/);
});
test('existing review reloads after sanitizer strips names',async()=>{
 const f=fixture({existing:{rating:2,title:'Previous title',body:'An existing review for testing.',status:'pending'}});await settle();
 assert.equal(f.fields.rating.value,'2');assert.equal(f.fields.title.value,'Previous title');assert.equal(f.fields.body.value,'An existing review for testing.');assert.match(f.status.textContent,/awaiting approval/);
});
test('signed-out customers see sign-in gate; failed request stays retryable',async()=>{
 const anon=fixture({signedIn:false});await settle();assert.equal(anon.form.hidden,true);assert.equal(anon.login.hidden,false);
 const f=fixture({serverError:true});await settle();f.fields.rating.value='3';f.fields.title.value='Test';f.fields.body.value='A test review that is long enough.';f.fields.experienceConfirmed.checked=true;
 await f.submit();assert.equal(f.status.textContent,'Review service unavailable.');assert.equal(f.submitButton.disabled,false);
});
