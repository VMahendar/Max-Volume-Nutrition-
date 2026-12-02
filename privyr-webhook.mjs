const permittedHost='www.privyr.com';
const maxNoteLength=1800;

function webhookEndpoint(){
 const configured=process.env.PRIVYR_INCOMING_WEBHOOK_URL;
 if(!configured)return null;
 let endpoint;
 try{endpoint=new URL(configured);}catch{throw new Error('Invalid Privyr webhook URL.');}
 if(endpoint.protocol!=='https:'||endpoint.hostname!==permittedHost||!endpoint.pathname.startsWith('/api/v1/incoming-leads/'))
  throw new Error('Invalid Privyr webhook URL.');
 endpoint.hash='';
 return endpoint;
}

const value=(input,max=500)=>String(input??'').trim().slice(0,max);
const location=(city,region)=>[value(city,100),value(region,100)].filter(Boolean).join(', ');

function notesFor(form,lead){
 const lines=[`MVN website enquiry reference: ${value(lead?.id,80)}`];
 if(form?.kind==='wholesale'){
  lines.push('Enquiry type: Wholesale');
  lines.push(`Business: ${value(form.business,200)}`);
  lines.push(`Business type: ${value(form.businessType,80)}`);
  lines.push(`Location: ${location(form.city,form.region)}`);
  lines.push(`Products and quantities requested: ${value(form.requirements,1000)}`);
 }else{
  lines.push('Enquiry type: Retail');
  lines.push(`Location: ${location(form.city,form.state)}`);
  const packs=Array.isArray(form.items)?form.items.slice(0,20).map(item=>`${value(item?.variantId,80)} x ${value(item?.quantity,4)}`):[];
  if(packs.length)lines.push(`Selected packs: ${packs.join(', ')}`);
  lines.push('Confirm current stock, price and delivery with the customer on WhatsApp.');
 }
 return lines.join('\\n').slice(0,maxNoteLength);
}

export async function deliverPrivyrLead(form,lead){
 const endpoint=webhookEndpoint();
 if(!endpoint)return false;
 const phoneDigits=value(form?.phone,25).replace(/\\D/g,'');
 const phone=phoneDigits.length>=10?`+91${phoneDigits.slice(-10)}`:'';
 const payload={
  name:value(form?.name,100),
  phone,
  source:form?.kind==='wholesale'?'Max Volume Nutrition Website - Wholesale':'Max Volume Nutrition Website - Retail',
  notes:notesFor(form,lead),
  other_fields:{
   enquiry_type:form?.kind==='wholesale'?'Wholesale':'Retail',
   city:value(form?.city,100),
   region:value(form?.kind==='wholesale'?form?.region:form?.state,100),
   mvn_lead_reference:value(lead?.id,80)
  }
 };
 const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Object.assign(new Error('Privyr webhook returned an error.'),{status:response.status});
 return true;
}
