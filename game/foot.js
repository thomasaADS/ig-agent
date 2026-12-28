/* The soldiers: four models with the same skeleton, moved by one set of movements (assets/moves.json). The legs go where the
   soldier walks, the body looks where they aim, and the weapon lies in both hands. */
import * as T from 'three';
export const SOLDIERS=['ranger','sniper','heavy','medic'];
const Q=Math.PI/2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),UP=new T.Vector3(0,1,0),SIDE=new T.Vector3(1,0,0);
const LEGS=/Hips|Leg|Foot|Toe/,FEET=[['LeftFoot',.1],['RightFoot',.1],['LeftToeBase',.03],['RightToeBase',.03],['LeftLeg',.07],['RightLeg',.07],['Hips',.13],['Spine02',.13]],TALL={ranger:1.82,sniper:1.8,heavy:1.94,medic:1.74};
export function makeSoldiers({load,curved,build,box,cyl,metal,paint}){
  let moves=null;const kit={},wait={};
  const get=id=>wait[id]??=(async()=>{for(let go=0;;go++)try{moves??=await(await fetch('assets/moves.json')).json();const g=await load(id);let mesh;g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o});mesh.material.roughness=.86;mesh.material.metalness=id==='heavy'?.35:0;if(mesh.material.map)mesh.material.map.anisotropy=8;
      kit[id]={scene:g.scene,mesh,tall:TALL[id]};return}catch(e){if(go===2){delete wait[id];throw e}await new Promise(r=>setTimeout(r,500))}})();
  /* ---------- weapons, muzzle towards -z, the grip in the middle ---------- */
  const D='#1c2023',G='#31373a',W='#6b5a40',tube=(r,l,c,x,y,z)=>[cyl(r,r,l,10),c,[x,y,z],[Q,0,0]],arms={},parts={
    ranger:[[box(.055,.09,.42),G,[0,0,-.1]],[box(.045,.055,.3),W,[0,.005,-.42]],tube(.013,.3,D,0,.012,-.68),tube(.022,.09,D,0,.012,-.83),[box(.045,.1,.24),D,[0,-.02,.2]],[box(.04,.15,.05),D,[0,-.1,.03],[.3,0,0]],[box(.035,.19,.07),D,[0,-.13,-.16],[-.2,0,0]],[box(.03,.05,.12),D,[0,.075,-.1]],[box(.02,.02,.3),D,[0,.052,-.25]]],
    medic:[[box(.055,.09,.32),'#d6dcd8',[0,0,-.06]],[box(.05,.05,.2),'#1e6a6a',[0,0,-.3]],tube(.018,.16,D,0,.01,-.46),[box(.035,.2,.05),D,[0,-.14,-.12]],[box(.04,.14,.05),D,[0,-.1,.06],[.3,0,0]],[box(.03,.07,.2),D,[0,-.02,.2]],[box(.03,.05,.08),D,[0,.07,-.08]]],
    heavy:[[box(.09,.13,.5),G,[0,0,-.1]],tube(.03,.55,D,0,.02,-.6),tube(.045,.3,G,0,.02,-.5),tube(.036,.1,D,0,.02,-.9),[box(.16,.17,.16),'#4b4a32',[-.03,-.14,-.14]],[box(.06,.13,.26),D,[0,-.02,.26]],[box(.045,.15,.06),D,[0,-.13,.08],[.3,0,0]],[box(.03,.06,.2),D,[0,.1,-.1]],[box(.02,.2,.02),D,[.06,-.12,-.72],[0,0,.3]],[box(.02,.2,.02),D,[-.06,-.12,-.72],[0,0,-.3]]],
    sniper:[[box(.05,.085,.5),'#5b5a44',[0,0,-.1]],tube(.015,.75,D,0,.014,-.7),[box(.04,.05,.14),D,[0,.014,-1.1]],tube(.03,.3,D,0,.105,-.1),tube(.042,.07,D,0,.105,-.27),tube(.038,.06,D,0,.105,.06),[box(.04,.12,.3),'#5b5a44',[0,-.03,.25]],[box(.04,.14,.05),D,[0,-.1,.06],[.3,0,0]],[box(.03,.1,.09),D,[0,-.08,-.12]],[box(.012,.2,.012),D,[.05,-.11,-.5],[0,0,.3]],[box(.012,.2,.012),D,[-.05,-.11,-.5],[0,0,-.3]]],
    tube:[tube(.075,1.05,'#4e5a3c',0,.06,-.15),tube(.095,.14,D,0,.06,-.7),tube(.1,.14,D,0,.06,.4),[box(.045,.15,.06),D,[0,-.07,.04],[.3,0,0]],[box(.045,.14,.05),D,[0,-.07,-.28]],[box(.04,.1,.12),D,[-.09,.12,-.15]]],
    energy:[[box(.1,.13,.5),'#2c3946',[0,0,-.1]],tube(.05,.4,'#8fa3ad',0,.02,-.5),...[0,1,2].map(i=>[new T.TorusGeometry(.075,.018,8,18),'#7ff3ff',[0,.02,-.38-i*.12]]),[box(.045,.15,.05),D,[0,-.12,.06],[.3,0,0]],[box(.05,.1,.22),D,[0,-.02,.24]]]};
  const MUZZLE={ranger:.88,medic:.55,heavy:.96,sniper:1.18,tube:.78,energy:.72},gunG=k=>arms[k]??=build(parts[k]);
  const gunOf=(car,arm)=>arm==='sniper'?'sniper':arm==='minigun'?'heavy':arm==='shotgun'?'medic':['missile','swarm','shell'].includes(arm)?'tube':['laser','plasma','shock','flame','frost'].includes(arm)?'energy':parts[car]?car:'ranger';

  const A=new T.Quaternion(),B=new T.Quaternion(),C=new T.Quaternion(),D1=new T.Quaternion(),E1=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3(),FWD=new T.Vector3(0,0,-1);
  const sample=(m,key,t,out)=>{const a=m.T[key];if(!a)return false;const n=a.length/4,x=clamp(t*20,0,n-1),i=Math.min(n-2,x|0),k=x-i;if(n<2){out.fromArray(a);return true}out.fromArray(a,i*4);return out.slerp(C.fromArray(a,i*4+4),k)};
  const loop=(m,t)=>((t%m.len)+m.len)%m.len,STAND={hip:0,legL:[0,0],legR:[0,0],back:0,arms:0,head:0};
  /* angles on top of the movements. hip: the whole body leans forward, back: the chest comes up again, leg: thigh and shin */
  const POSES={kneel:{hip:.12,legL:[-1.25,1.3],legR:[.12,1.5],back:0,arms:-.1,head:0},squat:{hip:.42,legL:[-.95,1.05],legR:[-.95,1.05],back:-.16,arms:-.22,head:-.2},
    prone:{hip:1.5,legL:[.05,.1],legR:[-.4,.1],back:-.32,arms:-1.12,head:-.75},slide:{hip:-.75,legL:[-.95,.25],legR:[-.7,1.75],back:.3,arms:.45,head:.35},climb:{hip:.1,legL:[-.75,1.2],legR:[-.1,.7],back:0,arms:-.1,head:0}};
  /* two cloth colours and the dark spots */
  const CAMO={ranger:['#6b6a48','#8d8058','#3a3a2a'],sniper:['#a58c62','#7f6a45','#54452f'],heavy:['#4c5046','#33372f','#22241f'],medic:['#5b6a62','#7f8a7c','#2f3a36']};
  function soldier(id){
    const K=kit[id]||kit.ranger,G=new T.Group(),map=new Map(),root=K.scene.clone(true);let mesh;{const a=[],b=[];K.scene.traverse(o=>a.push(o));root.traverse(o=>b.push(o));a.forEach((o,i)=>map.set(o,b[i]));mesh=map.get(K.mesh)}
    /* a thin light in the colour of the team around the edge */
    const tint={value:new T.Color(0,0,0)},mat=curved(K.mesh.material.clone(),{key:'soldier',more:s=>{s.uniforms.uTeam=tint;const [c1,c2,c3]=(CAMO[id]||CAMO.ranger).map(k=>{const c=new T.Color(k);return`vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`});
      s.vertexShader='varying vec3 vBind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBind=position;');
      /* the cloth, everything grey or pale, gets a pattern, folds and dirt from the boots up. An armband shows the team */
      s.fragmentShader='uniform vec3 uTeam;varying vec3 vBind;\n'+s.fragmentShader.replace('#include <lights_physical_fragment>',`{vec3 b=vBind;float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),cloth=(1.-smoothstep(.3,.5,(hi-lo)/max(hi,.02)))*smoothstep(.035,.16,hi);
      vec2 p=vec2(b.x*7.+b.z*5.,b.y*8.-b.z*4.);float n1=vn(p+3.)*.65+vn(p*2.7)*.35,n2=vn(p*1.3+19.)*.6+vn(p*3.4+7.)*.4,weave=vn(b.xy*vec2(190.,190.)+b.z*90.);vec3 ca=mix(${c1},${c2},smoothstep(.47,.53,n1));ca=mix(ca,${c3},smoothstep(.57,.62,n2));
      diffuseColor.rgb=mix(diffuseColor.rgb,ca*(.45+1.5*sqrt(hi))*(.82+.36*weave),cloth*.88);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.13,.075),(1.-smoothstep(-1.,-.45,b.y))*(.35+.5*n1));diffuseColor.rgb*=.86+.2*n2;roughnessFactor=mix(roughnessFactor,.94,cloth);
      float on=step(.001,uTeam.r+uTeam.g+uTeam.b),band=on*smoothstep(.325,.33,abs(b.x))*(1.-smoothstep(.385,.39,abs(b.x)))*step(.1,b.y);diffuseColor.rgb=mix(diffuseColor.rgb,uTeam*2.6*(.8+.3*weave),band);totalEmissiveRadiance+=uTeam*band*.5;}
      totalEmissiveRadiance+=uTeam*.42*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.2);\n#include <lights_physical_fragment>`)}});
    mesh.material=mat;mesh.bind(new T.Skeleton(K.mesh.skeleton.bones.map(b=>map.get(b)),K.mesh.skeleton.boneInverses),K.mesh.bindMatrix);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
    const turn=new T.Group();turn.rotation.y=Math.PI;turn.add(root);G.add(turn);const bones={};mesh.skeleton.bones.forEach(b=>bones[b.name]=b);
    const names=Object.keys(bones).filter(n=>moves.run.T[n+'.q']),hip0=bones.Hips.position.clone(),legs0=moves.idle.T['Hips.p'],hipY=legs0[1]||1;
    const gun=new T.Mesh(gunG(id),metal);gun.castShadow=true;gun.frustumCulled=false;G.add(gun);const flash=new T.Object3D();gun.add(flash);
    /* turns a bone about a direction of the whole figure and not of the bone */
    const above=b=>{D1.identity();for(let p=b.parent;p&&p!==turn;p=p.parent)D1.premultiply(p.quaternion);return D1},bend=(b,ang,axis=SIDE)=>{if(!b||Math.abs(ang)<.004)return;above(b);E1.copy(D1).invert().multiply(C.setFromAxisAngle(axis,ang)).multiply(D1);b.quaternion.premultiply(E1)};
    const V={G,mat,mesh,gun,flash,gunK:'',id,tint,kick:0,leg:0,step:0,w:{move:0,run:0,fall:0,air:0},p:structuredClone(STAND),rel:0,t:Math.random()*4,fallT:0,
      hold(k){if(V.gunK===k)return;V.gunK=k;gun.geometry=gunG(k);flash.position.set(0,.015,-MUZZLE[k])},
      /* f: speed v, direction of walking l, looks towards a, up p, dead, down, boost, floor, low (1 crouching, 2 lying), slide1 */
      pose(f,dt,firing){
        const W=V.w,to=(k,v,s)=>{W[k]+=(v-W[k])*(1-Math.exp(-s*dt))},dead=f.dead>0,v=f.v||0,low=f.down>0?2:f.low|0,flat=low===2;V.t+=dt;to('move',dead?0:clamp(v/(low?1.6:3.2),0,1),12);to('run',f.boost&&v>6.5&&!low?1:0,8);to('air',!f.floor&&!dead?1:0,10);
        const lying=dead&&V.p.hip<1;V.dying=dead?V.dying??lying:undefined;const drop=!!V.dying;W.fall=drop?Math.min(1,W.fall+dt*8):dead||f.dead===undefined?0:Math.max(0,W.fall-dt*20);V.fallT=drop?Math.min(3.45,(V.fallT||.5)+dt*2.6):0;
        const P=dead&&!drop?POSES.prone:dead?STAND:flat?POSES.prone:f.slide1>0?POSES.slide:low?(v>.8?POSES.squat:POSES.kneel):!f.floor?POSES.climb:STAND,q=V.p,s=1-Math.exp(-(flat?7:12)*dt);for(const k of['hip','back','arms','head'])q[k]+=(P[k]-q[k])*s;for(const k of['legL','legR'])for(const i of[0,1])q[k][i]+=(P[k][i]-q[k][i])*s;
        let rel=v>.6?((f.l-f.a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI:0,back=1;if(Math.abs(rel)>1.75){rel-=Math.sign(rel)*Math.PI;back=-1}rel=flat||f.slide1>0?0:clamp(rel,-1.3,1.3)*W.move*(1-W.fall);V.rel+=(rel-V.rel)*(1-Math.exp(-11*dt));
        const run=moves.run,sp=moves.sprint,idle=moves.idle,fall=moves.fall,bent=clamp(Math.abs(q.hip)/1.2,0,1),pace=W.move*(flat?.32:low?.62:1)*(f.slide1>0?0:1)*(1-W.air*.7);V.leg+=dt*back*(v/(W.run>.5?8.6:low?3.4:5.6));V.foot=Math.floor(V.leg*2);const tr=loop(run,V.leg*run.len),ts=loop(sp,V.leg*sp.len);
        for(const n of names){const b=bones[n],k=n+'.q',leg=LEGS.test(n);
          if(leg){sample(idle,k,flat?0:loop(idle,V.t),A);if(pace>.01&&sample(run,k,tr,B)){if(W.run>.01&&sample(sp,k,ts,b.quaternion))B.slerp(b.quaternion,W.run);A.slerp(B,pace)}}
          else{sample(run,k,W.move>.3&&!low?tr:0,A);if(W.run>.01&&sample(sp,k,ts,B))A.slerp(B,W.run*(firing?.2:1))}
          if(W.fall>.001&&sample(fall,k,V.fallT,B))A.slerp(B,W.fall);b.quaternion.copy(A)}
        const hp=(m,t)=>{const a=m.T['Hips.p'];if(!a)return hipY;const i=clamp(Math.round(t*20),0,a.length/3-1);return a[i*3+1]};let y=hp(idle,loop(idle,V.t));y+=(hp(run,tr)-y)*pace*(1-W.run);y+=(hp(fall,V.fallT)-y)*W.fall;bones.Hips.position.set(hip0.x,hip0.y*y/hipY,hip0.z);
        /* the legs turn towards the way, the body back to where they look */
        turn.rotation.y=Math.PI+V.rel;const k=1-W.fall,low1=Math.abs(q.hip)+Math.abs(q.legL[0])+Math.abs(q.legR[1])>.05;
        if(low1){bend(bones.Hips,q.hip*k);bend(bones.LeftUpLeg,(q.legL[0]-q.hip*(flat?0:1))*k);bend(bones.RightUpLeg,(q.legR[0]-q.hip*(flat?0:1))*k);bend(bones.LeftLeg,q.legL[1]*k);bend(bones.RightLeg,q.legR[1]*k);if(!flat&&!(f.slide1>0)){bend(bones.LeftFoot,-(q.legL[0]+q.legL[1])*k);bend(bones.RightFoot,-(q.legR[0]+q.legR[1]*.45)*k)}else if(flat){bend(bones.LeftFoot,1*k);bend(bones.RightFoot,1*k)}bend(bones.Spine02||bones.Spine,q.back*k)}
        if(W.fall<.9){bend(bones.Spine,-V.rel*k,UP);bend(bones.Spine,-clamp(f.p||0,-.9,.9)*k*(1-W.run*(firing?0:.8))*(flat?.25:1))}
        if(low1){bend(bones.LeftArm,q.arms*k);bend(bones.RightArm,q.arms*k);bend(bones.neck||bones.Head,q.head*k)}
        root.updateMatrixWorld(true);
        /* whatever is lowest rests on the ground */
        if(low1&&W.fall<.5&&W.air<.5){let m=1e9;const gy=G.getWorldPosition(va).y;for(const [n,h] of FEET){const b=bones[n];if(b)m=Math.min(m,b.getWorldPosition(vb).y-gy-h)}const up=m*Math.min(1,bent+.9);turn.position.y-=up}else turn.position.y*=.7;
        G.updateMatrixWorld(true);
        /* the weapon: in the right hand, pointing to where they look */
        const R=bones.RightHand,L=bones.LeftHand;G.worldToLocal(R.getWorldPosition(va));G.worldToLocal(L.getWorldPosition(vb));gun.position.copy(va);gun.position.y+=.05;vb.sub(va);
        if(W.run>.5&&!firing||f.slide1>0){gun.quaternion.setFromUnitVectors(FWD,vb.normalize())}else gun.rotation.set(clamp(f.p||0,-.9,.9),0,0);if(V.kick>0){V.kick=Math.max(0,V.kick-dt*9);gun.position.z+=V.kick*.05}
        gun.visible=!dead&&!(f.down>0);gun.updateMatrixWorld(true)},
      free(){G.removeFromParent();mat.dispose();mesh.skeleton.dispose()}};V.hold(gunOf(id,''));return V}
  return{get,soldier,gunOf,kit}}
