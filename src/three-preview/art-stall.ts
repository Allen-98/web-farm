import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {box,crate,cylinder,oval,paint,prop} from './art-builder.ts';
import {marketBraces,marketCanopy,marketFixtures,signboard} from './art-market.ts';

export function createStall(kind:'car'|'walk', material:THREE.MeshStandardMaterial, initiallyOpen:boolean,title='鲜蛋铺',product:'egg'|'gift'|'cake'|'milk'='egg'){
  const root=new THREE.Group(), assembling=new THREE.Group(), walk=kind==='walk';
  root.name='stall-'+kind;
  const posts=[-1,1].map(side=>prop('stall-posts-'+side,p=>{
    for(const z of [-.55,.52]){
      box(p,side*2.02,1.18,z,.13,2.35,.13,paint.oak);
      box(p,side*2.02,.18,z,.19,.34,.19,paint.dark);
    }
  }));
  const braces=prop('stall-braces',marketBraces);
  const counter=prop('stall-counter-'+kind+product,p=>{
    const trim=walk?0xbe865e:0x5c8d7d;
    box(p,0,.98,0,4.32,.16,1.23,paint.light);
    for(let i=0;i<18;i++)box(p,-2.01+i*.237,.52,.61,.225,.78,.074,i%3===0?0x829b83:trim);
    for(const y of [.16,.92])box(p,0,y,.65,4.32,.095,.098,paint.oak);
    box(p,0,.55,.676,1.1,.48,.056,paint.oak);box(p,0,.55,.710,1.01,.397,.025,paint.pine);
    if(product==='egg')for(let i=-1;i<=1;i++)oval(p,i*.203,.54,.729,.078,.119,.017,paint.cream);
    else if(product==='gift'){box(p,0,.54,.729,.35,.21,.03,0xffcd77);box(p,0,.54,.752,.055,.25,.015,paint.cream);}
    else if(product==='cake'){box(p,0,.51,.74,.35,.13,.03,0xe7ac77);box(p,0,.596,.74,.35,.05,.03,paint.cream);}
    else {box(p,0,.54,.74,.18,.23,.03,paint.cream);box(p,0,.68,.74,.12,.055,.03,0x89b7c4);}
  });
  const stripe={gift:0x899747,cake:0xcd8951,milk:0x598c9d,egg:walk?0xc7664c:0x318681}[product];
  const canopyKey=kind+(product==='egg'?'':'-'+product);
  const cloth=prop('stall-canopy-'+canopyKey,p=>marketCanopy(p,walk,stripe));
  const fixtures=prop('stall-fixtures',p=>{
    for(let i=0;i<3;i++)crate(p,(i-1)*1.06,1.06,.07,.93,.19,.72);
    marketFixtures(p);
  });
  const parts=[...posts,braces,counter,cloth,fixtures];
  const body=new THREE.Mesh(mergeGeometries(parts.map(m=>m.geometry)),material);
  body.castShadow=body.receiveShadow=true;
  for(const part of parts){part.material=material;assembling.add(part);}
  const roll=prop('stall-canvas-roll-'+canopyKey,p=>{
    for(let i=0;i<9;i++)cylinder(p,(i-4)*.51,0,0,.14,.14,.51,i%2?0xffebb5:stripe,12).rotation.z=Math.PI/2;
  });
  assembling.add(roll);
  const sign=signboard(title,1.50,.53,'#365c57');
  root.add(body,assembling,sign);
  const duration=1.45;
  let open=initiallyOpen,age=duration;
  function finish(){
    body.visible=sign.visible=true;assembling.visible=false;
    sign.position.set(.30,2.45,.971);sign.rotation.set(0,0,0);sign.scale.setScalar(1);
  }
  root.visible=open;finish();
  function update(enabled:boolean,dt:number,reduced:boolean){
    if(enabled!==open){open=enabled;root.visible=open;age=0;}
    if(!enabled)return 0;
    if(age>=duration)return 1;
    age=Math.min(duration,age+dt*(reduced?3:1));
    if(age===duration){finish();return 1;}
    const phase=(a:number,b:number)=>THREE.MathUtils.smootherstep(age,a,b);
    assembling.visible=true;body.visible=false;
    posts.forEach((post,i)=>{
      const t=phase(.015+i*.10,.46+i*.08);
      const angle=(i?1:-1)*(1-t)*(reduced?0:1.22);
      post.visible=t>0;post.rotation.z=angle;post.scale.y=.2+.8*t;
      const x=i?2.02:-2.02;
      post.position.set(x-x*Math.cos(angle),-x*Math.sin(angle),0);
    });
    const frame=phase(.30,.64);braces.visible=frame>0;braces.scale.y=frame;
    const desk=phase(.25,.71);counter.visible=desk>0;counter.scale.y=desk;counter.position.z=(1-desk)*-.20;
    const cover=phase(.58,1.18);cloth.visible=cover>0;
    cloth.scale.set(1,.08+.92*cover,.025+.975*cover);
    cloth.position.set(0,2.45*(1-cloth.scale.y),-.94*(1-cloth.scale.z));
    roll.visible=age>.53 && cover<1;roll.position.set(0,2.47+.38*Math.sin(Math.PI*cover),-.94+1.87*cover);
    const rollSize=phase(.53,.65)*(1-cover);roll.scale.set(1,rollSize,rollSize);roll.rotation.x=cover*8;
    const fixturesIn=phase(.70,1.06);fixtures.visible=fixturesIn>0;fixtures.scale.y=fixturesIn;
    const hanging=phase(1.02,1.45);sign.visible=hanging>0;
    sign.position.set(.30,2.45+.20*(1-hanging),.971);
    sign.scale.setScalar(hanging);sign.rotation.z=reduced?0:.17*Math.sin(hanging*Math.PI*2)*(1-hanging);
    return age/duration;
  }
  return {root,update,hitMeshes:()=>body.visible?[body,sign]:[...parts,sign].filter(m=>m.visible),
    dispose(){body.geometry.dispose();sign.material.map?.dispose();sign.material.dispose();sign.geometry.dispose();}};
}
