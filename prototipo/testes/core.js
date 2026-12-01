const fs=require('fs'),zlib=require('zlib');
function decode(txt,n){const s=[0,10,13,34,38,39,60,92],a=new Uint8Array(n);let o=0,b=0,r=0;const i=e=>{o=(o<<7)|e;b+=7;if(b>=8){b-=8;if(r<n)a[r++]=(o>>b)&255;o&=(1<<b)-1}};
for(let t=0;t<txt.length;t++){const c=txt.charCodeAt(t);c<128?i(c):c<1152?(i(s[(c-128)>>7]),i((c-128)&127)):i(s[c-1152])}return a}
function core(html){const m=html.match(/<script type="text\/plain" id="z-core" data-n="(\d+)">([\s\S]*?)<\/script>/);return JSON.parse(zlib.gunzipSync(Buffer.from(decode(m[2],+m[1]))).toString())}
module.exports={core};
if(require.main===module){const c=core(fs.readFileSync(require('path').resolve(__dirname,'../../index.html'),'utf8'));console.log(Object.keys(c), Object.keys(c.map).slice(0,5), Object.entries(c.v3).slice(0,3), c.meta.map(m=>[m.id,m.c.reduce((a,x)=>a+x.s.length,0)]))}
