import * as THREE from 'three';
import {beam,box,custom,cylinder,group,oval,ring} from './art-builder.ts';

const linen=0xffe7b2, timber=0x874d39, teal=0x316c69;
function plate(parent:THREE.Object3D, outline:number[][], depth:number, color:number, x:number,y:number,z:number){
  const shape=new THREE.Shape();outline.forEach(([u,v],i)=>i?shape.lineTo(u,v):shape.moveTo(u,v));shape.closePath();
  return custom(parent,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),color,x,y,z);
}
function marigolds(p:THREE.Object3D,x:number,y:number,z:number,count:number){
  for(let j=0;j<count;j++){
    const u=x+(j-(count-1)/2)*.16,v=z+.055*Math.cos(j*2),h=.17+.12*(.5+.5*Math.sin(j*2.7));
    beam(p,[u,y,v],[u+.025,y+h,v],.014,0x477648,5);
    const leaf=oval(p,u-.045,y+h*.46,v,.07,.036,.055,0x579047);leaf.rotation.z=-.6;
    for(let k=0;k<5;k++){const a=k*1.257;oval(p,u+.025+Math.cos(a)*.05,y+h+.013*Math.sin(a),v+.05*Math.sin(a),.056,.046,.052,j%3?0xffba41:0xff7950);}
    oval(p,u+.025,y+h+.035,v,.035,.025,.035,0x9d5537);
  }
}

export function henHouse(p:THREE.Group){
  const red=[0xbe5c44,0xc56649,0xb55440,0xc46a4e,0xb95641];
  box(p,0,.17,0,6.05,.32,3.01,0xb6997c);
  box(p,0,1.35,-.03,5.82,2.35,2.78,0x984632);
  for(let i=0;i<9;i++){
    const y=.39+i*.253;
    box(p,0,y,1.38,5.85,.243,.092,red[i%5]);box(p,2.92,y,-.02,.092,.243,2.81,red[(i+2)%5]);
  }
  for(const x of [-2.9,2.9]) for(const z of [-1.40,1.40])box(p,x,1.4,z,.18,2.38,.18,linen);
  // Folded gambrel silhouette, with a projecting fascia and raised standing seams.
  const profile=[[-3.17,2.47],[-2.28,3.76],[0,4.47],[2.28,3.76],[3.17,2.47]];
  plate(p,[[-2.94,2.41],...profile,[2.94,2.41]],2.79,0xd37957,0,0,-1.40);
  const roof=[0x416c71,0x47777a,0x508283,0x49777a,0x558482];
  for(let i=1;i<profile.length;i++){
    const [x0,y0]=profile[i-1],[x1,y1]=profile[i],length=Math.hypot(x1-x0,y1-y0),angle=Math.atan2(y1-y0,x1-x0);
    const surface=group(p,(x0+x1)/2,(y0+y1)/2,0);surface.rotation.z=angle;
    box(surface,0,.025,0,length+.04,.13,3.58,0x365b5c);
    for(let j=0;j<8;j++){
      const z=-1.58+j*.448;
      box(surface,0,.105,z,length+.025,.045,.443,roof[(i+j)%roof.length]);
      box(surface,0,.143,z-.217,length+.04,.055,.038,0x70958b);
    }
    for(const z of [-1.83,1.83]){
      box(surface,0,-.015,z,length+.05,.135,.12,linen);
      box(surface,0,.090,z,length+.06,.055,.135,0x608585);
    }
  }
  beam(p,[0,4.59,-1.89],[0,4.59,1.89],.095,0x598481,10);
  for(const side of [-1,1]){
    beam(p,[side*.60,3.01,1.44],[side*2.16,3.62,1.44],.051,linen,4);
    beam(p,[side*2.13,3.56,1.44],[side*2.72,2.70,1.44],.054,linen,4);
  }
  box(p,0,2.52,1.45,5.94,.115,.12,linen);
  // A small clock-like loft vent and cross-braced, partly open Dutch doors.
  const vent=group(p,0,3.44,1.46);vent.rotation.x=Math.PI/2;
  cylinder(vent,0,0,0,.46,.46,.12,linen,20);cylinder(vent,0,.072,0,.36,.36,.09,teal,20);
  for(let i=-2;i<=2;i++)box(p,0,3.44+i*.10,1.61,.62-.08*Math.abs(i),.035,.035,0xdcc69a);
  for(const x of [-1.78,1.77]){
    box(p,x,.97,1.45,1.03,1.39,.1,0x4b3c32);
    for(const s of [-1,1])box(p,x+s*.58,1.05,1.51,.12,1.55,.15,linen);
    box(p,x,1.84,1.52,1.36,.16,.22,linen);
    const door=group(p,x+.49,0,1.53);door.rotation.y=.47;
    box(door,-.26,.71,.02,.52,.76,.10,teal);
    for(const h of [.39,1.04])box(door,-.26,h,.08,.55,.064,.066,linen);
    beam(door,[-.51,.40,.10],[-.02,1.04,.10],.037,linen,4);
    const ramp=box(p,x,.265,1.77,.93,.096,.72,0xc39a68);ramp.rotation.x=.24;
    for(let i=0;i<4;i++)box(p,x,.367-i*.041,1.48+i*.16,.89,.037,.05,timber);
  }
  // The camera sees the east wall as well as the facade.
  const window=group(p,2.998,1.57,.00);window.rotation.y=Math.PI/2;
  box(window,0,0,0,1.15,.96,.12,linen);box(window,0,0,.073,.94,.76,.06,0x416669);
  for(const x of [-.63,.63]){
    box(window,x,0,.09,.24,.89,.086,teal);
    for(let j=0;j<5;j++)box(window,x,-.32+j*.16,.145,.21,.045,.06,0x71998b);
  }
  box(window,0,0,.122,.049,.8,.048,linen);box(window,0,0,.123,.98,.055,.05,linen);
  box(window,0,-.52,.15,1.5,.25,.32,0xa85c42);box(window,0,-.39,.15,1.59,.075,.38,linen);
  marigolds(window,0,-.36,.17,8);
  // Octagonal ridge lantern and a copper weathercock, legible in silhouette at play zoom.
  const tower=group(p,-.76,4.22,-.68);
  cylinder(tower,0,.28,0,.39,.41,.61,linen,8);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const l=box(tower,Math.sin(a)*.369,.32,Math.cos(a)*.369,.18,.29,.054,teal);l.rotation.y=a;}
  cylinder(tower,0,.73,0,.06,.55,.33,0xb76f43,8);beam(tower,[0,.75,0],[0,1.19,0],.036,timber);
  beam(tower,[-.33,1.06,0],[.33,1.06,0],.025,timber);
  oval(tower,0,1.28,0,.17,.12,.077,0xb86837);oval(tower,.14,1.40,0,.077,.09,.062,0xc58140);
  for(let j=0;j<3;j++){const plume=oval(tower,-.14-j*.036,1.36+j*.04,0,.05,.14,.035,0x9b4d35);plume.rotation.z=.55+j*.15;}
}

export function marketCanopy(p:THREE.Group,walk:boolean,jade=walk?0xc7664c:0x318681){
  const cream=0xffebb5;
  // Convex eave and a shallow longitudinal sag make the cloth read as tensioned fabric.
  for(let j=0;j<9;j++){
    const x=(j-4)*.51, sag=.14*(1-(x/2.3)**2), col=j%2?cream:jade;
    const ribs=[[-.94,2.45],[-.60,2.74],[-.15,2.91],[.22,2.86],[.62,2.70],[.91,2.50]];
    for(let k=1;k<ribs.length;k++){
      const [z0,y0]=ribs[k-1],[z1,y1]=ribs[k];
      const slat=box(p,x,(y0+y1)*.5-sag,(z0+z1)*.5,.511,.063,Math.hypot(y1-y0,z1-z0)+.015,col);
      slat.rotation.x=-Math.atan2(y1-y0,z1-z0);
    }
    plate(p,[[-.255,0],[.255,0],[.255,-.13],[.19,-.22],[.09,-.27],[-.09,-.27],[-.19,-.22],[-.255,-.13]],.045,col,x,2.51-sag,.91);
  }
}

export function marketBraces(p:THREE.Group){
  for(const x of [-2.08,2.08]){
    beam(p,[x,1.89,-.51],[x,2.68,.18],.056,timber);beam(p,[x,1.91,.51],[x,2.71,-.10],.056,timber);
    oval(p,x,2.81,-.05,.09,.125,.09,0xc58e47);
  }
}

export function marketFixtures(p:THREE.Group){
  // Hanging brass pan scale on the far end of the trading counter.
  const scale=group(p,-1.72,1.10,.24);
  cylinder(scale,0,.05,0,.18,.23,.09,teal,10);beam(scale,[0,.05,0],[0,.85,0],.034,0x956f3c);
  beam(scale,[-.23,.79,0],[.24,.79,0],.026,0xc89955);
  for(const x of [-.20,.20]){
    for(const dx of [-.11,.11])beam(scale,[x,.78,0],[x+dx,.52,0],.012,0x9a825d,4);
    cylinder(scale,x,.50,0,.14,.047,.07,0xe0ac60);
  }
  const planter=group(p,2.09,0,.72);
  cylinder(planter,0,.19,0,.24,.16,.36,0xb76e4a);ring(planter,0,.36,0,.24,.034,0xd89568);
  marigolds(planter,0,.37,0,3);
}

// Painted relief plaques use the same local canvas as the rest of the game.
export function signboard(text:string,width:number,height:number,bg:string){
  const c=document.createElement('canvas');c.width=512;c.height=192;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='#604535';ctx.beginPath();ctx.roundRect(5,7,502,178,28);ctx.fill();
  ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(14,13,484,158,24);ctx.fill();
  ctx.strokeStyle='#efd79c';ctx.lineWidth=5;ctx.stroke();
  ctx.fillStyle='#fff1c8';ctx.font='bold 88px Microsoft YaHei, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,93,425);
  for(const x of [32,480]){ctx.beginPath();ctx.arc(x,94,6,0,2*Math.PI);ctx.fill();}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.3,toneMapped:false}));
}
