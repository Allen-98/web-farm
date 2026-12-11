import * as THREE from 'three';
import {beam,box,group,oval,prop,ring} from './art-builder.ts';

// One hand-painted ground atlas for the entire yard. Paths, worn edges, blades
// and wheel ruts are generated once in metres and add one draw at runtime.
export function paintedYard(){
  const W=26.16,D=22.02,minX=13-W/2,minZ=10.8-D/2,ppm=48;
  const canvas=document.createElement('canvas');canvas.width=Math.round(W*ppm);canvas.height=Math.round(D*ppm);
  const c=canvas.getContext('2d')!;c.scale(canvas.width/W,canvas.height/D);c.translate(-minX,-minZ);
  let seed=3907;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  const grass=c.createLinearGradient(0,0,25,21);grass.addColorStop(0,'#83a955');grass.addColorStop(.51,'#9cb860');grass.addColorStop(1,'#78a05c');c.fillStyle=grass;c.fillRect(minX,minZ,W,D);
  for(let i=0;i<205;i++){
    const x=rand()*W,z=rand()*D,r=.6+rand()*2.9;
    const wash=c.createRadialGradient(x,z,0,x,z,r);wash.addColorStop(0,i%2?'#CAD77F55':'#4D82475C');wash.addColorStop(1,'#86AA5700');
    c.fillStyle=wash;c.fillRect(x-r,z-r,r*2,r*2);
  }
  for(let i=0;i<10400;i++){
    const x=rand()*W,z=rand()*D; c.fillStyle=i%3?'#527F4130':'#D6DE963F';
    c.beginPath();c.ellipse(x,z,.012+rand()*.06,.011+rand()*.022,rand()*3,0,7);c.fill();
  }
  c.lineCap='round';c.lineJoin='round';
  function track(d:string,width:number,border:string,fill:string){
    const path=new Path2D(d);c.strokeStyle=border;c.lineWidth=width+.14;c.stroke(path);c.strokeStyle=fill;c.lineWidth=width;c.stroke(path);
  }
  track('M 6.6 15.1 Q 10 16.1 12.6 13.6 T 15.25 8.1 L 15 5',1.65,'#a3a568','#d4bd8a');
  track('M 14.1 11.9 C 17 11.3 19 13.7 22.4 13.15 L 24.4 12.9',1.28,'#aba66d','#d4bd8a');
  track('M 13.8 21.9 Q 16.5 19.6 20 19.8 T 26.4 19.45',1.75,'#a39f6f','#c3b187');
  // Communal dirt road, where two parallel ruts follow a very gentle bend.
  track('M 3.45 -2 C 3.03 4 4.20 12 3.36 24',4.22,'#9f9c6e','#c69e72');
  for(const x of [2.6,4.4]){
    const p=new Path2D('M '+x+' -2 C '+(x-.48)+' 4 '+(x+.76)+' 12 '+(x-.15)+' 24');
    c.strokeStyle='#bc956b';c.lineWidth=.32;c.stroke(p);c.strokeStyle='#d8b68a';c.lineWidth=.16;c.stroke(p);
  }
  const yard=new Path2D('M 7.9 5.5 Q 7.4 7.3 7.8 9.4 Q 8.1 10.6 10 10.45 L 12.6 10.5 Q 14.1 10.4 14.3 8.8 L 14 5.4 Z');
  c.fillStyle='#c6ac76';c.fill(yard);
  for(let i=0;i<4200;i++){
    const x=rand()*26,z=rand()*22;
    const px=Math.floor((x-minX)*ppm),py=Math.floor((z-minZ)*ppm);
    // Use simple region bounds for sparsely scattered mineral and straw flecks.
    if(px<0||py<0||(!(x>1.5&&x<5.4)&&!c.isPointInPath(yard,px,py)&&rand()>.09))continue;
    c.fillStyle=i%2?'#f0d19573':'#7b654340';c.beginPath();c.ellipse(x,z,.023+rand()*.05,.012+rand()*.022,rand()*3,0,7);c.fill();
  }
  // Flagstones occur in clusters on the walking lane and lead to the market.
  for(let i=0;i<12;i++){
    const x=15+i*.89,z=19.93-.23*Math.cos(i*.47);
    for(let j=0;j<2;j++){const y=z+(j-.5)*.67+(rand()-.5)*.13,u=x+(rand()-.5)*.22;
      c.fillStyle='#8f9675';c.beginPath();c.roundRect(u-.40,y-.25,.79,.54,.125);c.fill();
      c.fillStyle=['#d4c8a7','#c8c0a4','#d9cead'][i%3];c.beginPath();c.roundRect(u-.40,y-.29,.77,.53,.12);c.fill();}
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshStandardMaterial({map:tex,roughness:1}));mesh.rotation.x=-Math.PI/2;mesh.position.set(13,.013,10.8);mesh.receiveShadow=true;return mesh;
}

// Single-batch flower barrow on the foreground verge.
export function flowerBarrow(){
  return prop('flower-barrow',p=>{
    for(const x of [-.43,.43]){
      beam(p,[x,.21,-.6],[x,.82,.91],.043,0x97724b);
      beam(p,[x,.45,.12],[x,.05,.48],.048,0x674f3b);
    }
    const tub=group(p,0,.53,-.1);tub.rotation.x=-.11;
    box(tub,0,0,0,.96,.12,1.07,0x855b42);
    for(const x of [-.49,.49]){const slat=box(tub,x,.19,0,.08,.38,1.15,0x588a7d);slat.rotation.z=-Math.sign(x)*.16;}
    for(const z of [-.55,.55])box(tub,0,.18,z,1.05,.38,.08,0x6a9986);
    const wheel=ring(p,0,.35,-.79,.29,.062,0x634f3d);wheel.rotation.set(0,Math.PI/2,0);
    for(let i=0;i<5;i++){const a=i*Math.PI/5;beam(p,[0,.35-.27*Math.cos(a),-.79-.27*Math.sin(a)],[0,.35+.27*Math.cos(a),-.79+.27*Math.sin(a)],.023,0xc5a573,5);}
    for(let i=0;i<19;i++){
      const x=Math.sin(i*2.399)*.40,z=Math.cos(i*2.399)*.42-.10,h=.91+.16*Math.sin(i*1.4);
      beam(p,[x,.69,z],[x,h,z],.022,0x477249,5);oval(p,x-.046,h-.056,z,.092,.037,.056,0x57924e);
      for(let k=0;k<5;k++){const a=k*1.257;oval(p,x+.058*Math.cos(a),h,z+.058*Math.sin(a),.067,.052,.063,i%3===1?0xf59186:i%3===2?0xffdb89:0xd98da7);}
      oval(p,x,h+.023,z,.043,.042,.04,0xde9a3c);
    }
  });
}
