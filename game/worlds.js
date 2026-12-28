/* Four worlds that have nothing to do with a real road: a dogfight above the clouds, a frozen lake under the northern lights,
   a neon road in space and a volcano. Each has its own sky picture, light, ground and things in the air. They are built, and
   their pictures fetched, the first time somebody goes there. */
import * as T from 'three';

/* g: gravity, grip: how fast the car follows the wheel; own: has its own sky, so the weather button does not count */
export const WORLDS={
  air:{g:21,grip:6},
  ice:{g:21,grip:1.9,own:1,haze:'#7f9cc0',sun:'#c4dcff',power:2.1,shine:1.7,expo:1.1,mote:[1,.96,1,.8,.05,-2.2,.5]},
  space:{g:10.5,grip:9,own:2,haze:'#0e0a1f',sun:'#dfe2ff',power:2.9,shine:3.4,expo:1.25,panels:[['#7ff0ff',-9,6,0,3],['#ff8be6',9,6,0,3],['#f2f4ff',0,16,4,4.5],['#cfd6ff',0,5,15,4]],mote:[.7,.85,1,.6,.028,0,0]},
  lava:{g:21,grip:6.5,own:1,haze:'#3b1812',sun:'#ffb58a',power:3.4,shine:1.7,expo:1.12,panels:[['#ffe9dc',0,16,4,5],['#ff9a50',-12,2,-4,3],['#ff9a50',12,2,-4,3],['#ffd9c0',0,5,15,4]],mote:[1,.42,.08,1,.045,2.6,.9]}};
const Q=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];

export function makeWorlds({gl,kit,scene,curved,canvas,spot,tile,strip,prop,build,box,cyl,ball,side,paint,metal,cliffA,cliffB,stone,rolling,LEN,wx,coinM,sky,hazeU,night,sun,small,leafy,boat}){
  const load=new T.TextureLoader(),got={},pic=(f,srgb=true)=>got[f+srgb]??=(async()=>{for(let go=0;;go++)try{const t=await load.loadAsync('assets/worlds/'+f+'.webp');if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}catch(e){if(go===2){delete got[f+srgb];throw e}await new Promise(r=>setTimeout(r,500))}})();
  const M=(o,opt)=>curved(new T.MeshStandardMaterial(o),opt),one=(parts,m=paint)=>[[build(parts),m]];
  const glow=curved(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),{key:'glow'});
  const slope=.198;
  /* ---------- things to jump off, and the ring to fly through ---------- */
  const RAMP={
    ice:build([[side([[3.4,-.05],[-2.6,1.2],[-3,1.1],[-3.3,-.05]],3.6,.12),'#bfe2f5'],...[0,1,2,3].map(i=>[box(2.9,.05,.5),i%2?'#ffffff':'#d92b20',[0,.36+i*.27,1.9-i*1.35],[slope,0,0]]),...[-1,1].map(e=>[box(.34,.34,6),'#f4faff',[e*1.75,.72,.1],[slope,0,0]])]),
    lava:build([[side([[3.4,-.05],[1.4,.4],[-2.4,1.2],[-3,1.15],[-3.8,-.05]],3.7,.14),'#2b2523'],...[0,1,2,3,4].flatMap(i=>[-1,1].map(e=>[box(1.4,.05,.3),'#ff7a1c',[e*.72,.24+i*.225,2.3-i*1.12],[slope,e*.5,0]]))]),
    space:build([[side([[3.3,.02],[-2.9,1.25],[-3.05,1.1],[-3.05,.9],[2.6,-.05]],3.5,.03),'#1b2450'],...[0,1,2,3,4].flatMap(i=>[-1,1].map(e=>[box(1.5,.05,.2),i%2?'#ff4fd8':'#3ff2ff',[e*.8,.16+i*.232,2.5-i*1.18],[slope,e*.55,0]])),...[-1,1].map(e=>[box(.12,.14,6.2),'#3ff2ff',[e*1.75,.72,.1],[slope,0,0]])]),
    air:build([[new T.TorusGeometry(2.5,.2,12,48),'#ff9a1c'],[new T.TorusGeometry(2.5,.09,8,48),'#fff2c0',[0,0,.19]],[new T.TorusGeometry(2.05,.05,8,48),'#ff5a1c'],...Array.from({length:8},(_,i)=>[box(.7,.16,.5),'#fff2c0',[Math.cos(i*Math.PI/4)*2.5,Math.sin(i*Math.PI/4)*2.5,0],[0,0,i*Math.PI/4]])])};
  /* a barrage balloon: in the air it takes the place of the rock */
  const balloon=build([[new T.SphereGeometry(1.25,26,18),'#d8412c',[0,0,0],[0,0,0],[1,1,1.5]],...[-1,1].map(e=>[new T.TorusGeometry(1.255,.05,8,40),'#f6efe2',[0,0,e*.55],[0,0,0],[.95,.95,1]]),...[0,1,2].map(i=>[box(.07,1.1,.9),'#f6efe2',[Math.sin(i*2.094)*-1,Math.cos(i*2.094)*1,1.6],[0,0,i*2.094]]),[cyl(.02,.02,14,5),'#4b4f55',[0,-8,0]]]);
  /* a burning rock that falls from the sky */
  const meteor=build([[ball(.75,2),'#4a2418'],[ball(.6,1),'#ff6a14',[.2,.15,.2]],[ball(.55,1),'#ffb43a',[-.22,-.12,.1]],[ball(.5,1),'#ff8a20',[.05,.25,-.3]]]);

  /* ---------- small things in the air around the camera: snow, embers, stars ---------- */
  const N=small?260:620,go={value:0},mc={value:new T.Vector4()},mv={value:new T.Vector3()},mg=new T.BufferGeometry();{const h=new Float32Array(N*3);for(let i=0;i<h.length;i++)h[i]=Math.random();mg.setAttribute('position',new T.BufferAttribute(h,3))}
  const px={value:600},motes=new T.Points(mg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uClock:wx.uClock,uGo:go,uC:mc,uV:mv,uPx:px},
    vertexShader:`uniform float uClock,uGo,uPx;uniform vec3 uV;varying float a;void main(){vec3 h=position,b=vec3(44.,17.,60.),p;float w=uClock*.9+h.x*40.;
      p.x=cameraPosition.x+mod(h.x*b.x+uV.z*3.*sin(w*.35+h.z*9.),b.x)-b.x*.5;p.y=cameraPosition.y-5.+mod(h.y*b.y+uClock*uV.y*(.6+h.z*.8),b.y);p.z=cameraPosition.z-b.z+mod(h.z*b.z+uGo,b.z);
      vec4 m=viewMatrix*vec4(p,1.);a=smoothstep(1.,5.,-m.z)*smoothstep(60.,34.,-m.z)*(.45+.55*h.y);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uPx*uV.x*(.6+h.x)*2./max(.6,-m.z),1.4,26.);}`,
    fragmentShader:'uniform vec4 uC;varying float a;void main(){float l=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uC.rgb,uC.a*a*smoothstep(1.,.15,l));}'}));motes.frustumCulled=false;motes.renderOrder=6;motes.visible=false;scene.add(motes);

  /* a cloud that always faces the driver and thins out before it reaches the camera */
  const cloudM=async(col,dark=.2,op=.92,lift=1)=>{const t=await pic('clouds');return curved(new T.MeshBasicMaterial({map:t,color:new T.Color(col).multiplyScalar(lift),toneMapped:lift<1.1,transparent:true,depthWrite:false,opacity:op,side:T.DoubleSide}),{key:'cloud'+dark,more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight*=mix(1.,${dark.toFixed(2)},uNight);diffuseColor.a*=smoothstep(7.,26.,length(vHz));\n#include <opaque_fragment>`)}})};
  const cloudG=i=>{const g=new T.PlaneGeometry(2,2),u=g.attributes.uv;for(let k=0;k<4;k++)u.setX(k,(u.getX(k)+i)/2);return g},clouds=[cloudG(0),cloudG(1)];
  /* snow on everything that faces up; or ice, or cinders with fire below */
  const dressed=(m,key,code)=>{const c=m.clone();return curved(c,{key,more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{float up=inverseTransformDirection(normal,viewMatrix).y;${code}}\n  #include <lights_physical_fragment>`)}})};
  const snowy=k=>dressed(k[0][1],'snowy','float s=smoothstep(.12,.5,up+.22*(vn(vRoad.xz*1.3+vRoad.y)-.5));diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.55,.68,.85),vec3(.86,.92,1.),s);roughnessFactor=mix(roughnessFactor,.8,s);');

  const make={
    /* ---------- above the clouds ---------- */
    async air(G){
      const soft=await cloudM('#ffe9d8',.2,.95,1.7),far=await cloudM('#ffc9b4',.16,.85,1.5),P=(...a)=>prop(...a,G);
      {const g=new T.PlaneGeometry(2,LEN,72,200).rotateX(-Q),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i);p.setX(i,u*60+Math.sign(u)*Math.abs(u)**4*300)}
        const NO=`float ch(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1.,0.)),f.x),mix(ch(i+vec2(0.,1.)),ch(i+1.),f.x),f.y);}
        float hill(vec2 w){vec2 o=vec2(w.x,w.y-uDist);float a=cn(o*.045+uClock*.01),b=cn(o*.13),c=cn(o*.32+uClock*.03);a=a*a*(3.-2.*a);return a*7.+(1.-abs(b*2.-1.))*3.4+(1.-abs(c*2.-1.))*1.5;}`;
        const m=new T.Mesh(g,M({color:'#fff',roughness:1,envMapIntensity:.9},{key:'cloudsea',more:s=>{s.vertexShader='uniform float uDist,uClock;varying float vUp;\n'+NO+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
          {vec2 g=(modelMatrix*vec4(position,1.)).xz;float h=hill(g);objectNormal=normalize(vec3(h-hill(g+vec2(1.6,0.)),1.9,h-hill(g+vec2(0.,1.6))));}`).replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=hill((modelMatrix*vec4(position,1.)).xz);transformed.y+=vUp;');
          s.fragmentShader='varying float vUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          {vec2 o=vec2(vRoad.x,vRoad.z-uDist);float f=vn(o*.9)*.5+vn(o*2.3)*.3+vn(o*5.1)*.2,u=smoothstep(1.,9.5,vUp+f*2.);diffuseColor.rgb=mix(vec3(.2,.13,.24),vec3(.78,.62,.52),u)*(.7+.5*f);}`).replace('#include <lights_physical_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.12,.06,.05),vec3(.015,.02,.04),uNight);\n#include <lights_physical_fragment>')}}));
        m.position.set(0,-19,-120);m.frustumCulled=false;G.add(m)}
      for(let i=0;i<(small?40:64);i++){const e=pick([-1,1]),low=i%3>0,s=low?rnd(7,13):rnd(6,14),x=low?rnd(-46,46):e*rnd(20,75);P([[clouds[i%2],i%4?soft:far]],x,20-i*(small?5.9:3.7),[s*1.15,s,1],0,low?rnd(-14,-9.5):rnd(-6,15),false)}
      /* mountain tops: a cone with ridges and gullies, white from half way up */
      const peak=k=>{const g=new T.ConeGeometry(1,1,46,20,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i)+.5,z=p.getZ(i),a=Math.atan2(z,x),r=1+.24*Math.sin(a*3+k)+.17*Math.sin(a*7+k*2+y*4)+.1*Math.sin(a*13+y*11+k)+.05*Math.sin(a*23-y*25);p.setXYZ(i,x*r,y+(.05*Math.sin(a*9+k+y*8)+.03*Math.sin(a*17))*(1-y),z*r)}g.computeVertexNormals();return[[g,rockM]]};
      const rockM=curved(new T.MeshStandardMaterial({color:'#5a5260',roughness:.95,side:T.DoubleSide}),{key:'peak',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','{float up=inverseTransformDirection(normal,viewMatrix).y,n=vn(vRoad.xy*.5+vRoad.z*.3)*.6+vn(vRoad.xy*1.7+vRoad.z)*.4;diffuseColor.rgb=mix(diffuseColor.rgb*(.5+.7*n),vec3(.86,.88,.96),smoothstep(.2,.42,up+.3*(n-.5)+smoothstep(-6.,14.,vRoad.y)*.14));}\n  #include <lights_physical_fragment>')}}),tops=[1,2.3,4.1].map(peak);
      for(let i=0;i<9;i++){const e=i%2?1:-1,h=rnd(22,38);P(tops[i%3],e*rnd(42,88),16-i*27,[h*rnd(.75,1),h,h*rnd(.75,1)],rnd(0,6),-19,false)}
      const mark=one([[new T.ConeGeometry(1.25,17,20),'#f6efe2',[0,-3.6,0]],...[-8.6,-4.6,-.6].map(y=>[cyl(1.25*(4.9-y-1)/17+.02,1.25*(4.9-y+1)/17+.03,2,20),'#d92b20',[0,y,0]]),[ball(.3,2),'#ffd23f',[0,5,0]]]);
      for(let i=0;i<8;i++)for(const e of[-1,1])P(mark,e*9.6,16-i*30,1,0,0,false);
      const ship=one([[new T.SphereGeometry(3.2,30,20),'#ece6da',[0,0,0],[0,0,0],[1,1,2.9]],...[0,1,2,3].map(i=>[box(.2,3.4,2.6),'#d92b20',[Math.sin(i*Q)*2.3,Math.cos(i*Q)*2.3,7.6],[0,0,i*Q]]),[box(1.4,.9,4),'#3b4248',[0,-3.5,-.6]],[new T.TorusGeometry(3.15,.09,8,40),'#d92b20',[0,0,-1.5]],[new T.TorusGeometry(3.15,.09,8,40),'#d92b20',[0,0,1.5]]]);
      P(ship,-30,-40,1.3,.5,8,false);P(ship,34,-150,1.6,-.7,14,false)},

    /* ---------- the frozen lake ---------- */
    async ice(G){
      const [ice,pine]=await Promise.all([pic('ice'),pic('pine')]),P=(...a)=>prop(...a,G);
      const snow=(w,c='#e9f1fb')=>new T.MeshStandardMaterial({color:c,normalMap:tile(kit.sandN,w,LEN,7,7),normalScale:new T.Vector2(.7,.7),roughness:.86});
      for(const e of[-1,1])strip(300,e*157,-.06,snow(300),7,{},G);
      const lake=canvas(1024,1024,(c,w,h)=>{c.drawImage(ice.image,0,0,w,h);for(const L of[-4.6,-1.5,1.7,4.7])for(const s of[-.8,.8]){const x=w/2+(L+s)*w/15,g=c.createLinearGradient(x-20,0,x+20,0);g.addColorStop(0,'rgba(236,246,255,0)');g.addColorStop(.5,'rgba(236,246,255,.3)');g.addColorStop(1,'rgba(236,246,255,0)');c.fillStyle=g;c.fillRect(x-20,0,40,h)}
        for(let i=0;i<2600;i++){const e=Math.random()**2*150;c.fillStyle=`rgba(244,250,255,${rnd(.1,.7)})`;c.beginPath();c.arc(Math.random()<.5?e:w-e,rnd(0,h),rnd(1,5),0,7);c.fill()}});
      lake.wrapS=lake.wrapT=T.RepeatWrapping;lake.repeat.set(1,LEN/15);
      strip(15,0,0,new T.MeshStandardMaterial({map:lake,color:'#c4dcee',roughness:.13,metalness:.12,envMapIntensity:1.5}),15,{key:'lake',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07,.55,smoothstep(.45,.8,vn(vec2(vRoad.x,vRoad.z-uDist)*.35)));')}},G);
      for(const e of[-1,1]){const g=new T.PlaneGeometry(3,LEN,8,150).rotateX(-Q),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/1.5,z=p.getZ(i);p.setY(i,Math.max(0,1-u*u)*(.62+.16*Math.sin(z*Math.PI*2/12.5)+.08*Math.sin(z*Math.PI*2/5+e)))}g.computeVertexNormals();const mt=snow(3,'#f6faff'),m=new T.Mesh(g,curved(mt));m.position.set(e*8.4,-.05,-120);m.receiveShadow=true;m.frustumCulled=false;G.add(m);rolling.push([mt.normalMap,7])}
      const pm=leafy(new T.MeshStandardMaterial({map:pine,alphaTest:.42,roughness:.9,color:'#dfeaff'})),pg=(()=>{const a=new T.PlaneGeometry(4.6,9.4).translate(0,4.6,0),b=a.clone().rotateY(Q),n=new T.BufferGeometry();for(const k of['position','uv']){const A=a.attributes[k],B=b.attributes[k];n.setAttribute(k,new T.Float32BufferAttribute([...A.array,...B.array],A.itemSize))}n.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:8},()=>[-.35,.8,.5]).flat(),3));n.setIndex([...a.index.array,...[...b.index.array].map(i=>i+4)]);return n})();
      for(let i=0;i<(small?40:64);i++){const e=i%2?1:-1;P([[pg,pm]],e*(i%5<2?rnd(11,14):rnd(15,34)),22-i*(small?6:3.7),rnd(.75,1.55),rnd(-.5,.5),-.15,true)}
      const rock=[[cliffA[0][0],snowy(cliffA)]],bergM=dressed(cliffB[0][1],'berg','float s=smoothstep(.35,.7,up);float v=vn(vRoad.xy*vec2(.8,.25)+vRoad.z*.4);diffuseColor.rgb=mix(mix(vec3(.05,.3,.5),vec3(.45,.78,.95),v),vec3(.9,.96,1.),s);roughnessFactor=mix(.16,.7,s);metalnessFactor=0.;totalEmissiveRadiance+=vec3(.01,.07,.12)*(1.-s);'),berg=[[cliffB[0][0],bergM]];
      for(let i=0;i<8;i++)for(const e of[-1,1]){P(rock,e*rnd(42,52),14-i*30,[rnd(2.2,3),rnd(2.6,4.6),2.2],-e*Q+rnd(-.2,.2),-1,false);if(i%2===(e>0?0:1))P(berg,e*rnd(19,24),2-i*30,[rnd(1.2,1.8),rnd(1.8,3),rnd(1.2,1.8)],rnd(0,6),-.6,true)}
      const stoneS=[[stone[0][0],snowy(stone)]];for(let i=0;i<12;i++)P(stoneS,pick([-1,1])*rnd(10.6,15),10-i*20,rnd(.4,.95),rnd(0,6),-.2,true);
      const bird=one([[new T.SphereGeometry(.36,20,16),'#15181d',[0,.55,0],[0,0,0],[1,1.45,.9]],[new T.SphereGeometry(.3,18,14),'#fbfbf6',[0,.5,.11],[0,0,0],[.95,1.4,.85]],[new T.SphereGeometry(.24,18,14),'#15181d',[0,1.16,0]],[new T.ConeGeometry(.07,.26,10),'#ff9a1c',[0,1.13,.3],[Q,0,0]],...[-1,1].flatMap(e=>[[box(.07,.62,.26),'#15181d',[e*.39,.62,0],[0,0,e*.32]],[box(.2,.06,.3),'#ff9a1c',[e*.15,.03,.14]],[ball(.045,1),'#fff',[e*.1,1.21,.2]]])]);
      for(let i=0;i<5;i++){const e=i%2?1:-1,z=10-i*48;for(let k=0;k<3;k++)P(bird,e*rnd(9.9,12.2),z-k*rnd(1.2,2.2),rnd(.85,1.25),-e*Q*.8+rnd(-.5,.5),.02,true)}
      const man=one([[ball(.85,3),'#f4f8ff',[0,.7,0]],[ball(.6,3),'#f7faff',[0,1.85,0]],[ball(.42,3),'#fbfdff',[0,2.7,0]],[new T.ConeGeometry(.08,.5,10),'#ff7a1c',[0,2.7,.6],[Q,0,0]],[cyl(.45,.45,.06,20),'#15181d',[0,3.02,0]],[cyl(.29,.31,.5,20),'#15181d',[0,3.28,0]],[new T.TorusGeometry(.44,.1,8,24),'#d92b20',[0,2.34,0],[Q,0,0]],...[-1,1].map(e=>[cyl(.035,.045,1.2,6),'#5b4330',[e*.95,2.1,0],[0,0,e*-1]]),...[-.13,.13].map(x=>[ball(.05,1),'#15181d',[x,2.8,.4]])]);
      P(man,10.8,-34,1,-.8,0,true);P(man,-10.8,-150,1.1,.8,0,true);
      const post=one([[cyl(.09,.09,2.2,10),'#d92b20',[0,1.1,0]],[cyl(.095,.095,.45,10),'#fff',[0,.9,0]],[cyl(.095,.095,.45,10),'#fff',[0,1.8,0]],[ball(.14,2),'#8ff4ff',[0,2.3,0]]]);for(let i=0;i<12;i++)for(const e of[-1,1])P(post,e*8.3,18-i*20,1,0,.3,true)},

    /* ---------- the neon road ---------- */
    async space(G){
      const P=(...a)=>prop(...a,G),deck=canvas(1024,1024,(c,w,h)=>{c.fillStyle='#0c1026';c.fillRect(0,0,w,h);const s=64;for(let r=-1;r<h/(s*1.5)+1;r++)for(let q1=-1;q1<w/(s*1.732)+1;q1++){const x=(q1+(r&1)/2)*s*1.732,y=r*s*1.5;c.beginPath();for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;c.lineTo(x+Math.cos(a)*(s-4),y+Math.sin(a)*(s-4))}c.closePath();c.fillStyle=`rgba(${pick(['42,58,120','30,40,92','58,46,120'])},${rnd(.35,.8)})`;c.fill()}});
      const lines=canvas(1024,1024,(c,w,h)=>{c.fillStyle='#000';c.fillRect(0,0,w,h);const bar=(x,y,W,H,col)=>{c.shadowColor=col;c.shadowBlur=26;c.fillStyle=col;c.fillRect(x-W/2,y,W,H);c.fillRect(x-W/2,y,W,H)};bar(30,-60,16,h+120,'#22e6ff');bar(w-30,-60,16,h+120,'#ff3fd2');for(const x of[-2.5,2.5])for(let i=0;i<2;i++)bar(w/2+x*w/15,i*h/2+90,9,h*.22,'#7d8cff');c.shadowBlur=14;c.strokeStyle='#ffffff30';c.lineWidth=2});
      for(const t of[deck,lines]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,LEN/(t===deck?14.4:16))}
      const at=rolling.length;strip(15,0,0,new T.MeshStandardMaterial({map:deck,emissiveMap:lines,emissive:'#fff',emissiveIntensity:1.7,roughness:.2,metalness:.55,envMapIntensity:1.1}),14.4,{key:'deck',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        {float z=vRoad.z-uDist,p=smoothstep(.92,1.,sin(z*.12+uClock*7.));totalEmissiveRadiance+=vec3(.12,.5,1.)*p*smoothstep(5.5,7.4,abs(vRoad.x))*1.4;}`)}},G);rolling.push([lines,16]);void at;
      const railG=new T.BoxGeometry(.34,.4,LEN,1,1,110);for(const e of[-1,1]){const m=new T.Mesh(railG,curved(new T.MeshBasicMaterial({color:e<0?'#22e6ff':'#ff3fd2',toneMapped:false}),{key:'rail',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{float z=vRoad.z-uDist;outgoingLight*=.35+.9*smoothstep(.2,.9,fract(z*.05+uClock*1.6))+.3*step(.5,fract(z*.5));}\n#include <opaque_fragment>')}}));m.position.set(e*7.75,.25,-120);m.frustumCulled=false;G.add(m);
        const keel=new T.Mesh(new T.BoxGeometry(.7,1.1,LEN,1,1,110),M({color:'#232a52',roughness:.35,metalness:.8}));keel.position.set(e*7.75,-.62,-120);keel.frustumCulled=false;G.add(keel)}
      const hoop=[[build([[new T.TorusGeometry(10.4,.2,8,6),'#3ff2ff',[0,3.2,0],[0,0,Math.PI/6]],[new T.TorusGeometry(9.7,.07,8,6),'#ff4fd8',[0,3.2,.1],[0,0,Math.PI/6]]]),glow],[build([[new T.TorusGeometry(10.9,.5,6,6),'#2a315e',[0,3.2,-.3],[0,0,Math.PI/6]]]),metal]];for(let i=0;i<4;i++)P(hoop,0,-10-i*60,1,0,0,false);
      const rockM=dressed(stone[0][1],'moonrock','diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.55,.5,.75),vec3(.5,.45,.7),.25);totalEmissiveRadiance+=vec3(.03,.016,.07);'),rock=[[stone[0][0],rockM]];
      for(let i=0;i<(small?26:42);i++){const e=pick([-1,1]);const g=P(rock,e*(i%4?rnd(15,60):rnd(12,16)),18-i*(small?9:5.6),i%4?rnd(.7,4.6):rnd(.3,.9),rnd(0,6),rnd(-16,17),false);g.rotation.x=rnd(0,6);g.spin=rnd(-.4,.4)}
      const gem=[[build(Array.from({length:6},(_,i)=>[new T.ConeGeometry(.35+i*.06,1.6+i*.5,6),pick(['#3ff2ff','#b06bff','#ff6be0']),[Math.cos(i*1.05)*.6,.7+i*.12,Math.sin(i*1.05)*.6],[Math.sin(i*1.05)*.5,0,-Math.cos(i*1.05)*.5]])),glow]];for(let i=0;i<9;i++)P(gem,pick([-1,1])*rnd(11,18),6-i*27,rnd(.8,1.7),rnd(0,6),rnd(-3,2),false);
      const base=[[build([[cyl(1.6,1.6,9,24),'#c9cfe0',[0,0,0],[Q,0,0]],[new T.TorusGeometry(7,.8,12,48),'#aab2cc'],...[0,1,2,3].map(i=>[box(.5,14,.5),'#8a93b5',[0,0,0],[0,0,i*Math.PI/4]]),...[-1,1].map(e=>[box(9,.12,3.4),'#1c2c78',[e*9,0,5]]),[ball(1.7,3),'#dfe4f2',[0,0,-4.8]]]),metal],[build([[new T.TorusGeometry(7,.18,8,48),'#3ff2ff',[0,0,.8]],[new T.TorusGeometry(1.65,.1,8,30),'#ff4fd8',[0,0,-2.5]]]),glow]];const st=P(base,-36,-70,1.7,.7,13,false);st.spinZ=.12;const s2=P(base,48,-200,2.2,-.6,-6,false);s2.spinZ=-.08},

    /* ---------- the volcano ---------- */
    async lava(G){
      const [lava,smoke,ember]=await Promise.all([pic('lava'),cloudM('#5a4440',1,.75),cloudM('#ff7a35',1,.6)]),P=(...a)=>prop(...a,G);
      const hot=(k,flow='')=>({key:'hot'+k+flow.length,more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{float h=smoothstep(.06,.4,diffuseColor.r-diffuseColor.b*1.4);vec2 o=vec2(vRoad.x,vRoad.z-uDist);${flow}totalEmissiveRadiance+=vec3(1.,.26,.03)*h*${k.toFixed(1)}*(.65+.35*sin(uClock*1.7+vn(o*.15)*12.));}\n  #include <lights_physical_fragment>`)}});
      for(const e of[-1,1]){const t=tile(lava,300,LEN,15,15,true);strip(300,e*157.4,-.06,new T.MeshStandardMaterial({map:t,color:'#b8a49c',roughness:.93}),15,hot(3.2),G)}
      const road=canvas(1024,1024,(c,w,h)=>{c.filter='saturate(.25) brightness(.62) contrast(1.1)';const im=kit.road.image;for(let x=0;x<3;x++)for(let y=0;y<3;y++)c.drawImage(im,x*w/3,y*h/3,w/3+1,h/3+1);c.filter='none';c.globalCompositeOperation='screen';c.globalAlpha=.75;c.filter='contrast(1.7) brightness(.8)';c.drawImage(lava.image,0,0,w,h);c.filter='none';c.globalCompositeOperation='source-over';c.globalAlpha=1;
        for(const L of[-5,0,5])for(const s of[-.85,.85]){const x=w/2+(L+s)*w/15,g=c.createLinearGradient(x-34,0,x+34,0);g.addColorStop(0,'rgba(8,6,6,0)');g.addColorStop(.5,'rgba(8,6,6,.5)');g.addColorStop(1,'rgba(8,6,6,0)');c.fillStyle=g;c.fillRect(x-34,0,68,h)}c.fillStyle='#e8a02a';for(const x of[24,w-24])c.fillRect(x-6,0,12,h);c.fillStyle='rgba(226,216,200,.8)';for(const x of[-2.5,2.5])for(let i=0;i<2;i++)c.fillRect(w/2+x*w/15-5,i*h/2+80,10,h*.2)});
      road.wrapS=road.wrapT=T.RepeatWrapping;road.repeat.set(1,LEN/18);strip(15,0,0,new T.MeshStandardMaterial({map:road,roughness:.7}),18,hot(1.1),G);
      for(const e of[-1,1])strip(6.5,e*13.4,-.02,new T.MeshStandardMaterial({color:'#200a05',roughness:.6}),18,{key:'river',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{vec2 o=vec2(vRoad.x*.5,(vRoad.z-uDist)*.16-uClock*.28);float n=vn(o*1.4+vn(o*2.3+uClock*.1)*1.6)*.65+vn(o*4.7-uClock*.15)*.35,e=1.-smoothstep(2.3,3.25,abs(abs(vRoad.x)-13.4)+n*.7);float crust=smoothstep(.52,.72,n);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.012,.01),crust);totalEmissiveRadiance+=mix(vec3(.9,.07,.004),vec3(1.,.3,.03),smoothstep(.5,.22,n))*(1.-crust*.95)*e*1.5;}\n  #include <lights_physical_fragment>`)}},G);
      const cinder='diffuseColor.rgb*=vec3(.36,.3,.29);roughnessFactor=.92;float low=smoothstep(3.6,0.,vRoad.y),cr=smoothstep(.47,.5,vn(vRoad.zy*.34+vRoad.x*.22))*smoothstep(.54,.5,vn(vRoad.zy*.34+vRoad.x*.22));totalEmissiveRadiance+=vec3(1.,.22,.03)*(low*.1+cr*(.12+low*1.2));',
        A=[[cliffA[0][0],dressed(cliffA[0][1],'cinder',cinder)]],B=[[cliffB[0][0],dressed(cliffB[0][1],'cinder',cinder)]],R=[[stone[0][0],dressed(stone[0][1],'cinder',cinder)]];
      for(let i=0;i<8;i++)for(const e of[-1,1]){P(A,e*rnd(38,48),16-i*30,[rnd(2,2.8),rnd(2.2,4.4),2.1],-e*Q+rnd(-.2,.2),-1,false);P(B,e*rnd(22,28),2-i*30+e*7,rnd(1.2,2.1),rnd(0,6),-.7,true)}
      for(let i=0;i<18;i++)P(R,pick([-1,1])*(i%3?rnd(17.5,22):rnd(9,9.8)),14-i*13.3,i%3?rnd(.5,1.3):rnd(.25,.42),rnd(0,6),-.15,true);
      const hill=[[build([[new T.CylinderGeometry(1.7,7.5,9,26,6,true),'#2a211f',[0,4.2,0]]]),curved(new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}),{key:'cone',more:s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{float n=vn(vec2(vRoad.x*.9+vRoad.z*.9,vRoad.y*.35-uClock*.5)),r=smoothstep(.6,.72,n)*smoothstep(1.,7.,vRoad.y);totalEmissiveRadiance+=vec3(1.,.2,.02)*(r*1.6+smoothstep(7.6,8.8,vRoad.y)*.9);}\n  #include <lights_physical_fragment>`)}})],[new T.CircleGeometry(1.75,24).rotateX(-Q).translate(0,8.5,0),glowM('#ff8a2a')]];
      for(const [x,z,s] of[[-29,-30,1],[31,-95,1.25],[-33,-160,1.4],[29,-215,.95]]){P(hill,x,z,s,0,0,false);for(let k=0;k<4;k++)P([[clouds[k%2],k?smoke:ember]],x+k*1.4,z+.5,[(3.4+k*1.6)*s,(3+k*1.4)*s,1],0,(9.6+k*4.2)*s,false)}
      const pole=one([[cyl(.08,.11,2.4,10),'#2b2523',[0,1.2,0]],[ball(.2,2),'#ff9a2e',[0,2.5,0]]]);for(let i=0;i<12;i++)for(const e of[-1,1])P(pole,e*8.1,18-i*20,1,0,0,true)}};
  function glowM(c){return curved(new T.MeshBasicMaterial({color:c,toneMapped:false}),{key:'glowm'})}

  /* what shiny things mirror: the world's own sky, with a dark ground */
  const envs={},mirrored=(t,dome)=>envs[t]??=(()=>{const s=new T.Scene(),k=Math.PI/1.344,m=dome.clone();m.colorSpace=T.SRGBColorSpace;m.wrapS=T.MirroredRepeatWrapping;m.wrapT=T.ClampToEdgeWrapping;m.repeat.set(2,k);m.offset.set(0,-.5*k);m.needsUpdate=true;
    s.add(new T.Mesh(new T.SphereGeometry(50,40,24),new T.MeshBasicMaterial({map:m,side:T.BackSide,toneMapped:false,color:new T.Color().setScalar(WORLDS[t].shine)})));if(t!=='space')s.add(new T.Mesh(new T.CircleGeometry(49,32).rotateX(-Q).translate(0,-1,0),new T.MeshBasicMaterial({color:t==='ice'?'#8ba6c4':'#3a1208',toneMapped:false})));
    for(const [c,x,y,z,k] of WORLDS[t].panels||[]){const b=new T.Mesh(new T.SphereGeometry(2.6,12,8),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),toneMapped:false}));b.position.set(x,y,z);s.add(b)}
    const p=new T.PMREMGenerator(gl),e=p.fromScene(s,.01).texture;p.dispose();m.dispose();return e})();
  const home={},built={},skies={},stock={sky:sky.material.uniforms.uSky.value,haze:hazeU.value};let now='';
  return{RAMP,balloon,meteor,glow,px,
    /* fetches and builds a world; throws when its pictures can't be had */
    load:t=>built[t]??=(async()=>{const G=new T.Group();G.visible=false;try{const s=WORLDS[t].own&&await pic('sky-'+t,false);await make[t](G);if(s){s.wrapS=s.wrapT=T.MirroredRepeatWrapping;s.generateMipmaps=false;s.minFilter=T.LinearFilter;s.needsUpdate=true;const h=canvas(4,4,c=>{c.fillStyle=WORLDS[t].haze;c.fillRect(0,0,4,4)});h.colorSpace=T.NoColorSpace;skies[t]={s,h}}scene.add(home[t]=G)}catch(e){delete built[t];throw e}})(),
    show(t){now=WORLDS[t]?t:'';for(const k in home)home[k].visible=k===t},
    /* the light of the world, after the weather has been set */
    mood(){const w=WORLDS[now],o=w?.own&&skies[now];sky.material.uniforms.uSky.value=o?o.s:stock.sky;hazeU.value=o?o.h:stock.haze;wx.uOwn.value=o?w.own:now==='air'?.4:0;coinM.emissiveIntensity=o?.42:0;o?w.own>1?wx.uFit.value.set(4,1/.672):wx.uFit.value.set(2,1/1.344):wx.uFit.value.set(1,.63662);if(now==='air')wx.uShine.value=0;
      motes.visible=!!o;if(!o)return;sun.color.set(w.sun);sun.intensity=w.power;scene.environment=mirrored(now,o.s);gl.toneMappingExposure=w.expo;const [r,g,b,a,s,y,x]=w.mote;mc.value.set(r,g,b,a);mv.value.set(s,y,x)},
    step(dt,run){if(!now)return;go.value=(go.value+run)%60;for(const G of home[now]?.children||[]){if(G.spin)G.rotation.y+=G.spin*dt;if(G.spinZ)G.rotation.z+=G.spinZ*dt}}}}
