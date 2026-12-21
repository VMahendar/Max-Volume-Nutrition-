/* MVN catalogue assistant: exact published prices, no medical or stock guesses. */
(() => {
 const launcher=document.querySelector('#mvn-chat-open'),dialog=document.querySelector('#mvn-chat');
 if(!launcher||!dialog)return;
 const log=dialog.querySelector('[role="log"]'),form=dialog.querySelector('form'),input=form.elements.question,call=dialog.querySelector('footer');
 const money=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(paise/100);
 const categories=[
  [/whey|protein powder|isolate/i,'whey'],[/mass|gainer|nitro/i,'mass'],
  [/creatine|crea pump/i,'creatine'],[/pre.?workout|force 1|sturdy/i,'pre'],[/vitamin|musclevite/i,'vitamins'],[/amino|eaa|bcaa/i,'amino']
 ];
 function add(text,customer=false,links=[]){const bubble=document.createElement('p');bubble.textContent=text;if(customer)bubble.className='mvn-chat-customer';
  for(const [label,href] of links){const a=document.createElement('a');a.href=href;a.textContent=label;bubble.append(document.createTextNode(' '),a)}
  log.append(bubble);log.scrollTop=log.scrollHeight;
 }
 async function ask(question){
  add(question,true);call.hidden=false;
  if(/side effect|medical|pregnan|medicine|dosage|dose|disease|diabet|kidney|steroid/i.test(question)){add('For supplement safety, check the actual pack label and consult a qualified healthcare professional. I can help you find the correct product information.');return}
  if(/wholesale|dealer|trainer|gym owner|distribut|bulk/i.test(question)){add('Gyms, trainers and retail shops can register for approved private pricing and submit mixed-product bulk enquiries. GST and business details are reviewed by the MVN team.',false,[['Wholesale registration','/wholesale-account.html'],['Contact trade team','/dealer.html']]);return}
  if(/track|where.*order|order status/i.test(question)){add('Use your private order-request tracking link or sign in to see saved orders. Never share an OTP or payment PIN.',false,[['Track request','/track-order.html'],['My account','/account.html']]);return}
  if(/deliver|shipp|courier|pin.?code|dispatch/i.test(question)){add('Our team confirms serviceability, delivery charge and dispatch estimate before accepting an order. Automated shipping is currently disabled.',false,[['Delivery details','/shipping.html']]);return}
  if(/refund|return|wrong|damag/i.test(question)){add('Report damaged or wrong products within 48 hours of delivery with your order reference and photographs. This does not limit applicable consumer rights.',false,[['Returns and refunds','/returns.html']]);return}
  if(/payment|pay|cod|cash|upi|razorpay|checkout|order/i.test(question)){add('Add products to cart and submit an order request. MVN confirms stock, delivery and the final total. Online payments are disabled.',false,[['Open shop','/shop.html']]);return}
  if(/kelambakkam|address|location|contact|phone/i.test(question)){add('MVN handles online retail and wholesale enquiries from Kelambakkam, Chennai. Contact our team at +91 77088 30513.',false,[['Contact MVN','/contact.html']]);return}
  if(/^(hi|hello|hey)[!. ]*$/i.test(question)){add('Hi! Ask me about a product, pack price, stock, an order or wholesale.');return}
  const category=categories.find(([pattern])=>pattern.test(question))?.[1];
  if(category||/offer|combo|gift|shaker|price|cost|stock|product|supplement|flavo[u]?r/i.test(question)){
   const pending=document.createElement('p');pending.textContent='Checking the MVN catalogue…';log.append(pending);
   try{
    const response=await fetch('/api/retail/catalog',{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error();
    const payload=await response.json();if(payload.tier!=='retail'||!Array.isArray(payload.products))throw Error();
    const map={'protein':'whey','mass gainer':'mass','pre-workout':'pre','multivitamin':'vitamins'};
    const offers=/offer|combo|gift|shaker/i.test(question);
    const products=payload.products.filter(p=>!category||(map[String(p.category).toLowerCase()]||String(p.category).toLowerCase())===category);
    const matches=products.flatMap(p=>(p.variants||[]).filter(v=>Number.isSafeInteger(v.pricePaise)&&v.pricePaise>0&&(!offers||v.id.startsWith('xmas26-'))).map(v=>({p,v})));
    pending.remove();if(!matches.length){add('I could not find a currently priced pack matching that request. Our team can help.',false,[['View collection','/shop.html']]);return;}
    // No dietary advice or promise of stock. Only current catalogue data.
    for(const {p,v} of matches.slice(0,4)){const stock=v.stock===0?'Out of stock':v.stock>0?'In stock':'Availability to confirm';
     add(p.name+' · '+v.label+' · '+money(v.pricePaise)+' · '+stock,false,[['View pack','/shop.html?'+new URLSearchParams({q:p.name})]]);
    }
    if(matches.length>4)add('More matching packs are available in the shop.',false,[['Browse all','/shop.html'+(category?'?cat='+category:'')]]);
   }catch{pending.remove();add('Live catalogue prices are temporarily unavailable. Please browse the shop or contact MVN for confirmation.',false,[['Open shop','/shop.html']])}
   return
  }
  add('I can help with catalogue prices, stock, offers, order support and wholesale. For other questions, please contact the MVN team.',false,[['Contact us','/contact.html']]);
 }
 launcher.addEventListener('click',()=>dialog.showModal());dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
 form.addEventListener('submit',event=>{event.preventDefault();const question=input.value.trim();if(!question)return;input.value='';void ask(question.slice(0,300))});
 for(const b of dialog.querySelectorAll('[data-question]'))b.addEventListener('click',()=>void ask(b.dataset.question));
})();
