import * as THREE from 'three';
import type {Inventory,Item,DairyItem} from '../domain/contracts.ts';
import {baked,beam,box,custom,cylinder,group,nugget,oval,paint,woodMaterial} from './art-builder.ts';

// StackView uses a 6 px pitch against an approximately 60 px high farmer.
// At the 3D farmer's 1.36 scale this is a 0.197 m pitch in the world.
const kinds:readonly (Item|DairyItem)[]=['corn','egg','gift','wheat','flour','cake','milk','cheese'];
const divisors=[1.7,1.7,1,2,1,1,1.5,1];
const maxLayers=36,step=.145,cashStep=step*5/6,base=.88;
const anchorX=.155,anchorZ=-.37;
type CargoKind=Item|DairyItem|'cash';

// A horizontal ear with tapered tips. Kernels and a pale binding distinguish
// one bundle from its neighbours even when thirty-six layers are visible.
function earGeometry(){
  const positions:number[]=[],indices:number[]=[];
  const radius=[.012,.070,.086,.064,.008],length=[-.32,-.23,.020,.236,.32];
  const sides=6;
  for(let r=0;r<radius.length;r++)for(let j=0;j<sides;j++){
    const a=j*Math.PI*2/sides;
    positions.push(length[r],Math.sin(a)*radius[r]*.82,Math.cos(a)*radius[r]);
    if(r>0){const i=(r-1)*sides+j,n=(r-1)*sides+(j+1)%sides;
      indices.push(i,i+sides,n,n,i+sides,n+sides);}
  }
  const last=(radius.length-1)*sides;
  for(let j=1;j<sides-1;j++){indices.push(0,j,j+1,last,last+j+1,last+j);}
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
const ear=earGeometry();

function cargoGeometry(kind:CargoKind){
  return baked('carried-layer-'+kind,p=>{
    if(kind==='corn'){
      for(const s of [-1,1]){
        custom(p,ear,s<0?0xe8a628:0xffc734,0,0,.075*s);
        // Short grooves at this scale need only one row of raised kernel highlights.
        for(let k=0;k<4;k++)nugget(p,(k-1.5)*.098,.052,.074*s+.020,.037,.018,.032,0xffdc63);
      }
      const husk=nugget(p,-.23,.022,-.005,.133,.026,.11,0x6d9951);husk.rotation.z=-.20;
      box(p,-.105,.065,0,.039,.020,.258,0xca9251);
      for(const s of [-1,1])box(p,-.105,-.003,s*.130,.040,.112,.018,0xb17e49);
    }else if(kind==='egg'){
      box(p,0,-.048,0,.48,.052,.23,0xc89e6c);
      for(const s of [-1,1])oval(p,s*.105,.019,0,.102,.105,.102,s<0?0xfff2d6:0xead3a6);
    }else if(kind==='milk'){
      for(const x of [-.102,.102]){cylinder(p,x,0,0,.075,.085,.13,0xe9e6cd,10);cylinder(p,x,.084,0,.058,.075,.038,0x63909a,10);}
    }else if(kind==='cheese'){
      cylinder(p,0,0,0,.17,.18,.12,0xf1b737,10);cylinder(p,0,.063,0,.16,.16,.017,0xffda73,10);
    }else if(kind==='gift'){
      box(p,0,-.018,0,.43,.117,.28,0xe8aa48);box(p,0,.05,0,.46,.034,.30,0xf7c052);
      box(p,0,.006,0,.070,.153,.307,0xc76351);box(p,0,.074,0,.454,.012,.055,0xc76351);
    }else if(kind==='wheat'){
      for(let i=-2;i<=2;i++){
        const z=i*.048,y=Math.abs(i%2)*.023;
        beam(p,[-.27,y,z],[.20,y+.013,z],.013,0xc99554,5);
        oval(p,.156,y+.012,z,.100,.037,.029,0xe9bd61);
      }
      box(p,-.032,.033,0,.047,.046,.235,0xa97948);
    }else if(kind==='flour'){
      oval(p,0,.006,0,.207,.089,.144,0xe7d5a5);cylinder(p,.13,.080,.012,.063,.07,.056,0xcda674,8);
      box(p,0,0,.137,.14,.063,.014,0x63938a);
    }else if(kind==='cake'){
      cylinder(p,0,-.053,0,.216,.185,.037,paint.cream,12);
      cylinder(p,0,.003,0,.176,.170,.092,0xe1aa65,12);
      cylinder(p,0,.058,0,.177,.177,.035,0xffe4bb,12);
      for(const s of [-1,1])nugget(p,s*.076,.085,.030,.030,.036,.031,0xba674c);
    }else{
      box(p,0,-.033,0,.36,.053,.20,0x50805a);box(p,.01,.004,-.004,.355,.034,.20,0x7dad70);
      box(p,-.02,.027,-.004,.073,.017,.207,0xe3bb77);
    }
  });
}

function batch(kind:CargoKind){
  const cash=kind==='cash',limit=cash?18:maxLayers,pitch=cash?cashStep:step;
  const mesh=new THREE.InstancedMesh(cargoGeometry(kind),woodMaterial,limit);
  mesh.name='carried-'+kind;mesh.castShadow=true;mesh.receiveShadow=true;
  const placement=new THREE.Object3D();
  for(let i=0;i<limit;i++){
    placement.position.set(i%2?.012:-.012,i*pitch,0);
    placement.rotation.y=(i%2?1:-1)*(cash?.085:.112);
    placement.updateMatrix();mesh.setMatrixAt(i,placement.matrix);
  }
  mesh.boundingSphere=new THREE.Sphere();
  mesh.count=0;return mesh;
}

const cargoKinds:readonly CargoKind[]=[...kinds,'cash'];
const cashIndex=kinds.length;
interface Jump {
  kind:CargoKind; index:number; amount:number; elapsed:number; source:THREE.Vector3;
  mesh:THREE.Mesh; direction:number; gentle:boolean; duration:number;
}
const jumpTime=.52;

export function createCarriedGoods(parent:THREE.Group,cashier:boolean){
  const rack=group(parent,anchorX,base,anchorZ);rack.name='carried-goods';
  const batches=new Map<CargoKind,THREE.InstancedMesh>();
  const previous=new Float64Array(cargoKinds.length).fill(-1),actual=new Float64Array(cargoKinds.length);
  const pending=new Float64Array(cargoKinds.length),settled=new Float64Array(cargoKinds.length),arriving=new Float64Array(cargoKinds.length);
  const flights:Jump[]=[], pool:THREE.Mesh[]=[];
  const inverse=new THREE.Matrix4(),end=new THREE.Vector3(),pos=new THREE.Vector3();
  let top=0,loaded=false,serial=0;
  function layerCount(index:number,amount:number,room:number){
    if(index===cashIndex)return Math.min(cashier?10:18,Math.ceil(amount/(cashier?200:Math.max(6,amount/18))));
    return Math.min(room,Math.ceil(amount/divisors[index]));
  }
  function height(amounts:Float64Array){
    let layers=0;
    for(let i=0;i<cashIndex;i++)layers+=layerCount(i,amounts[i],maxLayers-layers);
    const money=layerCount(cashIndex,amounts[cashIndex],18);
    return layers||money?base+Math.max(layers?(layers-1)*step+.13:0,money?(money-1)*cashStep+.046:0):0;
  }
  function display(kind:CargoKind,count:number,first:number,sideCash=false){
    let mesh=batches.get(kind);
    if(!mesh&&count){mesh=batch(kind);batches.set(kind,mesh);rack.add(mesh);}
    if(!mesh)return;
    if(mesh.count!==count)mesh.boundingBox=null;
    mesh.visible=count>0;mesh.count=count;
    mesh.position.set(sideCash?-.64:0,first*step,sideCash?.075:0);
    const halfHeight=(count-1)*(kind==='cash'?cashStep:step)*.5;
    mesh.boundingSphere!.center.set(0,Math.max(0,halfHeight),0);
    mesh.boundingSphere!.radius=Math.hypot(.38,.19,.14+Math.max(0,halfHeight));
  }
  function retire(i:number){
    const f=flights[i];pending[f.index]-=f.amount;
    f.mesh.visible=false;pool.push(f.mesh);flights.splice(i,1);
  }
  function advance(dt:number){
    for(let i=flights.length-1;i>=0;i--){
      const f=flights[i];
      // Inventory can be handed in again while still in the air. Cancel that
      // portion immediately, so landing can never put a sold item back on the rack.
      const surplus=Math.max(0,pending[f.index]-actual[f.index]);
      const cancel=Math.min(f.amount,surplus);pending[f.index]-=cancel;f.amount-=cancel;
      f.elapsed+=dt;if(!f.amount || f.elapsed>=f.duration)retire(i);
    }
  }
  function placeFlights(){
    rack.updateWorldMatrix(true,false);inverse.copy(rack.matrixWorld).invert();
    arriving.set(settled);
    for(const f of flights){
      arriving[f.index]+=f.amount;
      let below=0;
      for(let i=0;i<f.index;i++)below+=layerCount(i,arriving[i],maxLayers-below);
      const cash=f.index===cashIndex,slot=Math.max(0,layerCount(f.index,arriving[f.index],maxLayers-below)-1);
      const side=cash && below>0;
      end.set((side?-.64:0)+(slot%2?.012:-.012),(cash?0:below*step)+slot*(cash?cashStep:step),side?.075:0);
      end.applyMatrix4(rack.matrixWorld);
      const t=Math.max(0,f.elapsed/f.duration),arc=Math.sin(Math.PI*t);
      const lift=1.0+Math.min(1.30,Math.max(0,end.y-f.source.y)*.22);
      pos.lerpVectors(f.source,end,t*t*(3-2*t));
      if(!f.gentle){pos.x+=arc*(.36+f.direction*.52);pos.z+=arc*(.36-f.direction*.52);}
      pos.y=THREE.MathUtils.lerp(f.source.y,end.y,1-(1-t)**2)+arc*(f.gentle?.12:lift);
      f.mesh.position.copy(pos.applyMatrix4(inverse));
      const turn=f.gentle?0:f.direction;
      f.mesh.rotation.set(f.gentle?0:.28*arc,(slot%2?1:-1)*(cash?.085:.112)+turn*(1-t)*1.65,turn*arc*.64);
      f.mesh.scale.setScalar(.82+.18*t+(f.gentle?0:.24*arc));
    }
  }
  return {
    top(){return top;},
    pickup(kind:CargoKind,amount:number,source:THREE.Vector3,gentle=false){
      const index=cargoKinds.indexOf(kind);
      if(index<0||amount<=0)return;
      // Several harvest events may arrive on a single simulation tick. Give each
      // a launch of its own and preserve landing order in a busy queue.
      const unit=kind==='cash'?(cashier?200:6):Math.max(1,Math.floor(divisors[index]));
      const parcels=Math.min(kind==='cash'?18:maxLayers,Math.ceil(amount/unit));
      const geometry=cargoGeometry(kind);
      for(let i=0;i<parcels;i++){
        const last=flights.at(-1);
        const elapsed=last?Math.min(0,(last.elapsed+.24)*.84-.24):0;
        const mesh=pool.pop()??new THREE.Mesh(geometry,woodMaterial);
        mesh.geometry=geometry;mesh.name='pickup-'+kind;
        mesh.castShadow=false;mesh.visible=true;if(mesh.parent!==rack)rack.add(mesh);
        const n=i===parcels-1?amount-i*unit:unit;
        pending[index]+=n;
        flights.push({kind,index,amount:n,elapsed,source:source.clone(),mesh,direction:++serial%2?1:-1,gentle,duration:gentle?.24:jumpTime});
      }
    },
    dispose(){for(const mesh of batches.values())mesh.dispose();},
    update(items:Readonly<Inventory['items']>|undefined,cash:number,dt=0){
      for(let i=0;i<cashIndex;i++)actual[i]=items?.[kinds[i]]??0;
      actual[cashIndex]=cash;
      if(flights.length)advance(dt);
      let changed=false;
      for(let i=0;i<cargoKinds.length;i++){
        settled[i]=Math.max(0,actual[i]-pending[i]);
        if(previous[i]!==settled[i]){previous[i]=settled[i];changed=true;}
      }
      if(changed){
        let layers=0;
        for(let i=0;i<cashIndex;i++){const n=layerCount(i,settled[i],maxLayers-layers);display(kinds[i],n,layers);layers+=n;}
        const cashLayers=layerCount(cashIndex,settled[cashIndex],18);display('cash',cashLayers,0,layers>0);
        loaded=layers>0||cashLayers>0;
      }
      rack.visible=loaded||flights.length>0;
      top=height(actual);
      if(flights.length)placeFlights();
    },
    pose(time:number,moving:boolean){
      rack.rotation.z=rack.visible?Math.sin(time*7)*(moving?.020:.004):0;
    }
  };
}
