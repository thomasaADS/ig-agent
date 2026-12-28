/* The arenas on screen: three places to fight in (a scrapyard, the sea around an oil rig, islands above the clouds), the
   camera, the controls and the connection to the others. The rules are in pit.js. */
import * as T from 'three';
import {ARMS,GOODS,KINDS,LAND,PARTS,R,SIZE,TIME,makePit,turnTo,waveAt} from './pit.js';
export {KINDS as PITS};
const Q=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const NAMES=['Viper','Rusty','Diesel','Blaze','Cobra','Nitro','Spike','Havoc','Mango','Ziggy','Bolt','Jinx'];

export function makeArena(c){
  const {$,gl,kit,bake,curved,beam,canvas,spot,build,box,cyl,paint,metal,bit,puff,sfx,tone,tr,el,F,save,PAINTS,COARSE,grow}=c;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.4,950),places={},A={on:false,kind:''};scene.fog=new T.Fog('#c9b7b0',45,215);scene.environment=c.dayEnv;
  const sun=new T.DirectionalLight('#ffc48a',4.2);sun.castShadow=true;sun.shadow.mapSize.setScalar(COARSE?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;sun.shadow.radius=3;Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:1,far:170});scene.add(sun,sun.target,new T.HemisphereLight('#ffd9c0','#5a4640',.55));
  const lamp=new T.PointLight('#ff9a48',0,60,1.4);scene.add(lamp);let lit=0,shake=0;
  /* our own copy of the sky: the race may be under another one */
  const sky=new T.Mesh(c.sky.geometry,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,vertexShader:c.sky.material.vertexShader,fragmentShader:c.sky.material.fragmentShader,uniforms:{...c.sky.material.uniforms,uSky:{value:kit.sky},uHaze:{value:null},uCity:{value:0}}}));sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);

  /* the colour of the distance without the glare of the sun in it: here it lies on walls and clouds, not only on the horizon */
  let softH=null;const soft=()=>softH??=(()=>{const h=kit.haze,i=h.image,t=canvas(i.width,i.height,(x,w,H)=>{x.drawImage(i,0,0);const d=x.getImageData(0,0,w,H),a=d.data;for(let k=0;k<a.length;k+=4){const r=Math.min(a[k],244),g=Math.min(a[k+1],r*.78+24),b=Math.max(a[k+2],r*.52);a[k]=r;a[k+1]=g;a[k+2]=b}x.putImageData(d,0,0)});t.colorSpace=h.colorSpace;t.wrapS=h.wrapS;t.wrapT=h.wrapT;t.generateMipmaps=h.generateMipmaps;t.minFilter=h.minFilter;t.magFilter=h.magFilter;t.flipY=h.flipY;t.needsUpdate=true;return t})();

  /* ---------- the places ---------- */
  const std=(o,opt)=>curved(new T.MeshStandardMaterial(o),opt),mesh=(g,m,cast=true)=>{const o=new T.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;return o};
  const many=(g,m,list,cast=true)=>{const im=new T.InstancedMesh(g,m,list.length),o=new T.Object3D();list.forEach((p,i)=>{o.position.set(...p.at);o.rotation.set(p.rx||0,p.ry||0,p.rz||0);Array.isArray(p.s)?o.scale.set(...p.s):o.scale.setScalar(p.s??1);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(p.c)im.setColorAt(i,new T.Color(p.c))});im.castShadow=cast;im.receiveShadow=true;im.frustumCulled=false;return im};
  const model=async(id,s)=>{for(let go=0;;go++)try{kit[id]??=await c.load(id);break}catch(e){if(go===1)throw e}const b=bake(id);b.g.scale(s,s,s);return b};
  const wallT=canvas(16,128,(x,w,h)=>{const g=x.createLinearGradient(0,h,0,0);g.addColorStop(0,'rgba(255,190,90,.75)');g.addColorStop(.25,'rgba(255,150,60,.28)');g.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='rgba(255,235,190,.9)';x.fillRect(0,h-5,w,3)}),pillarT=canvas(32,128,(x,w,h)=>{const g=x.createLinearGradient(0,h,0,0);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(.5,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
  const rampG=w=>{const W=w.w,L=w.l,H=w.h,a=Math.atan2(H,L),l=Math.hypot(H,L);return build([[c.side([[L/2,-.6],[L/2,.02],[-L/2,H],[-L/2,H-.35],[-L/2+.6,-.6]],W,.04),'#3b4046'],...[0,1,2,3,4,5].map(i=>[box(W-.5,.06,l/6-.12),i%2?'#ffb319':'#23272b',[0,H*(i+.5)/6+.03,L/2-L*(i+.5)/6],[a,0,0]]),...[-1,1].map(e=>[box(.22,.3,l),'#c9ccc8',[e*(W/2-.05),H/2+.1,0],[a,0,0]])])};
  const buoyG=build([[new T.SphereGeometry(.8,18,12),'#d8412c',[0,.2,0]],[cyl(.82,.82,.22,18),'#f6efe2',[0,.25,0]],[cyl(.07,.1,1.7,8),'#3b4046',[0,1.4,0]],[new T.SphereGeometry(.2,10,8),'#ffe08a',[0,2.3,0]]]);
  const NOISE=`float ch(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1.,0.)),f.x),mix(ch(i+vec2(0.,1.)),ch(i+1.),f.x),f.y);}`;
  const uT={value:0};
  /* a wide sheet, fine in the middle and coarse far out */
  const sheet=(n,near,far)=>{const g=new T.PlaneGeometry(2,2,n,n).rotateX(-Q),p=g.attributes.position;for(let i=0;i<p.count;i++)for(const k of['X','Z']){const v=p['get'+k](i);p['set'+k](i,v*near+Math.sign(v)*Math.abs(v)**5*(far-near))}return g};

  const make={
    async land(G,P){
      const g=new T.BufferGeometry(),n=LAND.N,pos=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),I=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=i*LAND.CELL-LAND.HALF,z=j*LAND.CELL-LAND.HALF;pos.set([x,LAND.at(i,j),z],k*3);uv.set([x/7,z/7],k*2);if(i<n-1&&j<n-1)I.push(k,k+n,k+1,k+1,k+n,k+n+1)}
      g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();
      const rep=(t,srgb)=>{t=t.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
      const m=mesh(g,std({map:rep(kit.sand,true),normalMap:rep(kit.sandN),roughness:.95,color:'#e6d3bd'},{key:'pitland',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{float up=inverseTransformDirection(nonPerturbedNormal,viewMatrix).y,n1=vn(vRoad.xz*.045),n2=vn(vRoad.xz*.3)*.6+vn(vRoad.xz*1.3)*.4,r=length(vRoad.xz);
          diffuseColor.rgb*=.72+.5*n2;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.55,.52),smoothstep(.5,.75,n1+.18*(n2-.5)));
          float sy=vRoad.y+1.3*vn(vRoad.xz*.13),st=vn(vec2(sy*.9,3.))*.65+vn(vec2(sy*2.7,9.))*.35,gr=vn(vec2(atan(vRoad.z,vRoad.x)*95.,vRoad.y*.22));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.34,.15,.085),vec3(.62,.36,.21),st)*(.55+.6*gr),smoothstep(.9,.68,up));
          vec2 q=vRoad.xz;float lane=1e3;lane=min(lane,abs(r-76.+5.*sin(atan(q.y,q.x)*5.)));lane=min(lane,min(abs(q.x),abs(q.y))+(r<30.||r>74.?99.:0.));float tr0=smoothstep(4.6,2.6,lane)*(.45+.55*smoothstep(1.4,.2,abs(abs(lane)-1.2)));diffuseColor.rgb*=1.-.34*tr0;}
          #include <lights_physical_fragment>`)}}));m.castShadow=false;m.frustumCulled=false;G.add(m);
      const f=await model('fortress',15.5),fort=mesh(f.g,f.mat);fort.position.y=5.7;G.add(fort);
      /* shipping containers with ribs, stacked here and there */
      const W=3.4,L=8.8,H=3.4,rib=Array.from({length:15},(_,i)=>i),cg=build([[box(W-.16,H-.1,L-.16),'#fff',[0,H/2,0]],...[-1,1].flatMap(e=>[...rib.map(i=>[box(.1,H-.3,.3),'#e6e6e6',[e*(W/2-.05),H/2,(i-7)*.58]]),...[0,1].map(y=>[box(.16,.18,L),'#cfcfcf',[e*(W/2-.06),y?H-.09:.09,0]]),...[-1,1].map(z=>[box(.2,H,.2),'#d8d8d8',[e*(W/2-.08),H/2,z*(L/2-.1)]]),...[-.9,-.3,.3,.9].map(x=>[box(.07,H-.5,.08),'#b9b9b9',[x,H/2,e*(L/2-.03)]])])]);
      const cols=['#9b3b24','#2b6470','#b9862a','#5b6b3a','#7d7f80','#74302a','#31527a'],list=[];for(const o of P.solids)if(o.kind==='crate'){const y=o.top-H;list.push({at:[o.x,y-.1,o.z],ry:o.a,c:pick(cols)});if(o.stack)list.push({at:[o.x,y+H-.1,o.z],ry:o.a+rnd(-.12,.12),c:pick(cols)})}
      G.add(many(cg,std({vertexColors:true,roughness:.62,metalness:.25},{key:'box',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{float r1=vn(vRoad.xz*1.1+vRoad.y*1.7)*.6+vn(vRoad.zy*4.+vRoad.x*3.)*.4;diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.4*r1),vec3(.17,.07,.03),smoothstep(.6,.78,r1));}\n#include <lights_physical_fragment>`)}}),list));
      const b=bake('boulder',0,[1.95,2.5,2.6]);b.g.computeBoundingSphere();const br=b.g.boundingSphere.radius;G.add(many(b.g,b.mat,[...P.solids.filter(o=>o.kind==='rock').map(o=>({at:[o.x,o.top-o.size*1.25,o.z],ry:rnd(0,6),s:[o.size/br*1.25,o.size/br*1.7,o.size/br*1.25],c:'#c48a68'})),...Array.from({length:COARSE?26:60},()=>{const a=rnd(0,6.3),r=rnd(R.land-5,R.land+4);return{c:'#b87a58',at:[Math.cos(a)*r,P.ground(Math.cos(a)*r,Math.sin(a)*r)-.2,Math.sin(a)*r],ry:rnd(0,6),s:rnd(.4,1.9)}})]));
      /* tyres, barrels and burnt-out cars */
      const tyre=new T.TorusGeometry(.42,.2,8,16).rotateX(Q),stacks=[],drums=[];for(let i=0;i<34;i++){const a=rnd(0,6.3),r=rnd(38,118),x=Math.cos(a)*r,z=Math.sin(a)*r,y=P.ground(x,z);if(P.solids.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+2))continue;i%2?[0,1,2].forEach(k=>stacks.push({at:[x+rnd(-.1,.1),y+.2+k*.38,z+rnd(-.1,.1)]})):drums.push({at:[x,y+.55,z],c:pick(['#a5321f','#2f6470','#b88b22'])})}
      G.add(many(tyre,std({color:'#17181a',roughness:.9}),stacks),many(build([[cyl(.38,.38,1.1,16),'#fff'],[cyl(.41,.41,.08,16),'#ddd',[0,.2,0]],[cyl(.41,.41,.08,16),'#ddd',[0,-.2,0]]]),std({vertexColors:true,roughness:.55,metalness:.4}),drums));
      A1.fires=[];for(const [x,z] of[[26,84],[-88,22],[86,-30],[-24,-78],[56,58]]){const s=c.skin('coupe'),h=mesh(c.SHAPE.coupe.g,s.mat);s.wear({paint:4});s.mat.userData.hurt.value.set(1,1);h.position.set(x,P.ground(x,z)-.12,z);h.rotation.set(.05,rnd(0,6),rnd(-.2,.2));G.add(h);A1.fires.push([x,P.ground(x,z)+.8,z]);P.solids.push({t:'c',x,z,r:1.7,top:P.ground(x,z)+1.6,low:-9})}
      const lg=build([[cyl(.18,.28,15,10),'#4a5054',[0,7.5,0]],[box(3.6,1.6,.3),'#2c3134',[0,15,0]],...[-1.2,0,1.2].flatMap(x=>[-.35,.4].map(y=>[box(.95,.6,.12),'#fff3d8',[x,15+y,.2]]))]),halo=new T.SpriteMaterial({map:canvas(64,64,(x,w)=>spot(x,w/2,w/2,w/2,'rgba(255,214,150,.9)',.3)),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false}),poles=[0,1,2,3,4,5].map(i=>{const a=i/6*6.283+.5,r=R.land-5,x=Math.cos(a)*r,z=Math.sin(a)*r;const s=new T.Sprite(halo);s.position.set(x,P.ground(x,z)+15,z);s.scale.setScalar(9);G.add(s);return{at:[x,P.ground(x,z)-.4,z],ry:Math.atan2(-x,-z)}});G.add(many(lg,paint,poles));
      const rg=rampG(P.ramps[0]);for(const o of P.ramps){const r=mesh(rg,paint);r.position.set(o.x,o.base,o.z);r.rotation.y=o.a;G.add(r)}},

    async sea(G,P){
      const nm=kit.waves.clone();nm.wrapS=nm.wrapT=T.RepeatWrapping;nm.repeat.set(1,1);nm.needsUpdate=true;
      const g=sheet(COARSE?130:190,190,800);{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/22,p.getZ(i)/22)}
      const w=mesh(g,std({color:'#0b3b44',normalMap:nm,normalScale:new T.Vector2(.42,.42),roughness:.2},{key:'pitsea',more:s=>{s.uniforms.uT=uT;
        const F0=`uniform float uT;float wv(vec2 p){return .5*sin(p.x*.085+uT*1.1)+.42*sin(p.y*.12-uT*1.25+p.x*.045)+.2*sin((p.x+p.y)*.27+uT*2.);}\n`;
        s.vertexShader='varying float vUp;\n'+F0+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{float k=smoothstep(420.,200.,length(position.xz)),e=1.2;vec2 g=position.xz;objectNormal=normalize(vec3((wv(g-vec2(e,0.))-wv(g+vec2(e,0.)))*k,2.*e,(wv(g-vec2(0.,e))-wv(g+vec2(0.,e)))*k));}').replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=wv(position.xz)*smoothstep(420.,200.,length(position.xz));transformed.y+=vUp;');
        s.fragmentShader='uniform float uT;varying float vUp;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz','mix(texture2D(normalMap,vNormalMapUv+vec2(uT*.022,uT*.014)).xyz,texture2D(normalMap,vNormalMapUv.yx*2.3-vec2(uT*.03,0.)).xyz,.45)')+`\n{vec3 V0=normalize(vViewPosition),r0=inverseTransformDirection(reflect(-V0,normal),viewMatrix);if(r0.y<.06){r0.y=.06+.4*(.06-r0.y);r0=normalize(r0);normal=normalize(V0+normalize((viewMatrix*vec4(r0,0.)).xyz));}}`).replace('#include <lights_physical_fragment>',`{vec2 q=vRoad.xz;float f=vn(q*.55+uT*.12)*.6+vn(q*1.9-uT*.2)*.4,cr=smoothstep(.45,1.05,vUp+.5*(f-.45));float foam=cr*smoothstep(.52,.75,vn(q*3.1+uT*.3)*.5+f*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.33,.34),smoothstep(-.4,1.1,vUp)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,.94),foam*.85);roughnessFactor=mix(roughnessFactor,.8,foam);}\n#include <lights_physical_fragment>`)}}),false);w.frustumCulled=false;G.add(w);
      const r=await model('rig',38),rig=mesh(r.g,r.mat);rig.position.y=-3;G.add(rig);const s=await model('wreck',37),o=P.solids.find(o=>o.kind==='ship'),ship=mesh(s.g,s.mat);ship.position.set(o.x,-5,o.z);ship.rotation.set(0,o.a+Q,.07);ship.rotation.order='YXZ';G.add(ship);
      const b=bake('boulder',0,[1.95,2.5,2.6]);b.g.computeBoundingSphere();const br=b.g.boundingSphere.radius;const wetM=b.mat;G.add(many(b.g,wetM,P.solids.filter(o=>o.kind==='rock').flatMap(o=>[{at:[o.x,-o.size*.35,o.z],ry:rnd(0,6),s:[o.size/br*1.25,o.size/br*1.7,o.size/br*1.25]},{at:[o.x+o.size*.7,-o.size*.3,o.z-o.size*.4],ry:rnd(0,6),s:o.size/br*.6}])));
      for(const o of P.solids.filter(o=>o.kind==='rock'||o.kind==='leg')){const f=new T.Mesh(new T.RingGeometry(o.r*.8,o.r*1.75,30).rotateX(-Q),foamM());f.position.set(o.x,.1,o.z);f.frustumCulled=false;G.add(f);float.push({m:f,x:o.x,z:o.z,up:.28})}
      const rg=rampG(P.ramps[0]);for(const o of P.ramps){const r=mesh(rg,paint);r.rotation.y=o.a;r.position.set(o.x,0,o.z);G.add(r);float.push({m:r,x:o.x,z:o.z,k:.6,up:0})}
      for(let i=0;i<44;i++){const a=i/44*6.283,x=Math.cos(a)*(R.sea+3),z=Math.sin(a)*(R.sea+3),m=mesh(buoyG,paint,false);m.position.set(x,0,z);G.add(m);float.push({m,x,z,up:0,sway:1})}
      A1.fires=[[4,30,-4]]},

    async air(G,P){
      const m=new T.Mesh(sheet(COARSE?110:170,260,900),std({color:'#fff',roughness:1,envMapIntensity:.9},{key:'pitair',more:s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;varying float vUp;\n'+NOISE+`float hill(vec2 o){float a=cn(o*.022+uT*.006),b=cn(o*.06),c=cn(o*.15+uT*.015);a=a*a*(3.-2.*a);return a*13.+(1.-abs(b*2.-1.))*6.+(1.-abs(c*2.-1.))*2.6;}`+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{vec2 g=position.xz;float h=hill(g);objectNormal=normalize(vec3(h-hill(g+vec2(3.,0.)),3.4,h-hill(g+vec2(0.,3.))));}').replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=hill(position.xz);transformed.y+=vUp;');
        s.fragmentShader='varying float vUp;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec2 o=vRoad.xz;float f=vn(o*.4)*.5+vn(o)*.3+vn(o*2.4)*.2,u=smoothstep(3.,19.,vUp+f*3.);diffuseColor.rgb=mix(vec3(.24,.15,.27),vec3(.82,.64,.54),u)*(.7+.5*f);}').replace('#include <lights_physical_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(.12,.06,.05);\n#include <lights_physical_fragment>')}}));m.position.y=-14;m.frustumCulled=false;G.add(m);
      const isl=await model('island',1);isl.g.computeBoundingBox();const h=isl.g.boundingBox.max.y;for(const o of P.solids)if(o.kind==='isle'){const i=mesh(isl.g,isl.mat);const s=o.size*2.15;i.scale.setScalar(s);i.position.set(o.x,o.y-h*s*.46,o.z);i.rotation.y=rnd(0,6);G.add(i)}
      const o2=bake('boulder',0,[1.95,2.5,2.6]);o2.g.computeBoundingSphere();const br=o2.g.boundingSphere.radius;G.add(many(o2.g,o2.mat,P.solids.filter(o=>o.kind==='spire').flatMap(o=>{const H=o.top+26;return[[1.5,.62,.5,0,0],[1.15,.42,.78,.25,-.2],[.95,.3,.16,-.5,.4]].map(([w,h,y,dx,dz])=>({at:[o.x+dx*o.size*.6,H*y*.62-12,o.z+dz*o.size*.6],ry:rnd(0,6),c:'#8d8078',s:[o.size/br*w*1.1,H*h/br,o.size/br*w*1.1]}))})));
      const ct=await c.tex('assets/worlds/clouds.webp');ct.colorSpace=T.SRGBColorSpace;for(let i=0;i<(COARSE?26:46);i++){const t=ct.clone();t.repeat.set(.5,1);t.offset.x=i%2*.5;t.needsUpdate=true;const s=new T.Sprite(new T.SpriteMaterial({map:t,color:new T.Color('#ffe2cf'),transparent:true,depthWrite:false,opacity:.62,fog:false}));const a=rnd(0,6.3),r=rnd(40,330),k=rnd(26,60);s.position.set(Math.cos(a)*r,i%3?rnd(-2,10):rnd(20,95),Math.sin(a)*r);s.scale.set(k*1.5,k*.75,1);G.add(s);puffs.push(s)}
      A1.fires=[]}};
  const float=[],puffs=[],A1={fires:[]};let foamT=null;const foamM=()=>{foamT??=canvas(256,256,(x,w)=>{for(let i=0;i<900;i++){const a=rnd(0,6.3),d=w*(.27+.2*Math.random()**1.6);spot(x,w/2+Math.cos(a)*d,w/2+Math.sin(a)*d,rnd(2,9),`rgba(255,255,255,${rnd(.1,.5)})`,.6)}});return curved(new T.MeshBasicMaterial({map:foamT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{light:true})};

  async function place(kind){if(places[kind])return places[kind];float.length=0;const G=new T.Group(),p=makePit({kind,owns:()=>false}),n0=p.solids.length;await make[kind](G,p);
    if(kind!=='air'){const w=new T.Mesh(new T.CylinderGeometry(R[kind]+2,R[kind]+2,kind==='land'?14:9,96,1,true),beam('#fff',{map:wallT,side:T.DoubleSide,opacity:.5}));w.position.y=kind==='land'?8:4;w.frustumCulled=false;G.add(w)}
    /* crates: a picture that floats in a shaft of light */
    const pads=p.pads.map(()=>{const g=new T.Group(),k=kind==='air'?3.4:1,s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false,fog:false})),m=beam('#ffc43a',{map:pillarT,side:T.DoubleSide,opacity:.85}),b=new T.Mesh(new T.CylinderGeometry(1.25*k,1.25*k,kind==='air'?16:7,24,1,true),m),r=new T.Mesh(new T.TorusGeometry(1.5*k,.09*k,8,36).rotateX(Q),beam('#ffc43a'));b.position.y=kind==='air'?0:2.1;r.position.y=kind==='air'?-7:-1.2;s.scale.setScalar(2.5*k);g.add(b,r,s);G.add(g);return{g,s,m,r}});
    return places[kind]={G,pads,float:[...float],puffs:puffs.splice(0),fires:A1.fires,extra:p.solids.slice(n0)}}
  const art={};function artOf(k){return art[k]??=(()=>{const good=GOODS.includes(k),col=good?'#4be08a':'#ffc43a',t=canvas(192,192,(x,w)=>{x.fillStyle='#0c141b';x.beginPath();x.arc(w/2,w/2,w/2-4,0,7);x.fill()}),img=new Image();img.onload=()=>{const x=t.image.getContext('2d'),w=192;x.save();x.beginPath();x.arc(w/2,w/2,w/2-8,0,7);x.clip();const s=Math.max(w/img.width,w/img.height);x.drawImage(img,(w-img.width*s)/2,(w-img.height*s)/2,img.width*s,img.height*s);x.restore();x.lineWidth=11;x.strokeStyle=col;x.beginPath();x.arc(w/2,w/2,w/2-8,0,7);x.stroke();t.needsUpdate=true};img.src=pic(k);return{t,col}})()}
  /* parts of wrecks: what they make better, as a sign in a six-sided plate */
  const SIGN={power:['#ff5a3c','M14.500 3.500 20.500 3.500 20.500 9.500 9.500 18.500 5.500 14.500ZM4 12l8 8M7.500 16.500 3.500 20.500'],plate:['#4be08a','M12 2.500 20 5.500V11.500C20 16.500 16.500 20 12 21.500 7.500 20 4 16.500 4 11.500V5.500Z'],engine:['#35d3ff','M13.500 2.500 4.500 14H11.500L10 21.500 19.500 9.500H12.500Z']};
  const partT={};for(const k in SIGN)partT[k]=canvas(160,160,(x,w)=>{x.translate(w/2,w/2);x.beginPath();for(let i=0;i<6;i++)x.lineTo(Math.cos(i*Math.PI/3+Q)*w*.46,Math.sin(i*Math.PI/3+Q)*w*.46);x.closePath();x.fillStyle='#0c141b';x.fill();x.lineWidth=10;x.strokeStyle=SIGN[k][0];x.stroke();x.scale(3.7,3.7);x.translate(-12,-12);x.fillStyle=SIGN[k][0];x.fill(new Path2D(SIGN[k][1]));x.lineWidth=2;x.strokeStyle='#fff';x.lineJoin='round';x.stroke(new Path2D(SIGN[k][1]))});
  const partM=[];function partAt(i){return partM[i]??=(()=>{const g=new T.Group(),m=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false,fog:false})),b=new T.Mesh(new T.CylinderGeometry(.7,.7,5,16,1,true),beam('#fff',{map:pillarT,side:T.DoubleSide,opacity:.9}));b.position.y=1.4;b.frustumCulled=false;g.add(b,m);scene.add(g);return{g,m,b}})()}
  for(const k of PARTS){const d=el('span');d.id='pUp-'+k;d.style.color=SIGN[k][0];d.innerHTML=`<svg viewBox="0 0 24 24"><path d="${SIGN[k][1]}"/></svg><i></i><i></i><i></i>`;$('pUps').append(d)}
  /* steel on the car, more with every plate */
  const steel={};function steelOf(id){return steel[id]??=(()=>{const g=c.SHAPE[id].g;g.computeBoundingBox();const b=g.boundingBox,w=Math.min(1.05,b.max.x)+.02,z=b.min.z,l=b.max.z-b.min.z,y=.5;return[
    build([[box(w*2,.16,.14),'#3a4045',[0,y+.16,z-.1]],[box(w*2,.16,.14),'#3a4045',[0,y-.12,z-.1]],...[-.8,-.28,.28,.8].map(x=>[box(.09,.5,.12),'#555c62',[x*w,y,z-.1]])]),
    build([-.8,-.28,.28,.8].map(x=>[new T.ConeGeometry(.12,.62,10),'#c9ced2',[x*w,y,z-.44],[-Q,0,0]])),
    build([-1,1].flatMap(e=>[[box(.07,.42,l*.42),'#3a4045',[e*(w+.03),.62,z+l*.5]],...[-.32,-.11,.11,.32].map(k=>[new T.ConeGeometry(.09,.4,8),'#c9ced2',[e*(w+.22),.62,z+l*(.5+k*.6)],[0,0,-e*Q]])]))]})()}
  const pic=k=>`assets/ui/${k==='shield'?'armor':k}.webp`;

  /* ---------- things that fly past ---------- */
  function pool(n,f){const a=Array.from({length:n},()=>{const m=f();m.visible=false;m.frustumCulled=false;scene.add(m);return{m,t:0}});let i=0;return{a,get(t){const o=a[i=(i+1)%n];o.t=o.all=t;o.m.visible=true;return o},step(dt,f){for(const o of a)if(o.t>0){o.t-=dt;if(o.t<=0)o.m.visible=false;else f?.(o,o.t/o.all)}}}}
  const lineG=new T.BoxGeometry(1,1,1).translate(0,0,-.5),tracers=pool(26,()=>new T.Mesh(lineG,beam('#ffd9a0',{opacity:.9}))),beams=pool(4,()=>new T.Mesh(lineG,beam('#7ff3ff'))),rings=pool(5,()=>new T.Mesh(new T.RingGeometry(.86,1,48).rotateX(-Q),beam('#ffe2b0',{side:T.DoubleSide})));
  const span=(m,a,b,w)=>{m.position.copy(a);m.lookAt(b);m.rotateY(Math.PI);m.scale.set(w,w,a.distanceTo(b))},va=new T.Vector3(),vb=new T.Vector3();
  const rocketG=()=>c.ARMS.aam||c.GEO.missile,shotM=[],mineM=new Map();
  const shotOf=k=>{let o=shotM.find(o=>!o.m.visible&&o.k===k);if(!o){const m=k==='plasma'?new T.Mesh(new T.IcosahedronGeometry(.75,3),beam('#b46bff')):k==='shell'?new T.Mesh(build([[cyl(.24,.24,1.4,14),'#ffb319',[0,0,0],[Q,0,0]],[new T.ConeGeometry(.24,.6,14),'#8d2018',[0,0,-1],[-Q,0,0]]]),paint):new T.Mesh(c.GEO.missile.clone().rotateY(Math.PI),metal);if(k==='swarm')m.scale.setScalar(.7);if(k==='missile'&&A.kind==='air')m.scale.setScalar(1.5);m.frustumCulled=false;o={m,k};scene.add(m);shotM.push(o)}o.m.visible=true;return o};
  const lock=new T.Sprite(new T.SpriteMaterial({map:canvas(128,128,(x,w)=>{x.strokeStyle='#ffd25a';x.lineWidth=7;for(let i=0;i<4;i++){x.save();x.translate(w/2,w/2);x.rotate(i*Q);x.beginPath();x.arc(0,0,w*.41,-.42,.42);x.stroke();x.restore()}}),transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false,sizeAttenuation:false}));lock.scale.setScalar(.085);lock.renderOrder=9;lock.visible=false;scene.add(lock);

  const far=o=>Math.hypot(o.x-cam.position.x,o.y-cam.position.y,o.z-cam.position.z);
  function boom(x,y,z,k){const d=Math.hypot(x-cam.position.x,z-cam.position.z),n=(COARSE?.55:1)*(d>120?.5:1);bit(3,x,y+.5,z,0,15*k,'#fff');bit(3,x,y+.3,z,0,7*k,'#ffd9a0');for(let i=0;i<16*k*n;i++)bit(1,x+rnd(-.7,.7)*k,y+rnd(0,.9),z+rnd(-.7,.7)*k,11*k,2.3*k,'#fff');for(let i=0;i<11*k*n;i++)bit(2,x+rnd(-1,1)*k,y+rnd(.4,1.6),z+rnd(-1,1)*k,10*k,2.6*k,'#888');for(let i=0;i<30*k*n;i++)bit(0,x,y,z,15*Math.sqrt(k),1,pick(['#ffb648','#ffe2a0','#ff7a2a']));
    if(A.kind==='sea'&&y<3)for(let i=0;i<14*k*n;i++){const b=bit(2,x+rnd(-1,1),.4,z+rnd(-1,1),4,1.6*k,'#fff');b.vy=rnd(4,12)*k}
    const r=rings.get(.42);r.m.position.set(x,y+.2,z);r.k=k*11;lamp.position.set(x,y+3,z);lit=Math.max(lit,k*(1-clamp(d/150,0,.8)));shake=Math.max(shake,k*clamp(1-d/55,0,1)*1.1);sfx.blast(k,d)}

  /* ---------- one match ---------- */
  let P=null,views=new Map(),M=null,ctl={},last=0,sent=0,pos=0,lines=[],hud={},camA=0,camP=0,stick=null,keys={},over=false,fov=60,quick=0,gunT=0,beep=0;
  const me=()=>P?.all.get(M.me),online=()=>!!M.race&&F.in&&F.room?.race===M.race,host=()=>!online()||F.room.pitHost===F.id,owns=f=>f.id===M.me||!!f.bot&&host();
  const spec=(kind,id)=>c.fleet(kind).find(x=>x.id===id)||c.fleet(kind)[0];
  const botLook=(i,kind,seed)=>{const list=c.fleet(kind),k=(seed+i*7)%997;return{id:'b'+i,bot:true,name:NAMES[(k*5+i)%NAMES.length],car:list[(k+i)%list.length].id,paint:(k+i*3)%PAINTS.length,weapon:'missile'}};
  function enter(o){ // a new fighter and its picture
    if(P.all.has(o.id))return;let name=o.name,n=2;while(o.bot&&[...P.all.values()].some(f=>f.name===name))name=NAMES[(NAMES.indexOf(o.name)+n++)%NAMES.length];const f=P.add({...o,name,spec:spec(M.kind,o.car)});if(!owns(f)){f.y=A.kind==='air'?60:0;f.safe=1}look(f)}
  function look(f){views.get(f.id)?.free();const v=c.car({id:f.id,name:f.name,car:f.car,paint:f.paint,weapon:f.arm||'missile'},M.kind);scene.add(v.G);if(M.kind==='land'){v.steel=steelOf(v.car).map(g=>{const m=new T.Mesh(g,metal);m.castShadow=true;m.visible=false;v.G.add(m);return m})}if(M.kind==='sea'){v.foam=new T.Group();v.foam.add(c.wake());v.plume=c.plume();v.G.add(v.plume.G);scene.add(v.foam)}v.n.visible=f.id!==M.me;v.n.traverse(o=>{if(o.material)o.material.depthTest=true});v.y0=v.n.position.y;const free=v.free;v.free=()=>{v.G.removeFromParent();v.foam?.removeFromParent();free()};views.set(f.id,v)}
  const gone=id=>{P.drop(id);views.get(id)?.free();views.delete(id)};
  /* who is here: people from the room, and bots in the empty places */
  function roster(){
    const people=online()?F.room.members.filter(m=>m.here&&!m.out&&(m.in||m.id===M.me)):[];
    if(online()){for(const m of people){const f=P.all.get(m.id);if(!f)enter({id:m.id,name:m.name,car:m.car,paint:m.paint});else if(f.car!==m.car||f.paint!==m.paint||f.name!==m.name){Object.assign(f,{car:m.car,paint:m.paint,name:m.name,spec:spec(M.kind,m.car)});look(f)}}for(const f of [...P.all.values()])if(!f.bot&&f.id!==M.me&&!people.some(m=>m.id===f.id))gone(f.id)}
    else for(const f of [...P.all.values()])if(!f.bot&&f.id!==M.me)gone(f.id);
    if(host()){const want=SIZE-Math.max(1,people.length),bots=[...P.all.values()].filter(f=>f.bot);for(let i=bots.length;i<want;i++){let k=0;while(P.all.has('b'+k))k++;enter(botLook(k,M.kind,M.seed))}for(let i=want;i<bots.length;i++)gone(bots.at(-1-(i-want)).id)}
    else for(const f of [...P.all.values()])if(f.bot&&performance.now()-(f.heard||0)>5000)gone(f.id)}
  const FX={
    shot({f,o}){const t=tracers.get(.07),s=pickSide(f);va.set(f.x-Math.sin(f.a)*2+s*Math.cos(f.a),f.y+(P.air?0:1.4),f.z-Math.cos(f.a)*2-s*Math.sin(f.a));vb.set(o.x+rnd(-.8,.8),o.y+(P.air?0:.8)+rnd(-.4,.6),o.z+rnd(-.8,.8));const L=va.distanceTo(vb),k=rnd(.15,.6);vb.lerpVectors(va,vb,Math.min(1,k+10/L));va.lerpVectors(va,vb,k);span(t.m,va,vb,.09);bit(3,f.x-Math.sin(f.a)*2.6,f.y+(P.air?0:1.4),f.z-Math.cos(f.a)*2.6,0,1.1,'#ffcf80');if(f.id===M.me&&performance.now()-gunT>95){gunT=performance.now();sfx.shot()}},
    hit({f,by,kind}){if(far(f)<130)puff(f.x,f.y+1,f.z,kind==='gun'?3:9,['#ffd27a','#ff9a3c','#fff2c0'],7,.7);if(by===M.me&&kind!=='flame')tone(1500,1100,.05,.05,'triangle')},
    hurt({f,dmg,kind}){if(f.id!==M.me)return;$('pHurt').style.opacity=clamp(.25+dmg/40,0,.9);setTimeout(()=>{$('pHurt').style.opacity=0},90);shake=Math.max(shake,clamp(dmg/40,.08,.7));if(kind!=='gun'&&kind!=='flame')sfx.hit()},
    dead({f,by}){boom(f.x,f.y+.6,f.z,1);const v=views.get(f.id);if(v){v.spin1=[rnd(-7,7),rnd(-4,4),rnd(-8,8)];v.mat.userData.hurt.value.set(1,1)}const k=P.all.get(by);feed(k,f);if(by===M.me){sfx.power();tone(1300,1700,.12,.08,'triangle',.05)}},
    back({f}){if(f.id===M.me){camA=f.a;sfx.power()}puff(f.x,f.y+1,f.z,14,['#7ff3ff','#fff'],8,.9)},
    use({f,k}){const d=far(f);if(d>110)return;if(k==='missile'||k==='swarm'||k==='shell'){hissy(k,d);for(let i=0;i<6;i++)bit(2,f.x+Math.sin(f.a)*2,f.y+1.2,f.z+Math.cos(f.a)*2,4,1,'#ddd')}else if(k==='plasma')tone(300,900,.25,.09,'sawtooth');else if(k==='mine')tone(240,120,.15,.12,'triangle')},
    trail(b){if(b.k==='plasma'){if(Math.random()<.6)bit(0,b.x,b.y,b.z,1.4,1.2,'#c78bff');return}if(Math.random()<(COARSE?.55:.9))bit(2,b.x,b.y,b.z,.7,b.k==='swarm'?.6:.95,'#ddd');bit(1,b.x,b.y,b.z,.8,.55,'#fff')},
    boom({x,y,z,k}){boom(x,y,z,k==='swarm'?.35:k==='plasma'?.4:k==='shell'?.85:.6);if(k==='plasma')puff(x,y,z,16,['#c78bff','#fff'],10,1)},
    beam({f,o}){const b=beams.get(.22);va.set(f.x-Math.sin(f.a)*2,f.y+(P.air?0:1.3),f.z-Math.cos(f.a)*2);if(o)vb.set(o.x,o.y+(P.air?0:.8),o.z);else vb.set(f.x-Math.sin(f.a)*90,f.y+1+(P.air?Math.sin(f.p)*90:0),f.z-Math.cos(f.a)*90);span(b.m,va,vb,.3);tone(1800,200,.3,.12*clamp(1-far(f)/120,0,1)+.001,'sawtooth');if(o)puff(o.x,o.y+1,o.z,14,['#7ff3ff','#fff'],9,.9)},
    fire({f}){for(let i=0;i<(COARSE?5:9);i++){const b=bit(1,f.x-Math.sin(f.a)*2.6,f.y+(P.air?0:1.1),f.z-Math.cos(f.a)*2.6,1.6,1.5,'#fff'),v=rnd(18,34)*(P.air?1.8:1);b.vx+=f.vx-Math.sin(f.a+rnd(-.16,.16))*v;b.vz+=f.vz-Math.cos(f.a+rnd(-.16,.16))*v;b.vy+=f.vy*.6}if(f.id===M.me)c.hiss(.14,.16,1200)},
    ring({f}){const r=rings.get(.6);r.m.position.set(f.x,f.y+.8,f.z);r.k=P.air?46:28;tone(1200,80,.6,.14*clamp(1-far(f)/120,.02,1),'sawtooth');puff(f.x,f.y+1,f.z,24,['#7ff3ff','#fff'],16,1.2)},
    got({f,p,k,g}){const s=SIGN[k];if(f)puff(p.x,p.y,p.z,g?30:14,s?[s[0],'#fff']:['#ffe08a','#fff'],9,.9);if(f?.id!==M.me)return;if(s||g||f.lvl>1&&f.arm===k){sfx.power();if(s){const d=$('pUp-'+k);d.classList.remove('new');void d.offsetWidth;d.classList.add('new')}const r=rings.get(.4);r.m.position.set(f.x,f.y+.6,f.z);r.k=9}else sfx.coin()},
    jump({f}){if(f.id===M.me)sfx.leap()},land({f,k}){if(far(f)<70){for(let i=0;i<8;i++)dust(f,2.4);if(f.id===M.me){P.sea?sfx.splash(.6):sfx.land();shake=Math.max(shake,.2*k)}}},
    bump({f,k}){if(far(f)<70)puff(f.x-Math.sin(f.a)*1.8,f.y+.8,f.z-Math.cos(f.a)*1.8,10,['#ffd27a','#ff9a3c','#fff2c0'],7,.7);if(f.id===M.me){sfx.crunch(clamp(k,.3,1));shake=Math.max(shake,k*.5)}},
    ram({f,o,k}){puff((f.x+o.x)/2,(f.y+o.y)/2+.8,(f.z+o.z)/2,18,['#fff7b0','#ffcf3f','#ff8a3a'],10,.9);if(f.id===M.me||o.id===M.me){sfx.crunch(1);shake=Math.max(shake,.5)}}};
  let sideN=0;const pickSide=f=>{sideN^=1;return(sideN?1:-1)*(P.air?1.4:.12)},hissy=(k,d)=>c.hiss(.45,.3*clamp(1-d/120,0,1)+.001,1500);
  const dust=(f,up=1.2)=>{const b=bit(2,f.x+Math.sin(f.a)*1.6+rnd(-.9,.9),f.y+.25,f.z+Math.cos(f.a)*1.6+rnd(-.9,.9),up,P.sea?.7:1.15,'#ddd');b.tan=!P.sea;b.t=b.m=rnd(.4,.9)};
  function feed(k,f){const li=el('li');const n=x=>{const b=el('b','',x?.name||'');b.dir='auto';b.style.color=x?PAINTS[x.paint]&&x.paint!==4?`color-mix(in srgb, ${PAINTS[x.paint]} 45%, white)`:'#fff':'#fff';return b};if(k)li.append(n(k));li.append(el('i','','✕'),n(f));if(k?.id===M.me||f.id===M.me)li.className='me';$('pFeed').append(li);while($('pFeed').children.length>3)$('pFeed').firstChild.remove();setTimeout(()=>li.remove(),3200)}

  /* ---------- start, end ---------- */
  A.ready=async kind=>{const fl=c.fleet(kind).map(x=>x.id);await Promise.all([grow(...fl,'aam'),place(kind)])};
  A.start=async o=>{ // {kind, race?, seed, startAt?, open?}
    const token=quick=quick+1;await A.ready(o.kind);if(token!==quick)return false;if(A.on)clear();
    M={me:o.race?F.id:'me',...o,t0:performance.now()};A.kind=o.kind;A.on=true;over=false;hud={};stick=null;keys={};lines=[];
    const pl=places[o.kind];for(const k in places)places[k].G.removeFromParent();scene.add(pl.G,c.dust);sky.material.uniforms.uCity.value=o.kind==='sea'?0:.8;sky.material.uniforms.uHaze.value=soft();c.wear(true,soft());
    P=makePit({kind:o.kind,seed:o.seed,owns:f=>owns(f),out:e=>{if(online())lines.push(e)},fx:(k,x)=>FX[k]?.(x)});P.solids.push(...pl.extra);ctl={steer:0,gas:0,climb:0,dir:null,boost:false};
    const mine=c.fleet(o.kind),id=save[c.slot(o.kind)];enter({id:M.me,name:c.name(),car:mine.some(x=>x.id===id)?id:mine[0].id,paint:save.paint});roster();const f=me();camA=f.a;cam.position.set(f.x*1.3,f.y+20,f.z*1.3);
    c.show('pit');for(const id of['pEnd','pMenu'])$(id).hidden=true;$('pFeed').replaceChildren();$('pHelp').hidden=false;$('pHelp').textContent=tr(COARSE?'pitTouch':'pitKeys');$('pHud').hidden=false;c.count('arena_'+o.kind+(o.race?o.open?'_online':'_friends':'_bots'));gl.compile(scene,cam);return true};
  function clear(){for(const id of [...views.keys()])gone(id);for(const o of shotM)o.m.visible=false;for(const m of mineM.values())m.removeFromParent();mineM.clear();lock.visible=false;P=null}
  A.leave=()=>{quick++;if(!A.on)return;clear();A.on=false;c.scene.add(c.dust);c.wear(false);c.rev(0,0)};
  /* where the match is: seconds since the start, below 0 before it */
  const clockT=()=>M.race&&M.startAt?(F.now()-M.startAt)/1000:M.solo??-3.4;
  function finish(){
    if(over)return;over=true;const all=P.order(),f=me(),n=all.indexOf(f)+1,win=[60,40,25,15][n-1]||8,coins=win+f.kills*6;save.coins+=coins;const lv=c.driver();save.xp+=40+f.kills*22+(n===1?60:0);c.store();sfx.power();lock.visible=false;stick=null;$('pStick').hidden=true;
    $('pHud').hidden=true;$('pMenu').hidden=true;$('pEnd').hidden=false;$('pTitle').textContent=n===1?tr('pitWin'):tr('finished',{n});$('pPrize').textContent='+'+coins+' '+tr('coins')+(c.driver()>lv?' · '+tr('levelUp',{n:c.driver()}):'');
    const t=$('pRows');t.replaceChildren((()=>{const h=el('tr');h.append(...['','',tr('kills'),tr('pitLost')].map(x=>{const e=el('th','',x);e.scope='col';return e}));return h})(),...all.map((x,i)=>{const r=el('tr',x===f?'me':''),w=el('td','who'),d=el('i','dot'),b=el('b','',x.name);d.style.background=PAINTS[x.paint]||PAINTS[0];b.dir='auto';w.append(d,b);r.append(el('td','num',i+1),w,el('td','num',x.kills),el('td','',x.deaths));return r}));
    const g=$('pAgain');g.hidden=!!M.open;g.textContent=tr(M.race&&F.in?'pitRoom':'again');$('pNext').textContent=M.open&&F.in?tr('pitSoon'):'';(g.hidden?$('pLeave'):g).focus({preventScroll:true})}
  $('pAgain').onclick=()=>{if(M?.race&&F.in)c.toRoom();else A.start({kind:A.kind,seed:Math.random()*1e9|0})};
  $('pLeave').onclick=()=>c.quit(M?.open);$('pQuit').onclick=()=>{if(M.race&&!over)F.send({t:'out',race:M.race});c.quit(M?.open)};$('pBack').onclick=()=>A.menu(false);$('pPause').onclick=()=>A.menu(true);
  A.menu=on=>{if(over)return;$('pMenu').hidden=!on;stick=null;$('pStick').hidden=true;keys={};if(on)$('pBack').focus({preventScroll:true})};
  A.lost=()=>{if(A.on&&M.race&&!over){M.me=M.me;const t=clockT();M.race=0;M.solo=t}};

  /* ---------- the others ---------- */
  const r1=v=>Math.round(v*100)/100;
  function tell(now){if(!online()||over)return;if(now-pos>450){pos=now;F.pos({race:M.race,d:0,x:0,v:0,hp:clamp(Math.ceil(me().hp/34),0,3),max:3,pts:me().kills})}if(now-sent<100)return;sent=now;
    const s=[];for(const f of P.all.values())if(owns(f))s.push([f.id,r1(f.x),r1(f.y),r1(f.z),r1(((f.a%6.2832)+6.2832)%6.2832),r1(f.p),r1(f.l),r1(f.v),Math.round(f.hp),(f.boost?2:0)|(f.shield>0?4:0)|(f.dead>0?8:0)|(f.safe>0?16:0)|(f.jam>0?32:0)|(f.floor?64:0),f.arm||'',f.kills,f.deaths,f.fire||'',f.lvl+4*f.up.power+16*f.up.plate+64*f.up.engine]);
    F.send({t:'pit',race:M.race,s,e:lines.splice(0,60)})}
  A.take=m=>{if(!A.on||!P||!online()||m.from===M.me)return;const now=performance.now();
    for(const s of m.s||[]){if(!Array.isArray(s)||s.length<14||!s.slice(1,10).every(Number.isFinite))continue;const [id,x,y,z,a,p,l,v,hp,fl,arm,kills,deaths,fire,more]=s;let f=P.all.get(id);
      if(!f){if(/^b\d$/.test(id)&&m.h&&!host()){enter(botLook(+id[1],M.kind,M.seed));f=P.all.get(id)}else continue}if(owns(f))continue;
      const fresh=!f.net;f.net={x,y,z,a,p,l,v,t:now};f.heard=now;if(Number.isFinite(more)){f.lvl=clamp(more&3,1,3);f.up={power:more>>2&3,plate:more>>4&3,engine:more>>6&3};f.max=P.life(f)}f.hp=clamp(hp,0,f.max);f.boost=!!(fl&2);f.shield=fl&4?1:0;f.safe=fl&16?1:0;f.jam=fl&32?1:0;f.floor=!!(fl&64);f.arm=ARMS[arm]?arm:'';f.kills=kills|0;f.deaths=deaths|0;f.fire=typeof fire==='string'?fire:'';
      if(!(fl&8)&&f.dead>0&&f.dead<2.4||fresh||Math.hypot(f.x-x,f.z-z)>45){f.dead=0;Object.assign(f,{x,y,z,a,p,l})}if(fl&8&&!(f.dead>0))f.dead=1}
    for(const e of m.e||[])P.take(e,m.from,m.h)};
  function follow(f,dt){const n=f.net;if(!n||f.dead>0)return;const age=clamp((performance.now()-n.t)/1000,0,.7),k=Math.cos(n.p)*n.v*age,x=n.x-Math.sin(n.a)*k,z=n.z-Math.cos(n.a)*k,y=n.y+(P.air?Math.sin(n.p)*n.v*age:0),ox=f.x,oz=f.z;f.x=damp(f.x,x,9,dt);f.z=damp(f.z,z,9,dt);f.y=P.air?damp(f.y,y,9,dt):n.y-P.ground(n.x,n.z)<.6?P.ground(f.x,f.z):damp(f.y,y,12,dt);f.a+=turnTo(f.a,n.a)*(1-Math.exp(-9*dt));f.p=damp(f.p,n.p,8,dt);f.l=damp(f.l,n.l,8,dt);f.v=n.v;f.vx=(f.x-ox)/Math.max(dt,.004);f.vz=(f.z-oz)/Math.max(dt,.004);f.nos=1;
    /* their gun, only as a picture */
    const o=f.fire&&P.all.get(f.fire);if(o&&(f.gun=(f.gun||0)-dt)<0){f.gun=.1;FX.shot({f,o})}}

  /* ---------- every picture ---------- */
  function steer(f){const k=keys,L=k.ArrowLeft||k.KeyA,Rt=k.ArrowRight||k.KeyD,U=k.ArrowUp||k.KeyW,D=k.ArrowDown||k.KeyS,x=f.ctl;Object.assign(x,{dir:null,steer:(L?1:0)-(Rt?1:0),gas:P.air?(k.KeyX?-1:1):(U?1:0)-(D?1:0),climb:(U?1:0)-(D?1:0),boost:!!(k.ShiftLeft||k.ShiftRight||k.turbo)});
    if(stick){const dx=stick.x-stick.x0,dy=stick.y-stick.y0,l=Math.hypot(dx,dy),m=clamp(l/52,0,1);if(P.air){x.steer=clamp(-dx/52,-1,1);x.climb=clamp(-dy/52,-1,1)}else if(l>9){const q=Math.atan2(-dx,-dy);if(Math.abs(q)>2.45){x.gas=-m;x.steer=clamp(-dx/52,-1,1)}else{x.dir=camA+q;x.gas=Math.max(.35,m)}}}
    if(x.boost&&!P.air&&x.gas===0&&x.dir===null)x.gas=1;if(k.use&&f.arm)P.use(f)}
  const eye=new T.Vector3(),at=new T.Vector3(),want=new T.Vector3(),qa=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ');
  function camera(f,dt){
    const tall=cam.aspect<1,back=(P.air?15:10.5)*(tall?1.12:1),up=P.air?4.4:4.6,s=f.dead>0?.25:1;if(!(f.dead>0)){camA+=turnTo(camA,f.a)*(1-Math.exp(-(P.air?4.6:3.6)*dt));camP=damp(camP,P.air?f.p*.8:clamp(f.p,-.3,.3)*.35,4,dt)}else camA+=dt*.35;
    let b=back;const cp=Math.cos(camP),H=()=>want.set(f.x+Math.sin(camA)*b*cp,f.y+up*(f.dead>0?1.5:1)-Math.sin(camP)*b,f.z+Math.cos(camA)*b*cp);H();for(let i=0;i<5&&P.solids.some(o=>o.kind!=='leg'&&want.y<o.top+1&&want.y>o.low-1&&Math.hypot(want.x-o.x,want.z-o.z,o.t==='s'?want.y-o.y:0)<(o.t==='b'?Math.min(o.hx,o.hz)+1.2:o.r+.8));i++){b*=.74;H()}
    if(!P.air)want.y=Math.max(want.y,P.ground(want.x,want.z)+2.2);if(eye.distanceTo(want)>70)eye.copy(want);eye.lerp(want,1-Math.exp(-(P.air?16:13)*dt));cam.position.copy(eye);if(shake>0){shake=Math.max(0,shake-dt*1.9);const k=c.calm?0:shake*shake*.9;cam.position.x+=rnd(-k,k);cam.position.y+=rnd(-k,k)}
    at.set(f.x-Math.sin(camA)*14,f.y+(P.air?1.5:1.6)+Math.sin(camP)*22,f.z-Math.cos(camA)*14);cam.up.set(0,1,0);cam.lookAt(at);if(P.air)cam.rotateZ(clamp(f.l,-1,1)*.16*s);
    fov=damp(fov,(tall?74:60)+(f.boost?11:0),4,dt);if(Math.abs(cam.fov-fov)>.05||cam.aspect!==innerWidth/innerHeight){cam.fov=fov;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
    sky.position.copy(cam.position);sun.target.position.set(f.x,f.y,f.z);sun.position.set(f.x-51,f.y+42,f.z-51)}
  function draw(dt,t){
    const pl=places[A.kind],f0=me();uT.value=P.t;for(const o of pl.float){const y=P.ground===undefined?0:wave(o.x,o.z)*(o.k??1);o.m.position.y=y+o.up;if(o.sway)o.m.rotation.z=Math.sin(P.t*1.3+o.x)*.18}
    P.pads.forEach((p,i)=>{const v=pl.pads[i],on=P.free(p);v.g.visible=on;if(!on)return;const a=artOf(P.what(p)),G1=P.gold(p);if(G1&&!v.big){v.big=true;v.s.scale.multiplyScalar(1.5);v.r.scale.setScalar(1.5)}if(v.s.material.map!==a.t){v.s.material.map=a.t;v.s.material.needsUpdate=true;v.m.color.set(a.col);v.r.material.color.set(a.col)}v.g.position.set(p.x,P.sea?wave(p.x,p.z)+1.5:p.y,p.z);v.s.position.y=.8+Math.sin(P.t*2.2+i)*.22;v.r.rotation.y=P.t});
    {let i=0;for(const p of P.parts.values()){const v=partAt(i++);v.g.visible=p.t>4||Math.floor(p.t*7)%2>0;if(v.k!==p.k){v.k=p.k;v.m.material.map=partT[p.k];v.m.material.needsUpdate=true;v.b.material.color.set(SIGN[p.k][0])}v.g.position.set(p.x,p.y,p.z);v.m.position.y=.3+Math.sin(P.t*3+i)*.18;const k=P.air?2.8:1.7;v.m.scale.set(k,k,1);v.b.scale.set(P.air?2.4:1,P.air?2.4:1,P.air?2.4:1)}for(;i<partM.length;i++)partM[i].g.visible=false}
    for(const [x,y,z] of pl.fires)if(Math.hypot(x-f0.x,z-f0.z)<115&&Math.random()<dt*(COARSE?9:16)){bit(1,x+rnd(-.7,.7),y,z+rnd(-.7,.7),1.4,1.7,'#fff');if(Math.random()<.5){const b=bit(2,x,y+1.4,z,1.6,2.2,'#888');b.vy+=3;b.t=b.m=rnd(1.5,2.8)}}
    for(const [id,v] of views){const f=P.all.get(id);if(!f)continue;const G=v.G,h=v.mat.userData.hurt.value;G.position.set(f.x,f.y,f.z);
      if(f.dead>0&&v.spin1){v.r1=(v.r1||0)+dt;G.rotation.set(v.r1*v.spin1[0]*.5,f.a+v.r1*v.spin1[1]*.4,v.r1*v.spin1[2]*.4);if(far(f)<120&&Math.random()<dt*26){bit(1,f.x+rnd(-.8,.8),f.y+.6,f.z+rnd(-.8,.8),2,1.7,'#fff');bit(2,f.x,f.y+1.4,f.z,2,1.8,'#888')}}
      else{if(v.r1){v.r1=0;v.spin1=null}const k=clamp(1-f.hp/f.max,0,1);h.set(k*.75,k*.62);G.rotation.order='YXZ';G.rotation.set(f.p,f.a,P.air?f.l*.95:f.l)}
      const blink=f.safe>0&&!(f.dead>0);G.visible=!!(owns(f)||f.net)&&(!blink||Math.floor(performance.now()/90)%3>0);
      {const key=f.arm+f.lvl+'/'+f.up.power+f.up.plate;if(v.key!==key){v.key=key;const [g,w]=v.arms;g.scale.setScalar(1+.22*f.up.power);w.visible=!!f.arm;if(f.arm){grow(f.arm);c.arm(w,f.arm,v.car);w.scale.setScalar((P.air?1:1.05)+.1*(f.lvl-1))}v.steel?.forEach((m,i)=>m.visible=i<f.up.plate)}}
      const n=v.n;if(n.visible){G.updateMatrixWorld();qa.copy(G.quaternion).invert();n.quaternion.copy(qa).multiply(cam.quaternion);const d=far(f),s=clamp(d/24,.9,5);n.scale.setScalar(s);n.position.set(0,0,0);va.set(0,v.y0+.3+s*.45,0).applyQuaternion(qa);n.position.copy(va);v.bar.scale.x=clamp(f.hp/f.max,.001,1);n.children.forEach(o=>o.visible=!(f.dead>0));n.material.opacity=f.dead>0?0:clamp(1.25-d/(P.air?230:135),0,1)}
      if(v.spin)v.spin.rotation.z+=dt*34;for(let i=0;i<v.w.length;i++){const w=v.w[i];w.rotation.x-=f.v*dt/.36;if(w.position.z<0)w.rotation.y=damp(w.rotation.y,clamp((f.w||0)*.25,-.45,.45),10,dt)}
      if(v.foam){const y=wave(f.x,f.z);v.foam.visible=f.floor&&!(f.dead>0)&&f.v>5;v.foam.position.set(f.x,y+.12,f.z);v.foam.rotation.y=f.a;v.foam.scale.set(1,1,clamp(f.v/26,.3,1.5));v.plume.set(f.floor&&!(f.dead>0)?Math.max(0,f.v)*1.05:0,-(f.w||0)*6,f.boost,Math.sin(P.t*9+f.x)*.12)}
      if(f.dead>0||far(f)>140)continue;if(!P.air&&f.floor&&Math.abs(f.v)>9&&Math.random()<dt*(Math.abs(f.slide||0)>5?55:f.id===M.me?26:12))dust(f,P.sea?2.4:1.2);
      if(f.boost&&Math.random()<dt*50){const b=bit(1,f.x+Math.sin(f.a)*2.4,f.y+(P.air?0:.6),f.z+Math.cos(f.a)*2.4,1,.95,'#fff');b.vx+=Math.sin(f.a)*9;b.vz+=Math.cos(f.a)*9}
      if(P.air&&Math.random()<dt*(f.boost?60:22)){const b=bit(2,f.x+Math.sin(f.a)*3,f.y,f.z+Math.cos(f.a)*3,.3,f.boost?.95:.6,'#ddd');b.t=b.m=1.1}
      if(f.shield>0&&Math.random()<dt*50){const a=rnd(0,6.3);bit(0,f.x+Math.cos(a)*2.4,f.y+rnd(.2,2),f.z+Math.sin(a)*2.4,.8,1.3,'#7dffc0')}if(f.jam>0&&Math.random()<dt*30)puff(f.x,f.y+1.2,f.z,1,['#7ff3ff'],4,.7);if(f.hp<f.max*.35&&Math.random()<dt*14)bit(2,f.x,f.y+1.2,f.z,1.6,1.2,'#888')}
    for(const o of shotM)o.used=false;for(const b of P.shots){const o=b.view?.m.visible&&b.view.k===b.k&&!b.view.used?b.view:(b.view=shotOf(b.k));o.used=true;o.m.position.set(b.x,b.y,b.z);o.m.rotation.set(b.p,b.a,0,'YXZ')}for(const o of shotM)if(!o.used)o.m.visible=false;
    for(const m of P.mines.values()){let o=mineM.get(m.id);if(!o){o=new T.Mesh(c.GEO.mine,metal);o.castShadow=true;if(P.air)o.scale.setScalar(2);scene.add(o);mineM.set(m.id,o)}o.position.set(m.x,m.y-(P.air?0:.4),m.z);if(Math.floor(P.t*3)%2&&Math.random()<dt*8)bit(3,m.x,m.y+.9,m.z,0,1.1,'#ff3a22')}for(const [id,o] of mineM)if(!P.mines.has(id)){o.removeFromParent();mineM.delete(id)}
    tracers.step(dt,(o,k)=>{o.m.material.opacity=k});beams.step(dt,(o,k)=>{o.m.material.opacity=k;o.m.scale.x=o.m.scale.y=.1+.4*k});rings.step(dt,(o,k)=>{o.m.scale.setScalar(o.k*(1-k*k)+.5);o.m.material.opacity=k});
    lit=Math.max(0,lit-dt*3.4);lamp.intensity=lit*lit*900;const o=f0.fire&&!over&&P.all.get(f0.fire);lock.visible=!!o;if(o)lock.position.set(o.x,o.y+(P.air?0:.8),o.z);
    if(P.shots.some(b=>b.to===M.me&&b.from!==M.me&&b.s.turn&&far(b)<90)&&(beep-=dt)<0){beep=.28;tone(1250,1250,.07,.07)}
    c.bits(dt,0);sky.material.uniforms.uSky.value=kit.sky;gl.render(scene,cam)}
  const wave=(x,z)=>P.sea?waveAt(x,z,P.t):0;
  const put=(id,v)=>{if(hud[id]!==v){hud[id]=v;$(id).textContent=v}};
  function screen(t){
    const f=me(),all=P.order();put('pPlace',(all.indexOf(f)+1)+'/'+all.length);put('pKills',f.kills);const left=clamp(Math.ceil(TIME-Math.max(0,t)),0,TIME);put('pTime',(left/60|0)+':'+String(left%60).padStart(2,'0'));if(hud.low!==left<=10){hud.low=left<=10;$('pTime').classList.toggle('low',hud.low)}
    const n=t<0?Math.ceil(-t):t<1.1?'go':'';if(hud.n!==n){hud.n=n;$('pCount').textContent=n==='go'?tr('go'):n>3?'':n;if(n==='go')tone(880,880,.3,.12,'triangle');else if(n&&n<4)tone(440,440,.12,.1,'triangle')}if(t>7&&!$('pHelp').hidden)$('pHelp').hidden=true;
    const w=(k,v)=>{v=Math.round(v*100)/100;if(hud[k]!==v){hud[k]=v;$(k).style.transform=`scaleX(${v})`}};w('pHp',clamp(f.hp/f.max,0,1));w('pNos',f.nos);{const k=f.hp<f.max*.3?'bad':f.shield>0?'safe':'';if(hud.hpk!==k){hud.hpk=k;$('pHp').className=k}}
    const b=$('pUse');if(hud.arm!==f.arm+f.lvl){hud.arm=f.arm+f.lvl;b.classList.toggle('none',!f.arm);b.style.backgroundImage=f.arm?`url(${pic(f.arm)})`:'';if(f.arm){b.classList.remove('new');void b.offsetWidth;b.classList.add('new')}b.setAttribute('aria-label',f.arm?tr(f.arm):tr('weapon'))}for(const k of PARTS)if(hud['u'+k]!==f.up[k]){hud['u'+k]=f.up[k];[...$('pUp-'+k).querySelectorAll('i')].forEach((d,i)=>d.className=i<f.up[k]?'on':'')}put('pLvl',f.arm&&f.lvl>1?'★'.repeat(f.lvl-1):'');put('pAmmo',f.arm?Math.ceil(f.ammo/(f.arm==='flame'?8:1)):'');{const v=Math.round(f.nos*40)/40;if(hud.nk!==v){hud.nk=v;$('pTurbo').style.setProperty('--k',v)}}
    /* the map: we are in the middle and look up */
    const x=map.getContext('2d'),W=map.width,s=W/2/(P.air?170:105),co=Math.cos(camA),si=Math.sin(camA);x.clearRect(0,0,W,W);x.save();x.beginPath();x.arc(W/2,W/2,W/2-2,0,7);x.clip();x.fillStyle='rgba(12,20,27,.55)';x.fillRect(0,0,W,W);const put1=(o,g)=>{const dx=o.x-f.x,dz=o.z-f.z;let u=(dx*co-dz*si)*s,v=(dx*si+dz*co)*s;return g(W/2+u,W/2+v)};
    x.strokeStyle='rgba(255,170,80,.8)';x.lineWidth=2.5;put1({x:0,z:0},(u,v)=>{x.beginPath();x.arc(u,v,P.edge*s,0,7);x.stroke()});x.fillStyle='rgba(255,255,255,.2)';for(const o of P.solids)put1(o,(u,v)=>{x.beginPath();x.arc(u,v,Math.max(2,(o.t==='b'?(o.hx+o.hz)/2:o.r)*s),0,7);x.fill()});
    for(const p of P.pads)if(P.free(p)){const g=GOODS.includes(P.what(p));put1(p,(u,v)=>{x.fillStyle=g?'#4be08a':'#ffc43a';x.fillRect(u-2.5,v-2.5,5,5)})}
    for(const p of P.parts.values())put1(p,(u,v)=>{x.fillStyle=SIGN[p.k][0];x.beginPath();x.arc(u,v,3.5,0,7);x.fill()});if(P.free(P.pads[0]))put1(P.pads[0],(u,v)=>{const d=Math.hypot(u-W/2,v-W/2),k=d>W/2-9?(W/2-9)/d:1;x.fillStyle='#ffc43a';x.font='800 24px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('★',W/2+(u-W/2)*k,W/2+(v-W/2)*k)});
    for(const o of P.all.values())if(o!==f&&!(o.dead>0))put1(o,(u,v)=>{const d=Math.hypot(u-W/2,v-W/2),k=d>W/2-7?(W/2-7)/d:1;x.fillStyle=o.bot?'#ff5a3c':'#fff';x.beginPath();x.arc(W/2+(u-W/2)*k,W/2+(v-W/2)*k,o.bot?4:5,0,7);x.fill()});
    x.fillStyle='#2fe0d6';x.beginPath();x.moveTo(W/2,W/2-7);x.lineTo(W/2+5,W/2+5);x.lineTo(W/2-5,W/2+5);x.fill();x.restore()}
  const map=$('pMap');let mapN=0,rosterT=0,hid=0;
  A.frame=real=>{
    if(!P)return;const dt=clamp(real,.001,.05),stop=!M.race&&!$('pMenu').hidden,f=me();
    if(!M.race&&!stop&&!over)M.solo=(M.solo??-3.4)+dt;const t=clockT();
    if(!stop){if(!M.race||t<=0)P.t=Math.max(0,t);else if(Math.abs(P.t-t)>.25)P.t=t;
      if((rosterT-=dt)<0){rosterT=.5;roster()}for(const o of P.all.values())if(!owns(o))follow(o,dt);if(over)Object.assign(f.ctl,{gas:0,steer:0,dir:null,boost:false,climb:0});else if($('pMenu').hidden)steer(f);else Object.assign(f.ctl,{gas:0,steer:0,dir:null,boost:false});
      const n=dt>.026?2:1;for(let i=0;i<n;i++)P.step(dt/n,t>0&&!(over&&!M.open&&!M.race&&false));if(over)for(const o of P.all.values())o.safe=Math.max(o.safe,.3);if(!over)tell(performance.now());if(t>=TIME)finish()}
    if(online()&&over&&performance.now()-pos>450&&!F.room.members.find(m=>m.id===F.id)?.end&&F.room.on){pos=performance.now();F.pos({race:M.race,d:0,x:0,v:0,hp:3,max:3,pts:f.kills})}
    camera(f,stop?0:dt);draw(stop?.0001:dt,t);if(!over&&(mapN=(mapN+1)%2)===0)screen(t);c.rev(over||stop?0:f.boost?.16:.09,Math.abs(f.v));if(!over&&!stop)c.music();
    if(document.hidden){hid=hid||performance.now()}else hid=0};
  /* somebody who has put the game away does not keep a place among strangers */
  setInterval(()=>{if(document.hidden&&A.on&&M.open){hid=hid||performance.now();if(performance.now()-hid>45e3)c.quit(true)}else if(!document.hidden)hid=0},5000);

  /* ---------- controls ---------- */
  const cv=$('view'),st=$('pStick'),knob=()=>{const dx=stick.x-stick.x0,dy=stick.y-stick.y0,l=Math.hypot(dx,dy)||1,k=Math.min(1,46/l);st.firstChild.style.transform=`translate(${dx*k}px,${dy*k}px)`};
  cv.addEventListener('pointerdown',e=>{if(!A.on||over||stick||!$('pMenu').hidden)return;stick={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);st.hidden=false;st.style.left=e.clientX+'px';st.style.top=e.clientY+'px';knob()});
  cv.addEventListener('pointermove',e=>{if(stick?.id!==e.pointerId)return;stick.x=e.clientX;stick.y=e.clientY;const dx=stick.x-stick.x0,dy=stick.y-stick.y0,l=Math.hypot(dx,dy);if(l>78){stick.x0+=dx*(1-78/l);stick.y0+=dy*(1-78/l);st.style.left=stick.x0+'px';st.style.top=stick.y0+'px'}knob()});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(stick?.id===e.pointerId){stick=null;st.hidden=true}});
  for(const [id,k] of[['pUse','use'],['pTurbo','turbo']]){const b=$(id);b.onpointerdown=e=>{e.preventDefault();keys[k]=true;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>{keys[k]=false}}
  addEventListener('keydown',e=>{if(!A.on)return;if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)A.menu($('pMenu').hidden);return}if(over||!$('pMenu').hidden)return;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();if(['KeyF','KeyE','Space'].includes(e.code))keys.use=true;keys[e.code]=true});
  addEventListener('keyup',e=>{if(['KeyF','KeyE','Space'].includes(e.code))keys.use=false;keys[e.code]=false});addEventListener('blur',()=>{keys={};if(A.on&&!M.race&&!over)A.menu(true)});
  Object.defineProperties(A,{pit:{get:()=>P},match:{get:()=>M},over:{get:()=>over},cam:{value:cam},race:{get:()=>A.on?M.race:0}});return A}
