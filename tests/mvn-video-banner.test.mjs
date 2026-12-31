import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync('public/mvn-video-banner.js','utf8');
function fixture(iso,mobile=false,reduced=false,query=''){
 let now=Date.parse(iso),timeout,mediaListeners={},events={},plays=0;
 const elements=[];
 class E{
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.events={};this.hidden=false;this.dataset={};this.paused=true;this.currentTime=0;this.classes=new Set();this.classList={add:v=>this.classes.add(v),remove:v=>this.classes.delete(v)};}
  append(...children){this.children.push(...children)}
  setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]??null}removeAttribute(k){delete this.attrs[k]}
  addEventListener(k,cb){this.events[k]=cb}
  get src(){return this.attrs.src}set src(v){this.attrs.src=v;if(this.tagName==='img')this.onload?.()}
  load(){this.currentTime=0;this.paused=true}
  play(){plays++;this.paused=false;this.events.playing?.();return Promise.resolve()}
  pause(){this.paused=true;this.events.pause?.()}
 }
 const hero=new E('section');
 const document={body:new E('body'),getElementById:()=>hero,createElement:t=>{const e=new E(t);elements.push(e);return e;},addEventListener:(k,cb)=>events[k]=cb,hidden:false};
 class Clock extends Date{static now(){return now}}
 const matchMedia=q=>({matches:q.includes('max-width')?mobile:reduced,addEventListener:(k,cb)=>{mediaListeners[q]=cb;}});
 runInNewContext(source,{document,window:{},location:{search:query},URLSearchParams,Date:Clock,matchMedia,navigator:{},setTimeout:(cb,ms)=>{timeout={cb,ms};return 1},clearTimeout:()=>{}});
 return {hero,document,elements,events,mediaListeners,get timeout(){return timeout},get plays(){return plays},advance:v=>{now=Date.parse(v)},get wrap(){return hero.children[0]},get video(){return elements.find(x=>x.tagName==='video')},get link(){return elements.find(x=>x.tagName==='a')},get pause(){return elements.find(x=>x.tagName==='button')}};
}
test('seasonal desktop stays active through 2 Jan IST, switches at midnight without changing offer rules',()=>{
 const d=fixture('2027-01-02T23:59:59+05:30');assert.equal(d.wrap.dataset.campaign,'new-year');assert.equal(d.wrap.dataset.viewport,'desktop');assert.match(d.video.src,/new-year-desktop/);assert.ok(d.timeout.ms<2000);
 d.advance('2027-01-03T00:00:00+05:30');d.timeout.cb();assert.equal(d.wrap.dataset.campaign,'regular');assert.match(d.video.src,/regular-desktop/);
 assert.ok(d.hero.classes.has('mvn-video-banner-active'));
});
test('mobile loads only its selected video, scene links and pause are functional',()=>{
 const d=fixture('2027-01-01T12:00:00+05:30',true);assert.equal(d.wrap.dataset.viewport,'mobile');assert.match(d.video.src,/new-year-mobile/);
 d.video.currentTime=9;d.video.events.timeupdate();assert.equal(d.link.href,'/shop.html?brand=globtech');
 d.pause.events.click();assert.equal(d.video.paused,true);d.pause.events.click();assert.equal(d.video.paused,false);
});
test('reduced motion gets a poster, admin previews are undisturbed; all shipped media exist',()=>{
 const d=fixture('2027-01-03T00:00:00+05:30',true,true);assert.equal(d.wrap.dataset.campaign,'regular');assert.equal(d.video.src,undefined);assert.equal(d.plays,0);assert.equal(d.video.hidden,true);
 assert.equal(fixture('2027-01-01T00:00:00+05:30',false,false,'?visual_builder=1').hero.children.length,0);
 for(const season of ['new-year','regular'])for(const viewport of ['desktop','mobile'])for(const ext of ['mp4','webp']){
  const path='public/assets/mvn-campaign/'+season+'-'+viewport+'-20261231.'+ext;assert.ok(existsSync(path));assert.ok(statSync(path).size>1000);
 }
 assert.equal(readFileSync('index.html','utf8'),readFileSync('public/index.html','utf8'));
});
