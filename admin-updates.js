import {api} from './commerce-api.js';
const $=id=>document.getElementById(id),form=$('updateForm'),message=$('updateMessage'),list=$('updateList'),preview=$('updatePreview');
let config,selected='',busy=false;
const field=name=>form.elements.namedItem(name),keys=['title','body','kind','surface','image','imageAlt','imageFit','video','placement','eyebrow','stripText','href','button'];
const local=iso=>iso&&Number.isFinite(Date.parse(iso))?new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso)).replace(' ','T'):'';
const format=iso=>iso?local(iso).replace('T',' ')+' IST':'Not set';
const status=p=>!p.enabled?'Draft':Date.now()<Date.parse(p.startsAt)?'Scheduled':Date.now()>=Date.parse(p.endsAt)?'Ended':'Active';
const labels={both:'Top strip + banner',strip:'Top strip',banner:'Homepage banner',opening:'Opening hero',feed:'App feed'};
const elem=(tag,txt,cls)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;};
function values(enabled=false){const b=Object.fromEntries(new FormData(form));return {id:selected||'update-'+crypto.randomUUID(),...Object.fromEntries(keys.map(k=>[k,b[k]||''])),startsAt:b.startsAt?b.startsAt+':00+05:30':'',endsAt:b.endsAt?b.endsAt+':00+05:30':'',enabled};}
function showPreview(){
 const b=values(),card=elem('div',undefined,'mvn-website-preview');
 if(['both','strip'].includes(b.placement))card.append(elem('div',(b.title||'Your headline')+' · '+(b.stripText||b.body.split('\n')[0]),'mvn-preview-strip'));
 const copy=elem('div');copy.append(elem('small',b.eyebrow||'MVN'),elem('h3',b.title||'Your headline'),elem('p',b.body||'Your announcement message'));if(b.button)copy.append(elem('span',b.button+' →','mvn-preview-cta'));card.append(copy);
 if(b.video){const v=elem('video');v.src='/'+b.video;v.controls=true;v.muted=true;v.playsInline=true;v.preload='metadata';if(b.image)v.poster='/'+b.image;card.append(v);}
 else if(b.image){const img=elem('img');img.src='/'+b.image;img.alt=b.imageAlt||'Photo preview';img.style.objectFit=b.imageFit==='contain'?'contain':'cover';if(b.imageFit==='event')img.style.objectPosition='50% 67%';card.append(img);}
 preview.replaceChildren(card);
}
function edit(post){
 selected=post?.id||'';form.reset();
 for(const key of keys)if(post?.[key]!==undefined)field(key).value=post[key];
 field('placement').value=post?.placement||'both';field('imageFit').value=post?.imageFit||'contain';
 field('startsAt').value=local(post?.startsAt||new Date().toISOString());field('endsAt').value=local(post?.endsAt||new Date(Date.now()+7*86400000).toISOString());
 $('updateFormTitle').textContent=post?'Editing: '+post.title+' · '+status(post):'New announcement / banner';
 showPreview();
}
function lock(on){busy=on;for(const b of form.querySelectorAll('button'))b.disabled=on;for(const id of ['newUpdate','reloadUpdates'])$(id).disabled=on;for(const b of list.querySelectorAll('button'))b.disabled=on;}
async function load(){
 config=await api('/api/admin/store-updates');$('updateWhatsappStatus').textContent=config.whatsapp.message;
 list.replaceChildren(...config.posts.map(post=>{const row=elem('div',undefined,'mvn-website-row'),copy=elem('div'),editButton=elem('button','Edit'),toggle=elem('button',post.enabled?'Unpublish':'Publish'),remove=elem('button','Remove');editButton.type=toggle.type=remove.type='button';
 copy.append(elem('strong',post.title),elem('small',status(post)+' · '+(labels[post.placement]||labels.both)+' · '+(post.surface==='all'?'Website + app':post.surface)),elem('small',format(post.startsAt)+' → '+format(post.endsAt)));
 editButton.onclick=()=>{edit(post);form.scrollIntoView({behavior:'smooth',block:'start'});};
 toggle.onclick=async()=>{if(busy)return;lock(true);try{if(!post.enabled&&(!post.startsAt||!post.endsAt||Date.parse(post.endsAt)<=Date.now())){edit(post);message.textContent='Choose a future expiry date, then tap Publish / schedule.';return;}await api('/api/admin/store-updates',{revision:config.revision,posts:config.posts.map(p=>p.id===post.id?{...p,enabled:!p.enabled}:p)});await load();if(selected===post.id)edit(config.posts.find(p=>p.id===post.id));message.textContent=post.enabled?'Unpublished. Customers no longer see it.':'Published or scheduled. Open the live website to check.';}catch(error){message.textContent=error.message;}finally{lock(false);}};
 remove.onclick=async()=>{if(busy||!confirm('Remove this announcement or banner from the website and app?'))return;lock(true);try{await api('/api/admin/store-updates',{revision:config.revision,posts:config.posts.filter(p=>p.id!==post.id)});await load();if(selected===post.id)edit();message.textContent='Removed from the website and app.';}catch(error){message.textContent=error.message;}finally{lock(false);}};
 row.append(copy,editButton,toggle,remove);return row;}));
 if(!config.posts.length)list.append(elem('p','No saved announcements. Create your first one below.'));
}
$('newUpdate').onclick=()=>{edit();message.textContent='Create a new announcement or banner.';form.scrollIntoView({behavior:'smooth',block:'start'});};
$('reloadUpdates').onclick=()=>void load().then(()=>{message.textContent='Updates refreshed. Your unsaved form is unchanged.';}).catch(e=>message.textContent=e.message);
form.addEventListener('input',showPreview);
form.onsubmit=async event=>{event.preventDefault();if(!config||busy)return;const publish=event.submitter?.value==='publish';lock(true);try{
 const post=values(publish);if(config.posts.length>=50&&!selected)throw Error('Remove an old update before adding another.');
 if(publish&&Date.parse(post.endsAt)<=Date.now())throw Error('Choose a future expiry date.');
 if(post.image&&!post.imageAlt.trim())throw Error('Describe the photo before saving.');
 await api('/api/admin/store-updates',{revision:config.revision,posts:[post,...config.posts.filter(p=>p.id!==post.id)]});selected=post.id;await load();edit(config.posts.find(p=>p.id===post.id));
 message.textContent=publish?(status(post)==='Scheduled'?'Scheduled. It will appear at the selected start time.':'Published. Refresh the live website to see the update.'):'Draft saved. Customers cannot see it.';
 }catch(error){message.textContent=error.message;}finally{lock(false);}
};
$('removeUpdatePhoto').onclick=()=>{field('image').value='';field('imageAlt').value='';field('imageFit').value='contain';showPreview();};
$('removeUpdateVideo').onclick=()=>{field('video').value='';showPreview();};
$('updatePhoto').onchange=async event=>{
 const file=event.target.files[0];if(!file||busy)return;lock(true);
 try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Choose a JPG, PNG or WebP photo up to 8 MB.');
  message.textContent='Uploading original photo…';const dataURL=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
  const data=await api('/api/admin/homepage-images',{content:dataURL.split(',')[1]});field('image').value=data.path;if(field('imageFit').value==='event')field('imageFit').value='contain';if(!field('imageAlt').value)field('imageAlt').value=file.name.replace(/\.[^.]+$/,'').slice(0,150);showPreview();message.textContent='Photo uploaded. Publish or save your draft to apply it.';
 }catch(error){message.textContent=error.message;}finally{event.target.value='';lock(false);}
};
$('updateVideo').onchange=async event=>{
 const file=event.target.files[0];if(!file||busy)return;lock(true);
 try{if(!/\.mp4$/i.test(file.name)&&file.type!=='video/mp4'||file.size>16*1024*1024)throw Error('Choose an MP4 up to 16 MB.');
  message.textContent='Uploading video. Please keep this page open…';const response=await fetch('/api/admin/website-video',{method:'POST',headers:{'Content-Type':'video/mp4'},body:file});const result=await response.json();if(!response.ok)throw Error(result.error||'Upload failed. Try a smaller MP4.');
  field('video').value=result.path;showPreview();message.textContent='Video uploaded. Publish or save your draft to apply it.';
 }catch(error){message.textContent=error.message;}finally{event.target.value='';lock(false);}
};
$('cleanupUpdateVideos').onclick=async()=>{if(busy||!confirm('Delete unused uploaded videos permanently? Save any unsaved video in a draft first. Videos referenced by saved announcements are kept.'))return;lock(true);try{const result=await api('/api/admin/website-video/cleanup',{});message.textContent='Removed '+result.removed+' unused video(s).';}catch(error){message.textContent=error.message;}finally{lock(false);}};
lock(true);load().then(()=>{edit();message.textContent='Ready. Choose a saved item to edit or create a new one.';}).catch(error=>{message.textContent=error.status===401||error.status===403?'Sign in as the store administrator to manage the website.':error.message;}).finally(()=>lock(false));
