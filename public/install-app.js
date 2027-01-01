// Network-only PWA. Never stores purchases or customer data offline.
(() => {
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const help=document.getElementById('mvnInstallHelp'),button=document.getElementById('mvnInstallButton'),status=document.getElementById('mvnInstallStatus');
 if(!help||!button||!status)return;
 if('serviceWorker' in navigator&&window.isSecureContext){
  navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{status.textContent='Installation unavailable in this browser. You can still shop online.';});
 }
 if(standalone)return;
 help.hidden=false;
 let deferred;
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;});
 window.addEventListener('appinstalled',()=>{deferred=null;help.hidden=true;});
 button.addEventListener('click',async()=>{
  if(!deferred){status.textContent='Use your browser menu and select Install app or Add to Home Screen.';return;}
  const prompt=deferred;deferred=null;
  try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')help.hidden=true;}catch{status.textContent='Use your browser menu to add MVN to your Home Screen.';}
 });
})();
