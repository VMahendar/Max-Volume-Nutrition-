// MVN: the approved five-scene homepage banner, with an independent IST cutoff.
// No price, stock, checkout, promotion or admin setting changes.
(() => {
 'use strict';
 const hero=document.getElementById('mvnSaleHero');
 const preview=new URLSearchParams(location.search);
 if(!hero||document.body.dataset.homepageEditor==='true'||['homepage_editor','visual_builder','carousel_preview'].some(key=>preview.has(key)))return;
 const cutoff=Date.parse('2027-01-03T00:00:00+05:30');
 const mobile=matchMedia('(max-width:760px)'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const asset='/assets/mvn-campaign/';
 const wrap=document.createElement('div');wrap.className='mvn-cinematic-banner';wrap.hidden=true;
 const poster=document.createElement('img');poster.className='mvn-cinematic-poster';poster.alt='';poster.decoding='async';poster.fetchPriority='high';
 const video=document.createElement('video');video.className='mvn-cinematic-video';video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.preload='none';video.setAttribute('aria-hidden','true');video.setAttribute('tabindex','-1');video.hidden=true;
 const shop=document.createElement('a');shop.className='mvn-cinematic-shop';shop.href='/shop.html';
 const pause=document.createElement('button');pause.className='mvn-cinematic-pause';pause.type='button';pause.hidden=true;
 const heading=document.createElement('h1');heading.className='mvn-cinematic-sr';heading.id='mvn-cinematic-heading';
 const locations=document.createElement('p');locations.className='mvn-cinematic-sr';locations.textContent='Online: maxvolumenutriton.shop. Retail: VB Fitness Supplement, Kelambakkam.';
 wrap.append(heading,locations,poster,video,shop,pause);hero.append(wrap);
 const scenes=['','unicorn','globtech','britpro','international'];
 const names=['Shop all supplements','Shop Unicorn Pro Series','Shop Globe-Tech Nutrition','Shop Britpro London','Shop International Protein'];
 let key='',inView=true,paused=false,ready=false,failed=false,timer,version=0;
 const syncLink=()=>{const i=video.hidden?0:Math.min(4,Math.floor(video.currentTime/4));shop.href='/shop.html'+(scenes[i]?'?brand='+scenes[i]:'');shop.setAttribute('aria-label',names[i]+'. '+locations.textContent);};
 function control(){const playing=!video.paused&&!video.hidden;pause.textContent=playing?'Ⅱ Pause':'▶ Play';pause.setAttribute('aria-label',playing?'Pause campaign video':'Play campaign video');pause.hidden=failed;}
 function play(){
  if(!ready||failed||paused||motion.matches||document.hidden||!inView||navigator.connection?.saveData){control();return;}
  if(!video.getAttribute('src'))video.src=asset+key+'.mp4';
  video.play().catch(()=>{control();});
 }
 function stop(){video.pause();control();}
 function schedule(){clearTimeout(timer);const remaining=cutoff-Date.now();if(remaining>0)timer=setTimeout(refresh,Math.min(remaining+25,2147483000));}
 function refresh(){
  const seasonal=Date.now()<cutoff;
  const next=(seasonal?'new-year':'regular')+'-'+(mobile.matches?'mobile':'desktop')+'-20261231';
  schedule();
  if(key===next){play();return;}
  key=next;const current=++version;ready=false;failed=false;stop();video.hidden=true;video.removeAttribute('src');video.load();video.poster=asset+next+'.webp';poster.hidden=false;poster.onload=()=>{
   if(current!==version)return;
   ready=true;wrap.hidden=false;wrap.dataset.campaign=seasonal?'new-year':'regular';wrap.dataset.viewport=mobile.matches?'mobile':'desktop';hero.classList.add('mvn-video-banner-active');hero.setAttribute('aria-labelledby',heading.id);control();play();
  };
  poster.onerror=()=>{if(current!==version)return;ready=false;wrap.hidden=true;hero.classList.remove('mvn-video-banner-active');hero.setAttribute('aria-labelledby','mvn-sale-title');};
  heading.textContent=seasonal?'New Year 2027 — Special Offer':'Premium supplements — four brands, one destination';
  poster.src=asset+next+'.webp';syncLink();
 }
 video.addEventListener('playing',()=>{if(!ready)return;video.hidden=false;poster.hidden=true;syncLink();control();});
 video.addEventListener('pause',control);
 video.addEventListener('timeupdate',syncLink);
 video.addEventListener('error',()=>{failed=true;video.hidden=true;poster.hidden=false;syncLink();control();});
 pause.addEventListener('click',()=>{if(!video.paused){paused=true;stop();}else{paused=false;if(motion.matches||navigator.connection?.saveData){if(!video.getAttribute('src'))video.src=asset+key+'.mp4';video.play().catch(control);}else play();}});
 shop.addEventListener('click',syncLink);
 mobile.addEventListener('change',refresh);
 motion.addEventListener('change',()=>{if(motion.matches){stop();video.hidden=true;poster.hidden=false;syncLink();}else play();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else refresh();});
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;if(inView)play();else stop();},{threshold:.1}).observe(wrap);
 refresh();
})();
