'use strict';
(()=>{
 const dialog=document.getElementById('mvnCollectionDialog');
 const trigger=document.getElementById('mvnOpenCollection');
 const close=document.getElementById('mvnCloseCollection');
 if(!dialog||!trigger)return;
 trigger.addEventListener('click',event=>{
  if(typeof dialog.showModal!=='function'||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  dialog.showModal();
 });
 close?.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
})();
