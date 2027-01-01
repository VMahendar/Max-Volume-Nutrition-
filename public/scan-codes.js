/* Self-contained, verified QR matrices; no external QR service or tracking. */
const QR_LINKS = [
 {id:'website',title:'SHOP WEBSITE',subtitle:'Browse retail products and send orders',url:'https://maxvolumenutriton.shop/',n:37,bits:'AAAAAAAAAAAAAAAAAAAAAAAAAP4XQ/gEFYhQQC6oqLoBdda10Auj966AQR9hBAP6qq/gABWCAACCo05wAS9TjYAC2BCAALFHX4AIbuMggDw7PcwCTL8rgAm71EUAIxtJYAYChP3AMMeusgE6lzkACXmF+4AASnRgA/m+64AQTbcTALpUn8AF0SujgC6HVfwBBBUL0A/ufRIAAAAAAAAAAAAAAAAAAAAAAAAAAA=='},
 {id:'app',title:'INSTALL WEB APP',subtitle:'Open the mobile storefront and add to home screen',url:'https://maxvolumenutriton.shop/mobile-app.html',n:41,bits:'AAAAAAAAAAAAAAAAAAAAAAAAAAAA/iV3P4BBP5LQQC6fTAugF0/fRdALpGfS6AQV/LEEA/qqqv4AANPPAACWlI3QAF7CdXjAOpWOvqAJoqa1gASmOqZQAKDbd2wDfTdH9ADr4Z5SAJbDRykANo9g6oAHyhEo4AEbEWIgCXjkjBgCjViFvAOqS0paAOoaf0oAh2JF+QAATS9GQD+JuKvAEFUd0RALodKPwAXWP7l4AuiPYioBBLi7AAD+l7WNAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=='},
 {id:'whatsapp',title:'WHATSAPP ORDERS',subtitle:'Message the MVN team for stock and order confirmation',url:'https://wa.me/917708830513',n:33,bits:'AAAAAAAAAAAAAAAAAAAAAAD+Wj+AQRfQQC6wq6AXX7XQC6yi6AQXzQQD+qr+AAHCAAC+Pb4ALr8IgAK6b2AGvS4QALzLuAWpcKgC3gd2AXhxMQC6ZPoAAF3GAD+JKuAQXXGAC6xfoAXV03wC64AaAQTDuQD+hH+AAAAAAAAAAAAAAAAAAAAAAAA='}
];
function QRimage(data) {
 const bytes=Uint8Array.from(atob(data.bits),c=>c.charCodeAt(0));
 const n=data.n;let d='';
 for(let y=0;y<n;y++) for(let x=0;x<n;){
  const index=y*n+x;
  if(!((bytes[index>>3]>>(7-(index&7)))&1)){x++;continue;}
  let run=1;
  for(;x+run<n;run++){const next=y*n+x+run;if(!((bytes[next>>3]>>(7-(next&7)))&1))break;}
  d+='M'+x+' '+y+'h'+run+'v1h-'+run+'z';
  x+=run;
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges"><rect width="'+n+'" height="'+n+'" fill="#fff"/><path fill="#09244e" d="'+d+'"/></svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function qrCard(item) {
 const a=document.createElement('article');a.className='mvn-qr-card';
 const title=document.createElement('h3');title.textContent=item.title;
 const text=document.createElement('p');text.textContent=item.subtitle;
 const img=document.createElement('img');img.src=QRimage(item);img.alt='Scannable QR code: '+item.title;img.width=196;img.height=196;img.loading='lazy';img.decoding='async';
 const actions=document.createElement('div');actions.className='mvn-qr-actions';
 const open=document.createElement('a');open.href=item.url;open.target='_blank';open.rel='noopener noreferrer';open.textContent='OPEN LINK';
 const download=document.createElement('a');download.href=img.src;download.download='MVN-'+item.id+'-QR.svg';download.textContent='SAVE QR';download.className='mvn-save-qr';
 actions.append(open,download);a.append(img,title,text,actions);return a;
}
function initQrCodes(){
 const page=document.getElementById('mvn-qr-list');
 if(page)page.replaceChildren(...QR_LINKS.map(qrCard));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initQrCodes,{once:true});else initQrCodes();
