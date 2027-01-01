import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {existsSync,mkdirSync,readdirSync,statSync,writeFileSync,createReadStream,unlinkSync} from 'node:fs';
export const videoLimit=16*1024*1024,videoQuota=64*1024*1024;
const mediaPattern=/^assets\/website-videos\/([a-f0-9]{64})\.mp4$/;
export function videoFile(dir,path){
 const m=mediaPattern.exec(path||'');return m?resolve(dir,m[1]+'.mp4'):null;
}
export function videoExists(dir,path){const file=videoFile(dir,path);return !!file&&existsSync(file)&&statSync(file).isFile();}
export function saveWebsiteVideo(dir,bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<32||bytes.length>videoLimit||bytes.toString('ascii',4,8)!=='ftyp'||!bytes.includes(Buffer.from('moov'))||!bytes.includes(Buffer.from('mdat')))throw Error('Choose a valid MP4 video smaller than 16 MB.');
 const path='assets/website-videos/'+createHash('sha256').update(bytes).digest('hex')+'.mp4',file=videoFile(dir,path);
 mkdirSync(dir,{recursive:true});
 if(existsSync(file))return path;
 const used=readdirSync(dir).filter(n=>/^[a-f0-9]{64}\.mp4$/.test(n)).reduce((sum,n)=>sum+statSync(resolve(dir,n)).size,0);
 if(used+bytes.length>videoQuota)throw Error('Website video storage is full (64 MB). Use a smaller MP4 or remove unused videos from Website Management.');
 writeFileSync(file,bytes,{flag:'wx'});return path;
}
export function parseVideoRange(range,size){
 if(!range)return {status:200,start:0,end:size-1};
 const m=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!m)return null;
 let start=m[1]?Number(m[1]):null,end=m[2]?Number(m[2]):null;
 if(start===null&&end>0){start=Math.max(0,size-end);end=size-1;}
 else if(start!==null)end=end===null?size-1:Math.min(end,size-1);
 if(start===null||end===null||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return null;
 return {status:206,start,end};
}
export function serveWebsiteVideo(req,res,dir,path){
 if(!videoExists(dir,path))return false;
 const file=videoFile(dir,path),size=statSync(file).size,r=parseVideoRange(req.headers.range,size);
 const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'public, max-age=31536000, immutable'};
 if(!r){res.writeHead(416,{...headers,'Content-Range':'bytes */'+size});res.end();return true;}
 if(r.status===206)headers['Content-Range']='bytes '+r.start+'-'+r.end+'/'+size;
 headers['Content-Length']=r.end-r.start+1;res.writeHead(r.status,headers);
 if(req.method==='HEAD')res.end();else{const stream=createReadStream(file,{start:r.start,end:r.end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);}
 return true;
}

export function removeUnusedWebsiteVideos(dir,posts){
 if(!existsSync(dir))return 0;
 const used=new Set(posts.map(p=>p.video).filter(Boolean));let count=0;
 for(const name of readdirSync(dir)){if(!/^[a-f0-9]{64}\.mp4$/.test(name))continue;if(used.has('assets/website-videos/'+name))continue;unlinkSync(resolve(dir,name));count++;}
 return count;
}
