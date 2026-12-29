/* Riding on the water: the wake that stays where we drove, the sheets of spray at the bow, the jet of water at the back,
   rings where something falls in, dolphins next to the course, and drops on the lens. */
import * as T from 'three';
import {swellAt} from './tracks.js';
const Q=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function makeRide({scene,curved,canvas,spot,build,paint,grit,lens}){
  const soft={transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide},mat=(map,o={})=>curved(new T.MeshBasicMaterial({map,...soft,...o}),{light:true});
  /* foam: lace that is dense at the edges of the wake and thin in the middle */
  const foamT=canvas(256,512,(c,w,h)=>{for(let i=0;i<4200;i++){const e=Math.random()<.45,x=e?(Math.random()<.5?1:-1)*(.8+rnd(-.13,.13)+rnd(-.05,.05))*w/2+w/2:w/2+(Math.random()+Math.random()-1)*w*.36,y=rnd(0,h),r=rnd(1.5,e?10:7);for(const o of[-h,0,h])spot(c,x,y+o,r,`rgba(255,255,255,${rnd(.12,e?.62:.32)})`,.65)}});foamT.wrapT=T.RepeatWrapping;
  const wakeM=mat(foamT,{polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  /* streaks of flying water, thick at the bottom and torn at the top; it repeats along the boat */
  const sprayT=canvas(256,256,(c,w,h)=>{for(let i=0;i<2600;i++){const t=Math.random()**1.4,x=rnd(0,w),y=h-t*h*.92,l=rnd(6,30)*(1-t*.5);c.strokeStyle=`rgba(255,255,255,${rnd(.2,.75)*(1-t)**.6})`;c.lineWidth=rnd(.8,4)*(1-t*.6);for(const o of[-w,0,w]){c.beginPath();c.moveTo(x+o,y);c.lineTo(x+o+l*.8,y-l*.5);c.stroke()}}for(let i=0;i<700;i++){const x=rnd(0,w),y=h-Math.random()**1.3*h*.95;spot(c,x,y,rnd(1,3.4),`rgba(255,255,255,${rnd(.3,.8)})`,.5)}});sprayT.wrapS=T.RepeatWrapping;
  const sprayM=mat(sprayT,{opacity:.95});

  /* ---------- the wake: a strip through the points where the boat has been ---------- */
  const N=42,STEP=.75;
  function trail(){const g=new T.BufferGeometry(),P=new Float32Array(N*3*3),U=new Float32Array(N*3*2),C=new Float32Array(N*3*4).fill(1),I=[];for(let i=0;i<N-1;i++)for(let j=0;j<2;j++){const a=i*3+j;I.push(a,a+3,a+1,a+1,a+3,a+4)}
    g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('color',new T.BufferAttribute(C,4));g.setIndex(I);const m=new T.Mesh(g,wakeM);m.frustumCulled=false;m.renderOrder=1;scene.add(m);let pts=[],gone=0;
    return{m,clear(){pts=[];m.visible=false},free(){scene.remove(m);g.dispose()},
      step(x,z,run,on,wide=1){gone+=run;for(const p of pts){p.z+=run;p.age+=run}if(!pts.length||pts[0].z-z>STEP||pts[0].z<z)pts.unshift({x,z,s:on?1:0,at:gone,age:0});if(pts.length>N-1)pts.length=N-1;
        m.visible=pts.length>2;if(!m.visible)return;const all=[{x,z,s:on?1:0,at:gone,age:0},...pts];
        for(let i=0;i<N;i++){const p=all[Math.min(i,all.length-1)],w=(.55+1.9*(1-Math.exp(-p.age*.13))+p.age*.045)*wide,a=p.s*Math.min(1,.5+p.age*.6)*(1-i/(N-1))**.7,o=all[Math.max(0,Math.min(i,all.length-1)-1)],q=all[Math.min(i+1,all.length-1)],lean=clamp((q.x-o.x)/Math.max(.3,q.z-o.z),-1.2,1.2);
          for(let j=0;j<3;j++){const e=j-1,k=i*3+j,X=p.x+e*w,Z=p.z-e*lean*w;P[k*3]=X;P[k*3+1]=swellAt(X,Z)+.07+(e?.07:0);P[k*3+2]=Z;U[k*2]=j/2;U[k*2+1]=-p.at/9;C[k*4+3]=a}}
        for(const k of['position','uv','color'])g.attributes[k].needsUpdate=true}}}

  /* ---------- spray that belongs to a boat: two wings at the bow and a fountain behind it ---------- */
  function sheet(path,wide,segs=14){const P=[],U=[],C=[],I=[];for(let i=0;i<=segs;i++){const t=i/segs,[x,y,z,ox,oy]=path(t),a=Math.sin(Math.min(1,t*3.2)*Q)*(1-t)**.8;P.push(x,y,z,x+ox*wide,y+oy*wide,z+.25);U.push(t*1.3,0,t*1.3,1);C.push(1,1,1,a,1,1,1,a*.75);if(i<segs){const k=i*2;I.push(k,k+1,k+2,k+2,k+1,k+3)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setIndex(I);return g}
  const wingG=[-1,1].map(e=>sheet(t=>[e*(.45+t*2.5),.12,-1.1+t*2.5,e*(.55+t*.9),.75+.95*Math.sin(t*2.9)],1.2));
  const jetG=[-1,0,1].map(e=>sheet(t=>[e*(.12+t*.9)-.35,.25+4.6*t*(1-t)*.9,2+t*6.5,.7+t*.8,.35],1));
  function plume(){const G=new T.Group(),wings=wingG.map(g=>new T.Mesh(g,sprayM)),jet=jetG.map(g=>new T.Mesh(g,sprayM));for(const m of[...wings,...jet]){m.frustumCulled=false;m.renderOrder=2;G.add(m)}
    return{G,set(v,turn,boost,beat){const k=clamp((v-8)/38,0,1.25);G.visible=k>0;wings.forEach((m,i)=>{const e=i?1:-1,s=k*(.75+clamp(turn*e*.05,-.45,.9)+beat);m.scale.set(1+s*.35,Math.max(.01,s*1.3),1)});jet.forEach((m,i)=>m.scale.set(1,Math.max(.01,k*(boost?1.25:.55)*(i===1?1:.7)),boost?1.25:.8))}}}

  /* ---------- a ring where something hit the water ---------- */
  const ringT=canvas(256,256,(c,w)=>{for(let i=0;i<900;i++){const a=rnd(0,6.3),d=w*(.4+.055*(Math.random()+Math.random()-1));spot(c,w/2+Math.cos(a)*d,w/2+Math.sin(a)*d,rnd(2,8),`rgba(255,255,255,${rnd(.15,.6)})`,.6)}}),rings=Array.from({length:6},()=>{const g=new T.PlaneGeometry(2,2).rotateX(-Q),m=new T.Mesh(g,curved(new T.MeshBasicMaterial({map:ringT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),{light:true}));m.visible=false;m.frustumCulled=false;m.t=9;scene.add(m);return m});let ri=0;
  const hit=(x,z,s=1)=>{const m=rings[ri=(ri+1)%rings.length];m.t=0;m.s=s;m.position.set(x,.2,z);grit(x,z,Math.round(9*s),1.5*s)};

  /* ---------- dolphins ---------- */
  const skin='#4f6776',D=build([[new T.SphereGeometry(1,22,16).scale(.3,.33,1.15),skin,[0,0,0]],[new T.SphereGeometry(1,18,12).scale(.25,.24,.95),'#c9d4d8',[0,-.12,-.1]],[new T.SphereGeometry(1,14,10).scale(.24,.24,.42),skin,[0,.03,-.92]],[new T.CapsuleGeometry(.075,.3,5,10),skin,[0,-.06,-1.38],[Q,0,0]],[new T.ConeGeometry(.2,.5,10).scale(.28,1,1),skin,[0,.46,.18],[.6,0,0]],[new T.ConeGeometry(.16,1.1,12),skin,[0,0,1.3],[Q,0,0]],...[-1,1].flatMap(e=>[[new T.ConeGeometry(.15,.55,8).scale(1,1,.25),skin,[e*.38,-.2,-.35],[Q,0,-e*1.9]],[new T.ConeGeometry(.16,.55,8).scale(1,1,.22),skin,[e*.24,.02,1.82],[Q,0,-e*1.15]]])]);
  const pod=Array.from({length:3},(_,i)=>{const m=new T.Mesh(D,paint);m.castShadow=true;m.frustumCulled=false;m.visible=false;m.scale.setScalar(1.25-i*.12);scene.add(m);return{m,x:0,z:99,t:-i*.45,up:false}});let rest=3;
  function dolphins(dt,run){if((rest-=dt)<0&&pod.every(d=>d.z>12)){const e=Math.random()<.5?-1:1,x=e*rnd(9.3,11.5);pod.forEach((d,i)=>{d.x=x+e*i*1.3;d.z=-62-i*4;d.t=-i*.4;d.up=false});rest=rnd(9,15)}
    for(const d of pod){d.m.visible=d.z<12;if(!d.m.visible)continue;d.z+=run*.62;d.t+=dt;const p=((d.t%1.7)+1.7)%1.7/1.15,out=d.t>0&&p<1,y=out?Math.sin(p*Math.PI)*2.1-.35:-1.4;if(out!==d.up){d.up=out;if(d.z>-70)hit(d.x,d.z-(out?1:-.5),.7)}d.m.position.set(d.x,y,d.z);d.m.rotation.set(out?(.5-p)*1.9:0,0,0)}}

  /* ---------- drops on the lens ---------- */
  const L=lens.getContext('2d');let drops=[],clean=true;
  function wet(n){for(let i=0;i<n;i++)drops.push({x:Math.random(),y:Math.random()*.9,r:rnd(3,13)*(Math.random()<.2?1.7:1),t:0,m:rnd(.7,1.8),v:rnd(0,.05)});if(drops.length>46)drops.splice(0,drops.length-46)}
  function drawLens(dt){if(!drops.length){if(!clean){L.clearRect(0,0,lens.width,lens.height);clean=true}return}clean=false;const w=lens.width=Math.round(innerWidth/1.5),h=lens.height=Math.round(innerHeight/1.5);
    for(const d of drops){d.t+=dt;d.v+=dt*.08*(d.r/9);d.y+=d.v*dt*2;const a=Math.min(1,(1-d.t/d.m)*1.8);if(a<=0)continue;const x=d.x*w,y=d.y*h,r=d.r*(1+.25*d.t),g=L.createRadialGradient(x-r*.3,y-r*.35,r*.05,x,y,r);g.addColorStop(0,`rgba(255,255,255,${.75*a})`);g.addColorStop(.28,`rgba(255,255,255,${.12*a})`);g.addColorStop(.78,`rgba(190,225,235,${.16*a})`);g.addColorStop(.93,`rgba(255,240,220,${.5*a})`);g.addColorStop(1,'rgba(255,255,255,0)');L.fillStyle=g;L.beginPath();L.ellipse(x,y,r*.92,r*(1.05+d.v*2),0,0,7);L.fill()}
    drops=drops.filter(d=>d.t<d.m&&d.y<1.05)}
  let mine=trail(),now=0;
  return{trail,plume,hit,wet,
    step(dt,run,sea){now+=dt;sprayT.offset.x=-now*2.6%1;for(const m of rings){m.t+=dt;m.visible=sea&&m.t<1.1;if(m.visible){m.position.z+=run;m.position.y=swellAt(m.position.x,m.position.z)+.1;m.scale.setScalar((.6+m.t*3.6)*m.s);m.material.opacity=(1-m.t/1.1)*.9}}
      if(sea)dolphins(dt,run);else for(const d of pod){d.m.visible=false;d.z=99}drawLens(dt)},
    mine,off(){mine.clear();for(const d of pod)d.m.visible=false;for(const m of rings)m.visible=false;drops=[];drawLens(0)}}}
