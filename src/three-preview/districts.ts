import {districtGround,flowerBorder} from './district-ground.ts';
import * as THREE from 'three';
import type {Vec2} from '../domain/contracts.ts';
import {unlocked} from '../domain/world.ts';
import type {World} from '../domain/world.ts';
import {chapterConfig as market} from '../domain/chapter2.ts';
import {bakeryConfig as bakery} from '../domain/bakery.ts';
import {dairyOpen,dairyPoints as dp} from '../domain/dairy.ts';
import {ATM} from '../domain/finance.ts';
import {ORDER_POINT} from '../domain/orders.ts';
import {box,crate,cylinder,prop} from './art-builder.ts';
import {brickOven,colors,cow,cowShed,dairyPress,deliveryTruck,flourMill,goodsStack,mount,nameplate,wheatField,workTable} from './art-districts.ts';
import type {DisplayItem} from './art-districts.ts';
import {createFence,createTrough,createFarmer} from './models.ts';
import {createStall} from './art-stall.ts';
import {servicePad} from './service-pads.ts';
import {cartLevel} from '../domain/dispatch.ts';

type Action={at:Vec2;title:string; object:THREE.Object3D;enabled:(w:World)=>boolean};
export function regionName(w:World){
  if(dairyOpen(w)&&w.player.position.x>25.5&&w.player.position.z>18.3)return '第四章 ／ 奶牛牧场';
  if(w.player.position.z>18.3&&unlocked(w,'bakery_land'))return '第三章 ／ 烘焙工坊';
  if(w.player.position.x>25.5&&unlocked(w,'market_land'))return '第二章 ／ 乡间集市';
  return '第一章 ／ 鸡蛋农场';
}
export class Districts{
  readonly root=new THREE.Group();
  readonly actions:Action[]=[];
  private updateParts:((w:World,t:number,dt:number)=>void)[]=[];
  private market=new THREE.Group();private bakery=new THREE.Group();private dairy=new THREE.Group();
  private carts=new Map<string,THREE.Object3D>();
  private staticTiles=new THREE.Object3D();
  private shops:ReturnType<typeof createStall>[]=[];
  constructor(private material:THREE.MeshStandardMaterial,initial:World){
    this.root.add(this.market,this.bakery,this.dairy,this.staticTiles);
    const open=(id:string)=>(w:World)=>unlocked(w,id);
    const dairyPressOpen=(w:World)=>!!w.dairy?.upgrades[1].unlocked;
    const M=market.points,B=bakery.points;
    this.market.add(districtGround('market',33.6,9.325,15.5,17.95));
    this.bakery.add(districtGround('bakery',16.4,28.6,19.2,15.05));
    this.dairy.add(districtGround('dairy',33.3,27.7,15.6,18.8));
    const border=(parent:THREE.Group,x:number,z:number,turn=0)=>{mount(parent,flowerBorder(),x,.04,z).rotation.y=turn;};
    border(this.market,27.4,7.2,1.2);border(this.market,34.3,15.8);border(this.market,38.6,2.5);
    border(this.bakery,8.5,28.6,1.4);border(this.bakery,23.2,23.4,1.4);border(this.bakery,22.1,34.8);
    border(this.dairy,26.6,21.9,1.4);border(this.dairy,34.7,20.6);border(this.dairy,34.6,35.1);
    const fence=(parent:THREE.Group,x:number,z:number,length:number,turn=0)=>{const m=createFence(length);mount(parent,m,x,.06,z);m.rotation.y=turn;};
    fence(this.dairy,30.8,18.97,8.7);fence(this.dairy,27,20.9,3.8,Math.PI/2);fence(this.dairy,39.8,21.8,4.9,Math.PI/2);
    fence(this.market,33,1.6,9);fence(this.bakery,7.5,24.3,5.9,Math.PI/2);
    const building=(parent:THREE.Object3D,obj:THREE.Object3D,p:Vec2,enabled:Action['enabled'],at:Vec2,title:string)=>{
      obj.traverse(child=>{if(child instanceof THREE.Mesh && child.material.vertexColors && !child.material.map)child.material=this.material;});
      mount(parent,obj,p.x,.08,p.z);this.actions.push({object:obj,enabled,at,title});
      let was=enabled(initial),age=1;
      this.updateParts.push((w,_t,dt)=>{
        obj.visible=enabled(w);
        if(obj.visible&&!was)age=0;
        was=obj.visible;
        if(obj.visible && age<1){age=Math.min(1,age+dt*1.8);obj.scale.y=THREE.MathUtils.smootherstep(age,0,1);}
      });return obj;
    };
    const station=(parent:THREE.Object3D,at:Vec2,title:string,item:DisplayItem,enabled:Action['enabled'],amount?:(w:World)=>number)=>{
      const slot=mount(parent,new THREE.Group(),at.x,.09,at.z);
      slot.add(servicePad(item==='corn'?'feed':item));
      const stand=mount(slot,prop('roadside-peg',p=>box(p,0,.34,0,.07,.70,.07,colors.wood)),-.53,0,-.44);
      nameplate(stand,title,0,.73,0,1.16).rotation.y=Math.PI/4;
      const stack=amount?goodsStack(slot,item,.40,.14,-.28):undefined;
      this.actions.push({object:slot,title,at,enabled});
      this.updateParts.push(w=>{slot.visible=enabled(w);if(slot.visible&&stack&&amount)stack(amount(w));});
    };
    const shop=(parent:THREE.Group,at:Vec2,label:string,item:'gift'|'cake'|'milk',enabled:Action['enabled'],supply:Vec2,amount:(w:World)=>number)=>{
      const s=createStall('walk',this.material,enabled(initial),label,item);this.shops.push(s);
      mount(parent,s.root,at.x,.07,at.z);s.root.scale.set(.70,.80,.82);
      const stack=goodsStack(s.root,item,item==='milk'?-.55:0,1.35,.12);
      const cheeseDisplay=item==='milk'?goodsStack(s.root,'cheese',.64,1.35,.12):null;
      this.actions.push({object:s.root,title:label,at:supply,enabled});
      const guest=createFarmer('customer');
      mount(parent,guest.root,at.x+.42,.08,at.z+1.10);
      const parcel=goodsStack(guest.root,item,.68,.63,.40);
      let previousSales=item==='gift'?initial.chapter.retailSold:item==='cake'?initial.bakery.sold:(initial.dairy?.milkSold??0)+(initial.dairy?.cheeseSold??0);
      const cheeseParcel=item==='milk'?goodsStack(guest.root,'cheese',.68,.63,.40):null;
      let previousCheese=initial.dairy?.cheeseSold??0,carryingCheese=false,departure=0;
      this.updateParts.push((w,t,dt)=>{
        const ready=s.update(enabled(w),dt,false),available=ready>.75?amount(w):0;
        const cheeses=item==='milk'&&ready>.75?(w.dairy?.cheeseStock??0):0;
        stack(available-cheeses);cheeseDisplay?.(cheeses);
        const sales=item==='gift'?w.chapter.retailSold:item==='cake'?w.bakery.sold:(w.dairy?.milkSold??0)+(w.dairy?.cheeseSold??0);
        if(sales>previousSales){departure=1;carryingCheese=item==='milk' && (w.dairy?.cheeseSold??0)>previousCheese;}
        previousSales=sales;previousCheese=w.dairy?.cheeseSold??0;
        departure=Math.max(0,departure-dt*1.25);guest.root.visible=ready===1 && (available>0||departure>0);
        if(guest.root.visible){
          const stride=departure>0?1-departure:0;
          guest.root.position.set(at.x+.42+stride*1.45,.08,at.z+1.10+stride*.27);
          guest.root.rotation.y=departure>0?1.39:Math.PI;
          guest.update(t,departure>0);parcel(departure>0&&!carryingCheese?1:0);cheeseParcel?.(departure>0&&carryingCheese?1:0);
        }
      });
    };
    building(this.market,workTable(),market.buildings[0].center,open('pack_table'),M.input,'包装台投蛋');
    station(this.market,M.input,'投入鸡蛋','egg',open('pack_table'),w=>w.chapter.input.items.egg);
    station(this.market,M.output,'取礼盒','gift',open('pack_table'),w=>w.chapter.output.items.gift);
    shop(this.market,market.buildings[1].center,'田园礼铺','gift',open('gift_stall'),M.supply,w=>w.chapter.stock.items.gift);
    station(this.market,M.supply,'礼盒上架','gift',open('gift_stall'));station(this.market,M.cash,'礼铺收款','cash',open('gift_stall'),w=>w.chapter.pendingCash);
    const lorry=building(this.market,deliveryTruck(),market.buildings[2].center,open('wholesale'),M.loading,'货车装箱');
    const truckLoad=goodsStack(lorry,'gift',.70,.81,0);
    this.updateParts.push(w=>{lorry.visible=unlocked(w,'wholesale')&&w.chapter.truck.cooldown<=0;truckLoad(w.chapter.truck.loaded);});
    station(this.market,M.loading,'批发装箱','gift',open('wholesale'));station(this.market,M.truckCash,'批发货款','cash',open('wholesale'),w=>w.chapter.truck.pendingCash);
    const mill=flourMill();building(this.bakery,mill.root,bakery.buildings[0].center,open('mill'),B.millInput,'磨坊投麦');
    this.updateParts.push((w,_t,dt)=>{if(w.bakery.millInput.items.wheat>=3)mill.blades.rotation.z-=dt*1.85;});
    building(this.bakery,brickOven(),bakery.buildings[1].center,open('oven'),B.flourInput,'蛋糕烤炉');
    const wheat=wheatField();this.bakery.add(wheat);const seed=new THREE.Object3D();let wheatTick=-1;
    const bed=mount(this.bakery,prop('wheat-soil',p=>{
      box(p,0,.03,0,5.7,.12,5.7,0xa37c50);for(let i=0;i<5;i++)ovalRow(p,i);
    }),10.7,.03,22.7);
    this.updateParts.push(w=>{bed.visible=wheat.visible=unlocked(w,'wheat_field');if(!wheat.visible||w.tick===wheatTick)return;wheatTick=w.tick;
      w.bakery.crops.forEach((c,i)=>{const h=THREE.MathUtils.clamp(1-(c.readyAt-w.time)/bakery.field.regrowSeconds,.12,1);seed.position.set(c.position.x,.15,c.position.z);seed.rotation.y=i*.53;seed.scale.set(.83,h,.83);seed.updateMatrix();wheat.setMatrixAt(i,seed.matrix);});
      wheat.instanceMatrix.needsUpdate=true;wheat.frustumCulled=false;
    });
    station(this.bakery,B.millInput,'投小麦','wheat',open('mill'),w=>w.bakery.millInput.items.wheat);
    station(this.bakery,B.flourOutput,'取面粉','flour',open('mill'),w=>w.bakery.flour.items.flour);
    station(this.bakery,B.flourInput,'投面粉','flour',open('oven'),w=>w.bakery.ovenFlour.items.flour);
    station(this.bakery,B.eggInput,'烤炉投蛋','egg',open('oven'),w=>w.bakery.ovenEgg.items.egg);
    station(this.bakery,B.cakeOutput,'取蛋糕','cake',open('oven'),w=>w.bakery.cakes.items.cake);
    shop(this.bakery,bakery.buildings[2].center,'麦香饼屋','cake',open('cake_stall'),B.cakeSupply,w=>w.bakery.stock.items.cake);
    station(this.bakery,B.cakeSupply,'蛋糕上架','cake',open('cake_stall'));station(this.bakery,B.cash,'饼屋收款','cash',open('cake_stall'),w=>w.bakery.pendingCash);
    building(this.dairy,cowShed(),{x:30.75,z:20.4},dairyOpen,dp.feed,'给奶牛添料');
    mount(this.dairy,createTrough(),30.1,.09,21.48);
    for(let i=0;i<2;i++){
      const animal=cow(!!i);mount(this.dairy,animal.root,30.7+i*2.05,.14,21.24-i*.12);
      animal.root.rotation.y=-.55-i*.32;
      this.updateParts.push((w,t)=>{animal.root.visible=i===0||!!w.dairy?.upgrades[2].unlocked;
        animal.head.rotation.x=(w.dairy?.feed??0)>0?.28+.22*Math.sin(t*2.5+i):Math.sin(t*1.6+i)*.075;
        animal.head.rotation.y=.12*Math.sin(t*.92+i);
      });
    }
    building(this.dairy,dairyPress(),{x:37.25,z:25.8},dairyPressOpen,dp.vat,'奶酪坊投奶');
    shop(this.dairy,{x:32.3,z:34.5},'牧场乳品铺','milk',dairyOpen,dp.shelf,w=>(w.dairy?.milkStock??0)+(w.dairy?.cheeseStock??0));
    const silo=prop('feed-silo',g=>{
      for(const x of [-.42,.42])for(const z of [-.40,.40])box(g,x,.33,z,.12,.61,.12,colors.wood);
      cylinder(g,0,1.18,0,.66,.66,1.54,0xbdc9ae,14);
      for(const y of [.59,1.12,1.72])cylinder(g,0,y,0,.685,.685,.045,colors.teal,14);
      cylinder(g,0,2.12,0,.12,.77,.42,colors.teal,14);
      box(g,0,.54,.57,.40,.27,.24,colors.wood);
    });mount(this.dairy,silo,27.40,.06,22.85);
    station(this.dairy,dp.grain,'取储备玉米','corn',dairyOpen);
    station(this.dairy,dp.feed,'牛槽添料','corn',dairyOpen,w=>w.dairy!.feed);station(this.dairy,dp.milk,'收鲜奶','milk',dairyOpen,w=>w.dairy!.milk);
    station(this.dairy,dp.vat,'倒入鲜奶','milk',dairyPressOpen,w=>w.dairy!.vat);station(this.dairy,dp.cheese,'取奶酪','cheese',dairyPressOpen,w=>w.dairy!.cheese);
    station(this.dairy,dp.shelf,'乳品上架','milk',dairyOpen);station(this.dairy,dp.till,'乳品收款','cash',dairyOpen,w=>w.dairy!.cash);
    station(this.staticTiles,ATM,'ATM 存款','cash',open('bank_atm'));
    station(this.staticTiles,ORDER_POINT,'订单交货','gift',w=>!!w.orders.active);
  }
  update(w:World,time:number,dt:number){
    this.market.visible=unlocked(w,'market_land');this.bakery.visible=unlocked(w,'bakery_land');this.dairy.visible=dairyOpen(w);
    for(const update of this.updateParts)update(w,time,dt);
  }
  actionAt(p:Vec2,w:World){return this.actions.find(a=>a.enabled(w)&&Math.hypot(a.at.x-p.x,a.at.z-p.z)<.05)?.title;}
  hit(ray:THREE.Raycaster,w:World):Vec2|undefined{
    const active=this.actions.filter(a=>a.enabled(w)&&a.object.visible);
    const hit=ray.intersectObjects(active.map(a=>a.object),true).find(h=>{for(let o:THREE.Object3D|null=h.object;o;o=o.parent)if(!o.visible)return false;return true;});
    if(!hit)return;
    for(let o:THREE.Object3D|null=hit.object;o;o=o.parent){const a=active.find(a=>a.object===o);if(a)return a.at;}
  }
  workerCart(w:World,id:string,figure:THREE.Object3D){
    if(this.carts.has(id))return;
    const a=w.workers.find(a=>a.id===id);if(!a||!cartLevel(w,a))return;
    const cart=prop('staff-pushcart',p=>{
      crate(p,0,.21,0,.63,.31,.58);for(const x of [-.36,.36]){
        const tire=cylinder(p,x,.17,-.03,.15,.15,.07,colors.iron,10);tire.rotation.z=Math.PI/2;
        box(p,x,.41,.31,.043,.054,.48,colors.wood);
      }
    });mount(figure,cart,0,0,-.84);this.carts.set(id,cart);
  }
  dispose(){this.shops.forEach(s=>s.dispose());}
}
function ovalRow(p:THREE.Group,i:number){box(p,(i-2)*1.1,.14,0,.40,.15,5.42,0xaf895e);}
