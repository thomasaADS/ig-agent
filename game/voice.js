/* Voice chat between the friends in a room: straight from player to player (WebRTC), at most four, so three lines each.
   The room only passes on the greetings. The one with the smaller id calls, and calls again when a line drops. */
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}],PATIENCE=12000;
export const canTalk=()=>!!(window.RTCPeerConnection&&window.isSecureContext);
export function makeVoice({send,me,context,onChange,onLevel}){
  const lines=new Map();let key='',mic=null,muted=false,starting=false,room=null,ear=null,timer=0,talking=false,loud=0;
  const V={get on(){return !!key},get muted(){return muted||!mic},get deaf(){return !!key&&!mic},get starting(){return starting},lines,
    /* 'ok', 'silent' without a microphone: that player only listens; 'off' when the browser cannot do it */
    async start(){
      if(key||starting)return'ok';if(!canTalk())return'off';starting=true;onChange();
      try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch{mic=null}
      if(!starting){mic?.getTracks().forEach(t=>t.stop());mic=null;return'ok'}
      starting=false;muted=false;key=Math.random().toString(36).slice(2,12);ear=mic&&listen(mic);timer=setInterval(watch,120);V.hello();onChange();return mic?'ok':'silent'},
    hello(){if(key)send({t:'voice',on:key})},
    stop(){starting=false;if(key){key='';send({t:'voice',on:''})}clearInterval(timer);for(const id of [...lines.keys()])hang(id);mic?.getTracks().forEach(t=>t.stop());mic=null;ear?.close();ear=null;talking=false;onLevel('',false,false);onChange()},
    mute(m=!muted){muted=m;mic?.getAudioTracks().forEach(t=>{t.enabled=!m});onChange()},
    room(v){room=v;if(!key)return;const mine=v.members.find(m=>m.id===me());if(mine&&mine.voice!==key)V.hello();
      const there=new Map(v.members.filter(m=>m.id!==me()&&m.voice&&m.here).map(m=>[m.id,m.voice]));
      for(const [id,l] of lines)if(there.get(id)!==l.key)hang(id);
      for(const [id,k] of there){const l=lines.get(id);if(me()<id&&(!l||l.pc.connectionState==='failed'||l.pc.connectionState!=='connected'&&Date.now()-l.t>PATIENCE))call(id,k)}},
    async sig(m){ // a greeting from somebody
      if(!key||m.for!==key)return;let l=lines.get(m.from);
      try{if(m.k==='offer'){l=line(m.from,m.key);await l.pc.setRemoteDescription({type:'offer',sdp:m.sdp});for(const t of l.pc.getTransceivers())t.direction=mic?'sendrecv':'recvonly';await l.pc.setLocalDescription(await l.pc.createAnswer());await greet(l,'answer')}
        else if(l&&l.key===m.key&&l.pc.signalingState==='have-local-offer')await l.pc.setRemoteDescription({type:'answer',sdp:m.sdp})}
      catch(e){console.warn('voice',e)}}};
  function line(id,k){hang(id);const pc=new RTCPeerConnection({iceServers:ICE}),out=new Audio(),l={id,key:k,pc,out,ear:null,t:Date.now(),talks:false};out.autoplay=true;out.playsInline=true;lines.set(id,l);
    if(mic)for(const t of mic.getTracks())pc.addTrack(t,mic);
    pc.ontrack=e=>{const s=e.streams[0]||new MediaStream([e.track]);out.srcObject=s;out.play().catch(()=>{});l.ear?.close();l.ear=listen(s)};
    pc.onconnectionstatechange=()=>onChange();return l}
  async function call(id,k){const l=line(id,k);if(!mic)l.pc.addTransceiver('audio',{direction:'recvonly'});
    try{await l.pc.setLocalDescription(await l.pc.createOffer());await greet(l,'offer')}catch(e){console.warn('voice',e)}}
  /* one greeting with every address in it, in place of many small ones */
  async function greet(l,k){const pc=l.pc;if(pc.iceGatheringState!=='complete')await new Promise(ok=>{setTimeout(ok,1500);pc.onicegatheringstatechange=()=>pc.iceGatheringState==='complete'&&ok()});
    if(lines.get(l.id)===l&&key)send({t:'sig',to:l.id,k,for:l.key,sdp:pc.localDescription.sdp})}
  function hang(id){const l=lines.get(id);if(!l)return;lines.delete(id);l.pc.onconnectionstatechange=null;l.pc.close();l.out.srcObject=null;l.ear?.close();if(l.talks)onLevel(id,false,false)}
  function listen(stream){const ac=context();if(!ac)return null;try{const src=ac.createMediaStreamSource(stream),an=ac.createAnalyser(),d=new Float32Array(512);an.fftSize=512;src.connect(an);return{level(){an.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return Math.sqrt(s/512)},close(){src.disconnect()}}}catch{return null}}
  function watch(){const now=Date.now(),t=!muted&&!!ear&&ear.level()>.018;if(t)loud=now;const mine=now-loud<350&&!muted;if(mine!==talking){talking=mine;onLevel(me(),mine,others())}
    for(const l of lines.values()){if(l.ear&&l.ear.level()>.012)l.last=now;const a=now-(l.last||0)<350;if(a!==l.talks){l.talks=a;onLevel(l.id,a,others())}}}
  const others=()=>[...lines.values()].some(l=>l.talks);
  return V}
