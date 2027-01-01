// Muted autoplay only when visible and appropriate for this customer's settings.
(()=>{'use strict';const motion=matchMedia('(prefers-reduced-motion: reduce)');
 for(const video of document.querySelectorAll('[data-mvn-owner-video]')){
  let visible=false,userPaused=false,automaticPause=false,started=false;
  const pause=()=>{if(!video.paused){automaticPause=true;video.pause();}};
  const sync=()=>{if(visible&&!document.hidden&&!motion.matches&&!navigator.connection?.saveData&&!userPaused){video.play().then(()=>{started=true;}).catch(()=>{});}else pause();};
  video.addEventListener('pause',()=>{if(automaticPause){automaticPause=false;return;}if(started&&visible&&!document.hidden)userPaused=true;});
  video.addEventListener('play',()=>{userPaused=false;});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.15;sync();},{threshold:[0,.15]}).observe(video);else{visible=true;sync();}
  document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
 }
})();