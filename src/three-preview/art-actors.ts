import * as THREE from 'three';
import type {Inventory} from '../domain/contracts.ts';
import {beam,box,cylinder,group,oval,paint,prop,wicker} from './art-builder.ts';
import {createCarriedGoods} from './art-cargo.ts';

export function createFarmer(role='player'){
  const root=new THREE.Group(),body=group(root,0,0,0);
  const customer=role.startsWith('customer'),clerk=role.includes('clerk')||role.endsWith('_counter');
  const harvest=role.includes('harvest')||role==='wheat_farmer';
  const courier=role.endsWith('_courier'),baker=role==='baker',cashier=role==='cashier';
  const hero=role==='player';
  const kind=hero?'owner':baker?'baker':cashier?'cashier':courier?role:customer?'customer':clerk?'clerk':harvest?'harvest':'farmer';
  const shirt=hero?0xffdc8c:baker?0xd5b89a:cashier?0x718e89:courier?(role==='cake_courier'?0xba8982:role==='gift_courier'?0x829a70:0x7fa1aa):customer?0xa77573:clerk?0x7c9ea3:harvest?0xb7784d:0xd7874f;
  const trousers=hero?0x294e70:baker?0xf0dfbe:cashier?0x454f55:customer?0x6c625d:0x3e6f76;
  body.add(prop('body-'+kind,p=>{
    const jacket=cylinder(p,0,.70,0,.204,.226,.46,shirt);jacket.scale.z*=.77;
    box(p,0,.59,.151,.291,.31,.044,trousers);
    if(!customer){
      for(const s of [-1,1]){
        beam(p,[s*.135,.885,.078],[s*.097,.663,.161],.020,paint.light);
        oval(p,s*.096,.666,.169,.018,.018,.014,0xe3b362);
      }
      box(p,0,.63,.181,.135,.088,.028,0x59878b);
      const scarf=oval(p,0,.914,.032,.166,.062,.145,hero?0x2c8490:0xb74d36);scarf.rotation.z=.14;
      const knot=oval(p,.105,.849,.134,.055,.09,.039,hero?0x2797a2:0xd35e42);knot.rotation.z=-.36;
      // Rear shelf and shoulder harness physically support the full-height stack.
      wicker(p,.155,.465,-.347,.70,false);
      for(const s of [-1,1]){
        beam(p,[s*.129,.876,-.045],[.155+s*.197,.786,-.347],.028,0x95683f,6);
        box(p,.155+s*.185,.801,-.357,.051,.052,.31,paint.oak);
      }
      box(p,.155,.804,-.357,.575,.034,.245,paint.light);
    }
    oval(p,0,1.075,.012,.199,.215,.183,0xe8b284);
    oval(p,0,1.170,-.050,.188,.125,.152,customer?0x674536:0x67503c);
    for(const s of [-1,1]){
      oval(p,s*.190,1.070,.002,.043,.054,.040,0xd4a177);
      oval(p,s*.083,1.104,.173,.022,.028,.017,0x41342c);
    }
    oval(p,0,1.053,.190,.044,.047,.047,0xcd9267);
    oval(p,0,1.009,.182,.040,.009,.009,0x9d6d50);
    if(hero){
      // A sloping red cap, short peak and side ponytail read from both camera directions.
      const cap=group(p,0,1.25,-.012);cap.rotation.z=-.12;
      oval(cap,0,.042,0,.248,.169,.219,0xbc3b3d);
      oval(cap,0,-.006,.154,.224,.032,.177,0x932e36);
      oval(cap,-.024,.173,-.018,.043,.028,.045,0xdd654d);
      for(const side of [-1,1])beam(cap,[side*.035,.181,.012],[side*.164,.118,.110],.009,0xdd6a58,5);
      oval(cap,-.113,.07,.172,.055,.050,.019,0xffcc66);
      beam(cap,[-.12,.045,.194],[-.10,.090,.194],.009,0x57794d,5);
      oval(p,-.10,1.20,.148,.102,.064,.054,0x53382e).rotation.z=-.36;
      oval(p,.174,1.125,-.108,.087,.10,.095,0x54382e);
      oval(p,.213,1.069,-.142,.06,.060,.065,0x35978b);
      oval(p,.257,.996,-.154,.077,.104,.076,0x633d30).rotation.z=.32;
      box(p,0,.644,.182,.157,.094,.034,0x446987);
      box(p,0,.681,.206,.153,.015,.014,0xffd582);
      const tail=oval(p,-.197,.89,-.103,.074,.028,.163,0x2b95a1);tail.rotation.y=.62;
      const ribbon=oval(p,-.224,.882,-.115,.053,.035,.12,0x55aaa5);ribbon.rotation.y=1.0;
    }else if(baker){
      cylinder(p,0,1.278,-.016,.181,.18,.13,0xe1d5bb,12);
      for(let i=0;i<5;i++)oval(p,.108*Math.cos(i*1.257),1.37,-.016+.09*Math.sin(i*1.257),.123,.105,.115,0xfff0d1);
      box(p,0,.62,.176,.232,.176,.033,0xf1e1c1);
    }else if(courier||cashier){
      const color=cashier?0x394f5e:role==='cake_courier'?0xae7a66:role==='gift_courier'?0x71855a:0x597e88;
      cylinder(p,0,1.262,-.015,.193,.195,.103,color,12);
      oval(p,0,1.315,-.015,.211,.067,.195,color);
      oval(p,0,1.218,.115,.184,.023,.130,0x54635b);
      if(cashier)box(p,0,1.264,.179,.072,.048,.015,0xe5c671);
    }else if(!customer){
      const hat=group(p,0,1.245,-.033);hat.rotation.x=-.31;
      const hatColour=clerk?0x5b858a:0xf0c57e;
      const brim=cylinder(hat,0,0,0,.337,.348,.048,hatColour,18);brim.scale.z*=.80;
      cylinder(hat,0,.085,0,.144,.185,.166,clerk?0x6f9698:0xe6bc7a,18);
      cylinder(hat,0,.046,0,.179,.187,.051,clerk?0x43636c:0x9e563e,18);
    }
  }));
  const legs:THREE.Group[]=[],arms:THREE.Group[]=[];
  for(const s of [-1,1]){
    const leg=group(root,s*.105,.53,0);leg.add(prop('legging-'+trousers,p=>{
      box(p,0,-.194,0,.142,.383,.149,trousers);oval(p,0,-.456,.040,.099,.075,.144,0x634c3f);
    }));legs.push(leg);
    const arm=group(body,s*.205,.861,0);arm.add(prop('sleeve-'+kind,p=>{
      oval(p,0,-.069,0,.089,.125,.097,shirt);beam(p,[0,-.13,0],[0,-.294,.037],.050,0xd5a67b);
      oval(p,0,-.322,.049,.058,.068,.058,0xd6a57b);
    }));arms.push(arm);
  }
  const cargo=customer?undefined:createCarriedGoods(body,role==='cashier');
  root.name=hero?'farmer':customer?'customer':'worker-'+role;root.userData.isPlayer=hero;root.scale.setScalar(hero?1.46:customer?1.09:1.36);
  if(hero){
    const marker=prop('owner-footmark',p=>{
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3;
        for(let j=0;j<8;j++){
          const f=a+j*.20,g=f+.20;
          beam(p,[.49*Math.cos(f),.017,.49*Math.sin(f)],[.49*Math.cos(g),.017,.49*Math.sin(g)],.023,0xffe9aa,5);
        }
      }
    });
    marker.castShadow=false;marker.position.y=.012;root.add(marker);
  }
  let lastSwing=NaN;
  return {root,
    pickup:cargo?.pickup,
    stackTop:()=>Math.max(1.45,cargo?.top()??0)*root.scale.y+.04,
    dispose:()=>cargo?.dispose(),
    update(time:number,moving:boolean,items?:Readonly<Inventory['items']>,cash=0,dt=0){
    const swing=moving?Math.sin(time*9.7):0;
    if(swing!==lastSwing){
      legs[0].rotation.x=swing*.52;legs[1].rotation.x=-swing*.52;
      arms[0].rotation.x=-swing*.38;arms[1].rotation.x=swing*.38;lastSwing=swing;
    }
    body.position.y=moving?Math.abs(swing)*.030:Math.sin(time*2)*.005;
    if(cargo){cargo.pose(time,moving);cargo.update(items,cash,dt);}
  }};
}

export function createChicken(){
  const root=new THREE.Group(),body=group(root,0,0,0),neck=group(body,0,.33,.09);
  body.add(prop('hen-body',p=>{
    for(const s of [-1,1]){beam(p,[s*.086,.027,.036],[s*.087,.218,.046],.021,0xc89645);beam(p,[s*.087,.026,.040],[s*.087,.022,.145],.017,0xc89645);}
    oval(p,0,.290,0,.187,.183,.244,0xf5e7cb);
    for(const s of [-1,1]){const wing=oval(p,s*.160,.306,-.023,.054,.106,.143,0xdecbab);wing.rotation.x=.32;}
    for(let i=-1;i<=1;i++){const feather=oval(p,i*.052,.376,-.202,.047,.161,.066,i===0?0xb97f4e:0x9a704d);feather.rotation.x=-.54;}
  }));
  neck.add(prop('hen-head',p=>{
    oval(p,0,.155,.051,.133,.155,.137,0xffeed0);
    for(let i=0;i<3;i++)oval(p,0,.296,.005+i*.047,.044,.067-i*.007,.040,0xb74736);
    oval(p,0,.087,.152,.040,.061,.044,0xbc523c);
    const beak=cylinder(p,0,.167,.188,0,.054,.124,0xe8a33a,5);beak.rotation.x=Math.PI/2;
    for(const s of [-1,1])oval(p,s*.104,.20,.119,.019,.020,.020,0x443b2e);
  }));
  root.name='hen';root.scale.setScalar(1.04);
  return {root,update(time:number,feeding=false){
    const phase=time*(feeding?5.6:2.3);
    const dip=feeding?Math.pow((1-Math.cos(phase))*.5,1.45):0;
    neck.rotation.x=dip*1.40+Math.sin(phase)*.037;
    neck.rotation.y=feeding?0:Math.sin(time*1.3)*.16;
    neck.position.set(0,.33-dip*.047,.09+dip*.078);
    body.rotation.x=dip*.135;body.rotation.z=Math.sin(phase)*(feeding?.035:.015);
  }};
}
