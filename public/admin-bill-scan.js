import {api,money} from './commerce-api.js';

const fileInput=document.getElementById('billScanFile');
const supplierInput=document.getElementById('billSupplier');
const referenceInput=document.getElementById('billReference');
const receivedInput=document.getElementById('billReceived');
const scanStatus=document.getElementById('billScanStatus');
const rowsHost=document.getElementById('billScanRows');
const applyButton=document.getElementById('applyBillStock');
let catalog=null,parsedRows=[],busy=false;

const say=text=>{scanStatus.textContent=text;};
const norm=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const stopWords=new Set(['globe','glob','tech','nutrition','pro','series','the','and','pack','size','g','kg','lb']);
function tokens(value){return norm(value).split(/\s+/).filter(x=>x.length>1&&!stopWords.has(x)&&!/^\d+$/.test(x));}
function moneyNumber(value){
 const n=Number(String(value||'').replace(/[,₹\s]/g,''));
 return Number.isFinite(n)&&n>=0&&n<=100000? n : null;
}
function detectSupplier(text){
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(x=>x.length>2);
 return lines.find(x=>/(pvt|private|enterprises|enterprise|traders|distributor|nutrition|foods|sports|supplement|invoice|tax|gst)/i.test(x))||lines.slice(0,3).find(x=>/[A-Za-z]{4}/.test(x))||'';
}
function detectReference(text){
 const lines=text.split(/\r?\n/);
 for(const line of lines){
  const m=line.match(/(?:invoice|bill|inv)[\s.#:-]*(?:no|number|#)?[\s:#-]*([A-Z0-9][A-Z0-9\/-]{2,})/i);
  if(m&&/[0-9]/.test(m[1]))return m[1].replace(/[.,;:]$/,'').slice(0,100);
 }
 return '';
}
function parseQty(line){
 const m=line.match(/(?:qty|quantity|units|nos|pcs)\s*[:x-]?\s*(\d{1,4})/i)||line.match(/\b(\d{1,4})\s*(?:pcs|nos|units)\b/i);
 return m?Number(m[1]||m[2]):'';
}
function parseUnitPrice(line){
 const m=line.match(/(?:rate|unit\s*price|price\s*per\s*unit|cost\s*per\s*unit)\s*[:₹-]*\s*([\d,]+(?:\.\d{1,2})?)/i);
 return m?moneyNumber(m[1]):'';
}
function findRows(text,products){
 const lines=text.split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
 const hits=new Map();
 for(const product of products){
  if(product.id?.startsWith('xmas26-'))continue; // Promotions use the physical product inventory.
  const nameTokens=tokens(product.name);
  if(!nameTokens.length)continue;
  for(let i=0;i<lines.length;i++){
   const line=lines.slice(i,Math.min(lines.length,i+2)).join(' ');
   const n=norm(line),nameHits=nameTokens.filter(t=>n.includes(t)).length;
   if(nameHits<Math.min(2,nameTokens.length))continue;
   const variants=(product.variants||[]).map(v=>({v,score:tokens(v.label).filter(t=>n.includes(t)).length})).sort((a,b)=>b.score-a.score);
   const bestVariant=variants[0];
   const selected=bestVariant?.score>0?bestVariant.v:null;
   const score=nameHits*4+(bestVariant?.score||0);
   const key=selected?.id||product.id||product.name;
   const prior=hits.get(key);
   if(!prior||score>prior.score)hits.set(key,{product,line,score,variant:selected});
  }
 }
 return [...hits.values()].map(hit=>{
  const options=(hit.product.variants||[]).map(v=>({id:v.id,label:v.label,onHand:v.onHand,version:v.version}));
  return {product:hit.product.name,options,variantId:hit.variant?.id||'',quantity:parseQty(hit.line),unitPrice:parseUnitPrice(hit.line),sourceLine:hit.line};
 });
}
function pdfTextLines(items){
 const rows=new Map();
 for(const item of items){
  const y=Array.isArray(item.transform)?Number(item.transform[5]):0;
  const key=Math.round(y/3)*3;
  if(!rows.has(key))rows.set(key,[]);
  rows.get(key).push({x:Number(item.transform?.[4])||0,text:item.str||''});
 }
 return [...rows.entries()].sort((a,b)=>b[0]-a[0]).map(([,parts])=>parts.sort((a,b)=>a.x-b.x).map(x=>x.text).join(' ').trim()).filter(Boolean);
}
function addCell(row,child){const td=document.createElement('td');td.append(child);row.append(td);return td;}
function renderRows(){
 rowsHost.replaceChildren();
 if(!parsedRows.length){rowsHost.hidden=true;return;}
 const wrap=document.createElement('div');wrap.className='table-scroll';
 const table=document.createElement('table');const head=document.createElement('thead'),hr=document.createElement('tr');
 for(const label of ['Product / pack','Quantity','Purchase cost per unit (₹)','Bill text found']){const th=document.createElement('th');th.textContent=label;hr.append(th);}
 head.append(hr);table.append(head);
 const body=document.createElement('tbody');
 parsedRows.forEach((item,index)=>{
  const tr=document.createElement('tr');
  const select=document.createElement('select');select.required=true;
  const blank=document.createElement('option');blank.value='';blank.textContent='Choose exact pack';select.append(blank);
  for(const v of item.options){const option=document.createElement('option');option.value=v.id;option.textContent=item.product+' · '+v.label;select.append(option);}
  select.value=item.variantId;
  select.addEventListener('change',()=>item.variantId=select.value);
  addCell(tr,select);
  const qty=document.createElement('input');qty.type='number';qty.min='1';qty.max='10000';qty.step='1';qty.required=true;qty.value=item.quantity||'';qty.setAttribute('aria-label','Quantity for '+item.product);
  qty.addEventListener('input',()=>item.quantity=Number(qty.value)||'');
  addCell(tr,qty);
  const price=document.createElement('input');price.type='number';price.min='0';price.max='100000';price.step='0.01';price.required=true;price.value=item.unitPrice===''?'':item.unitPrice;price.setAttribute('aria-label','Purchase cost per unit for '+item.product);
  price.addEventListener('input',()=>item.unitPrice=price.value===''?'':Number(price.value));
  addCell(tr,price);
  const line=document.createElement('small');line.textContent=item.sourceLine;addCell(tr,line);
  body.append(tr);
 });
 table.append(body);wrap.append(table);rowsHost.append(wrap);rowsHost.hidden=false;
}
async function getWorker(){
 if(!window.Tesseract?.createWorker)throw Error('Bill reader did not load. Refresh the page and try again.');
 return window.Tesseract.createWorker('eng',1,{
  logger:m=>{if(m.status==='recognizing text')say('Reading bill text… '+Math.round((m.progress||0)*100)+'%');},
  workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.0.0/dist/worker.min.js',
  langPath:'https://tessdata.projectnaptha.com/4.0.0',
  corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.0.0'
 });
}
async function imageCanvas(file){
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const scale=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return canvas;
 }finally{URL.revokeObjectURL(url);}
}
async function readPDF(file,worker){
 if(!window.pdfjsLib?.getDocument)throw Error('PDF reader did not load. Refresh the page and try again.');
 window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
 const bytes=new Uint8Array(await file.arrayBuffer());
 const doc=await window.pdfjsLib.getDocument({data:bytes}).promise;
 if(doc.numPages>8)throw Error('This bill has more than 8 pages. Upload the pages that contain product lines.');
 const parts=[];
 for(let n=1;n<=doc.numPages;n++){
  say('Reading bill page '+n+' of '+doc.numPages+'…');
  const page=await doc.getPage(n);
  const content=await page.getTextContent();
  const text=pdfTextLines(content.items).join('\\n').trim();
  if(text.length>40){parts.push(text);continue;}
  const viewport=page.getViewport({scale:Math.min(2,1800/Math.max(page.getViewport({scale:1}).width,page.getViewport({scale:1}).height))});
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  const result=await worker.recognize(canvas);parts.push(result.data.text||'');
 }
 return parts.join('\n');
}
async function scanFile(){
 if(busy)return;
 const file=fileInput.files?.[0];if(!file)return;
 if(file.size>10*1024*1024){say('Choose a bill file smaller than 10 MB.');return;}
 if(!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)){say('Upload a JPG, PNG, WebP or PDF bill.');return;}
 busy=true;rowsHost.hidden=true;parsedRows=[];catalog=null;
 try{
  catalog=await api('/api/admin/owner-desk');
  say('Preparing the private bill reader…');
  const worker=await getWorker();
  let text='';
  try{
   if(file.type==='application/pdf')text=await readPDF(file,worker);
   else{const canvas=await imageCanvas(file);say('Reading bill text…');const result=await worker.recognize(canvas);text=result.data.text||'';}
  }finally{await worker.terminate();}
  if(!text.trim())throw Error('No readable text was found. Use a clear, well-lit bill photo or PDF.');
  if(!supplierInput.value)supplierInput.value=detectSupplier(text);
  if(!referenceInput.value)referenceInput.value=detectReference(text);
  parsedRows=findRows(text,catalog.products);
  renderRows();
  if(!parsedRows.length){say('The bill was read, but no catalogue product matched. Check the bill photo and match the items manually in Purchases.');return;}
  say('Found '+parsedRows.length+' catalogue item(s). Check the exact pack, quantity and unit purchase cost, then confirm goods received.');
 }catch(error){say(error.message||'Bill reading failed. Try a clearer JPG, PNG, WebP or PDF.');}
 finally{busy=false;}
}
fileInput.addEventListener('change',scanFile);
document.getElementById('applyBillStock').addEventListener('click',async()=>{
 if(busy||!catalog||!parsedRows.length)return;
 const supplier=supplierInput.value.trim(),reference=referenceInput.value.trim();
 if(!supplier||!reference){say('Enter the supplier name and bill number shown on the supplier bill.');return;}
 if(!receivedInput.checked){say('Confirm the goods from this bill are physically received before adding them to stock.');return;}
 for(const item of parsedRows){
  if(!item.variantId||!Number.isInteger(Number(item.quantity))||Number(item.quantity)<1||item.unitPrice===''||!Number.isFinite(Number(item.unitPrice))||Number(item.unitPrice)<0){say('Complete the exact pack, quantity and unit purchase cost for every bill line.');return;}
 }
 busy=true;const button=document.getElementById('applyBillStock');button.disabled=true;
 try{
  const entries=parsedRows.map(item=>({...item,variant:item.options.find(v=>v.id===item.variantId)}));
  const groups=new Map();
  for(const item of entries){const prev=groups.get(item.variantId);if(prev){prev.quantity+=Number(item.quantity);prev.unitPaise+=Math.round(Number(item.unitPrice)*100)*Number(item.quantity);}else groups.set(item.variantId,{...item,quantity:Number(item.quantity),unitPaise:Math.round(Number(item.unitPrice)*100)*Number(item.quantity)});}
  for(const [variantId,item] of groups){
   const unitPaise=Math.round(item.unitPaise/item.quantity);
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(supplier.toLowerCase()+'|'+reference.toLowerCase()+'|'+variantId+'|'+item.quantity+'|'+unitPaise));
   const key='bill-'+[...new Uint8Array(digest)].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');
   await api('/api/admin/owner-desk',{requestKey:key,kind:'purchase',variantId,quantity:item.quantity,unitPaise,version:item.variant.version,contact:supplier,reference,note:'Supplier bill scanned in Owner Purchases; physical receipt confirmed.',confirmed:true});
  }
  say('Bill recorded. Stock and the private purchase ledger were updated.');
  fileInput.value='';supplierInput.value='';referenceInput.value='';receivedInput.checked=false;rowsHost.replaceChildren();rowsHost.hidden=true;parsedRows=[];catalog=null;
  document.dispatchEvent(new Event('owner-stock-changed'));
 }catch(error){say(error.message+' Reload stock before starting a new bill. Reusing the same supplier and bill number prevents duplicate entries.');}
 finally{busy=false;button.disabled=false;}
});
