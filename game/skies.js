/* Where the planes fly: above the clouds, through a canyon, over the sea around an aircraft carrier, into a thunderstorm and
   between the towers of a city at dusk. The ground is a sheet whose height comes from a sum in the shader, so it never repeats and
   costs one call; its points move in steps of one square, which keeps the shapes from boiling while it rolls past. */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const FLYING=['air','canyon','fleet','thunder','skyline'];
const Q=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const NOISE=`float ch(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1.,0.)),f.x),mix(ch(i+vec2(0.,1.)),ch(i+1.),f.x),f.y);}
`;
/* the same noise for things that are shaped once, here */
const fr=x=>x-Math.floor(x),ch=(x,y)=>{let a=fr(x*.1031),b=fr(y*.1031),c=a;const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=d;b+=d;c+=d;return fr((a+b)*c)},
  cn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f*=f*(3-2*f);g*=g*(3-2*g);const m=(a,b,t)=>a+(b-a)*t;return m(m(ch(i,j),ch(i+1,j),f),m(ch(i,j+1),ch(i+1,j+1),f),g)},
  ridge=(x,y)=>{let s=0,a=.5,w=1;for(let i=0;i<5;i++){const n=(1-Math.abs(cn(x,y)*2-1))**2;s+=n*a*w;w=Math.min(1,n*1.6);a*=.5;x=x*2.03+7.1;y=y*2.03+3.7}return s};

export function makeSkies({scene,curved,canvas,spot,tile,strip,prop,build,box,cyl,ball,side,paint,metal,LEN,kit,sun,small,calm,pic,cloudM,clouds,glow,one,glb,RAMP,rolling}){
  const roll={value:0},flash={value:0},N=(a,b)=>small?a:b;let act=null;
  const both=async(f,srgb)=>{const t=await pic(f,srgb);t.wrapS=t.wrapT=T.MirroredRepeatWrapping;return t};
  const col=c=>{const k=new T.Color(c);return`vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`};

  /* a sheet of ground. wide: how x is spread, hill: GLSL float hill(vec2) in metres of the world, step: how far apart the normal is taken */
  function field(G,{key,y,wide,nx=90,nz=200,hill,step=1.6,mat={},tex={},paint:code,glow:light='',rough=''}){
    const g=new T.PlaneGeometry(2,LEN,N(nx*.65|0,nx),N(nz*.7|0,nz)).rotateX(-Q),p=g.attributes.position,cell=LEN/N(nz*.7|0,nz);for(let i=0;i<p.count;i++)p.setX(i,wide(p.getX(i)));
    const head=NOISE+'uniform float uRoll,uClock;varying float vUp;varying vec3 vW,vN3;\n'+hill;
    const m=new T.Mesh(g,curved(new T.MeshStandardMaterial({roughness:1,...mat}),{key,more:s=>{Object.assign(s.uniforms,{uRoll:roll,uFlash:flash},Object.fromEntries(Object.entries(tex).map(([k,value])=>[k,{value}])));
      s.vertexShader=head+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        vec3 at0=(modelMatrix*vec4(position,1.)).xyz;at0.z+=mod(uRoll,${cell.toFixed(5)});vec2 gw=vec2(at0.x,at0.z-uRoll);vUp=hill(gw);objectNormal=normalize(vec3(vUp-hill(gw+vec2(${step.toFixed(2)},0.)),${step.toFixed(2)},vUp-hill(gw+vec2(0.,${step.toFixed(2)}))));vW=vec3(gw.x,vUp,gw.y);vN3=objectNormal;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed.z+=mod(uRoll,${cell.toFixed(5)});transformed.y+=vUp;`);
      s.fragmentShader=NOISE+'uniform float uRoll,uFlash;varying float vUp;varying vec3 vW,vN3;\n'+Object.keys(tex).map(k=>`uniform sampler2D ${k};\n`).join('')+s.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>\nfloat up=1.;{${code}}`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rough}`)
        .replace('#include <lights_physical_fragment>',`${light}\n#include <lights_physical_fragment>`)}}));
    m.position.set(0,y,-120);m.frustumCulled=false;m.receiveShadow=false;G.add(m);return m}
  /* a picture laid on from three sides, by the place in the world: no seams and nothing stretched on a steep wall. */
  const TRI=(t,k)=>`vec3 fn=normalize(vN3);vec3 aw=pow(abs(fn),vec3(4.));aw/=aw.x+aw.y+aw.z;vec3 tx=texture2D(${t},vW.zy*${k}).rgb*aw.x+texture2D(${t},vW.xz*${k}).rgb*aw.y+texture2D(${t},vW.xy*${k}).rgb*aw.z;up=abs(fn.y);`;

  /* the sea of clouds: heaps on heaps, white on top and dark in the gaps, with the grain of a photograph */
  const HEAPS=k=>`float puff(vec2 p){vec2 i=floor(p),f=p-i;float m=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),q=i+g;float s=.55+.6*ch(q+5.);vec2 d=(g+vec2(ch(q),ch(q+17.))*.8+.1-f)/s;m=max(m,s*sqrt(max(0.,1.-dot(d,d))));}return m;}
    float hill(vec2 o){vec2 w=o+vec2(cn(o*.07),cn(o*.07+9.))*9.;float a=smoothstep(.2,.85,cn(o*.019)),b=puff(w*.05),c=puff(w*.115+3.),d=puff(w*.27+8.);return(a*9.+b*(4.5+5.*a)+c*(1.6+2.6*b)+d*(.5+1.3*c))*${k.toFixed(2)};}`;
  const cloudSea=(G,t,{key,y,k,low,mid,top,self,rim,env=.45})=>field(G,{key,y,nx:130,nz:250,wide:u=>u*64+Math.sign(u)*Math.abs(u)**4*300,hill:HEAPS(k),step:1.3,mat:{envMapIntensity:env},tex:{tC:t},
    paint:`vec3 c1=texture2D(tC,vW.xz*.021).rgb,c2=texture2D(tC,vW.zx*.0067+.3).rgb;float l=dot(c1,vec3(.33))*.62+dot(c2,vec3(.33))*.38,h=smoothstep(3.,21.,vUp/${k.toFixed(2)}+(l-.6)*9.);
      diffuseColor.rgb=mix(mix(${col(low)},${col(mid)},smoothstep(0.,.55,h)),${col(top)},smoothstep(.45,1.,h))*(.55+.75*smoothstep(.35,.95,l));diffuseColor.rgb*=mix(vec3(1.),vec3(.2,.25,.42),uNight);`,
    glow:`normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),.42));{float h=smoothstep(1.,20.,vUp/${k.toFixed(2)});totalEmissiveRadiance+=diffuseColor.rgb*${col(self)}*(.35+.65*h);float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=${col(rim)}*edge*h*.35*(1.-.85*uNight);
      vec2 o=vW.xz;float cell=ch(floor(o/46.)+floor(uClock*.7));totalEmissiveRadiance+=vec3(.45,.62,1.)*uFlash*step(.72,cell)*smoothstep(.5,.05,length(fract(o/46.)-.5))*1.5;}`});
  /* a mountain or an island: one patch of ground with ridges, shaped once */
  const mount=(seed,n,flat)=>{const g=new T.PlaneGeometry(2,2,n,n).rotateX(-Q),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z)*(1+.35*(cn(x*2+seed,z*2)-.5)),e=Math.max(0,1-d),f=e*e*(3-2*e),r=ridge(x*1.5+seed*3.7,z*1.5+seed);p.setY(i,f*(flat?.35+.75*r:.42+.85*r)*(.6+.4*f)-(1-Math.min(1,e*6))*.12)}g.computeVertexNormals();return g};
  const rockM=(key,t,k,code,o={})=>curved(new T.MeshStandardMaterial({roughness:.95,...o}),{key,more:s=>{s.uniforms.tR={value:t};s.vertexShader='varying vec3 vW,vN3;varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vN3=mat3(modelMatrix)*normal;vec3 q=mat3(modelMatrix)*position;vW=q+vec3(modelMatrix[3].x,0.,0.);vUp=(modelMatrix*vec4(position,1.)).y;}');
    s.fragmentShader=NOISE+'uniform sampler2D tR;varying vec3 vW,vN3;varying float vUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat up=1.;{${TRI('tR',k)}${code}}`)}});
  const puffs=(G,m,n,f)=>{for(let i=0;i<n;i++){const [x,y,s,sy=s]=f(i);prop([[clouds[i%2],m]],x,20-i*240/n,[s,sy,1],0,y,false,G)}};
  /* a ring to fly through, in the colours of the place */
  const hoop=(a,b,c)=>build([[new T.TorusGeometry(2.5,.2,12,48),a],[new T.TorusGeometry(2.5,.09,8,48),b,[0,0,.19]],[new T.TorusGeometry(2.05,.05,8,48),c],...Array.from({length:8},(_,i)=>[box(.7,.16,.5),b,[Math.cos(i*Math.PI/4)*2.5,Math.sin(i*Math.PI/4)*2.5,0],[0,0,i*Math.PI/4]])]);
  RAMP.canyon=hoop('#19d6c4','#eafff9','#0fa7a5');RAMP.fleet=hoop('#ff5a1c','#fff2c0','#ff9a1c');RAMP.thunder=hoop('#58a8ff','#f0f8ff','#9be8ff');RAMP.skyline=hoop('#ff3fb0','#ffe9f6','#ffb02e');

  const make={
    /* ---------- above the clouds ---------- */
    async air(G){
      const [top,rock]=await Promise.all([both('cloudtop'),both('snowrock')]),P=(...a)=>prop(...a,G),soft=await cloudM('#ffe9da',.2,.86,1.7),far=await cloudM('#ffd3bd',.16,.85,1.55);
      cloudSea(G,top,{key:'heapsA',y:-23,k:1,low:'#8f8fc0',mid:'#f3cfc4',top:'#fffaf2',self:'#554248',rim:'#ffb98a'});
      const m=rockM('peakA',rock,.055,`float s=smoothstep(.5,.78,up+.25*(dot(tx,vec3(.33))-.4)+smoothstep(-8.,26.,vUp)*.12);diffuseColor.rgb=mix(tx*vec3(.82,.76,.86),vec3(.93,.93,.98)*(.75+.35*dot(tx,vec3(.33))),s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.66,.62),smoothstep(-9.,-17.,vUp)*.7);diffuseColor.rgb*=mix(vec3(1.),vec3(.3,.36,.55),uNight);`),tops=[1.3,4.7,8.2,12.9].map(s=>[[mount(s,N(44,72)),m]]);
      for(let i=0;i<10;i++){const e=i%2?1:-1,h=rnd(30,54),w=h*rnd(.95,1.25);P(tops[i%4],e*(w*.62+rnd(16,46)),18-i*24,[w,h,w],rnd(0,6),-21,false)}
      puffs(G,soft,N(22,38),i=>i%3?[rnd(-48,48),rnd(-15,-10),rnd(8,14),rnd(5,8)]:[pick([-1,1])*rnd(22,60),rnd(-8,3),rnd(8,15),rnd(5,9)]);
      puffs(G,far,N(8,14),()=>[pick([-1,1])*rnd(34,90),rnd(4,24),rnd(12,24),rnd(6,11)]);
      const ship=one([[new T.SphereGeometry(3.2,36,24),'#8f8a86',[0,0,0],[0,0,0],[1,1,3.4]],...[0,1,2,3].map(i=>[box(.14,2.6,2.8),'#3a4250',[Math.sin(-i*Q)*2.1,Math.cos(i*Q)*2.1,8.6],[0,0,i*Q]]),[box(1.4,.9,4),'#3b4248',[0,-3.5,-.6]],...[-6.6,-4.4,-2.2,0,2.2,4.4,6.6].map(z=>[new T.TorusGeometry(3.2*Math.sqrt(1-(z/10.9)**2),.05,6,40),'#5c5f66',[0,0,z]]),[box(1.1,.34,3),'#ffd9a0',[0,-3.45,-.6]]]);
      P(ship,-30,-40,1.3,.5,10,false);P(ship,34,-150,1.6,-.7,15,false)},

    /* ---------- the canyon ---------- */
    async canyon(G){
      const rock=await both('strata'),P=(...a)=>prop(...a,G);
      /* the walls step back as they rise, and come nearer and further along the way */
      field(G,{key:'canyon',y:-27,nx:150,nz:250,step:.9,wide:u=>{const a=Math.abs(u);return Math.sign(u)*(a<.16?a/.16*11:a<.86?11+(a-.16)/.7*50:61+((a-.86)/.14)**2*250)},
        hill:`float hill(vec2 o){float e=o.x<0.?0.:31.,w=16.+9.*cn(vec2(o.y*.021+e,e))+5.*cn(vec2(o.y*.075,e+4.))+2.4*cn(vec2(o.y*.27,abs(o.x)*.12+e)),d=abs(o.x)-w,r=cn(o*.13)*3.;
          float t=0.;t+=11.*smoothstep(-1.,2.6,d+r*.35);t+=3.*smoothstep(2.,8.,d);t+=15.*smoothstep(8.4,11.6,d+r*.9);t+=3.*smoothstep(12.,19.,d);t+=13.*smoothstep(20.,23.6,d+r*1.4);
          float g=1.-abs(cn(vec2(o.y*.16+e,d*.03))*2.-1.);t-=g*g*3.2*smoothstep(0.,3.,d)*(1.-smoothstep(24.,34.,d));
          return max(0.,t)+cn(o*.4)*.8+cn(o*1.3)*.25+2.6*smoothstep(5.,13.,abs(o.x)+4.*cn(vec2(o.y*.05,e)))+7.*cn(o*.02)*smoothstep(26.,60.,d);}`,
        tex:{tR:rock},mat:{roughness:.95,envMapIntensity:.55},
        paint:`${TRI('tR','.047')}vec3 sand=mix(vec3(.62,.33,.17),vec3(.8,.52,.32),cn(vW.xz*.3))*(.8+.35*cn(vW.xz*2.1));vec3 wall=tx*mix(.72,1.12,smoothstep(0.,30.,vW.y))*(.82+.36*cn(vec2(vW.x+vW.z,vW.y*.05)*.35));
          diffuseColor.rgb=mix(wall,mix(sand,tx*vec3(.78,.62,.52),smoothstep(3.,9.,vW.y)*.8),smoothstep(.72,.93,up));float gr=smoothstep(.45,.75,cn(vW.xz*.55))*smoothstep(.75,.95,up)*smoothstep(8.,3.,vUp)*smoothstep(1.3,2.4,vUp);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.2,.05)*(.6+.8*cn(vW.xz*3.)),gr*.9);diffuseColor.rgb*=mix(.4,1.,smoothstep(.9,2.,vUp));`,
        glow:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.1,.06,.045);'});
      const water=tile(kit.waves,60,LEN,15,15);strip(60,0,-25.75,new T.MeshStandardMaterial({color:'#0d6b66',normalMap:water,normalScale:new T.Vector2(.16,.16),roughness:.1,envMapIntensity:1.1}),15,{key:'river',more:s=>{s.uniforms.uRoll=roll;s.fragmentShader=NOISE+'uniform float uRoll;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{vec2 o=vec2(vRoad.x,vRoad.z-uRoll);float f=cn(o*vec2(.9,.22)+uClock*.3)*cn(o*vec2(2.6,.8)-uClock*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.42,.36),smoothstep(3.,8.,abs(o.x)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.93,.9),smoothstep(.36,.72,f)*.6);}`)}},G);
      /* arches over the way, needles beside it */
      const m=rockM('archC',rock,.06,'diffuseColor.rgb=tx*(.85+.3*smoothstep(.6,.95,up));',{envMapIntensity:.55});
      const arch=s=>{const c=new T.CatmullRomCurve3([[-29,-34,2],[-24,-14,1],[-21,3,0],[-13,14,-1],[-2,17.5,0],[9,17,1],[17,11,1],[20,-2,0],[24,-18,-1],[31,-34,-1]].map(a=>new T.Vector3(...a))),g=new T.TubeGeometry(c,60,1,16),p=g.attributes.position,v=new T.Vector3(),q=new T.Vector3();for(let i=0;i<p.count;i++){const t=(i/17|0)/60;c.getPoint(t,q);v.fromBufferAttribute(p,i).sub(q);const e=Math.abs(t-.5)*2,w=i%17%16/16*6.2832,k=2.6+7.5*e**2.4+3.4*(cn(t*9+s,3+Math.cos(w)*1.3+Math.sin(w)*2)-.5)+1.5*(cn(t*31+s,9+Math.cos(w)*2.3)-.5)+(Math.round(q.y/2.2)%2?.35:0);v.multiplyScalar(k);v.y*=.9;p.setXYZ(i,q.x+v.x,q.y+v.y,q.z+v.z*1.25)}g.computeVertexNormals();return[[g,m]]};
      P(arch(1),0,-70,1,.06,0,false);P(arch(5),0,-190,1.12,-.1,1,false);
      const rocks=[0,1,2].map(i=>{const g=new T.IcosahedronGeometry(1,5),p=g.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),n=.72+.6*cn(x*1.7+i*5+4,z*1.7+y*1.3+7)+.22*cn(y*6+3,x*3+z*2+9),c=v=>Math.round(v*4)/4*.45+v*.55;p.setXYZ(j,x*n,c(y)*n*.85,z*n)}g.computeVertexNormals();return[[g,m]]});
      for(let i=0;i<N(14,26);i++){const s=i%4?rnd(.8,2):rnd(2.4,4.2);P(rocks[i%3],pick([-1,1])*rnd(8.5,17),16-i*240/N(14,26),[s*1.2,s,s],rnd(0,6),-25.6+s*.2,false)}
      const dust=await cloudM('#f2c79a',.2,.16,1);puffs(G,dust,N(6,12),()=>[rnd(-24,24),rnd(-17,-6),rnd(9,16),rnd(4,7)])},

    /* ---------- the sea around the carrier ---------- */
    async fleet(G){
      const [rock,ship]=await Promise.all([both('snowrock'),glb('carrier')]),P=(...a)=>prop(...a,G),Y=-17;
      const waves=await(async()=>{const t=kit.waves.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t})();
      field(G,{key:'deep',y:Y,nx:100,nz:220,step:.7,wide:u=>u*60+Math.sign(u)*Math.abs(u)**4*300,hill:'float hill(vec2 o){return 1.1*sin(o.y*.11+o.x*.045+uClock*.9)+.6*sin(o.x*.19-o.y*.16+uClock*1.2)+.35*sin(o.y*.43+o.x*.31+uClock*1.7)+cn(o*.5+uClock*.3)*.7;}',
        tex:{tN:waves},mat:{roughness:.14,envMapIntensity:1.05},
        paint:`vec2 o=vW.xz;float reef=smoothstep(.5,.82,cn(o*.016+3.)),far=smoothstep(30.,170.,length(vHz.xz));diffuseColor.rgb=mix(mix(vec3(.004,.07,.14),vec3(.008,.2,.24),reef),vec3(.01,.12,.2),far*.5);diffuseColor.rgb+=vec3(.0,.09,.09)*smoothstep(.6,2.2,vUp);
          float f=cn(o*vec2(.42,.2)+uClock*.12)*.55+cn(o*vec2(1.5,.8)-uClock*.2)*.45,w=smoothstep(.6,.95,f+vUp*.06)*(.35+.65*cn(o*2.3+uClock*.5))*smoothstep(150.,40.,length(vHz.xz));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.86,.9),w*.8);up=1.-w;`,
        rough:'roughnessFactor=mix(.75,roughnessFactor,up);',
        glow:`{vec2 o=vW.xz;vec3 a=texture2D(tN,o*.045+vec2(uClock*.012,uClock*.009)).xyz*2.-1.,b=texture2D(tN,o.yx*.13-vec2(uClock*.02,0.)).xyz*2.-1.;vec2 n=(a.xy*.6+b.xy*.4)*mix(.34,.1,smoothstep(20.,160.,length(vHz.xz)));vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix)+vec3(n.x,0.,n.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`});
      const wakeT=canvas(256,1024,(c,w,h)=>{for(let i=0;i<2600;i++){const t=Math.random(),e=pick([-1,1]),arm=Math.random()<.6,x=w/2+(arm?e*(22+t*92)+rnd(-10,10)*(1+t):rnd(-1,1)*(20+t*30));spot(c,x,t*h,rnd(2,11),`rgba(240,250,250,${rnd(.15,.6)*(1-t)**.9})`,.6)}}),wakeM=curved(new T.MeshBasicMaterial({map:wakeT,transparent:true,depthWrite:false,opacity:.9,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8}),{light:true}),wake=(w,l)=>[new T.PlaneGeometry(w,l,1,16).rotateX(-Q).translate(0,1.3,l*.42),wakeM];
      ship.g.computeBoundingBox();const b=ship.g.boundingBox,L=b.max.z-b.min.z,wide=b.max.x-b.min.x,long=L>wide?0:-Q,k=1/Math.max(L,wide),cg=ship.g.clone().rotateY(long).scale(k,k,k);cg.computeBoundingBox();const cb=cg.boundingBox;cg.translate(-(cb.min.x+cb.max.x)/2,-cb.min.y,-(cb.min.z+cb.max.z)/2);
      const big=(x,z,s,ry,h)=>{P([[cg,ship.mat]],x,z,s,ry,Y-h*s,false);const w=wake(s*.42,s*1.5);P([w],x,z,1,ry,Y,false)};
      big(-31,-62,92,.1,.045);
      const grey='#8d979f',hull=one([[side([[-11,3.1],[-8.4,.2],[9,.2],[9.6,2.2],[4,2.2],[-4,2.5]],2.6,.25),grey],[side([[-11,.55],[-9,.05],[9.1,.05],[9.2,.6]],2.7,.05),'#6d2a24'],[box(1.9,1.6,5),'#a3adb4',[0,3,.6]],[box(1.6,1.3,2.4),'#99a3aa',[0,4.3,-.4]],[box(1.62,.3,1.2),'#1b2a36',[0,4.6,-1.5]],[cyl(.07,.16,3.6,8),'#7d878e',[0,6.4,.2]],[box(1.5,.08,.2),'#7d878e',[0,6.9,.2]],[box(1.1,.08,.2),'#7d878e',[0,7.4,.2]],[cyl(.5,.62,1.5,14),'#7a848b',[0,4.2,2.4],[-.12,0,0]],[cyl(.62,.7,.6,16),'#a9b3ba',[0,2.8,-6.2]],[cyl(.09,.11,2.4,8),'#5d666c',[0,3.1,-7.6],[Q-.12,0,0]],[box(1.7,.12,3),'#70797f',[0,2.3,7.2]],[new T.SphereGeometry(.42,14,10),'#e9edf0',[0,5.4,1.2]]]);
      for(const [x,z,s,r] of[[27,-24,2,-.05],[46,-118,2.3,.08],[-58,-168,2.2,.05],[25,-196,1.9,-.06]]){P(hull,x,z,s,r,Y-.6,false);P([wake(7*s,30*s)],x,z,1,r,Y,false)}
      const isleM=rockM('isleF',rock,.05,`float g=cn(vW.xz*.7),h=vUp+17.;vec3 gn=mix(vec3(.03,.1,.02),vec3(.13,.25,.05),g)*(.7+.6*cn(vW.xz*2.7));vec3 rk=tx*vec3(.5,.46,.4);diffuseColor.rgb=mix(rk,gn,smoothstep(.42,.66,up+.2*(g-.5)));diffuseColor.rgb=mix(vec3(.5,.4,.26),diffuseColor.rgb,smoothstep(1.2,2.4,h+g));diffuseColor.rgb=mix(vec3(.3,.55,.55),diffuseColor.rgb,smoothstep(.2,.9,h+.5*sin(uClock+g*6.)));`,{envMapIntensity:.6});
      const isles=[2.2,6.1,9.8].map(s=>[[mount(s,N(40,64),true),isleM]]);for(const [i,x,z,w,h] of[[0,66,-60,44,30],[1,-78,-118,46,34],[2,60,-168,34,20],[0,-64,-10,30,16],[1,84,4,36,24]])P(isles[i],x,z,[w,h,w],rnd(0,6),Y-1,false);
      const white=await cloudM('#ffffff',.2,.62,1.7);puffs(G,white,N(6,10),()=>[pick([-1,1])*rnd(14,44),rnd(-9,-2),rnd(7,12),rnd(2.6,4)])},

    /* ---------- the thunderstorm ---------- */
    async thunder(G){
      const top=await both('cloudtop'),P=(...a)=>prop(...a,G),dark=await cloudM('#5d6c86',.2,.85,.8),low=await cloudM('#8d6a62',.2,.6,.8);
      cloudSea(G,top,{key:'heapsS',y:-31,k:1.25,env:.3,low:'#141b28',mid:'#3a4a5e',top:'#93a5b5',self:'#141b26',rim:'#a8604a'});
      puffs(G,dark,N(26,44),i=>i%4?[rnd(-50,50),rnd(-14,-9),rnd(9,16),rnd(5,9)]:[pick([-1,1])*rnd(18,60),rnd(-4,26),rnd(13,24),rnd(8,14)]);puffs(G,low,N(5,9),()=>[pick([-1,1])*rnd(24,70),rnd(-8,0),rnd(10,18),rnd(4,6)]);
      /* a twister: a funnel whose wall of cloud runs round it */
      const twM=curved(new T.MeshStandardMaterial({color:'#4c5a70',roughness:1,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:.5}),{key:'twister',more:s=>{s.uniforms.uFlash=flash;s.uniforms.tC={value:top};s.vertexShader='varying vec2 vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvT=uv;{float y=uv.y;transformed.x+=sin(uClock*.8+y*5.)*2.2*(1.-y)*(1.-y)+sin(uClock*1.7+y*11.)*.5;transformed.z+=cos(uClock*.7+y*4.)*1.8*(1.-y);}').replace('uniform vec2 uBend;','uniform float uClock;uniform vec2 uBend;');
        s.fragmentShader='uniform sampler2D tC;uniform float uFlash;varying vec2 vT;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{float sp=uClock*(.16+.22*(1.-vT.y));vec3 a=texture2D(tC,vec2(vT.x*2.+sp+vT.y*1.1,vT.y*1.7-uClock*.03)).rgb,b=texture2D(tC,vec2(vT.x*4.+sp*1.7+vT.y*2.6,vT.y*3.1-uClock*.05)).rgb;float n=dot(a,vec3(.33))*.6+dot(b,vec3(.33))*.4;diffuseColor.rgb=mix(vec3(.05,.06,.09),vec3(.42,.47,.54),smoothstep(.35,.9,n));diffuseColor.a=smoothstep(.34,.66,n+.14*vT.y)*.95*smoothstep(0.,.1,vT.y)*smoothstep(1.,.8,vT.y);}`).replace('#include <lights_physical_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(.7,.85,1.2)*uFlash;\n#include <lights_physical_fragment>')}});
      const tw=[[new T.CylinderGeometry(1,1,1,40,40,true).translate(0,.5,0),twM]];{const p=tw[0][0].attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),r=1.6+2.4*y+13*y**4;p.setXYZ(i,p.getX(i)*r,y*62,p.getZ(i)*r)}tw[0][0].computeVertexNormals()}
      for(const [x,z,s] of[[-44,-90,.85],[52,-170,1.05],[-62,-215,.8]])P(tw,x,z,s,0,-26,false);
      /* bolts: a few drawn beforehand, one of them stands in the sky for a blink */
      const boltM=curved(new T.MeshBasicMaterial({color:new T.Color(2.4,2.9,4),toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}),{light:true,key:'boltS'}),limb=(L,x,y,w,n,dx)=>{for(let i=0;i<n;i++){const X=x+rnd(-2.4,2.4)+dx,Y0=y-rnd(2.2,4.4),a=Math.atan2(X-x,y-Y0),g=new T.PlaneGeometry(w,Math.hypot(X-x,y-Y0)+w*.4);g.rotateZ(a).translate((x+X)/2,(y+Y0)/2,0);L.push(g);if(w>.16&&Math.random()<.32)limb(L,X,Y0,w*.5,3+Math.random()*5|0,pick([-1,1])*rnd(.8,2));x=X;y=Y0;w*=.96}};
      const bolts=[0,1,2,3,4].map(()=>{const L=[];limb(L,0,58,.62,22,0);const m=new T.Mesh(mergeGeometries(L),boltM);m.frustumCulled=false;m.visible=false;G.add(m);return m}),haloT=canvas(128,128,(c,w)=>spot(c,w/2,w/2,w/2,'rgba(150,190,255,.8)',.3)),halo=new T.Mesh(new T.PlaneGeometry(110,110),curved(new T.MeshBasicMaterial({map:haloT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false}),{light:true}));halo.frustumCulled=false;halo.visible=false;G.add(halo);
      let next=1.6,on=null,age=0;act=dt=>{if((next-=dt)<0){next=rnd(1.8,5);age=0;for(const b of bolts)b.visible=false;on=pick(bolts);on.position.set(pick([-1,1])*rnd(20,95),-22,-rnd(80,150));on.scale.set(pick([-1,1]),1,1);halo.position.set(on.position.x,14,on.position.z-2);on.visible=!calm;halo.visible=!calm}
        if(on){age+=dt;const f=age<.09?1:age<.15?.25:age<.24?.9:Math.max(0,.8-(age-.24)*2.4);on.visible=halo.visible=!calm&&age<.34;flash.value=calm?f*.12:f;boltM.opacity=halo.material.opacity=f;if(age>.8){on=null;flash.value=0}}}},

    /* ---------- the city at dusk ---------- */
    async skyline(G){
      const [ground,wall]=await Promise.all([both('citytop'),both('facade')]),P=(...a)=>prop(...a,G),Y=-46;
      strip(620,0,Y,new T.MeshStandardMaterial({map:Object.assign(tile(ground,620,LEN,75,75,true),{wrapS:T.MirroredRepeatWrapping,wrapT:T.MirroredRepeatWrapping}),color:'#8f93ad',roughness:.8}),75,{key:'streets',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','{vec3 m=texture2D(map,vMapUv).rgb;totalEmissiveRadiance+=m*smoothstep(.12,.5,m.r-m.b*.6)*vec3(3.2,2.3,1.4);}\n#include <lights_physical_fragment>')}},G);
      const wallM=curved(new T.MeshStandardMaterial({map:wall,vertexColors:true,roughness:.2,metalness:.55,envMapIntensity:1.25}),{key:'glassy',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{vec3 m=texture2D(map,vMapUv).rgb;float on=smoothstep(.1,.42,m.r-m.b*.55);totalEmissiveRadiance+=m*on*vec3(2.1,1.65,1.15);roughnessFactor=mix(.16,.6,on);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.3)*1.4*exp(-max(0.,vRoad.y+46.)*.09);}\n#include <lights_physical_fragment>`)}});
      const walls=L=>{const Pp=[],Nn=[],U=[],C=[],I=[];for(const [x,y,z,w,h,d,c='#fff'] of L){const k=new T.Color(c),o=rnd(0,8)|0;for(const [ax,az,bx,bz,nx,nz] of[[-1,1,1,1,0,1],[1,1,1,-1,1,0],[1,-1,-1,-1,0,-1],[-1,-1,-1,1,-1,0]]){const b=Pp.length/3,l=(nx?d:w)/46,u=o/8+Math.abs(nx)*.25;Pp.push(x+ax*w/2,y,z+az*d/2,x+bx*w/2,y,z+bz*d/2,x+bx*w/2,y+h,z+bz*d/2,x+ax*w/2,y+h,z+az*d/2);for(let i=0;i<4;i++){Nn.push(nx,0,nz);C.push(k.r,k.g,k.b)}U.push(u,o/8,u+l,o/8,u+l,o/8+h/46,u,o/8+h/46);I.push(b,b+1,b+2,b,b+2,b+3)}}
        const g=new T.BufferGeometry();for(const [k,a,n] of[['position',Pp,3],['normal',Nn,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(I);return g};
      const TINT=['#dfe6ff','#ffe9d8','#c9d6ee','#f1e4ff','#bfcbe0'];
      /* forty metres of one side of the street: low houses at the back and towers next to the way */
      const part=k=>{const W=[],D=[],L=[],roof=(x,y,z,w,d)=>{D.push([box(w+.5,.7,d+.5),'#1b1f2c',[x,y+.2,z]],[box(w*.4,1.8,d*.35),'#232838',[x+w*.12,y+1.2,z-d*.1]],[box(w*.2,1.1,d*.2),'#2c3246',[x-w*.25,y+.9,z+d*.22]])};
        for(let i=0;i<N(8,13);i++){const x=rnd(-6,96),z=rnd(-19,19),h=rnd(8,30),w=rnd(7,13),d=rnd(7,12);W.push([x,Y,z,w,h,d,pick(TINT)]);roof(x,Y+h,z,w,d)}
        const tower=(x,z,w,d,h,c,n)=>{W.push([x,Y,z,w,h,d,c]);if(k%2){W.push([x,Y+h,z,w*.68,h*.2,d*.68,c]);roof(x,Y+h*1.2,z,w*.68,d*.68);D.push([box(w+.6,.5,d+.6),'#20263a',[x,Y+h,z]])}else roof(x,Y+h,z,w,d);for(const y of[.35,.62,.86])D.push([box(w+.35,.9,d+.35),'#141926',[x,Y+h*y,z]]);
          const t=Y+h*(k%2?1.2:1)+2,m=rnd(7,13);D.push([cyl(.09,.24,m,6),'#4a5268',[x,t+m/2,z]]);L.push([ball(.42,1),'#ff3a2a',[x,t+m,z]]);if(n){for(const e of[-1,1])L.push([box(.16,h*.96,.16),n,[x-w/2-.05,Y+h*.5,z+e*d/2]]);L.push([box(w+.5,.2,d+.5),n,[x,Y+h+.3,z]])}};
        const H=[78,60,96,70][k];tower(6+rnd(0,3),-9,14,15,H,TINT[k],['#ffb45a','','#58c8ff','#ff5ab4'][k]);tower(9+rnd(0,5),11,15,13,H*.72,TINT[k+1],'');tower(34+rnd(0,8),rnd(-6,6),17,17,rnd(84,122),TINT[(k+2)%5],k%2?'#ffd28a':'');tower(66+rnd(0,14),rnd(-8,8),19,19,rnd(70,110),TINT[(k+3)%5],'');
        return[[walls(W),wallM],[build(D),metal],[build(L),glow]]},parts=[0,1,2,3].map(part);
      for(let i=0;i<6;i++)for(const e of[-1,1])P(parts[(i*(e>0?1:3)+(e>0?0:2))%4],e*17,4-i*40,1,e>0?0:Math.PI,0,false);
      /* bridges from house to house, above and below the way */
      const bridge=c=>[[build([[box(38,.5,4.4),'#262c40',[0,0,0]],[box(38,.4,4.6),'#30384f',[0,3.6,0]],...Array.from({length:13},(_,i)=>[-1,1].map(e=>[box(.16,3.4,.16),'#3a4360',[(i-6)*3.1,1.8,e*2.1]])).flat()]),metal],[build([[box(38,2.5,3.6),'#ffd9a0',[0,1.8,0]]]),curved(new T.MeshBasicMaterial({color:'#8a6a48',toneMapped:false}),{key:'span'})],[build([-1,1].flatMap(e=>[[box(38,.14,.1),c,[0,-.1,e*2.3]],[box(38,.14,.1),c,[0,3.9,e*2.35]]])),glow]];
      P(bridge('#ff5ab4'),0,-48,1,.04,13.5,false);P(bridge('#58c8ff'),0,-128,1,-.05,-14,false);P(bridge('#ffb45a'),0,-200,1,.03,15,false);
      /* helicopters of the city news, and balloons with a light: small lights that move */
      const dot=[[build([[ball(.13,1),'#ff4030',[.72,0,0]],[ball(.13,1),'#58ff8a',[-.72,0,0]],[ball(.1,1),'#ffffff',[0,.3,3.7]]]),glow],[build([[new T.CapsuleGeometry(.7,1.8,6,14).rotateX(Q),'#2a3148',[0,0,0]],[box(.24,.3,3),'#2a3148',[0,.2,2.2]],[box(5,.04,.24),'#555f78',[0,1,0],[0,.5,0]]]),metal]];
      for(let i=0;i<N(4,8);i++){const g=P(dot,pick([-1,1])*rnd(11,15),-i*30,1,0,rnd(8,24),false);g.fly=i%2?-rnd(14,26):rnd(5,14)}
      const mist=await cloudM('#c98a92',.2,.26,.9);puffs(G,mist,N(8,14),()=>[rnd(-60,60),rnd(-34,-22),rnd(18,30),rnd(5,8)])}};
  return{make,step(t,dt,run){roll.value=(roll.value+run)%24000;if(t==='thunder'){act?.(dt);const s=2.1+flash.value*4;if(sun)sun.intensity=s}}}}
