import * as THREE from 'three';
import {box,crown,cylinder,oval,prop} from './art-builder.ts';

type Region='market'|'bakery'|'dairy';
const lanes:Record<Region,string[]>={
  market:['M 25 12.7 C 29 12 32 14 36 14.4 T 42 15.3','M 33.5 14.4 C 33 11 31 9 30 8.8 Q 29 8.8 27.5 9','M 32.8 11.2 Q 35 9 38 6'],
  bakery:['M 15.5 19.3 Q 14 26 17.5 27.4 T 26 29','M 9 33 Q 13.4 31.6 17.5 27.4','M 17.5 27.4 Q 16 31.4 17 35 Q 21 35.9 24.5 34.4'],
  dairy:['M 24.5 29.1 Q 29 30.1 33 28.8 T 39 28.1','M 31.2 32.8 Q 34.2 29.5 33 23.8 Q 31 22.8 29.8 22','M 31 22.8 Q 29 24.3 27.5 24']
};
function paintGround(region:Region,x:number,z:number,w:number,h:number){
  let seed=region==='market'?14:region==='bakery'?39:67;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const canvas=document.createElement('canvas'),ppm=36;
  canvas.width=Math.round(w*ppm);canvas.height=Math.round(h*ppm);
  const c=canvas.getContext('2d')!;const left=x-w/2,top=z-h/2;
  c.scale(canvas.width/w,canvas.height/h);c.translate(-left,-top);
  c.fillStyle=region==='dairy'?'#9fb76f':region==='market'?'#abbc79':'#b3ba77';c.fillRect(left,top,w,h);
  for(let i=0;i<125;i++){
    const a=left+rand()*w,b=top+rand()*h,r=.48+rand()*2.1;
    const wash=c.createRadialGradient(a,b,0,a,b,r);wash.addColorStop(0,i%3?'#74945e72':'#d5d58e80');wash.addColorStop(1,'#a8bc7000');
    c.fillStyle=wash;c.fillRect(a-r,b-r,r*2,r*2);
  }
  c.lineCap=c.lineJoin='round';
  for(const lane of lanes[region]){
    const p=new Path2D(lane);c.strokeStyle='#a4a471';c.lineWidth=1.82;c.stroke(p);
    c.strokeStyle=region==='market'?'#ccb383':'#d5bf94';c.lineWidth=1.68;c.stroke(p);
  }
  const courtyards=region==='market'?[[29.5,6.6,3.4,1.9],[37.4,6.0,2.9,1.8],[35.6,14.7,3.9,1.8]]:
    region==='bakery'?[[11,30.4,2.8,1.8],[19,24.0,2.6,1.7],[20.4,33.6,3.7,1.8]]:[[30.7,21.4,3.5,2.2],[37,26.1,2.4,1.7],[32.4,34,2.7,1.7]];
  for(const [a,b,rx,rz] of courtyards){
    c.fillStyle='#baa87c';c.beginPath();c.ellipse(a,b,rx,rz,0,0,Math.PI*2);c.fill();
    c.fillStyle='#cfba8a';c.beginPath();c.ellipse(a,b,rx-.10,rz-.09,0,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<5000;i++){
    c.fillStyle=i%3?'#5b744134':'#ffefa84d';const a=left+rand()*w,b=top+rand()*h;
    c.beginPath();c.ellipse(a,b,.018+rand()*.066,.009+rand()*.024,rand()*Math.PI,0,Math.PI*2);c.fill();
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function districtGround(region:Region,x:number,z:number,w:number,h:number){
  const base=prop('soil-bank-'+region,p=>{box(p,0,-.38,0,w,.73,h,0xb59b71);box(p,0,-.10,0,w,.21,h,0x99ab72);});
  base.position.set(x,0,z);
  const grass=new THREE.MeshStandardMaterial({roughness:1});
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(w,h),grass);surface.rotation.x=-Math.PI/2;surface.position.y=.015;
  surface.receiveShadow=true;base.add(surface);
  // Paint later districts when the player first opens them.
  surface.onBeforeRender=()=>{grass.map=paintGround(region,x,z,w,h);grass.needsUpdate=true;surface.onBeforeRender=()=>{};};
  return base;
}

export function flowerBorder(){
  return prop('meadow-flower-bed',p=>{
    for(let j=0;j<10;j++){
      const x=(j-4.5)*.21,z=Math.sin(j*1.7)*.20,h=.22+.065*Math.cos(j*1.3);
      crown(p,x,.12,z,.26,.16,.21,j%2?0x70935a:0x879f5b);
      for(let i=0;i<2;i++){
        const u=x+.11*Math.sin(j+i*2),v=z+.11*Math.cos(j*2+i),y=h+.06*i;
        cylinder(p,u,y/2,v,.016,.021,y,0x618447,5);
        for(let k=0;k<4;k++)oval(p,u+.043*Math.cos(k*Math.PI/2),y,v+.043*Math.sin(k*Math.PI/2),.044,.03,.043,j%4?0xffe2a1:0xe99a88);
        oval(p,u,y+.022,v,.034,.026,.033,0xdb9a3f);
      }
    }
  });
}
