import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {paintedYard,flowerBarrow} from './art-yard.ts';
import { createFence, createTree } from './models.ts';
import { beam, box as timber, crate, cylinder, group as node, prop, ring as hoop, woodMaterial } from './art-builder.ts';

const box = new THREE.BoxGeometry(1, 1, 1);
const pebble = new THREE.IcosahedronGeometry(1, 0);
const round = new THREE.SphereGeometry(1, 10, 6);
const petal = new THREE.IcosahedronGeometry(1,0);
const blade = new THREE.ConeGeometry(1, 1, 3);
const disc = new THREE.CylinderGeometry(1, 1, 1, 16);
const straw = new THREE.CylinderGeometry(1, 1, 1, 12);
const dummy = new THREE.Object3D();
const materials = new Map<number, THREE.MeshStandardMaterial>();

export function paint(color: number) {
  let material = materials.get(color);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
    materials.set(color, material);
  }
  return material;
}

/** Decorative geometry uses one draw per primitive type, with per-instance colours. */
class SceneryBatch {
  private items = new Map<THREE.BufferGeometry, { matrix: THREE.Matrix4; color: THREE.Color }[]>();
  add(geometry: THREE.BufferGeometry, tint: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(rx, ry, rz);
    dummy.updateMatrix();
    let parts = this.items.get(geometry);
    if (!parts) { parts = []; this.items.set(geometry, parts); }
    parts.push({ matrix: dummy.matrix.clone(), color: new THREE.Color(tint) });
  }
  mount(group: THREE.Object3D) {
    for (const [geometry, parts] of this.items) {
      const mesh = new THREE.InstancedMesh(geometry, paint(0xffffff), parts.length);
      parts.forEach((part, i) => { mesh.setMatrixAt(i, part.matrix); mesh.setColorAt(i, part.color); });
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
}

function random(n: number) { const r = Math.sin(n * 171.71 + 63.13) * 25749.399; return r - Math.floor(r); }

function slab(group: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, radius: number, color: number) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), paint(color));
  mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function ribbon(group: THREE.Object3D, points: THREE.Vector3[], width: number, color: number) {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [], indices: number[] = [];
  for (let i = 0; i <= 64; i++) {
    const p = curve.getPoint(i / 64), tangent = curve.getTangent(i / 64);
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize().multiplyScalar(width / 2);
    positions.push(p.x + side.x, p.y, p.z + side.z, p.x - side.x, p.y, p.z - side.z);
    if (i) { const j = i * 2; indices.push(j - 2, j - 1, j, j, j - 1, j + 1); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = paint(color).clone(); material.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geometry, material); mesh.receiveShadow = true; group.add(mesh);
}

function vista(group: THREE.Group, b: SceneryBatch) {
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), paint(0x9dbb82));
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.85; grass.receiveShadow = true; group.add(grass);
  const water = [ [-10,-38], [-9,-22], [-2,-10], [-3,0], [-7,13], [-4,25], [1,37], [-3,58] ];
  ribbon(group, water.map(([x,z]) => new THREE.Vector3(x,-.81,z)), 6.4, 0xd0c898);
  ribbon(group, water.map(([x,z]) => new THREE.Vector3(x,-.77,z)), 5.5, 0x68ada7);
  for(let i=0;i<95;i++){
    const z=-4+random(i+116)*25,riverX=-3.35-3.55*Math.sin(Math.max(0,z)/21*Math.PI);
    const x=riverX+(random(i+348)-.5)*3.7;
    b.add(petal,i%3?0x8fc6b9:0xb6d4c2,x,-.757,z,.12+random(i+65)*.46,.011,.035,0,-.12,0);
    if(i%4===0){
      const shore=riverX+2.7;
      for(let j=0;j<4;j++)b.add(blade,0x719257,shore+j*.07,-.49,z,.07,.46+random(i+j)*.35,.08,0,j*1.3,.16*(j-1));
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = -41 + i * 8.6, z = -28 - random(i + 40) * 12;
    b.add(round, [0x94b297,0xaac399,0x91ae8e][i % 3], x,-1.6,z,8+random(i+29)*6,3+random(i)*4,7);
    b.add(round, [0xadc4a0,0xb5caa3][i%2], -31-random(i)*6,-2.5, -21+i*6, 7, 4+random(i+17)*3, 9);
  }
  // These pollarded trees and hedges lie beyond the walkable production yard.
  const groves = [[2,-2],[8,-3],[17,-2.3],[24,-3.8],[27,-2.2],[28,0],[1,20],[3.3,24.5],[6.5,27],[42.4,19.2],[43.5,23.7],[42.9,28],[17,38],[25,38.5]];
  for (let i = 0; i < groves.length; i++) {
    const [x,z]=groves[i]; const tree=createTree(i%3); tree.position.set(x,-.65,z);
    const size=.77+random(i+3)*.48; tree.scale.setScalar(size); tree.rotation.y = random(i + 13) * 6.28; group.add(tree);
  }
  for (let i = 0; i < 35; i++) {
    const x = -17 + i * 1.65, z = -8.5 - random(i + 14) * 3.8;
    const h=1.2+random(i+53)*1.4;
    b.add(box,0x846e48,x,-.1,z,.21,1.5,.21);
    b.add(round,[0x679360,0x7c9b60,0x91a967][i%3],x,.35+h*.45,z,.8+random(i)*.5,h*.7,1);
  }
}

function fence(group: THREE.Group, x: number, z: number, length: number, turn = 0) {
  const f = createFence(length); f.position.set(x,0,z); f.rotation.y = turn; group.add(f);
}

// Cut face of a rolled bale, drawn as a narrow raised spiral in the YZ plane.
const strawSpiral=(()=>{
  const positions:number[]=[],indices:number[]=[];
  for(let i=0;i<=65;i++){
    const t=i/65,a=t*Math.PI*5,r=.035+t*.38+Math.sin(a*5)*.008;
    for(const width of [-.009,.009])positions.push(0,Math.sin(a)*(r+width),Math.cos(a)*(r+width));
    if(i){const k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
})();
function hay(b: SceneryBatch,x:number,z:number,y=0) {
  b.add(straw,0xe8ae4c,x,y+.45,z,.48,.85,.48,0,0,Math.PI/2);
  for(const dx of [-.432,.432])b.add(strawSpiral,0xa97c3f,x+dx,y+.45,z,1,1,1,0,dx>0?0:Math.PI,0);
  for(const dx of [-.25,.25]) b.add(straw,0xa97939,x+dx,y+.45,z,.49,.055,.49,0,0,Math.PI/2);
}

/** A visible kit for the roadside stall, replaced when the actual investment completes. */
export function createStallKit() {
  return prop('three-preview-stall-kit',p=>{
    for(const x of [-1.7,1.7])for(const z of [-.43,.43]){
      timber(p,x,.24,z,.13,.48,.13,0xb28554);
      timber(p,x,.45,z,.17,.07,.17,0xe2bf83);
    }
    for(let k=0;k<4;k++){const board=timber(p,-.88,.065+k*.088,-.22,1.46,.083,.19,0xbb895a+k*0x030300);board.rotation.y=.07*(k%2);}
    crate(p,.54,0,-.18,.76,.46,.62);
    for(const x of [0,.33]){
      const roll=cylinder(p,.25+x,.56,-.12,.135,.135,.7,x?0xb5c7a5:0x689b86,12);roll.rotation.x=Math.PI*.5;
    }
    beam(p,[1.32,.05,.03],[1.08,.74,-.19],.055,0x9c7650,8);
  });
}

export const slideStart=new THREE.Vector3(10.78,1.02,5.99);
export const slideEnd=new THREE.Vector3(12.06,.68,9.10);
export const eggBasket=new THREE.Vector3(12.22,.56,9.58);
export function createEggSlide(){
  const length=slideStart.distanceTo(slideEnd), flat=Math.hypot(slideEnd.x-slideStart.x,slideEnd.z-slideStart.z);
  const ramp=prop('three-preview-egg-slide',p=>{
    const deck=node(p,0,0,0);
    deck.rotation.x=Math.atan2(slideStart.y-slideEnd.y,flat);
    timber(deck,0,-.13,0,.38,.066,length,0xc09462);
    for(const side of [-1,1])timber(deck,side*.203,-.083,0,.048,.14,length+.04,0xe4b97e);
    for(const s of [-.39,.28])for(const side of [-1,1]){
      const h=.67-s*.34;
      timber(p,side*.15,-h*.5-.12,length*s,.065,h,.067,0x896949);
    }
  });
  ramp.position.addVectors(slideStart,slideEnd).multiplyScalar(.5);
  ramp.rotation.y=Math.atan2(slideEnd.x-slideStart.x,slideEnd.z-slideStart.z);return ramp;
}

function barrel(x:number,z:number,r:number){
  const mesh=prop('three-preview-water-barrel',p=>{
    cylinder(p,0,.34,0,.32,.29,.65,0xb78855,12);
    for(const h of [.12,.54])hoop(p,0,h,0,.31,.027,0x586e60);
    cylinder(p,0,.681,0,.27,.27,.017,0x789c9b,16);
    hoop(p,0,.69,0,.301,.030,0xd3ab74);
  });mesh.position.set(x,.07,z);mesh.scale.setScalar(r);return mesh;
}

/** Batch the stationary model triangles spatially for both the beauty and sun-shadow passes. */
function finishLandscape(group:THREE.Group):void {
  const districts=new Map<string,THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]>();
  for(const object of group.children){
    if(!(object instanceof THREE.Mesh)||object.material!==woodMaterial)continue;
    const id=Math.floor((object.position.x+3)/22)+','+Math.floor((object.position.z+5)/22);
    const list=districts.get(id);if(list)list.push(object);else districts.set(id,[object]);
  }
  for(const [id,objects] of districts){
    if(objects.length<2)continue;
    const pieces=objects.map(mesh=>{mesh.updateMatrix();return mesh.geometry.clone().applyMatrix4(mesh.matrix);});
    const merged=mergeGeometries(pieces);
    if(merged){
      merged.computeBoundingSphere();const mesh=new THREE.Mesh(merged,woodMaterial);
      mesh.name='landscape '+id;mesh.castShadow=true;mesh.receiveShadow=true;
      group.remove(...objects);group.add(mesh);
    }
    for(const part of pieces)part.dispose();
  }
  group.updateMatrixWorld(true);
  group.traverse(part=>{part.matrixAutoUpdate=false;part.matrixWorldAutoUpdate=false;});
}

export function createLandscape(): THREE.Group {
  const group = new THREE.Group(), b = new SceneryBatch();
  vista(group,b);
  // Soil profile and turf give the main farm a clear cut edge against the distant meadow.
  slab(group,13,-.43,10.8,26.3,.78,22.2,.38,0xb58f60);
  slab(group,13,-.18,10.8,26.35,.37,22.24,.19,0x829e5b);
  group.add(paintedYard());
  const cart=flowerBarrow();cart.position.set(12.5,.055,19.45);cart.rotation.y=-.52;group.add(cart);
  slab(group,20,.041,6,8.95,.18,8.68,.11,0x997349);
  for(let col=0;col<6;col++) {
    const x=16.6+col*1.3;
    b.add(round,0x8e613d,x,.125,6,.43,.18,4.02);
    b.add(round,0xb7824d,x-.08,.19,6,.27,.115,4.03);
  }
  for(let i=0;i<100;i++) {
    const x=15.62+random(i+188)*8.76,z=1.82+random(i+289)*8.4;
    b.add(pebble, i%3?0xc39559:0x8f693f,x,.158,z,.034+random(i)*.046,.022,.045);
  }
  // Packed straw around the coop; the egg collection ground remains unobstructed.

  for(let i=0;i<65;i++){
    const x=7.86+random(i+200)*6.1,z=5.1+random(i+392)*5.18;
    b.add(box,i%2?0xf2d69a:0xb89967,x,.065,z,.16,.013,.027,0,random(i+9)*Math.PI,0);
  }
  fence(group,11.4,1.57,7.6); fence(group,19.6,1.25,6.8); fence(group,24.7,4.6,5.8,Math.PI/2);
  fence(group,6.5,4.1,5.15,Math.PI/2); fence(group,6.5,9.7,3.4,Math.PI/2);
  fence(group,22.0,18.55,4.8); fence(group,7.2,18.75,3);
  hay(b,8.25,5.95); hay(b,7.55,6.7); hay(b,8.13,6.6,.58);
  hay(b,24.5,8.15); hay(b,24.58,9.03);
  group.add(barrel(8.24,7.21,1),barrel(7.34,7.63,.78),barrel(6.8,12.62,.93));
  // Flower beds along the public roadside and the far fence break up the empty verge.
  const shrubs=[[6.66,2.22],[6.67,3.10],[6.70,7.7],[6.67,8.55],[6.72,9.51],[6.87,10.31],[6.86,16.92],[6.85,17.67],[8.35,18.49],[9.2,18.52],[9.96,18.53],[10.82,18.55],[15.98,1.65],[16.67,1.62],[17.4,1.61]];
  shrubs.forEach(([x,z],i)=>{
    const size=.30+random(i+661)*.15;
    for(let k=0;k<3;k++)b.add(pebble,[0x6f9457,0x819c5d,0x91aa64][k],x+(k-1)*.17,.19+(k%2)*.11,z+(k%2)*.12,size,.24+(k%2)*.05,size*.82);
    for(let k=0;k<7;k++){const angle=k*2.39,r=.13+.17*random(k+i);b.add(round,i%3===0?0xe8ad64:i%3===1?0xebd790:0xebdfca,x+r*Math.sin(angle),.39+random(i+k)*.07,z+r*Math.cos(angle),.046,.035,.049);}
  });
  [ [7.08,14.2], [6.95,15.2], [6.82,16.22] ].forEach(([x,z],i)=>b.add(pebble,0xbbad87,x,.052,z,.32,.067,.21,0,i*.63,0));
  // Small material variation is concentrated at the edges, keeping the playable field legible.
  for(let i=0;i<248;i++) {
    const x=random(i+500)*26,z=random(i+889)*21.5;
    if(x>1.05&&x<6.1 || (x>7.15&&x<24.65&&z>1.35&&z<17.9)) continue;
    const color=[0x79994f,0x9cac62,0xb9c876,0x7d9c57][i%4];
    for(let j=0;j<3;j++) b.add(blade,color,x+(j-1)*.068,.105,z,.054,.19+random(i+j)*.14,.05,.14*j,random(i+j+18)*6,.2*(j-1));
    if (i%5===0) for(let j=0;j<3;j++)b.add(round,j===1?0xf9bd50:0xffecd0,x+(j-1)*.10,.23,z+.08*(j%2),.071,.045,.069);
  }
  for(let i=0;i<40;i++) {
    const x=i%2===0?5.83+random(i)*.38:.95+random(i)*.29,z=random(i+301)*20.9;
    b.add(pebble,[0xa49879,0xb7a78a,0xcfb897][i%3],x,.06,z,.08+random(i+1)*.12,.074,.12);
  }
  // Low perennial islands frame the play area without hiding any transaction pads.
  for(const [cx,cz,size] of [[10.5,18.85,1],[13.55,19.55,.82],[23.5,18.85,1.1],[6.55,11.1,.79],[7.4,2.0,.9],[23.5,1.4,.86]]){
    for(let i=0;i<27;i++){
      const a=i*2.399,r=Math.sqrt((i+.5)/27)*size,x=cx+1.33*r*Math.cos(a),z=cz+.50*r*Math.sin(a);
      const h=.19+random(i+213)*.22;
      b.add(petal,[0x507d4c,0x72904c,0x62994f][i%3],x,h*.52,z,.18,h*.63,.16);
      if(i%4===0)continue;
      for(let k=0;k<5;k++){const t=k*1.257;b.add(petal,[0xeaa0a7,0xf6ca6e,0xffdfb2][i%3],x+.065*Math.cos(t),h,z+.065*Math.sin(t),.066,.040,.067);}
      b.add(petal,0xc38a3f,x,h+.025,z,.051,.035,.05);
    }
  }
  b.mount(group);
  finishLandscape(group);
  return group;
}
