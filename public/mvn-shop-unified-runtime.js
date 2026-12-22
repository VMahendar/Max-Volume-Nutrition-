'use strict';
(()=>{
 const isShop=()=>document.body?.classList.contains('mvn-full-shop')
  &&new URLSearchParams(location.search).get('visual_builder')!=='1';
 const set=(selector,styles)=>{
  const node=document.querySelector(selector);if(!node)return;
  for(const [rule,value] of Object.entries(styles))node.style.setProperty(rule,value,'important');
 };
 function normalize(){
  if(!isShop())return;
  const emblem=!!document.getElementById('mvn-emblem-header');
  set('header.storehead',{'background-color':emblem?'#fff':'#080808','background-image':'none','border-bottom':emblem?'1px solid #e7e7e7':'1px solid #3e3e3e'});
  set('#shop',{'background-color':emblem?'#fff':'#F8F7F5','background-image':'none',width:'100%','max-width':'none',margin:'0'});
  set('#shop>.section-title',{
   display:'flex','background-color':emblem?'#fff':'#080808',background:emblem?'#fff':'#080808',
   'background-image':'none',color:emblem?'#111':'#fff','border-top':emblem?'0':'4px solid #D3AF37',
   'border-radius':'0',width:'100%','max-width':'1440px',
   'margin-left':'auto','margin-right':'auto'
  });
  set('#shop>.section-title h1',{'color':emblem?'#111':'#fff'});
  set('#shop>.section-title h1 strong',{'color':emblem?'#111':'#fff'});
  set('#shop>.section-title>p',{'color':emblem?'#555':'#d5d5d5'});
  set('#shop>.productbar',{
   'background-color':'#fff','background-image':'none',
   color:'#1C222B','max-width':'1440px',
   'margin-left':'auto','margin-right':'auto'
  });
  set('#shop>.cats',{'max-width':'1440px','margin-left':'auto','margin-right':'auto'});
  set('.mvn-compact-footer',{'background-color':emblem?'#fff':'#080808','background-image':'none'});
 }
 document.addEventListener('DOMContentLoaded',normalize,{once:true});
 window.addEventListener('load',normalize,{once:true});
 window.addEventListener('pageshow',normalize);
})();
