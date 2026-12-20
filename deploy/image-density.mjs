// MVN 300 DPI metadata standard. Pixel data stays intact; no re-encoding or
// upscaling of original product labels, photographs, logos or certificates.
import {readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
const DPI=300, PPM=Math.round(DPI/0.0254), PNG=Buffer.from([137,80,78,71,13,10,26,10]), EXIF=Buffer.from('Exif\0\0','binary');
const crcTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function pngChunk(type,data){const b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length);b.write(type,4,'ascii');data.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,8+data.length)),8+data.length);return b}
function pngDensity(b){
 const chunks=[PNG],density=Buffer.alloc(9);density.writeUInt32BE(PPM,0);density.writeUInt32BE(PPM,4);density[8]=1;
 let i=8,header=false,ended=false;
 while(i+12<=b.length){const n=b.readUInt32BE(i),end=i+n+12;if(end>b.length)throw Error('truncated PNG');const type=b.toString('ascii',i+4,i+8);
 if(type!=='pHYs')chunks.push(b.subarray(i,end));if(type==='IHDR'){if(n!==13||header)throw Error('invalid PNG header');chunks.push(pngChunk('pHYs',density));header=true}i=end;if(type==='IEND'){ended=true;break}}
 if(!header||!ended)throw Error('invalid PNG');if(i<b.length)chunks.push(b.subarray(i));return Buffer.concat(chunks)
}
function exifTiff(input){
 let b=input?Buffer.from(input):Buffer.from([73,73,42,0,0,0,0,0]);const little=b.toString('ascii',0,2)==='II';
 if(!little&&b.toString('ascii',0,2)!=='MM')throw Error('unknown EXIF byte order');
 const u16=(x,p)=>little?x.readUInt16LE(p):x.readUInt16BE(p),u32=(x,p)=>little?x.readUInt32LE(p):x.readUInt32BE(p),w16=(x,n,p)=>little?x.writeUInt16LE(n,p):x.writeUInt16BE(n,p),w32=(x,n,p)=>little?x.writeUInt32LE(n,p):x.writeUInt32BE(n,p);
 if(b.length<8||u16(b,2)!==42)throw Error('invalid EXIF TIFF');
 let offset=u32(b,4),entries=[],next=0;
 if(offset){if(offset+2>b.length)throw Error('invalid EXIF IFD');let n=u16(b,offset);if(n>4096||offset+2+n*12+4>b.length)throw Error('invalid EXIF entries');for(let i=0;i<n;i++){const row=Buffer.from(b.subarray(offset+2+i*12,offset+14+i*12));entries.push({tag:u16(row,0),row})}next=u32(b,offset+2+n*12)}
 const existing=Object.fromEntries(entries.map(e=>[e.tag,e.row]));
 if(existing[282]&&existing[283]&&existing[296]&&[282,283].every(t=>u16(existing[t],2)===5&&u32(existing[t],4)===1&&u32(existing[t],8)+8<=b.length)&&u16(existing[296],2)===3&&u32(existing[296],4)===1){
 for(const t of [282,283]){let p=u32(existing[t],8);w32(b,DPI,p);w32(b,1,p+4)}let n=u16(b,offset);for(let i=0;i<n;i++){let p=offset+2+i*12;if(u16(b,p)===296){w16(b,2,p+8);w16(b,0,p+10)}}return b
 }
 // Preserve old EXIF bytes/offsets, append a replacement IFD0 and its two rationals.
 entries=entries.filter(e=>![282,283,296].includes(e.tag));for(const tag of [282,283,296])entries.push({tag,row:Buffer.alloc(12)});entries.sort((a,b)=>a.tag-b.tag);
 const start=b.length+(b.length%2),len=2+entries.length*12+4,rat=start+len,out=Buffer.alloc(rat+16);b.copy(out);w32(out,start,4);w16(out,entries.length,start);
 entries.forEach((e,i)=>{let p=start+2+i*12;if(![282,283,296].includes(e.tag)){e.row.copy(out,p);return}w16(out,e.tag,p);w16(out,e.tag===296?3:5,p+2);w32(out,1,p+4);if(e.tag===296)w16(out,2,p+8);else w32(out,rat+(e.tag===283?8:0),p+8)});
 w32(out,next,start+2+entries.length*12);for(let p=rat;p<rat+16;p+=8){w32(out,DPI,p);w32(out,1,p+4)}return out
}
function exifPayload(b){return Buffer.concat([EXIF,exifTiff(b.subarray(0,6).equals(EXIF)?b.subarray(6):b)])}
function jpegSegment(marker,data){if(data.length>65533)throw Error('JPEG metadata too large');const h=Buffer.alloc(4);h[0]=255;h[1]=marker;h.writeUInt16BE(data.length+2,2);return Buffer.concat([h,data])}
function jpegDensity(b){
 const parts=[b.subarray(0,2)];let i=2,jfif=false,done=false;
 while(i<b.length){const begin=i;if(b[i++]!==255)throw Error('invalid JPEG marker');while(b[i]===255)i++;const marker=b[i++];
 if(marker===0xda||marker===0xd9){parts.push(b.subarray(begin));done=true;break}
 if(marker===0x01||(marker>=0xd0&&marker<=0xd7)){parts.push(b.subarray(begin,i));continue}
 if(i+2>b.length)throw Error('truncated JPEG');const n=b.readUInt16BE(i),end=i+n;if(n<2||end>b.length)throw Error('truncated JPEG segment');let p=Buffer.from(b.subarray(i+2,end));
 if(marker===0xe0&&p.length>=14&&p.toString('binary',0,5)==='JFIF\0'){p[7]=1;p.writeUInt16BE(DPI,8);p.writeUInt16BE(DPI,10);parts.push(jpegSegment(marker,p));jfif=true}
 else if(marker===0xe1&&p.subarray(0,6).equals(EXIF)){try{parts.push(jpegSegment(marker,exifPayload(p)))}catch{parts.push(b.subarray(begin,end))}}
 else parts.push(b.subarray(begin,end));i=end}
 if(!done)throw Error('invalid JPEG scan');if(!jfif){const p=Buffer.alloc(14);p.write('JFIF\0',0,'binary');p[5]=1;p[6]=2;p[7]=1;p.writeUInt16BE(DPI,8);p.writeUInt16BE(DPI,10);parts.splice(1,0,jpegSegment(0xe0,p))}return Buffer.concat(parts)
}
function webpChunk(type,data){const h=Buffer.alloc(8);h.write(type,0,'ascii');h.writeUInt32LE(data.length,4);return Buffer.concat([h,data,...(data.length%2?[Buffer.alloc(1)]:[])])}
function webpDensity(b){
 if(b.readUInt32LE(4)+8!==b.length)throw Error('invalid WebP size');let i=12,chunks=[];
 while(i+8<=b.length){const type=b.toString('ascii',i,i+4),n=b.readUInt32LE(i+4),end=i+8+n+(n%2);if(end>b.length)throw Error('truncated WebP');chunks.push({type,data:Buffer.from(b.subarray(i+8,i+8+n))});i=end}
 if(i!==b.length)throw Error('invalid WebP chunks');let ext=chunks.find(x=>x.type==='VP8X');
 if(!ext){const p=chunks.find(x=>x.type==='VP8 '||x.type==='VP8L');if(!p)throw Error('no WebP image');let w,h,alpha=false;
 if(p.type==='VP8 '){if(p.data.length<10||!p.data.subarray(3,6).equals(Buffer.from([157,1,42])))throw Error('invalid VP8');w=p.data.readUInt16LE(6)&0x3fff;h=p.data.readUInt16LE(8)&0x3fff}
 else{if(p.data.length<5||p.data[0]!==47)throw Error('invalid VP8L');const bits=p.data.readUInt32LE(1);w=(bits&0x3fff)+1;h=((bits>>>14)&0x3fff)+1;alpha=!!(bits&0x10000000)}
 if(!w||!h)throw Error('invalid WebP dimensions');const d=Buffer.alloc(10);d[0]=(alpha||chunks.some(x=>x.type==='ALPH')?0x10:0)|(chunks.some(x=>x.type==='ICCP')?0x20:0)|(chunks.some(x=>x.type==='XMP ')?4:0);d.writeUIntLE(w-1,4,3);d.writeUIntLE(h-1,7,3);ext={type:'VP8X',data:d};chunks.unshift(ext)}
 if(ext.data.length!==10)throw Error('invalid VP8X');ext.data[0]|=8;const found=chunks.find(x=>x.type==='EXIF');
 if(found)found.data=exifPayload(found.data);else{const x={type:'EXIF',data:Buffer.concat([EXIF,exifTiff()])},idx=chunks.findIndex(y=>y.type==='XMP ');if(idx<0)chunks.push(x);else chunks.splice(idx,0,x)}
 const body=Buffer.concat(chunks.map(x=>webpChunk(x.type,x.data))),header=Buffer.alloc(12);header.write('RIFF');header.writeUInt32LE(body.length+4,4);header.write('WEBP',8);return Buffer.concat([header,body])
}
export function normalizeImageDensity(input){const b=Buffer.isBuffer(input)?input:Buffer.from(input);try{if(b.subarray(0,8).equals(PNG))return pngDensity(b);if(b[0]===255&&b[1]===216)return jpegDensity(b);if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return webpDensity(b)}catch(e){console.warn('MVN image density: kept original bytes:',e.message)}return b}
// Normalize response copies; never mutate the approved source assets.
export function normalizeEmbeddedMedia(text){return text.replace(/data:image\/(?:png|jpeg|jpg|webp);base64,([A-Za-z0-9+/]+={0,2})/gi,(full,data)=>{const bytes=Buffer.from(data,'base64'),next=normalizeImageDensity(bytes);return next.equals(bytes)?full:full.slice(0,full.indexOf(',')+1)+next.toString('base64')});}
export function normalizePublicMedia(publicDir=resolve('public')){
 let checked=0,requiresMetadata=0,embedded=0,unsupported=0;
 const walk=dir=>{for(const entry of readdirSync(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory()){walk(path);continue}if(!entry.isFile())continue;
 if(/\.(png|jpe?g|webp)$/i.test(path)){checked++;const old=readFileSync(path),next=normalizeImageDensity(old);if(!next.equals(old))requiresMetadata++}
 else if(/\.(avif|gif|ico)$/i.test(path))unsupported++;
 else if(/\.(html|svg)$/i.test(path)){const old=readFileSync(path,'utf8');if(normalizeEmbeddedMedia(old)!==old)embedded++}
 }};walk(publicDir);console.log('MVN media audit: checked '+checked+' PNG/JPEG/WebP assets; '+requiresMetadata+' receive metadata at delivery; '+embedded+' embedded media documents; '+unsupported+' other raster formats unchanged. All source files preserved.');return {checked,requiresMetadata,embedded,unsupported};
}
