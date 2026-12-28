/* Explosions, burnt-out cars that tumble along the road, and the parts that fly off them. Only for show: it changes nothing in the race. */
import * as T from 'three';

const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0], Q=Math.PI/2, G=22;

export function makeCrash({scene,curved,beam,canvas,spot,build,metal,paint,sfx,bit,puff,small,path,onCity,shapes,skin,water=()=>null}){
  /* ---------- light, shock ring and burnt road ---------- */
  const lamp=new T.PointLight('#ff9a48',0,46,1.5);scene.add(lamp);let lit=0;
  /* the shaders lay everything along the real street, so the light has to go there as well */
  const spotAt=(x,z)=>{if(!onCity.value)return[x,z];const d=(25-z)/5,P=path.value,i=Math.max(0,Math.min(P.length-2,Math.floor(d))),f=d-i,a=P[i],b=P[i+1],tx=a.z+(b.z-a.z)*f,tz=a.w+(b.w-a.w)*f,l=Math.hypot(tx,tz)||1;return[a.x+(b.x-a.x)*f-tz/l*x,a.y+(b.y-a.y)*f+tx/l*x]};
  const flat=()=>new T.PlaneGeometry(1,1,6,6).rotateX(-Q);
  const ringT=canvas(256,256,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,w*.3,w/2,w/2,w*.5);g.addColorStop(0,'rgba(255,190,120,0)');g.addColorStop(.72,'rgba(255,214,160,.75)');g.addColorStop(.86,'rgba(255,240,215,.9)');g.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
  const burntT=canvas(256,256,(c,w)=>{for(let i=0;i<70;i++){const a=rnd(0,6.3),d=Math.sqrt(Math.random())*w*.3;spot(c,w/2+Math.cos(a)*d,w/2+Math.sin(a)*d,rnd(14,46),`rgba(8,7,6,${rnd(.12,.42)})`,.5)}for(let i=0;i<26;i++){const a=rnd(0,6.3);c.strokeStyle=`rgba(8,7,6,${rnd(.1,.3)})`;c.lineWidth=rnd(2,7);c.beginPath();c.moveTo(w/2+Math.cos(a)*w*.2,w/2+Math.sin(a)*w*.2);c.lineTo(w/2+Math.cos(a)*w*rnd(.32,.48),w/2+Math.sin(a)*w*rnd(.32,.48));c.stroke()}});
  const layer=(n,mat,y)=>Array.from({length:n},()=>{const m=new T.Mesh(flat(),mat());m.position.y=y;m.visible=false;m.frustumCulled=false;scene.add(m);return{m,t:0,all:1,z:0}});
  const rings=layer(3,()=>beam('#fff',{map:ringT}),.09),marks=layer(6,()=>curved(new T.MeshBasicMaterial({map:burntT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{light:true}),.035);
  let ri=0,mi=0;const later=[],after=(t,f)=>later.push({t,f});

  /* ---------- parts: wheels, body panels and bits of glass ---------- */
  const tyre=build([[new T.CylinderGeometry(.34,.34,.24,18),'#141517',[0,0,0],[0,0,Q]],[new T.CylinderGeometry(.21,.21,.26,14),'#8f959a',[0,0,0],[0,0,Q]]]);
  const bent=new T.BoxGeometry(1,.05,.8,3,1,3);{const p=bent.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.16*Math.sin(p.getX(i)*2.6+1)*Math.cos(p.getZ(i)*3.1));bent.computeVertexNormals()}
  const panel=build([[bent,'#fff']]);
  const stock=(g,m,n)=>{const im=new T.InstancedMesh(g,m,n),o=new T.Object3D();o.scale.setScalar(0);o.updateMatrix();for(let i=0;i<n;i++){im.setMatrixAt(i,o.matrix);im.setColorAt(i,new T.Color('#fff'))}im.frustumCulled=false;im.castShadow=!small;im.visible=false;scene.add(im);return{im,o,i:0,all:Array.from({length:n},()=>({t:0}))}};
  const wheels=stock(tyre,paint,small?12:20),plates=stock(panel,metal,small?36:64);
  function part(S,x,y,z,v,pow,size,col){const i=S.i,p=S.all[i];S.i=(i+1)%S.all.length;Object.assign(p,{t:rnd(2.6,4),x,y,z,v:v*rnd(.6,1.25),vx:rnd(-1,1)*pow,vy:rnd(.45,1.15)*pow,vz:rnd(-.6,.6)*pow,s:size,a:rnd(0,6),b:rnd(0,6),c:rnd(0,6),wa:rnd(-13,13),wb:rnd(-9,9),wc:rnd(-13,13)});S.im.setColorAt(i,new T.Color(col));S.im.instanceColor.needsUpdate=true}
  function parts(x,y,z,v,k,col='#5b6166',w=4){for(let i=0;i<w;i++)part(wheels,x+(i%2?.8:-.8),y+.2,z+(i<2?-1.3:1.3),v,6.5*k,1,'#fff');for(let i=0,n=(small?9:16)*k;i<n;i++)part(plates,x+rnd(-.8,.8),y+rnd(.2,1),z+rnd(-1.8,1.8),v,rnd(4,10)*k,Math.random()<.3?rnd(.7,1.15):rnd(.14,.42),Math.random()<.5?col:pick(['#17181a','#2c2f32','#6a7075']))}
  function fly(S,dt,speed){let on=false;S.all.forEach((p,i)=>{if(p.t<=0)return;on=true;p.t-=dt;p.vy-=G*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=(speed-p.v+p.vz)*dt;const low=water(p.x,p.z)<-1e8?-1e9:S===wheels?.33:.06;
      if(p.y<low){p.y=low;if(p.vy<-1.6){p.vy*=-(S===wheels?.52:.32);if(p.s>.6&&p.vy>1.5)puff(p.x,.1,p.z,2,['#ffd27a','#ff9a3c'],3,.4)}else p.vy=0;const k=S===wheels?.88:.6;p.v*=k;p.vx*=k;p.vz*=k;p.wa*=k;p.wb*=k;p.wc*=k}
      p.a+=p.wa*dt;p.b+=p.wb*dt;p.c+=p.wc*dt;if(p.z>18)p.t=0;S.o.position.set(p.x,p.y,p.z);S.o.rotation.set(p.a,p.b,p.c);S.o.scale.setScalar(p.t<=0?0:p.s*Math.min(1,p.t*3));S.o.updateMatrix();S.im.setMatrixAt(i,S.o.matrix)});S.im.visible=on;if(on)S.im.instanceMatrix.needsUpdate=true}

  /* ---------- explosion; k: 1 is a car, .5 a rocket on a car that drives on ---------- */
  function bang(x,y,z,k=1,mark=true){
    const n=small?.6:1;bit(3,x,y+.5,z,0,15*k,'#fff');bit(3,x,y+.3,z,0,7*k,'#ffd9a0');
    for(let i=0;i<20*k*n;i++)bit(1,x+rnd(-.7,.7)*k,y+rnd(0,.9),z+rnd(-1,1)*k,11*k,2.3*k,'#fff');
    for(let i=0;i<16*k*n;i++)bit(2,x+rnd(-1,1)*k,y+rnd(.4,1.6),z+rnd(-1,1)*k,10*k,2.7*k,'#888');
    for(let i=0;i<42*k*n;i++)bit(0,x,y,z,15*Math.sqrt(k),1,pick(['#ffb648','#ffe2a0','#ff7a2a']));
    if(k>.7){after(.11,s=>{for(let i=0;i<9*n;i++)bit(1,x+rnd(-1.6,1.6),y+rnd(1,2.4),z+s+rnd(-1.4,1.4),7,2.1,'#fff')});after(.24,s=>{bit(3,x,y+1,z+s,0,8,'#ffcf90');for(let i=0;i<8*n;i++)bit(1,x+rnd(-1,1),y+rnd(1.6,3.4),z+s+rnd(-1,1),5,1.9,'#fff')})}
    const r=rings[ri++%rings.length];Object.assign(r,{t:.38,all:.38,z,k});r.m.position.x=x;r.m.position.y=water(x,z)<-1e8?y:.09;r.m.visible=true;
    if(mark&&water(x,z)===null){const b=marks[mi++%marks.length];Object.assign(b,{t:9,all:9,z});b.m.position.x=x;b.m.rotation.y=rnd(0,6);b.m.scale.setScalar(6.5*Math.sqrt(k));b.m.material.opacity=.9;b.m.visible=true}
    const [lx,lz]=spotAt(x,z);lamp.position.set(lx,y+2.2,lz);lit=Math.max(lit,k);sfx.blast(k,Math.abs(z))}

  /* ---------- a wrecked car: thrown up, tumbling, burning ---------- */
  const spare={},wrecks=[],half={};
  function toss(id,look,x,z,v,o={}){
    if(wrecks.length>3)put(wrecks[0]);
    const h=half[id]??=(()=>{const g=shapes[id].g;g.computeBoundingBox();const b=g.boundingBox;return[(b.max.x-b.min.x)/2,(b.max.y-b.min.y)/2,(b.max.z-b.min.z)/2,(b.max.y+b.min.y)/2]})();
    const w=(spare[id]??=[]).pop()||(()=>{const M=skin(id),A=new T.Group(),m=new T.Mesh(shapes[id].g,M.mat);m.position.y=-h[3];m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;A.add(m);A.rotation.order='YXZ';scene.add(A);return{A,M,id,h}})();
    const fire=o.fire!==false,big=o.k||1;w.M.wear(look);w.M.mat.userData.hurt.value.set(1,fire?1:.25);w.A.visible=true;w.A.rotation.set(0,o.ry||0,0);
    Object.assign(w,{x,y:h[1]+(o.y||0),z,vx:o.vx??rnd(-4,4),vy:(fire?rnd(8.5,11):rnd(4,6))*Math.sqrt(big),v,wx:rnd(2.4,5)*(Math.random()<.75?-1:1)*(id==='truckCar'?.55:1),wy:rnd(-2,2),wz:rnd(3,6.5)*(Math.random()<.5?-1:1)*(id==='truckCar'?.5:1),hits:0,t:0,sunk:0,fire,kick:0});wrecks.push(w);
    const y0=o.y||0;if(fire){bang(x,y0+.8,z,o.k||1);parts(x,y0+.5,z,v,1,look.col,id==='truckCar'?4:3)}else{glass(x,y0+1,z,v,16);parts(x,y0+.5,z,v,.5,look.col,1);sfx.crunch(1)}
    return w}
  function put(w){w.A.visible=false;spare[w.id].push(w);wrecks.splice(wrecks.indexOf(w),1)}
  const glass=(x,y,z,v,n=8)=>{for(let i=0;i<n;i++)bit(0,x+rnd(-.6,.6),y,z+rnd(-.6,.6),8,.7,pick(['#dff3ff','#fff','#9fc4d6']))};
  const E=new T.Matrix4();
  function tumble(w,dt,speed,me){
    w.t+=dt;w.kick-=dt;w.vy-=G*dt;w.x+=w.vx*dt;w.y+=w.vy*dt;w.z+=(speed-w.v)*dt;const r=w.A.rotation;r.x+=w.wx*dt;r.y+=w.wy*dt;r.z+=w.wz*dt;
    const W=water(w.x,w.z);if(W>-1e8||W===null)if(Math.abs(w.x)>6.7){w.x=Math.sign(w.x)*6.7;if(Math.abs(w.vx)>2){puff(w.x,.7,w.z,8,['#ffd27a','#ff9a3c'],6,.6);sfx.crunch(.4)}w.vx*=-.45}
    const e=E.makeRotationFromEuler(r).elements,low=w.h[0]*Math.abs(e[1])+w.h[1]*Math.abs(e[5])+w.h[2]*Math.abs(e[9]); // how high the middle of a box lies when one corner touches the road
    if(W!==null){ // it splashes, floats for a moment and goes down
      const deep=W+low*.35-w.sunk;if(w.y<deep){if(w.vy<-3){for(let i=0;i<(small?12:22);i++){const b=bit(2,w.x+rnd(-1.2,1.2),W+.3,w.z+rnd(-1.8,1.8),4,1.5,'#fff');b.vy=rnd(3,9);b.t=b.m=rnd(.5,1)}sfx.splash(.9);w.hits++}w.y=deep;w.vy=w.vy<-3?-w.vy*.36:0;const k=Math.exp(-2.6*dt);w.v*=k;w.vx*=k;w.wx*=k;w.wy*=k;w.wz*=k;w.sunk+=dt*(w.hits>1?.75:.2)}}
    else if(w.y<low){w.y=low;const hard=-w.vy;w.vy=hard>2.4?hard*.34:0;w.hits++;const k=hard>2.4?.72:Math.exp(-1.9*dt);w.vx*=k;w.v*=hard>2.4?.88:Math.exp(-.8*dt);
      if(hard>2.4){w.wx*=.62;w.wz*=.62;w.wy*=.7;puff(w.x,.2,w.z,12,['#ffd27a','#ff9a3c','#fff2c0'],7,.7);parts(w.x,.3,w.z,w.v,.35,'#33373a',w.hits<3?1:0);sfx.crunch(Math.min(1,hard/9))}
      if(w.v>6&&Math.random()<dt*50)puff(w.x+rnd(-.8,.8),.12,w.z+rnd(-1.6,1.6),2,['#ffd27a','#ff9a3c'],4,.5);
      if(w.hits>2){const s=Math.min(1,dt*7);for(const a of['x','z']){const to=Math.round(r[a]/Math.PI)*Math.PI;r[a]+=(to-r[a])*s;w['w'+a]*=1-s}w.wy*=1-s*.4}}
    if(me&&w.kick<=0&&w.t>.35&&w.y<2.2&&Math.abs(w.x-me.x)<1.95&&Math.abs(w.z)<4.2){const s=Math.sign(w.x-me.x)||1;w.kick=.6;w.vx=s*rnd(7,10);w.vy=rnd(3,5);w.v=me.speed*1.12;w.wz=-s*5;w.hits=0;glass(me.x+s,.8,w.z*.5,0,8);puff(me.x+s*.9,.7,w.z*.6,14,['#ffd27a','#ff9a3c','#fff2c0'],7,.7);sfx.crunch(.8);me.bump?.(s)}
    if(w.fire){const n=Math.max(.25,1-w.t/7);if(Math.random()<dt*(small?14:26)*n)bit(1,w.x+rnd(-.6,.6),w.y+rnd(.1,.7),w.z+rnd(-1.2,1.2),1.6,1.35*n+.2,'#fff');if(Math.random()<dt*(small?9:16))bit(2,w.x+rnd(-.5,.5),w.y+.9,w.z+rnd(-1,1),2,2.1,'#888')}
    else if(Math.random()<dt*7)bit(2,w.x,w.y+.7,w.z-1.2,1.3,1.1,'#888');
    w.A.position.set(w.x,w.y,w.z);if(w.z>17||w.z<-230||w.y<-24)put(w)}

  /* ---------- smoke and flames on a car that still drives; left: share of its lives ---------- */
  function ail(x,z,left,last,dt,y=.95){if(left>.55&&!last)return;if(Math.random()<dt*(last?17:8))bit(2,x+rnd(-.3,.3),y,z-1.3,1.2,last?1.25:.85,'#888');if(last&&Math.random()<dt*15)bit(1,x+rnd(-.35,.35),y,z-1.35,1,.36,'#fff')}

  return{bang,toss,parts,glass,ail,wrecks,glow:1, // less of it for a camera that stands close by
    step(dt,speed,me){const run=speed*dt;for(let i=later.length-1;i>=0;i--){const l=later[i];l.s=(l.s||0)+run*.6;if((l.t-=dt)<=0){later.splice(i,1);l.f(l.s)}}
      lit=Math.max(0,lit-dt*2.6);lamp.intensity=lit*lit*900*this.glow;
      for(const r of rings)if(r.t>0){r.t-=dt;r.z+=run*.6;const p=1-Math.max(0,r.t)/r.all;r.m.position.z=r.z;r.m.scale.setScalar((2+17*(1-(1-p)**2))*Math.sqrt(r.k));r.m.material.opacity=(1-p)**1.4*this.glow;r.m.visible=r.t>0}
      for(const b of marks)if(b.t>0){b.t-=dt;b.z+=run;b.m.position.z=b.z;b.m.material.opacity=Math.min(.9,b.t);b.m.visible=b.t>0&&b.z<20}
      fly(wheels,dt,speed);fly(plates,dt,speed);for(const w of wrecks.slice())tumble(w,dt,speed,me)},
    clear(){for(const w of wrecks.slice())put(w);for(const l of[...rings,...marks]){l.t=0;l.m.visible=false}for(const s of[wheels,plates])for(const p of s.all)p.t=0;later.length=0;lit=0}};
}

/* How a car that is hit but drives on jumps and swings: a few springs. */
export const jolt=()=>({y:0,vy:0,yaw:0,wy:0,roll:0,wr:0,pitch:0,wp:0});
export function kickCar(j,k,side=Math.random()<.5?-1:1){j.vy=Math.max(j.vy,5.2*k);j.wr+=side*5*k;j.wy+=side*rnd(3,5)*k;j.wp+=rnd(-3,3)*k}
export function settle(j,dt){dt=Math.min(dt,.05);if(j.y>0||j.vy>0){j.vy-=G*dt;j.y+=j.vy*dt;if(j.y<=0){j.y=0;j.vy=j.vy<-2.5?-j.vy*.3:0}}
  for(const [a,w,s] of[['yaw','wy',55],['roll','wr',85],['pitch','wp',90]]){j[w]+=(-j[a]*s-j[w]*6.5)*dt;j[a]+=j[w]*dt}}
