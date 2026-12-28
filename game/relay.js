/* Sound by way of the room's server, for friends whose networks allow no direct line: 16,000 samples a second, a byte each,
   a tenth of a second at a time. */
const RATE=16000,PIECE=1600;
/* mu-law: a byte per sample, fine for quiet sounds and coarse for loud ones, as on the telephone */
export function pack(f){let s='';for(const v of f){const a=Math.min(1,Math.abs(v)),m=Math.round(Math.log1p(255*a)/Math.log(256)*127);s+=String.fromCharCode(v<0?m|128:m)}return btoa(s)}
export function unpack(b){const s=atob(b),f=new Float32Array(s.length);for(let i=0;i<s.length;i++){const c=s.charCodeAt(i),a=(256**((c&127)/127)-1)/255;f[i]=c&128?-a:a}return f}
/* runs next to the audio, away from the drawing: brings the microphone down to our rate and hands over a piece at a time */
const WORK=`registerProcessor('pieces',class extends AudioWorkletProcessor{constructor(){super();this.o=new Float32Array(${PIECE});this.n=0;this.p=0;this.s=0;this.c=0}
process(i){const x=i[0][0];if(x)for(const v of x){this.s+=v;this.c++;this.p+=${RATE};if(this.p>=sampleRate){this.p-=sampleRate;this.o[this.n++]=this.s/this.c;this.s=this.c=0;if(this.n===${PIECE}){this.port.postMessage(this.o.slice());this.n=0}}}return true}})`;
const ready=new WeakMap();
export function makeRelay({context,send}){
  let src=null,node=null,job=0,speaking=false,before=null,pinged=0;const outs=new Map();
  return{
    async open(mic){const my=++job,ac=context();if(!ac?.audioWorklet)return;
      try{if(!ready.has(ac)){const u=URL.createObjectURL(new Blob([WORK],{type:'text/javascript'}));ready.set(ac,ac.audioWorklet.addModule(u))}await ready.get(ac);if(my!==job)return;
        src=ac.createMediaStreamSource(mic);node=new AudioWorkletNode(ac,'pieces',{numberOfOutputs:0,channelCount:1,channelCountMode:'explicit'});
        node.port.onmessage=e=>{if(speaking){if(before)send(pack(before));before=null;send(pack(e.data))}else before=e.data}; // the piece before the first word goes along, so its start is not lost
        src.connect(node)}catch(e){ready.delete(ac);console.warn('voice',e)}},
    talk(on){speaking=on;if(Date.now()-pinged>2000){pinged=Date.now();send('')}}, // says that we are here, also while nobody speaks
    /* returns how loud it is */
    play(id,s){const ac=context();if(!ac)return 0;let f;try{f=unpack(s)}catch{return 0}if(!f.length)return 0;
      const o=outs.get(id)||{at:0,wait:.12};outs.set(id,o);const now=ac.currentTime;
      if(o.at<now+.01){if(o.at&&now-o.at<.6)o.wait=Math.min(.7,o.wait+.08);o.at=now+o.wait}else if(o.at>now+1.4)return 0; // late pieces: wait a little longer from here on
      const b=ac.createBuffer(1,f.length,RATE);b.copyToChannel(f,0);const n=ac.createBufferSource();n.buffer=b;n.connect(ac.destination);n.start(o.at);o.at+=b.duration;
      let e=0;for(const v of f)e+=v*v;return Math.sqrt(e/f.length)},
    drop(id){outs.delete(id)},
    close(){job++;speaking=false;before=null;src?.disconnect();if(node)node.port.onmessage=null;src=node=null;outs.clear()}}}
