import {api} from './commerce-api.js';
const form=document.getElementById('productForm'),rows=document.getElementById('productPackRows'),message=document.getElementById('productEditorMessage');
let packs=[],uploading=false;
const photoLabels={front:'Front of pack',back:'Back of pack',ingredients:'Ingredients label'};
const matching=(entry,kind)=>typeof entry==='object'&&String(entry?.label||'').toLowerCase().includes(kind);
function setPackPhoto(pack,kind,path){
 const gallery=Array.isArray(pack.images)?pack.images:[];
 const rest=gallery.filter(entry=>{const src=typeof entry==='string'?entry:entry?.src;return !matching(entry,kind)&&src!==path&&!(kind==='front'&&src===pack.image);});
 if(kind==='front'){pack.image=path;if(packs.length===1)form.elements.image.value=path;}
 const entry={src:path,label:photoLabels[kind],alt:photoLabels[kind]+' – '+pack.label};
 pack.images=kind==='front'?[entry,...rest]:[...rest,entry];
 const first=pack.images.findIndex(item=>(typeof item==='string'?item:item?.src)===pack.image);if(first>0)pack.images.unshift(...pack.images.splice(first,1));
}
function renderPackPhotos(row,pack){for(const kind of Object.keys(photoLabels)){const status=row.querySelector('[data-pack-photo-status="'+kind+'"]');if(!status)continue;const entry=pack.images?.find?.(item=>matching(item,kind));status.replaceChildren();if(entry?.src){const link=document.createElement('a');link.href=entry.src;link.target='_blank';link.rel='noopener';link.textContent='View uploaded '+photoLabels[kind].toLowerCase();status.append(link);}else status.textContent=kind==='front'&&pack.image?'Existing main photo – upload/confirm front view':'Not uploaded';}}
function packPhotoFields(row,pack){const section=document.createElement('div');section.className='admin-pack-fields';for(const kind of Object.keys(photoLabels)){const label=document.createElement('label'),file=document.createElement('input'),status=document.createElement('small');label.textContent=photoLabels[kind]+' (original pack photo)';file.type='file';file.accept='image/jpeg,image/png,image/webp';status.dataset.packPhotoStatus=kind;status.style.display='block';label.append(file,status);file.onchange=event=>void uploadPhoto(event,pack,kind);section.append(label);}return section;}
function serialize(){
 form.elements.variants.value=JSON.stringify(packs.map(({row,original})=>{
  const value=name=>row.querySelector('[data-pack-field="'+name+'"]').value;
  const price=name=>value(name).trim()===''?null:Math.round(Number(value(name))*100);
  const variant={...original,label:value('label').trim(),pricePaise:price('retail'),mrpPaise:price('mrp'),prices:{...(original.prices||{})}};
  for(const tier of ['gym','wholesale']){const amount=price(tier);if(amount===null)delete variant.prices[tier];else variant.prices[tier]=amount;}
  return variant;
 }));
}
function input(label,field,value,{required=false}={}){const wrapper=document.createElement('label'),el=document.createElement('input');wrapper.textContent=label;el.dataset.packField=field;el.type=field==='label'?'text':'number';el.value=value??'';el.required=required;if(el.type==='number'){el.min='0.01';el.step='0.01';}else el.maxLength=200;wrapper.append(el);el.addEventListener('input',serialize);return wrapper;}
function addPack(original={id:'pack-'+crypto.randomUUID(),label:'',pricePaise:null,prices:{}}){
 const row=document.createElement('div');row.className='admin-pack-row';const fields=document.createElement('div');fields.className='admin-pack-fields';fields.append(input('Flavour / pack size','label',original.label,{required:true}),input('Customer price (₹)','retail',original.pricePaise===null?'':original.pricePaise/100,{required:original.pricePaise!==null}),input('Confirmed MRP (₹)','mrp',Number.isSafeInteger(original.mrpPaise)?original.mrpPaise/100:''));
 const detail=document.createElement('details'),summary=document.createElement('summary'),trade=document.createElement('div');summary.textContent='Private gym & wholesale prices';trade.append(input('Gym price (₹)','gym',original.prices?.gym?original.prices.gym/100:''),input('Wholesale price (₹)','wholesale',original.prices?.wholesale?original.prices.wholesale/100:''));detail.append(summary,trade);
 const hint=document.createElement('p');hint.textContent=(original.pricePaise===null?'Leave the customer price blank while this pack is coming soon. ':'')+'Set physical quantities in Stock. Private trade prices are never shown to retail customers.';row.append(fields,packPhotoFields(row,original),detail,hint);rows.append(row);packs.push({row,original});renderPackPhotos(row,original);serialize();
}
function photo(){const host=document.getElementById('adminProductImagePreview'),path=form.elements.image.value;host.replaceChildren();if(path){const img=document.createElement('img');img.src=path;img.alt='Selected product photo';host.append(img);}else{const span=document.createElement('span');span.textContent='No product photo yet';host.append(span);}}
document.addEventListener('admin-product-edit',event=>{
 const product=event.detail;packs=[];rows.replaceChildren();document.getElementById('mrpFields').replaceChildren();
 if(!product)form.elements.id.value='product-'+crypto.randomUUID();
 for(const pack of product?.variants||[]){if(product.variants.length===1&&!Object.hasOwn(pack,'images')&&Array.isArray(product.images))pack.images=product.images.slice();addPack(pack);}if(!packs.length)addPack();photo();message.textContent='';
});
document.getElementById('addProductPack').onclick=()=>addPack();
function newProduct(){const select=document.getElementById('productSelect');select.value='new';select.dispatchEvent(new Event('change'));form.elements.name.focus();}
document.getElementById('adminNewProduct').onclick=newProduct;
document.querySelectorAll('[data-new-product]').forEach(a=>a.addEventListener('click',()=>newProduct()));
form.addEventListener('submit',event=>{serialize();const variants=JSON.parse(form.elements.variants.value);if(variants.some(v=>v.mrpPaise!==null&&v.mrpPaise<Math.max(v.pricePaise||0,...Object.values(v.prices)))){event.preventDefault();event.stopImmediatePropagation();message.textContent='MRP must be at least the customer, gym and wholesale selling prices.';}},true);
async function uploadPhoto(event,pack,kind='front'){
 const file=event.target.files[0];if(!file||uploading)return;if(pack&&kind!=='front'&&!pack.image){document.getElementById('productPhotoMessage').textContent='Upload the original front of this pack first.';event.target.value='';return;}uploading=true;const startingId=form.elements.id.value;const status=document.getElementById('productPhotoMessage'),button=form.querySelector('button.btn');button.disabled=true;form.querySelectorAll('input[type=file]').forEach(el=>el.disabled=true);
 try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10000000)throw Error('Choose a JPG, PNG or WebP up to 10 MB.');status.textContent='Uploading photo…';const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const result=await api('/api/admin/store-update-image',{jpeg:canvas.toDataURL('image/jpeg',0.8)});if(form.elements.id.value!==startingId||(pack&&!packs.some(p=>p.original===pack)))throw Error('Product selection changed. Please select the intended product and upload again.');if(pack){setPackPhoto(pack,kind,result.path);}else{form.elements.image.value=result.path;if(packs.length===1)setPackPhoto(packs[0].original,'front',result.path);}for(const {row,original} of packs)renderPackPhotos(row,original);serialize();photo();status.textContent='Photo uploaded. Save & publish the product to apply it.';
 }catch(error){status.textContent=error.message;}finally{uploading=false;button.disabled=false;form.querySelectorAll('input[type=file]').forEach(el=>el.disabled=false);event.target.value='';}
}
document.getElementById('adminProductPhoto').onchange=event=>void uploadPhoto(event,null);
