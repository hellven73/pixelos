import fs from "node:fs";
import zlib from "node:zlib";
const p=[[46,40],[117,40],[146,69],[146,105],[117,132],[77,132],[77,154],[46,154]],hole=[[77,68],[106,68],[116,78],[116,94],[106,104],[77,104]];
function inside(x,y,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function rounded(x,y){const a=Math.max(46,Math.min(146,x)),b=Math.max(46,Math.min(146,y));return (x-a)**2+(y-b)**2<=39**2;}
function sample(x,y){if(!rounded(x,y))return [0,0,0,0];if(x>=122&&x<=145&&y>=136&&y<=157)return [180,134,255,255];if(inside(x,y,p)&&!inside(x,y,hole)){const t=Math.min(1,Math.max(0,(x+y-80)/220));return [224-96*t,195-141*t,255,255];}return [21,16,37,255];}
function crc(buf){let c=0xffffffff;for(const v of buf){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(name,data){const t=Buffer.concat([Buffer.from(name),data]),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc(t));return Buffer.concat([n,t,c]);}
function png(size){let raw=Buffer.alloc((size*4+1)*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let v=[0,0,0,0];for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++){let c=sample((x+(sx+.5)/2)*192/size,(y+(sy+.5)/2)*192/size);for(let k=0;k<4;k++)v[k]+=c[k];}for(let k=0;k<4;k++)raw[y*(size*4+1)+1+x*4+k]=Math.round(v[k]/4);}const h=Buffer.alloc(13);h.writeUInt32BE(size,0);h.writeUInt32BE(size,4);h[8]=8;h[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",h),chunk("IDAT",zlib.deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);}
fs.writeFileSync("public/icon-192.png",png(192));fs.writeFileSync("public/icon-512.png",png(512));
if(process.argv.includes("--desktop")){
  fs.mkdirSync("desktop-build/PixelOS.iconset",{recursive:true});
  for(const n of [16,32,128,256,512]){fs.writeFileSync("desktop-build/PixelOS.iconset/icon_"+n+"x"+n+".png",png(n));fs.writeFileSync("desktop-build/PixelOS.iconset/icon_"+n+"x"+n+"@2x.png",png(2*n));}
  fs.writeFileSync("desktop/pixelos.png",png(512));
  const images=[16,32,48,64,128,256].map(n=>({n,data:png(n)})),header=Buffer.alloc(6+16*images.length);header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4);let pos=header.length;
  images.forEach(({n,data},i)=>{const o=6+i*16;header[o]=header[o+1]=n===256?0:n;header.writeUInt16LE(1,o+4);header.writeUInt16LE(32,o+6);header.writeUInt32LE(data.length,o+8);header.writeUInt32LE(pos,o+12);pos+=data.length;});
  fs.writeFileSync("desktop-build/PixelOS.ico",Buffer.concat([header,...images.map(x=>x.data)]));
}
