/* What happens to the picture after it is drawn: shade in corners and under things, glow around what is bright, rays from
   the sun, and the colours of a film. Slow devices get less of it, see ease(). */
import * as T from 'three';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function makePost(gl,COARSE,turn){
  const best=COARSE?2:3,size=new T.Vector2(),old=new T.Vector2(-1,-1),scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;scene.add(quad);
  const U=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,{value}])),pass=(u,fs)=>new T.ShaderMaterial({uniforms:U(u),vertexShader:VS,fragmentShader:'varying vec2 v;\n'+fs,depthTest:false,depthWrite:false,toneMapped:false,fog:false});
  const target=(type=T.UnsignedByteType)=>new T.WebGLRenderTarget(4,4,{depthBuffer:false,type,generateMipmaps:false});
  /* the picture itself: tone and colours as on the screen, so that everything keeps its look */
  const shot=new T.WebGLRenderTarget(4,4,{samples:COARSE?2:4,generateMipmaps:false,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});shot.isXRRenderTarget=true;shot.texture.colorSpace=T.SRGBColorSpace;shot.texture.internalFormat='RGBA8';
  const b1=target(),b2=target(),c1=target(),c2=target(),r1=target(),a1=target(),a2=target();
  const DEPTH='uniform sampler2D tD;uniform vec2 uNF;float Z(vec2 p){return uNF.x*uNF.y/(uNF.y-texture2D(tD,p).x*(uNF.y-uNF.x));}\n';
  const bright=pass({t:null,px:new T.Vector2(),tD:shot.depthTexture,uNF:new T.Vector2()},DEPTH+`uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 c=texture2D(t,v+o*px).rgb;float k=1./(1.+dot(c,vec3(.3,.6,.1)));s+=c*k;w+=k;}s/=w;
    float l=max(s.r,max(s.g,s.b)),far=smoothstep(300.,500.,Z(v));gl_FragColor=vec4(s*smoothstep(.8,1.,l)*mix(1.,.45,far),1.);}`);
  const blur=pass({t:null,d:new T.Vector2()},'uniform sampler2D t;uniform vec2 d;void main(){vec3 s=texture2D(t,v).rgb*.227;s+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;s+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}');
  /* light that finds its way past houses and trees: what is open sky near the sun, drawn out away from it */
  const rays=pass({t:null,tD:shot.depthTexture,uNF:new T.Vector2(),s:new T.Vector2(),asp:1},DEPTH+`uniform sampler2D t;uniform vec2 s;uniform float asp;void main(){vec2 d=(s-v)/20.,p=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.00584))));float k=0.,w=1.;for(int i=0;i<20;i++){vec2 q=(p-s)*vec2(asp,1.);float open=step(500.,Z(clamp(p,0.,1.)))*step(abs(p.x-.5),.5)*step(abs(p.y-.5),.5);k+=open*w*exp(-dot(q,q)*9.);w*=.965;p+=d;}gl_FragColor=vec4(vec3(k/14.),1.);}`);
  const shade=pass({tD:shot.depthTexture,uNF:new T.Vector2(),px:new T.Vector2(),f:new T.Vector2(),R:1},DEPTH+`uniform vec2 px,f;uniform float R;vec3 P(vec2 p){float z=Z(p);return vec3((p*2.-1.)*f*z,-z);}
    void main(){vec3 p=P(v);if(-p.z>90.){gl_FragColor=vec4(1.);return;}
      vec3 l=p-P(v-vec2(px.x,0.)),r=P(v+vec2(px.x,0.))-p,d=p-P(v-vec2(0.,px.y)),u=P(v+vec2(0.,px.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
      float a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),rad=min(R/(-p.z*f.y*2.),.22),s=0.;
      for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,g=a+float(i)*2.4;vec2 o=vec2(cos(g)*f.y/f.x,sin(g))*rad*k;vec3 q=P(v+o)-p;float e=dot(q,q);s+=max(0.,dot(q,n)-.012*-p.z*.12-.02)/(e+.02*R)*smoothstep(R*R*1.6,R*R*.5,e);}
      gl_FragColor=vec4(vec3(mix(clamp(1.-s*R*.16,0.,1.),1.,smoothstep(45.,90.,-p.z))),1.);}`);
  const soften=pass({t:null,tD:shot.depthTexture,uNF:new T.Vector2(),px:new T.Vector2()},DEPTH+`uniform sampler2D t;uniform vec2 px;void main(){float z=Z(v),s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=v+(vec2(float(x),float(y))+.5)*px;float k=max(.001,1.-abs(Z(q)-z)/(.06*z));s+=texture2D(t,q).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`);
  const final=pass({t:shot.texture,tA:a2.texture,tB:b1.texture,tC:c1.texture,tR:r1.texture,px:new T.Vector2(),k:new T.Vector4(),look:new T.Vector4(1,1,1,1),sunC:new T.Color('#ffb066')},`uniform sampler2D t,tA,tB,tC,tR;uniform vec2 px;uniform vec4 k,look;uniform vec3 sunC;
    void main(){vec3 m=texture2D(t,v).rgb,n=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25;
      vec3 c=clamp(m+clamp((m-n)*.45,-.07,.07),0.,1.);
      if(k.x>0.){float a=mix(1.,texture2D(tA,v).r,k.x);c*=mix(vec3(a),vec3(1.),dot(m,vec3(.3,.6,.1))*.35)*mix(vec3(1.08,.98,.95),vec3(1.),a);}
      vec3 g=texture2D(tB,v).rgb*.35+texture2D(tC,v).rgb*.5;c=1.-(1.-c)*(1.-min(g*k.y,1.));
      c=1.-(1.-c)*(1.-sunC*min(texture2D(tR,v).r*k.z,.8));
      /* film: a little more contrast, cool shadows and warm lights, stronger colours */
      float l=dot(c,vec3(.2126,.7152,.0722));vec3 s=c*c*(3.-2.*c);c=mix(c,s,mix(.16,.42,smoothstep(.05,.5,l))*look.x);
      c+=look.y*(vec3(-.012,.002,.02)*(1.-smoothstep(0.,.5,l))+vec3(.02,.006,-.018)*smoothstep(.45,1.,l));l=dot(c,vec3(.2126,.7152,.0722));float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,1.+look.z*.22*(1.-sat));
      vec2 q=v-.5;c*=1.-look.w*.42*smoothstep(.25,.85,dot(q,q)*1.7);
      c+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;gl_FragColor=vec4(c,1.);}`);
  const run=(m,to)=>{quad.material=m;gl.setRenderTarget(to);gl.render(scene,eye)},sv=new T.Vector3();
  function fit(){gl.getDrawingBufferSize(size);if(size.equals(old))return;old.copy(size);const w=size.x,h=size.y,s=(t,k)=>t.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0));shot.setSize(w,h);s(b1,4);s(b2,4);s(c1,12);s(c2,12);s(r1,4);s(a1,2);s(a2,2)}
  const P={level:best,mode:'auto',look:{contrast:1,tone:1,colour:1,edge:1,glow:1,rays:1,R:1.1},
    set(m){P.mode=m;P.level=m==='low'?0:m==='high'?3:best},
    /* one step less, false when there is nothing left to leave out */
    ease(last){if(P.mode==='high'||P.level<=(last?0:1))return false;P.level--;return true},
    /* sun: whether it stands in the sky, where the picture of the sky has it */
    draw(world,cam,sun){
      gl.info.autoReset=false;gl.info.reset();if(!P.level){gl.setRenderTarget(null);gl.render(world,cam);return}
      fit();const L=P.look,w=size.x,h=size.y,ty=Math.tan(cam.fov*Math.PI/360)/cam.zoom,nf=[cam.near,cam.far];
      gl.setRenderTarget(shot);gl.render(world,cam);for(const m of[bright,rays,shade,soften])m.uniforms.uNF.value.set(...nf);
      const ao=P.level>2;if(ao){shade.uniforms.px.value.set(2/w,2/h);shade.uniforms.f.value.set(ty*cam.aspect,ty);shade.uniforms.R.value=L.R;run(shade,a1);soften.uniforms.t.value=a1.texture;soften.uniforms.px.value.set(2/w,2/h);run(soften,a2)}
      bright.uniforms.t.value=shot.texture;bright.uniforms.px.value.set(1.5/w,1.5/h);run(bright,b1);const B=(a,b,k)=>{blur.uniforms.t.value=a.texture;blur.uniforms.d.value.set(k/w,0);run(blur,b);blur.uniforms.t.value=b.texture;blur.uniforms.d.value.set(0,k/h);run(blur,a)};B(b1,b2,4);
      blur.uniforms.t.value=b1.texture;blur.uniforms.d.value.set(6/w,6/h);run(blur,c1);B(c1,c2,12);B(c1,c2,12);
      let ray=0;if(sun&&L.rays&&P.level>1){const a=(.214-.5-turn.value)*6.28318;sv.set(Math.cos(a),.035,Math.sin(a)).normalize().transformDirection(cam.matrixWorldInverse);if(sv.z<-.15){const x=sv.x/-sv.z/(ty*cam.aspect)*.5+.5,y=sv.y/-sv.z/ty*.5+.5,off=Math.max(Math.abs(x-.5),Math.abs(y-.5));ray=Math.max(0,1-Math.max(0,off-.5)*2.2);if(ray>0){rays.uniforms.s.value.set(x,y);rays.uniforms.asp.value=cam.aspect;run(rays,r1);B(r1,b2,4)}}}
      const u=final.uniforms;u.px.value.set(1/w,1/h);u.k.value.set(ao?.95:0,L.glow,ray*L.rays*.34,0);u.look.value.set(L.contrast,L.tone,L.colour,L.edge);run(final,null)}};
  return P}
