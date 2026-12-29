/* The arenas: the ground, how things drive, sail and fly there, the weapons and the bots. No pictures here (see arena.js),
   so that it can be tested. Everyone works out their own vehicle; the host works out the bots as well. The one who shoots
   decides whether it hits, the one who is hit works out the damage. */
export const KINDS=['land','sea','air','tlv','town','snow','nite','ruins','mix'],R={land:128,sea:140,air:190,tlv:96,town:84,snow:86,nite:84,ruins:84,mix:165},TIME=180,SIZE=8,BIG=16;
/* fought on foot: a boulevard, a desert town, a polar base, a city at night and a temple in the jungle */
/* in the mixed arena everybody keeps to their own ground: planes above, boats around the island and through its canal, cars on it */
const RIDES={jet:'air',stealth:'air',warbird:'air',jetski:'sea',speedboat:'sea'};export const modeOf=car=>RIDES[car]||'land';
const FOOT=['tlv','town','snow','nite','ruins'],FLAT=['tlv','nite'];export const onFoot=k=>FOOT.includes(k);
/* missions. free: everybody against everybody. The others are two teams of eight: team: most takedowns, flag: bring theirs home,
   zone: hold the middle, base: destroy their reactor. LIMIT: what wins at once, otherwise time decides. */
export const TASKS=['free','team','flag','zone','base'],LIMIT={team:40,flag:3,zone:90,base:1},CHIEF='b99',limitOf=(task,kind)=>task==='flag'&&!onFoot(kind)?5:LIMIT[task],timeOf=task=>task==='free'?TIME:300;
/* the soldiers' story: five places, each with somebody in command. Three levels: takedowns, a job, and the commander himself (task 'boss': our team wins
   when he falls). task and limit: the job of the second level; arm: what he carries, and gets back whenever it is empty */
export const TOUR=[{at:'town',task:'flag',limit:2,car:'heavy',arm:'minigun',hp:950,col:'#ff8a2a'},{at:'tlv',task:'zone',limit:60,car:'sniper',arm:'sniper',hp:950,col:'#3dff8a'},{at:'snow',task:'base',limit:1,car:'heavy',arm:'frost',hp:1150,col:'#7fd8ff'},{at:'ruins',task:'flag',limit:3,car:'heavy',arm:'flame',hp:1300,col:'#8fbf3a'},{at:'nite',task:'zone',limit:75,car:'heavy',arm:'plasma',hp:1450,col:'#ff3fd2'}],
  /* how well the other side shoots, and how much its commander takes, on easy, normal and hard */
  FOE=[{aim:.22,hp:.7},{aim:.36,hp:1},{aim:.52,hp:1.35}],
  tourOf=(i,l,d=1)=>{const c=TOUR[i];return{kind:c.at,task:['team',c.task,'boss'][l],limit:l===0?12+2*i:l===1?c.limit:1,aim:FOE[d].aim,chief:l===2?{car:c.car,arm:c.arm,col:c.col,hp:Math.round(c.hp*FOE[d].hp)}:null}},
  /* stars by how often you were taken down */
  tourStars=deaths=>deaths<2?3:deaths<5?2:1;
export const HOMES={land:[[0,0,102],[0,0,-102]],sea:[[0,0,118],[0,0,-120]],air:[[0,48,150],[0,48,-150]],tlv:[[0,0,82],[0,0,-82]],town:[[0,0,70],[0,0,-70]],snow:[[0,0,70],[0,0,-70]],nite:[[0,0,70],[0,0,-70]],ruins:[[0,0,70],[0,0,-70]],mix:[[64,0,1.5],[-64,0,-1.5]]},/* on foot the flag and the reactor stand in front of the place where the team appears */
  STANDS={...HOMES,tlv:[[0,0,53],[0,0,-53]],town:[[0,0,47],[0,0,-47]],snow:[[0,0,47],[0,0,-47]],nite:[[0,0,50],[0,0,-50]],ruins:[[0,0,47],[0,0,-47]]},ZONES={land:[0,6,0,27],sea:[0,0,0,30],air:[0,42,0,48],tlv:[0,0,0,14],town:[0,0,0,14],snow:[0,0,0,14],nite:[0,0,0,14],ruins:[0,0,0,14],mix:[0,0,0,42]};
/* a soldier's own rifle, by class. rate: seconds between shots, hit: how many of them hit up close */
export const GUNS={ranger:{rate:.11,dmg:5.2,reach:52,hit:.62},sniper:{rate:.28,dmg:9,reach:34,hit:.6,arm:'sniper',n:4},heavy:{rate:.075,dmg:4.4,reach:44,hit:.5},medic:{rate:.09,dmg:4.4,reach:40,hit:.62}};
/* standing, crouching, lying: the height of the eyes, of the body, and from where on it is the head. Low walls are 1.15 high. */
export const EYES=[1.45,.95,.36],TALLS=[1.95,1.35,.62],HEADS=[1.42,.86,.26];
const PI=Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const turnTo=(a,b)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};
const hash=(a,b,c)=>{let h=Math.imul(a^0x9E3779B9,0x85EBCA6B)^Math.imul(b+77,0xC2B2AE35)^Math.imul(c+13,0x27D4EB2F);h^=h>>>15;h=Math.imul(h,0x2C1B3C6D);h^=h>>>13;return(h>>>0)/4294967296};

/* n: shots in one crate, cool: seconds between them, reach: metres at which a bot thinks of it */
export const ARMS={missile:{n:3,cool:.8,reach:95},swarm:{n:1,cool:1,reach:80},shell:{n:2,cool:1,reach:60},mine:{n:3,cool:.7,reach:30},flame:{n:24,cool:.12,reach:16},laser:{n:3,cool:.9,reach:110},plasma:{n:3,cool:.8,reach:70},shock:{n:1,cool:1,reach:24},sniper:{n:5,cool:1.3,reach:150},cover:{n:2,cool:1,reach:12},
  minigun:{n:60,cool:.08,reach:75},shotgun:{n:7,cool:.7,reach:20},grenade:{n:3,cool:.9,reach:26},strike:{n:1,cool:1,reach:90},frost:{n:3,cool:.9,reach:75},flak:{n:6,cool:.6,reach:95},drone:{n:1,cool:1,reach:60}},
  /* where a weapon is of any use */
  carries=(kind,k)=>onFoot(kind)?k!=='flak':!['sniper','cover','grenade'].includes(k)&&!(kind==='air'&&k==='strike');
export const GOODS=['repair','shield','turbo'],CRATES=['missile','repair','flame','shell','swarm','turbo','laser','missile','plasma','minigun','shield','mine','frost','shock','drone','repair','flak','strike','shotgun','turbo'],BAGS=['sniper','cover','repair','missile','shield','mine','repair','flame','sniper','laser','turbo','swarm','minigun','repair','shock','shotgun','grenade','shield','frost','drone','grenade','strike'];
const PAD_BACK=11,PAD_TURN=24,GOLD_BACK=35;
/* Getting stronger during a match: the same weapon again makes it better (level 1 to 3), and a wreck leaves a part behind:
   more punch, more life or more speed (0 to 3 each). Being taken down costs the weapon and one part. */
export const PARTS=['power','plate','engine'],TOPS=3;const PART_LIFE=16,BETTER=[1,1.3,1.65];
/* what flies: v speed, turn: how fast it can follow, life, r: how near is a hit, blow: damage around it */
const SHOTS={missile:{v:58,turn:2.5,life:3.6,dmg:26,r:2.8},swarm:{v:50,turn:3,life:2.8,dmg:9,r:2.5},shell:{v:96,turn:0,life:1.6,dmg:44,r:3.2,blow:8},plasma:{v:48,turn:1.1,life:2.6,dmg:20,r:3.4,jam:1.8},frost:{v:60,turn:1,life:2.4,dmg:18,r:3.2,jam:2.6},flak:{v:110,turn:.5,life:1.4,dmg:20,r:6.5,blow:9},strike:{v:60,turn:0,life:4,dmg:34,r:3.4,blow:10}},
  THROWN={missile:{v:36,turn:1.6,life:3,dmg:62,r:1.2,blow:5},swarm:{v:32,turn:2.4,life:2.6,dmg:20,r:1.1},shell:{v:60,turn:0,life:1.6,dmg:80,r:1.2,blow:6},plasma:{v:32,turn:1.1,life:2.4,dmg:34,r:1.4,jam:1.5},frost:{v:36,turn:.9,life:2.2,dmg:30,r:1.3,jam:2.4},strike:{v:45,turn:0,life:4,dmg:70,r:1.3,blow:6},grenade:{v:20,turn:0,life:1.9,dmg:80,r:.9,blow:6.5,g:16}};
const BOT=/^(b\d{1,2}|c[01])$/,CORE=1500,DOWN=10;

/* ---------- the places ---------- */
const CELL=2,HALF=176,N=HALF*2/CELL+1;
const Q0=PI/2,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
function landShape(x,z){
  const r=Math.hypot(x,z);let h=(1.2*Math.sin(x*.047+1)*Math.cos(z*.052)+.5*Math.sin(x*.12+z*.07))*smooth(40,70,r);
  h+=8*Math.exp(-((x-74)**2+(z+62)**2)/420)+6.5*Math.exp(-((x+82)**2+(z-50)**2)/560)-4.2*Math.exp(-((x-60)**2+(z-72)**2)/520);
  let top=6*(1-smooth(29,33,r));for(const [along,off] of[[x,z],[-x,z],[z,x],[-z,x]])if(along>20)top=Math.max(top,6*clamp((54-along)/23,0,1)*(1-smooth(6.5,9,Math.abs(off))));
  h=Math.max(h*(top>0?1-top/6:1),0)*(top>0?1:0)+(top>0?top:h);
  /* the walls of the pit, with ledges and spurs */
  if(r>R.land-1){const q=Math.atan2(z,x),o=r-R.land+1-3.2-2.6*Math.sin(q*13)-1.6*Math.sin(q*31+2),t=20+6*Math.sin(q*5+1)+3*Math.sin(q*17);h+=(r-R.land+1)*.25+t*.55*smooth(0,5,o)+t*.45*smooth(9,15,o)+1.2*Math.sin(x*.4)*Math.cos(z*.37)*smooth(3,8,o)}return h}
/* the desert town: low dunes, flat in the middle and at both ends, and a bank of sand around it */
function townShape(x,z){const r=Math.hypot(x,z);let h=(.7*Math.sin(x*.07+1)*Math.cos(z*.06)+.35*Math.sin(x*.16+z*.1))*smooth(16,30,r)*smooth(12,26,Math.hypot(x,Math.abs(z)-70));if(r>R.town-3){const o=r-R.town+3,q=Math.atan2(z,x);h+=smooth(0,16,o)*(9+3*Math.sin(q*5+1)+1.5*Math.sin(q*13))+smooth(20,60,o)*14}return h}
/* the same bowl with other ground: drifts of snow, and a jungle floor with a low hill on each side */
function wildShape(x,z,k){const r=Math.hypot(x,z),q=Math.atan2(z,x),calm=smooth(15,30,r)*smooth(12,26,Math.hypot(x,Math.abs(z)-70)),E=R[k]-3;let h=k==='snow'?(1.1*Math.sin(x*.06+2)*Math.cos(z*.05+1)+.45*Math.sin(x*.13-z*.09))*calm:(.9*Math.sin(x*.05)*Math.cos(z*.07+2)+.4*Math.sin(x*.15+z*.12))*calm;
  if(r>E){const o=r-E;h+=k==='snow'?smooth(0,14,o)*(8+3*Math.sin(q*7+2)+2*Math.sin(q*17))+smooth(16,70,o)*(26+12*Math.sin(q*5)):smooth(0,12,o)*(6+2.5*Math.sin(q*6)+1.5*Math.sin(q*15+1))+smooth(18,70,o)*16}return h}
/* the island of the mixed arena: beaches all around, a canal through the middle with three bridges over it. BRIDGES: x, width, length */
export const canal=x=>6*Math.sin(x*.045),BRIDGES=[[-36,10,46],[0,13,46],[36,10,46]];
const inland=(x,z)=>Math.min(84+7*Math.sin(3*Math.atan2(z,x)+.6)+4*Math.sin(5*Math.atan2(z,x)+2)-Math.hypot(x,z),Math.abs(z-canal(x))-11);
function mixShape(x,z){const d=inland(x,z),calm=smooth(9,26,d)*BRIDGES.reduce((k,b)=>k*smooth(6,15,Math.abs(x-b[0])+Math.max(0,Math.abs(z-canal(x))-26)*.7),1);
  return-5.5+7.7*smooth(-7,8,d)-8*smooth(6,40,-d)+calm*(1+1.1*Math.sin(x*.075+1)*Math.cos(z*.08)+9*Math.exp(-((x-14)**2+(z-56)**2)/300)+8*Math.exp(-((x+20)**2+(z+54)**2)/340)+3*Math.exp(-((x-58)**2+(z+34)**2)/160)+3*Math.exp(-((x+56)**2+(z-36)**2)/160))}
/* the deck of a bridge at a point, or null beside it */
const UNDER=1.8;
export function deckAt(x,z,wide=0){for(const [bx,w,l] of BRIDGES)if(Math.abs(x-bx)<w/2+wide){const u=(z-canal(bx))/(l/2);if(Math.abs(u)<1)return 2.1+3.6*(1-u*u)}return null}
const grids={},landGrid=(k='land')=>{if(grids[k])return grids[k];const grid=grids[k]=new Float32Array(N*N),f=k==='town'?townShape:k==='land'?landShape:k==='mix'?mixShape:(x,z)=>wildShape(x,z,k);for(let j=0;j<N;j++)for(let i=0;i<N;i++)grid[j*N+i]=f(i*CELL-HALF,j*CELL-HALF);return grid};
/* the ground is drawn from the same grid, so that wheels and picture agree */
export const LAND={N,CELL,HALF,at:(i,j,k)=>landGrid(k)[j*N+i]};
export function landAt(x,z,kind='land'){if(FLAT.includes(kind))return 0;const g=landGrid(kind),u=clamp((x+HALF)/CELL,0,N-1.001),v=clamp((z+HALF)/CELL,0,N-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i;return(g[k]*(1-a)+g[k+1]*a)*(1-b)+(g[k+N]*(1-a)+g[k+N+1]*a)*b}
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
  if(kind==='mix'){const y=(x,z)=>landAt(x,z,'mix');
    return{solid:[...[[-20,30,.4],[-13,37,.4],[24,27,1.4],[56,36,-.6],[-50,47,.9],[-28,64,0],[42,60,.7],[20,-27,-.3],[28,-35,-.3],[-30,-26,1.5],[-58,-34,.5],[52,-52,-.8],[4,-66,1.57],[-44,-58,.3]].map(([x,z,a])=>({...box(x,z,1.7,4.4,a,y(x,z)+3.4),kind:'crate',stack:hash(3,x|0,z|0)>.6})),
      {...post(-4,74,2.6,y(-4,74)+25),kind:'tower'},...[[70,24,3],[-68,24,3.2],[34,46,2.6],[64,-24,3],[-70,-22,2.8],[-6,-42,3],[32,-70,3]].map(([x,z,q])=>({...post(x,z,q*.86,y(x,z)+q*1.1),kind:'rock',size:q})),
      ...[[-12,-136],[12,-136],[-12,-116],[12,-116]].map(([x,z])=>({...post(x,z,2.8,30),kind:'leg'})),{...box(126,-52,6.4,17,.5,8),kind:'ship'},...[[122,54,7],[-122,-62,8],[70,-118,6],[-74,116,7],[24,132,5.5],[-136,30,6.5],[142,8,5]].map(([x,z,q])=>({...post(x,z,q*.88,q*1.05),kind:'reef',size:q})),
      ...[[58,54,-46,11,13],[-60,60,40,12,14],[112,46,92,10,12],[-112,50,-96,11,13],[-20,66,-120,9,11]].map(([x,h,z,q,size])=>ball(x,h,z,q,{kind:'isle',size}))],
      /* four of them throw a car over the canal, the ones on the water float */
      ramps:[...[[18,19,0],[-18,-19,PI],[54,-19,PI],[-54,19,0]].map(([x,z,a])=>[x,z+canal(x),a]),[40,-46,-Q0],[-44,34,-Q0],[-8,48,Q0]].map(([x,z,a])=>({x,z,a,w:7.5,l:11,h:3.1})).concat([[108,24,0],[-106,-20,PI],[-40,108,Q0],[46,-104,-Q0],[92,-84,-.8],[-96,82,2.3]].map(([x,z,a])=>({x,z,a,w:7,l:10,h:2.9,float:true}))),
      pads:[[0,0,'gold',7.6],[-36,24,'land'],[36,24,'land'],[-34,-40,'land'],[12,-34,'land'],[62,50,'land'],[-24,48,'land'],[62,-44,'land'],[-64,-50,'land'],[14,70,'land'],[-18,-72,'land'],[20,0,'sea'],[-54,0,'sea'],[106,0,'sea'],[-104,6,'sea'],[0,112,'sea'],[-60,-108,'sea'],[84,90,'sea'],[94,-96,'sea'],[-108,66,'sea'],[0,-126,'sea'],[-128,-24,'sea'],[34,34,'air',36],[-40,-30,'air',34],[100,30,'air',42],[-96,-40,'air',40],[20,-96,'air',30],[-30,98,'air',32],[0,20,'air',58],[130,-90,'air',36],[-130,90,'air',38]].map(([x,z,on,h])=>[x,on==='sea'&&!z&&Math.abs(x)<80?canal(x):z,on,h])}}
  if(kind==='tlv'){ // a boulevard: a promenade with two rows of trees, a road on each side, white houses with alleys between them
    const solid=[],ramps=[];
    for(const e of[-1,1])[-75,-45,-15,15,45,75].forEach((z,i)=>{const low=e>0?i===1||i===3:i===2||i===4;solid.push({...box(e*30,z,8,11,0,low?4.2:13+3*((i*2+(e>0))%3)),kind:low?'shop':'house',n:i+(e>0?6:0)});if(low){const s=i%2?1:-1;ramps.push({x:e*30,z:z+s*12.6,a:-e*Q0,w:3,l:9.5,h:4.2})}});
    solid.push({...post(0,0,3.1,3.6),kind:'kiosk'});
    for(let z=-78;z<=78;z+=13)for(const e of[-1,1]){const q=z+(e>0?4:-2);if(Math.abs(q)<8||Math.abs(q)>72)continue;solid.push({...post(e*6.4,q,.6),kind:'tree'})}
    for(const [x,z,a] of[[0,17,0],[0,-17,0],[-3.6,31,0],[3.6,-31,0],[3.4,45,0],[-3.4,-45,0],[0,60,0],[0,-60,0],[-13,12,Q0],[13,-12,Q0],[-19,-30,0],[19,30,0],[19,-58,0],[-19,58,0]])solid.push({...box(x,z,2.3,.55,a,1.15),kind:'planter'});
    for(const [x,z] of[[10.6,24],[10.6,38],[-10.6,-24],[-10.6,-38],[15.6,-2],[-15.6,3],[10.6,-48],[-10.6,48],[15.6,58],[-15.6,-60],[-10.6,16],[10.6,-20],[15.6,-72],[-15.6,72]])solid.push({...box(x,z,1.05,2.2,0,1.5),kind:'parked'});
    for(const [x,z,a] of[[42,0,.1],[-42,-2,-.1],[41,58,0],[-41,-58,0],[42,-34,.2],[-42,32,-.2]])solid.push({...box(x,z,1.7,1.1,a,1.4),kind:'bin'});
    return{solid,ramps,pads:[[0,-8],[0,8],[-30,-60],[30,60],[30,-30],[-30,30],[42,-15],[-42,15],[14,46],[-14,-46],[0,38],[0,-38],[-42,-44],[42,44],[13,-66],[-13,66],[30,15],[-30,-15]]}}
  /* containers with a way up, on foot: x, z, angle, which side the ramp is on */
  const platforms=(solid,y,list,k='crate')=>{const ramps=[];for(const [x,z,a,e] of list){const h=y(x,z)+3.1;solid.push({...box(x,z,1.7,4.4,a,h),kind:k});ramps.push(a?{x,z:z+e*3,a:Q0,w:2.4,l:8.6,h:3.1}:{x:x+e*3,z,a:0,w:2.4,l:8.6,h:3.1})}return ramps},both=l=>l.flatMap(o=>[o,[-o[0],-o[1],...o.slice(2)]]);
  if(kind==='snow'){const solid=[],y=(x,z)=>landAt(x,z,'snow'),put=(k,hx,hz,h,l)=>{for(const [x,z,a=0] of both(l))solid.push({...box(x,z,hx,hz,a,y(x,z)+h),kind:k})},pole=(k,r,h,l,o)=>{for(const [x,z,q] of l)solid.push({...post(x,z,r*(q||1),y(x,z)+h*(q||1)),kind:k,size:q||1,...o})};
    pole('mast',1.5,30,[[0,0]]);pole('dome',7.4,8,both([[49,9]]));put('hut',2.75,4.4,5.4,[[24,17,.12],[26,-15,Q0+.1],[8,43,Q0],[43,38,.6],[-31,33,-.4],[52,-28,.15]]);put('tank',1.5,3.2,3,[[37,-3,0],[37,-11,0]]);
    const ramps=platforms(solid,y,[[15,34,0,1],[-15,-34,0,-1],[-63,-20,Q0,1],[63,20,Q0,-1]]);
    put('drift',2.4,.6,1.15,[[0,10],[11,0,Q0],[-13,29,.3],[27,3,Q0],[0,26],[-6,57],[9,56,.2],[36,27,.8],[-36,17,-.7],[18,-4,.9]]);put('sled',1.1,2.3,1.6,[[-8,20,.6],[-24,45,.2],[-42,8,1.3]]);put('boxes',1.3,1.3,1.5,[[-14,12,.4],[14,14,.9],[-22,2,.2],[31,46,.3]]);
    pole('rock',.86,1.1,both([[-64,24,3.4],[24,62,2.6],[-30,61,2.4],[60,-46,3]]));pole('pine',.38,9,both([[-18,37],[41,22],[-52,37],[-57,-9],[33,57],[-44,50],[-10,66]]));
    return{solid,ramps,pads:both([[0,4.5],[38,3],[15,34],[63,20],[0,34],[18,8],[-56,44],[30,28],[-37,56]]).concat([[40,-20]])}}
  if(kind==='nite'){const solid=[],ramps=platforms(solid,()=>0,[[-60,12,Q0,1],[60,-12,Q0,-1]]),put=(k,hx,hz,h,l)=>{for(const [x,z,a=0] of both(l))solid.push({...box(x,z,hx,hz,a,h),kind:k})};
    /* an avenue and a cross street, four blocks with alleys and yards between the towers */
    let n=0;for(const [x,z,hx,hz] of[[20,19,8,9],[47,18,8,8],[20,45,8,8],[45,44,7,8]])for(const ex of[1,-1])for(const ez of[1,-1])solid.push({...box(x*ex,z*ez,hx,hz,0,[26,20,34,23,40,29][(n*5+(ex>0)+(ez>0)*2)%6]),kind:'tower',n:n++});
    solid.push({...post(0,0,2.2,1.3),kind:'holo'});
    put('block',2.4,.42,1.15,[[0,11],[11,0,Q0],[-5,24,.2],[5,37,-.2],[0,58],[-31,4,Q0],[45,-4,Q0],[33,31,.1],[-33,31,-.1],[62,2,Q0]]);put('hulk',1.05,2.2,1.45,[[6.6,18],[-7,33,.1],[6.8,48,-.1],[23,-6,Q0],[-58,5,1.3],[34,52,.2]]);
    put('stand',1.9,1,2.6,[[-9,8,-.75],[33,14,Q0],[-34,46,Q0]]);put('vend',1.7,.45,2.1,[[10.8,28.2,Q0],[-10.8,28.2,Q0],[36.4,18,Q0]]);
    return{solid,ramps,pads:both([[0,5],[33,31],[-33,31],[0,32],[20,4],[-20,4],[60,0],[31.5,56],[-31.5,56],[33,8],[0,62]])}}
  if(kind==='ruins'){const solid=[],y=(x,z)=>landAt(x,z,'ruins'),put=(k,hx,hz,h,l)=>{for(const [x,z,a=0] of both(l))solid.push({...box(x,z,hx,hz,a,y(x,z)+h),kind:k})},pole=(k,r,h,l)=>{for(const [x,z,q=1] of l)solid.push({...post(x,z,r*q,y(x,z)+h*q),kind:k,size:q})};
    pole('altar',2.1,1.3,[[0,0]]);put('temple',8.2,11.6,20,[[47,-4,0]]);put('idol',2.9,2.9,8,[[24,19,.4],[-25,42,2.6]]);
    pole('column',.75,5.4,both([[9,9],[-9,9],[13.5,0],[6,40],[-6,40],[31,14],[31,-22]]));put('fallen',2.6,.62,1.15,[[0,17,.1],[-19,9,1.2],[18,31,-.5],[-34,24,.7],[0,57,0],[-10,50,.3],[36,34,.9],[21,-3,Q0]]);
    put('ruinwall',2.8,.35,1.9,[[-15,24,.2],[11,-24,.1],[25,3,Q0],[-31,-8,Q0],[42,24,.3]]);const ramps=platforms(solid,y,[[14,43,0,1],[-14,-43,0,-1],[-61,-26,Q0,1],[61,26,Q0,-1]],'slab');
    pole('trunk',1,14,both([[-19,33],[33,47],[-45,33],[-60,6],[57,-32],[18,60],[-36,56],[22,-13]]));pole('rock',.86,1.1,both([[-62,28,2.8],[28,66,2.4],[-20,64,2],[52,46,2.6]]));
    return{solid,ramps,pads:both([[0,4.5],[36,8],[14,43],[61,26],[0,34],[18,8],[-54,44],[30,28],[-40,16]])}}
  if(kind==='town'){const solid=[],y=(x,z)=>landAt(x,z,'town');
    for(const [x,z,a] of[[-24,18,0],[25,-17,Q0],[27,20,3.1],[-26,-20,1.6],[-50,2,.2],[51,-2,3],[-46,38,1.4],[47,-39,0],[-10,43,3.14],[11,-43,.1],[44,44,2],[-45,-43,.6]])solid.push({...box(x,z,5.2,5.2,a,y(x,z)+7.4),kind:'ruin'});
    solid.push({...post(0,0,1.7,1.3),kind:'well'});
    const ramps=[];for(const [x,z,a,e] of[[16,38,0,1],[-17,-38,0,-1],[-62,-22,Q0,1],[62,23,Q0,1]]){const h=y(x,z)+3.1;solid.push({...box(x,z,1.7,4.4,a,h),kind:'crate'});ramps.push(a?{x:x,z:z+e*3,a:Q0,w:2.4,l:8.6,h:3.1}:{x:x+e*3,z,a:0,w:2.4,l:8.6,h:3.1})}
    for(const [x,z,a] of[[0,10,0],[0,-10,0],[11,0,Q0],[-11,0,Q0],[-13,31,.3],[14,-31,.3],[34,3,Q0],[-35,-4,Q0],[0,26,0],[0,-26,0],[-6,57,0],[7,-57,0],[8,56,.2],[-8,-56,.2],[36,31,.8],[-36,-31,.8],[-34,28,-.7],[35,-28,-.7]])solid.push({...box(x,z,2.4,.6,a,y(x,z)+1.15),kind:'bags'});
    /* burnt cars, market stalls and what is left of the walls of houses */
    for(const [x,z,a] of[[-8,21,.6],[9,-21,.6],[40,11,1.2],[-40,-11,1.2],[-23,43,.2],[23,-43,.2]])solid.push({...box(x,z,1.05,2.2,a,y(x,z)+1.4),kind:'hulk'});
    for(const [x,z,a] of[[-14,12,.7],[14,-12,.7],[-13,-14,-.8],[13,14,-.8]])solid.push({...box(x,z,1.7,.9,a,y(x,z)+1.05),kind:'stall'});
    for(const [x,z,a] of[[43,-22,.2],[-43,22,.2],[53,14,0],[-53,-14,0],[21,5,Q0],[-21,-5,Q0]])solid.push({...box(x,z,2.8,.28,a,y(x,z)+1.7),kind:'ruinwall'});
    for(const [x,z,q] of[[-64,20,3],[65,-18,3],[24,60,2.6],[-26,-61,2.6],[-28,60,2],[30,-58,2]])solid.push({...post(x,z,q*.86,y(x,z)+q*1.1),kind:'rock',size:q});
    return{solid,ramps,pads:[[0,4.5],[-38,14],[38,-14],[16,38],[-17,-38],[-62,-22],[62,23],[0,34],[0,-34],[-18,0],[18,0],[-56,48],[56,-48],[30,46],[-31,-46],[-36,56],[37,-56]]}}
  return{solid:[ball(0,34,0,17,{kind:'isle',size:20}),ball(92,48,-60,12,{kind:'isle',size:14}),ball(-86,28,72,13,{kind:'isle',size:15}),ball(-70,56,-88,10,{kind:'isle',size:12}),ball(72,22,96,11,{kind:'isle',size:13}),ball(140,34,34,9,{kind:'isle',size:11}),...[[-128,-10,9,62],[36,-126,8,54],[-30,140,8,50],[128,-116,9,66],[-136,-108,8,46],[54,30,6,38],[-46,-28,6,42],[-130,118,8,58],[118,124,8,52]].map(([x,z,r,top])=>({...post(x,z,r,top),kind:'spire',size:r}))],ramps:[],
    pads:[[0,62,0],[0,30,34],[34,40,-34],[-40,36,30],[92,68,-60],[-86,46,72],[-70,74,-88],[72,40,96],[140,50,34],[-100,30,-50],[20,24,-90],[-20,30,104],[120,40,-20],[-140,40,40],[60,60,-130]]}}

const parts0=()=>({power:0,plate:0,engine:0});
export function makePit({kind,seed=1,task='free',host=()=>true,owns=()=>true,out=()=>{},fx=()=>{},dice=Math.random,limit:limit0,aim:aim0=.4}){
  const mix=kind==='mix',air=kind==='air',sea=kind==='sea',foot=onFoot(kind),up=f=>air||mix&&!f.core&&modeOf(f.car)==='air',wet=f=>sea||mix&&modeOf(f.car)==='sea',teams=task!=='free',near=air?9:foot?1.9:3.5,edge=R[kind],W=layout(kind),all=new Map(),shots=[],mines=new Map(),parts=new Map(),pads=W.pads.map((p,i)=>mix?{i,x:p[0],z:p[1],on:p[2],y:p[3]||(p[2]==='sea'?1.5:landAt(p[0],p[1],kind)+1.5),back:0}:air?{i,x:p[0],y:p[1],z:p[2],back:0}:{i,x:p[0],z:p[1],y:0,back:0});let t=0,seq=0;
  const rnd=(a,b)=>a+dice()*(b-a);
  for(const o of W.ramps){o.sx=Math.sin(o.a);o.cz=Math.cos(o.a);o.base=sea||o.float?0:landAt(o.x,o.z,kind)}
  const base=(x,z)=>air?-1e3:mix?Math.max(landAt(x,z,kind),waveAt(x,z,t)):sea?waveAt(x,z,t):landAt(x,z,kind);
  /* height of the ground, ramps included */
  /* f: for whom, where boats and cars do not stand on the same thing; without it, whatever is highest */
  function ground(x,z,f){const w=mix&&f&&wet(f);let h=w?waveAt(x,z,t):mix&&f?landAt(x,z,kind):base(x,z);for(const o of W.ramps){if(mix&&f&&!!o.float!==w)continue;const dx=x-o.x,dz=z-o.z;if(dx*dx+dz*dz>60)continue;const e=-dx*o.sx-dz*o.cz,s=dx*o.cz-dz*o.sx;if(Math.abs(s)<o.w/2&&Math.abs(e)<o.l/2)h=Math.max(h,(sea||o.float?waveAt(o.x,o.z,t)*.6:o.base)+o.h*(e+o.l/2)/o.l)}
    if(mix&&!w){const d=deckAt(x,z);if(d!==null&&(!f||f.y>=d-UNDER))h=Math.max(h,d)}return h}
  /* where a boat runs aground and a car would sink */
  const bad=(f,x,z,y=f.y)=>{const h=landAt(x,z,kind);if(wet(f))return h>-1;/* there is no room below a bridge for a car, its side is a wall */const d=deckAt(x,z);if(d!==null)return y<d-UNDER;return h<=.3};
  /* on foot you can also stand on whatever you are high enough for */
  function floor(x,z,y){let h=ground(x,z);if(h>y+.7)h=Math.max(h-9,base(x,z));for(const o of W.solid)if(o.top<20&&o.top>h&&y>=o.top-.5){const dx=x-o.x,dz=z-o.z;if(o.t==='c'?dx*dx+dz*dz<(o.r+.25)**2:Math.abs(dx*o.c-dz*o.s)<o.hx+.25&&Math.abs(dx*o.s+dz*o.c)<o.hz+.25)h=o.top}return h}
  if(!air&&!mix)for(const p of pads){p.y=(sea?0:foot?floor(p.x,p.z,9):landAt(p.x,p.z))+(foot?1.1:1.5)}
  const list=(foot?BAGS:CRATES).filter(k=>GOODS.includes(k)||carries(kind,k)),usual=p=>list[Math.floor(hash(seed,p.i,Math.floor((t+p.i*5)/PAD_TURN))*list.length)],arms0=Object.keys(ARMS).filter(k=>carries(kind,k)),gold=p=>p.i===0,prize=()=>arms0[Math.floor(hash(seed,99,Math.floor(t/40))*arms0.length)],what=p=>gold(p)?prize():usual(p),free=p=>p.back<=t;

  /* is there nothing solid between two points? */
  const eyeOf=f=>foot?EYES[f.low|0]:1;function sight(a,b,eye=eyeOf(a),to=eyeOf(b)){const dx=b.x-a.x,dy=b.y+to-a.y-eye,dz=b.z-a.z,L=dx*dx+dz*dz+(air||mix?dy*dy:0)||1;
    for(const o of W.solid){const k=clamp(((o.x-a.x)*dx+(o.z-a.z)*dz+(o.t==='s'?(o.y-a.y)*dy:0))/L,0,1),px=a.x+dx*k-o.x,pz=a.z+dz*k-o.z,py=a.y+eye+dy*k;if(o.t!=='b'&&(py>o.top||py<o.low))continue;
      if(o.t==='s'){if(px*px+pz*pz+(a.y+dy*k-o.y)**2<o.r*o.r*.8)return false}
      else if(o.t==='c'){if(px*px+pz*pz<o.r*o.r*.85)return false}
      else if(px*px+pz*pz<o.r*o.r){ // where the line is inside the box, seen from above, and whether it is below its top there
        const ux=a.x-o.x,uz=a.z-o.z,u=ux*o.c-uz*o.s,v=ux*o.s+uz*o.c,du=dx*o.c-dz*o.s,dv=dx*o.s+dz*o.c;let q0=0,q1=1;for(const [w,d,h] of[[u,du,o.hx],[v,dv,o.hz]]){if(Math.abs(d)<1e-6){if(Math.abs(w)>h)q1=-1;continue}const e=(-h-w)/d,g=(h-w)/d;q0=Math.max(q0,Math.min(e,g));q1=Math.min(q1,Math.max(e,g))}
        if(q1>q0&&a.y+eye+Math.min(dy*q0,dy*q1)<o.top)return false}}
    if(!air&&!sea&&!FLAT.includes(kind))for(let i=1;i<10;i++){const q=i/10;if(landAt(a.x+dx*q,a.z+dz*q,kind)>a.y+(foot?eye+.1:1.6)+dy*q)return false}return true}
  /* pushes something out of what is solid; gives back the direction it was pushed, or null */
  function solid(p,rad){let hit=null;for(const o of W.solid){if(p.y>o.top-.4||p.y+1<o.low)continue;const dx=p.x-o.x,dz=p.z-o.z;
      if(o.t==='s'){const dy=p.y-o.y,d=Math.hypot(dx,dy,dz)||.01,g=o.r+rad-d;if(g>0){p.x+=dx/d*g;p.y+=dy/d*g;p.z+=dz/d*g;hit={x:dx/d,y:dy/d,z:dz/d}}}
      else if(o.t==='c'){const d=Math.hypot(dx,dz)||.01,g=o.r+rad-d;if(g>0){p.x+=dx/d*g;p.z+=dz/d*g;hit={x:dx/d,y:0,z:dz/d}}}
      else{if(dx*dx+dz*dz>(o.r+rad)**2)continue;const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c,gu=o.hx+rad-Math.abs(u),gv=o.hz+rad-Math.abs(v);if(gu>0&&gv>0){let nu=0,nv=0;if(gu<gv)nu=Math.sign(u)||1;else nv=Math.sign(v)||1;const nx=nu*o.c+nv*o.s,nz=-nu*o.s+nv*o.c,g=gu<gv?gu:gv;p.x+=nx*g;p.z+=nz*g;hit={x:nx,y:0,z:nz}}}}
    return hit}

  /* ---------- the two teams ---------- */
  const homes=STANDS[kind].map(([x,y,z])=>({x,y:air?y:0,z})),ZR=ZONES[kind],zone={x:ZR[0],y:ZR[1],z:ZR[2],r:ZR[3],who:-1},score=[0,0],flags=[];if(!air)for(const h of homes)h.y=sea||mix?0:landAt(h.x,h.z,kind);
  if(task==='flag')for(const i of[0,1])flags.push({team:i,...homes[i],by:'',home:true,at:-9,lost:0});
  const foes=(f,o)=>o!==f&&(f.team<0||o.team!==f.team);
  const dist3=(a,b)=>Math.hypot(a.x-b.x,sea?0:(a.y-b.y)*(foot||air?1:.5),a.z-b.z),
    /* a flag on the water can be reached from the bank, from a boat and by a plane that comes down low */
    by=(f,q,r,m)=>mix?Math.hypot(f.x-q.x,f.z-q.z)<m&&Math.abs(f.y-q.y)<24:dist3(f,q)<r;
  function home(q,by=''){Object.assign(q,homes[q.team],{by:'',home:true,at:t});fx('flag',{what:'back',team:q.team,f:all.get(by)})}
  function drop(q,x,y,z){Object.assign(q,{by:'',home:false,at:t,lost:t,x,y:air?clamp(y,14,80):base(x,z),z});fx('flag',{what:'drop',team:q.team})}
  function grab(q,f){q.by=f.id;q.home=false;q.at=t;fx('flag',{what:'take',team:q.team,f})}
  function bring(q,f){f.caps++;score[f.team]++;Object.assign(q,homes[q.team],{by:'',home:true,at:t});fx('flag',{what:'score',team:q.team,f})}
  const lose=f=>{for(const q of flags)if(q.by===f.id){out(['l',q.team,+f.x.toFixed(1),+f.y.toFixed(1),+f.z.toFixed(1),f.id]);drop(q,f.x,f.y,f.z)}};
  let told=0;
  function mission(dt){
    for(const q of flags){const c=q.by&&all.get(q.by);if(q.by){if(c&&!(c.dead>0)){q.x=c.x;q.y=c.y;q.z=c.z}else if(host()&&t-q.at>2.5)drop(q,q.x,q.y,q.z)}else if(!q.home&&host()&&t-q.lost>22){out(['r',q.team,'']);home(q)}
      for(const f of all.values()){if(!owns(f)||f.core||f.dead>0||f.down>0||f.safe>1.5)continue;
        if(q.by===f.id){if(by(f,homes[f.team],air?20:foot?3.2:7,19)){out(['c',q.team,f.id]);bring(q,f)}continue}
        if(q.by||!by(f,q,air?14:foot?1.8:4.5,17))continue;if(f.team!==q.team){out(['k',q.team,f.id]);grab(q,f)}else if(!q.home){out(['r',q.team,f.id]);home(q,f.id)}}}
    if(task==='zone'){const n=[0,0];for(const f of all.values())if(!(f.dead>0)&&!(f.down>0)&&(air?dist3(f,zone):Math.hypot(f.x-zone.x,f.z-zone.z))<zone.r)n[f.team]++;zone.who=n[0]&&!n[1]?0:n[1]&&!n[0]?1:-1;zone.both=n[0]>0&&n[1]>0;if(zone.who>=0)score[zone.who]=Math.min(LIMIT.zone,score[zone.who]+dt)}
    if(host()&&t-told>1){told=t;for(const i of[0,1]){const q=flags[i];out(q?['g',i,score[i],q.by||(q.home?'':'-'),+q.x.toFixed(1),+q.y.toFixed(1),+q.z.toFixed(1)]:['g',i,Math.round(score[i]*10)/10])}}}

  const limit=limit0||(task==='boss'?1:limitOf(task,kind));const P={kind,air,sea,foot,mix,up,wet,bad,task,limit,teams,homes,zone,score,flags,floor,edge,all,shots,mines,parts,gold,pads,solids:W.solid,ramps:W.ramps,ground,sight,what,clear:(x,z,r)=>clear(x,z,r),free,get t(){return t},set t(v){t=v},
    /* the team that has won, or -1; lead: who is in front when the time is up */
    get won(){if(!teams)return-1;if(task==='boss')return all.get(CHIEF)?.deaths>0?1-all.get(CHIEF).team:-1;if(task==='base'){for(const i of[0,1])if(all.get('c'+i)?.dead>0)return 1-i;return-1}return score[0]>=limit?0:score[1]>=limit?1:-1},
    get lead(){if(task==='boss')return all.get(CHIEF)?.team??-1;const s=task==='base'?[0,1].map(i=>all.get('c'+i)?.hp||0):score;return s[0]>s[1]?0:s[1]>s[0]?1:-1}};
  /* o: id, name, bot, car, paint, spec {v,h,hp,n} */
  P.add=o=>{const f={team:-1,caps:0,down:0,help:0,scope:false,low:0,slide1:0,slide:0,x:0,y:0,z:0,a:0,p:0,l:0,v:0,vx:0,vy:0,vz:0,hp:100,max:100,shield:0,safe:0,jam:0,nos:1,boost:false,arm:'',lvl:1,ammo:0,up:parts0(),load:0,gun:0,fire:'',dead:0,kills:0,deaths:0,by:'',byT:-99,bump:0,floor:true,spec:{v:1,h:1,hp:0,n:1},ctl:{face:null,jump:false,low:0,trigger:null,steer:0,gas:0,climb:0,dir:null,boost:false,use:false},...o};f.hp=f.max=life(f);all.set(f.id,f);if(owns(f)||f.core)place(f);return f};
  const life=f=>f.chief?f.chief.hp:f.core?CORE*(foot?1.7:2.2):100+12*(f.spec.hp||0)+20*f.up.plate;P.life=life;
  /* what somebody has from the start and gets back some time after it is used up */
  const own=f=>f.chief?{arm:f.chief.arm,n:ARMS[f.chief.arm].n,wait:6}:ARMS[f.kit]?{arm:f.kit,n:ARMS[f.kit].n,wait:20}:GUNS[f.car]?.arm?{...GUNS[f.car],wait:7}:null;
  P.drop=id=>{const f=all.get(id);if(f&&host())lose(f);all.delete(id)};
  /* a free spot on foot: not inside anything */
  const clear=(x,z,r=1)=>!W.solid.some(o=>mix&&o.low>12?false:o.t==='c'?Math.hypot(x-o.x,z-o.z)<o.r+r:Math.abs((x-o.x)*o.c-(z-o.z)*o.s)<o.hx+r&&Math.abs((x-o.x)*o.s+(z-o.z)*o.c)<o.hz+r)&&Math.hypot(x,z)<edge-3&&(kind!=='tlv'||Math.abs(x)<44);
  /* the mixed arena: a place on one's own ground */
  function spotMix(f){if(f.core)return{...homes[f.team]};const k=up(f)?'air':wet(f)?'sea':'land';let best=null,far=-1e9;for(let i=0;i<40;i++){const q=dice()*2*PI,r=k==='air'?rnd(100,150):k==='sea'?rnd(98,150):rnd(16,78),p={x:Math.cos(q)*r,z:Math.sin(q)*r,y:k==='air'?rnd(34,54):0};if(f.team>=0)p.x=Math.abs(p.x)*(f.team?-1:1);
      let d=70;for(const o of all.values())if(o!==f&&!(o.dead>0))d=Math.min(d,Math.hypot(o.x-p.x,o.z-p.z)*(foes(f,o)?1:3));d+=dice()*10;if(k==='land'?landAt(p.x,p.z,kind)<1.6||!clear(p.x,p.z,3):k==='sea'?landAt(p.x,p.z,kind)>-3||!clear(p.x,p.z,4):W.solid.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<o.r+8&&p.y<o.top+6))d-=400;if(k!=='air'&&W.ramps.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<14))d-=100;if(d>far){far=d;best=p}}return best}
  function spot(f){if(mix)return spotMix(f);
    if(f.core){const h=homes[f.team],e=Math.sign(h.z);if(foot)return{...h};return{x:h.x,y:h.y,z:h.z+e*(air?6:7.2)}}
    let best=null,far=-1e9;for(let i=0;i<(foot?24:12);i++){let p;if(teams){const [hx,hy,hz]=HOMES[kind][f.team],h={x:hx,y:hy,z:hz},q=dice()*2*PI,r=(air?26:foot?9:15)*(.45+.55*dice());p={x:h.x+Math.cos(q)*r,z:h.z+Math.sin(q)*r*.7,y:h.y}}else{const q=dice()*2*PI,r=edge*Math.sqrt(dice())*.85;p={x:clamp(Math.cos(q)*r,kind==='tlv'?-42:-1e3,kind==='tlv'?42:1e3),z:Math.sin(q)*r,y:0}}
      let d=60;for(const o of all.values())if(o!==f&&!(o.dead>0))d=Math.min(d,Math.hypot(o.x-p.x,o.z-p.z)*(foes(f,o)?1:3));d=Math.min(d,teams?6:60)+dice();if(foot?!clear(p.x,p.z):W.solid.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<o.r+4&&(!air||Math.abs((o.y??0)-p.y)<o.r+6)))d-=200;if(d>far){far=d;best=p}}
    return best}
  function place(f){if(foot||mix||teams||f.core){const p=spot(f);Object.assign(f,p,{a:Math.atan2(p.x,p.z),p:0,l:0,vx:0,vy:0,vz:0,v:up(f)&&!f.core?40:0,hp:f.max,drone:0,shield:0,safe:f.core?0:2.5,jam:0,nos:1,arm:'',lvl:1,ammo:0,load:0,dead:0,down:0,help:0,low:0,slide1:0,fire:'',floor:true,brain:null});const g=own(f);if(foot&&g?.arm){f.arm=g.arm;f.ammo=g.n}f.dry=null;if(!up(f)){f.y=99;f.y=foot?floor(f.x,f.z,f.core?1:base(f.x,f.z)+.6):ground(f.x,f.z,f)}return}let best=null,far=-1;for(let i=0;i<10;i++){const q=i/10*2*PI+.3+seed%7,r=edge*(i%2?.8:.66),p={x:Math.cos(q)*r,z:Math.sin(q)*r,y:air?45:0};let d=1e9;for(const o of all.values())if(o!==f&&!(o.dead>0))d=Math.min(d,Math.hypot(o.x-p.x,o.z-p.z));d=Math.min(d,140)+dice()*12;for(const o of W.solid)if(Math.hypot(o.x-p.x,o.z-p.z)<o.r+7)d-=200;if(d>far){far=d;best=p}}
    Object.assign(f,best,{a:Math.atan2(best.x,best.z),p:0,l:0,vx:0,vy:0,vz:0,v:air?40:0,hp:f.max,shield:0,safe:2.5,jam:0,nos:1,arm:'',lvl:1,ammo:0,load:0,dead:0,fire:'',floor:true,brain:null});if(!air)f.y=ground(f.x,f.z)}

  /* ---------- driving ---------- */
  const TOP={land:33,sea:32,air:47},TURN={land:2.15,sea:1.95,air:1.3};
  /* the line between land and water stops a car or a boat like a wall that one slides along; whoever flies over it and comes down on the
     wrong side is put back where they last were, and it hurts */
  function shore(f,ox,oz){if(!mix)return;if(!f.floor&&(f.y>3.4||bad(f,ox,oz)))return;if(!bad(f,f.x,f.z)){if(f.floor)f.dry={x:f.x,z:f.z};return}
    const v=Math.hypot(f.vx,f.vz);if(!bad(f,f.x,oz)){f.z=oz;f.vz*=-.25}else if(!bad(f,ox,f.z)){f.x=ox;f.vx*=-.25}else{if(bad(f,ox,oz)&&f.dry){ox=f.dry.x;oz=f.dry.z}f.x=ox;f.z=oz;f.vx*=-.3;f.vz*=-.3}if(f.bump<=0&&v>9){f.bump=.6;fx('bump',{f,k:v/60})}}
  function splash(f){fx('splash',{f});const p=f.dry||spotMix(f);hurt(f,12,recent(f),'crash');if(f.dead>0)return;f.y=99;Object.assign(f,{x:p.x,z:p.z,vx:0,vy:0,vz:0,v:0,w:0,p:0,l:0,floor:true});f.y=ground(f.x,f.z,f);f.safe=Math.max(f.safe,.8)}
  function drive(f,dt){
    const c=f.ctl,jam=f.jam>0;let steer=c.steer,gas=c.gas;if(c.dir!==null){const d=turnTo(f.a,c.dir);steer=clamp(d*2.4,-1,1)}if(jam){gas*=.35;steer*=.5}
    f.boost=c.boost&&!jam&&f.nos>(f.boost?0:.15)&&gas>=0;f.nos=clamp(f.nos+(f.boost?-.34:.075*f.spec.n*(1+.3*f.up.engine))*dt,0,1);
    const air=up(f),sea=wet(f),M=air?'air':sea?'sea':'land',top=TOP[M]*f.spec.v*(1+.055*f.up.engine)*(f.boost?1.48:1),turn=TURN[M]*(.75+.25*f.spec.h);
    if(air){
      f.v=damp(f.v,f.boost?top:gas<0?top*.62:top,f.boost?1.6:1,dt);f.w=damp(f.w||0,steer*turn,4,dt);f.a+=f.w*dt;f.p=damp(f.p,clamp(c.climb,-1,1)*.62,3.2,dt);f.l=damp(f.l,-f.w/turn*-1,4,dt);
      const k=Math.cos(f.p);f.vx=damp(f.vx,-Math.sin(f.a)*f.v*k,6,dt);f.vz=damp(f.vz,-Math.cos(f.a)*f.v*k,6,dt);f.vy=damp(f.vy,Math.sin(f.p)*f.v,6,dt);f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;
      const low=mix?ground(f.x,f.z)+7:11;if(f.y<low){f.y=low;f.vy=Math.max(0,f.vy);f.p=Math.max(f.p,0)}if(f.y>88){f.y=88;f.vy=Math.min(0,f.vy);f.p=Math.min(f.p,0)}
      const r=Math.hypot(f.x,f.z);if(r>edge){const d=turnTo(f.a,Math.atan2(f.x,f.z));f.a+=clamp(d,-1,1)*3.2*dt;if(r>edge+16){f.x*=(edge+16)/r;f.z*=(edge+16)/r}}
      const h=solid(f,1.6);if(h){const into=-(f.vx*h.x+f.vy*h.y+f.vz*h.z);if(into>0){f.vx+=h.x*into*1.7;f.vy+=h.y*into*1.7;f.vz+=h.z*into*1.7;f.a=Math.atan2(-f.vx,-f.vz);f.p=clamp(Math.asin(clamp(f.vy/(Math.hypot(f.vx,f.vy,f.vz)||1),-1,1)),-.6,.6);if(f.bump<=0){f.bump=.8;fx('bump',{f,k:1});hurt(f,clamp(into*.5,4,18),recent(f),'crash')}}}
      return}
    const sin=Math.sin(f.a),cos=Math.cos(f.a);let vf=-f.vx*sin-f.vz*cos,vs=f.vx*cos-f.vz*sin;
    if(f.floor){const want=gas>=0?gas*top:gas*13;vf+=clamp(want-vf,-(gas<0&&vf>0||gas===0?gas===0?9:34:20)*dt,(vf<0?34:f.boost?34:21)*dt);vs*=Math.exp(-(sea?1.9:c.boost?4:5.2)*f.spec.h*dt);
      f.w=damp(f.w||0,steer*turn*clamp(Math.abs(vf)/9,0,1)*(vf<-.5&&c.dir===null?-1:1)*(1-.25*clamp(vf/50,0,1)),sea?4.5:9,dt)}else f.w=(f.w||0)*Math.exp(-1.4*dt);
    f.a+=f.w*dt;const s2=Math.sin(f.a),c2=Math.cos(f.a);if(f.floor){f.vx=-s2*vf+c2*vs;f.vz=-c2*vf-s2*vs}f.slide=vs;
    const ox=f.x,oz=f.z,oy=f.y;f.x+=f.vx*dt;f.z+=f.vz*dt;
    /* too steep to drive up: it stops you like a wall */
    if(!sea){const d=Math.hypot(f.x-ox,f.z-oz);if(d>.01){const g=ground(ox+(f.x-ox)/d*1.4,oz+(f.z-oz)/d*1.4,f);if(g-f.y>1.75&&g-ground(ox,oz,f)>1.6){const v=Math.hypot(f.vx,f.vz);f.x=ox;f.z=oz;f.vx*=-.3;f.vz*=-.3;if(f.bump<=0&&v>8){f.bump=.5;fx('bump',{f,k:v/40})}}}}
    const h=solid(f,1.35);if(h){const into=-(f.vx*h.x+f.vz*h.z);if(into>0){f.vx+=h.x*into*1.35;f.vz+=h.z*into*1.35;if(f.bump<=0&&into>7){f.bump=.5;fx('bump',{f,k:into/40})}}}
    const r=Math.hypot(f.x,f.z);if(r>edge){const nx=f.x/r,nz=f.z/r,o=f.vx*nx+f.vz*nz;f.x=nx*edge;f.z=nz*edge;if(o>0){f.vx-=nx*o*1.4;f.vz-=nz*o*1.4;if(o>10&&f.bump<=0){f.bump=.5;fx('bump',{f,k:o/40})}}}
    shore(f,ox,oz);const g=ground(f.x,f.z,f);f.vy-=26*dt;f.y+=f.vy*dt;if(f.y<=g){const fell=-f.vy;f.vy=clamp((g-oy)/dt,-22,15);f.y=g;if(!f.floor&&fell>7)fx('land',{f,k:fell/20});f.floor=true}else if(f.y-g>.35){if(f.floor&&f.vy>5)fx('jump',{f});f.floor=false}
    if(mix&&!f.floor&&bad(f,f.x,f.z)&&f.y<(sea?landAt(f.x,f.z,kind)+.3:.4)){splash(f);return}
    if(f.floor){const e=1.5,a=ground(f.x-s2*e,f.z-c2*e,f),b=ground(f.x+s2*e,f.z+c2*e,f),l=ground(f.x-c2,f.z+s2,f),q=ground(f.x+c2,f.z-s2,f),cap=.75;f.p=damp(f.p,clamp(Math.atan2(a-b,2*e),-cap,cap)+(sea?.05+vf*.0016:0),12,dt);f.l=damp(f.l,clamp(Math.atan2(q-l,2),-cap,cap)+(sea?f.w*.28:-f.w*.03),10,dt)}
    else{f.p=damp(f.p,clamp(f.vy*.028,-.4,.4),3,dt);f.l=damp(f.l,0,2,dt)}
    f.v=-f.vx*s2-f.vz*c2}
  /* ---------- on foot ---------- */
  const hurtBad=f=>f.hp<f.max*.35;P.hurtBad=hurtBad;
  function walk(f,dt){
    const c=f.ctl,down=f.down>0;if(f.slide1>0){f.slide1-=dt;if(f.slide1<=0||!f.floor)f.slide1=0}else if(c.low&&!f.low&&f.boost&&f.floor&&f.v>7&&!down){f.slide1=.75;fx('slide',{f})}f.low=down?2:f.slide1>0?1:c.jump||c.boost&&c.gas>.3?0:c.low;if(f.floor===false)f.low=0;
    const run=c.boost&&!f.low&&!down&&!f.scope&&c.gas>.3&&f.nos>(f.boost?0:.2);f.boost=run;f.nos=clamp(f.nos+(run?-.2:.13)*dt,0,1);
    const v=6.4*f.spec.v*(1+.06*f.up.engine)*(f.slide1>0?1.25+f.slide1:run?1.5:[1,.52,.26][f.low])*(down?.75:hurtBad(f)?.74:1)*(f.scope?.35:1)*(f.jam>0?.5:1)*(flags.some(q=>q.by===f.id)?.94:1),g=clamp(c.gas,0,1),on=c.dir!==null&&g>0,k=1-Math.exp(-(f.floor?11:2)*dt);
    f.vx+=((on?-Math.sin(c.dir)*v*g:0)-f.vx)*k;f.vz+=((on?-Math.cos(c.dir)*v*g:0)-f.vz)*k;
    if(c.face!==null){f.a+=clamp(turnTo(f.a,c.face),-7*dt,7*dt);f.p=damp(f.p,c.climb,9,dt)}
    if(c.jump&&f.floor&&!down&&(c.low||0)<2){f.vy=8.4;f.floor=false;fx('jump',{f})}
    /* one direction at a time, so that you slide along what stops you */
    const up=.62;let x=f.x+f.vx*dt;if(floor(x,f.z,f.y+.2)-f.y>up||ground(x,f.z)-f.y>up){f.vx=0;x=f.x}f.x=x;let z=f.z+f.vz*dt;if(floor(f.x,z,f.y+.2)-f.y>up||ground(f.x,z)-f.y>up){f.vz=0;z=f.z}f.z=z;
    f.wall=!!solid(f,.42);const r=Math.hypot(f.x,f.z);if(r>edge-1){f.x*=(edge-1)/r;f.z*=(edge-1)/r}if(kind==='tlv')f.x=clamp(f.x,-46,46);
    f.vy-=23*dt;f.y+=f.vy*dt;const h=floor(f.x,f.z,f.y+.3);if(f.y<=h+(f.floor&&f.vy<=0?.35:0)){if(!f.floor&&f.vy<-7)fx('land',{f,k:-f.vy/20});f.y=h;f.vy=0;f.floor=true}else f.floor=false;
    f.v=Math.hypot(f.vx,f.vz);if(f.v>.4)f.l=Math.atan2(-f.vx,-f.vz)}
  /* badly hit in a team: lying on the ground until somebody of the team helps, or until it is over */
  function lie(f,dt){let mate=null;for(const o of all.values())if(o!==f&&o.team===f.team&&!o.core&&!(o.dead>0)&&!(o.down>0)&&Math.hypot(o.x-f.x,o.y-f.y,o.z-f.z)<2.6&&(!mate||o.car==='medic'))mate=o;f.down-=dt;f.help=clamp(f.help+(mate?dt*(mate.car==='medic'?2.2:1):-dt*2),0,2.2);
    if(f.help>=2.2){f.down=0;f.help=0;f.hp=f.max*.5;f.safe=1;fx('up',{f,by:mate})}else if(f.down<=0){f.down=0;end(f,f.downBy)}}
  const recent=f=>t-f.byT<6?f.by:'';

  /* ---------- damage ---------- */
  function hurt(f,dmg,by,kindOf){if(f.dead>0||f.safe>0)return;if(f.chief){if(all.get(by)?.bot)dmg*=.3;if(kindOf==='head')dmg*=.7}if(f.shield>0)dmg*=foot?.3:.12;if(mix&&all.has(by)){/* a plane is hard to catch and a car has nowhere to dive to */const a=up(f),b=up(all.get(by));if(a!==b&&!f.core)dmg*=a?1.3:wet(f)?.85:.7}if(by&&by!==f.id){f.by=by;f.byT=t}f.hp-=dmg;f.hurtT=t;if(f.chief)rage(f);fx('hurt',{f,dmg,by,kind:kindOf});if(f.hp>0)return;
    if(foot&&teams&&!f.core&&!f.chief&&!(f.down>0)&&kindOf!=='head'){f.down=DOWN;f.help=0;f.hp=40;f.downBy=by&&by!==f.id?by:recent(f);f.fire='';f.scope=false;lose(f);fx('down',{f,by:f.downBy});return}
    end(f,f.down>0&&f.downBy||by)}
  /* the commander: each time he has lost a third he puts up a shield and calls for bombs */
  function rage(f){const n=f.hp<=0?f.rage|0:Math.floor(3-3*f.hp/f.max);if(n<=(f.rage|0))return;f.rage=n;f.shield=4;fx('rage',{f});if(owns(f))P.use(f,true,undefined,'strike',undefined,1,true)}
  function end(f,by){
    f.hp=0;f.down=0;f.scope=false;if(f.core){f.dead=1e9;f.fire='';out(['d',f.id,by]);fell(f,by);return}lose(f);f.dead=teams&&foot?task==='base'?6:4:3;f.deaths++;f.fire='';f.boost=false;f.vy=up(f)?4:foot?2:9.5;const who=by&&by!==f.id?by:recent(f);out(['d',f.id,who]);fell(f,who);
    {const k=PARTS[Math.floor(dice()*3)],id=f.id+'p'+seq++;leave(id,f.x,f.y+(up(f)?0:1.3),f.z,k);out(['o',id,+f.x.toFixed(1),+f.y.toFixed(1),+f.z.toFixed(1),k])}
    const best=PARTS.reduce((a,b)=>f.up[b]>f.up[a]?b:a);if(f.up[best])f.up[best]--;f.max=life(f)}
  function leave(id,x,y,z,k){if(parts.size<30)parts.set(id,{id,x,y,z,k,t:PART_LIFE,part:true})}
  function fell(f,who){const k=all.get(who);if(k&&owns(k)&&!f.core)k.kills++;if(k&&task==='team'&&foes(k,f))score[k.team]++;if(f.core)f.dead=1e9;fx('dead',{f,by:who})}
  /* one of ours hit somebody */
  function hit(f,o,dmg,k,jam=0){if(o.dead>0||o.safe>0||!foes(f,o))return;fx('hit',{f:o,by:f.id,kind:k,dmg});if(owns(o)){hurt(o,dmg,f.id,k);if(jam&&!(o.shield>0))o.jam=Math.max(o.jam,jam)}else out(['h',o.id,Math.round(dmg*10)/10,k,f.id,jam])}
  function blast(f,x,y,z,r,dmg,k,not){for(const o of all.values()){if(!foes(f,o)||o===not||o.dead>0)continue;const d=Math.hypot(o.x-x,o.y-y,o.z-z);if(d<r+1.5)hit(f,o,dmg*(1-.6*d/(r+1.5)),k)}}

  /* ---------- weapons ---------- */
  const front=(f,o)=>{const dx=o.x-f.x,dy=o.y-f.y,dz=o.z-f.z,d=Math.hypot(dx,dy,dz)||.01,air=up(f),k=air?Math.cos(f.p):1;return{d,cos:(-Math.sin(f.a)*k*dx-Math.cos(f.a)*k*dz+(air?Math.sin(f.p)*dy:0))/(air?d:Math.hypot(dx,dz)||.01)}};
  function aim(f,cone,reach){let best=null,s=1e9;for(const o of all.values()){if(!foes(f,o)||o.dead>0||o.safe>0)continue;const {d,cos}=front(f,o);if(d>reach||cos<cone&&d>(foot?1.6:4))continue;const w=d*(2.2-cos)+(o.down>0?45:o.core?30:0);if(w<s&&sight(f,o)){s=w;best=o}}return best}
  function gun(f,dt){f.look=(f.look||0)-dt;const G=foot?GUNS[f.car]||GUNS.ranger:null,air=up(f),far=G?G.reach:air?125:mix?85:62,rate=G?G.rate:.1;if(f.ctl.trigger===false&&!f.bot)f.fire='';if(f.look<=0){f.look=.14;f.fire=f.ctl.trigger===false&&!f.bot?'':f.safe>0&&!foot||f.jam>0||f.down>0||f.scope||foot&&f.boost?'':aim(f,air?.972:foot?.965:.955,far)?.id||''}if(!f.fire)return;const o=all.get(f.fire);if(!o||o.dead>0){f.fire='';return}
    f.gun-=dt;while(f.gun<=0){f.gun+=rate;const d=Math.hypot(o.x-f.x,o.y-f.y,o.z-f.z),k=(G?G.hit*(f.chief?.5:f.bot?teams&&f.team===1?aim0:.4:1)*(1-.3*clamp((o.v||0)/9,0,1))*[1,1.12,1.25][f.low|0]*(o.core?1.4:[1,.85,.68][o.low|0]):f.bot?.5:.8)*(1-.5*d/far);fx('shot',{f,o});if(dice()<k)f.sum=(f.sum||0)+(G?G.dmg:2.3)*(1+.22*f.up.power)}
    f.tell=(f.tell||0)-dt;if(f.sum&&f.tell<=0){f.tell=.2;hit(f,o,f.sum,'gun');f.sum=0}}
  const SH=foot?THROWN:SHOTS,ahead=foot?.9:2.4;function shoot(k,f,to,own,a=f.a,p=f.p,dmg=SH[k].dmg){const s=SH[k],id=f.id+'-'+seq++,air=up(f);shots.push({id,k,own,from:f.id,to,x:f.x-Math.sin(a)*ahead,y:f.y+(air?-.3:foot?1.45:1.2),z:f.z-Math.cos(a)*ahead,a,p,v:s.v*(air?1.85:1),t:s.life,s,dmg})}
  /* fires the weapon that was picked up; own: by us, or only the picture of somebody else's */
  P.use=(f,own=true,to0,k=f.arm,at,lvl=f.lvl,extra)=>{
    if(own&&!extra){if(!k||f.load>0||f.dead>0||f.jam>0||f.down>0)return false;f.load=ARMS[k].cool}
    const air=up(f),m=BETTER[lvl-1]*(1+.15*f.up.power),wide=(n,by)=>Array.from({length:n},(_,i)=>(i-(n-1)/2)*by),g=at||f;let to=to0??(k==='minigun'?aim(f,foot?.94:.93,(foot?55:75)*(air?2:1))?.id||'':['missile','swarm','plasma','frost','flak','strike'].includes(k)?aim(f,.5,air?170:110)?.id||'':['laser'].includes(k)?aim(f,air?.96:.94,air?190:foot?90:130)?.id||'':k==='sniper'&&!f.scope?aim(f,.985,130)?.id||'':'');fx('use',{f,k,to,lvl});
    const flat=air?g.p:sea?0:null,o=all.get(to),pitch=flat??(o?Math.atan2(o.y-f.y,Math.hypot(o.x-f.x,o.z-f.z)):clamp(f.p,foot?-.8:-.3,foot?.8:.3));
    if(k==='missile'||k==='plasma'||k==='frost'||k==='flak')for(const q of wide(lvl,.24))shoot(k,f,to,own,g.a+q,pitch,SH[k].dmg*m*[1,.65,.55][lvl-1]);
    if(k==='shell')shoot(k,f,to,own,g.a,pitch,SH[k].dmg*m);
    if(k==='grenade')for(const q of wide(lvl,.16))shoot(k,f,to,own,g.a+q,f.bot&&o?.5*Math.asin(clamp(SH[k].g*Math.hypot(o.x-f.x,o.z-f.z)/SH[k].v**2,0,.95))-.03:clamp(f.p+.22,-.6,1.1),SH[k].dmg*m);
    /* bombs from the sky, one after the other, around the target or 35 metres ahead */
    if(k==='strike'){const x=o?o.x+(o.vx||0)*.8:g.x-Math.sin(g.a)*35,z=o?o.z+(o.vz||0)*.8:g.z-Math.cos(g.a)*35,y=ground(x,z);fx('mark',{x,y,z,r:foot?6:13});for(let i=0;i<5+2*lvl;i++){shoot(k,f,'',own,0,-PI/2,SH[k].dmg*m);const q=i*2.4,r=Math.sqrt(i)*(foot?2:4.4);Object.assign(shots[shots.length-1],{x:x+Math.cos(q)*r,z:z+Math.sin(q)*r,y:y+46+i*(foot?7:9)})}}
    if(k==='drone')f.drone=10+4*lvl;
    if(k==='shotgun')fx('spread',{f});
    if(k==='minigun'){if(own){if(o){fx('shot',{f,o});f.burst=(f.burst||0)+1;if(f.burst%3===0&&dice()<(f.bot?.6:.85)*(1-.4*clamp(Math.hypot(o.x-f.x,o.z-f.z)/75,0,1)))hit(f,o,(foot?19:9)*m,k)}else fx('blank',{f})}else for(let i=0;i<3;i++)if(o)fx('shot',{f,o})}
    if(k==='swarm')wide(4+2*lvl,.2).forEach((q,i)=>shoot('swarm',f,to,own,g.a+q,pitch+(air?(i%2?.2:-.1):.12+.06*(i%2)),SH.swarm.dmg*m*[1,.85,.8][lvl-1]));
    if(k==='mine'&&own)for(const q of wide(lvl,4)){const id=f.id+'m'+seq++,B=foot?1:4.4,W1=foot?q*.4:q,x=f.x+Math.sin(f.a)*B+Math.cos(f.a)*W1,z=f.z+Math.cos(f.a)*B-Math.sin(f.a)*W1;{mines.set(id,{id,from:f.id,x,z,dmg:(foot?85:38)*(1+.15*f.up.power),fly:air,y:air?f.y:foot?floor(x,z,f.y+.3)+.2:ground(x,z,f)+.4,t:40,arm:.6});out(['m',id,+x.toFixed(1),+(air||foot||mix?mines.get(id).y:0).toFixed(1),+z.toFixed(1),f.id])}}
    if(own){
      if(k==='cover'){const x=g.x-Math.sin(g.a)*1.5,z=g.z-Math.cos(g.a)*1.5;if(own)wall(f.id+'w'+(seq++),x,floor(x,z,g.y+.3),z,g.a,true)}
      if(k==='sniper'){let o1=null,head=false;if(f.scope){[o1,head]=line(f)}else{o1=all.get(to);if(o1&&dice()>(f.bot?.62:.85)*(1-.25*clamp((o1.v||0)/9,0,1))*[1,.88,.72][o1.low|0])o1=null}fx('beam',{f,o:o1,k});if(o1)hit(f,o1,(head?170:f.scope?74:52)*m,head?'head':k);to=o1?.id||''}
      if(k==='laser'&&to){fx('beam',{f,o});hit(f,o,(foot?46:30)*m,k)}else if(k==='laser')fx('beam',{f,o:null});
      if(k==='flame'){fx('fire',{f});for(const o of all.values())if(foes(f,o)&&!(o.dead>0)){const q=front(f,o);if(q.d<(air?34:foot?11:17)*(.85+.15*lvl)&&q.cos>.86&&(!foot||sight(f,o)))hit(f,o,(foot?7:3.6)*m,k)}}
      if(k==='shotgun')for(const o of all.values())if(foes(f,o)&&!(o.dead>0)){const q=front(f,o),far=foot?17:air?60:26;if(q.d<far&&q.cos>(foot?.9:.86)&&sight(f,o))hit(f,o,(foot?95:30)*m*(1-.75*q.d/far),k)}
      if(k==='shock'){fx('ring',{f});for(const o of all.values())if(foes(f,o)&&!(o.dead>0)&&Math.hypot(o.x-f.x,o.y-f.y,o.z-f.z)<(air?46:foot?14:28)*(.85+.15*lvl))hit(f,o,16*m,k,2.6)}
      if(k!=='mine'&&(k!=='flame'||f.ammo%3===0)&&(k!=='minigun'||f.ammo%4===0))out(['f',f.id,k,to,lvl]);if(!extra&&--f.ammo<=0){f.arm='';f.ammo=0;f.lvl=1;f.scope=false;f.refill=undefined}}
    else{if(k==='laser'||k==='sniper')fx('beam',{f,o,k});if(k==='flame')fx('fire',{f});if(k==='shock')fx('ring',{f})}
    return true};
  /* a small helper that circles its owner and shoots at whoever is near */
  function buzz(f,dt){f.drone-=dt;if((f.dgun=(f.dgun||0)-dt)>0||f.dead>0||f.down>0)return;f.dgun=.3;let best=null,s=foot?28:up(f)?120:46;for(const o of all.values()){if(!foes(f,o)||o.dead>0||o.safe>0)continue;const d=Math.hypot(o.x-f.x,o.y-f.y,o.z-f.z);if(d<s&&sight(f,o)){s=d;best=o}}if(best){fx('zap',{f,o:best});if(owns(f))hit(f,best,foot?8:4.5,'drone')}}
  /* a steel wall that somebody has put up: it stands for half a minute */
  function wall(id,x,y,z,a,tell){const c=Math.cos(a),s=Math.sin(a),o={t:'b',x,z,hx:1.15,hz:.16,a,c,s,r:1.17,top:y+1.55,low:y-1,kind:'wall',id,y,t1:t+30};W.solid.push(o);if(tell)out(['w',id,+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),+a.toFixed(3)]);fx('wall',{x,y,z})}
  /* what a scoped shot meets: the body, or the head */
  function line(f){const c=Math.cos(f.p),dx=-Math.sin(f.a)*c,dy=Math.sin(f.p),dz=-Math.cos(f.a)*c,ex=f.x,ey=f.y+EYES[f.low|0]+.17,ez=f.z;let best=null,at=1e9,top=false;
    for(const o of all.values()){if(!foes(f,o)||o.dead>0||o.safe>0)continue;const k=(o.x-ex)*dx+(o.z-ez)*dz+(o.y+TALLS[o.low|0]/2-ey)*dy;if(k<0||k>260||k>at)continue;const px=ex+dx*k-o.x,py=ey+dy*k-o.y,pz=ez+dz*k-o.z,w=Math.hypot(px,pz),low=o.down>0?2:o.low|0,tall=o.core?3:TALLS[low],wide=o.core?2.4:low===2?.75:.5;if(w>wide+k*.0025||py<-.1||py>tall||!sight(f,o,EYES[f.low|0]+.17,py))continue;best=o;at=k;top=!o.core&&!(o.down>0)&&py>HEADS[low]&&w<.3+k*.0012}
    return[best,top]}P.line=line;
  function fly(dt){for(let i=shots.length-1;i>=0;i--){const b=shots[i],o=b.to&&all.get(b.to);b.t-=dt;
      if(o&&!(o.dead>0)&&b.s.turn){const dx=o.x-b.x,dz=o.z-b.z,dy=o.y+(up(o)?0:foot?1.1:.8)-b.y,k=b.s.turn*dt*(up(all.get(b.from)||b)?.8:1);b.a+=clamp(turnTo(b.a,Math.atan2(-dx,-dz)),-k,k);b.p+=clamp(Math.atan2(dy,Math.hypot(dx,dz))-b.p,-k*1.4,k*1.4)}
      if(b.s.g){const vy=Math.sin(b.p)*b.v-b.s.g*dt,h=Math.cos(b.p)*b.v;b.v=Math.hypot(vy,h);b.p=Math.atan2(vy,h)}const c=Math.cos(b.p);b.x-=Math.sin(b.a)*c*b.v*dt;b.z-=Math.cos(b.a)*c*b.v*dt;b.y+=Math.sin(b.p)*b.v*dt;fx('trail',b);let boom=b.t<=0,got=null;
      if(!boom)for(const f of all.values()){if(f.id===b.from||f.dead>0||all.get(b.from)&&!foes(all.get(b.from),f))continue;if(Math.hypot(f.x-b.x,f.y+(up(f)?0:.8)-b.y,f.z-b.z)<b.s.r+(up(f)?1.4:0)){got=f;boom=true;break}}
      if(!boom&&!air){const g=foot?floor(b.x,b.z,b.y):base(b.x,b.z);if(b.y<g+.2){if(b.s.g){b.y=g+.2;b.p=Math.abs(b.p)*.6;b.v*=.45}else if(b.s.turn&&b.t>.4&&g-b.y<1.2){b.y=g+.5;b.p=Math.max(b.p,.12)}else boom=true}}
      if(!boom)for(const w of W.solid)if(b.y<w.top&&b.y>w.low&&(w.t==='b'?Math.abs((b.x-w.x)*w.c-(b.z-w.z)*w.s)<w.hx&&Math.abs((b.x-w.x)*w.s+(b.z-w.z)*w.c)<w.hz:Math.hypot(b.x-w.x,b.z-w.z,w.t==='s'?b.y-w.y:0)<w.r)){boom=true;break}
      if(!boom)continue;shots.splice(i,1);fx('boom',{x:b.x,y:b.y,z:b.z,k:b.k,got});if(!b.own)continue;const f=all.get(b.from);if(!f)continue;if(got)hit(f,got,b.dmg,b.k,b.s.jam);if(b.s.blow)blast(f,b.x,b.y,b.z,b.s.blow,b.dmg*.7,b.k,got)}
    for(const m of mines.values()){m.t-=dt;m.arm-=dt;if(sea||mix&&!m.fly&&landAt(m.x,m.z,kind)<0)m.y=waveAt(m.x,m.z,t)+.2;const f=all.get(m.from);if(m.t<=0||!f){mines.delete(m.id);continue}if(m.arm>0||!owns(f))continue;
      for(const o of all.values())if(!(o.dead>0)&&foes(f,o)&&!o.core&&Math.hypot(o.x-m.x,o.y-m.y,o.z-m.z)<(m.fly?7:foot?1.8:3.1)){mines.delete(m.id);out(['x',m.id]);fx('boom',{x:m.x,y:m.y,z:m.z,k:'mine',got:o});hit(f,o,m.dmg||38,'mine');blast(f,m.x,m.y,m.z,foot?4:6,foot?40:18,'mine',o);break}}}

  /* ---------- crates ---------- */
  function collect(f){for(const p of pads){if(p.back>t)continue;const air=up(f),py=sea||p.on==='sea'?waveAt(p.x,p.z,t)+1:p.y;if(Math.hypot(f.x-p.x,f.z-p.z)>(air?9:foot?1.7:p.on==='gold'?5:3.4)||Math.abs(f.y-py)>(air||p.on==='gold'?9:foot?2.2:4))continue;const k=what(p),g=gold(p);p.back=t+(g?GOLD_BACK:PAD_BACK);out(['p',p.i,f.id]);give(f,k,g?3:1);fx('got',{f,p,k,g})}
    for(const p of parts.values()){const air=up(f);if(sea)p.y=waveAt(p.x,p.z,t)+1;if(Math.hypot(f.x-p.x,f.z-p.z)>(air?9:foot?1.8:3.6)||Math.abs(f.y-p.y)>(air?9:foot?2.4:4.5)||p.t>PART_LIFE-.7)continue;parts.delete(p.id);out(['t',p.id,f.id]);better(f,p.k);fx('got',{f,p,k:p.k})}}
  function better(f,k){if(f.up[k]<TOPS)f.up[k]++;const m=life(f);f.hp=Math.min(m,f.hp+(m-f.max)+(k==='plate'?15:8));f.max=m}
  function give(f,k,by=1){if(k==='repair')f.hp=Math.min(f.max,f.hp+50);else if(k==='shield')f.shield=8;else if(k==='turbo')f.nos=1;else if(f.arm===k){f.lvl=Math.min(3,f.lvl+by);f.ammo=Math.min(ARMS[k].n*3,f.ammo+ARMS[k].n)}else{f.arm=k;f.lvl=by;f.ammo=ARMS[k].n+(by>1?ARMS[k].n:0);f.load=.25}if(k==='turbo'){f.hp=Math.min(f.max,f.hp+12)}}
  P.give=give;P.better=better;P.hurt=hurt;P.place=place;

  /* two vehicles can't be in one place; whoever drives into the other does the damage */
  function touch(f){if(foot){for(const o of all.values()){if(o===f||o.dead>0||o.down>0||f.down>0||Math.abs(o.y-f.y)>1.7)continue;const dx=f.x-o.x,dz=f.z-o.z,d=Math.hypot(dx,dz),m=o.core?2.7:.75;if(d<m&&d>.001){const k=(m-d)/d*(o.core?1:.5);f.x+=dx*k;f.z+=dz*k}}return}
    for(const o of all.values()){if(o===f||o.dead>0)continue;const dx=f.x-o.x,dy=f.y-o.y,dz=f.z-o.z,d=Math.hypot(dx,dy,dz),air=up(f),min=o.core?(air?7:4.4):air||up(o)?4.6:3.1;if(d>min||d<.01)continue;const nx=dx/d,nz=dz/d,k=owns(o)&&!o.core?.5:1;f.x+=nx*(min-d)*k;f.z+=nz*(min-d)*k;if(air)f.y+=dy/d*(min-d)*k;
      const mine=-(f.vx*nx+f.vz*nz),his=(o.vx||0)*nx+(o.vz||0)*nz,close=mine+his;if(close>0){f.vx+=nx*close*.7;f.vz+=nz*close*.7}if(close>11&&f.bump<=0){f.bump=.7;fx('ram',{f,o,k:close/40});if(o.core)hit(f,o,12,'ram');else if(mine>his)hit(f,o,clamp(close*(f.boost?.8:.4),4,40),'ram');else if(air)hurt(f,8,o.id,'ram')}}}

  /* ---------- bots ---------- */
  /* what the mission asks of this bot: a place to go to, or somebody to go for. Some guard, most attack. */
  function wish(f,b){
    const role=b.role??=dice(),me=f.team,them=1-me;if(!teams)return null;
    if(task==='flag'){const own=flags[me],his=flags[them];if(his.by===f.id)return{go:homes[me],must:true};if(own.by&&(role<.5||Math.hypot(own.x-f.x,own.z-f.z)<40))return{foe:own.by};if(!own.by&&!own.home&&role<.75)return{go:own,must:true};if(role>.32&&!his.by)return{go:his,must:true};if(his.by)return{go:his,loose:true};return role<(foot?.12:.3)?{go:homes[me],loose:true}:null}
    if(task==='zone'&&role>.2){const q=(b.spin??=dice()*6.3),k=zone.r*.6*role;return{go:{x:zone.x+Math.cos(q)*k,y:zone.y,z:zone.z+Math.sin(q)*k},must:!f.inZone}}
    if(task==='boss'){const c=all.get(CHIEF);return!c||c===f||c.dead>0?null:role>(c.team===me?.6:.45)?{go:c,loose:true}:null}
    if(task==='base')return role>(foot?.2:.35)?{foe:'c'+them}:{go:homes[me],loose:true};
    return null}
  /* the way on foot: squares of two metres, the short way around walls */
  const G=mix?4:2,M=Math.ceil(edge*2/G)+2,at=i=>(i-(M-1)/2)*G,NAV=foot?(()=>{const g=new Uint8Array(M*M);for(let j=0;j<M;j++)for(let i=0;i<M;i++){const x=at(i),z=at(j);g[j*M+i]=clear(x,z,.75)&&!W.ramps.some(o=>Math.hypot(o.x-x,o.z-z)<6&&ground(x,z)-o.base>.7)?0:1}return g})():null,cell=v=>clamp(Math.round(v/G+(M-1)/2),0,M-1),cost=foot||mix?new Float32Array(M*M):null,from=foot||mix?new Int32Array(M*M):null;
  /* the same for cars on the island (over the bridges) and for boats around it, worked out when the first bot asks */
  const navs={},navOf=f=>{if(!mix)return NAV;const w=wet(f);return navs[w]??=(()=>{const g=new Uint8Array(M*M);for(let j=0;j<M;j++)for(let i=0;i<M;i++){const x=at(i),z=at(j),h=landAt(x,z,kind);g[j*M+i]=clear(x,z,w?3.4:2.4)&&!W.ramps.some(o=>!!o.float===w&&Math.hypot(o.x-x,o.z-z)<6.5)&&(w?h<-1.8:h>.9||deckAt(x,z,-1.2)!==null)?0:1}return g})()};
  function way(ax,az,bx,bz,NAV=navOf({})){
    const free=k=>!NAV[k],snap=(x,z)=>{const i=cell(x),j=cell(z);if(free(j*M+i))return j*M+i;let b=-1,s=1e9;for(let r=1;r<(mix?32:7)&&b<0;r++)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){if(u>-r&&u<r&&v>-r&&v<r)continue;const a=i+u,c=j+v;if(a<0||c<0||a>=M||c>=M||!free(c*M+a))continue;const d=u*u+v*v;if(d<s){s=d;b=c*M+a}}return b},S=snap(ax,az),E=snap(bx,bz);if(S<0||E<0||S===E)return[];
    cost.fill(1e9);const heap=[],ex=E%M,ez=E/M|0,h=k=>{const u=Math.abs(k%M-ex),v=Math.abs((k/M|0)-ez);return Math.max(u,v)+.41*Math.min(u,v)},push=(k,p)=>{let i=heap.push([p,k])-1;while(i){const q=i-1>>1;if(heap[q][0]<=heap[i][0])break;[heap[q],heap[i]]=[heap[i],heap[q]];i=q}},pop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=heap[i][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}return r[1]};
    cost[S]=0;from[S]=-1;push(S,h(S));let n=0;while(heap.length&&n++<8000){const k=pop();if(k===E)break;const i=k%M,j=k/M|0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){if(!u&&!v||i+u<0||j+v<0||i+u>=M||j+v>=M)continue;const q=(j+v)*M+i+u;if(NAV[q]||u&&v&&(NAV[j*M+i+u]||NAV[(j+v)*M+i]))continue;const c=cost[k]+(u&&v?1.41:1);if(c<cost[q]-.001){cost[q]=c;from[q]=k;push(q,c+h(q))}}}
    if(cost[E]>1e8)return[];const out=[];for(let k=E;k>=0&&out.length<300;k=from[k])out.push([at(k%M),at(k/M|0)]);return out.reverse()}P.way=way;
  const open=(f,p,NAV=navOf(f))=>{const d=Math.hypot(p[0]-f.x,p[1]-f.z),n=Math.ceil(d);for(let i=1;i<=n;i++)if(NAV[cell(f.z+(p[1]-f.z)*i/n)*M+cell(f.x+(p[0]-f.x)*i/n)])return false;return true};
  function march(f,dt){
    const b=f.brain??={think:0,path:[],plan:0,side:dice()<.5?-1:1,flip:0,wait:rnd(1,3),nerve:rnd(.5,1),stuck:0},c=f.ctl;b.think-=dt;b.wait-=dt;b.flip-=dt;b.plan-=dt;c.jump=false;
    if(b.flip<0){b.flip=rnd(.7,2.2);b.side*=-1}
    if(b.think<0){b.think=rnd(.2,.4);let foe=null,s=1e9;for(const o of all.values()){if(!foes(f,o)||o.dead>0||o.safe>0)continue;const d=Math.hypot(o.x-f.x,o.z-f.z),see=d<95&&sight(f,o),w=d+(see?0:70)+(o.down>0?50:0)+(o.core?35:0);if(w<s){s=w;foe=o;b.see=see}}b.foe=foe?.id||'';
      const w=wish(f,b);b.must=false;let go=foe;if(w?.foe&&all.get(w.foe)){go=all.get(w.foe);b.must=!!go.core}else if(w?.go&&!(w.loose&&Math.hypot(w.go.x-f.x,w.go.z-f.z)<14)){go=w.go;b.must=!!w.must}
      /* around the side and not through the middle, where everybody is */
      if(go&&(b.must||go.core)&&!flags.some(q=>q.by===f.id&&Math.abs(f.z)<30)&&Math.abs(go.z-f.z)>edge*.85&&Math.abs(f.z)>12){b.lane??=[-1,1,0][Math.floor(dice()*3)];if(b.lane)go={x:b.lane*(kind==='tlv'?42:kind==='nite'?34.5:44),z:f.z*.3}}else b.lane=undefined;
      if(!f.arm||hurtBad(f)){let q=hurtBad(f)?60:b.must?10:34;for(const p of[...pads,...parts.values()]){if(!p.part&&(p.back>t||p.y-base(p.x,p.z)>2))continue;const k=p.part?'':what(p),d=Math.hypot(p.x-f.x,p.z-f.z)*(hurtBad(f)&&k==='repair'?.5:1);if(d<q){q=d;go=p}}}
      for(const o of all.values())if(o.team===f.team&&f.team>=0&&o.down>0&&Math.hypot(o.x-f.x,o.z-f.z)<26&&b.role>.3&&!flags.some(q=>q.by===f.id)){go=o;b.must=true}
      b.go=go&&{x:go.x,z:go.z,own:go===foe&&!go.core,core:!!go.core}}
    const foe=all.get(b.foe),d=foe?Math.hypot(foe.x-f.x,foe.z-f.z):1e9,see=foe&&!(foe.dead>0)&&b.see&&d<90;if(!b.go){c.gas=0;c.dir=null;c.face=null;return}
    if(b.plan<0||!b.path.length&&Math.hypot(b.go.x-f.x,b.go.z-f.z)>3){b.plan=rnd(1,1.7);b.path=way(f.x,f.z,b.go.x,b.go.z)}
    while(b.path.length>1&&Math.hypot(b.path[0][0]-f.x,b.path[0][1]-f.z)<1.6)b.path.shift();let next=b.path[0];for(let i=Math.min(5,b.path.length-1);i>0;i--)if(open(f,b.path[i])){next=b.path[i];break}
    const gd=Math.hypot(b.go.x-f.x,b.go.z-f.z);let dir=next&&b.path.length>1?Math.atan2(f.x-next[0],f.z-next[1]):Math.atan2(f.x-b.go.x,f.z-b.go.z),gas=1;const reach=(GUNS[f.car]||GUNS.ranger).reach*(f.arm==='sniper'?1.5:.6);
    if(see&&b.go.own){const at=Math.atan2(f.x-foe.x,f.z-foe.z);if(d<reach*.35)dir=at+PI-b.side*.7;else if(d<reach)dir=at+b.side*1.45;gas=.85}else if(see&&d<34)dir+=b.side*.35;
    if(gd<(b.go.core?9:1.2)&&!b.go.own)gas=0;c.dir=dir;c.gas=gas;c.boost=!see&&gd>18&&f.nos>.4||f.boost&&!see&&f.nos>.05;
    if(see){const lead=d/90;c.face=Math.atan2(f.x-foe.x-(foe.vx||0)*lead,f.z-foe.z-(foe.vz||0)*lead);c.climb=clamp(Math.atan2(foe.y-f.y,d),-.7,.7);if(d<30&&dice()<dt*.25)c.jump=true}else{c.face=dir;c.climb=0}
    if((b.duckT=(b.duckT||0)-dt)<0){b.duckT=rnd(1,2.6);b.duck=see&&d>16&&dice()<(f.car==='sniper'?.6:.35)&&sight(f,foe,EYES[1])?1:0}c.low=see&&!b.must?b.duck:0;
    if(gas>.3&&f.v<.6&&f.floor){b.stuck+=dt;if(b.stuck>.45){c.jump=true;b.stuck=0;b.plan=0;b.side*=-1}}else b.stuck=0;
    if(f.arm&&b.wait<=0&&foe&&see){const q=front(f,foe),A=ARMS[f.arm];let go=false;if(f.arm==='cover')go=d<45&&d>12&&b.duck>0;else if(f.arm==='mine')go=d<14||dice()<dt*.2;else if(f.arm==='shock')go=d<11;else if(f.arm==='flame')go=d<9&&q.cos>.85;else if(f.arm==='shotgun')go=d<11&&q.cos>.93;else if(f.arm==='grenade')go=d<24&&d>6;else go=d<A.reach*.8&&q.cos>(f.arm==='missile'||f.arm==='swarm'?.93:.985);if(go&&P.use(f))b.wait=f.arm==='flame'||f.arm==='minigun'?0:f.arm==='sniper'?rnd(1.2,2.6):rnd(1,3)}}
  /* the next point on the way there, for whoever cannot go in a straight line; with nowhere left to go they drive about */
  function route(f,b,gx,gz,dt){b.plan=(b.plan||0)-dt;const N=navOf(f);if(b.plan<0||!b.path){b.plan=rnd(.9,1.5);if(b.roam>t)[gx,gz]=b.to;b.path=way(f.x,f.z,gx,gz,N);const e=b.path[b.path.length-1];if(!(b.roam>t)&&(!e||Math.hypot(e[0]-f.x,e[1]-f.z)<14)&&Math.hypot(gx-f.x,gz-f.z)>16){for(let i=0;i<20;i++){const x=rnd(-1,1)*(edge-10),z=rnd(-1,1)*(edge-10);if(!N[cell(z)*M+cell(x)]&&Math.hypot(x-f.x,z-f.z)<80&&Math.hypot(x-f.x,z-f.z)>25){b.to=[x,z];b.roam=t+4;b.path=way(f.x,f.z,x,z,N);break}}}}
    while(b.path.length>1&&Math.hypot(b.path[0][0]-f.x,b.path[0][1]-f.z)<6)b.path.shift();let next=b.path[0];for(let i=Math.min(11,b.path.length-1);i>0;i--)if(open(f,b.path[i],N)){next=b.path[i];break}return b.path.length>1||next&&Math.hypot(next[0]-f.x,next[1]-f.z)>6&&!open(f,[gx,gz],N)?next:[gx,gz]}
  /* mix: what this one can get to; who is on other ground is a little further away */
  const reach=(f,p)=>!mix||p.on==='gold'||(up(f)?true:p.on?p.on===(wet(f)?'sea':'land'):!bad(f,p.x,p.z,9)),apart=(f,o)=>!mix||modeOf(f.car)===modeOf(o.car)?0:up(f)?8:up(o)?16:32;
  function think(f,dt){const air=up(f);
    const b=f.brain??={goal:null,till:0,think:0,back:0,stuck:0,side:dice()<.5?-1:1,nerve:rnd(.35,.85),wait:rnd(1,3)},c=f.ctl;b.think-=dt;b.wait-=dt;b.back-=dt;
    let foe=b.foe&&all.get(b.foe);if(foe&&(foe.dead>0||!foes(f,foe)))foe=null;const w=wish(f,b);if(w?.foe&&all.get(w.foe)&&!(all.get(w.foe).dead>0)){foe=all.get(w.foe);b.foe=foe.id;b.till=t+2}
    if(b.think<=0||!foe){b.think=rnd(.25,.4);
      if(!foe||t>b.till){let s=1e9;for(const o of all.values()){if(!foes(f,o)||o.dead>0)continue;let w=(o.core?60:0)+Math.hypot(o.x-f.x,o.z-f.z)+rnd(0,30)+apart(f,o)-(o.id===recent(f)?25:0);for(const e of all.values())if(e!==f&&e.brain?.foe===o.id)w+=o.bot?14:38;if(w<s){s=w;foe=o}}b.foe=foe?.id;b.till=t+rnd(4,8)}
      let pad=null,s=w?.must?26:f.hp<f.max*.45?170:f.arm?22:95;for(const p of pads){if(p.back>t||!reach(f,p))continue;const k=what(p),d=Math.hypot(p.x-f.x,p.z-f.z)*(mix&&air&&p.on!=='air'?1.7:1)*(f.hp<f.max*.45&&(k==='repair'||k==='shield')?.45:1);if(d<s){s=d;pad=p}}for(const p of parts.values()){if(!reach(f,p))continue;const d=Math.hypot(p.x-f.x,p.z-f.z)*.7;if(d<Math.max(s,45)&&d<60&&d<(pad?s:60)){s=d;pad=p}}b.pad=pad}
    if(b.pad?.part&&!parts.has(b.pad.id))b.pad=null;
    const far=w?.go&&Math.hypot(w.go.x-f.x,w.go.z-f.z),goal=b.pad||(w?.go&&(w.must||far>30)?w.go:foe);if(!goal){c.dir=f.a;c.gas=.6;c.boost=false;return}
    let gx=goal.x,gz=goal.z,gy=goal.y;const dist=Math.hypot(gx-f.x,gz-f.z);
    if(goal===foe){const lead=clamp(dist/60,0,1)*.6;gx+=(foe.vx||0)*lead;gz+=(foe.vz||0)*lead;if(dist<(air?26:9)){const q=f.a+b.side*.9;gx=f.x-Math.sin(q)*30;gz=f.z-Math.cos(q)*30;gy=f.y+(air?mix&&!up(foe)?18:14*b.side:0)}}
    if(mix&&!air)[gx,gz]=route(f,b,gx,gz,dt);
    /* up to the fort: only by one of the four roads */
    if(kind==='land'){const r=Math.hypot(f.x,f.z),gr=Math.hypot(gx,gz);if(gr<31&&r>31){let best=null,s=1e9;for(const [x,z] of[[58,0],[-58,0],[0,58],[0,-58]]){const d=Math.hypot(f.x-x,f.z-z);if(d<s){s=d;best=[x,z]}}const off=best[0]?Math.abs(f.z):Math.abs(f.x),on=off<5&&(best[0]?f.x*best[0]:f.z*best[1])>0;if(!on){gx=best[0];gz=best[1]}else{gx=best[0]?0:0;gz=0;if(r<36){gx=goal.x;gz=goal.z}}}
      else if(gr>=31&&r>33){const dx=gx-f.x,dz=gz-f.z,L=dx*dx+dz*dz||1,k=clamp(-(f.x*dx+f.z*dz)/L,0,1),px=f.x+dx*k,pz=f.z+dz*k,d=Math.hypot(px,pz);if(d<36&&k>0){const q=Math.atan2(f.z,f.x),s=turnTo(q,Math.atan2(gz,gx))>0?1:-1;gx=Math.cos(q+s*.7)*Math.max(48,r);gz=Math.sin(q+s*.7)*Math.max(48,r)}}}
    let dir=Math.atan2(f.x-gx,f.z-gz);
    /* around whatever stands in the way */
    if(goal.team!==undefined&&goal.core&&dist<(air?55:20)&&!air)f.near=true;const look=8+Math.abs(f.v)*(air?1.5:.75),sx=-Math.sin(dir),sz=-Math.cos(dir);let near=look,turn=0,lift=0;for(const o of W.solid){if(!air&&mix)continue;if(f.y>o.top+(air?4:0)||f.y+2<o.low-(air?4:0))continue;const dx=o.x-f.x,dz=o.z-f.z,al=dx*sx+dz*sz;if(al<0||al-o.r>near)continue;const off=dx*sz-dz*sx,room=o.r+(air?7:3.2);if(Math.abs(off)>room||al-o.r>dist&&goal!==foe)continue;near=Math.max(0,al-o.r);const s=off>0?1:-1;turn=s*Math.min(1.35,Math.asin(clamp((room+1-Math.abs(off)*.4)/Math.max(room,al),0,1))+.25);if(air)lift=f.y>(o.y??0)?1:-.4}
    dir+=turn*-1;if(Math.hypot(f.x,f.z)>edge-6&&!air){const home=Math.atan2(f.x,f.z);if(Math.abs(turnTo(dir,home))>1.3)dir=home}
    c.dir=dir;c.gas=1;const off=Math.abs(turnTo(f.a,dir));if(!air&&off>1.2&&Math.abs(f.v)>14)c.gas=.35;c.boost=f.nos>.5&&off<.25&&dist>42||f.boost&&off<.4&&f.nos>.1;
    if(air){const o=goal;c.climb=clamp((gy-f.y)/Math.max(18,dist*.5),-1,1);if(lift)c.climb=lift;if(mix&&!lift&&goal===foe&&dist>26)c.climb=clamp(Math.atan2(gy-f.y,dist)/.62,-1,1);if(f.y<(mix?base(f.x,f.z)+(b.pad===goal?8.5:14):17))c.climb=Math.max(c.climb,.4);c.gas=goal===foe&&dist<45&&(o.v||0)<f.v?-1:1}
    else{if(Math.abs(f.v)<2.5&&f.floor&&b.back<=0){b.stuck+=dt;if(b.stuck>.8){b.stuck=0;b.back=rnd(.8,1.3);b.side*=-1}}else if(b.back<=0)b.stuck=0;if(b.back>0){c.dir=null;c.steer=b.side;c.gas=-1;c.boost=false}}
    /* the picked-up weapon, when it makes sense */
    if(f.arm&&b.wait<=0&&foe){const q=front(f,foe),A=ARMS[f.arm],reach=A.reach*(air?1.7:1);let go=false;if(f.arm==='mine')go=[...all.values()].some(o=>foes(f,o)&&!(o.dead>0)&&(e=>e.d<(air?60:26)&&e.cos<-.8)(front(f,o)));else if(f.arm==='shock')go=q.d<(air?40:24);else if(f.arm==='shotgun')go=q.d<(air?45:20)&&q.cos>.9;else go=q.d<reach&&q.cos>(f.arm==='shell'||f.arm==='laser'?.975:f.arm==='flame'?.9:.75)&&sight(f,foe);
      if(go&&P.use(f))b.wait=f.arm==='flame'||f.arm==='minigun'?0:rnd(.8,2.6)/b.nerve*.8}}

  /* one step for everything of ours; the others are moved by what they tell (see arena.js) */
  P.step=(dt,go=true)=>{t+=dt;for(const f of all.values()){f.bump-=dt;f.load-=dt;if(f.core)continue;if(f.drone>0&&go)buzz(f,dt);if(!owns(f)){if(f.dead>0)f.dead-=dt;continue}
      if(f.dead>0){f.dead-=dt;f.vx*=1-dt;f.vz*=1-dt;f.x+=f.vx*dt;f.z+=f.vz*dt;f.vy-=(up(f)?14:24)*dt;f.y+=f.vy*dt;if(foot){const g=floor(f.x,f.z,f.y+.4);if(f.y<g){f.y=g;f.vy=0;f.vx*=.8;f.vz*=.8}solid(f,.4);if(f.dead<=0){place(f);fx('back',{f})}continue}const g=air?-20:base(f.x,f.z);if(f.y<g+.5){if(sea||mix&&landAt(f.x,f.z,kind)<0)f.y=damp(f.y,g-1.6,1.2,dt);else{f.y=g+.5;f.vy=f.vy<-3?-f.vy*.35:0;f.vx*=.6;f.vz*=.6}}if(!sea)solid(f,1.2);if(f.dead<=0){place(f);fx('back',{f})}continue}
      f.shield-=dt;f.jam-=dt;if(!go){if(!up(f)&&!foot)f.y=ground(f.x,f.z,f);continue}f.safe-=dt;if(f.bot)(foot?march:think)(f,dt);const was=f.safe;if(foot){if(f.down>0){lie(f,dt);if(f.dead>0)continue}if(f.ammo<=0&&own(f)&&(f.refill=(f.refill??own(f).wait)-dt)<0){const g=own(f);f.arm=g.arm;f.ammo=g.n;f.lvl=1;f.refill=undefined}if(t-(f.hurtT??-9)>(f.car==='medic'?2.5:6)&&!(f.down>0)&&!f.chief&&f.hp<f.max)f.hp=Math.min(f.max,f.hp+7*dt)}else f.inZone=0;if(task==='zone')f.inZone=Math.hypot(f.x-zone.x,f.z-zone.z)<zone.r;(foot?walk:drive)(f,dt);if(f.dead>0)continue;touch(f);if(!up(f)&&!foot)f.y=Math.max(f.y,ground(f.x,f.z,f));if(!(f.down>0))collect(f);gun(f,dt);if(f.fire&&was>0)f.safe=0}
    for(const p of parts.values()){if((p.t-=dt)<0)parts.delete(p.id);if(mix)p.y=Math.max(p.y-7*dt,base(p.x,p.z)+1.3)}fly(dt);for(let i=W.solid.length-1;i>=0;i--)if(W.solid[i].t1<t)W.solid.splice(i,1);if(teams&&go)mission(dt)};
  /* what somebody else tells us; host: may speak for bots */
  P.take=(e,from,host)=>{if(!Array.isArray(e))return;const may=id=>id===from||host&&BOT.test(id),f=all.get(e[1]);
    switch(e[0]){
      case'h':if(f&&owns(f)&&may(e[4])&&Number.isFinite(e[2])){const dmg=clamp(e[2],0,foot?300:130);hurt(f,dmg,e[4],String(e[3]));if(e[5]>0&&!(f.shield>0))f.jam=Math.max(f.jam,Math.min(3,e[5]))}break;
      case'd':if(f&&!owns(f)&&may(e[1])){f.deaths++;f.dead=3;f.down=0;f.vy=up(f)?4:foot?2:9.5;f.hp=0;fell(f,e[2])}break;
      case'w':if(foot&&may(String(e[1]).split('w')[0])&&e.slice(2,6).every(Number.isFinite)&&W.solid.filter(o=>o.t1).length<40&&!W.solid.some(o=>o.id===e[1]))wall(e[1],e[2],e[3],e[4],e[5],false);break;
      case'k':{const q=flags[e[1]],o=all.get(e[2]);if(q&&o&&!owns(o)&&may(e[2])&&o.team!==q.team)grab(q,o);break}
      case'l':{const q=flags[e[1]];if(q&&may(e[5])&&q.by===e[5]&&[e[2],e[3],e[4]].every(Number.isFinite))drop(q,e[2],e[3],e[4]);break}
      case'r':{const q=flags[e[1]];if(q&&(e[2]?may(e[2]):host)&&!q.home&&!q.by)home(q,e[2]);break}
      case'c':{const q=flags[e[1]],o=all.get(e[2]);if(q&&o&&!owns(o)&&may(e[2])&&o.team!==q.team)bring(q,o);break}
      case'g':if(host&&teams&&(e[1]===0||e[1]===1)&&Number.isFinite(e[2])){score[e[1]]=Math.max(score[e[1]],clamp(e[2],0,task==='base'?0:limit));const q=flags[e[1]];if(q&&t-q.at>2.5&&[e[4],e[5],e[6]].every(Number.isFinite)){const by=all.has(e[3])?e[3]:'';q.by=by;q.home=!by&&e[3]!=='-';if(q.home)Object.assign(q,homes[q.team]);else if(!by)Object.assign(q,{x:e[4],y:e[5],z:e[6]})}}break;
      case'f':if(f&&!owns(f)&&may(e[1])&&ARMS[e[2]])P.use(f,false,typeof e[3]==='string'?e[3]:'',e[2],undefined,clamp(e[4]|0,1,3));break;
      case'm':{const o=all.get(e[5]);if(o&&!owns(o)&&may(e[5])&&[e[2],e[3],e[4]].every(Number.isFinite)&&mines.size<60)mines.set(e[1],{id:e[1],from:e[5],x:e[2],fly:up(o),y:air||foot||mix?e[3]:ground(e[2],e[4])+.4,z:e[4],t:40,arm:.6});break}
      case'x':{const m=mines.get(e[1]);if(m&&may(m.from)){mines.delete(e[1]);fx('boom',{x:m.x,y:m.y,z:m.z,k:'mine'})}break}
      case'p':{const p=pads[e[1]];if(p&&may(e[2])){const k=what(p),g=gold(p),o=all.get(e[2]);p.back=t+(g?GOLD_BACK:PAD_BACK);fx('got',{f:o,p,k,g})}break}
      case'o':if([e[2],e[3],e[4]].every(Number.isFinite)&&PARTS.includes(e[5])&&typeof e[1]==='string'&&may(e[1].split('p')[0]))leave(e[1],e[2],e[3]+(air||up(all.get(e[1].split('p')[0])||{})?0:1.3),e[4],e[5]);break;
      case't':{const p=parts.get(e[1]);if(p&&may(e[2])){parts.delete(e[1]);fx('got',{f:all.get(e[2]),p,k:p.k})}}}};
  P.order=()=>[...all.values()].filter(f=>!f.core).sort((a,b)=>b.kills+3*b.caps-a.kills-3*a.caps||a.deaths-b.deaths||(a.id<b.id?-1:1));
  if(task==='base')for(const i of[0,1])P.add({id:'c'+i,name:'',core:true,bot:true,team:i,car:'',paint:0});
  return P}
