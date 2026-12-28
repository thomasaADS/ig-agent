/* A real street: turns the data of /api/street into buildings, side streets, trees and signs, and follows its line.
   The city stays in its own coordinates (x east, z south) and is moved around the car, which always faces -z. */
import * as T from 'three';

const rnd=(a,b)=>a+Math.random()*(b-a), q=Math.PI/2, pick=a=>a[Math.random()*a.length|0];
const wrap=t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
const noise=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)}; // the same street always looks the same

export const PATH=50, BACK=25, GAP=5; // how the line near the car is handed to the shaders

/* ---------- the line ---------- */
export function follow(d){
  const src=[];for(let i=0;i<d.line.length;i+=2)src.push([d.line[i]/10,d.line[i+1]/10]);
  const cum=[0];for(let i=1;i<src.length;i++)cum.push(cum[i-1]+Math.hypot(src[i][0]-src[i-1][0],src[i][1]-src[i-1][1]));
  const len=cum.at(-1),n=Math.floor(len/4),P=[],D=[];
  for(let i=0,k=0;i<=n;i++){const s=i*4;while(k<src.length-2&&cum[k+1]<s)k++;const f=(s-cum[k])/(cum[k+1]-cum[k]||1);P.push([src[k][0]+(src[k+1][0]-src[k][0])*f,src[k][1]+(src[k+1][1]-src[k][1])*f])}
  for(let i=0;i<=n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;D.push([(b[0]-a[0])/l,(b[1]-a[1])/l])}
  const at=s=>{const i=Math.max(0,Math.min(n-1,Math.floor(s/4))),f=s/4-i,g=Math.max(0,Math.min(1,f)),a=D[i],b=D[i+1];let dx=a[0]+(b[0]-a[0])*g,dz=a[1]+(b[1]-a[1])*g;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const x=P[i][0]+(P[i+1][0]-P[i][0])*g+dx*(f-g)*4,z=P[i][1]+(P[i+1][1]-P[i][1])*g+dz*(f-g)*4;return{x,z,dx,dz}};
  const K=D.map((a,i)=>{const b=D[Math.min(n,i+3)];return Math.abs(Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]))/12});
  const bendAhead=s=>{let k=0;for(let i=Math.floor(s/4);i<s/4+14;i++)k=Math.max(k,K[i]||0);return k};
  return{len,at,bendAhead,metre:i=>cum[Math.max(0,Math.min(cum.length-1,i))]};
}

/* ---------- what buildings look like in each part of the world ---------- */
const WARM='IL PS LB JO SY EG MA TN DZ LY GR CY IT ES PT MT TR HR AL SA AE QA KW BH OM YE IQ IR IN PK BD LK MX CO VE PE EC BO CL AR BR UY PY CU DO PR GT HN NI CR PA SV TH VN PH ID MY KE NG GH TZ SN CI ET UG'.split(' ');
const PALM='IL PS EG MA TN DZ LY SA AE QA KW BH OM IQ CU DO PR JM BS TH PH ID MY SG MX'.split(' ');
export const palmsAt=(cc,lat,lon)=>PALM.includes(cc)||(cc==='US'&&lat<34.6&&(lon<-112||lon>-85&&lat<31||lat<25))||(cc==='BR'&&lat>-25)||(cc==='ES'&&lat<41.6)||(cc==='AU'&&lat>-30);
const PLASTER=['#f3ead9','#e9dcc3','#f6f3ec','#ddd3c3','#efe0c8','#e7e4dd','#d9c4a4','#e6c9ae','#cfd4d2'], BRICK=['#ffffff','#e9d8cc','#f4e6d8','#cfc3bb','#ffe9d6'];
function pickStyle(cc,h,r){
  if(h>48)return r<.55?'glass':r<.8?'stone':WARM.includes(cc)?'balcony':'brick2';
  if(h>24&&r<.16)return'glass';
  if(WARM.includes(cc))return r<.62?'balcony':r<.94?'classic':'stone';
  if(cc==='FR'||cc==='AT'||cc==='HU'||cc==='CZ'||cc==='CH'||cc==='BE'||cc==='RU'||cc==='UA'||cc==='PL'||cc==='RO')return r<.8?'classic':r<.92?'brick':'stone';
  if(cc==='JP'||cc==='CN'||cc==='KR'||cc==='TW'||cc==='HK'||cc==='SG')return r<.42?'balcony':r<.62?'glass':r<.8?'stone':'brick2';
  return r<.44?'brick':r<.68?'brick2':r<.88?'classic':'stone';
}

export function cityKit({curved,windows,only,leafy,canvas,spot,img,kit}){
  const rigid=(m,o={})=>curved(m,{...o,rigid:true}), M={}, mat=(map,rough,o={})=>rigid(new T.MeshStandardMaterial({map:wrap(map),roughnessMap:rough&&wrap(rough),metalnessMap:rough&&wrap(rough),metalness:rough?1:0,roughness:1,vertexColors:true,...o}));
  const srgb=t=>{t.colorSpace=T.SRGBColorSpace;return t};
  /* walls: b,f: bays and floors in the picture, w,h: metres of one bay and one floor, o: shift that puts wall edges between windows */
  const S={
    brick:{m:mat(srgb(img.brick),img.brickR),b:6,f:6,w:3.3,h:3.4,o:.5},brick2:{m:mat(srgb(img.brick2),img.brick2R),b:6,f:6,w:3.4,h:3.4,o:.5},
    glass:{m:mat(srgb(img.glass),img.glassR,{envMapIntensity:1.5}),b:7,f:8,w:3.2,h:3.7,o:0},stone:{m:mat(srgb(img.stone),img.stoneR),b:14,f:14,w:1.6,h:3.5,o:0}};
  const plaster=img.plaster.image;
  function painted(draw){ // four bays and four floors on a plaster photograph, with a second picture for how shiny each part is
    const rough=document.createElement('canvas');rough.width=rough.height=512;const r=rough.getContext('2d');r.fillStyle='rgb(255,225,0)';r.fillRect(0,0,512,512);r.scale(.5,.5);
    const t=canvas(1024,1024,c=>{c.filter='brightness(1.12)';c.drawImage(plaster,0,0,1024,1024);c.filter='none';
      for(let i=0;i<70;i++){const x=rnd(0,1024),y=rnd(0,1024),g=c.createLinearGradient(0,y,0,y+rnd(60,240));g.addColorStop(0,`rgba(70,58,44,${rnd(.02,.11)})`);g.addColorStop(1,'rgba(70,58,44,0)');c.fillStyle=g;c.fillRect(x,y,rnd(3,16),240)}
      for(let b=0;b<4;b++)for(let f=0;f<4;f++){c.save();c.translate(b*256,f*256);r.save();r.translate(b*256,f*256);draw(c,r,b,f);c.restore();r.restore()}});
    return[t,new T.CanvasTexture(rough)]}
  const pane=(c,r,x,y,w,h,f,frame='#e9e6df')=>{ // a window with depth, a reflection and sometimes a curtain or a light
    c.fillStyle='rgba(30,24,18,.35)';c.fillRect(x-3,y-3,w+8,h+10);c.fillStyle=frame;c.fillRect(x,y,w,h);const g=c.createLinearGradient(x,y,x+w*.6,y+h),k=Math.random();
    if(k<.16){g.addColorStop(0,'#ffd796');g.addColorStop(1,'#b87632')}else{const d=rnd(0,18);g.addColorStop(0,`rgb(${30+d},${38+d},${46+d})`);g.addColorStop(.5,`rgb(${70+d},${84+d},${94+d})`);g.addColorStop(1,`rgb(${26+d},${32+d},${38+d})`)}
    const n=f,pw=(w-6*(n+1))/n;for(let i=0;i<n;i++){const px=x+6+i*(pw+6);c.fillStyle=g;c.fillRect(px,y+6,pw,h-12);if(k>.6){c.fillStyle='rgba(236,230,216,.55)';c.fillRect(px,y+6,pw*(i%2?.35:.5),h-12)}r.fillStyle=k<.16?'rgb(0,120,0)':'rgb(0,38,120)';r.fillRect(px,y+6,pw,h-12)}
    c.fillStyle='rgba(20,14,10,.4)';c.fillRect(x,y,w,9)};
  { // Mediterranean apartment block: shutters, balconies, air conditioners
    const [t,r]=painted((c,r,b,f)=>{const open=(b+f)%2===0;
      if(open){pane(c,r,46,34,164,196,3,'#f3f1ea');c.fillStyle='rgba(40,30,22,.4)';c.fillRect(20,226,216,14);c.fillStyle='#d8d2c5';c.fillRect(14,212,228,18);c.fillStyle='rgba(38,42,44,.92)';c.fillRect(16,150,224,6);for(let i=0;i<=22;i++)c.fillRect(17+i*10.1,152,2.6,62)}
      else{pane(c,r,70,70,116,112,2);const s=Math.random();if(s<.55){const h=rnd(20,104);c.fillStyle='#d6d3ca';c.fillRect(70,70,116,h);c.fillStyle='rgba(60,56,48,.45)';for(let y=0;y<h;y+=7)c.fillRect(70,70+y,116,2);r.fillStyle='rgb(0,190,0)';r.fillRect(70,70,116,h)}
        c.fillStyle='#cdc6b8';c.fillRect(60,184,136,9);if(Math.random()<.45){c.fillStyle='rgba(30,24,18,.4)';c.fillRect(158,206,64,42);c.fillStyle='#e4e3de';c.fillRect(154,200,62,40);c.fillStyle='#5b6063';c.beginPath();c.arc(178,220,15,0,7);c.fill();c.strokeStyle='#c9c9c4';c.lineWidth=2;for(const a of[5,10,15]){c.beginPath();c.arc(178,220,a,0,7);c.stroke()}}}
      c.fillStyle='rgba(70,58,44,.16)';c.fillRect(0,250,256,4)});S.balcony={m:mat(t,r),b:4,f:4,w:3.3,h:3.2,o:0,balcony:true}}
  { // older European front: tall windows with frames and a ledge on every floor
    const [t,r]=painted((c,r,b,f)=>{c.fillStyle='rgba(40,30,22,.3)';c.fillRect(66,30,132,196);c.fillStyle='#f2ede2';c.fillRect(62,24,132,196);pane(c,r,78,42,100,168,2,'#f7f4ec');c.fillStyle='#f7f3e9';c.fillRect(52,14,152,16);c.fillStyle='rgba(40,30,22,.3)';c.fillRect(52,30,152,5);
      if(b%2){for(const x of[22,196]){c.fillStyle=['#58695c','#4c5f70'][f%2?0:0];c.fillRect(x,42,38,172);c.fillStyle='rgba(20,24,20,.35)';for(let y=48;y<208;y+=8)c.fillRect(x+4,y,30,3)}}
      c.fillStyle='rgba(38,40,42,.85)';for(let i=0;i<14;i++)c.fillRect(76+i*8,176,2.4,40);c.fillRect(74,174,108,4);c.fillStyle='rgba(40,30,22,.22)';c.fillRect(0,244,256,6);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(0,234,256,10)});S.classic={m:mat(t,r),b:4,f:4,w:2.9,h:3.4,o:0}}
  { // eight shop fronts, four metres each
    const rough=document.createElement('canvas');rough.width=1024;rough.height=128;const r=rough.getContext('2d');r.fillStyle='rgb(255,210,0)';r.fillRect(0,0,1024,128);r.scale(.5,.25);
    const t=canvas(2048,512,c=>{const base=['#4a4640','#2f3437','#5c5145','#6d6a63','#3c3a38','#73604c','#2b3b3a','#57524b'];
      for(let i=0;i<8;i++){c.save();c.translate(i*256,0);c.fillStyle=base[i];c.fillRect(0,0,256,512);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(0,0,10,512);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(246,0,10,512);
        if(i===3||i===6){c.fillStyle='#8f9291';c.fillRect(18,130,220,372);c.fillStyle='rgba(30,30,30,.35)';for(let y=130;y<502;y+=12)c.fillRect(18,y,220,4);if(i===6){c.font='italic 800 74px Arial';c.fillStyle='rgba(20,90,120,.55)';c.rotate(-.12);c.fillText('ZIK',44,360)}}
        else{c.save();c.beginPath();c.rect(16,122,224,372);c.clip();const g=c.createLinearGradient(0,122,0,494);g.addColorStop(0,'#8a7252');g.addColorStop(.5,'#574839');g.addColorStop(1,'#2c2623');c.fillStyle=g;c.fillRect(16,122,224,372);
          c.filter='blur(2px)';c.fillStyle='#94795a';c.fillRect(48,150,160,190);for(let k=0;k<3;k++){c.fillStyle='rgba(24,20,18,.75)';c.fillRect(48,200+k*46,160,5);for(let x=52;x<200;x+=rnd(6,13)){const h=rnd(12,34);c.fillStyle=`hsla(${pick([24,34,42,205,355,90])},${rnd(8,30)}%,${rnd(26,62)}%,.85)`;c.fillRect(x,200+k*46-h,rnd(4,9),h)}}
          c.fillStyle='rgba(20,17,16,.9)';c.fillRect(20,424,216,70);if(i%2)for(const x of[70,150]){const t=pick(['#8c3b32','#c9b89a','#31465a','#d8d3c8']);c.fillStyle='#cbb8a2';c.beginPath();c.ellipse(x,262,9,12,0,0,7);c.fill();c.fillStyle=t;c.beginPath();c.moveTo(x-20,286);c.quadraticCurveTo(x,272,x+20,286);c.lineTo(x+13,346);c.lineTo(x+22,424);c.lineTo(x-22,424);c.lineTo(x-13,346);c.fill()}
          else for(let k=0;k<7;k++){c.fillStyle=`hsl(${pick([28,38,18,210])},${rnd(10,32)}%,${rnd(30,64)}%)`;const w=rnd(18,34),h=rnd(18,54);c.fillRect(24+k*30,424-h,w,h)}
          c.filter='none';for(let k=0;k<4;k++)spot(c,58+k*46,140,30,'rgba(255,228,176,.8)');
          const s=c.createLinearGradient(0,122,0,494);s.addColorStop(0,'rgba(176,196,214,.5)');s.addColorStop(.28,'rgba(150,170,188,.22)');s.addColorStop(.45,'rgba(96,104,112,.1)');s.addColorStop(1,'rgba(34,38,44,.3)');c.fillStyle=s;c.fillRect(16,122,224,372);
          c.fillStyle='rgba(214,226,236,.13)';for(const [x,w] of[[60,46],[128,16]]){c.beginPath();c.moveTo(x+90,122);c.lineTo(x+90+w,122);c.lineTo(x+w-60,494);c.lineTo(x-60,494);c.fill()}c.restore();
          c.fillStyle='#1d1f21';for(const x of[16,92,166,236])c.fillRect(x,122,6,378);c.fillRect(16,122,226,6);c.fillRect(16,196,226,5);r.fillStyle='rgb(0,34,60)';r.fillRect(i*256+22,128,212,366)}
        c.fillStyle='rgba(0,0,0,.4)';c.fillRect(0,496,256,16);c.restore()}});
    S.shop={m:mat(t,new T.CanvasTexture(rough)),b:8,f:1,w:4,h:4.2,o:0}}
  for(const [k,v] of Object.entries(S))rigid(v.m,{key:'win'+k,more:windows([v.b,v.f],v.o,k==='shop')});
  M.neon=only(rigid(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})));
  M.halo=only(curved(new T.MeshBasicMaterial({map:canvas(64,64,(c,w)=>{c.filter='blur(9px)';c.fillStyle='#fff';c.fillRect(18,18,w-36,w-36)}),vertexColors:true,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),{rigid:true,light:true}));
  M.shade=rigid(new T.MeshBasicMaterial({map:canvas(8,64,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(14,13,16,.62)');g.addColorStop(.35,'rgba(14,13,16,.28)');g.addColorStop(1,'rgba(14,13,16,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),{light:true});
  M.roof=rigid(new T.MeshStandardMaterial({vertexColors:true,roughness:.9}));
  M.kerb=rigid(new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));
  M.ground=rigid(new T.MeshStandardMaterial({map:wrap(srgb(img.paving.clone())),color:'#a9a49b',roughness:.92,polygonOffset:true,polygonOffsetFactor:4,polygonOffsetUnits:16}));M.ground.map.needsUpdate=true;
  M.area=rigid(new T.MeshStandardMaterial({vertexColors:true,roughness:.95,polygonOffset:true,polygonOffsetFactor:3,polygonOffsetUnits:12}));M.water=rigid(new T.MeshStandardMaterial({color:'#17424c',roughness:.12,polygonOffset:true,polygonOffsetFactor:3,polygonOffsetUnits:12}));
  {const asphalt=canvas(512,512,c=>{c.filter='saturate(.5) brightness(.55) contrast(1.1)';c.drawImage(kit.road.image,0,0,512,512)});M.street=rigid(new T.MeshStandardMaterial({map:wrap(asphalt),roughness:.75,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4}))}
  M.zebra=rigid(new T.MeshStandardMaterial({map:canvas(512,64,(c,w,h)=>{for(let i=0;i<12;i++){c.fillStyle='rgba(232,229,218,.9)';c.fillRect(i*w/12+6,0,w/24,h);for(let k=0;k<60;k++){c.fillStyle='rgba(60,60,62,.6)';c.fillRect(i*w/12+6+rnd(0,w/24),rnd(0,h),rnd(1,4),rnd(1,4))}}}),transparent:true,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));
  M.awning=rigid(new T.MeshStandardMaterial({map:wrap(canvas(128,32,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.0)';for(let i=0;i<4;i++){c.fillStyle='#8d8d8d';c.fillRect(i*32,0,16,h)}})),vertexColors:true,side:T.DoubleSide,roughness:.85}));
  /* a street tree: leaf clusters around a rounded crown */
  const leafT=canvas(256,256,(c,w)=>{c.fillStyle='rgba(58,72,34,.03)';c.fillRect(0,0,w,w);for(let i=0;i<230;i++){const a=rnd(0,6.3),d=Math.sqrt(Math.random())*w*.4,k=rnd(-18,22);c.save();c.translate(w/2+Math.cos(a)*d,w/2+Math.sin(a)*d);c.rotate(rnd(0,6.3));c.fillStyle=`rgb(${66+k},${84+k},${36+k*.5})`;c.beginPath();c.ellipse(0,0,rnd(8,14),rnd(3.5,6),0,0,7);c.fill();c.restore()}});
  const leafM=leafy(new T.MeshStandardMaterial({map:leafT,alphaTest:.35,roughness:.8}),true);
  const crown=()=>{const P=[],N=[],U=[],I=[],e=new T.Euler(),v=new T.Vector3();for(let i=0;i<64;i++){const a=i*2.4,y=1-2*(i+.5)/64,r=Math.sqrt(1-y*y),k=rnd(.72,1.02),o=[Math.cos(a)*r*2*k,5.1+y*1.75*k,Math.sin(a)*r*2*k],s=rnd(.75,1.15);e.set(rnd(0,3),rnd(0,3),rnd(0,3));const b=P.length/3;
    for(const [x,z] of[[-1,-1],[1,-1],[-1,1],[1,1]]){v.set(x*s,z*s,0).applyEuler(e);P.push(o[0]+v.x,o[1]+v.y,o[2]+v.z);const n=new T.Vector3(o[0],(o[1]-4.4)*1.2,o[2]).normalize();N.push(n.x,n.y,n.z);U.push((x+1)/2,(z+1)/2)}I.push(b,b+1,b+2,b+1,b+3,b+2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g};
  return{S,M,leafM,crown:crown(),rigid};
}

/* A mapped colour as wall paint: never so dark that the windows disappear. */
const paintOf=hex=>{const c=new T.Color('#'+hex);for(const k of['r','g','b'])c[k]=Math.min(1,.035+c[k]*1.08);return c};
/* ---------- one street ---------- */
const NEON=[[1,.03,.32],[.03,.62,1],[1,.33,.02],[.06,1,.3],[.4,.08,1],[1,.05,.04]].map(c=>new T.Color().setRGB(...c));
export function makeCity(d,cc,K,{props,canvas,signs}){
  const low=[],way=follow(d),root=new T.Group(),made=[],{S,M}=K,CH=100;root.matrixAutoUpdate=false;
  const add=(g,m,shadow)=>{const o=new T.Mesh(g,m);o.castShadow=!!shadow;o.receiveShadow=true;root.add(o);made.push(g);return o};
  const bufs=new Map(),buf=(m,chunk)=>{const k=m.uuid+chunk;if(!bufs.has(k))bufs.set(k,{m,P:[],N:[],U:[],C:[],shadow:m!==M.area&&m!==M.water});return bufs.get(k)};
  const quad=(B,p,n,u,c)=>{const [a,b,,d]=p,x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],out=(x[1]*y[2]-x[2]*y[1])*n[0]+(x[2]*y[0]-x[0]*y[2])*n[1]+(x[0]*y[1]-x[1]*y[0])*n[2]>0; // always faces n
    for(const i of out?[0,1,2,0,2,3]:[0,2,1,0,3,2]){B.P.push(...p[i]);B.N.push(...n);B.U.push(...u[i]);const k=c.length?c[i]:c;B.C.push(k.r,k.g,k.b)}};
  const upDark=(c,k)=>{const d=c.clone().multiplyScalar(k);return[d,d,c,c]}; // walls get darker towards the ground, where less sky reaches them
  const col=new T.Color();

  /* side streets first: props keep clear of them */
  const junctions=[],near=(x,z,r)=>junctions.some(j=>Math.hypot(j.x-x,j.z-z)<r+j.w);
  const line=[];for(let s=0;s<way.len;s+=4)line.push({s,...way.at(s)});
  const nearest=(x,z)=>{let b=null,m=1e9;for(const p of line){const l=(p.x-x)**2+(p.z-z)**2;if(l<m){m=l;b=p}}return[b,Math.sqrt(m)]};
  for(const c of d.cross){const w=c[0],pts=[];for(let i=2;i<c.length;i+=2)pts.push([c[i]/10,c[i+1]/10]);
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)continue;const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,nx=dz*w,nz=-dx*w,B=buf(M.street,'');
      const e=i===pts.length-1?0:w*.4,p=[[a[0]-nx,-.004,a[1]-nz],[a[0]+nx,-.004,a[1]+nz],[b[0]+nx+dx*e,-.004,b[1]+nz+dz*e],[b[0]-nx+dx*e,-.004,b[1]-nz+dz*e]];
      quad(B,p,[0,1,0],p.map(v=>[v[0]/6,v[2]/6]),col.set('#fff'));
      const [n,m]=nearest((a[0]+b[0])/2,(a[1]+b[1])/2);if(m<26&&Math.abs(dx*n.dx+dz*n.dz)<.75){ // it meets our street
        for(let t=0;t<=l;t+=2){const x=a[0]+dx*t,z=a[1]+dz*t,[p,k]=nearest(x,z);if(k<4.5&&!junctions.some(j=>Math.abs(j.s-p.s)<24)){junctions.push({x:p.x,z:p.z,s:p.s,w,name:c[1]});break}}}}}
  for(const j of junctions)for(const e of[-1,1]){const p=way.at(j.s+e*(j.w+3)),a=[[-6.9,-1.5],[6.9,-1.5],[6.9,1.5],[-6.9,1.5]].map(([r,f])=>[p.x-p.dz*r+p.dx*f,.02,p.z+p.dx*r+p.dz*f]);quad(buf(M.zebra,''),a,[0,1,0],[[0,0],[1,0],[1,1],[0,1]],col.set('#fff'))}

  /* kerb stones; in Israel they are painted: blue and white to park, red and white near a corner */
  {const step=cc==='IL'?1:4,B=buf(M.kerb,''),grey=new T.Color('#a5a198'),C={b:new T.Color('#2f62a8'),r:new T.Color('#a8322c'),w:new T.Color('#d9d6cc')};
    for(let s=0,i=0;s<way.len-step;s+=step,i++){const a=way.at(s),b=way.at(s+step),mid=s+step/2,j=junctions.reduce((m,j)=>Math.min(m,Math.abs(j.s-mid)-j.w),1e9);if(j<1.6)continue;
      const zone=cc!=='IL'?'':j<14?'r':noise(Math.floor(s/42)*3.7)<.62?'b':'',c=zone?i%2?C[zone]:C.w:grey;
      for(const e of[-1,1]){const V=(p,o,y)=>[p.x-p.dz*o*e,y,p.z+p.dx*o*e];quad(B,[V(a,7.42,-.03),V(b,7.42,-.03),V(b,7.46,.13),V(a,7.46,.13)],[a.dz*e,.2,-a.dx*e],[[0,0],[0,0],[0,0],[0,0]],c);quad(B,[V(a,7.46,.13),V(b,7.46,.13),V(b,7.74,.13),V(a,7.74,.13)],[0,1,0],[[0,0],[0,0],[0,0],[0,0]],c);quad(B,[V(a,7.74,.13),V(b,7.74,.13),V(b,7.76,-.03),V(a,7.76,-.03)],[-a.dz*e,.2,a.dx*e],[[0,0],[0,0],[0,0],[0,0]],grey)}}}

  /* buildings */
  const walls=[];
  for(const [nth,b] of d.buildings.entries()){
    const s=way.metre(b[0]),chunk=Math.floor(s/CH),h=b[1]/10,id=b[2],R=[];for(let i=3;i<b.length;i+=2)R.push([b[i]/10,b[i+1]/10]);
    const r=noise(id),real=d.looks?.[nth]||0; // what the map says about this very building goes before what is usual in the country
    let kind=pickStyle(cc,h,r);if(real==='glass')kind='glass';else if(real==='brick')kind=r<.5?'brick':'brick2';else if(real)kind=h>42?'stone':S[kind].balcony?'balcony':'classic';
    const st=S[kind],B=buf(st.m,chunk),G=buf(S.shop.m,chunk),Q=buf(M.roof,chunk),pal=st===S.balcony||st===S.classic?PLASTER:st===S.brick||st===S.brick2?BRICK:['#fff','#dfe8ec','#f2ece2'],tint=real.length===6?paintOf(real):new T.Color(pal[Math.floor(noise(id+3)*pal.length)]).multiplyScalar(.82+.18*noise(id+9)),ground=h>6.5?4.2:0;
    const floors=Math.max(1,Math.round((h-ground)/st.h)),top=ground+floors*st.h*Math.min(1.25,(h-ground)/(floors*st.h)),su=Math.floor(noise(id+5)*st.b)+st.b*Math.floor(noise(id+21)*60),sv=Math.floor(noise(id+6)*st.f);
    for(let i=0;i<R.length;i++){const a=R[i],c=R[(i+1)%R.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.3)continue;const dx=(c[0]-a[0])/l,dz=(c[1]-a[1])/l,n=[dz,0,-dx],cx=(a[0]+c[0])/2,cz=(a[1]+c[1])/2,[p,m]=nearest(cx,cz),front=m<20+l/2&&((p.x-cx)*n[0]+(p.z-cz)*n[2])>0;
      const V=(k,y,o=0)=>[k?a[0]+n[0]*o:c[0]+n[0]*o,y,k?a[1]+n[2]*o:c[1]+n[2]*o]; // k=0 is on the left for someone who looks at the wall
      const bays=l<st.w*.55?.25:Math.max(1,Math.round(l/st.w)),u0=(su+st.o+(bays<1?st.o?.38:.0:0))/st.b,u1=u0+(bays<1?.02:bays)/st.b,v0=(sv+st.o)/st.f,v1=v0+floors/st.f;
      quad(B,[V(0,ground),V(1,ground),V(1,top),V(0,top)],n,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],upDark(tint,.74));
      if(ground){const k=l<2?.03:Math.max(1,Math.round(l/4)),o=Math.floor(noise(id+i)*8)/8;quad(G,[V(0,-.2),V(1,-.2),V(1,ground),V(0,ground)],n,[[o,0],[o+k/8,0],[o+k/8,.999],[o,.999]],upDark(tint.clone().lerp(new T.Color('#fff'),.6),.8))}
      quad(buf(M.shade,''),[V(0,.006),V(1,.006),V(1,.006,2.3),V(0,.006,2.3)],[0,1,0],[[0,1],[1,1],[1,0],[0,0]],col.set('#fff'));
      quad(Q,[V(0,top-.1,.18),V(1,top-.1,.18),V(1,top+.75,.18),V(0,top+.75,.18)],n,[[0,0],[0,0],[0,0],[0,0]],col.copy(tint).multiplyScalar(.9)); // parapet
      quad(Q,[V(1,top+.75,-.2),V(0,top+.75,-.2),V(0,top+.75,.18),V(1,top+.75,.18)],[0,1,0],[[0,0],[0,0],[0,0],[0,0]],col);
      if(ground&&front&&l>3){
        const on=(t,y,o)=>[c[0]-dx*t+n[0]*o,y,c[1]-dz*t+n[2]*o]; // t metres from the left end
        const slab=(t0,t1,y0,y1,o,B2,cl,u=[[0,0],[1,0],[1,1],[0,1]])=>{quad(B2,[on(t0,y0,o),on(t1,y0,o),on(t1,y1,o),on(t0,y1,o)],n,u,cl);quad(B2,[on(t0,y1,o),on(t1,y1,o),on(t1,y1,0),on(t0,y1,0)],[0,1,0],u,cl);quad(B2,[on(t0,y0,0),on(t1,y0,0),on(t1,y0,o),on(t0,y0,o)],[0,-1,0],u,cl);quad(B2,[on(t0,y0,0),on(t0,y0,o),on(t0,y1,o),on(t0,y1,0)],[-(-dx),0,dz],u,cl);quad(B2,[on(t1,y0,o),on(t1,y0,0),on(t1,y1,0),on(t1,y1,o)],[-dx,0,-dz],u,cl)};
        slab(0,l,ground-.12,ground+.16,.22,Q,col.copy(tint).multiplyScalar(.8));
        if(st.balcony&&m<34){const fh=(top-ground)/floors,bw=l/Math.max(1,bays);for(let f=0;f<floors;f++)for(let k=0;k<bays;k++){if((su+k+3-((sv+f)%4))%2)continue;const y=ground+f*fh+.34;slab(k*bw+.15,(k+1)*bw-.15,y,y+.16,1.05,Q,col.copy(tint).multiplyScalar(.92));
          const solid=noise(id+11)<.5;if(solid)slab(k*bw+.15,(k+1)*bw-.15,y+.16,y+1,1.05,Q,col.copy(tint));else{const dk=col.set('#2b2e30');slab(k*bw+.15,(k+1)*bw-.15,y+1,y+1.06,1.05,Q,dk);for(let t=k*bw+.2;t<(k+1)*bw-.15;t+=.32)quad(Q,[on(t,y,1.05),on(t+.05,y,1.05),on(t+.05,y+1,1.05),on(t,y+1,1.05)],n,[[0,0],[0,0],[0,0],[0,0]],dk)}}}
        /* neon for the night: a tube above some shops, and a frame that stands out from the wall */
        const C=NEON[Math.floor(noise(id*1.7+i)*NEON.length)],Z=buf(M.neon,chunk),H=buf(M.halo,chunk),nu=[[0,0],[1,0],[1,1],[0,1]];
        if(noise(id*2.3+i)<.72){for(const y of noise(id+i*3)<.5?[4.42]:[4.42,4.66])quad(Z,[on(.3,y,.3),on(l-.3,y,.3),on(l-.3,y+.1,.3),on(.3,y+.1,.3)],n,nu,C);quad(H,[on(-.6,2.6,.28),on(l+.6,2.6,.28),on(l+.6,6.4,.28),on(-.6,6.4,.28)],n,nu,C)}
        if(l>6&&noise(id*4.1+i)<.5&&h>9){const t=l*(.2+.6*noise(id+i*9)),y0=5,y1=5+Math.min(4,h-7),D=NEON[Math.floor(noise(id*5.3+i)*NEON.length)],F=(o0,o1,a,b,c)=>quad(Z,[on(t,a,o0),on(t,a,o1),on(t,b,o1),on(t,b,o0)],[dx,0,dz],nu,c);
          quad(H,[on(t,y0-1.6,-.9),on(t,y0-1.6,2.8),on(t,y1+1.6,2.8),on(t,y1+1.6,-.9)],[dx,0,dz],nu,C);F(.35,1.55,y0,y0+.12,C);F(.35,1.55,y1-.12,y1,C);F(.35,.47,y0,y1,C);F(1.43,1.55,y0,y1,C);for(let y=y0+.45,q2=0;y<y1-.4;y+=.62,q2++){const e=.6+.55*noise(id+q2*3);F(.62,.62+e*.62,y,y+.14,D);if(q2%2)F(.62,.76,y,y+.38,D);else F(1.14,1.28,y-.02,y+.36,D)}}
        const kB=Math.max(1,Math.round(l/4)),w=l/kB;for(let k=0;k<kB;k++)if(noise(id*3+k+i)<.34){const y=3.1,c2=new T.Color(['#b8372c','#2f6b4f','#d9a441','#2d5c86','#e8e2d4','#6d3246'][Math.floor(noise(id+k*7)*6)]);quad(buf(M.awning,chunk),[on(k*w+.1,y-.55,1.25),on((k+1)*w-.1,y-.55,1.25),on((k+1)*w-.1,y+.1,.05),on(k*w+.1,y+.1,.05)],[n[0]*.45,.9,n[2]*.45],[[0,0],[1,0],[1,1],[0,1]],c2);quad(buf(M.awning,chunk),[on(k*w+.1,y-.8,1.25),on((k+1)*w-.1,y-.8,1.25),on((k+1)*w-.1,y-.55,1.25),on(k*w+.1,y-.55,1.25)],n,[[0,0],[1,0],[1,1],[0,1]],c2)}
        walls.push({a,c,n,dx,dz,l,s:p.s});
      }}
    const shape=R.map(p=>new T.Vector2(p[0],p[1])),grey=.42+.3*noise(id+7);for(const t of T.ShapeUtils.triangulateShape(shape,[])){const P=[t[0],t[1],t[2]].map(i=>R[i]),up=(P[1][0]-P[0][0])*(P[2][1]-P[0][1])-(P[1][1]-P[0][1])*(P[2][0]-P[0][0])<0;for(const v of up?P:[P[0],P[2],P[1]]){Q.P.push(v[0],top,v[1]);Q.N.push(0,1,0);Q.U.push(0,0);Q.C.push(grey,grey*.97,grey*.92)}}
    if(h>9&&noise(id+13)<.7){let x=0,z=0;for(const p of R){x+=p[0]/R.length;z+=p[1]/R.length}const g=new T.BoxGeometry(2.4,2,2.4).translate(x,top+1,z).toNonIndexed(),A=g.attributes;Q.P.push(...A.position.array);Q.N.push(...A.normal.array);Q.U.push(...A.uv.array);for(let i=0;i<36;i++)Q.C.push(.7,.68,.64)}
  }

  /* parks, sand and water */
  const spots=[];
  for(const a of d.areas){const R=[];for(let i=1;i<a.length;i+=2)R.push(new T.Vector2(a[i]/10,a[i+1]/10));const B=buf(a[0]===2?M.water:M.area,''),c=new T.Color(['#5b6b35','#48562c','#fff','#c9b48c'][a[0]]);
    for(const t of T.ShapeUtils.triangulateShape(R,[])){const P=t.map(i=>R[i]),up=(P[1].x-P[0].x)*(P[2].y-P[0].y)-(P[1].y-P[0].y)*(P[2].x-P[0].x)<0;for(const v of up?P:[P[0],P[2],P[1]]){B.P.push(v.x,-.045,v.y);B.N.push(0,1,0);B.U.push(v.x/5,v.y/5);B.C.push(c.r,c.g,c.b)}
      if(a[0]<2&&spots.length<420){const ar=Math.abs((P[1].x-P[0].x)*(P[2].y-P[0].y)-(P[1].y-P[0].y)*(P[2].x-P[0].x))/2;for(let k=0;k<Math.min(60,ar/(a[0]?90:240));k++){let u=Math.random(),v=Math.random();if(u+v>1){u=1-u;v=1-v}const x=P[0].x+(P[1].x-P[0].x)*u+(P[2].x-P[0].x)*v,z=P[0].y+(P[1].y-P[0].y)*u+(P[2].y-P[0].y)*v,[p,m]=nearest(x,z);if(m>12&&m<75)spots.push({x,z,s:p.s})}}}}

  for(const [,b] of bufs){if(!b.P.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.U,2));g.setAttribute('color',new T.Float32BufferAttribute(b.C,3));
    const flat=[M.street,M.zebra,M.area,M.water,M.shade,M.kerb,M.neon,M.halo].includes(b.m),o=add(g,b.m,!flat);if(flat&&b.m!==M.neon&&b.m!==M.halo)low.push(o);if(b.m===M.zebra||b.m===M.shade)o.renderOrder=2}
  {let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of line){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}const g=new T.PlaneGeometry(x1-x0+900,z1-z0+900).rotateX(-q).translate((x0+x1)/2,-.06,(z0+z1)/2),U=g.attributes.uv,P=g.attributes.position;for(let i=0;i<U.count;i++)U.setXY(i,P.getX(i)/2.4,P.getZ(i)/2.4);low.push(add(g,M.ground))}

  /* trees, lamps and parked cars along the kerb, plus trees in the parks; one instanced mesh for each kind and stretch */
  const put=new Map(),place=(kind,s,x,z,ry,k=1,tint)=>{const key=kind+':'+Math.floor(s/CH);if(!put.has(key))put.set(key,[]);put.get(key).push({x,z,ry,k,tint})};
  const palm=palmsAt(cc,d.lat,d.lon),PAINT=['#c9cbcc','#f2f2ef','#26282b','#7a1f1f','#2f4a63','#6d7276','#b9a98a'];let n=0;
  for(let s=6;s<way.len;s+=6.5){for(const e of[-1,1]){n++;const p=way.at(s),R=o=>[p.x-p.dz*o*e,p.z+p.dx*o*e],ry=Math.atan2(-p.dx,-p.dz),r=noise(n*1.7);if(near(p.x,p.z,8))continue;
    const kind=(n>>1)%5;if(kind===0){const[x,z]=R(8.35);place('lamp',s,x,z,ry+(e>0?0:Math.PI))}
    else if(kind===2||kind===4&&r<.5){const[x,z]=R(palm?9:9.1),t=palm&&r<.45?'palm'+(n%4):'tree';place(t,s,x,z,noise(n)*6,t==='tree'?.72+.25*r:.8+.3*r)}
    else if(r<.62){const[x,z]=R(8.7);place('car',s,x,z,ry+(e>0?0:Math.PI),1,PAINT[Math.floor(noise(n+.3)*PAINT.length)])}
    else if(r<.76){const[x,z]=R(9.9);place('bench',s,x,z,ry+(e>0?0:Math.PI))}else if(r<.86){const[x,z]=R(8.2);place('bin',s,x,z,0)}else for(const k of[-2,-.7,.7,2]){const p=way.at(s+k);place('post',s,p.x-p.dz*8.05*e,p.z+p.dx*8.05*e,0)}}}
  for(const j of junctions)if(noise(j.s)<.7){const p=way.at(j.s+j.w+4.8);place('signal',j.s,p.x-p.dz*8,p.z+p.dx*8,Math.atan2(-p.dx,-p.dz))}
  for(const t of spots)place('tree',t.s,t.x,t.z,noise(t.x)*6,.9+.6*noise(t.z));
  const o=new T.Object3D();for(const [key,list] of put){const parts=props[key.split(':')[0]];for(const [g,m,shade=true] of parts){const im=new T.InstancedMesh(g,m,list.length);list.forEach((v,i)=>{o.position.set(v.x,-.02,v.z);o.rotation.set(0,v.ry,0);o.scale.setScalar(v.k);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(v.tint)im.setColorAt(i,col.set(v.tint))});im.computeBoundingSphere();im.castShadow=shade;im.receiveShadow=true;root.add(im);made.push(im)}}

  /* real shop names on the walls and real street names at the corners */
  const cells=[],W=8,H=32,seen=new Set();
  for(const [i,side,name] of d.shops){if(cells.length>199)break;const s=way.metre(i),p=way.at(s),rx=-p.dz*side,rz=p.dx*side;let hit=null;
    for(const w of walls){if(Math.abs(w.s-s)>40)continue;const den=rx*-w.n[0]+rz*-w.n[2];if(den<.3)continue;const t=((w.a[0]-p.x)*-w.n[0]+(w.a[1]-p.z)*-w.n[2])/den;if(t<5||t>30||hit&&t>hit.t)continue;const k=(w.c[0]-p.x-rx*t)*w.dx+(w.c[1]-p.z-rz*t)*w.dz;if(k<0||k>w.l)continue;hit={t,k,w}}
    if(!hit||hit.w.l<4)continue;const sw=Math.min(4.6,hit.w.l-.4),c=Math.max(sw/2+.2,Math.min(hit.w.l-sw/2-.2,hit.k)),w=hit.w,spot=Math.round(s/5)+':'+side;if(seen.has(spot))continue;seen.add(spot);cells.push({name,shop:true,P:[[c-sw/2,3.45],[c+sw/2,3.45],[c+sw/2,3.45+sw/4],[c-sw/2,3.45+sw/4]].map(([t,y])=>[w.c[0]-w.dx*t+w.n[0]*.27,y,w.c[1]-w.dz*t+w.n[2]*.27]),n:w.n})}
  for(const j of junctions){if(!j.name||cells.length>W*H-1)continue;const p=way.at(j.s-j.w-5.2),o=8.4,f=(r,y)=>[p.x-p.dz*r,y,p.z+p.dx*r];cells.push({name:j.name,P:[f(o-1.7,3.1),f(o+1.7,3.1),f(o+1.7,3.95),f(o-1.7,3.95)],n:[-p.dx,0,-p.dz],pole:f(o,0)})}
  let atlas=null;
  if(cells.length){const green=['US','CA','JP','AU','IL'].includes(cc)&&cc!=='IL';
    atlas=canvas(2048,2048,c=>{c.textAlign='center';c.textBaseline='middle';cells.forEach((e,i)=>{const x=i%W*256,y=(i/W|0)*64,k=noise(i*3.1+7);
      c.fillStyle=e.shop?['#1c1f22','#7b1f24','#f3efe6','#123f52','#2d4a34','#e8b23a','#fff','#40275a'][k*8|0]:green?'#0b6b3a':'#15508c';c.fillRect(x,y,256,64);const light=e.shop&&[2,5,6].includes(k*8|0);if(!e.shop){c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(x+4,y+4,248,56)}
      let f=38;c.fillStyle=light?'#1b1d20':'#fff';do{c.font=`800 ${f}px Assistant,Cairo,Arial,sans-serif`;f-=2}while(f>12&&c.measureText(e.name).width>232);c.fillText(e.name,x+128,y+34)})});
    const B={P:[],N:[],U:[],C:[]};cells.forEach((e,i)=>{const u=i%W/W,v=1-((i/W|0)+1)/H;quad(B,e.P,e.n,[[u,v],[u+1/W,v],[u+1/W,v+1/H],[u,v+1/H]],col.set('#fff'))});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(B.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(B.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(B.U,2));const m=signs(atlas);add(g,m);made.push(atlas,m);
    const poles=cells.filter(e=>e.pole);if(poles.length){const pg=new T.CylinderGeometry(.05,.06,3.95,8).translate(0,1.95,0),im=new T.InstancedMesh(pg,props.lamp[0][1],poles.length);poles.forEach((e,i)=>{o.position.set(e.pole[0],0,e.pole[2]);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.computeBoundingSphere();{const c=new T.BufferAttribute(new Float32Array(pg.attributes.position.count*3).fill(.35),3);pg.setAttribute('color',c)}root.add(im);made.push(pg,im)}}

  const names=d.names.map(([i,n,l])=>[way.metre(i),n,l]);
  return{way,root,flat:low,start:way.metre(d.start),end:way.len-60,
    where(s){let k=names[0];for(const n of names)if(n[0]<=s+4)k=n;return k},
    /* puts the city around a car that is s metres along, and hands the line to the shaders */
    move(s,path){const p=way.at(s),rx=-p.dz,rz=p.dx;root.matrix.set(rx,0,rz,-(rx*p.x+rz*p.z),0,1,0,0,-p.dx,0,-p.dz,p.dx*p.x+p.dz*p.z,0,0,0,1);root.matrixWorldNeedsUpdate=true;
      for(let i=0;i<PATH;i++){const a=way.at(s-BACK+i*GAP),x=a.x-p.x,z=a.z-p.z;path[i].set(rx*x+rz*z,-p.dx*x-p.dz*z,rx*a.dx+rz*a.dz,-p.dx*a.dx-p.dz*a.dz)}return p},
    dispose(){for(const x of made)x.dispose?.();root.removeFromParent()}};
}
