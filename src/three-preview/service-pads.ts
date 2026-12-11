import * as THREE from 'three';
import {woodMaterial} from './art-builder.ts';

type PadArt='supply'|'cash'|'feed'|'egg'|'milk'|'cheese'|'wheat'|'flour'|'cake'|'gift';
const padMaterials=new Map<PadArt,THREE.MeshBasicMaterial>();
const plane=new THREE.PlaneGeometry(1.55,1.55).rotateX(-Math.PI/2);
export function servicePad(kind:PadArt){
  let material=padMaterials.get(kind);
  if(!material){
    const c=document.createElement('canvas');c.width=c.height=160;
    const g=c.getContext('2d')!;g.translate(80,80);
    g.fillStyle='#454631';g.beginPath();g.roundRect(-61,-58,122,122,29);g.fill();
    g.fillStyle=kind==='cash'?'#996735':kind==='feed'?'#a27238':'#427e70';
    g.beginPath();g.roundRect(-60,-61,120,117,28);g.fill();
    g.strokeStyle='#ffe4a3';g.lineWidth=4;g.stroke();
    g.fillStyle='#ffedba';g.strokeStyle='#ffedba';g.lineWidth=6;g.lineJoin='round';g.lineCap='round';
    if(kind==='cash'){
      for(const [x,y] of [[-8,11],[-8,3],[8,-11]]){g.beginPath();g.ellipse(x,y,20,10,0,0,7);g.fill();g.strokeStyle='#9f723d';g.lineWidth=2;g.stroke();}
    }else if(kind==='feed'){
      g.rotate(.45);g.beginPath();g.ellipse(0,-4,13,29,0,0,7);g.fill();g.beginPath();g.moveTo(0,25);g.quadraticCurveTo(-27,17,-25,-4);g.quadraticCurveTo(-6,4,0,25);g.fill();
    }else if(kind==='milk'){
      g.fill(new Path2D('M -10 -30 H 10 V -17 Q 20 -9 20 -2 V 24 Q 20 29 15 29 H -15 Q -20 29 -20 24 V -2 Q -20 -9 -10 -17 Z'));
      g.fillRect(-13,-34,26,6);g.fillStyle='#598c9d';g.fillRect(-17,1,34,10);
    }else if(kind==='cheese'){
      g.fill(new Path2D('M -28 0 L 13 -24 Q 27 -20 30 -7 L 28 19 L -28 25 Z'));
      g.fillStyle='#a57b36';for(const [x,y] of [[-12,10],[12,8],[23,-5]]){g.beginPath();g.arc(x,y,3.4,0,7);g.fill();}
    }else if(kind==='wheat'){
      g.rotate(.28);g.beginPath();g.moveTo(0,-18);g.lineTo(0,28);g.stroke();
      for(let i=0;i<3;i++)for(const side of [-1,1]){g.beginPath();g.ellipse(side*8,-14+i*11,5,10,side*.68,0,7);g.fill();}
    }else if(kind==='flour'){
      g.fill(new Path2D('M -10 -16 L -17 -28 H 16 L 9 -16 Q 31 4 23 23 Q 0 33 -23 23 Q -29 7 -10 -16 Z'));
      g.fillStyle='#a4824e';g.fillRect(-11,-15,22,4);g.fillRect(-8,6,16,4);
    }else if(kind==='gift'){
      g.fillRect(-24,-7,48,32);g.fillRect(-28,-15,56,8);g.fillStyle='#62856a';g.fillRect(-3,-15,6,41);
      g.strokeStyle='#ffedba';g.lineWidth=4;for(const s of [-1,1]){g.beginPath();g.ellipse(s*8,-21,10,5,s*.53,0,7);g.stroke();}
    }else if(kind==='cake'){
      g.fill(new Path2D('M -27 -3 L 13 -19 L 29 -7 V 21 H -27 Z'));g.fillStyle='#ab744b';g.fillRect(-25,6,52,4);
      g.fillStyle='#ffedba';g.beginPath();g.arc(5,-21,6,0,7);g.fill();
    }else{
      const n=kind==='supply'?3:1;
      for(let i=0;i<n;i++){g.beginPath();g.ellipse((i-(n-1)/2)*18,-3,n===1?18:9,n===1?25:15,.12,0,7);g.fill();}
      if(n===3){g.beginPath();g.moveTo(-31,12);g.lineTo(-24,25);g.lineTo(24,25);g.lineTo(31,12);g.stroke();}
    }
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
    material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});padMaterials.set(kind,material);
  }
  const mesh=new THREE.Mesh(plane,material);mesh.rotation.y=Math.PI/4;mesh.name='pad-'+kind;return mesh;
}

/** Only fragments of a building actually in front of the player or active pad
 * acquire a cutaway. The shadow and the rest of the roof retain their shape. */
export class BuildingCutaway {
  readonly material=woodMaterial.clone();
  private feet={value:new THREE.Vector3()}; private head={value:new THREE.Vector3()}; private pad={value:new THREE.Vector3()};
  private worldFeet=new THREE.Vector3();
  private worldHead=new THREE.Vector3();
  private worldPad=new THREE.Vector3();
  constructor(){
    this.material.alphaToCoverage=true;
    this.material.onBeforeRender=(_r,_s,camera)=>{
      this.feet.value.copy(this.worldFeet).applyMatrix4(camera.matrixWorldInverse);
      this.head.value.copy(this.worldHead).applyMatrix4(camera.matrixWorldInverse);
      this.pad.value.copy(this.worldPad).applyMatrix4(camera.matrixWorldInverse);
    };
    this.material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{farmFeet:this.feet,farmHead:this.head,farmPad:this.pad});
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform vec3 farmFeet, farmHead, farmPad;
        float cover(vec3 p,vec3 a,vec3 b,vec2 stretch,float radius){
          vec2 d=(b.xy-a.xy)*stretch;
          float t=clamp(dot((p.xy-a.xy)*stretch,d)/max(.00001,dot(d,d)),0.,1.);
          vec3 target=mix(a,b,t);
          return (1.-smoothstep(radius,radius+.14,length((p.xy-target.xy)*stretch)))*step(target.z+.15,p.z);
        }`)
        .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        vec3 pos=-vViewPosition;
        float cut=max(cover(pos,farmFeet,farmHead,vec2(1.,1.),.48),cover(pos,farmPad,farmPad,vec2(1.,1.35),.67));
        if(cut>.99)discard;`)
        .replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.a=1.-cut;');
    };
    this.material.customProgramCacheKey=()=>'farm-service-cutaway';
  }
  update(x:number,z:number,top:number,target:{x:number;z:number}){
    this.worldFeet.set(x,.25,z);
    this.worldHead.set(x,top,z);
    this.worldPad.set(target.x,.19,target.z);
  }
}
