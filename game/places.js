/* The two places that are fought in on foot: a boulevard in the manner of Rothschild in Tel Aviv, and a small town in the
   desert. Everything solid comes from layout() in pit.js; here it only gets its looks. */
import * as T from 'three';
const Q=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
export function makePlaces({c,mesh,many,std,model,land}){
  const {build,box,cyl,paint,metal,canvas,kit,bake,curved,beam,COARSE}=c;
  /* walls in metres on the pictures of the city: four sides of a box */
  function walls(list,S,shift=0){ // {x,z,w,l,y0,y1,c}
    const P=[],N=[],U=[],C=[],I=[],k=new T.Color();for(const b of list){k.set(b.c||'#fff');for(const [ax,az,bx,bz,nx,nz] of[[-1,1,1,1,0,1],[1,1,1,-1,1,0],[1,-1,-1,-1,0,-1],[-1,-1,-1,1,-1,0]]){
      const n=P.length/3,x0=b.x+ax*b.w/2,z0=b.z+az*b.l/2,x1=b.x+bx*b.w/2,z1=b.z+bz*b.l/2,L=Math.round(Math.hypot(x1-x0,z1-z0)/S.w)/S.b,u=(b.u||0)+shift/S.b,h0=0,h1=Math.max(1,Math.round((b.y1-b.y0)/S.h))/S.f;
      P.push(x0,b.y0,z0,x1,b.y0,z1,x1,b.y1,z1,x0,b.y1,z0);for(let i=0;i<4;i++){N.push(nx,0,nz);C.push(k.r,k.g,k.b)}U.push(u,h0,u+L,h0,u+L,h1,u,h1);I.push(n,n+1,n+2,n,n+2,n+3)}}
    const g=new T.BufferGeometry();for(const [n,a,s] of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));g.setIndex(I);const m=mesh(g,S.m);m.frustumCulled=false;return m}
  /* a long balcony with round ends: floor, parapet and the shadow line under it */
  const deck=(l,d,h,t=.14)=>{const s=new T.Shape(),r=Math.min(d,l/2)*.98;s.moveTo(-l/2,0);s.lineTo(-l/2,d-r);s.absarc(-l/2+r,d-r,r,Math.PI,Q,true);s.lineTo(l/2-r,d);s.absarc(l/2-r,d-r,r,Q,0,true);s.lineTo(l/2,0);return new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:8}).rotateX(-Q)};
  const rail=(l,d,h)=>{const r=Math.min(d,l/2)*.98,p=[];p.push([-l/2,0]);for(let i=0;i<=7;i++){const a=Math.PI-Q*i/7;p.push([-l/2+r+Math.cos(a)*r,d-r+Math.sin(a)*r])}for(let i=0;i<=7;i++){const a=Q-Q*i/7;p.push([l/2-r+Math.cos(a)*r,d-r+Math.sin(a)*r])}p.push([l/2,0]);const s=new T.Shape(p.map(q=>new T.Vector2(...q)));const k=(l-.24)/l,q=(d-.12)/d;s.holes.push(new T.Path(p.map(([x,y])=>new T.Vector2(x*k,Math.max(-.01,y*q)))));return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}).rotateX(-Q)};
  const sign=(text,bg,fg,w=512,h=128)=>canvas(w,h,x=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=`800 ${h*.62}px Karantina,Assistant,Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h*.54,w-30)});
  const plate=(t,w,h,x,y,z,ry)=>{const m=mesh(new T.PlaneGeometry(w,h),std({map:t,roughness:.6,emissive:'#fff',emissiveMap:t,emissiveIntensity:.25}),false);m.position.set(x,y,z);m.rotation.y=ry;return m};

  return{
  async tlv(G,P){
    const K=await c.city(),S=K.S,M=K.M;
    /* the ground: a sandy promenade in the middle, a road on each side with a cycle lane, pavements at the houses */
    const g=new T.PlaneGeometry(130,420,1,1).rotateX(-Q),rep=(t,k)=>{t=t.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(130/k,420/k);t.anisotropy=8;t.needsUpdate=true;return t};
    const pave=rep(M.ground.map,3.2),tar=rep(M.street.map,9);
    const m=mesh(g,std({map:pave,roughness:.9},{key:'pittlv',more:s=>{s.uniforms.uTar={value:tar};s.fragmentShader='uniform sampler2D uTar;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      {float ax=abs(vRoad.x),n1=vn(vRoad.xz*.35)*.6+vn(vRoad.xz*1.7)*.4,road=smoothstep(9.42,9.46,ax)*(1.-smoothstep(20.5,20.54,ax)),mid=1.-smoothstep(9.,9.03,ax);
       vec3 tar0=texture2D(uTar,vMapUv*vec2(3.2/9.)).rgb,slab=diffuseColor.rgb*vec3(.43,.4,.36)*(.75+.4*n1);
       /* pale squares in the promenade, with sand blown over them */
       vec2 q=abs(fract(vRoad.xz*vec2(.5,.5))-.5);float seam=smoothstep(.47,.49,max(q.x,q.y));vec3 pro=vec3(.31,.25,.18)*(.82+.3*n1)*(1.-.28*seam);pro=mix(pro,vec3(.34,.24,.14),smoothstep(.55,.8,vn(vRoad.xz*.16)*.7+n1*.3)*.7);
       diffuseColor.rgb=mix(slab,pro,mid);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.4,.36)*(.85+.2*n1),(1.-mid)*(1.-smoothstep(9.42,9.45,ax)));diffuseColor.rgb=mix(diffuseColor.rgb,tar0*(.8+.35*n1),road);
       float dash=step(.45,fract(vRoad.z*.13))*smoothstep(.09,.06,abs(ax-15.));float edge=smoothstep(.09,.06,abs(ax-20.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78),road*max(dash,edge)*(.55+.4*n1));
       /* the cycle lane along the promenade */
       float bike=smoothstep(7.35,7.4,ax)*(1.-smoothstep(8.85,8.9,ax));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.11,.075)*(.8+.4*n1),bike*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8),bike*smoothstep(.07,.04,abs(ax-8.1))*step(.5,fract(vRoad.z*.3))*.8);
       /* zebra crossings */
       float cr=step(abs(abs(vRoad.z)-24.),1.7)+step(abs(vRoad.z),1.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8),road*min(1.,cr)*step(.5,fract(ax*.9))*(.6+.35*n1));}`)}}));m.castShadow=false;m.frustumCulled=false;G.add(m);
    /* houses: white walls, rows of windows, long round balconies towards the boulevard */
    const TINT=['#fbf7ee','#f3ead9','#ffffff','#efe6da','#f6efe6'],big=[],low=[],decks=[],shopF=[];
    const house=(o,i)=>{const e=Math.sign(o.x),c0=TINT[i%5];big.push({x:o.x,z:o.z,w:o.hx*2,l:o.hz*2,y0:4.2,y1:o.top,c:c0,u:(i%4)/4});low.push({x:o.x,z:o.z,w:o.hx*2,l:o.hz*2,y0:0,y1:4.2,c:'#fff',u:(i%8)/8});
      const n=Math.floor((o.top-4.2)/3.2);for(let f=0;f<n;f++){const full=(i+f)%3!==0,l=full?o.hz*2-1.2:o.hz*1.05,z=o.z+(full?0:((i+f)%2?1:-1)*o.hz*.42);decks.push([l>15?1:0,{at:[o.x-e*o.hx,4.2+f*3.2,z],ry:-e*Q,c:c0,s:[l/(l>15?20.8:11.5),1,1]}])}
      return o};
    const solid=P.solids.filter(o=>o.kind==='house'),back=[];solid.forEach(house);for(const e of[-1,1]){for(let i=0;i<9;i++)back.push({x:e*57,z:(i-4)*26,hx:10,hz:12,top:14+3.2*((i*3+(e>0))%4)});for(const z of[-105,-135,-165,105,135,165])back.push({x:e*30,z,hx:8,hz:11,top:13.8+3.2*((Math.abs(z)/15+(e>0))%3)})}
    for(const [z,h] of[[-205,40],[205,52]])for(const x of[-15,13])back.push({x,z,hx:10,hz:8,top:h+x});back.forEach((o,i)=>house(o,i+3));
    G.add(walls(big,S.balcony),walls(low,S.shop),many(build(big.map(b=>[box(b.w+.5,.7,b.l+.5),b.c,[b.x,b.y1+.2,b.z]])),paint,[{at:[0,0,0]}]));
    const dk=[build([[deck(11.5,1.5,0),'#fff'],[rail(11.5,1.5,1.02),'#fff',[0,.1,0]],[box(11,.05,1.3),'#5a524a',[0,-.04,-.7]]]),build([[deck(20.8,1.5,0),'#fff'],[rail(20.8,1.5,1.02),'#fff',[0,.1,0]],[box(20,.05,1.3),'#5a524a',[0,-.04,-.7]]])],pl=std({vertexColors:true,roughness:.8});
    for(const k of[0,1])G.add(many(dk[k],pl,decks.filter(d=>d[0]===k).map(d=>d[1])));
    /* roofs: water tanks and panels */
    const tank=build([[cyl(.6,.6,1.5,14),'#e8e6e0',[0,2.1,0],[0,0,Q]],[box(1.3,1.35,.9),'#6d7377',[0,.7,0]],[box(1.7,.06,1.1),'#142330',[0,.95,1.2],[.6,0,0]]]);G.add(many(tank,paint,[...solid,...back].flatMap(o=>[0,1,2].map(i=>({at:[o.x+rnd(-5,5),o.top+.4,o.z+rnd(-8,8)],ry:rnd(0,.4),s:1.15})))));
    /* the cafés with a roof to climb to */
    const shops=P.solids.filter(o=>o.kind==='shop'),names=['קפה שדרה','מאפייה','בר השקיעה','גלידה','קיוסק','סטודיו 48'];G.add(walls(shops.map((o,i)=>({x:o.x,z:o.z,w:o.hx*2,l:o.hz*2,y0:0,y1:o.top-.01,u:i/8,c:'#fff'})),S.shop));
    const top=shops.flatMap(o=>[[box(o.hx*2,.14,o.hz*2),'#b9aa93',[o.x,o.top-.07,o.z]],...[-1,1].map(e=>[box(.3,.55,o.hz*2-5),'#efe7d8',[o.x+e*(o.hx-.15),o.top+.25,o.z]])]);G.add(mesh(build(top),paint));
    shops.forEach((o,i)=>{const e=Math.sign(o.x),x=o.x-e*(o.hx+.03);G.add(plate(sign(names[i%names.length],['#7b2f2a','#1f4c4a','#26324a','#8a5a20'][i%4],'#fff4dc'),7,1.1,x-e*.02,3.55,o.z,-e*Q));const a=mesh(new T.PlaneGeometry(o.hz*1.7,2.3,1,1),M.awning);const n=a.geometry.attributes.position.count;a.geometry.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:n},()=>new T.Color(['#b8432f','#1f7a72','#c98a2b','#3b5f8a'][i%4]).toArray()).flat(),3));a.geometry.attributes.uv.array.forEach((v,k,u)=>{if(k%2===0)u[k]=v*4});a.position.set(x-e*1.05,2.75,o.z);a.rotation.order='YXZ';a.rotation.set(-1.15,-e*Q,0);G.add(a)});
    /* stairs up to them */
    const st=P.ramps[0],steps=Array.from({length:14},(_,i)=>i),sg=build([...steps.map(i=>[box(st.w,st.h*(i+1)/14,st.l/14),i%2?'#c9bca5':'#d3c7b1',[0,st.h*(i+1)/28,st.l/2-st.l*(i+.5)/14]]),...[-1,1].map(e=>[box(.07,.07,Math.hypot(st.l,st.h)),'#33393c',[e*(st.w/2),st.h/2+.95,0],[Math.atan2(st.h,st.l),0,0]]),...[-1,1].flatMap(e=>[0,4,8,12].map(i=>[box(.05,1,.05),'#33393c',[e*(st.w/2),st.h*(i+1)/14+.45,st.l/2-st.l*(i+.5)/14]]))]);G.add(many(sg,paint,P.ramps.map(o=>({at:[o.x,o.base,o.z],ry:o.a}))));
    /* the old ficus trees, two rows of them, and lamps between */
    const trees=P.solids.filter(o=>o.kind==='tree'),far=[-94,-107,-120,-140,94,107,120,140].flatMap(z=>[-6.4,6.4].map(x=>({x,z}))),all=[...trees,...far],bark=build([[cyl(.26,.42,3.4,9),'#7d6a55',[0,1.6,0],[.03,0,.04]],[cyl(.12,.24,2.6,7),'#77644f',[.55,3.9,.1],[.05,0,-.5]],[cyl(.12,.22,2.4,7),'#77644f',[-.5,3.8,-.2],[-.1,0,.52]],[cyl(.1,.2,2.2,7),'#806c56',[.05,4,.55],[.55,0,0]],...[0,1,2,3,4].map(i=>[cyl(.03,.09,.9,5),'#6d5b48',[Math.cos(i*1.26)*.42,.3,Math.sin(i*1.26)*.42],[Math.sin(i*1.26)*.5,0,-Math.cos(i*1.26)*.5]])]);
    const at=all.map(o=>({at:[o.x,0,o.z],ry:rnd(0,6),s:rnd(.95,1.12)}));G.add(many(bark,std({vertexColors:true,roughness:.95}),at),many(K.crown,c.leaf(K.leafM),at.flatMap(a=>[{...a,s:[1.35*a.s,1.05*a.s,1.35*a.s]},{at:[a.at[0]+rnd(-1,1),1.2,a.at[2]+rnd(-1.4,1.4)],ry:rnd(0,6),s:[1.05,.98,1.05]}])));
    G.add(many(build([[cyl(.05,.08,4.4,8),'#23282b',[0,2.2,0]],[cyl(.17,.1,.5,8),'#ffe9b8',[0,4.55,0]],[cyl(.05,.24,.16,8),'#23282b',[0,4.86,0]]]),metal,Array.from({length:12},(_,i)=>({at:[i%2?5.1:-5.1,0,-71.5+i*13]}))));
    /* the kiosk in the middle, eight-sided, with a red roof */
    G.add(mesh(build([[cyl(2.9,2.9,2.7,8),'#f1e6cf',[0,1.35,0]],[cyl(3.02,3.02,.9,8),'#21605a',[0,.45,0]],[cyl(2.96,2.96,1.05,8),'#22282b',[0,1.72,0]],...Array.from({length:8},(_,i)=>[box(.18,2.7,.18),'#f7efdc',[Math.cos(i*Math.PI/4)*2.95,1.35,Math.sin(i*Math.PI/4)*2.95]]),[cyl(3.15,3.75,.12,8),'#f7efdc',[0,2.72,0]],[new T.ConeGeometry(3.8,1.15,8),'#a8402c',[0,3.35,0]],[new T.SphereGeometry(.2,12,8),'#d9a441',[0,4,0]]]),paint));for(const a of[0,Q*2])G.add(plate(sign('קיוסק','#a8402c','#fff3d6'),2,.5,Math.sin(a)*2.99,2.42,Math.cos(a)*2.99,a));
    /* planters with hedges, benches, tables, bins, parked cars */
    const boxes=P.solids.filter(o=>o.kind==='planter').map(o=>({at:[o.x,0,o.z],ry:o.a}));G.add(many(build([[box(4.6,.62,1.1),'#d8cdb9',[0,.31,0]],[box(4.4,.08,.94),'#4a3828',[0,.63,0]]]),paint,boxes));
    G.add(many(K.crown,c.leaf(K.leafM),boxes.flatMap(b=>[-1.65,-.55,.55,1.65].map(k=>({at:[b.at[0]+Math.cos(b.ry)*k,-1.22,b.at[2]-Math.sin(b.ry)*k],ry:rnd(0,6),s:[.32,.4,.24]})))));
    const wood=build([...[0,1,2].map(i=>[box(1.9,.05,.13),'#8a5f3a',[0,.46,-.17+i*.17]]),...[0,1].map(i=>[box(1.9,.13,.05),'#8a5f3a',[0,.66+i*.2,.28]]),...[-.8,.8].flatMap(x=>[[box(.06,.46,.5),'#24292c',[x,.23,0]],[box(.06,.5,.05),'#24292c',[x,.7,.31]]])]);G.add(many(wood,paint,[-52,-39,-26,-13,13,26,39,52].flatMap(z=>[-1,1].map(e=>({at:[e*4.9,0,z+e*2.4],ry:-e*Q})))));
    G.add(many(build([[cyl(.42,.42,.04,16),'#e9e2d2',[0,.74,0]],[cyl(.03,.03,.74,6),'#24292c',[0,.37,0]],[cyl(.2,.24,.03,12),'#24292c',[0,.02,0]],...[-1,1].flatMap(e=>[[box(.4,.04,.4),'#b8432f',[e*.75,.45,0]],[box(.04,.45,.4),'#b8432f',[e*.95,.68,0]],[box(.34,.45,.3),'#24292c',[e*.75,.22,0]]])]),paint,shops.flatMap(o=>[-6,-2,2,6].map(k=>({at:[o.x-Math.sign(o.x)*(o.hx+1.3),0,o.z+k],ry:rnd(0,3)})))));
    G.add(many(build([[box(3.2,1.15,1.9),'#2f5b45',[0,.68,0]],[box(3.3,.12,2),'#254a38',[0,1.3,0],[.06,0,0]],...[-1.3,1.3].flatMap(x=>[-.7,.7].map(z=>[cyl(.12,.12,.1,8),'#111',[x,.1,z],[Q,0,0]]))]),paint,P.solids.filter(o=>o.kind==='bin').map(o=>({at:[o.x,0,o.z],ry:o.a}))));
    const pk=await c.parked();G.add(many(pk.g,pk.mat,P.solids.filter(o=>o.kind==='parked').map((o,i)=>({at:[o.x,0,o.z],ry:o.x>0?0:Math.PI,c:['#c9cbcc','#f2f2ef','#7a1f1f','#2f4a63','#6d7276','#b9a98a'][i%6]}))));
    /* low walls where the fight ends */
    G.add(many(build([[box(6,1,.35),'#d9d3c6',[0,.5,0]],[box(6,.1,.36),'#c4382c',[0,.78,0]]]),paint,[-1,1].flatMap(e=>[-18,-11,11,18,0].map(x=>({at:[x,0,e*(Math.sqrt(96*96-x*x)+.6)],ry:0})))));
    return[]},

  async town(G,P){
    land(G,'town',{sand:'#efd2ae'});
    const h=await model('ruin',5.9),rn=P.solids.filter(o=>o.kind==='ruin');h.g.computeBoundingBox();const b=h.g.boundingBox;G.add(many(h.g,h.mat,rn.map((o,i)=>({at:[o.x,o.top-7.4-b.min.y-.35,o.z],ry:o.a+Q*(i%4),s:[1,1,1]}))));
    const st=await model('boulder0',1);
    G.add(many(st.g,st.mat,[...P.solids.filter(o=>o.kind==='rock').map(o=>({at:[o.x,o.top-o.size*1.25,o.z],ry:rnd(0,6),s:[o.size*1.25,o.size*1.7,o.size*1.25],c:'#cf9a72'})),...Array.from({length:COARSE?40:90},()=>{const a=rnd(0,6.3),r=rnd(0,1)<.5?rnd(80,96):rnd(14,82),s=r>80?rnd(.6,2.4):rnd(.12,.34);return{at:[Math.cos(a)*r,P.ground(Math.cos(a)*r,Math.sin(a)*r)-s*.2,Math.sin(a)*r],ry:rnd(0,6),s,c:'#c89470'}})]));
    /* sandbags, three rows */
    const bag=new T.CapsuleGeometry(.2,.5,4,8).rotateZ(Q),bags=P.solids.filter(o=>o.kind==='bags').flatMap(o=>{const y=o.top-1.15,L=[];for(let r=0;r<4;r++)for(let i=0;i<(r%2?5:6);i++)for(const e of[-1,1]){const u=(i-(r%2?2:2.5))*.82,v=e*.27*(r<3?1:.5);L.push({at:[o.x+Math.cos(o.a)*u+Math.sin(o.a)*v,y+.16+r*.29,o.z-Math.sin(o.a)*u+Math.cos(o.a)*v],ry:o.a+rnd(-.1,.1),s:[1.05,.95,1.15],c:pick(['#b59a6e','#a98d62','#bfa67c'])})}return L});G.add(many(bag,std({roughness:1}),bags));
    /* containers with a ramp of planks */
    const cr=P.solids.filter(o=>o.kind==='crate'),ribs=Array.from({length:15},(_,i)=>i);G.add(many(build([[box(3.3,3,8.7),'#fff',[0,1.5,0]],...[-1,1].flatMap(e=>ribs.map(i=>[box(.1,2.8,.3),'#ddd',[e*1.66,1.5,(i-7)*.58]])),...[-1,1].flatMap(e=>[0,1].map(y=>[box(.16,.16,8.8),'#ccc',[e*1.62,y?3.02:.08,0]]))]),std({vertexColors:true,roughness:.7,metalness:.2}),cr.map((o,i)=>({at:[o.x,o.top-3.1,o.z],ry:o.a,c:['#8a4a2c','#4b6a62','#9a7a35','#5b6472'][i%4]}))));
    const st0=P.ramps[0];G.add(many(build([0,1,2,3].flatMap(i=>[[box(.54,.09,Math.hypot(st0.l,st0.h)),i%2?'#9a7446':'#8a663c',[(i-1.5)*.58,st0.h/2,0],[Math.atan2(st0.h,st0.l),0,0]]]).concat([.2,-.2].map(k=>[box(2.2,.1,.12),'#6d4f2e',[0,st0.h*(.5+k)-.1,-st0.l*k]]))),paint,P.ramps.map(o=>({at:[o.x,o.base,o.z],ry:o.a}))));
    /* the well, barrels, palms, poles with wires, fires */
    G.add(mesh(build([[new T.CylinderGeometry(1.7,1.8,1.05,18,1,true),'#c39a6b',[0,.52,0]],[new T.TorusGeometry(1.62,.17,8,22),'#cfa677',[0,1.05,0],[Q,0,0]],[cyl(1.5,1.5,.05,18),'#10191c',[0,.6,0]],...[-1,1].map(e=>[box(.16,2.6,.16),'#6d4f2e',[e*1.5,1.9,0]]),[box(3.5,.16,.16),'#6d4f2e',[0,3.1,0]],[cyl(.13,.13,1.4,10),'#8a663c',[0,2.75,0],[0,0,Q]],[cyl(.2,.16,.34,10),'#4a4f52',[.2,1.9,0]]]),paint));
    const dr=[];for(let i=0;i<30;i++){const a=rnd(0,6.3),r=rnd(18,74),x=Math.cos(a)*r,z=Math.sin(a)*r;if(!P.clear(x,z,.8))continue;dr.push({at:[x,P.ground(x,z)+.5,z],c:pick(['#a5321f','#2f6470','#b88b22','#5a5d52'])})}G.add(many(build([[cyl(.34,.34,1,16),'#fff'],[cyl(.37,.37,.07,16),'#ddd',[0,.18,0]],[cyl(.37,.37,.07,16),'#ddd',[0,-.18,0]]]),std({vertexColors:true,roughness:.55,metalness:.4}),dr));
    for(const [g,m] of c.palm)G.add(many(g,m,[[-34,40],[36,-42],[-6,33],[8,-34],[58,34],[-58,-33],[-66,42],[66,-40],[31,64],[-33,-64],[-19,64],[18,-66]].map(([x,z],i)=>({at:[x,P.ground(x,z)-.1,z],ry:i*2,s:rnd(.8,1.05)}))));
    return[[-18,P.ground(-18,3)+.5,3],[30,P.ground(30,-30)+.5,-30],[-30,P.ground(-30,31)+.5,31]]}}}
