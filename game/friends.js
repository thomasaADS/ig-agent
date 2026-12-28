/* The connection of a race between friends: joins a room, keeps the clock in step with the server's, and comes back
   by itself after a lost connection. What the room looks like on screen is up to index.html. */
const EVERY=120;
function tabKey(){ // one player per tab, kept over a refresh
  let k='';try{k=sessionStorage.getItem('sunset-tab')||''}catch{}
  if(!/^[0-9a-f-]{36}$/.test(k)){k=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-');try{sessionStorage.setItem('sunset-tab',k)}catch{}}
  return k}
export function makeFriends({onRoom,onNo,onLink}){
  let ws=null,code='',about=null,place=null,wanted=false,tries=0,retry=0,ahead=null,sent=0,hello=0,heard=0;
  const F={id:'',room:null,get code(){return code},get in(){return wanted},
    now:()=>Date.now()+(ahead??0),
    enter(c,who,where){F.leave();code=c||'';about=who;place=where;wanted=true;tries=0;ahead=null;open()},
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
    mine.onopen=()=>mine.send(JSON.stringify({t:'join',key:tabKey(),code,place,...about}));
    mine.onmessage=e=>{if(mine!==ws)return;heard=Date.now();let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==='you'){F.id=m.id;code=m.code;tries=0;clearInterval(hello);hello=setInterval(()=>F.send({t:'hi'}),3000);onLink(true)}
      else if(m.t==='room'){const a=m.now-Date.now();ahead=ahead===null||Math.abs(a-ahead)>4000?a:Math.max(ahead-.05,a);F.room=m;onRoom(m)} // the quickest message tells the time best
      else if(m.t==='no'){if(['no_room','room_full','idle','bad_player'].includes(m.why)){F.leave()}onNo(m.why)}};
    mine.onclose=e=>{if(mine!==ws||!wanted)return;clearInterval(hello);if(e.code===4001||e.code===4003||!F.id&&tries>4){F.leave();onNo('lost');return}
      onLink(false);retry=setTimeout(open,Math.min(8000,400*2**tries++))};
  }
  return F}
/* First to last: who finished, by time; who is driving, by distance; who gave up. In a takedown battle the takedowns come first. */
export function standings(members,myId,myDist,mode){
  const d=m=>m.id===myId&&myDist!==undefined?Math.max(m.d,myDist):m.d;
  return members.filter(m=>m.in).map(m=>({...m,d:d(m)})).sort((a,b)=>(a.out?2:a.end||mode==='ko'?0:1)-(b.out?2:b.end||mode==='ko'?0:1)||(mode==='ko'?b.kos-a.kos||a.lost-b.lost||b.d-a.d:a.end&&b.end?a.end-b.end:b.d-a.d)||(a.id<b.id?-1:1))}
/* Who has to pay for the bet, once the race is over: null while it is open. */
export function payer(v){if(!v.stake||v.on)return null;const all=standings(v.members,undefined,undefined,v.played).filter(m=>v.stake.ids.includes(m.id));return all.length>1&&all.some(m=>m.end)?all.at(v.stake.who==='first'?0:-1):null}
/* In a race between friends everybody has the same lives: armour and cars only change them when you drive alone. */
export const LIVES=5,livesFor=(friends,armor,car)=>friends?LIVES:3+armor+car;
/* Slow motion slows what comes at you. Alone your own car slows with it; against friends it keeps real time, like theirs. */
export const clocks=(real,slow,friends)=>{const dt=real*(slow?.42:1);return{dt,own:friends?real:dt}};
export const clock=ms=>{const s=ms/1000;return Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0')};
export function seeded(n){return()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
