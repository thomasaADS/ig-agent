/* The line somebody drove, small enough to send: every half second three bytes, how far since the last one (in 20 cm),
   left to right, and height above the clouds. The server checks the same format in api/_ghost.js. */
const EVERY=.5,MAX=6000;
export function makePath(){
  const out=[];let sum=0,due=EVERY;
  return{t:0,step(dt,d,x,h){this.t+=dt;while(this.t>=due&&out.length<MAX*3){due+=EVERY;const n=Math.max(0,Math.min(255,Math.round(d*5-sum)));sum+=n;out.push(n,Math.round((x+6.5)/13*255),Math.round(h/6.5*255))}},
    text(){let s='';for(const b of out)s+=String.fromCharCode(Math.max(0,Math.min(255,b)));return btoa(s)}}}
export function openPath(text){
  const s=atob(text),n=s.length/3|0,D=[0],X=[0],H=[n?s.charCodeAt(2)/255*6.5:0];
  for(let i=0;i<n;i++){D.push(D[i]+s.charCodeAt(i*3)/5);X.push(s.charCodeAt(i*3+1)/255*13-6.5);H.push(s.charCodeAt(i*3+2)/255*6.5)}
  const mix=(A,i,k)=>A[i]+(A[Math.min(n,i+1)]-A[i])*k;
  return{end:n*EVERY,at(t){const p=Math.max(0,Math.min(n,t/EVERY)),i=Math.floor(p),k=p-i;return{d:mix(D,i,k),x:mix(X,i,k),h:mix(H,i,k)}}}}
