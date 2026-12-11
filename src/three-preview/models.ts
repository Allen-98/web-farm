import * as THREE from 'three';
import {henHouse,signboard} from './art-market.ts';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {beam,box,crate,crown,custom,cylinder,group,nugget,oval,paint,prop,ring,wicker} from './art-builder.ts';
export {createFarmer,createChicken} from './art-actors.ts';
export {createCornField} from './art-crops.ts';

/** All props are ground-centred in game metres, with the front facing local +Z. */
export function createCoop(){
  const coop=prop('coop',henHouse);
  const plaque=signboard('母鸡舍',1.82,.68,'#386f68');
  plaque.position.set(0,2.07,1.55);coop.add(plaque);return coop;
}

export function createTrough(){
  return prop('feed-trough',p=>{
    for(const x of [-.46,.46])box(p,x,.15,0,.105,.30,.46,paint.oak);
    box(p,0,.265,0,1.28,.095,.59,0xac7d50);
    for(const s of [-1,1]){
      const side=box(p,0,.39,s*.275,1.31,.24,.065,paint.light);side.rotation.x=s*.21;
      box(p,s*.625,.385,0,.077,.25,.595,paint.oak);
    }
    for(let i=0;i<8;i++){const z=.15*Math.sin(i*2.1);nugget(p,(i-3.5)*.13,.32+Math.cos(i)*.02,z,.048,.028,.052,0xdcb967);}
  });
}
export function createBasket(filled=false){return prop('basket-'+filled,p=>{wicker(p,0,0,0,1.09,filled);});}
export function createCrate(){return prop('crate',p=>{crate(p,0,0,0,.92,.59,.75);});}
export function createEgg(){return prop('egg',p=>{oval(p,0,.141,0,.11,.15,.108,paint.egg);});}
export function createTree(variant=0){
  const id=((Math.floor(variant)%3)+3)%3;
  return prop('fruit-tree-'+id,p=>{
    beam(p,[0,.03,0],[.06,1.93,0],.143,0x805a3f);
    beam(p,[.02,.92,.01],[-.47,1.77,.18],.098,paint.oak);beam(p,[.03,1.13,0],[.58,1.98,-.10],.102,paint.oak);
    const parts=[
      [-.45,2.11,.13,.76,0x708a50],[.54,2.15,.01,.80,0x7e9558],
      [.01,2.72,-.12,.88,0x719256],[-.19,2.55,.36,.66,0x91a665],[.28,2.94,-.26,.56,0x87a365]
    ];
    parts.forEach(([x,y,z,s,c],i)=>{const o=crown(p,x,y,z,s,s*(.82+.09*id),s*.92,c);o.rotation.y=i*.9+id;});
    for(let k=0;k<14;k++){
      const a=k*2.399+id*.67,h=2.03+(k%4)*.22,r=(h>2.5?.76:.95);
      const x=Math.cos(a)*r,z=Math.sin(a)*r*.84;
      crown(p,x,h,z,.37,.34,.40,[0x62945a,0x72a455,0x87ae59,0x538957][k%4]);
      if(k%2===0){oval(p,x*1.21,h-.24,z*1.22,.127,.14,.126,0xe39055);oval(p,x*1.21+.14,h-.18,z*1.19,.11,.13,.10,0xcc6343);}
    }
  });
}
/** Run of fencing with centred endpoints along local X. */
export function createFence(length:number){
  const span=Math.max(.25,Math.round(length*100)/100),posts=Math.max(1,Math.round(span/1.8));
  return prop('fence-'+span,p=>{
    for(let i=0;i<=posts;i++){let x=-span/2+span*i/posts;box(p,x,.43,0,.135,.86,.14,paint.light);
      cylinder(p,x,.91,0,0,.121,.103,0xe7c58c,4).rotation.y=Math.PI/4;}
    for(const y of [.32,.64])box(p,0,y,0,span,.112,.081,0xc0935c);
  });
}
export function createCar(color=0xb76550){
  return prop('customer-car-'+color,p=>{
    box(p,0,.36,.07,1.37,.22,2.67,0x5b5348);
    custom(p,new RoundedBoxGeometry(1.51,.53,2.78,2,.21),color,0,.62,.04);
    box(p,0,.84,.85,1.44,.15,.91,color);box(p,0,.82,-1.05,1.41,.12,.57,color);
    const cabin=box(p,0,1.03,-.20,1.24,.47,1.36,0x5a7478);cabin.rotation.x=-.035;
    custom(p,new RoundedBoxGeometry(1.33,.20,1.37,2,.095),0xffe1a4,0,1.31,-.24);
    for(const side of [-1,1]){
      for(const z of [-.78,-.20,.410])box(p,side*.624,1.04,z,.044,.45,.063,color);
      box(p,side*.746,.674,-.03,.036,.055,2.38,0xffd6a0);
      for(const z of [-.87,.88]){
        const fender=oval(p,side*.704,.55,z,.111,.155,.403,color);fender.rotation.x=-.08;
        const wheel=cylinder(p,side*.728,.356,z,.306,.306,.163,0x49463e,14);wheel.rotation.z=Math.PI/2;
        const axle=cylinder(p,side*.823,.356,z,.154,.154,.04,0xd5c7ac,12);axle.rotation.z=Math.PI/2;
      }
      oval(p,side*.489,.68,1.438,.137,.115,.065,0xffefbd);
      box(p,side*.478,.658,-1.376,.22,.143,.045,0xb4523f);
    }
    box(p,0,.432,1.47,1.33,.10,.10,0xcbbda5);box(p,0,.63,1.451,.54,.13,.04,0x8a8173);
    for(let i=0;i<5;i++)box(p,(i-2)*.091,.63,1.479,.023,.114,.02,0xd2c6af);
  });
}

/** First-chapter harvester. The reel and axle bars turn while the simulation moves it. */
export function createHarvester(){
  const root=new THREE.Group();root.name='harvester';
  root.add(prop('harvester-frame',p=>{
    const green=0x6d8c6b,red=0xb5684d;
    box(p,0,.62,-.10,1.32,.31,2.04,paint.dark);
    box(p,0,.90,-.60,1.34,.48,.94,red);box(p,0,1.19,-.58,1.39,.096,.97,0xc38160);
    for(let i=0;i<6;i++)box(p,.68,.97,-.94+i*.126,.03,.20,.062,0x785744);
    box(p,0,.83,.35,1.35,.13,1.01,green);
    box(p,0,.98,.26,.54,.11,.50,0x685345);const back=box(p,0,1.18,.095,.53,.42,.095,0x705846);back.rotation.x=-.14;
    for(const s of [-1,1]){
      for(const z of [-.18,.70])box(p,s*.56,1.45,z,.065,1.16,.064,paint.oak);
      box(p,s*.59,.98,.30,.118,.28,.96,green);
      beam(p,[s*.57,.59,.70],[s*.69,.33,1.34],.065,0x695645,6);
    }
    box(p,0,2.05,.26,1.52,.105,1.20,red);
    box(p,0,2.112,.26,1.38,.043,1.10,0xcf8a60);
    beam(p,[0,.96,.55],[0,1.25,.51],.038,0x5c5547);
    const steering=ring(p,0,1.26,.51,.14,.024,0x4e5046);steering.rotation.x=.93;
    cylinder(p,-.46,1.43,-.72,.047,.047,.45,0x655a4d);cylinder(p,-.46,1.68,-.72,.067,.067,.048,paint.dark);
    box(p,0,.25,1.36,2.22,.10,.55,0xbc955c);
    for(let i=0;i<11;i++){
      const tooth=cylinder(p,(i-5)*.202,.23,1.71,0,.072,.31,paint.light,4);
      tooth.rotation.x=Math.PI/2;
    }
    for(const s of [-1,1]){
      const side=box(p,s*1.09,.39,1.40,.085,.31,.64,red);side.rotation.x=-.08;
      oval(p,s*.46,.83,.876,.093,.088,.045,0xffde91);
    }
  }));
  const wheels:THREE.Group[]=[];
  for(const s of [-1,1])for(const end of [-1,1]){
    const r=end===1?.427:.33;
    const axis=group(root,s*.72,r,end===1?.49:-.76);wheels.push(axis);
    axis.add(prop('harvester-wheel-'+end,p=>{
      const tire=cylinder(p,0,0,0,r,r,.22,0x4e4a3e,14);tire.rotation.z=Math.PI/2;
      for(const side of [-1,1]){
        const hub=cylinder(p,side*.115,0,0,r*.53,r*.53,.04,paint.light,12);hub.rotation.z=Math.PI/2;
        for(let k=0;k<5;k++){const a=k*2*Math.PI/5;nugget(p,side*.147,Math.sin(a)*r*.34,Math.cos(a)*r*.34,.014,.026,.026,0x976746);}
      }
      for(let i=0;i<10;i++){const a=i*2*Math.PI/10;const tread=box(p,0,Math.cos(a)*r*.97,Math.sin(a)*r*.97,.22,.055,.105,0x5e584a);tread.rotation.x=a;}
    }));
  }
  const reel=group(root,0,.476,1.40);
  reel.add(prop('harvester-reel',p=>{
    beam(p,[-1.05,0,0],[1.05,0,0],.043,0x6c5d47,8);
    for(let k=0;k<4;k++){const a=k*Math.PI/2,y=Math.cos(a)*.19,z=Math.sin(a)*.19;
      beam(p,[-1.02,y,z],[1.02,y,z],.032,0xc29e5c,6);
      for(const x of [-.93,0,.93])beam(p,[x,0,0],[x,y,z],.023,paint.oak,5);
    }
  }));
  return {root,update(time:number,moving:boolean){
    if(!moving)return;
    reel.rotation.x=-time*6.9;for(const wheel of wheels)wheel.rotation.x=time*4.1;
  }};
}
