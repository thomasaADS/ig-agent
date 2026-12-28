/* The arenas: the ground, how things drive, sail and fly there, the weapons and the bots. No pictures here (see arena.js),
   so that it can be tested. Everyone works out their own vehicle; the host works out the bots as well. The one who shoots
   decides whether it hits, the one who is hit works out the damage. */
export const KINDS=['land','sea','air'],R={land:128,sea:140,air:190},TIME=180,SIZE=8;
const PI=Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const turnTo=(a,b)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};
const hash=(a,b,c)=>{let h=Math.imul(a^0x9E3779B9,0x85EBCA6B)^Math.imul(b+77,0xC2B2AE35)^Math.imul(c+13,0x27D4EB2F);h^=h>>>15;h=Math.imul(h,0x2C1B3C6D);h^=h>>>13;return(h>>>0)/4294967296};

/* n: shots in one crate, cool: seconds between them, reach: metres at which a bot thinks of it */
export const ARMS={missile:{n:3,cool:.8,reach:95},swarm:{n:1,cool:1,reach:80},shell:{n:2,cool:1,reach:60},mine:{n:3,cool:.7,reach:30},flame:{n:24,cool:.12,reach:16},laser:{n:3,cool:.9,reach:110},plasma:{n:3,cool:.8,reach:70},shock:{n:1,cool:1,reach:24}};
export const GOODS=['repair','shield','turbo'],CRATES=['missile','repair','flame','shell','swarm','turbo','laser','missile','plasma','shield','mine','shock'];
const PAD_BACK=11,PAD_TURN=24,GOLD_BACK=35;
/* Getting stronger during a match: the same weapon again makes it better (level 1 to 3), and a wreck leaves a part behind:
   more punch, more life or more speed (0 to 3 each). Being taken down costs the weapon and one part. */
export const PARTS=['power','plate','engine'],TOPS=3;const PART_LIFE=16,BETTER=[1,1.3,1.65];
/* what flies: v speed, turn: how fast it can follow, life, r: how near is a hit, blow: damage around it */
const SHOTS={missile:{v:58,turn:2.5,life:3.6,dmg:26,r:2.8},swarm:{v:50,turn:3,life:2.8,dmg:9,r:2.5},shell:{v:96,turn:0,life:1.6,dmg:44,r:3.2,blow:8},plasma:{v:48,turn:1.1,life:2.6,dmg:20,r:3.4,jam:1.8}};

/* ---------- the places ---------- */
const CELL=2,HALF=176,N=HALF*2/CELL+1;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
function landShape(x,z){
  const r=Math.hypot(x,z);let h=(1.2*Math.sin(x*.047+1)*Math.cos(z*.052)+.5*Math.sin(x*.12+z*.07))*smooth(40,70,r);
  h+=8*Math.exp(-((x-74)**2+(z+62)**2)/420)+6.5*Math.exp(-((x+82)**2+(z-50)**2)/560)-4.2*Math.exp(-((x-60)**2+(z-72)**2)/520);
  let top=6*(1-smooth(29,33,r));for(const [along,off] of[[x,z],[-x,z],[z,x],[-z,x]])if(along>20)top=Math.max(top,6*clamp((54-along)/23,0,1)*(1-smooth(6.5,9,Math.abs(off))));
  h=Math.max(h*(top>0?1-top/6:1),0)*(top>0?1:0)+(top>0?top:h);
  /* the walls of the pit, with ledges and spurs */
  if(r>R.land-1){const q=Math.atan2(z,x),o=r-R.land+1-3.2-2.6*Math.sin(q*13)-1.6*Math.sin(q*31+2),t=20+6*Math.sin(q*5+1)+3*Math.sin(q*17);h+=(r-R.land+1)*.25+t*.55*smooth(0,5,o)+t*.45*smooth(9,15,o)+1.2*Math.sin(x*.4)*Math.cos(z*.37)*smooth(3,8,o)}return h}
let grid=null;const landGrid=()=>{if(grid)return grid;grid=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)grid[j*N+i]=landShape(i*CELL-HALF,j*CELL-HALF);return grid};
/* the ground is drawn from the same grid, so that wheels and picture agree */
export const LAND={N,CELL,HALF,at:(i,j)=>landGrid()[j*N+i]};
export function landAt(x,z){const g=landGrid(),u=clamp((x+HALF)/CELL,0,N-1.001),v=clamp((z+HALF)/CELL,0,N-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i;return(g[k]*(1-a)+g[k+1]*a)*(1-b)+(g[k+N]*(1-a)+g[k+N+1]*a)*b}
export const waveAt=(x,z,t)=>.5*Math.sin(x*.085+t*1.1)+.42*Math.sin(z*.12-t*1.25+x*.045)+.2*Math.sin((x+z)*.27+t*2);

const box=(x,z,hx,hz,a,top,low=-9)=>({t:'b',x,z,hx,hz,c:Math.cos(a),s:Math.sin(a),a,top,low,r:Math.hypot(hx,hz)}),post=(x,z,r,top=99,low=-9)=>({t:'c',x,z,r,top,low}),ball=(x,y,z,r,o)=>({t:'s',x,y,z,r,top:y+r,low:y-r,...o});
const ring=(n,r,f)=>Array.from({length:n},(_,i)=>f(Math.cos(i/n*2*PI)*r,Math.sin(i/n*2*PI)*r,i));
function layout(kind){
  if(kind==='land'){const boxes=[[42,38,.3],[50,31,.3],[38,47,1.9],[-46,34,-.5],[-53,26,-.5],[-38,-44,.8],[-46,-37,.8],[-31,-52,2.35],[44,-26,0],[44,-34,0],[96,10,1.57],[96,18,1.57],[-98,-14,1.4],[-92,-30,1.1],[14,96,.2],[24,98,.2],[-18,-94,-.2],[-30,-97,-.2],[70,96,.8],[-72,88,-.7],[-78,-74,.7],[104,-36,.4]];
    return{solid:[box(0,0,6.6,6.6,0,40),...boxes.map(([x,z,a])=>({...box(x,z,1.7,4.4,a,landShape(x,z)+3.4),kind:'crate',stack:hash(3,x|0,z|0)>.55})),...[[88,60,4],[-60,-8,3.4],[62,6,3],[-104,28,4.5],[20,-70,3.6],[-10,68,3.2],[110,-70,5],[-58,112,5],[-112,-60,5],[48,-106,4.2]].map(([x,z,r])=>({...post(x,z,r*.86,landShape(x,z)+r*1.1),kind:'rock',size:r}))],
      ramps:[[0,76,0],[0,-80,PI],[78,-6,PI/2],[-76,4,-PI/2],[64,-88,2.4],[-66,66,-.8],[30,64,PI],[-30,-68,0]].map(([x,z,a])=>({x,z,a,w:7.5,l:11,h:3.1})),
      pads:[[0,14],[0,-14],[14,0],[-14,0],[60,72],[74,-62],[-82,50],[-70,-50],[98,40],[-100,8],[34,104],[-44,-108],[8,58],[-6,-58],[106,-8],[-24,100]]}}
  if(kind==='sea')return{solid:[...[[-12,-10],[12,-10],[-12,10],[12,10]].map(([x,z])=>({...post(x,z,2.8),kind:'leg'})),{...box(-64,-52,6.4,17,.7,7),kind:'ship'},...[[58,46,7],[72,-58,8],[-70,54,7.5],[14,86,6],[-20,-98,6.5],[106,10,7],[-112,-6,8],[52,104,6],[-60,108,5.5],[96,82,7.5],[36,-36,4.5]].map(([x,z,r])=>({...post(x,z,r*.88,r*1.05),kind:'rock',size:r}))],
    ramps:[[34,16,-PI/2],[-36,12,PI/2],[0,46,0],[0,-52,PI],[82,20,.6],[-90,-34,-2],[30,-88,1.2],[-28,80,-1]].map(([x,z,a])=>({x,z,a,w:7,l:10,h:2.9,float:true})),
    pads:[[0,0],[44,-4],[-44,-8],[50,72],[88,-26],[-40,56],[-92,28],[-34,-70],[66,-92],[10,112],[-104,-52],[112,46],[0,-28],[0,28],[-86,88]]};
  return{solid:[ball(0,34,0,17,{kind:'isle',size:20}),ball(92,48,-60,12,{kind:'isle',size:14}),ball(-86,28,72,13,{kind:'isle',size:15}),ball(-70,56,-88,10,{kind:'isle',size:12}),ball(72,22,96,11,{kind:'isle',size:13}),ball(140,34,34,9,{kind:'isle',size:11}),...[[-128,-10,9,62],[36,-126,8,54],[-30,140,8,50],[128,-116,9,66],[-136,-108,8,46],[54,30,6,38],[-46,-28,6,42],[-130,118,8,58],[118,124,8,52]].map(([x,z,r,top])=>({...post(x,z,r,top),kind:'spire',size:r}))],ramps:[],
    pads:[[0,62,0],[0,30,34],[34,40,-34],[-40,36,30],[92,68,-60],[-86,46,72],[-70,74,-88],[72,40,96],[140,50,34],[-100,30,-50],[20,24,-90],[-20,30,104],[120,40,-20],[-140,40,40],[60,60,-130]]}}

const parts0=()=>({power:0,plate:0,engine:0});
export function makePit({kind,seed=1,owns=()=>true,out=()=>{},fx=()=>{},dice=Math.random}){
  const air=kind==='air',sea=kind==='sea',edge=R[kind],W=layout(kind),all=new Map(),shots=[],mines=new Map(),parts=new Map(),pads=W.pads.map((p,i)=>air?{i,x:p[0],y:p[1],z:p[2],back:0}:{i,x:p[0],z:p[1],y:0,back:0});let t=0,seq=0;
  const rnd=(a,b)=>a+dice()*(b-a);
  for(const o of W.ramps){o.sx=Math.sin(o.a);o.cz=Math.cos(o.a);o.base=sea?0:landAt(o.x,o.z)}
  const base=(x,z)=>air?-1e3:sea?waveAt(x,z,t):landAt(x,z);
  /* height of the ground, ramps included */
  function ground(x,z){let h=base(x,z);for(const o of W.ramps){const dx=x-o.x,dz=z-o.z;if(dx*dx+dz*dz>60)continue;const f=-dx*o.sx-dz*o.cz,s=dx*o.cz-dz*o.sx;if(Math.abs(s)<o.w/2&&Math.abs(f)<o.l/2)h=Math.max(h,(sea?waveAt(o.x,o.z,t)*.6:o.base)+o.h*(f+o.l/2)/o.l)}return h}
  if(!air)for(const p of pads)p.y=(sea?0:landAt(p.x,p.z))+1.5;
  const usual=p=>CRATES[Math.floor(hash(seed,p.i,Math.floor((t+p.i*5)/PAD_TURN))*CRATES.length)],arms0=Object.keys(ARMS),gold=p=>p.i===0,prize=()=>arms0[Math.floor(hash(seed,99,Math.floor(t/40))*arms0.length)],what=p=>gold(p)?prize():usual(p),free=p=>p.back<=t;

  /* is there nothing solid between two points? */
  function sight(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=dx*dx+dz*dz+(air?dy*dy:0)||1;
    for(const o of W.solid){const k=clamp(((o.x-a.x)*dx+(o.z-a.z)*dz+(o.t==='s'?(o.y-a.y)*dy:0))/L,0,1),px=a.x+dx*k-o.x,pz=a.z+dz*k-o.z,py=a.y+1+dy*k;if(py>o.top||py<o.low)continue;
      if(o.t==='s'){if(px*px+pz*pz+(a.y+dy*k-o.y)**2<o.r*o.r*.8)return false}
      else if(o.t==='c'){if(px*px+pz*pz<o.r*o.r*.85)return false}
      else if(px*px+pz*pz<o.r*o.r)for(let i=1;i<16;i++){const q=i/16,x=a.x+dx*q-o.x,z=a.z+dz*q-o.z;if(a.y+1+dy*q<o.top&&Math.abs(x*o.c-z*o.s)<o.hx&&Math.abs(x*o.s+z*o.c)<o.hz)return false}}
    if(!air&&!sea)for(let i=1;i<10;i++){const q=i/10;if(landAt(a.x+dx*q,a.z+dz*q)>a.y+1.6+dy*q)return false}return true}
  /* pushes something out of what is solid; gives back the direction it was pushed, or null */
  function solid(p,rad){let hit=null;for(const o of W.solid){if(p.y>o.top-.4||p.y+1<o.low)continue;const dx=p.x-o.x,dz=p.z-o.z;
      if(o.t==='s'){const dy=p.y-o.y,d=Math.hypot(dx,dy,dz)||.01,g=o.r+rad-d;if(g>0){p.x+=dx/d*g;p.y+=dy/d*g;p.z+=dz/d*g;hit={x:dx/d,y:dy/d,z:dz/d}}}
      else if(o.t==='c'){const d=Math.hypot(dx,dz)||.01,g=o.r+rad-d;if(g>0){p.x+=dx/d*g;p.z+=dz/d*g;hit={x:dx/d,y:0,z:dz/d}}}
      else{if(dx*dx+dz*dz>(o.r+rad)**2)continue;const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c,gu=o.hx+rad-Math.abs(u),gv=o.hz+rad-Math.abs(v);if(gu>0&&gv>0){let nu=0,nv=0;if(gu<gv)nu=Math.sign(u)||1;else nv=Math.sign(v)||1;const nx=nu*o.c+nv*o.s,nz=-nu*o.s+nv*o.c,g=gu<gv?gu:gv;p.x+=nx*g;p.z+=nz*g;hit={x:nx,y:0,z:nz}}}}
    return hit}

  const P={kind,air,sea,edge,all,shots,mines,parts,gold,pads,solids:W.solid,ramps:W.ramps,ground,sight,what,free,get t(){return t},set t(v){t=v}};
  /* o: id, name, bot, car, paint, spec {v,h,hp,n} */
  P.add=o=>{const f={x:0,y:0,z:0,a:0,p:0,l:0,v:0,vx:0,vy:0,vz:0,hp:100,max:100,shield:0,safe:0,jam:0,nos:1,boost:false,arm:'',lvl:1,ammo:0,up:parts0(),load:0,gun:0,fire:'',dead:0,kills:0,deaths:0,by:'',byT:-99,bump:0,floor:true,spec:{v:1,h:1,hp:0,n:1},ctl:{steer:0,gas:0,climb:0,dir:null,boost:false,use:false},...o};f.hp=f.max=life(f);all.set(f.id,f);if(owns(f))place(f);return f};
  const life=f=>100+12*(f.spec.hp||0)+20*f.up.plate;P.life=life;
  P.drop=id=>all.delete(id);
  function place(f){let best=null,far=-1;for(let i=0;i<10;i++){const q=i/10*2*PI+.3+seed%7,r=edge*(i%2?.8:.66),p={x:Math.cos(q)*r,z:Math.sin(q)*r,y:air?45:0};let d=1e9;for(const o of all.values())if(o!==f&&!(o.dead>0))d=Math.min(d,Math.hypot(o.x-p.x,o.z-p.z));d=Math.min(d,140)+dice()*12;for(const o of W.solid)if(Math.hypot(o.x-p.x,o.z-p.z)<o.r+7)d-=200;if(d>far){far=d;best=p}}
    Object.assign(f,best,{a:Math.atan2(best.x,best.z),p:0,l:0,vx:0,vy:0,vz:0,v:air?40:0,hp:f.max,shield:0,safe:2.5,jam:0,nos:1,arm:'',lvl:1,ammo:0,load:0,dead:0,fire:'',floor:true,brain:null});if(!air)f.y=ground(f.x,f.z)}

  /* ---------- driving ---------- */
  const TOP={land:33,sea:32,air:47},TURN={land:2.15,sea:1.95,air:1.3};
  function drive(f,dt){
    const c=f.ctl,jam=f.jam>0;let steer=c.steer,gas=c.gas;if(c.dir!==null){const d=turnTo(f.a,c.dir);steer=clamp(d*2.4,-1,1)}if(jam){gas*=.35;steer*=.5}
    f.boost=c.boost&&!jam&&f.nos>(f.boost?0:.15)&&gas>=0;f.nos=clamp(f.nos+(f.boost?-.34:.075*f.spec.n*(1+.3*f.up.engine))*dt,0,1);
    const top=TOP[kind]*f.spec.v*(1+.055*f.up.engine)*(f.boost?1.48:1),turn=TURN[kind]*(.75+.25*f.spec.h);
    if(air){
      f.v=damp(f.v,f.boost?top:gas<0?top*.62:top,f.boost?1.6:1,dt);f.w=damp(f.w||0,steer*turn,4,dt);f.a+=f.w*dt;f.p=damp(f.p,clamp(c.climb,-1,1)*.62,3.2,dt);f.l=damp(f.l,-f.w/turn*-1,4,dt);
      const k=Math.cos(f.p);f.vx=damp(f.vx,-Math.sin(f.a)*f.v*k,6,dt);f.vz=damp(f.vz,-Math.cos(f.a)*f.v*k,6,dt);f.vy=damp(f.vy,Math.sin(f.p)*f.v,6,dt);f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;
      if(f.y<11){f.y=11;f.vy=Math.max(0,f.vy);f.p=Math.max(f.p,0)}if(f.y>88){f.y=88;f.vy=Math.min(0,f.vy);f.p=Math.min(f.p,0)}
      const r=Math.hypot(f.x,f.z);if(r>edge){const d=turnTo(f.a,Math.atan2(f.x,f.z));f.a+=clamp(d,-1,1)*3.2*dt;if(r>edge+16){f.x*=(edge+16)/r;f.z*=(edge+16)/r}}
      const h=solid(f,1.6);if(h){const into=-(f.vx*h.x+f.vy*h.y+f.vz*h.z);if(into>0){f.vx+=h.x*into*1.7;f.vy+=h.y*into*1.7;f.vz+=h.z*into*1.7;f.a=Math.atan2(-f.vx,-f.vz);f.p=clamp(Math.asin(clamp(f.vy/(Math.hypot(f.vx,f.vy,f.vz)||1),-1,1)),-.6,.6);if(f.bump<=0){f.bump=.8;fx('bump',{f,k:1});hurt(f,clamp(into*.5,4,18),recent(f),'crash')}}}
      return}
    const sin=Math.sin(f.a),cos=Math.cos(f.a);let vf=-f.vx*sin-f.vz*cos,vs=f.vx*cos-f.vz*sin;
    if(f.floor){const want=gas>=0?gas*top:gas*13;vf+=clamp(want-vf,-(gas<0&&vf>0||gas===0?gas===0?9:34:20)*dt,(vf<0?34:f.boost?34:21)*dt);vs*=Math.exp(-(sea?1.9:c.boost?4:5.2)*f.spec.h*dt);
      f.w=damp(f.w||0,steer*turn*clamp(Math.abs(vf)/9,0,1)*(vf<-.5&&c.dir===null?-1:1)*(1-.25*clamp(vf/50,0,1)),sea?4.5:9,dt)}else f.w=(f.w||0)*Math.exp(-1.4*dt);
    f.a+=f.w*dt;const s2=Math.sin(f.a),c2=Math.cos(f.a);if(f.floor){f.vx=-s2*vf+c2*vs;f.vz=-c2*vf-s2*vs}f.slide=vs;
    const ox=f.x,oz=f.z,oy=f.y;f.x+=f.vx*dt;f.z+=f.vz*dt;
    /* too steep to drive up: it stops you like a wall */
    if(!sea){const d=Math.hypot(f.x-ox,f.z-oz);if(d>.01){const g=ground(ox+(f.x-ox)/d*1.4,oz+(f.z-oz)/d*1.4);if(g-f.y>1.75&&g-ground(ox,oz)>1.6){const v=Math.hypot(f.vx,f.vz);f.x=ox;f.z=oz;f.vx*=-.3;f.vz*=-.3;if(f.bump<=0&&v>8){f.bump=.5;fx('bump',{f,k:v/40})}}}}
    const h=solid(f,1.35);if(h){const into=-(f.vx*h.x+f.vz*h.z);if(into>0){f.vx+=h.x*into*1.35;f.vz+=h.z*into*1.35;if(f.bump<=0&&into>7){f.bump=.5;fx('bump',{f,k:into/40})}}}
    const r=Math.hypot(f.x,f.z);if(r>edge){const nx=f.x/r,nz=f.z/r,o=f.vx*nx+f.vz*nz;f.x=nx*edge;f.z=nz*edge;if(o>0){f.vx-=nx*o*1.4;f.vz-=nz*o*1.4;if(o>10&&f.bump<=0){f.bump=.5;fx('bump',{f,k:o/40})}}}
    const g=ground(f.x,f.z);f.vy-=26*dt;f.y+=f.vy*dt;if(f.y<=g){const fell=-f.vy;f.vy=clamp((g-oy)/dt,-22,15);f.y=g;if(!f.floor&&fell>7)fx('land',{f,k:fell/20});f.floor=true}else if(f.y-g>.35){if(f.floor&&f.vy>5)fx('jump',{f});f.floor=false}
    if(f.floor){const e=1.5,a=ground(f.x-s2*e,f.z-c2*e),b=ground(f.x+s2*e,f.z+c2*e),l=ground(f.x-c2,f.z+s2),q=ground(f.x+c2,f.z-s2),cap=.75;f.p=damp(f.p,clamp(Math.atan2(a-b,2*e),-cap,cap)+(sea?.05+vf*.0016:0),12,dt);f.l=damp(f.l,clamp(Math.atan2(q-l,2),-cap,cap)+(sea?f.w*.28:-f.w*.03),10,dt)}
    else{f.p=damp(f.p,clamp(f.vy*.028,-.4,.4),3,dt);f.l=damp(f.l,0,2,dt)}
    f.v=-f.vx*s2-f.vz*c2}
  const recent=f=>t-f.byT<6?f.by:'';

  /* ---------- damage ---------- */
  function hurt(f,dmg,by,kindOf){if(f.dead>0||f.safe>0)return;if(f.shield>0)dmg*=.12;if(by&&by!==f.id){f.by=by;f.byT=t}f.hp-=dmg;fx('hurt',{f,dmg,by,kind:kindOf});if(f.hp>0)return;
    f.hp=0;f.dead=3;f.deaths++;f.fire='';f.boost=false;f.vy=air?4:9.5;const who=by&&by!==f.id?by:recent(f);out(['d',f.id,who]);fell(f,who);
    {const k=PARTS[Math.floor(dice()*3)],id=f.id+'p'+seq++;leave(id,f.x,f.y+(air?0:1.3),f.z,k);out(['o',id,+f.x.toFixed(1),+f.y.toFixed(1),+f.z.toFixed(1),k])}
    const best=PARTS.reduce((a,b)=>f.up[b]>f.up[a]?b:a);if(f.up[best])f.up[best]--;f.max=life(f)}
  function leave(id,x,y,z,k){if(parts.size<30)parts.set(id,{id,x,y,z,k,t:PART_LIFE,part:true})}
  function fell(f,who){const k=all.get(who);if(k&&owns(k))k.kills++;fx('dead',{f,by:who})}
  /* one of ours hit somebody */
  function hit(f,o,dmg,k,jam=0){if(o.dead>0||o.safe>0)return;fx('hit',{f:o,by:f.id,kind:k,dmg});if(owns(o)){hurt(o,dmg,f.id,k);if(jam&&!(o.shield>0))o.jam=Math.max(o.jam,jam)}else out(['h',o.id,Math.round(dmg*10)/10,k,f.id,jam])}
  function blast(f,x,y,z,r,dmg,k,not){for(const o of all.values()){if(o===f||o===not||o.dead>0)continue;const d=Math.hypot(o.x-x,o.y-y,o.z-z);if(d<r+1.5)hit(f,o,dmg*(1-.6*d/(r+1.5)),k)}}

  /* ---------- weapons ---------- */
  const front=(f,o)=>{const dx=o.x-f.x,dy=o.y-f.y,dz=o.z-f.z,d=Math.hypot(dx,dy,dz)||.01,k=air?Math.cos(f.p):1;return{d,cos:(-Math.sin(f.a)*k*dx-Math.cos(f.a)*k*dz+(air?Math.sin(f.p)*dy:0))/(air?d:Math.hypot(dx,dz)||.01)}};
  function aim(f,cone,reach){let best=null,s=1e9;for(const o of all.values()){if(o===f||o.dead>0||o.safe>0)continue;const {d,cos}=front(f,o);if(d>reach||cos<cone&&d>4)continue;const w=d*(2.2-cos);if(w<s&&sight(f,o)){s=w;best=o}}return best}
  function gun(f,dt){f.look=(f.look||0)-dt;if(f.look<=0){f.look=.14;f.fire=f.safe>0||f.jam>0?'':aim(f,air?.972:.955,air?125:62)?.id||''}if(!f.fire)return;const o=all.get(f.fire);if(!o||o.dead>0){f.fire='';return}
    f.gun-=dt;while(f.gun<=0){f.gun+=.1;const d=Math.hypot(o.x-f.x,o.y-f.y,o.z-f.z),k=(f.bot?.5:.8)*(1-.5*d/(air?125:62));fx('shot',{f,o});if(dice()<k)f.sum=(f.sum||0)+2.3*(1+.22*f.up.power)}
    f.tell=(f.tell||0)-dt;if(f.sum&&f.tell<=0){f.tell=.2;hit(f,o,f.sum,'gun');f.sum=0}}
  function shoot(k,f,to,own,a=f.a,p=f.p,dmg=SHOTS[k].dmg){const s=SHOTS[k],id=f.id+'-'+seq++;shots.push({id,k,own,from:f.id,to,x:f.x-Math.sin(a)*2.4,y:f.y+(air?-.3:1.2),z:f.z-Math.cos(a)*2.4,a,p,v:s.v*(air?1.85:1),t:s.life,s,dmg})}
  /* fires the weapon that was picked up; own: by us, or only the picture of somebody else's */
  P.use=(f,own=true,to0,k=f.arm,at,lvl=f.lvl)=>{
    if(own){if(!k||f.load>0||f.dead>0||f.jam>0)return false;f.load=ARMS[k].cool}
    const m=BETTER[lvl-1]*(1+.15*f.up.power),wide=(n,by)=>Array.from({length:n},(_,i)=>(i-(n-1)/2)*by),g=at||f,to=to0??(['missile','swarm','plasma'].includes(k)?aim(f,.5,air?170:110)?.id||'':['laser'].includes(k)?aim(f,air?.96:.94,air?190:130)?.id||'':'');fx('use',{f,k,to,lvl});
    const flat=air?g.p:sea?0:null,o=all.get(to),pitch=flat??(o?Math.atan2(o.y-f.y,Math.hypot(o.x-f.x,o.z-f.z)):clamp(f.p,-.3,.3));
    if(k==='missile'||k==='plasma')for(const q of wide(lvl,.24))shoot(k,f,to,own,g.a+q,pitch,SHOTS[k].dmg*m*[1,.65,.55][lvl-1]);
    if(k==='shell')shoot(k,f,to,own,g.a,pitch,SHOTS[k].dmg*m);
    if(k==='swarm')wide(4+2*lvl,.2).forEach((q,i)=>shoot('swarm',f,to,own,g.a+q,pitch+(air?(i%2?.2:-.1):.12+.06*(i%2)),9*m*[1,.85,.8][lvl-1]));
    if(k==='mine'&&own)for(const q of wide(lvl,4)){const id=f.id+'m'+seq++,x=f.x+Math.sin(f.a)*4.4+Math.cos(f.a)*q,z=f.z+Math.cos(f.a)*4.4-Math.sin(f.a)*q;{mines.set(id,{id,from:f.id,x,z,dmg:38*(1+.15*f.up.power),y:air?f.y:ground(x,z)+.4,t:40,arm:.6});out(['m',id,+x.toFixed(1),+(air?f.y:0).toFixed(1),+z.toFixed(1),f.id])}}
    if(own){
      if(k==='laser'&&to){fx('beam',{f,o});hit(f,o,30*m,k)}else if(k==='laser')fx('beam',{f,o:null});
      if(k==='flame'){fx('fire',{f});for(const o of all.values())if(o!==f&&!(o.dead>0)){const q=front(f,o);if(q.d<(air?34:17)*(.85+.15*lvl)&&q.cos>.86)hit(f,o,3.6*m,k)}}
      if(k==='shock'){fx('ring',{f});for(const o of all.values())if(o!==f&&!(o.dead>0)&&Math.hypot(o.x-f.x,o.y-f.y,o.z-f.z)<(air?46:28)*(.85+.15*lvl))hit(f,o,16*m,k,2.6)}
      if(k!=='mine'&&(k!=='flame'||f.ammo%3===0))out(['f',f.id,k,to,lvl]);if(--f.ammo<=0){f.arm='';f.ammo=0;f.lvl=1}}
    else{if(k==='laser')fx('beam',{f,o});if(k==='flame')fx('fire',{f});if(k==='shock')fx('ring',{f})}
    return true};
  function fly(dt){for(let i=shots.length-1;i>=0;i--){const b=shots[i],o=b.to&&all.get(b.to);b.t-=dt;
      if(o&&!(o.dead>0)&&b.s.turn){const dx=o.x-b.x,dz=o.z-b.z,dy=o.y+(air?0:.8)-b.y,k=b.s.turn*dt*(air?.8:1);b.a+=clamp(turnTo(b.a,Math.atan2(-dx,-dz)),-k,k);b.p+=clamp(Math.atan2(dy,Math.hypot(dx,dz))-b.p,-k*1.4,k*1.4)}
      const c=Math.cos(b.p);b.x-=Math.sin(b.a)*c*b.v*dt;b.z-=Math.cos(b.a)*c*b.v*dt;b.y+=Math.sin(b.p)*b.v*dt;fx('trail',b);let boom=b.t<=0,got=null;
      if(!boom)for(const f of all.values()){if(f.id===b.from||f.dead>0)continue;if(Math.hypot(f.x-b.x,f.y+(air?0:.8)-b.y,f.z-b.z)<b.s.r+(air?1.4:0)){got=f;boom=true;break}}
      if(!boom&&!air){const g=base(b.x,b.z);if(b.y<g+.2){if(b.s.turn&&b.t>.4&&g-b.y<1.2){b.y=g+.5;b.p=Math.max(b.p,.12)}else boom=true}}
      if(!boom)for(const w of W.solid)if(b.y<w.top&&b.y>w.low&&Math.hypot(b.x-w.x,b.z-w.z,w.t==='s'?b.y-w.y:0)<(w.t==='b'?Math.min(w.hx,w.hz):w.r)){boom=true;break}
      if(!boom)continue;shots.splice(i,1);fx('boom',{x:b.x,y:b.y,z:b.z,k:b.k,got});if(!b.own)continue;const f=all.get(b.from);if(!f)continue;if(got)hit(f,got,b.dmg,b.k,b.s.jam);if(b.s.blow)blast(f,b.x,b.y,b.z,b.s.blow,b.dmg*.7,b.k,got)}
    for(const m of mines.values()){m.t-=dt;m.arm-=dt;if(!air&&sea)m.y=waveAt(m.x,m.z,t)+.2;const f=all.get(m.from);if(m.t<=0||!f){mines.delete(m.id);continue}if(m.arm>0||!owns(f))continue;
      for(const o of all.values())if(!(o.dead>0)&&(o!==f||m.arm<-3)&&Math.hypot(o.x-m.x,o.y-m.y,o.z-m.z)<(air?7:3.1)){if(o===f)continue;mines.delete(m.id);out(['x',m.id]);fx('boom',{x:m.x,y:m.y,z:m.z,k:'mine',got:o});hit(f,o,m.dmg||38,'mine');blast(f,m.x,m.y,m.z,6,18,'mine',o);break}}}

  /* ---------- crates ---------- */
  function collect(f){for(const p of pads){if(p.back>t)continue;const py=sea?waveAt(p.x,p.z,t)+1:p.y;if(Math.hypot(f.x-p.x,f.z-p.z)>(air?9:3.4)||Math.abs(f.y-py)>(air?9:4))continue;const k=what(p),g=gold(p);p.back=t+(g?GOLD_BACK:PAD_BACK);out(['p',p.i,f.id]);give(f,k,g?3:1);fx('got',{f,p,k,g})}
    for(const p of parts.values()){if(sea)p.y=waveAt(p.x,p.z,t)+1;if(Math.hypot(f.x-p.x,f.z-p.z)>(air?9:3.6)||Math.abs(f.y-p.y)>(air?9:4.5)||p.t>PART_LIFE-.7)continue;parts.delete(p.id);out(['t',p.id,f.id]);better(f,p.k);fx('got',{f,p,k:p.k})}}
  function better(f,k){if(f.up[k]<TOPS)f.up[k]++;const m=life(f);f.hp=Math.min(m,f.hp+(m-f.max)+(k==='plate'?15:8));f.max=m}
  function give(f,k,by=1){if(k==='repair')f.hp=Math.min(f.max,f.hp+50);else if(k==='shield')f.shield=8;else if(k==='turbo')f.nos=1;else if(f.arm===k){f.lvl=Math.min(3,f.lvl+by);f.ammo=Math.min(ARMS[k].n*3,f.ammo+ARMS[k].n)}else{f.arm=k;f.lvl=by;f.ammo=ARMS[k].n+(by>1?ARMS[k].n:0);f.load=.25}if(k==='turbo'){f.hp=Math.min(f.max,f.hp+12)}}
  P.give=give;P.better=better;P.hurt=hurt;P.place=place;

  /* two vehicles can't be in one place; whoever drives into the other does the damage */
  function touch(f){for(const o of all.values()){if(o===f||o.dead>0)continue;const dx=f.x-o.x,dy=f.y-o.y,dz=f.z-o.z,d=Math.hypot(dx,dy,dz),min=air?4.6:3.1;if(d>min||d<.01)continue;const nx=dx/d,nz=dz/d,k=owns(o)?.5:1;f.x+=nx*(min-d)*k;f.z+=nz*(min-d)*k;if(air)f.y+=dy/d*(min-d)*k;
      const mine=-(f.vx*nx+f.vz*nz),his=(o.vx||0)*nx+(o.vz||0)*nz,close=mine+his;if(close>0){f.vx+=nx*close*.7;f.vz+=nz*close*.7}if(close>11&&f.bump<=0){f.bump=.7;fx('ram',{f,o,k:close/40});if(mine>his)hit(f,o,clamp(close*(f.boost?.8:.4),4,40),'ram');else if(air)hurt(f,8,o.id,'ram')}}}

  /* ---------- bots ---------- */
  function think(f,dt){
    const b=f.brain??={goal:null,till:0,think:0,back:0,stuck:0,side:dice()<.5?-1:1,nerve:rnd(.35,.85),wait:rnd(1,3)},c=f.ctl;b.think-=dt;b.wait-=dt;b.back-=dt;
    let foe=b.foe&&all.get(b.foe);if(foe&&(foe.dead>0||foe===f))foe=null;
    if(b.think<=0||!foe){b.think=rnd(.25,.4);
      if(!foe||t>b.till){let s=1e9;for(const o of all.values()){if(o===f||o.dead>0)continue;let w=Math.hypot(o.x-f.x,o.z-f.z)+rnd(0,30)-(o.id===recent(f)?25:0);for(const e of all.values())if(e!==f&&e.brain?.foe===o.id)w+=o.bot?14:38;if(w<s){s=w;foe=o}}b.foe=foe?.id;b.till=t+rnd(4,8)}
      let pad=null,s=f.hp<f.max*.45?170:f.arm?22:95;for(const p of pads){if(p.back>t)continue;const k=what(p),d=Math.hypot(p.x-f.x,p.z-f.z)*(f.hp<f.max*.45&&(k==='repair'||k==='shield')?.45:1);if(d<s){s=d;pad=p}}for(const p of parts.values()){const d=Math.hypot(p.x-f.x,p.z-f.z)*.7;if(d<Math.max(s,45)&&d<60&&d<(pad?s:60)){s=d;pad=p}}b.pad=pad}
    if(b.pad?.part&&!parts.has(b.pad.id))b.pad=null;
    const goal=b.pad||foe;if(!goal){c.dir=f.a;c.gas=.6;c.boost=false;return}
    let gx=goal.x,gz=goal.z,gy=goal.y;const dist=Math.hypot(gx-f.x,gz-f.z);
    if(goal===foe){const lead=clamp(dist/60,0,1)*.6;gx+=(foe.vx||0)*lead;gz+=(foe.vz||0)*lead;if(dist<(air?26:9)){const q=f.a+b.side*.9;gx=f.x-Math.sin(q)*30;gz=f.z-Math.cos(q)*30;gy=f.y+(air?14*b.side:0)}}
    /* up to the fort: only by one of the four roads */
    if(kind==='land'){const r=Math.hypot(f.x,f.z),gr=Math.hypot(gx,gz);if(gr<31&&r>31){let best=null,s=1e9;for(const [x,z] of[[58,0],[-58,0],[0,58],[0,-58]]){const d=Math.hypot(f.x-x,f.z-z);if(d<s){s=d;best=[x,z]}}const off=best[0]?Math.abs(f.z):Math.abs(f.x),on=off<5&&(best[0]?f.x*best[0]:f.z*best[1])>0;if(!on){gx=best[0];gz=best[1]}else{gx=best[0]?0:0;gz=0;if(r<36){gx=goal.x;gz=goal.z}}}
      else if(gr>=31&&r>33){const dx=gx-f.x,dz=gz-f.z,L=dx*dx+dz*dz||1,k=clamp(-(f.x*dx+f.z*dz)/L,0,1),px=f.x+dx*k,pz=f.z+dz*k,d=Math.hypot(px,pz);if(d<36&&k>0){const q=Math.atan2(f.z,f.x),s=turnTo(q,Math.atan2(gz,gx))>0?1:-1;gx=Math.cos(q+s*.7)*Math.max(48,r);gz=Math.sin(q+s*.7)*Math.max(48,r)}}}
    let dir=Math.atan2(f.x-gx,f.z-gz);
    /* around whatever stands in the way */
    const look=8+Math.abs(f.v)*(air?1.5:.75),sx=-Math.sin(dir),sz=-Math.cos(dir);let near=look,turn=0,lift=0;for(const o of W.solid){if(f.y>o.top+(air?4:0)||f.y+2<o.low-(air?4:0))continue;const dx=o.x-f.x,dz=o.z-f.z,al=dx*sx+dz*sz;if(al<0||al-o.r>near)continue;const off=dx*sz-dz*sx,room=o.r+(air?7:3.2);if(Math.abs(off)>room||al-o.r>dist&&goal!==foe)continue;near=Math.max(0,al-o.r);const s=off>0?1:-1;turn=s*Math.min(1.35,Math.asin(clamp((room+1-Math.abs(off)*.4)/Math.max(room,al),0,1))+.25);if(air)lift=f.y>(o.y??0)?1:-.4}
    dir+=turn*-1;if(Math.hypot(f.x,f.z)>edge-6&&!air){const home=Math.atan2(f.x,f.z);if(Math.abs(turnTo(dir,home))>1.3)dir=home}
    c.dir=dir;c.gas=1;const off=Math.abs(turnTo(f.a,dir));if(!air&&off>1.2&&Math.abs(f.v)>14)c.gas=.35;c.boost=f.nos>.5&&off<.25&&dist>42||f.boost&&off<.4&&f.nos>.1;
    if(air){const o=goal;c.climb=clamp((gy-f.y)/Math.max(18,dist*.5),-1,1);if(lift)c.climb=lift;if(f.y<17)c.climb=Math.max(c.climb,.4);c.gas=goal===foe&&dist<45&&(o.v||0)<f.v?-1:1}
    else{if(Math.abs(f.v)<2.5&&f.floor&&b.back<=0){b.stuck+=dt;if(b.stuck>.8){b.stuck=0;b.back=rnd(.8,1.3);b.side*=-1}}else if(b.back<=0)b.stuck=0;if(b.back>0){c.dir=null;c.steer=b.side;c.gas=-1;c.boost=false}}
    /* the picked-up weapon, when it makes sense */
    if(f.arm&&b.wait<=0&&foe){const q=front(f,foe),A=ARMS[f.arm],reach=A.reach*(air?1.7:1);let go=false;if(f.arm==='mine')go=[...all.values()].some(o=>o!==f&&!(o.dead>0)&&(e=>e.d<(air?60:26)&&e.cos<-.8)(front(f,o)));else if(f.arm==='shock')go=q.d<(air?40:24);else go=q.d<reach&&q.cos>(f.arm==='shell'||f.arm==='laser'?.975:f.arm==='flame'?.9:.75)&&sight(f,foe);
      if(go&&P.use(f))b.wait=f.arm==='flame'?0:rnd(.8,2.6)/b.nerve*.8}}

  /* one step for everything of ours; the others are moved by what they tell (see arena.js) */
  P.step=(dt,go=true)=>{t+=dt;for(const f of all.values()){f.bump-=dt;f.load-=dt;if(!owns(f)){if(f.dead>0)f.dead-=dt;continue}
      if(f.dead>0){f.dead-=dt;f.vx*=1-dt;f.vz*=1-dt;f.x+=f.vx*dt;f.z+=f.vz*dt;f.vy-=(air?14:24)*dt;f.y+=f.vy*dt;const g=air?-20:base(f.x,f.z);if(f.y<g+.5){if(sea)f.y=damp(f.y,g-1.6,1.2,dt);else{f.y=g+.5;f.vy=f.vy<-3?-f.vy*.35:0;f.vx*=.6;f.vz*=.6}}if(!sea&&!air||air)solid(f,1.2);if(f.dead<=0){place(f);fx('back',{f})}continue}
      f.shield-=dt;f.jam-=dt;if(!go){if(!air)f.y=ground(f.x,f.z);continue}f.safe-=dt;if(f.bot)think(f,dt);const was=f.safe;drive(f,dt);if(f.dead>0)continue;touch(f);if(!air)f.y=Math.max(f.y,ground(f.x,f.z));collect(f);gun(f,dt);if(f.fire&&was>0)f.safe=0}
    for(const p of parts.values())if((p.t-=dt)<0)parts.delete(p.id);fly(dt)};
  /* what somebody else tells us; host: may speak for bots */
  P.take=(e,from,host)=>{if(!Array.isArray(e))return;const may=id=>id===from||host&&/^b\d$/.test(id),f=all.get(e[1]);
    switch(e[0]){
      case'h':if(f&&owns(f)&&may(e[4])&&Number.isFinite(e[2])){const dmg=clamp(e[2],0,130);hurt(f,dmg,e[4],String(e[3]));if(e[5]>0&&!(f.shield>0))f.jam=Math.max(f.jam,Math.min(3,e[5]))}break;
      case'd':if(f&&!owns(f)&&may(e[1])){f.deaths++;f.dead=3;f.vy=air?4:9.5;f.hp=0;fell(f,e[2])}break;
      case'f':if(f&&!owns(f)&&may(e[1])&&ARMS[e[2]])P.use(f,false,typeof e[3]==='string'?e[3]:'',e[2],undefined,clamp(e[4]|0,1,3));break;
      case'm':{const o=all.get(e[5]);if(o&&!owns(o)&&may(e[5])&&[e[2],e[3],e[4]].every(Number.isFinite)&&mines.size<60)mines.set(e[1],{id:e[1],from:e[5],x:e[2],y:air?e[3]:ground(e[2],e[4])+.4,z:e[4],t:40,arm:.6});break}
      case'x':{const m=mines.get(e[1]);if(m&&may(m.from)){mines.delete(e[1]);fx('boom',{x:m.x,y:m.y,z:m.z,k:'mine'})}break}
      case'p':{const p=pads[e[1]];if(p&&may(e[2])){const k=what(p),g=gold(p),o=all.get(e[2]);p.back=t+(g?GOLD_BACK:PAD_BACK);fx('got',{f:o,p,k,g})}break}
      case'o':if([e[2],e[3],e[4]].every(Number.isFinite)&&PARTS.includes(e[5])&&typeof e[1]==='string'&&may(e[1].split('p')[0]))leave(e[1],e[2],e[3]+(air?0:1.3),e[4],e[5]);break;
      case't':{const p=parts.get(e[1]);if(p&&may(e[2])){parts.delete(e[1]);fx('got',{f:all.get(e[2]),p,k:p.k})}}}};
  P.order=()=>[...all.values()].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths||(a.id<b.id?-1:1));
  return P}
