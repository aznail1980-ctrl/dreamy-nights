const fs=require('fs'),path=require('path'),assert=require('assert/strict'),dir=path.resolve(__dirname,'../assets/audio-v457');
function pcm(id){const b=fs.readFileSync(path.join(dir,id+'.wav'));let i=12;const ch=b.readUInt16LE(22),rate=b.readUInt32LE(24);while(i<b.length){const size=b.readUInt32LE(i+4);if(b.toString('ascii',i,i+4)==='data')return{rate,a:Array.from({length:size/2/ch},(_,j)=>b.readInt16LE(i+8+j*2*ch)/32768)};i+=size+8+(size%2);}throw Error('Missing PCM');}
const energy=a=>a.reduce((n,v)=>n+v*v,0)/a.length;
for(const hero of ['ari','popo']){const hit=pcm('hit-3-'+hero+'-0');for(const kind of ['jump','jump-2'])for(const n of [0,1,2]){const {a,rate}=pcm(`${kind}-${hero}-${n}`);assert(energy(a)>.0005);assert(Math.abs(a.at(-1))<.002,'ends in silence');assert(a.length/rate<=.31,'short');assert(a.length/rate<hit.a.length/hit.rate,'a hop is lighter than a blow');}}
console.log('PASS both keepers: three takes of each jump, short, ending in silence');
