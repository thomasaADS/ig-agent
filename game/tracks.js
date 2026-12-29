/* Tracks of our own next to the coast road and the real streets: a rally through the canyon, a race at sea on jet skis, and the
   worlds of worlds.js. A track is kept as a place whose street is ~dirt, ~sea and so on, so rooms, links and the saved game need nothing new. */
import * as T from 'three';
import {seaNight} from './night.js';

export const TRACKS=Object.fromEntries(['dirt','sea','air','ice','space','lava','jungle','neon','canyon','fleet','thunder','skyline'].map((k,i)=>[k,{lat:0,lon:i+1,street:'~'+k,city:'',cc:''}]));
export const trackOf=p=>p?.street?.[0]==='~'&&Object.hasOwn(TRACKS,p.street.slice(1))?p.street.slice(1):'';
const Q=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];

/* the swell; the shader below has the same sum */
export const swell={uAt:{value:0},uSec:{value:0}};
export function swellAt(x,z){const d=z-swell.uAt.value,t=swell.uSec.value,k=Math.max(0,1-Math.abs(x)/60);return k*(.27*Math.sin(d*.21+x*.07+t*1.5)+.12*Math.sin(x*.5-d*.33+t*1.9)+.05*Math.sin(d*.9+x*.3+t*2.6))}

export function makeTracks({kit,scene,curved,canvas,spot,tile,strip,prop,build,box,cyl,ball,side,paint,metal,cliffA,cliffB,stone,tufts,palms,boat,rolling,LEN,wet,uTide,windowFont}){
  /* ---------- things to jump off ---------- */
  const slope=.198,tread=(c1,c2)=>[0,1,2,3,4].flatMap(i=>[-1,1].map(e=>[box(1.5,.05,.42),i%2?c1:c2,[e*.8,.16+i*.232,2.5-i*1.18],[slope,e*.55,0]]));
  const RAMP={
    road:build([[side([[3.1,.02],[-2.9,1.25],[-2.9,.02]],3.5,.03),'#343b41'],...tread('#ffc02e','#ffc02e'),...[-1,1].map(e=>[box(.1,.16,6.1),'#e8e6df',[e*1.75,.72,.1],[slope,0,0]]),...[-1.3,0,1.3].map(x=>[box(.12,1.1,.12),'#8f969b',[x,.55,-2.85]])]),
    dirt:build([[side([[3.6,-.05],[1.5,.35],[-2.2,1.2],[-2.9,1.2],[-4,-.05]],4,.14),'#8a5f3b'],...[0,1,2,3,4,5,6].map(i=>[box(3.3,.09,.5),i%2?'#b08a5c':'#9c774b',[0,.36+i*.128,1.75-i*.62],[slope+.02,0,0]]),...[-1,1].flatMap(e=>[[cyl(.05,.06,2.2,8),'#d9d5cb',[e*1.95,1.1,-2.4]],[box(.02,.42,.7),'#c8321f',[e*1.95,1.95,-2.75]]])]),
    sea:build([[side([[3.3,-.25],[-2.8,1.15],[-3,1],[-3,-.25]],3.4,.2),'#f3f1ea'],...[0,1,2].map(i=>[box(3.1,.06,.7),'#d92b20',[0,.3+i*.42,1.55-i*1.82],[slope+.03,0,0]]),...[-1,1].map(e=>[new T.CapsuleGeometry(.3,5.4,6,14),'#ffb319',[e*1.72,.42,.1],[Q+slope,0,0]])])};

  /* ---------- jet ski with a rider, and a speedboat; pure white is where the paint goes ---------- */
  const tube=(a,b,r,c)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CapsuleGeometry(r,Math.max(.01,d.length()-r*.4),5,10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));const m=A.add(B).multiplyScalar(.5);return[g,c,[m.x,m.y,m.z]]};
  const suit='#15181b',limbs=[-1,1].flatMap(e=>[tube([e*.27,1.98,.42],[e*.5,1.66,.12],.075,suit),tube([e*.5,1.66,.12],[e*.44,1.5,-.38],.065,suit),tube([e*.14,1.24,.72],[e*.36,1.18,.16],.115,suit),tube([e*.36,1.18,.16],[e*.44,.74,.42],.09,suit),[box(.16,.1,.32),'#e8e6df',[e*.45,.68,.34]]]);
  const ski=build([[side([[-2.25,.86],[-1.9,.42],[-1.1,.08],[1.75,.06],[1.95,.5],[1.8,.68]],1.12,.16),'#fff'],[side([[-2,.78],[-1.7,.95],[-.75,1.2],[-.45,1.2],[-.2,.8],[1.75,.72],[1.8,.6]],.78,.12),'#fff'],[side([[-2.05,.6],[-1.9,.5],[1.85,.42],[1.86,.56]],1.24,.05),'#1b1e21'],[side([[-.3,.82],[-.05,1.06],[.55,1.08],[.75,1.17],[1.35,1.17],[1.5,.78]],.46,.09),'#1d2023'],
    [side([[-1.2,1.1],[-.72,1.42],[-.66,1.4],[-.95,1.08]],.5,.03),'#3e5560'],tube([0,1.1,-.62],[0,1.46,-.4],.07,'#2a2e31'),[cyl(.035,.035,1,10),'#17191b',[0,1.48,-.38],[0,0,Q]],...[-1,1].map(e=>[cyl(.05,.05,.24,10),'#e2531f',[e*.44,1.48,-.38],[0,0,Q]]),...[-1,1].map(e=>[box(.34,.14,1.2),'#23272b',[e*.6,.66,.95]]),...[-1,1].map(e=>[box(.03,.12,1.7),'#e2531f',[e*.58,.72,-.4],[.05,0,0]]),
    tube([0,1.36,.72],[0,1.96,.42],.21,'#e2531f'),[box(.46,.09,.34),'#17191b',[0,1.66,.56],[-.46,0,0]],[ball(.2,3),'#fff',[0,2.29,.3]],[box(.3,.12,.16),'#0d1012',[0,2.3,.15]],...limbs]);
  const yacht=build([[side([[-3.9,1.55],[-3.1,.7],[-1.9,.1],[3,.05],[3.2,1.05],[3,1.2],[-1,1.35]],2.3,.2),'#fff'],[side([[-3.6,1.3],[-3.3,1],[3.16,.7],[3.18,.86]],2.42,.05),'#1d2023'],[side([[-1.6,1.3],[-.6,2.15],[-.5,2.12],[-1.2,1.25]],1.8,.04),'#33464f'],[box(1.7,.35,2),'#cfc9bb',[0,1.25,1.2]],[box(1.5,.5,.5),'#8a5a33',[0,1.5,.4]],...[-.5,.5].map(x=>[box(.45,.85,.6),'#20262a',[x,1.2,3.3]]),...[-.9,.9].map(x=>[cyl(.03,.03,.9,8),'#c9cdd0',[x,1.75,2.4]]),[box(1.86,.05,.05),'#c9cdd0',[0,2.2,2.4]],tube([0,1.5,1],[0,2.05,.95],.2,'#2b52a8'),[ball(.19,2),'#c99a73',[0,2.35,.93]]]);
  /* tinted with the material's colour, but only where it is white */
  const tintM=col=>curved(new T.MeshStandardMaterial({vertexColors:true,color:col||'#fff',roughness:.3,metalness:.12,side:T.DoubleSide,envMapIntensity:1.2}),{key:'tint',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','if(min(vColor.r,min(vColor.g,vColor.b))<.96)diffuseColor.rgb=vColor.rgb;')}});
  const wakeT=canvas(256,512,(c,w,h)=>{for(let i=0;i<1100;i++){const t=Math.random(),e=pick([-1,1]),arm=Math.random()<.72,x=w/2+(arm?e*(10+t*98)+rnd(-9,9)*(1+t):rnd(-1,1)*(14+t*36));spot(c,x,t*h,rnd(2,11),`rgba(240,250,250,${rnd(.15,.6)*(1-t)**1.1})`,.6)}}),wakeM=curved(new T.MeshBasicMaterial({map:wakeT,transparent:true,depthWrite:false,opacity:.85,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),{light:true});
  const wake=(w=5,l=13)=>{const m=new T.Mesh(new T.PlaneGeometry(w,l,1,8).rotateX(-Q),wakeM);m.position.set(0,.2,l/2+.6);m.frustumCulled=false;return m};

  /* ---------- the canyon ---------- */
  const dirt=new T.Group(),sea=new T.Group();dirt.visible=sea.visible=false;scene.add(dirt,sea);
  const clay=(w,col)=>new T.MeshStandardMaterial({map:tile(kit.sand,w,LEN,9,9,true),normalMap:tile(kit.sandN,w,LEN,9,9),roughness:.97,color:col});
  for(const e of[-1,1])strip(300,e*157.2,-.06,clay(300,'#c98f63'),9,{},dirt);
  const mud=canvas(1024,2048,(c,w,h)=>{const m=w/15;c.filter='sepia(.7) saturate(1.25) brightness(.52)';for(let x=0;x<3;x++)for(let y=0;y<6;y++)c.drawImage(kit.sand.image,x*w/3,y*h/6,w/3+1,h/6+1);c.filter='none';
    for(const L of[-4.6,-1.5,1.7,4.7])for(const s of[-.8,.8]){for(let i=0;i<4;i++){const x=w/2+(L+s+rnd(-.12,.12))*m,g=c.createLinearGradient(x-26,0,x+26,0);g.addColorStop(0,'rgba(48,28,15,0)');g.addColorStop(.5,'rgba(48,28,15,.26)');g.addColorStop(1,'rgba(48,28,15,0)');c.fillStyle=g;c.fillRect(x-26,0,52,h)}for(let y=0;y<h;y+=16){c.fillStyle=`rgba(30,17,9,${rnd(.05,.3)})`;c.fillRect(w/2+(L+s)*m-14,y,28,6)}}
    for(let i=0;i<2600;i++){const e=Math.random()**1.7*150,x=Math.random()<.35?rnd(0,w):Math.random()<.5?e:w-e,y=rnd(0,h),r=rnd(1,4.5);c.fillStyle='rgba(30,18,10,.5)';c.beginPath();c.arc(x+1,y+1.5,r,0,7);c.fill();c.fillStyle=pick(['#a8805a','#8b6546','#c29b73','#7a5a40']);c.beginPath();c.arc(x,y,r,0,7);c.fill()}});
  mud.wrapS=mud.wrapT=T.RepeatWrapping;mud.repeat.set(1,LEN/20);const at=rolling.length;strip(15,0,0,new T.MeshStandardMaterial({map:mud,normalMap:tile(kit.sandN,15,LEN,4,4),normalScale:new T.Vector2(1.3,1.3),roughness:.95}),4,{key:'wet',more:wet(1)},dirt);rolling[at][1]=20;
  for(const e of[-1,1]){const g=new T.PlaneGeometry(2.6,LEN,8,150).rotateX(-Q),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/1.3,z=p.getZ(i);p.setY(i,Math.max(0,1-u*u)*(.5+.13*Math.sin(z*Math.PI*2/12.5)+.07*Math.sin(z*Math.PI*2/5+e)))}g.computeVertexNormals();const m=new T.Mesh(g,curved(clay(2.6,'#a56f48')));m.position.set(e*8.3,-.05,-120);m.receiveShadow=true;m.frustumCulled=false;dirt.add(m);rolling.push([m.material.map,9],[m.material.normalMap,9])}
  const D=(...a)=>prop(...a,dirt),tyres=(b=>[[b,paint]])(build([0,1,2].flatMap(i=>[-.62,.62].map(x=>[new T.TorusGeometry(.4,.2,10,20),i%2?'#ece8dd':'#17191b',[x,.2+i*.38,0],[Q,0,0]])))),
    cactus=(b=>[[b,paint]])(build([tube([0,0,0],[0,3.4,0],.3,'#5c7040'),tube([0,1.5,0],[.95,1.7,0],.2,'#66794a'),tube([.95,1.7,0],[.95,2.9,0],.2,'#66794a'),tube([0,1,0],[-.8,1.2,0],.18,'#54683a'),tube([-.8,1.2,0],[-.8,2.1,0],.18,'#54683a')])),
    flag=(b=>[[b,paint]])(build([[cyl(.05,.07,3.6,8),'#d9d5cb',[0,1.8,0]],[box(.03,.9,1.3),'#e2531f',[0,3.05,.68]],[box(.04,.3,1.3),'#ffc02e',[0,3.05,.68]]]));
  const sign=canvas(1024,160,(c,w,h)=>{c.fillStyle='#c8321f';c.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<2;j++)for(const x of[0,w-128]){c.fillStyle=(i+j)%2?'#fff':'#14171a';c.fillRect(x+i*16,j?h-16:0,16,16)}c.fillStyle='#fff';c.font='700 128px '+windowFont;c.textAlign='center';c.textBaseline='middle';c.fillText('CANYON RALLY',w/2,h/2+8)}),signM=curved(new T.MeshStandardMaterial({map:sign,roughness:.7,side:T.DoubleSide}));
  const gate=[[build([...[-1,1].flatMap(e=>[[box(.35,10.6,.35),'#3b4248',[e*9.2,5.3,-.3]],[box(.35,10.6,.35),'#3b4248',[e*9.2,5.3,.6]],[box(.7,.5,1.4),'#777d82',[e*9.2,.2,.15]]]),[box(18.6,.18,.18),'#3b4248',[0,10.5,.6]]]),metal],[new T.PlaneGeometry(17.8,2.4).translate(0,9.4,.75),signM]];
  D(gate,0,-60,1,0,0,true);
  for(let i=0;i<8;i++){for(const e of[-1,1]){D(cliffA,e*rnd(33,40),16-i*30,[rnd(2,2.6),rnd(2.4,4.2),2.1],-e*Q+rnd(-.15,.15),-1,true);D(cliffB,e*rnd(20,27),2-i*30+e*7,rnd(1.3,2.2),-e*Q+rnd(-.5,.5),-.6,true)}}
  for(let i=0;i<12;i++){D(cactus,pick([-1,1])*rnd(12,19),18-i*20,rnd(.7,1.25),rnd(0,6),0,true);D(tufts[i%2],-9.8,8-i*20,1,Math.PI,0,false);if(i%2)D(tufts[0],9.8,-i*20,1,0,0,false);D(stone,pick([-1,1])*rnd(10.5,17),12-i*20,rnd(.35,1.1),rnd(0,6),-.15,true)}
  for(let i=0;i<12;i++){D(tyres,-8.1,14-i*20,.8,rnd(-.2,.2)+Q,.3,true);if(i%2)D(tyres,8.1,6-i*20,.8,rnd(-.2,.2)+Q,.3,true);D(flag,pick([-1,1])*9.6,2-i*20,1,rnd(-.4,.4),0,true)}

  /* ---------- open sea ---------- */
  {const g=new T.PlaneGeometry(2,LEN,64,220).rotateX(-Q),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i);p.setX(i,u*22+Math.sign(u)*Math.abs(u)**4*330)}
    const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,p.getX(i)/500+.5);
    const N=tile(kit.waves,500,LEN,21,21),m=new T.Mesh(g,curved(new T.MeshStandardMaterial({color:'#053e4d',normalMap:N,normalScale:new T.Vector2(.36,.36),roughness:.2,envMapIntensity:.85}),{key:'open',more:s=>{Object.assign(s.uniforms,swell,{uTide});
      s.vertexShader='uniform float uAt,uSec;varying float vUp;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      {vec3 g=(modelMatrix*vec4(position,1.)).xyz;float d=g.z-uAt,k=max(0.,1.-abs(g.x)/60.),A=.27*cos(d*.21+g.x*.07+uSec*1.5),B=.12*cos(g.x*.5-d*.33+uSec*1.9),C=.05*cos(d*.9+g.x*.3+uSec*2.6);objectNormal=normalize(vec3(-k*1.5*(A*.07+B*.5+C*.3),1.,-k*1.5*(A*.21-B*.33+C*.9)));}`).replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 g=(modelMatrix*vec4(position,1.)).xyz;float d=g.z-uAt,k=max(0.,1.-abs(g.x)/60.);vUp=k*(.27*sin(d*.21+g.x*.07+uSec*1.5)+.12*sin(g.x*.5-d*.33+uSec*1.9)+.05*sin(d*.9+g.x*.3+uSec*2.6));transformed.y+=vUp;}`);
      s.fragmentShader='uniform float uTide;varying float vUp;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz','mix(texture2D(normalMap,vNormalMapUv+vec2(uTide,uTide*.6)).xyz,texture2D(normalMap,vNormalMapUv*2.7-vec2(uTide*1.6,0.)).xyz,.45)')).replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 o=vec2(vRoad.x,vRoad.z-uDist);float reef=vn(o*.03);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.27,.3),smoothstep(.4,.85,reef)*.6);diffuseColor.rgb+=vec3(.01,.2,.17)*smoothstep(.05,.4,vUp);float f=vn(o*vec2(.9,.55)+uClock*.25)*vn(o*2.6-uClock*.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.88,.88),smoothstep(.42,.6,f+vUp*.6-.08)*.75);}`).replace('#include <opaque_fragment>',seaNight)}}));
    m.position.set(0,0,-120);m.frustumCulled=false;m.receiveShadow=true;sea.add(m);rolling.push([N,21])}
  const O=(...a)=>prop(...a,sea),buoy=c=>[[build([[new T.SphereGeometry(.55,20,14),c,[0,.3,0]],[cyl(.2,.34,.7,14),'#f3f1ea',[0,.95,0]],[cyl(.05,.05,.6,8),'#2a2e31',[0,1.5,0]],[ball(.1,2),'#ffd23f',[0,1.85,0]]]),paint]],red=buoy('#d92b20'),yellow=buoy('#ffb319'),float=[];
  for(let i=0;i<24;i++)for(const e of[-1,1])float.push(O(i%2?red:yellow,e*7.7,20-i*10,1,0,0,true));
  const isle=(x,z,s)=>{for(let i=0;i<5;i++)O(stone,x+rnd(-7,7)*s,z+rnd(-6,6)*s,rnd(1.6,3.4)*s,rnd(0,6),-1.1,false);O(cliffB,x,z,1.5*s,rnd(0,6),-1.6,false);for(let i=0;i<4;i++)O(palms[i],x+rnd(-6,6)*s,z+rnd(-5,5)*s,rnd(.8,1.1),rnd(0,6),1.1,false)};
  isle(-31,-10,1);isle(36,-75,1.3);isle(-46,-130,1.5);isle(29,-175,1);
  for(let i=0;i<7;i++)O(boat,pick([-1,1])*rnd(17,60),8-i*34,rnd(1,1.7),rnd(0,6),-.3,false);
  for(let i=0;i<10;i++)O(stone,pick([-1,1])*rnd(10.5,16),4-i*24,rnd(.5,1.2),rnd(0,6),-.5,false);
  const light=[[build([[cyl(1.5,2.3,11,24),'#f3f1ea',[0,7,0]],...[4,8.4].map(y=>[cyl(y>5?1.72:2.06,y>5?1.86:2.2,1.9,24),'#c8321f',[0,y,0]]),[cyl(2.1,2.1,.3,24),'#2a2e31',[0,12.6,0]],[cyl(1.1,1.1,1.6,16),'#ffe9a8',[0,13.5,0]],[new T.ConeGeometry(1.5,1.3,20),'#c8321f',[0,14.9,0]]]),paint]];O(light,-31,-10,1,0,.5,false);

  return{RAMP,ski,yacht,tintM,wake,show(t){dirt.visible=t==='dirt';sea.visible=t==='sea'},float(){for(const b of float){b.position.y=swellAt(b.position.x,b.position.z)-.12;b.rotation.z=Math.sin(swell.uSec.value*1.3+b.position.z)*.12}}}}
