import * as THREE from 'three';
import {beam,box,crate,crown,cylinder,group,oval,paint,prop,ring,woodMaterial,baked} from './art-builder.ts';
import {signboard} from './art-market.ts';

export const colors={wood:0x956747,cream:0xffeac2,teal:0x45867e,red:0xb55d48,iron:0x586c6b};
export function mount<T extends THREE.Object3D>(parent:THREE.Object3D,m:T,x:number,y:number,z:number){m.position.set(x,y,z);parent.add(m);return m;}
export function nameplate(parent:THREE.Object3D,text:string,x:number,y:number,z:number,width:number,color='#385e53'){
  return mount(parent,signboard(text,width,width*.31,color),x,y,z);
}
export type DisplayItem='egg'|'gift'|'wheat'|'flour'|'cake'|'milk'|'cheese'|'corn'|'cash';
function merchandise(p:THREE.Group,item:DisplayItem){
  const {cream,teal}=colors;
  if(item==='gift'){
    box(p,0,.14,0,.46,.27,.34,0xd69645);box(p,0,.29,0,.49,.055,.37,0xf5bf69);
    box(p,0,.16,.175,.06,.31,.018,teal);box(p,0,.324,0,.06,.014,.37,teal);
    for(const x of [-.047,.047])oval(p,x,.35,0,.063,.039,.033,teal);
  }else if(item==='milk'){
    cylinder(p,0,.14,0,.105,.121,.26,cream,10);cylinder(p,0,.29,0,.076,.105,.06,cream,10);
    cylinder(p,0,.335,0,.081,.081,.046,0x4a8792,10);cylinder(p,0,.154,0,.118,.118,.062,0x7ba9af,10);
  }else if(item==='cheese'){
    cylinder(p,0,.095,0,.22,.23,.18,0xe8a530,12);cylinder(p,0,.192,0,.21,.21,.018,0xffda72,12);
    for(const [x,z] of [[-.07,.07],[.09,-.04],[.02,.13]])oval(p,x,.202,z,.030,.005,.027,0xcb9236);
  }else if(item==='cake'){
    cylinder(p,0,.055,0,.18,.16,.11,0xb7794e,10);cylinder(p,0,.135,0,.18,.18,.065,cream,10);
    for(let i=0;i<3;i++)oval(p,Math.sin(i*2.1)*.082,.195,Math.cos(i*2.1)*.082,.042,.05,.042,0xc7584d);
  }else if(item==='flour'){
    oval(p,0,.16,0,.18,.19,.13,0xe4d0a2);cylinder(p,0,.32,0,.062,.072,.07,0xb99268,8);
  }else if(item==='cash'){cylinder(p,0,.04,0,.15,.15,.07,0xe8b548,12);}
  else if(item==='egg'){oval(p,0,.14,0,.095,.14,.096,0xffefd0);}
  else if(item==='corn'){const cob=oval(p,0,.085,0,.20,.079,.072,0xffc13f);cob.rotation.y=.23;}
  else for(let i=-1;i<=1;i++){const stem=oval(p,i*.07,.13,0,.046,.14,.05,0xe7bb64);stem.rotation.z=i*.20;}
}
export function goodsStack(parent:THREE.Object3D,item:DisplayItem,x:number,y:number,z:number){
  const m=new THREE.InstancedMesh(baked('display-'+item,p=>merchandise(p,item)),woodMaterial,12);
  const matrix=new THREE.Matrix4();for(let i=0;i<12;i++)m.setMatrixAt(i,matrix.makeTranslation((i%3-1)*.38,Math.floor(i/6)*.24,(Math.floor(i/3)%2-.5)*.32));
  m.count=0;m.frustumCulled=false;m.receiveShadow=true;mount(parent,m,x,y,z);
  return (amount:number)=>{m.count=Math.min(12,amount);m.visible=m.count>0;};
}
export function workTable(){
  const p=prop('packing-table',g=>{
    for(const x of [-1.40,1.40])for(const z of [-.67,.67])box(g,x,.65,z,.15,1.30,.15,colors.wood);
    box(g,0,1.23,0,3.14,.19,1.66,0xd4a367);box(g,0,.57,0,2.98,.12,1.48,colors.wood);
    for(let i=0;i<4;i++){const carton=box(g,-.85,.70+i*.06,0,.94,.045,.59,0xd6a55e);carton.rotation.y=i*.048;}
    for(const x of [-1.3,-.62])box(g,x,1.57,-.42,.09,.58,.09,colors.teal);
    const roll=cylinder(g,-.96,1.72,-.43,.24,.24,.67,0xe5c99a,12);roll.rotation.z=Math.PI/2;
    crate(g,.67,1.33,-.15,.94,.27,.67);
    for(const x of [-1.45,1.45])box(g,x,1.86,-.77,.10,1.4,.10,colors.teal);
    box(g,0,2.5,-.77,3.18,.21,.13,colors.teal);
    for(let i=0;i<7;i++){const tri=cylinder(g,-1.23+i*.40,2.31,-.77,.13,0,.28,i%2?0xeab551:0xb96b51,3);tri.scale.z*=.30;}
  });nameplate(p,'鸡蛋包装间',0,.94,.91,1.72);return p;
}
export function deliveryTruck(){
  const p=prop('market-lorry',g=>{
    box(g,0,.48,0,3.40,.23,1.62,colors.iron);
    box(g,-1.04,1.02,0,1.13,1.10,1.52,colors.teal);box(g,-1.25,1.44,0,.62,.48,1.55,0x5e8890);
    box(g,-1.05,1.77,0,1.26,.15,1.69,colors.cream);
    box(g,.75,.74,0,2.05,.15,1.65,colors.wood);
    for(const z of [-.81,.81])for(let i=0;i<3;i++)box(g,.75,.88+i*.18,z,2.18,.13,.07,0xbd8b54);
    for(const x of [-1.18,1.14])for(const z of [-.78,.78]){
      const w=cylinder(g,x,.43,z,.40,.40,.23,0x494a41,14);w.rotation.x=Math.PI/2;
      const cap=cylinder(g,x,.43,z*1.15,.20,.20,.04,0xc2c0a0,12);cap.rotation.x=Math.PI/2;
    }
  });nameplate(p,'乡间货运',.69,1.16,.87,1.36);return p;
}
export function flourMill(){
  const root=new THREE.Group();root.add(prop('flour-mill',p=>{
    cylinder(p,0,1.29,0,1.00,1.39,2.60,0xe7cda3,10);
    cylinder(p,0,2.78,0,.22,1.28,.69,colors.red,10);
    for(const side of [-1,1]){const beam1=box(p,side*.76,1.24,.87,.13,2.4,.14,colors.wood);beam1.rotation.z=-side*.10;}
    box(p,0,.55,1.25,.69,1.03,.13,colors.teal);box(p,0,1.13,1.24,.84,.12,.19,colors.cream);
  }));
  const blades=mount(root,prop('mill-sails',p=>{
    for(let i=0;i<4;i++){const arm=group(p,0,0,0);arm.rotation.z=i*Math.PI/2;
      box(arm,0,1.09,0,.075,2.19,.09,colors.wood);
      for(let j=0;j<5;j++)box(arm,.17,.83+j*.25,0,.35,.175,.052,colors.cream);
      box(arm,.37,1.31,0,.039,1.31,.047,colors.wood);
    }oval(p,0,0,.09,.16,.16,.123,0xb98955);
  }),0,2.29,1.28);
  nameplate(root,'石磨坊',.72,.95,1.28,1.0);return {root,blades};
}
export function brickOven(){
  const root=prop('brick-bakehouse',p=>{
    box(p,0,.38,0,3.12,.76,2.05,0xb38561);oval(p,-.12,.86,0,1.36,1.02,.98,0xc17251);
    box(p,.91,1.69,-.36,.52,1.62,.49,0xa35a43);box(p,.91,2.54,-.36,.68,.15,.65,colors.cream);
    oval(p,0,.88,.83,.71,.54,.24,0xebbd83);oval(p,0,.85,.98,.54,.40,.15,0x543d34);
    for(let i=-1;i<=1;i++)oval(p,i*.17,.72,1.14,.065,.14+.07*(i===0?1:0),.035,0xf4aa43);
    box(p,0,.52,1.1,2.4,.14,.44,0xe7cca5);
  });nameplate(root,'柴火烤坊',-.83,1.75,.59,1.2,'#884e3b');return root;
}
export function cow(copper:boolean){
  const coat=0xffecd3,spots=copper?0x9e6344:0x434647,root=new THREE.Group();
  root.name=copper?'chestnut-cow':'holstein-cow';
  const body=prop(root.name+'-body',p=>{
    oval(p,0,1.02,0,.47,.52,1.0,coat);
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const patch=oval(p,side*(j===1?.42:.36),1.08+.10*Math.sin(j*2.4),-.54+j*.45,.15,.26-j*.025,.26,spots);patch.rotation.x=.4*j;
      }
      for(const z of [-.58,.57]){beam(p,[side*.26,.16,z],[side*.31,.85,z+.035],.10,coat,8);oval(p,side*.26,.12,z+.04,.12,.11,.15,spots);}
    }
    oval(p,0,.60,-.33,.22,.15,.22,0xe3aa99);beam(p,[0,1.37,-.85],[.09,.67,-1.06],.044,coat);
    oval(p,.09,.60,-1.059,.065,.12,.062,spots);
  });root.add(body);
  const head=mount(root,prop(root.name+'-head',p=>{
    oval(p,0,.10,.23,.32,.36,.37,coat);oval(p,-.16,.18,.39,.14,.19,.16,spots);
    oval(p,0,-.06,.51,.31,.18,.19,0xe3ad9b);
    for(const s of [-1,1]){
      const ear=oval(p,s*.35,.27,.13,.20,.094,.11,spots);ear.rotation.z=s*.28;
      oval(p,s*.21,.18,.47,.042,.050,.032,0x332e28);
      oval(p,s*.12,-.024,.68,.034,.024,.018,0xa06758);
      const horn=cylinder(p,s*.18,.46,.098,.015,.063,.18,0xc39966,7);horn.rotation.z=-s*.32;
    }
    const bell=cylinder(p,0,-.23,.075,.07,.11,.15,0xd39d47);bell.rotation.z=.09;
  }),0,1.21,.69);
  return {root,head};
}
export function cowShed(){
  const p=prop('cowshed',g=>{
    box(g,0,.1,0,5.5,.20,2.00,0xb2a791);
    for(const x of [-2.3,0,2.3])for(const z of [-.77,.77])box(g,x,1.14,z,.16,2.19,.16,colors.wood);
    for(let j=0;j<6;j++)box(g,0,.40+j*.27,-.88,5.1,.24,.13,j%2?0x9e6550:0xb37855);
    for(const s of [-1,1]){
      const roof=box(g,0,2.46,s*.56,5.75,.16,1.39,0x668786);roof.rotation.x=s*.32;
      for(let i=-4;i<=4;i++){const rib=box(g,i*.61,2.56,s*.56,.044,.038,1.39,0x91a698);rib.rotation.x=s*.32;}
    }
  });nameplate(p,'风铃牛舍',0,2.18,1.21,1.65);return p;
}
export function dairyPress(){
  const p=prop('cheese-house',g=>{
    box(g,0,.47,0,3.16,.92,1.65,0xc48b60);
    for(const x of [-1.36,1.36])box(g,x,1.40,-.60,.13,2.72,.13,colors.teal);
    box(g,0,2.62,-.24,3.44,.15,1.46,colors.teal);
    cylinder(g,-.61,1.27,.08,.47,.40,.68,0xc28c55,12);
    for(const y of [1.06,1.49])ring(g,-.61,y,.08,.435,.035,colors.iron);
    beam(g,[-.61,1.48,.08],[-.61,2.39,.08],.075,colors.wood);
    box(g,-.61,2.28,.08,.77,.085,.10,colors.wood);crate(g,.76,.94,.10,.94,.30,.67);
  });nameplate(p,'手作奶酪坊',0,2.49,.53,1.85,'#95653c');return p;
}
export function wheatField(){
  const geo=baked('gold-wheat',p=>{
    for(let j=0;j<4;j++){const x=Math.sin(j*2.4)*.21,z=Math.cos(j*2.4)*.20,h=.8+j*.048;
      beam(p,[x,0,z],[x+.05,h,z],.023,0x969a4f,5);
      for(let i=0;i<5;i++){const grain=oval(p,x+.05+(i%2-.5)*.062,h-.23+i*.060,z,.039,.076,.042,0xf2c45b);grain.rotation.z=i%2?.40:-.40;}
      const leaf=oval(p,x-.064,.37,z,.067,.21,.034,0x929c52);leaf.rotation.z=.64;
    }
  });
  return new THREE.InstancedMesh(geo,woodMaterial,25);
}
