import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// Prototype geometry stays local to each prop. Finished props use one vertex-coloured
// draw call, even when built from dozens of individually adjustable wooden parts.
const shapes = new Map<string, THREE.BufferGeometry>();
const swatches = new Map<number, THREE.MeshBasicMaterial>();
const finished = new Map<string, THREE.BufferGeometry>();
export const woodMaterial = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.9});
export const paint = {
  oak:0x9a683e, light:0xd5a56b, dark:0x66503c, cream:0xffefcf, pine:0x54776a,
  sage:0x839968, sky:0x67969b, clay:0xb7654a, brass:0xd0a35e, egg:0xffefd0
};
function shape(key:string, build:()=>THREE.BufferGeometry){
  let g=shapes.get(key);
  if(!g){
    const source=build();
    // Props use only positions, smooth/hard normals and vertex colours. UV seams
    // in stock spheres, cylinders and fruit trees would otherwise duplicate vertices.
    source.deleteAttribute('uv');g=mergeVertices(source,1e-5);shapes.set(key,g);
  }
  return g;
}
function part(p:THREE.Object3D,g:THREE.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  let swatch=swatches.get(c);
  if(!swatch){swatch=new THREE.MeshBasicMaterial({color:c});swatches.set(c,swatch);}
  const o=new THREE.Mesh(g,swatch);o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o;
}
export function group(p:THREE.Object3D,x:number,y:number,z:number){
  const result=new THREE.Group();result.position.set(x,y,z);p.add(result);return result;
}
export function box(p:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  return part(p,shape('box',()=>new THREE.BoxGeometry(1,1,1)),c,x,y,z,w,h,d);
}
export function oval(p:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  // Keep the full silhouette on heads and bodies; a 2–5 cm eye/comb or an
  // orchard fruit only occupies a few pixels in the game camera.
  const size=Math.max(w,h,d);
  const g=size<=.125?shape('small-oval',()=>new THREE.SphereGeometry(1,8,4)):shape('sphere',()=>new THREE.SphereGeometry(1,10,7));
  return part(p,g,c,x,y,z,w,h,d);
}
export function nugget(p:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  // Tiny corn kernels, axle nuts, and feed grains retain their raised relief.
  return part(p,shape('grain',()=>new THREE.OctahedronGeometry(.91,0)),c,x,y,z,w,h,d);
}
export function crown(p:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  return part(p,shape('crown',()=>new THREE.IcosahedronGeometry(1,1)),c,x,y,z,w,h,d);
}
export function cylinder(p:THREE.Object3D,x:number,y:number,z:number,upper:number,lower:number,h:number,c:number,sides=10){
  const radius=Math.max(upper,lower);
  const top=upper/radius,bottom=lower/radius;
  const g=shape('cylinder-'+[top,bottom,sides].join(','),()=>new THREE.CylinderGeometry(top,bottom,1,sides));
  return part(p,g,c,x,y,z,radius,h,radius);
}
export type V3 = [number,number,number];
export function beam(p:THREE.Object3D,a:V3,b:V3,radius:number,color:number,sides=7){
  const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const result=cylinder(p,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,radius,radius,d.length(),color,sides);
  result.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return result;
}
export function ring(p:THREE.Object3D,x:number,y:number,z:number,r:number,thick:number,c:number){
  const ratio=thick/r;
  const g=shape('ring'+ratio,()=>new THREE.TorusGeometry(1,ratio,4,16));
  const o=part(p,g,c,x,y,z,r,r,r);o.rotation.x=Math.PI/2;return o;
}
export function custom(p:THREE.Object3D,geometry:THREE.BufferGeometry,c:number,x=0,y=0,z=0){
  return part(p,geometry,c,x,y,z,1,1,1);
}
export function baked(key:string,build:(p:THREE.Group)=>void){
  const cached=finished.get(key);if(cached)return cached;
  const p=new THREE.Group();build(p);p.updateMatrixWorld(true);
  const parts:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>[]=[];
  let nVertices=0,nIndices=0;
  p.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    parts.push(o);nVertices+=o.geometry.attributes.position.count;
    nIndices+=o.geometry.index?.count??o.geometry.attributes.position.count;
  });
  const position=new Float32Array(nVertices*3),normal=new Float32Array(nVertices*3);
  const color=new Uint8Array(nVertices*3);
  const indices=nVertices>65535?new Uint32Array(nIndices):new Uint16Array(nIndices);
  let vertexOffset=0,indexOffset=0;
  const vec=new THREE.Vector3(),norm=new THREE.Matrix3();
  for(const o of parts){
    const g=o.geometry,vertices=g.getAttribute('position'),ns=g.getAttribute('normal');
    const tint=o.material.color;
    const red=Math.round(tint.r*255),green=Math.round(tint.g*255),blue=Math.round(tint.b*255);
    norm.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<vertices.count;i++){
      const offset=(vertexOffset+i)*3;
      vec.fromBufferAttribute(vertices,i).applyMatrix4(o.matrixWorld).toArray(position,offset);
      vec.fromBufferAttribute(ns,i).applyNormalMatrix(norm).toArray(normal,offset);
      color[offset]=red;color[offset+1]=green;color[offset+2]=blue;
    }
    const index=g.index;
    if(index)for(let i=0;i<index.count;i++)indices[indexOffset++]=vertexOffset+index.getX(i);
    else for(let i=0;i<vertices.count;i++)indices[indexOffset++]=vertexOffset+i;
    vertexOffset+=vertices.count;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(normal,3));
  g.setAttribute('color',new THREE.BufferAttribute(color,3,true));
  g.setIndex(new THREE.BufferAttribute(indices,1));g.computeBoundingSphere();finished.set(key,g);return g;
}
export function prop(key:string,build:(p:THREE.Group)=>void){
  const m=new THREE.Mesh(baked(key,build),woodMaterial);m.name=key;m.castShadow=true;m.receiveShadow=true;return m;
}
/** Build an open slatted crate or a loaded display tray; all sizes are metres. */
export function crate(p:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number){
  const g=group(p,x,y,z);box(g,0,.035,0,w,.07,d,paint.oak);
  for(const s of [-1,1])for(const t of [-1,1])box(g,s*(w/2-.04),h/2,t*(d/2-.04),.075,h,.075,paint.oak);
  for(let i=0;i<3;i++){const yy=h*(.17+.32*i);
    for(const s of [-1,1]){box(g,0,yy,s*d/2,w,h*.22,.055,i===1?paint.light:0xc5915a);box(g,s*w/2,yy,0,.055,h*.22,d,paint.light);}
  }
  return g;
}
export function wicker(p:THREE.Object3D,x:number,y:number,z:number,size:number,fill:boolean){
  const g=group(p,x,y,z);g.scale.setScalar(size);
  cylinder(g,0,.265,0,.37,.25,.48,0xbe8b51,16);
  for(let i=0;i<4;i++)ring(g,0,.10+i*.105,0,.265+i*.027,.017,i%2?0xdca96c:0x9d6e45);
  for(let i=0;i<10;i++){const a=i*2*Math.PI/10,c=Math.cos(a),s=Math.sin(a);beam(g,[.25*c,.05,.25*s],[.365*c,.48,.365*s],.012,0xe2b77b,4);}
  cylinder(g,0,.508,0,.342,.34,.015,0x795840,16);
  let last:V3=[.35,.50,0];
  for(let i=1;i<=8;i++){const a=i*Math.PI/8;const next:V3=[.35*Math.cos(a),.5+.32*Math.sin(a),0];beam(g,last,next,.023,paint.oak,5);last=next;}
  if(fill)for(let i=0;i<7;i++){const a=i*2.4,r=i===0?0:.20;oval(g,Math.cos(a)*r,.54+(i%3)*.018,Math.sin(a)*r,.095,.123,.095,i%2?0xfbefd3:0xf1d9aa);}
  return g;
}
