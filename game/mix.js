/* The mixed arena: an island with a canal through its middle, the sea around it and the sky above. Cars, boats and planes fight here
   together. Everything solid comes from layout() in pit.js; here it only gets its looks. */
import * as T from 'three';
import {BRIDGES,LAND,R,canal,deckAt,landAt} from './pit.js';
const Q=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];

export function makeMix({c,mesh,many,std,model,land,sheet,rampG,buoyG,foamM,crates,isles,uT,float,anim}){
  const {build,box,cyl,paint,metal,kit,canvas,spot,beam,COARSE,bake}=c,few=(a,b)=>COARSE?a:b,ask=(P,...k)=>P.solids.filter(o=>k.includes(o.kind));
  const WV=`uniform float uT;float wv(vec2 p){return .5*sin(p.x*.085+uT*1.1)+.42*sin(p.y*.12-uT*1.25+p.x*.045)+.2*sin((p.x+p.y)*.27+uT*2.);}\n`;
  /* how deep the water is, as a picture: -8 to 8 metres */
  const depth=()=>{const n=LAND.N,a=new Uint8Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)a[j*n+i]=Math.round((Math.min(8,Math.max(-8,LAND.at(i,j,'mix')))+8)/16*255);const t=new T.DataTexture(a,n,n,T.RedFormat);t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t};

  function water(G){
    const nm=kit.waves.clone();nm.wrapS=nm.wrapT=T.RepeatWrapping;nm.needsUpdate=true;const g=sheet(few(150,210),190,900);{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/20,p.getZ(i)/20)}
    const tD=depth(),m=mesh(g,std({color:'#06425a',normalMap:nm,normalScale:new T.Vector2(.36,.36),roughness:.16},{key:'pitmixsea',more:s=>{s.uniforms.uT=uT;s.uniforms.tD={value:tD};
      s.vertexShader='varying float vUp;\n'+WV+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{float k=smoothstep(420.,200.,length(position.xz)),e=1.2;vec2 g=position.xz;objectNormal=normalize(vec3((wv(g-vec2(e,0.))-wv(g+vec2(e,0.)))*k,2.*e,(wv(g-vec2(0.,e))-wv(g+vec2(0.,e)))*k));}').replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=wv(position.xz)*smoothstep(420.,200.,length(position.xz));transformed.y+=vUp;');
      s.fragmentShader='uniform float uT;uniform sampler2D tD;varying float vUp;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz','mix(texture2D(normalMap,vNormalMapUv+vec2(uT*.022,uT*.014)).xyz,texture2D(normalMap,vNormalMapUv.yx*2.3-vec2(uT*.03,0.)).xyz,.45)')+`\n{vec3 V0=normalize(vViewPosition),r0=inverseTransformDirection(reflect(-V0,normal),viewMatrix);if(r0.y<.06){r0.y=.06+.4*(.06-r0.y);r0=normalize(r0);normal=normalize(V0+normalize((viewMatrix*vec4(r0,0.)).xyz));}}`)
        .replace('#include <lights_physical_fragment>',`{vec2 q=vRoad.xz,dv=(q+${LAND.HALF.toFixed(1)})/${(LAND.CELL*LAND.N).toFixed(1)}+${(.5/LAND.N).toFixed(6)};float out1=step(max(abs(q.x),abs(q.y)),${(LAND.HALF-2).toFixed(1)}),h=mix(-8.,texture2D(tD,dv).r*16.-8.,out1),dp=vUp-h,near=1.-smoothstep(60.,190.,length(vHz));
          float f=vn(q*.55+uT*.12)*.6+vn(q*1.9-uT*.2)*.4,fine=vn(q*3.1+uT*.3);
          vec3 deep=mix(vec3(.003,.06,.13),vec3(.006,.14,.21),vn(q*.02+2.)),reef=mix(vec3(.012,.3,.33),vec3(.02,.42,.4),f);
          diffuseColor.rgb=mix(deep,reef,smoothstep(7.2,2.,dp)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.62,.5),smoothstep(2.2,.35,dp)*.75);diffuseColor.rgb+=vec3(.0,.06,.06)*smoothstep(.2,1.,vUp);
          float crest=smoothstep(.45,1.05,vUp+.5*(f-.45))*smoothstep(.52,.75,fine*.5+f*.5)*near;
          float run=dp+.55*sin(dp*1.6-uT*1.5+3.*vn(q*.09))-.7*f,edge=smoothstep(1.5,.55,run)*(.35+.65*smoothstep(.35,.6,fine*.55+f*.45));
          float lace=smoothstep(.07,.0,abs(vn(q*.9+vec2(uT*.1,0.))-.5))*smoothstep(4.2,1.4,dp)*.35;
          float fo=clamp(max(crest*.85,edge)+lace,0.,1.)*step(-1.4,dp);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.95,.95),fo);roughnessFactor=mix(roughnessFactor,.8,fo);}\n#include <lights_physical_fragment>`)}}),false);m.frustumCulled=false;G.add(m)}

  const matt=std({vertexColors:true,roughness:.92,metalness:0},{key:'pitmatt'});
  /* a bridge: the deck follows deckAt() */
  function bridge(G,[bx,w,l],big){
    const n=26,parts=[],red='#c8402b',pale='#e9e4d8',steel='#59646b',y=z=>deckAt(bx,canal(bx)+z)??2.1,ang=(a,b)=>Math.atan2(y(b)-y(a),b-a);
    for(let i=0;i<n;i++){const a=-l/2+l*i/n+.01,b=a+l/n-.02,z=(a+b)/2,h=(y(a)+y(b))/2,r=-ang(a,b),L=Math.hypot(b-a,y(b)-y(a))+.06;
      parts.push([box(w,.34,L),'#3f4549',[0,h-.17,z],[r,0,0]],[box(.24,.06,L*.55),'#f3c44a',[0,h+.02,z],[r,0,0]]);
      for(const e of[-1,1]){parts.push([box(.5,.5,L),red,[e*(w/2+.1),h-.1,z],[r,0,0]],[box(.14,.14,L),pale,[e*(w/2+.1),h+1.02,z],[r,0,0]],[box(.09,.09,L),steel,[e*(w/2+.1),h+.62,z],[r,0,0]]);if(i%2===0)parts.push([box(.14,1.1,.14),pale,[e*(w/2+.1),h+.5,a]])}}
    /* the arch below, and on the big one two towers with cables */
    for(const e of[-1,1])for(let i=0;i<10;i++){const u=k=>-13.5+27*k/10,v=k=>-3+6.4*(1-(u(k)/13.5)**2),a=u(i),b=u(i+1),A=v(i),B=v(i+1);parts.push([box(.42,.5,Math.hypot(b-a,B-A)+.1),steel,[e*(w/2-.6),(A+B)/2,(a+b)/2],[-Math.atan2(B-A,b-a),0,0]]);const h=y((a+b)/2)-(A+B)/2;if(h>.7)parts.push([box(.16,h,.16),steel,[e*(w/2-.6),(A+B)/2+h/2,(a+b)/2]])}
    if(big)for(const z of[-10.5,10.5]){for(const e of[-1,1])parts.push([box(1,21,1.2),red,[e*(w/2+.75),7.2,z]],[box(1.3,.5,1.5),pale,[e*(w/2+.75),17.8,z]],[new T.SphereGeometry(.36,12,8),'#ffe08a',[e*(w/2+.75),18.4,z]]);for(const h of[14.6,17.2])parts.push([box(w+1.6,.8,.7),red,[0,h,z]])}
    if(big)for(const e of[-1,1]){const X=e*(w/2+.75),pts=[[-l/2-3,2.2],[-10.5,17.4],[-6,11.6],[0,8.6],[6,11.6],[10.5,17.4],[l/2+3,2.2]];for(let i=0;i<pts.length-1;i++){const [a,A]=pts[i],[b,B]=pts[i+1];parts.push([box(.2,.2,Math.hypot(b-a,B-A)),'#d9d3c4',[X,(A+B)/2,(a+b)/2],[-Math.atan2(B-A,b-a),0,0]]);for(const k of[.2,.5,.8]){const z=a+(b-a)*k,h=A+(B-A)*k-y(z);if(h>.6)parts.push([box(.07,h,.07),'#d9d3c4',[X,y(z)+h/2,z]])}}}
    const m=mesh(build(parts),matt);m.position.set(bx,0,canal(bx));G.add(m)}

  function lighthouse(G,o,P){
    const h=25,y=o.top-h,rA=t=>o.r*(1-.36*t),rings=[0,1,2,3,4].map(i=>[cyl(rA((i+1)/5),rA(i/5),h/5+.02,28),i%2?'#f4efe4':'#c93a28',[0,h/5*(i+.5),0]]),m=mesh(build([[cyl(o.r*1.5,o.r*1.7,1.2,28),'#8c8577',[0,.2,0]],...rings,[cyl(2.5,2.2,.4,28),'#3b4046',[0,h,0]],...Array.from({length:12},(_,i)=>[box(.08,.9,.08),'#e9e4d8',[Math.cos(i*Math.PI/6)*2.3,h+.6,Math.sin(i*Math.PI/6)*2.3]]),[new T.TorusGeometry(2.3,.06,6,30).rotateX(Q),'#e9e4d8',[0,h+1.05,0]],[cyl(1.35,1.35,.2,20),'#3b4046',[0,h+.25,0]],...Array.from({length:6},(_,i)=>[box(.1,2.1,.1),'#3b4046',[Math.cos(i*Math.PI/3)*1.25,h+1.3,Math.sin(i*Math.PI/3)*1.25]]),[new T.ConeGeometry(1.9,1.4,24),'#c93a28',[0,h+3.05,0]],[new T.SphereGeometry(.22,10,8),'#e9e4d8',[0,h+3.9,0]]]),paint);
    m.position.set(o.x,y,o.z);G.add(m);const lamp=new T.Mesh(new T.SphereGeometry(.75,16,12),new T.MeshBasicMaterial({color:'#fff0c0',toneMapped:false,fog:false}));lamp.position.set(o.x,y+h+1.3,o.z);G.add(lamp);
    const t=canvas(128,16,(x,w,H)=>{const q=x.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,240,190,.55)');q.addColorStop(1,'rgba(255,240,190,0)');x.fillStyle=q;x.fillRect(0,0,w,H)}),ray=new T.Group();for(const e of[0,Math.PI]){const b=new T.Mesh(new T.CylinderGeometry(3.6,.5,46,20,1,true).rotateZ(-Q).translate(23,0,0),beam('#ffeebc',{map:t,side:T.DoubleSide,opacity:.35}));{const u=b.geometry.attributes.uv,p=b.geometry.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/46,.5)}b.rotation.y=e;b.frustumCulled=false;ray.add(b)}ray.position.copy(lamp.position);G.add(ray);anim(dt=>{ray.rotation.y+=dt*.8})}

  return async(G,P)=>{
    land(G,'mix',{uT:true,sand:'#ffffff',code:`float y=vRoad.y,n=vn(q*.28)*.6+vn(q*1.3)*.4,f=vn(q*17.)*.6+vn(q*41.)*.4,big=vn(q*.05+7.);
      vec3 sd=mix(vec3(.5,.37,.22),vec3(.76,.61,.41),n)*(.86+.22*f*near+.1*(1.-near));sd*=.94+.1*sin(q.x*2.1+q.y*1.3+5.*vn(q*.6))*near;
      vec3 gr=mix(vec3(.05,.1,.022),vec3(.17,.215,.06),n)*(.62+.76*mix(.5,f,near));gr=mix(gr,vec3(.31,.28,.12),smoothstep(.45,.75,big+.25*(vn(q*.9)-.5))*.7);gr*=1.-.35*near*smoothstep(.1,.0,abs(vn(q*2.6)-.5));
      float g0=smoothstep(2.15,2.75,y+.9*(n-.5)+.7*(big-.5));diffuseColor.rgb=mix(sd,gr,g0);
      float lane=min(min(abs(q.x+36.),abs(q.x-36.)),abs(q.x)),r=length(q);lane=mix(lane,99.,step(46.,abs(q.y)));lane=min(lane,abs(abs(q.y)-44.-4.*sin(q.x*.06)));lane=mix(lane,99.,step(66.,abs(q.x)));float tr0=smoothstep(4.4,2.7,lane+1.2*(n-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.39,.25)*(.8+.35*n),tr0*.8);diffuseColor.rgb*=1.-.22*tr0*smoothstep(.75,.3,abs(abs(lane)-1.3));
      vec3 rk=mix(vec3(.2,.16,.12),vec3(.5,.42,.32),vn(vec2(q.x+q.y,y*2.6)*.7))*(.7+.5*vn(vec2(y*3.,q.x*.4)));diffuseColor.rgb=mix(diffuseColor.rgb,rk,smoothstep(.86,.7,up+.12*(n-.5))*smoothstep(1.,2.4,y));
      float w=wv(q),wet1=smoothstep(1.7,.7,y-.35*w+.3*(n-.5));diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.5,.5),wet1);roughnessFactor=mix(.95,.32,wet1);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.3,.33),smoothstep(.2,-2.5,y));`,head:WV});
    water(G);
    BRIDGES.forEach((b,i)=>bridge(G,b,i===1));for(const o of ask(P,'tower'))lighthouse(G,o,P);
    crates(G,P);await isles(G,P);
    const b=bake('boulder',0,[1.95,2.5,2.6]);b.g.computeBoundingSphere();const br=b.g.boundingSphere.radius;
    /* rocks on land, reefs in the sea with foam around them, and stones along the banks */
    const banks=[];for(let i=0;i<few(60,130);i++){const a=rnd(0,6.283);let r=60;while(landAt(Math.cos(a)*r,Math.sin(a)*r,'mix')>-.2&&r<110)r+=.7;const x=Math.cos(a)*r,z=Math.sin(a)*r;banks.push({at:[x,rnd(-.7,0),z],ry:rnd(0,6),s:rnd(.35,1.3),c:'#9c8f80'})}
    for(let i=0;i<few(40,90);i++){const x=rnd(-72,72),e=i%2?1:-1,z=canal(x)+e*rnd(12.3,13.8);if(BRIDGES.some(q=>Math.abs(x-q[0])<q[1]/2+1.5))continue;banks.push({at:[x,rnd(-.8,.2),z],ry:rnd(0,6),s:rnd(.35,1.1),c:'#9c8f80'})}
    G.add(many(b.g,b.mat,[...ask(P,'rock').map(o=>({at:[o.x,o.top-o.size*1.25,o.z],ry:rnd(0,6),s:[o.size/br*1.25,o.size/br*1.7,o.size/br*1.25],c:'#a79683'})),...ask(P,'reef').flatMap(o=>[{at:[o.x,-o.size*.35,o.z],ry:rnd(0,6),c:'#8f8779',s:[o.size/br*1.25,o.size/br*1.7,o.size/br*1.25]},{at:[o.x+o.size*.7,-o.size*.3,o.z-o.size*.4],ry:rnd(0,6),c:'#8f8779',s:o.size/br*.6}]),...banks]));
    for(const o of ask(P,'reef','leg')){const f=new T.Mesh(new T.RingGeometry(o.r*.8,o.r*1.75,30).rotateX(-Q),foamM());f.position.set(o.x,.1,o.z);f.frustumCulled=false;G.add(f);float.push({m:f,x:o.x,z:o.z,up:.28})}
    const [r,s,ship]=await Promise.all([model('rig',38),model('wreck',37),model('carrier',1)]),rig=mesh(r.g,r.mat);rig.position.set(0,-3,-126);G.add(rig);{const o=ask(P,'ship')[0],w=mesh(s.g,s.mat);w.rotation.order='YXZ';w.rotation.set(0,o.a+Q,.07);w.position.set(o.x,-5,o.z);G.add(w)}
    /* an aircraft carrier lies outside the arena */
    {ship.g.computeBoundingBox();const q=ship.g.boundingBox,X=q.max.x-q.min.x,Z=q.max.z-q.min.z,k=120/Math.max(X,Z),m=mesh(ship.g,ship.mat,false);m.scale.setScalar(k);m.position.set(-222,-q.min.y*k-5.4,-30);m.rotation.y=(Z>X?0:Q)+.12;G.add(m)}
    /* palms: along the beaches and in groups on the grass */
    const spots=[];for(let i=0;i<900&&spots.length<few(46,84);i++){const x=rnd(-84,84),z=rnd(-84,84),h=landAt(x,z,'mix');if(h<1.7||h>4.6||!P.clear(x,z,2.2)||deckAt(x,z,3)!==null||Math.abs(Math.abs(z)-44-4*Math.sin(x*.06))<4.6&&Math.abs(x)<66||[-36,0,36].some(v=>Math.abs(x-v)<5.5&&Math.abs(z)<46)||P.ramps.some(o=>Math.hypot(o.x-x,o.z-z)<11)||P.pads.some(o=>Math.hypot(o.x-x,o.z-z)<4)||spots.some(o=>Math.hypot(o[0]-x,o[1]-z)<3.4)||landAt(x*1.06,z*1.06,'mix')>1.6&&Math.random()<.72)continue;spots.push([x,z,h])}
    {const L=spots.map(([x,z,h])=>({at:[x,h-.15,z],ry:rnd(0,6),s:rnd(.8,1.2)}));for(const [g,m] of c.palm)G.add(many(g,m,L))}
    /* ramps with a fire basket, a string of buoys at the edge */
    const rg=rampG(P.ramps[0]),fg=rampG(P.ramps.find(o=>o.float));for(const o of P.ramps){const q=mesh(o.float?fg:rg,paint);q.rotation.y=o.a;q.position.set(o.x,o.float?0:o.base,o.z);G.add(q);if(o.float)float.push({m:q,x:o.x,z:o.z,k:.6,up:0})}
    for(let i=0;i<52;i++){const a=i/52*6.283,x=Math.cos(a)*(R.mix+3),z=Math.sin(a)*(R.mix+3),m=mesh(buoyG,paint,false);m.position.set(x,0,z);G.add(m);float.push({m,x,z,up:0,sway:1})}
    const ct=await c.tex('assets/worlds/clouds.webp');ct.colorSpace=T.SRGBColorSpace;for(let i=0;i<few(12,22);i++){const t=ct.clone();t.repeat.set(.5,1);t.offset.x=i%2*.5;t.needsUpdate=true;const s=new T.Sprite(new T.SpriteMaterial({map:t,color:'#ffffff',transparent:true,depthWrite:false,opacity:.5,fog:false}));const a=rnd(0,6.3),d=rnd(90,320),k=rnd(26,56);s.position.set(Math.cos(a)*d,rnd(58,104),Math.sin(a)*d);s.scale.set(k*1.6,k*.7,1);G.add(s)}
    return[[4,27,-130]]}}
