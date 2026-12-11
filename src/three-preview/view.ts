import * as THREE from 'three';
import { BuildingCutaway,servicePad } from './service-pads.ts';
import { feedApproach } from './guide.ts';
import {Districts} from './districts.ts';
import {nextDairy} from '../domain/dairy.ts';
import {BuildSign} from './build-sign.ts';
import {buildPrice} from './build-price.ts';
import {createStall} from './art-stall.ts';
import { ActionPin } from './action-pin.ts';
import type { Vec2 } from '../domain/contracts.ts';
import { BOOT_CASH, EGG_PICKUP, FEED, getGoal, nextUpgrade, tuning, unlocked, zone } from '../domain/world.ts';
import type { Actor, FxEvent, World } from '../domain/world.ts';
import { bankOpen } from '../domain/finance.ts';
import { createBasket, createCar, createChicken, createCoop, createCornField, createFarmer, createHarvester, createTrough } from './models.ts';
import { createEggSlide, createLandscape, createStallKit, eggBasket, paint, slideStart, slideEnd } from './view-landscape.ts';

type Goal = { title: string; target: Vec2; step?:number };
const SQ = Math.SQRT1_2;
const elevation = Math.PI * .205;
const cameraOffset = new THREE.Vector3(46*SQ*Math.cos(elevation),46*Math.sin(elevation),46*SQ*Math.cos(elevation));
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const sphere = new THREE.SphereGeometry(1, 12, 8);
const coin = new THREE.CylinderGeometry(1, 1, 1, 14);
const dummy = new THREE.Object3D();
const matrixFor = (x: number, y: number, z: number, sx: number, sy: number, sz: number, angle = 0) => {
  dummy.position.set(x,y,z); dummy.scale.set(sx,sy,sz); dummy.rotation.set(0,angle,0); dummy.updateMatrix(); return dummy.matrix;
};

function place<T extends THREE.Object3D>(parent: THREE.Object3D, object: T, x: number, y: number, z: number) {
  object.position.set(x,y,z); parent.add(object); return object;
}

function ink(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32,32,0,32,32,31);
  gradient.addColorStop(0,'rgba(50,53,30,.45)'); gradient.addColorStop(.45,'rgba(50,53,30,.25)'); gradient.addColorStop(1,'rgba(50,53,30,0)');
  ctx.fillStyle=gradient; ctx.fillRect(0,0,64,64); return new THREE.CanvasTexture(canvas);
}

function glyph(text: string, color: string, back: string) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
  const c=canvas.getContext('2d')!;
  c.font='bold 55px "Microsoft YaHei", "PingFang SC", sans-serif';
  const w=Math.min(498,Math.ceil(c.measureText(text).width)+66),left=(512-w)/2;
  c.fillStyle=back; c.beginPath(); c.roundRect(left,7,w,98,30); c.fill();
  c.lineWidth=5; c.strokeStyle='#fff0c7'; c.stroke();
  c.fillStyle=back; c.beginPath(); c.moveTo(240,100); c.lineTo(256,121); c.lineTo(273,100); c.fill();
  c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color; c.fillText(text,256,57,454);
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
  const sprite=new THREE.Sprite(material); sprite.center.set(.5,0); return sprite;
}

function ring(radius:number, thickness:number, color:number, opacity=1) {
  const geometry = new THREE.RingGeometry(radius-thickness,radius,48);
  geometry.rotateX(-Math.PI/2);
  return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
}

class StockPile {
  readonly mesh: THREE.InstancedMesh;
  private last=-1;
  constructor(parent: THREE.Object3D, private kind:'egg'|'shelf'|'corn'|'cash', private max: number, x:number,y:number,z:number, private width:number = 1) {
    this.mesh = new THREE.InstancedMesh(kind==='cash'?coin:sphere,paint(kind==='cash'?0xf6b23c:kind==='corn'?0xeaba50:0xfff3d7),max);
    this.mesh.count=0; this.mesh.frustumCulled=false; this.mesh.receiveShadow=true; place(parent,this.mesh,x,y,z);
  }
  set(amount:number,per=1) {
    const count=Math.min(this.max,Math.ceil(amount/per)); if(count===this.last)return; this.last=count;
    for(let i=0;i<count;i++){
      if(this.kind==='shelf'){
        // Each of the three trays takes a complete six-egg sale unit at the roadside stand.
        const tray=1-Math.floor(i/6),col=i%3,row=Math.floor((i%6)/3);
        this.mesh.setMatrixAt(i,matrixFor(tray*1.06+(col-1)*.235,.149,(row-.5)*.24,.098,.148,.096));
        continue;
      }
      const col=i%4,row=Math.floor(i/4)%3,layer=Math.floor(i/12);
      const x=(col-1.5)*this.width*.25+Math.sin(i*17)*.024, z=(row-1)*this.width*.22;
      const money=this.kind==='cash',corn=this.kind==='corn';
      this.mesh.setMatrixAt(i,matrixFor(x,(money?.058:corn?.085:.17)+layer*(money?.065:.23),z,money?.16:corn?.079:.15,money?.075:corn?.135:.204,money?.16:corn?.079:.15));
    }
    this.mesh.count=count; this.mesh.instanceMatrix.needsUpdate=true;
  }
}

interface Flight { mesh:THREE.Mesh; from:Vec2; to:Vec2; age:number; duration:number; offset:number; burst:boolean; sliding:boolean; }
interface PreviousActor { x:number; z:number; yaw:number; moving:boolean; }

export class FarmView {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.OrthographicCamera(-14,14,10,-10,.1,180);
  overview=false;
  zoom=1;
  private followZoom=1;
  private readonly sun=new THREE.DirectionalLight(0xffead1,2.19);
  private readonly focus=new THREE.Vector3();
  private readonly ray=new THREE.Raycaster();
  private readonly pick=new THREE.Vector3();
  private width=0;
  private height=0;
  private span=16;
  private baseSpan=16;
  private cargoSpan=0;
  private walletOnBack=true;
  private time=0;
  private resolutionScale=1;
  private pixelRatio=0;
  private projectionDirty=true;
  private previousTick=-1;
  private previousTime=0;
  private renderedTick=-1;
  private readonly previousActors=new Map<string,PreviousActor>();
  private readonly previousMachine=new THREE.Vector2();
  private readonly displayPlayer=new THREE.Vector2();
  private reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly crop:ReturnType<typeof createCornField>;
  private readonly farmers=new Map<string,ReturnType<typeof createFarmer>>();
  private readonly hens:ReturnType<typeof createChicken>[]=[];
  private readonly stock:StockPile;
  private readonly groundEggs:StockPile;
  private readonly bootCoins:StockPile;
  private readonly counters:{stall:ReturnType<typeof createStall>;root:THREE.Object3D; car:THREE.Object3D; eggs:StockPile; money:StockPile; parked:number; serial:number; groundMarks:THREE.Group}[]=[];
  private readonly coop:THREE.Object3D;
  private readonly trough:THREE.Object3D;
  private readonly basket:THREE.Object3D;
  private readonly kit:THREE.Object3D;
  private readonly purse=new THREE.Group();
  private harvester:ReturnType<typeof createHarvester>|null=null;
  private previousMachineActive=false;
  private readonly action:THREE.Mesh;
  private readonly halo:THREE.Mesh;
  private readonly pointer:THREE.Mesh;
  private readonly pad:THREE.Group;
  private readonly buildSign=new BuildSign();
  private readonly districts:Districts;
  private expanded=false;
  private readonly labelTextures:THREE.Texture[]=[];
  private readonly labelMats:THREE.Material[]=[];
  private readonly path:THREE.InstancedMesh;
  private routeSource:Vec2[]|null=null;
  private routeLength=-1;
  private routeRefresh=0;
  private readonly shade:THREE.MeshBasicMaterial;
  private readonly shadePlane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  private readonly fxGeometry=new THREE.IcosahedronGeometry(1,1);
  private readonly flightAvailable:THREE.Mesh[]=[];
  private readonly flights:Flight[]=[];
  private readonly landmarks: {object:THREE.Sprite; near:Vec2}[]=[];
  private readonly activePin=new ActionPin();
  private readonly cutaway=new BuildingCutaway();
  private readonly destination=ring(.39,.072,0xfff8cd);
  private markerTime=0;
  private viewBounds:DOMRect|null=null;
  private readonly viewportChanged=()=>{this.viewBounds=null;this.activePin.invalidate();};
  private readonly observer:ResizeObserver;

  constructor(private canvas:HTMLCanvasElement,world:World) {
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.setClearColor(0xdbe9c0); this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure=1.025;
    this.renderer.shadowMap.enabled=true; this.renderer.shadowMap.type=THREE.PCFShadowMap;
    this.camera.position.copy(cameraOffset);this.camera.lookAt(0,0,0);this.camera.matrixAutoUpdate=false;
    this.scene.fog=new THREE.Fog(0xd6e4d1,59,107);
    const sky=new THREE.HemisphereLight(0xe9f4ff,0xb8aa87,1.22); this.scene.add(sky);
    const sun=place(this.scene,this.sun,5,25,17);
    sun.target.position.set(14,0,9); this.scene.add(sun.target); sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.5,far:65}); sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024,1024); sun.shadow.normalBias=.032; sun.shadow.bias=-.00022;
    const fill=place(this.scene,new THREE.DirectionalLight(0xb1cbdf,.56),24,12,-8); fill.target.position.set(11,0,8); this.scene.add(fill.target);
    this.shade=new THREE.MeshBasicMaterial({map:ink(),transparent:true,depthWrite:false,toneMapped:false});
    this.scene.add(createLandscape());
    this.coop=place(this.scene,createCoop(),11.02,.075,4.39); this.contact(11.1,4.55,8.4,4.9);
    this.coop.traverse(o=>{if(o instanceof THREE.Mesh && !o.material.map)o.material=this.cutaway.material;});
    this.trough=place(this.scene,createTrough(),14.59,.045,4.06);
    this.scene.add(createEggSlide());
    this.stock=new StockPile(this.scene,'corn',30,14.59,.43,4.06,1);
    this.basket=place(this.scene,createBasket(false),12.22,.072,9.58);
    this.groundEggs=new StockPile(this.scene,'egg',48,eggBasket.x,.54,eggBasket.z,.75);
    this.bootCoins=new StockPile(this.scene,'cash',48,BOOT_CASH.x,.14,BOOT_CASH.z,.85);
    place(this.scene,this.purse,BOOT_CASH.x-.39,.07,BOOT_CASH.z-.12);
    const pouch=place(this.purse,new THREE.Mesh(sphere,paint(0xbe8a4a)),0,.33,0);pouch.scale.set(.30,.36,.26);
    const cloth=place(this.purse,new THREE.Mesh(new THREE.CylinderGeometry(.225,.105,.22,10),paint(0xd5a35e)),0,.7,0);cloth.rotation.z=.13;
    const cord=place(this.purse,new THREE.Mesh(new THREE.TorusGeometry(.13,.035,6,12),paint(0x805933)),0,.59,0);cord.rotation.x=Math.PI/2;
    this.crop=createCornField(world.crops.map(p=>p.position)); this.scene.add(this.crop.root);
    this.districts=new Districts(this.cutaway.material,world);this.scene.add(this.districts.root);
    this.kit=place(this.scene,createStallKit(),9.5,.08,13.5);
    for(const [i,kind] of (['car','walk'] as const).entries()) {
      const x=i===0?9.5:21.5,z=i===0?13.5:17.5;
      const stall=createStall(kind,this.cutaway.material,world.stations[i].enabled);
      const root=place(this.scene,stall.root,x,.05,z);
      const car=i===0?createCar(0xe68b57):new THREE.Group(); place(this.scene,car,3.58,.095,12.9);
      if(i===1){const guest=createFarmer('customer');car.add(guest.root);car.position.set(21,.08,19.95);car.rotation.y=Math.PI;}
      const moneyAt=zone(kind+'_cash'); const marks=new THREE.Group(); this.scene.add(marks);
      const money=new StockPile(marks,'cash',30,moneyAt.x,.1,moneyAt.z,.7);
      const eggs=new StockPile(marks,'shelf',18,x,1.19,z+.07);
      // Collection and supply areas show where to stand, while scenery can extend beyond the pad.
      for(const name of ['supply','cash'] as const){const p=zone(kind+'_'+name);place(marks,servicePad(name),p.x,.108,p.z);}
      this.counters.push({stall,root,car,eggs,money,parked:0,serial:-1,groundMarks:marks});
    }
    place(this.scene,servicePad('feed'),feedApproach.x,.13,feedApproach.z);
    place(this.scene,servicePad('egg'),EGG_PICKUP.x,.14,EGG_PICKUP.z);
    this.pad=new THREE.Group(); this.scene.add(this.pad);
    const plan=ring(.91,.115,0xf4c466,.9);this.pad.add(plan);
    this.pad.add(this.buildSign.sprite);
    this.halo=ring(1.12,.068,0xfff0af,.95);this.action=ring(.84,.16,0xf4ad47,.92);this.scene.add(this.halo,this.action);
    this.destination.visible=false;this.destination.material.depthTest=false;this.destination.renderOrder=3;this.scene.add(this.destination);
    this.pointer=new THREE.Mesh(new THREE.OctahedronGeometry(.22),new THREE.MeshStandardMaterial({color:0xffb938,emissive:0xb26d14,emissiveIntensity:.18}));this.scene.add(this.pointer);
    this.path=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,8),new THREE.MeshBasicMaterial({color:0xf9f0c0}),80);this.path.frustumCulled=false;this.path.count=0;this.path.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.scene.add(this.path);
    // These signs stay compact and only appear near their activity or in the overview.
    this.landmark('玉米田',20.05,1.4,1.24,0x586a36);
    this.landmark('鸡舍',10.55,3.31,2.6,0x79533a);
    this.addRegionBoundary('乡间集市',26.15,10.3);
    this.addRegionBoundary('烘焙工坊',23.8,22.2);
    for(let i=0;i<38;i++){
      const mesh=new THREE.Mesh(this.fxGeometry,paint(0xf2c452));mesh.frustumCulled=false;mesh.visible=false;this.scene.add(mesh);this.flightAvailable.push(mesh);
    }
    this.focus.set(world.player.position.x*.60+16.4*.40,0,world.player.position.z*.55+6.3*.45);
    this.observer=new ResizeObserver(this.viewportChanged);this.observer.observe(canvas);window.addEventListener('scroll',this.viewportChanged,{passive:true});
    this.render(world,0);
  }

  private makeLabel(text:string,fg:string,bg:string) {
    const label=glyph(text,fg,bg);
    this.labelMats.push(label.material);this.labelTextures.push(label.material.map!);return label;
  }

  private contact(x:number,z:number,sx:number,sz:number,parent:THREE.Object3D=this.scene) {
    const shadow=new THREE.Mesh(this.shadePlane,this.shade);shadow.scale.set(sx,1,sz);return place(parent,shadow,x,.092,z);
  }

  private landmark(text:string,x:number,z:number,height:number,color:number) {
    const label=this.makeLabel(text,'#fff6db','#'+color.toString(16).padStart(6,'0'));
    label.scale.set(2.65,.663,1);place(this.scene,label,x,height,z);this.landmarks.push({object:label,near:{x,z}});
  }

  private addRegionBoundary(text:string,x:number,z:number) {
    const sign=new THREE.Group();place(this.scene,sign,x,0,z);
    const p=new THREE.Mesh(new THREE.BoxGeometry(.15,1.05,.15),paint(0x886443));place(sign,p,0,.51,0);
    const tag=this.makeLabel(text,'#fff3da','#8a8064');tag.scale.set(2.85,.715,1);place(sign,tag,0,.77,0);
    this.landmarks.push({object:tag,near:{x,z}});
  }

  private bounds() { return this.viewBounds??=this.canvas.getBoundingClientRect(); }

  private fit(align=true):void {
    const b=this.bounds(),w=Math.max(1,Math.round(b.width)),h=Math.max(1,Math.round(b.height));
    const ratio=Math.min(window.devicePixelRatio||1,w<760?1.5:1.65)*this.resolutionScale;
    if(w!==this.width||h!==this.height||ratio!==this.pixelRatio){
      this.renderer.setDrawingBufferSize(w,h,ratio);this.width=w;this.height=h;this.pixelRatio=ratio;this.projectionDirty=true;
    }
    if(this.projectionDirty){
      const aspect=w/h,landscapeWidth=this.overview?(this.expanded?46:34):28;
      const portrait=this.overview?Math.max(18.5,Math.min(43,18.5/aspect)):Math.max(15,Math.min(35,13.8/aspect));
      this.baseSpan=(aspect>1.1?Math.max(12.2,landscapeWidth/aspect):portrait)/this.zoom;
    }
    const span=Math.max(this.baseSpan,this.overview?0:this.cargoSpan);
    if(this.projectionDirty||Math.abs(this.span-span)>.001){
      const aspect=w/h;this.span=span;
      this.camera.top=this.span/2;this.camera.bottom=-this.span/2;this.camera.left=-this.span*aspect/2;this.camera.right=this.span*aspect/2;
      this.camera.updateProjectionMatrix();this.projectionDirty=false;
    }
    if(align)this.alignCamera();
  }

  private alignCamera():void {
    const x=this.focus.x+cameraOffset.x,y=this.focus.y+cameraOffset.y,z=this.focus.z+cameraOffset.z;
    if(this.camera.position.x!==x||this.camera.position.y!==y||this.camera.position.z!==z){
      this.camera.position.set(x,y,z);this.camera.updateMatrix();this.camera.updateMatrixWorld();
    }
  }

  setResolutionScale(scale:number):void {
    if(!Number.isFinite(scale))return;
    this.resolutionScale=THREE.MathUtils.clamp(scale,.5,1);
    // Preserve full-resolution, per-frame shadows at native quality. In a reduced tier
    // the sun shadow still uses 1024 pixels but moves at the simulation frequency.
    this.renderer.shadowMap.autoUpdate=this.resolutionScale>=1;this.renderer.shadowMap.needsUpdate=true;
    this.fit();
  }

  setOverview(overview:boolean):void {
    if(this.overview===overview)return;
    if(overview){this.followZoom=this.zoom;this.zoom=.64;this.cargoSpan=0;this.focus.set(this.expanded?24:14.15,0,this.expanded?19:9.2);}
    else {
      this.zoom=this.followZoom;
      this.focus.set(this.displayPlayer.x*.70+15.2*.30,.62,this.displayPlayer.y*.67+7.4*.33);
    }
    this.overview=overview;this.projectionDirty=true;this.fit();
  }

  zoomBy(factor:number):void {this.zoom=THREE.MathUtils.clamp(this.zoom*factor,.57,1.8);this.projectionDirty=true;this.fit();}

  pan(dx:number,dy:number):boolean {
    if(!this.overview)return false;
    const scale=this.span/Math.max(1,this.height);
    this.focus.x=THREE.MathUtils.clamp(this.focus.x-SQ*scale*(dx+dy/Math.sin(elevation)),-7,43);
    this.focus.z=THREE.MathUtils.clamp(this.focus.z-SQ*scale*(-dx+dy/Math.sin(elevation)),-8,37);
    this.fit();return true;
  }

  screenMovement(x:number,y:number):Vec2 {
    if(!x&&!y)return {x:0,z:0};
    const v={x:(x+y/Math.sin(elevation))*SQ,z:(-x+y/Math.sin(elevation))*SQ};
    const factor=Math.min(1,Math.hypot(x,y))/Math.hypot(v.x,v.z);return {x:v.x*factor,z:v.z*factor};
  }

  screenToGround(x:number,y:number):Vec2 {
    const b=this.bounds();this.ray.setFromCamera(new THREE.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2),this.camera);
    this.ray.ray.intersectPlane(ground,this.pick);return {x:this.pick.x,z:this.pick.z};
  }

  groundToScreen(point:Vec2,height=0):{x:number;y:number} {
    const p=this.pick.set(point.x,height,point.z).project(this.camera),b=this.bounds();return {x:b.left+(p.x+1)*b.width/2,y:b.top+(1-p.y)*b.height/2};
  }

  markDestination(point:Vec2,accepted:boolean):void {
    this.destination.position.set(point.x,.19,point.z);this.destination.material.color.setHex(accepted?0xffffdd:0xd67c5d);
    this.markerTime=.65;this.destination.visible=true;
  }

  screenToAction(x:number,y:number,w:World,goal:Goal,touch:boolean):Vec2 {
    const at=this.screenToGround(x,y);
    // Pick the nearest visible floor pad before buildings. A canopy may project
    // over a different station, particularly in portrait or overview.
    const pads=[feedApproach,EGG_PICKUP];
    if(w.looseCash.cash) pads.push(BOOT_CASH);
    for(const [i,s] of w.stations.entries()) if(s.enabled){const prefix=i?'walk':'car';pads.push(zone(prefix+'_supply'),zone(prefix+'_cash'));}
    const upgrade=nextUpgrade(w)??nextDairy(w);if(upgrade)pads.push(upgrade.position);
    let closest:Vec2|undefined, best=Infinity;
    // The enlarged touch target should never take a tap away from the planted rows.
    const inField=at.x>=16&&at.x<=24&&at.z>=2&&at.z<=10;
    if(inField)return at;
    const radius=Math.max(touch?21:10,.56*this.height/this.span);
    for(const point of pads){
      const center=this.groundToScreen(point,.12),d=Math.hypot((center.x-x),(center.y-y)*1.10);
      if(d<radius && d<best){closest=point;best=d;}
    }
    if(closest)return closest;
    if(upgrade && this.buildSign.sprite.visible && this.pad.visible && this.ray.intersectObject(this.buildSign.sprite,false).length) return upgrade.position;
    const districtPoint=this.districts.hit(this.ray,w);if(districtPoint)return districtPoint;
    const objects=[this.coop,this.trough,this.basket,...(this.kit.visible?[this.kit]:[]),...this.counters.filter(c=>c.root.visible).flatMap(c=>c.stall.hitMeshes())];
    const hit=this.ray.intersectObjects(objects,false)[0];
    if(!hit)return at;
    if(hit.object===this.basket)return {...EGG_PICKUP};
    if(hit.object===this.kit)return {...w.upgrades[0].position};
    if(hit.object===this.trough)return {...feedApproach};
    if(hit.object===this.coop)return {...(w.player.bag.items.corn>0||Math.hypot(goal.target.x-FEED.x,goal.target.z-FEED.z)<1?feedApproach:EGG_PICKUP)};
    const index=this.counters.findIndex(c=>c.root===hit.object.parent||c.root===hit.object.parent?.parent);
    if(index>=0){
      const prefix=index===0?'car':'walk',pay=zone(prefix+'_cash'),supply=zone(prefix+'_supply');
      if(Math.hypot(goal.target.x-pay.x,goal.target.z-pay.z)<.3)return pay;
      return w.player.bag.items.egg>0||w.stations[index].pendingCash===0?supply:pay;
    }
    return at;
  }

  /** Capture only transform data before each fixed simulation tick, including catch-up ticks. */
  beforeStep(w:World):void {
    this.previousTick=w.tick;this.previousTime=w.time;
    this.captureActor(w.player);for(const worker of w.workers)this.captureActor(worker);
    this.previousMachine.set(w.machine.position.x,w.machine.position.z);this.previousMachineActive=w.machine.active;
  }

  private captureActor(a:Actor):void {
    let p=this.previousActors.get(a.id);
    if(!p){p={x:0,z:0,yaw:0,moving:false};this.previousActors.set(a.id,p);}
    p.x=a.position.x;p.z=a.position.z;p.yaw=Math.atan2(a.facing.x,a.facing.z);p.moving=a.moving;
  }

  resetInterpolation(_world:World):void {
    // Pausing, restoring the WebGL context or returning from the background discards the remainder.
    this.previousTick=-1;this.previousActors.clear();this.renderedTick=-1;
    this.renderer.shadowMap.needsUpdate=true;
  }

  private showActor(a:Actor,w:World,alpha:number,dt:number) {
    let figure=this.farmers.get(a.id);
    if(!figure){figure=createFarmer(a.id==='player'?'player':a.job);this.farmers.set(a.id,figure);this.scene.add(figure.root);this.contact(0,0,1.15,.72,figure.root);}
    const old=this.previousActors.get(a.id);
    const x=old?THREE.MathUtils.lerp(old.x,a.position.x,alpha):a.position.x,z=old?THREE.MathUtils.lerp(old.z,a.position.z,alpha):a.position.z;
    figure.root.position.set(x,.09,z);
    if(a.moving||a.id!=='player'||old?.moving){
      const yaw=Math.atan2(a.facing.x,a.facing.z);
      if(old&&alpha<1){const delta=Math.atan2(Math.sin(yaw-old.yaw),Math.cos(yaw-old.yaw));figure.root.rotation.y=old.yaw+alpha*delta;}
      else figure.root.rotation.y=yaw;
    }
    const cash=a.id==='player'?(this.walletOnBack?w.wallet.cash:0):a.cash;
    figure.update(this.time+a.id.length*.22,a.moving,a.bag.items,cash,dt);
    if(a.id==='player'&&w.mode==='harvest'&&!a.moving&&!this.reduced)figure.root.rotation.z=Math.sin(this.time*10)*.042;else figure.root.rotation.z=0;
    return figure;
  }

  private refreshGoal(goal:Goal,w:World) {
    const p=goal.target;const rise=this.reduced?0:Math.sin(this.time*3.4)*.07;
    this.action.position.set(p.x,.22,p.z);this.halo.position.set(p.x,.218,p.z);this.halo.scale.setScalar(1.0+rise*.9);
    this.pointer.position.set(p.x,1.04+rise,p.z);this.pointer.rotation.y=this.time*.9;this.pointer.scale.set(1,1.35,1);
    // The HUD contains the complete instruction; a short tag identifies the object in the world.
    const next=nextUpgrade(w)??nextDairy(w),sameSite=!!next && Math.hypot(next.position.x-p.x,next.position.z-p.z)<.02;
    const building=sameSite?buildPrice(next!):null;
    const text=building?building.name+' · '+building.price:goal.step?['','启动资金','建蛋摊','收玉米','喂料','集蛋','供货','收款'][goal.step]??'':this.actionText(goal,w);
    const player={x:this.displayPlayer.x,z:this.displayPlayer.y};
    const figure=this.farmers.get('player');
    this.activePin.update(text,this.groundToScreen(p,.20),this.groundToScreen(player),this.groundToScreen(player,figure?.stackTop()??2),this.width,this.height);
    this.pad.visible=!!next;
    if(next){
      this.pad.position.set(next.position.x,.14,next.position.z);
      this.buildSign.sprite.visible=!sameSite;
      this.buildSign.update(next,this.span/Math.max(1,this.height));
    }
    for(const {object,near} of this.landmarks){const gap=Math.hypot(near.x-p.x,near.z-p.z);object.visible=gap>3.0&&(this.overview||Math.hypot(near.x-this.focus.x,near.z-this.focus.z)<10.3);}
  }

  private actionText(goal:Goal,w:World):string {
    const near=(point:Vec2)=>Math.hypot(point.x-goal.target.x,point.z-goal.target.z)<.7;
    if(near(BOOT_CASH)&&w.looseCash.cash)return '启动资金';
    const next=nextUpgrade(w)??nextDairy(w);if(next&&near(next.position))return goal.title;
    const activity=this.districts.actionAt(goal.target,w);if(activity)return activity;
    if(near(feedApproach)||near(FEED))return '喂料';if(near(EGG_PICKUP))return '集蛋';
    for(const type of ['walk','car']){if(near(zone(type+'_cash')))return '收款';if(near(zone(type+'_supply')))return '供货';}
    return goal.title.includes('玉米')?'收玉米':goal.title;
  }

  onEvent(e:FxEvent):void {
    const receiver=e.receiver?this.farmers.get(e.receiver):undefined;
    if(receiver?.pickup && !(e.receiver==='player' && e.item==='cash' && !this.walletOnBack)){
      const source=new THREE.Vector3(e.from.x,e.item==='corn'?.96:e.item==='cash'?.18:.65,e.from.z);
      if(e.item==='egg' && e.from.x===EGG_PICKUP.x && e.from.z===EGG_PICKUP.z)source.copy(eggBasket).y+=.16;
      receiver.pickup(e.item,e.amount,source,this.reduced);return;
    }
    if(this.reduced)return;
    const burst=e.kind==='build',sliding=e.item==='egg'&&e.from.z===5&&e.to.z===8&&Math.abs(e.from.x-e.to.x)<.01,n=burst?8:Math.min(2,e.amount);
    for(let i=0;i<n;i++){
      const mesh=this.flightAvailable.pop();if(!mesh)return;
      const shade=burst?0xffd769:e.item==='cash'?0xf6b13e:e.item==='egg'?0xfff2ce:e.item==='corn'?0xf4b938:0xe3ad63;
      mesh.material=paint(shade);mesh.visible=true;mesh.geometry=sliding?sphere:this.fxGeometry;
      mesh.scale.set(e.item==='cash'?.18:sliding?.15:.12,burst?.16:e.item==='cash'?.076:sliding?.204:.19,sliding?.15:.12);
      this.flights.push({mesh,from:{...e.from},to:{...e.to},age:sliding?-.07*(Math.round((e.from.x-9)/.7)%6):-i*.035,duration:burst?.74:sliding?1.12:.38,offset:i,burst,sliding});
    }
  }

  render(w:World,dt:number,goal?:Goal,fraction=1):void {
    this.time+=Math.max(0,Math.min(.12,dt));
    const consecutive=w.tick===this.previousTick+1&&this.previousTick>=0;
    const alpha=consecutive?THREE.MathUtils.clamp(fraction,0,1):1;
    const presentTime=consecutive?THREE.MathUtils.lerp(this.previousTime,w.time,alpha):w.time;
    const newTick=w.tick!==this.renderedTick;this.renderedTick=w.tick;
    if(newTick)this.walletOnBack=!bankOpen(w);
    if(newTick&&!this.renderer.shadowMap.autoUpdate)this.renderer.shadowMap.needsUpdate=true;
    const old=this.previousActors.get(w.player.id),player=w.player.position;
    this.displayPlayer.set(old?THREE.MathUtils.lerp(old.x,player.x,alpha):player.x,old?THREE.MathUtils.lerp(old.z,player.z,alpha):player.z);
    const playerFigure=this.showActor(w.player,w,alpha,dt);
    const towerTop=playerFigure.stackTop()+playerFigure.root.position.y;
    const tall=towerTop>2.5;
    if(!this.overview){
      const a=1-Math.exp(-Math.max(0,dt)*6.8);
      const target=w.navigationTarget??goal?.target??player;
      const dx=target.x-player.x,dz=target.z-player.z,dist=Math.hypot(dx,dz);
      const lead=Math.min(w.navigationTarget ? .28 : .13,1.7/Math.max(1,dist));
      const px=this.displayPlayer.x,pz=this.displayPlayer.y;
      const x=px+THREE.MathUtils.clamp((15.2-px)*.30,-2.0,2.0)+dx*lead,z=pz+THREE.MathUtils.clamp((7.4-pz)*.33,-1.9,1.9)+dz*lead;
      this.focus.x=THREE.MathUtils.lerp(this.focus.x,x,a);this.focus.z=THREE.MathUtils.lerp(this.focus.z,z,a);
      // A fully laden basket only widens very close zooms where the complete tower cannot otherwise fit.
      const extent=tall?towerTop*Math.cos(elevation):0;
      this.cargoSpan=Math.max(extent/.94,THREE.MathUtils.lerp(this.cargoSpan,extent/.77,a));
    }
    if(Math.abs(this.sun.target.position.x-this.focus.x)>5 || Math.abs(this.sun.target.position.z-this.focus.z)>5){
      const x=Math.round(this.focus.x/4)*4,z=Math.round(this.focus.z/4)*4;
      this.sun.target.position.set(x,0,z);this.sun.position.set(x-9,25,z+8);
      this.renderer.shadowMap.needsUpdate=true;
    }
    this.fit(this.overview);
    if(!this.overview){
      // Both measurements use the camera's vertical axis in world units. Keep the tower tip clear
      // of the top edge and the farmer's feet in frame without changing any world-space geometry.
      const toe=-Math.sin(elevation)*SQ*(this.displayPlayer.x-this.focus.x+this.displayPlayer.y-this.focus.z);
      const vertical=Math.cos(elevation),tip=toe+towerTop*vertical;
      const target=Math.max(.62,tall?(tip-this.span*.36)/vertical:0);
      const minimum=tall?Math.max(0,(tip-this.span*.465)/vertical):0;
      const maximum=Math.max(0,(toe+this.span*.45)/vertical);
      const eased=THREE.MathUtils.lerp(this.focus.y,target,1-Math.exp(-Math.max(0,dt)*5.5));
      this.focus.y=Math.min(maximum,Math.max(eased,minimum));this.alignCamera();
    }
    this.expanded=unlocked(w,'market_land');this.districts.update(w,presentTime,dt);
    for(const worker of w.workers){const actor=this.showActor(worker,w,alpha,dt);if(newTick)this.districts.workerCart(w,worker.id,actor.root);}
    if(newTick){
      if(this.farmers.size>w.workers.length+1){
        for(const [id,figure] of this.farmers)if(id!=='player'&&!w.workers.some(a=>a.id===id)){figure.root.removeFromParent();figure.dispose();this.farmers.delete(id);this.previousActors.delete(id);}
      }
      for(let i=0;i<w.crops.length;i++)this.crop.setGrowth(i,THREE.MathUtils.clamp(1-(w.crops[i].readyAt-w.time)/tuning.farm.regrowSeconds,0,1));
      this.crop.flush();
    }
    for(let i=0;i<Math.max(this.hens.length,w.production.length);i++){
      if(!this.hens[i]){const chicken=createChicken();this.hens.push(chicken);this.scene.add(chicken.root);this.contact(0,0,.61,.46,chicken.root);}
      const hen=this.hens[i],t=this.reduced?i:this.time*.39+i*1.74,col=i%6,row=Math.floor(i/6),active=w.feed.items.corn>0;
      hen.root.visible=i<w.production.length;if(!hen.root.visible)continue;
      const x=8.36+col*.91+Math.sin(t*.67)*.18,z=6.82+row*.66+(i%2)*.58+Math.cos(t*.82)*.2;
      hen.root.position.set(x,.11,z);hen.root.rotation.y=active?.9+Math.sin(t)*.32:.8+Math.sin(t)*.86;hen.update(this.reduced?i:this.time+i,active);
    }
    this.bootCoins.set(w.looseCash.cash,2);this.purse.visible=w.looseCash.cash>0;this.groundEggs.set(w.ground.items.egg);this.stock.set(w.feed.items.corn,3);

    if(w.machine.active){
      if(!this.harvester){this.harvester=createHarvester();this.scene.add(this.harvester.root);}
      const p=w.machine.position,hasPrevious=consecutive&&this.previousMachineActive;
      const dx=hasPrevious?p.x-this.previousMachine.x:0,dz=hasPrevious?p.z-this.previousMachine.y:0,moving=dx*dx+dz*dz>1e-8;
      this.harvester.root.visible=true;this.harvester.root.position.set(p.x-dx*(1-alpha),.16,p.z-dz*(1-alpha));
      if(moving)this.harvester.root.rotation.y=Math.atan2(dx,dz);
      this.harvester.update(this.time,moving);
    }else if(this.harvester)this.harvester.root.visible=false;
    this.counters.forEach((view,i)=>{
      const station=w.stations[i],build=view.stall.update(station.enabled,dt,this.reduced);
      if(i===0){this.kit.visible=build<.30;this.kit.scale.y=1-THREE.MathUtils.smoothstep(build,0,.30);}
      view.car.visible=station.enabled;view.groundMarks.visible=build>=.51;
      if(!station.enabled){view.serial=-1;return;}
      if(station.serial!==view.serial){view.parked=w.time;view.serial=station.serial;}
      const arriving=THREE.MathUtils.smoothstep(presentTime-view.parked,0,1.8);
      if(i===0)view.car.position.z=12.8-(1-arriving)*5.2;else view.car.position.x=21.4+(1-arriving)*2.7;
      view.eggs.set(station.stock.items.egg);view.money.set(station.pendingCash,2);
    });
    const objective=goal??getGoal(w);
    this.cutaway.update(player.x,player.z,towerTop,objective.target);
    this.refreshGoal(objective,w);
    if(this.markerTime>0){this.markerTime=Math.max(0,this.markerTime-dt);this.destination.visible=this.markerTime>0;this.destination.scale.setScalar(.85+(1-this.markerTime/.65)*.8);this.destination.material.opacity=Math.min(1,this.markerTime*4);}

    const path=w.navigationTarget?w.player.path:null;
    if(path!==this.routeSource||(path?.length??0)!==this.routeLength||(path && this.time>=this.routeRefresh)){
      this.routeRefresh=this.time+.12;
      this.routeSource=path;this.routeLength=path?.length??0;let points=0;
      if(path){
        let start:Vec2=w.player.position;
        for(const end of path){
          const dx=end.x-start.x,dz=end.z-start.z,distance=Math.hypot(dx,dz);
          for(let d=.55;d<distance && points<80;d+=.64)
            this.path.setMatrixAt(points++,matrixFor(start.x+dx*d/distance,.165,start.z+dz*d/distance,.073,.021,.073));
          start=end;if(points===80)break;
        }
      }
      this.path.count=points;if(points)this.path.instanceMatrix.needsUpdate=true;
    }
    for(let i=this.flights.length-1;i>=0;i--){
      const fx=this.flights[i];fx.age+=dt;const t=THREE.MathUtils.clamp(fx.age/fx.duration,0,1),arc=Math.sin(t*Math.PI);
      if(fx.burst){const angle=fx.offset*Math.PI*.765;fx.mesh.position.set(fx.from.x+Math.cos(angle)*t*1.45,.17+arc*(1.1+fx.offset*.11),fx.from.z+Math.sin(angle)*t*1.45);}
      else if(fx.sliding){
        // Real production emits one egg. Let the model roll down the coop chute before its short drop into the basket.
        if(t<.82)fx.mesh.position.lerpVectors(slideStart,slideEnd,(t/.82)**1.45);
        else {const drop=(t-.82)/.18;fx.mesh.position.lerpVectors(slideEnd,eggBasket,drop);fx.mesh.position.y+=Math.sin(drop*Math.PI)*.1;}
      }
      else fx.mesh.position.set(THREE.MathUtils.lerp(fx.from.x,fx.to.x,t),.38+arc*1.02,THREE.MathUtils.lerp(fx.from.z,fx.to.z,t));
      fx.mesh.rotation.set(t*4,t*6,0);if(t>=1){fx.mesh.visible=false;this.flightAvailable.push(fx.mesh);this.flights.splice(i,1);}
    }
    this.renderer.render(this.scene,this.camera);
  }

  dispose():void {
    this.observer.disconnect();window.removeEventListener('scroll',this.viewportChanged);
    for(const figure of this.farmers.values())figure.dispose();
    this.districts.dispose();this.buildSign.dispose();
    for(const c of this.counters)c.stall.dispose();
    this.cutaway.material.dispose();this.destination.geometry.dispose();this.destination.material.dispose();
    for(const t of this.labelTextures)t.dispose();for(const m of this.labelMats)m.dispose();
    this.crop.dispose();this.shade.map?.dispose();this.renderer.dispose();
  }
}
