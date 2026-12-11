import * as THREE from 'three';
import {baked,beam,custom,nugget,oval,woodMaterial} from './art-builder.ts';

const leafGeometry=new THREE.BufferGeometry();
{
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<=5;i++){
    const t=i/5,width=Math.sin(Math.PI*t)*.162+.012*(1-t),y=.59*Math.sin(t*2.58),z=.63*t;
    vertices.push(-width,y,z,0,y+.039*Math.sin(Math.PI*t),z,width,y,z);
    if(i>0){const j=(i-1)*3;indices.push(j,j+3,j+1,j+1,j+3,j+4,j+1,j+4,j+2,j+2,j+4,j+5);}
  }
  leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));leafGeometry.setIndex(indices);leafGeometry.computeVertexNormals();
}
const foliage=[0x56804a,0x718f50,0x90a55b,0x658b45,0x89a051,0x719650];
// Open leaves need both faces. Closed woodwork, fruit, and characters can be culled.
const leafMaterial=woodMaterial.clone();leafMaterial.side=THREE.DoubleSide;
function plant(stage:number){
  return baked('corn-stage-'+stage,p=>{
    if(!stage){
      beam(p,[0,.02,0],[.009,.18,0],.035,0xa2a85d,6);
      for(const s of [-1,1]){const blade=custom(p,leafGeometry,foliage[s+1],0,.04,0);blade.scale.set(.53,.50,.48);blade.rotation.y=1.55*s;}
      return;
    }
    const height=stage===1?.75:1.44;
    beam(p,[0,0,0],[.035,height,0],.030,0x879948,6);
    const leaves=stage===1?4:6;
    for(let i=0;i<leaves;i++){
      const blade=custom(p,leafGeometry,foliage[i],0,.07+i*height*.12,0);
      blade.rotation.y=i*2.34+.24;blade.scale.setScalar(stage===1?.74:1);
    }
    if(stage===2){
      const ear=oval(p,.14,.85,.13,.145,.34,.146,0xffbf36);ear.rotation.z=-.37;
      const second=oval(p,-.105,.98,-.055,.11,.25,.11,0xffba33);second.rotation.z=.45;
      for(let row=0;row<5;row++)for(let col=0;col<3;col++){
        nugget(p,.105+row*.021+(col-1)*.070,.62+row*.10,.244+col*.007,.046,.043,.027,0xffde66);
      }
      for(const side of [-1,1]){const husk=custom(p,leafGeometry,side<0?0x93af47:0x6e9b45,.07,.57,.11);husk.rotation.y=side*1.05;husk.scale.set(.75,.88,.49);}
      for(let j=0;j<3;j++)beam(p,[.035,height,0],[(j-1)*.10+.04,height+.15+(j===1?.07:0),(j-1)*.04],.014,0xe2be71,5);
    }
  });
}

/** The simulation owns positions and growth. Each growth stage is one instanced draw. */
export function createCornField(positions:readonly {x:number;z:number}[]){
  const root=new THREE.Group();root.name='corn-field';
  const bounds=new THREE.Box3();
  for(const p of positions){
    bounds.expandByPoint(new THREE.Vector3(p.x-.8,-.1,p.z-.8));
    bounds.expandByPoint(new THREE.Vector3(p.x+.9,2.15,p.z+.8));
  }
  const batches=[0,1,2].map(stage=>{
    const batch=new THREE.InstancedMesh(plant(stage),leafMaterial,positions.length);
    batch.castShadow=stage!==0;batch.receiveShadow=true;batch.count=0;
    batch.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // The first GL buffer allocation uploads the whole array irrespective of subranges.
    batch.instanceMatrix.onUpload(()=>batch.instanceMatrix.clearUpdateRanges());
    root.add(batch);return batch;
  });
  const levels=new Int8Array(positions.length).fill(-1);
  const stageOf=(level:number)=>level<5?0:level<24?1:2;
  const slots=new Uint32Array(positions.length);
  const owners=batches.map(()=>new Uint32Array(positions.length));
  const firstChange=[Infinity,Infinity,Infinity],lastChange=[-1,-1,-1];
  function mark(stage:number,slot:number){
    firstChange[stage]=Math.min(firstChange[stage],slot);lastChange[stage]=Math.max(lastChange[stage],slot);
  }
  const angles=positions.map((_,i)=>.86*Math.sin(i*1.71)+i%4*.39);
  const sizes=positions.map((_,i)=>.91+((i*11)%19)/100);
  const target=new THREE.Object3D();
  function setGrowth(index:number,progress:number){
    if(index<0||index>=levels.length)return;
    const level=Math.max(0,Math.min(24,Math.round(progress*24)));
    const old=levels[index];
    if(old===level)return;
    levels[index]=level;
    const stage=stageOf(level),before=old<0?-1:stageOf(old);
    if(before!==stage){
      if(before>=0){
        // Fill the hole with the previous tail, so every draw keeps a dense range.
        const prior=batches[before],tail=--prior.count,vacated=slots[index];
        if(vacated!==tail){
          const moved=owners[before][tail];owners[before][vacated]=moved;slots[moved]=vacated;
          prior.instanceMatrix.array.copyWithin(vacated*16,tail*16,(tail+1)*16);mark(before,vacated);
        }
      }
      slots[index]=batches[stage].count++;owners[stage][slots[index]]=index;
    }
    const size=sizes[index]*(stage===0?.8+level*.07:stage===1?.54+level*.021:1);
    target.position.set(positions[index].x,.035,positions[index].z);
    target.rotation.set(0,angles[index],Math.sin(index*1.6)*.045);target.scale.setScalar(size);target.updateMatrix();
    batches[stage].setMatrixAt(slots[index],target.matrix);mark(stage,slots[index]);
  }
  function flush(){
    for(let i=0;i<batches.length;i++){
      const batch=batches[i];batch.visible=batch.count>0;
      if(lastChange[i]<0)continue;
      const attr=batch.instanceMatrix;
      // When a field is off camera there can be an outstanding GPU upload.
      const pending=attr.updateRanges[0];
      const first=firstChange[i]*16,end=(lastChange[i]+1)*16;
      const from=Math.min(first,pending?.start??first),to=Math.max(end,pending?pending.start+pending.count:end);
      attr.clearUpdateRanges();attr.addUpdateRange(from,to-from);attr.needsUpdate=true;
      firstChange[i]=Infinity;lastChange[i]=-1;
    }
  }
  for(let i=0;i<positions.length;i++)setGrowth(i,1);
  flush();
  return {root,setGrowth,flush,dispose(){batches.forEach(m=>m.dispose());}};
}
