import * as THREE from 'three';
import {buildPrice} from './build-price.ts';
import type {FarmUpgrade} from '../domain/world.ts';
export class BuildSign {
  private canvas=document.createElement('canvas');
  private texture=new THREE.CanvasTexture(this.canvas);
  readonly sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:this.texture,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
  private key='';
  constructor(){
    this.canvas.width=384;this.canvas.height=154;this.texture.colorSpace=THREE.SRGBColorSpace;
    this.sprite.center.set(.5,0);this.sprite.renderOrder=5;this.sprite.position.y=.24;
  }
  update(u:FarmUpgrade,metresPerPixel:number){
    this.sprite.scale.set(109*metresPerPixel,44*metresPerPixel,1);
    const key=u.id+'/'+u.paid+'/'+u.cost;
    if(key===this.key)return;
    this.key=key;
    const {name,price}=buildPrice(u),g=this.canvas.getContext('2d')!;
    this.sprite.name=name+' · '+price;
    g.clearRect(0,0,384,154);g.fillStyle='#435b43';g.strokeStyle='#ffe7ac';g.lineWidth=5;
    g.beginPath();g.roundRect(5,4,374,128,26);g.fill();g.stroke();
    g.beginPath();g.moveTo(170,131);g.lineTo(192,152);g.lineTo(214,131);g.fill();
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff7df';g.font='bold 42px Microsoft YaHei,sans-serif';g.fillText(name,192,42,344);
    g.fillStyle='#ffdf8d';g.font='bold 45px Microsoft YaHei,sans-serif';g.fillText(price,192,96,348);
    this.texture.needsUpdate=true;
  }
  dispose(){this.texture.dispose();this.sprite.material.dispose();}
}
