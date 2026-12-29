/* The replay of the best takedown: a tape that always holds the last seconds of the race, and a film made of the picture and the sound. */
const BEFORE=1.9,AFTER=1.6;

/* t: seconds of game time. A frame is what the race looked like, an event is something that blew up. */
export function makeTape(){
  let t=0,last=-1,frames=[],events=[],waiting=[],best=null;
  const cut=o=>{if(best&&o.score<best.score)return;best={...o,frames:frames.filter(f=>f.t>=o.t-BEFORE&&f.t<=o.t+AFTER),events:events.filter(e=>e.t>=o.t-BEFORE&&e.t<=o.t+AFTER)}};
  return{get best(){return best},
    reset(){t=0;last=-1;frames=[];events=[];waiting=[];best=null},
    roll(dt,shot){t+=dt;if(t-last>=1/32){last=t;frames.push({...shot(),t});while(frames[0].t<t-BEFORE-AFTER-.4)frames.shift();while(events[0]&&events[0].t<frames[0].t)events.shift()}
      while(waiting[0]&&waiting[0].t+AFTER<=t)cut(waiting.shift())},
    note(f,a){events.push({t,f,a})},
    /* a moment worth keeping; the higher the score the better, and of two equals the later one */
    mark(o,shot){last=t;frames.push({...shot(),t});waiting.push({...o,t})},
    end(){for(const w of waiting)cut(w);waiting=[]}}}

/* the two frames around time t, and how far it is between them */
export function around(frames,t,from=0){let i=from;while(i<frames.length-1&&frames[i+1].t<=t)i++;const a=frames[i],b=frames[i+1]||a;return{i,a,b,k:b===a?0:Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1)))}}

const KINDS=['video/mp4;codecs=avc1.4D401F,mp4a.40.2','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
/* Films the canvas, with a title and an address drawn over it. sound: a MediaStream or null. */
export function makeFilm(view){
  let rec=null,c=null,g=null,parts=[],done=null;
  return{get on(){return!!rec},
    start(sound){
      this.drop();if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return false;const kind=KINDS.find(k=>MediaRecorder.isTypeSupported(k));if(!kind)return false;
      const tall=view.width<view.height;c=document.createElement('canvas');c.width=tall?720:1280;c.height=tall?1280:720;g=c.getContext('2d',{alpha:false});
      try{const s=c.captureStream(30);for(const a of sound?.getAudioTracks()||[])s.addTrack(a);const r=new MediaRecorder(s,{mimeType:kind,videoBitsPerSecond:5e6}),got=[];parts=got;
        done=new Promise(ok=>{r.ondataavailable=e=>{if(e.data.size)got.push(e.data)};r.onerror=()=>ok(null);
          r.onstop=()=>{for(const v of s.getVideoTracks())v.stop();const type=kind.split(';')[0];ok(got.length?new File(got,'sunset-chase.'+type.split('/')[1],{type}):null)}});
        r.start(500);rec=r;return true}catch{rec=null;return false}},
    draw({title,joke,by,url,rtl,live}){if(!rec)return;const W=c.width,H=c.height,k=Math.max(W/view.width,H/view.height),w=view.width*k,h=view.height*k;g.drawImage(view,(W-w)/2,(H-h)/2,w,h);
      {const B=H*(W<H?.075:.09);for(const y of[0,H]){const q=g.createLinearGradient(0,y,0,y?H-B*2.6:B*2.6);q.addColorStop(0,'rgba(8,12,17,.95)');q.addColorStop(.36,'rgba(8,12,17,.9)');q.addColorStop(.42,'rgba(8,12,17,.42)');q.addColorStop(1,'rgba(8,12,17,0)');g.fillStyle=q;g.fillRect(0,y?H-B*2.6:0,W,B*2.6)}}
      if(live){g.fillStyle='#ff4a34';g.beginPath();g.arc(44,44,11,0,7);g.fill();g.fillStyle='#fff';g.font='800 30px Assistant,Cairo,Arial,sans-serif';g.textAlign='left';g.textBaseline='middle';g.direction='ltr';g.fillText('REPLAY',66,46)}
      g.direction=rtl?'rtl':'ltr';g.textAlign='center';g.textBaseline='middle';
      const text=(s,y,size,font='700 {}px Karantina,Oswald,Cairo,Impact,sans-serif',fill='#fff')=>{let z=size;do{g.font=font.replace('{}',z);z-=4}while(z>20&&g.measureText(s).width>W-70);g.lineWidth=z/6;g.lineJoin='round';g.strokeStyle='#0c141b';g.strokeText(s,W/2,y);g.fillStyle=fill;g.fillText(s,W/2,y)};
      const body='800 {}px Assistant,Cairo,Arial,sans-serif';
      if(title)text(title,H*.17,104);if(by)text(by,H*.17+74,36,body);if(joke)text(joke,H*.82,84,undefined,'#ffc02e');g.direction='ltr';text(url,H*.945,34,body)},
    async stop(){const r=rec;rec=null;if(!r)return null;try{r.stop()}catch{return null}return done},
    drop(){const r=rec;rec=null;if(r){r.onstop=null;try{r.stop()}catch{}}}}}
