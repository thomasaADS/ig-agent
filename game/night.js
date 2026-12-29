/* Night and rain: lit windows, street lamps, neon, wet roads that mirror the street, rain and lightning.
   Materials ask for it through the shader pieces below; by day all of it is switched off. */
import * as T from 'three';

export const SKIES=['sunset','night','storm'];
const v3=(r,g,b)=>new T.Vector3(r,g,b);
/* shared by every material: uLamp: where the lamps on the left and right are along the road, how far apart, how far to the side */
export const wx={uNight:{value:0},uRain:{value:0},uGloom:{value:v3(.07,.085,.15)},uLamp:{value:new T.Vector4(0,0,40,6)},uLampOn:{value:new T.Vector2(1,1)},uClock:{value:0},uDist:{value:0},uRes:{value:new T.Vector2(1,1)},uMirror:{value:null},uShine:{value:0},/* where the haze begins, and where there is nothing else */uFar:{value:new T.Vector2(35,212)},uBolt:{value:0},/* how a sky picture lies on the sky, and whether a world brings its own: 1, or 2 when it goes on below the horizon */uFit:{value:new T.Vector2(1,.63662)},uOwn:{value:0}};

export const HEAD=`uniform float uNight,uRain,uClock,uDist,uShine,uBolt,uOwn;uniform vec2 uFit,uFar;uniform vec3 uGloom;uniform vec4 uLamp;uniform vec2 uLampOn,uRes;uniform sampler2D uMirror;varying vec3 vRoad;
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float pools(vec3 r){float P=uLamp.z,a=mod(r.z-uLamp.x+P*.5,P)-P*.5,b=mod(r.z-uLamp.y+P*.5,P)-P*.5,l=r.x+uLamp.w,k=r.x-uLamp.w;float p=1./(1.+(l*l+a*a)/30.),q=1./(1.+(k*k+b*b)/30.);return uLampOn.x*p*p+uLampOn.y*q*q;}
/* rings that raindrops make in the water */
vec2 rings(vec2 p){vec2 o=vec2(0.);for(int i=0;i<2;i++){vec2 q=p*(2.1+float(i)*1.3)+float(i)*7.3,c=floor(q);float h=h21(c+float(i)*31.),t=fract(uClock*(1.1+h*.5)+h);vec2 d=fract(q)-.5-(vec2(h21(c+3.1),h21(c+8.7))-.5)*.5;float l=length(d),w=sin((l-t*.45)*42.)*smoothstep(.09,0.,abs(l-t*.45))*(1.-t);o+=d/max(l,.02)*w;}return o;}
`;
/* light of the lamps on anything that stands on the road, and a faint glow low on the houses */
export const lit=rigid=>rigid?`if(uNight>0.){diffuseColor.rgb*=1.-.52*uNight;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.34)*uNight*.75*exp(-max(0.,vRoad.y-2.)*.26);}`
  :`if(uNight>0.)totalEmissiveRadiance+=diffuseColor.rgb*(1.-metalnessFactor*.4)*vec3(1.,.63,.32)*uNight*pools(vRoad)*(1.9-.3*uRain);`;

/* a road or pavement that gets wet; k: how much water stands on it */
export const wet=(k,more)=>s=>{more?.(s);s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`vec2 rc=vec2(vRoad.x,vRoad.z-uDist);float pud=0.;vec2 rip=vec2(0.);
  if(uRain>0.){float n=vn(rc*.33)*.62+vn(rc*1.3)*.38;pud=smoothstep(.47,.66,n)*${k.toFixed(2)};rip=rings(rc)*smoothstep(38.,8.,length(vHz));diffuseColor.rgb*=1.-.45*uRain-.25*pud;roughnessFactor=mix(roughnessFactor,mix(.34,.07,pud),uRain);normal=normalize(mix(normal,nonPerturbedNormal,pud*.9)+vec3(rip.x,0.,rip.y)*.1*uRain);}
  #include <lights_physical_fragment>`).replace('#include <opaque_fragment>',`if(uRain>0.&&uShine>0.){float c=clamp(-vHz.y/length(vHz),0.,1.),F=mix(.1,.82,pow(1.-c,2.2))*mix(.55,1.,pud)*${(.55+.45*k).toFixed(2)};vec2 uv=gl_FragCoord.xy/uRes,j=rip*.018+(vec2(vn(rc*5.),vn(rc*5.+9.))-.5)*.02*(1.-pud*.8);vec3 m=vec3(0.);float W=0.;
    for(int i=-3;i<=3;i++){float f=float(i),w=1.-abs(f)*.22;m+=min(texture2D(uMirror,uv+j+vec2(0.,f*.017*(1.-pud*.82))).rgb,vec3(6.))*w;W+=w;}outgoingLight=max(vec3(0.),outgoingLight-totalSpecular*mix(.7,.97,pud)*uShine)*(1.-F*.4*uShine)+m/W*F*uShine;}
  else if(uRain>0.)outgoingLight=max(vec3(0.),outgoingLight-totalSpecular*mix(.35,.8,pud));
  #include <opaque_fragment>`)};
/* open water after dark: the lamps and signs of a street are not mirrored in every wave, only the pale light of the moon */
export const seaNight=`if(uNight>0.){vec3 sp=totalSpecular;float l=dot(sp,vec3(.3,.5,.2));l=l/(1.+l*3.2);outgoingLight+=(vec3(.62,.8,1.12)*l*.85-sp)*uNight;}
  #include <opaque_fragment>`;
/* windows that somebody left a light on in; cells: bays and floors in the picture */
export const windows=(cells,shift,shop)=>s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`if(uNight>0.){vec2 cl=floor(vMapUv*vec2(${cells[0].toFixed(1)},${cells[1].toFixed(1)})+${shift.toFixed(2)});float h=h21(cl+.5),h2=fract(h*57.31),gl0=smoothstep(.42,.24,roughnessFactor),lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
  ${shop?`float on=step(.16,h);totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(1.,.74,.44),vec3(.8,.92,1.),step(.72,h2))*on*(.12+gl0)*3.4*uNight;`
  :`float on=step(.6,h);totalEmissiveRadiance+=mix(mix(vec3(1.,.55,.2),vec3(1.,.78,.5),h2),vec3(.55,.75,1.),step(.9,h2))*on*gl0*(.25+.75*h2)*(.35+lum*1.3)*uNight;`}}
  #include <lights_physical_fragment>`)};
export const glowing=k=>s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*${k.toFixed(1)}*uNight;\n  #include <lights_physical_fragment>`)};

export function makeNight({gl,scene,cam,sun,sky,curved,beam,canvas,spot,small,dayEnv,calm,post}){
  let kind='sunset',soaked=false,bolt=0,next=9,flat=[],target=null,every=1,n=0,off=false,noise=null,out=null;const only=[];
  /* what shiny things mirror at night: a dark sky, a row of lamps on both sides and a few signs */
  let env=null;function nightEnv(){if(env)return env;const s=new T.Scene(),mk=(g,r,gr,b)=>new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color().setRGB(r,gr,b),side:T.DoubleSide,toneMapped:false}));
    const dome=new T.SphereGeometry(50,32,24),c=[],p=dome.attributes.position;for(let i=0;i<p.count;i++){const e=p.getY(i)/50,u=Math.max(0,e),h=Math.exp(-Math.abs(e)*7);c.push(.03+.12*h+.02*u,.042+.075*h+.03*u,.085+.05*h+.06*u)}dome.setAttribute('color',new T.Float32BufferAttribute(c,3));const d=new T.Mesh(dome,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,toneMapped:false}));s.add(d);
    const b=new T.BoxGeometry(1,1,1);for(const e of[-1,1])for(let i=0;i<5;i++){const m=mk(b,26,15,7);m.position.set(e*(9+i),9,-26+i*13);m.scale.set(2.4,.5,1.4);s.add(m)}
    for(const [x,y,z,w,h,r,g,bl] of[[-22,5,-10,1,7,9,.8,4],[22,6,-16,1,6,.5,5,8],[-20,3,12,9,1.4,8,5,1.5],[21,3,8,8,1.4,1,7,5],[0,7,-34,14,3,2,2.4,3.6]]){const m=mk(b,r,g,bl);m.position.set(x,y,z);m.scale.set(w,h,Math.abs(x)>1?6:1);s.add(m)}
    const q=new T.PMREMGenerator(gl);env=q.fromScene(s,.02).texture;q.dispose();return env}

  /* what hangs on a lamp post after dark: a bright head, a halo and a shaft of light */
  const night=m=>{m.visible=false;only.push(m);return m};
  const haloT=canvas(128,128,(c,w)=>{spot(c,w/2,w/2,w/2,'rgba(255,206,140,.9)',.22)}),shaftT=canvas(64,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,205,140,.5)');g.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=g;c.filter='blur(4px)';c.beginPath();c.moveTo(w*.42,0);c.lineTo(w*.58,0);c.lineTo(w*.94,h);c.lineTo(w*.06,h);c.fill()});
  function lampParts(x,y,rigid){const o={rigid},M=(p)=>night(curved(new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide,...p}),{...o,light:true}));
    const col=(g,r,gr,b)=>{const a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set([r,gr,b],i);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
    return[[col(new T.BoxGeometry(.66,.05,.24),1,.86,.6).translate(x,y-.07,0),M({color:'#fff3d8',blending:T.NormalBlending}),false],[new T.PlaneGeometry(3.4,3.4).translate(x,y-.1,.15),M({map:haloT}),false],[new T.PlaneGeometry(5.4,y).translate(x,y/2,0),M({map:shaftT,opacity:.42}),false]]}

  /* our own headlights */
  const head=new T.SpotLight('#dfeaff',0,75,.46,.75,1.15);head.visible=false;scene.add(head,head.target);

  /* rain: short streaks around the camera, brighter under a lamp */
  const N=small?700:1700,rg=new T.InstancedBufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));rg.setIndex([0,1,2,0,2,3]);{const h=new Float32Array(N*4);for(let i=0;i<h.length;i++)h[i]=Math.random();rg.setAttribute('aH',new T.InstancedBufferAttribute(h,4))}rg.instanceCount=N;
  const go={value:0},speed={value:0},rain=new T.Mesh(rg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...wx,uGo:go,uSpeed:speed},vertexShader:HEAD+`attribute vec4 aH;uniform float uGo,uSpeed;varying float a;
    void main(){float L=46.;vec3 v=vec3(1.4,-21.-aH.w*5.,uSpeed),d=normalize(v),p=vec3(cameraPosition.x+(aH.x-.5)*30.,mod(aH.y*15.-uClock*(21.+aH.w*5.),15.),cameraPosition.z-1.-L+mod(aH.z*L+uGo,L));
    vec3 e=p-d*length(v)*.024*position.y,s=normalize(cross(d,p-cameraPosition));float l=length(p-cameraPosition);e+=s*position.x*(.0045+l*.00065);a=(.13+.55*min(1.,pools(vec3(p.x,0.,p.z))*1.6)+uBolt*.4)*smoothstep(1.,4.,l)*(1.-position.y*.8)*uRain;vRoad=p;gl_Position=projectionMatrix*viewMatrix*vec4(e,1.);}`,
    fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.78,.84,.95,a);}'}));rain.frustumCulled=false;rain.renderOrder=7;rain.visible=false;scene.add(rain);

  function room(){if(!target)target=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType});const v=gl.getDrawingBufferSize(new T.Vector2()),k=small?.34:.5;const w=Math.max(8,v.x*k|0),h=Math.max(8,v.y*k|0);if(target.width!==w||target.height!==h)target.setSize(w,h);wx.uRes.value.copy(v);wx.uMirror.value=target.texture}
  /* the whole street upside down, as the wet road sees it */
  function mirror(){room();const hid=[rain,...flat].filter(o=>o.visible);for(const o of hid)o.visible=false;const g=wx.uGloom.value.clone(),sh=gl.shadowMap.autoUpdate,shine=wx.uShine.value;wx.uGloom.value.set(g.x**2.2,g.y**2.2,g.z**2.2);wx.uShine.value=0;wx.uMirror.value=null;gl.shadowMap.autoUpdate=false;scene.scale.y=-1;sky.material.uniforms.uLinear.value=1;
    gl.setRenderTarget(target);gl.clear();gl.render(scene,cam);gl.setRenderTarget(null);
    scene.scale.y=1;sky.material.uniforms.uLinear.value=0;gl.shadowMap.autoUpdate=sh;wx.uGloom.value.copy(g);wx.uMirror.value=target.texture;wx.uShine.value=shine;for(const o of hid)o.visible=true}

  const dayFog=scene.fog,moon=new T.Color('#9db6ff'),dayLight=sun.color.clone(),dayPower=sun.intensity;
  return{lampParts,only:night,get kind(){return kind},get dark(){return kind!=='sunset'},get wet(){return kind==='storm'||soaked},
    /* rain in a world that has a sky of its own */
    soak(on){soaked=on;if(!on)return;wx.uRain.value=1;wx.uShine.value=off?0:1;rain.visible=true},get mirrored(){return wx.uShine.value>0},
    set(k,city){kind=SKIES.includes(k)?k:'sunset';soaked=false;const d=kind!=='sunset',r=kind==='storm';wx.uNight.value=d?1:0;wx.uRain.value=r?1:0;wx.uShine.value=r&&!off?1:0;if(city)wx.uGloom.value.set(.105,.095,.135);else wx.uGloom.value.set(.06,.08,.15);
      if(r)wx.uGloom.value.multiplyScalar(1.25);scene.environment=d?nightEnv():dayEnv;sun.color.copy(d?moon:dayLight);sun.intensity=d?r?.55:.95:dayPower;gl.toneMappingExposure=d?1.4:1.05;head.visible=d;head.intensity=d?180:0;rain.visible=r;for(const m of only)m.visible=d;bolt=0;next=7},
    flat(list){flat=list},
    /* slow device: first mirror every second picture, then not at all */
    ease(){if(!wx.uShine.value)return false;if(every===1){every=2;return true}off=true;wx.uShine.value=0;return true},
    step(dt,o){wx.uClock.value=(wx.uClock.value+dt)%600;wx.uDist.value=o.dist%2000;if(kind==='sunset'){if(soaked){go.value=(go.value+o.speed*dt)%46;speed.value=o.speed}this.sound(o.ac,soaked&&o.loud?.6:0);return}
      wx.uLamp.value.set(...o.lamps);wx.uLampOn.value.set(o.city?1:0,o.dim?0:1);head.position.set(o.x,.85+o.y,-1.9);head.target.position.set(o.x+o.steer*.5,-.2,-19);head.intensity=o.lights?180:0;
      if(kind==='storm'){go.value=(go.value+o.speed*dt)%46;speed.value=o.speed;if(!calm&&(next-=dt)<0){next=9+Math.random()*14;bolt=1;o.thunder(.5+Math.random()*1.6)}bolt=Math.max(0,bolt-dt*1.9);const f=bolt>.82||bolt<.62&&bolt>.3?bolt:bolt*.15;wx.uBolt.value=f;sun.intensity=.55+f*5}else wx.uBolt.value=0;this.sound(o.ac,kind==='storm'&&o.loud?1:0)},
    sound(ac,on){if(!ac?.ctx||!noise&&!on)return;if(!noise){const c=ac.ctx;noise=c.createBufferSource();noise.buffer=ac.noise;noise.loop=true;const f=c.createBiquadFilter(),h=c.createBiquadFilter();f.type='lowpass';f.frequency.value=5200;h.type='highpass';h.frequency.value=700;out=c.createGain();out.gain.value=0;noise.connect(f).connect(h).connect(out).connect(ac.master);noise.start()}out.gain.setTargetAtTime(on*.11,ac.ctx.currentTime,.4)},
    draw(){if(wx.uShine.value>0&&n++%every===0)mirror();else if(wx.uShine.value>0)room();post.look.R=1.2;post.draw(scene,cam,wx.uNight.value||wx.uOwn.value>.5?false:true)}};
}
