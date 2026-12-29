/* The connection of a race between friends: joins a room, keeps the clock in step with the server's, and comes back
   by itself after a lost connection. What the room looks like on screen is up to index.html. */
const EVERY=120;
function tabKey(){ // one player per tab, kept over a refresh
  let k='';try{k=sessionStorage.getItem('sunset-tab')||''}catch{}
  if(!/^[0-9a-f-]{36}$/.test(k)){k=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-');try{sessionStorage.setItem('sunset-tab',k)}catch{}}
  return k}
export function makeFriends({onRoom,onNo,onLink,onSig=()=>{},onSnd=()=>{},onPit=()=>{}}){
  let ws=null,code='',about=null,place=null,open1='',extra={},wanted=false,tries=0,retry=0,ahead=null,sent=0,hello=0,heard=0;
  const F={id:'',room:null,get code(){return code},get in(){return wanted},
    now:()=>Date.now()+(ahead??0),
    /* open: no code, but any open room of that arena */
    enter(c,who,where,kind='',more={}){F.leave();extra=more;code=c||'';about=who;place=where;open1=kind;wanted=true;tries=0;ahead=null;open()},
    leave(){if(wanted)F.send({t:'bye'});wanted=false;clearTimeout(retry);clearInterval(hello);const old=ws;ws=null;old?.close();code='';F.room=null;F.id=''},
    send(m){if(ws?.readyState===1&&F.id)ws.send(JSON.stringify(m))},
    me(who){about=who;F.send({t:'me',...who})},
    pos(p){const t=performance.now();if(t-sent<EVERY)return;sent=t;F.send({t:'pos',...p})}};
  /* Back from another app, such as the one the invite was sent with: a phone often cuts the line without saying so. */
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden||!wanted||!F.id||ws?.readyState===0||ws?.readyState===1&&Date.now()-heard<5000)return;
    clearTimeout(retry);tries=0;const old=ws;open();old?.close()});
  function open(){
    const mine=ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/ws');
    mine.onopen=()=>mine.send(JSON.stringify({t:'join',key:tabKey(),code,place,open:open1,...extra,...about}));
    mine.onmessage=e=>{if(mine!==ws)return;heard=Date.now();let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==='you'){F.id=m.id;code=m.code;tries=0;clearInterval(hello);hello=setInterval(()=>F.send({t:'hi'}),3000);onLink(true)}
      else if(m.t==='room'){const a=m.now-Date.now();ahead=ahead===null||Math.abs(a-ahead)>4000?a:Math.max(ahead-.05,a);F.room=m;onRoom(m)} // the quickest message tells the time best
      else if(m.t==='sig')onSig(m);
      else if(m.t==='snd')onSnd(m);
      else if(m.t==='pit')onPit(m);
      else if(m.t==='no'){if(['no_room','room_full','idle','bad_player'].includes(m.why)){F.leave()}onNo(m.why)}};
    mine.onclose=e=>{if(mine!==ws||!wanted)return;clearInterval(hello);if(e.code===4001||e.code===4003||!F.id&&tries>4){F.leave();onNo('lost');return}
      onLink(false);retry=setTimeout(open,Math.min(8000,400*2**tries++))};
  }
  return F}
/* the open rooms there are now */
export const openRooms=()=>new Promise((ok,no)=>{const ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/ws'),late=setTimeout(()=>{ws.close();no(new Error('late'))},6000);
  ws.onopen=()=>ws.send(JSON.stringify({t:'list'}));ws.onerror=()=>{clearTimeout(late);no(new Error('no line'))};
  ws.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.t==='rooms'){clearTimeout(late);ws.close();ok(m.list)}}catch{}}});
/* First to last: who finished, by time; who is driving, by distance; who gave up. Races against the clock go by what was
   collected: takedowns, coins or points. In 'last' whoever still drives is in front, then whoever lasted longest. */
export const TIMED=['ko','coins','stunt','last','pit'],LIVES=3;
export function standings(members,myId,myDist,mode){
  const timed=TIMED.includes(mode),d=m=>m.id===myId&&myDist!==undefined?Math.max(m.d,myDist):m.d,fell=m=>m.lost>=LIVES,group=m=>m.out?2:m.end||timed?0:1;
  const by=mode==='ko'?(a,b)=>b.kos-a.kos||a.lost-b.lost:mode==='last'?(a,b)=>fell(a)-fell(b)||(fell(a)?b.end-a.end:a.lost-b.lost||b.kos-a.kos):timed?(a,b)=>b.pts-a.pts:(a,b)=>a.end&&b.end?a.end-b.end:0;
  return members.filter(m=>m.in).map(m=>({...m,d:d(m)})).sort((a,b)=>group(a)-group(b)||by(a,b)||(timed||!a.end?b.d-a.d:0)||(a.id<b.id?-1:1))}
/* what stands next to a name in a race against the clock */
export const score=(m,mode)=>mode==='ko'?m.kos+' KO':mode==='pit'?m.pts+' KO':mode==='last'?'♥'.repeat(Math.max(0,LIVES-m.lost))||'✕':String(m.pts);
/* Who has to pay for the bet, once the race is over: null while it is open. */
export function payer(v){if(!v.stake||v.on)return null;
  if(v.cup){const all=v.cup.done?v.cup.rows.filter(m=>v.stake.ids.includes(m.id)):[];return all.length>1&&all[0].sum?all.at(v.stake.who==='first'?0:-1):null} // in a series the final table decides
  const all=standings(v.members,undefined,undefined,v.played).filter(m=>v.stake.ids.includes(m.id));return all.length>1&&all.some(m=>m.end)?all.at(v.stake.who==='first'?0:-1):null}
/* In a race between friends everybody can take the same number of hits: armour and cars only change it when you drive alone. */
export const HEARTS=5,heartsFor=(friends,alone)=>friends?HEARTS:alone;
/* Slow motion slows what comes at you. Alone your own car slows with it; against friends it keeps real time, like theirs. */
export const clocks=(real,rate,friends)=>({dt:real*rate,own:friends?real:real*rate});
export const clock=ms=>{const s=ms/1000;return Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0')};
export function seeded(n){return()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
