import type {DairyItem,Vec2} from './contracts.ts';
import {inventoryUsed} from './economy.ts';
import {bakeryGoal} from './bakery.ts';
import {availableCash,incomeAccount,spendCash,cashSources} from './finance.ts';
import type {FarmUpgrade,World,Goal} from './world.ts';

export const dairyPoints={
  gate:{x:25,z:29},grain:{x:28,z:23.8},feed:{x:30,z:22},milk:{x:33,z:23.8},vat:{x:36,z:28.2},
  cheese:{x:38.8,z:28.2},shelf:{x:31,z:32.5},till:{x:34,z:33.5},
};
export const dairyLand={x:25.5,z:18.3,width:15,height:17.2};
export const dairyBuildings=[
  {id:'pasture',x:28,z:19.4,width:5.5,height:2}, {id:'pasture',x:30.8,z:34,width:3,height:1.1},
  {id:'creamery',x:35.6,z:24.8,width:3.4,height:2}
];
const sites=[
  {id:'pasture',label:'开设奶牛牧场',cost:600,position:dairyPoints.gate},
  {id:'creamery',label:'建造奶酪坊',cost:360,position:{x:35,z:29.5}},
  {id:'second_cow',label:'添置第二头奶牛',cost:420,position:{x:28,z:24.5}},
];
export function createDairy(){
  return {upgrades:sites.map(s=>({...s,position:{...s.position},paid:0,unlocked:false,requires:[]})),
    feed:0,milk:0,vat:0,cheese:0,milkStock:0,cheeseStock:0,cash:0,produced:0,pressed:0,milkSold:0,cheeseSold:0,
    milking:0,pressing:0,selling:0,interaction:0,action:''};
}
export type DairyState=ReturnType<typeof createDairy>;
export const dairyOpen=(w:World)=>!!w.dairy?.upgrades[0].unlocked;
export function nextDairy(w:World):FarmUpgrade|undefined{
  const d=w.dairy;if(!d||!w.upgrades.find(u=>u.id==='cake_stall')?.unlocked)return;
  if(!d.upgrades[0].unlocked)return d.upgrades[0];
  if(!d.upgrades[1].unlocked)return d.milkSold>=3?d.upgrades[1]:undefined;
  if(!d.upgrades[2].unlocked&&d.cheeseSold>=1)return d.upgrades[2];
}
export function dairyGoal(w:World):Goal|null{
  const d=w.dairy;if(!d||!w.upgrades.find(u=>u.id==='cake_stall')?.unlocked)return null;
  const goal=(title:string,detail:string,target:Vec2)=>({title,detail,target,stage:'第四章 · 奶牛牧场'});
  const build=nextDairy(w),stock=w.player.bag.items;
  if(build&&availableCash(w)>=build.cost-build.paid)return goal(build.label!, '站进建设圈付款。',build.position);
  if(!dairyOpen(w)){
    if(!build)return null;
    const missing=build.cost-build.paid-availableCash(w);
    const cash=cashSources(w).filter(s=>s.amount>0).sort((a,b)=>b.amount-a.amount)[0];
    if(cash && !stock.cake)return goal('收货款，为牧场攒钱','开牧场还差 '+missing+' 元，这处有 '+cash.amount+' 元可领。',cash.at);
    const job=bakeryGoal(w);
    return job?{...job,detail:job.detail+'。开牧场还差 '+missing+' 元。',stage:'第三章 · 烘焙工坊'}:null;
  }
  if(d.cash)return goal('领取乳品货款','到牛奶铺的收银台收款。',dairyPoints.till);
  if(stock.cheese)return goal('给牛奶铺送奶酪','每轮奶酪售价 78 元。',dairyPoints.shelf);
  if(d.cheese)return goal('取出压好的奶酪','到奶酪架取成品。',dairyPoints.cheese);
  if(stock.milk && d.upgrades[1].unlocked && d.vat<2)return goal('给奶酪坊送奶','每 2 瓶鲜奶压成 1 轮奶酪。',dairyPoints.vat);
  if(stock.milk)return goal('送鲜奶去牛奶铺','每瓶鲜奶售价 28 元。',dairyPoints.shelf);
  if(inventoryUsed(w.player.bag)>=w.player.bag.capacity && !stock.corn){const job=bakeryGoal(w);if(job)return {...job,stage:'第三章 · 烘焙工坊'};}
  if(d.milk && inventoryUsed(w.player.bag)<w.player.bag.capacity)return goal('收取鲜奶','到牛棚旁的奶罐取奶。',dairyPoints.milk);
  if(stock.corn && (stock.corn>=8 || w.feed.items.corn<=12 || inventoryUsed(w.player.bag)>=w.player.bag.capacity))return goal('给奶牛添料','2 份玉米产 1 瓶鲜奶。',dairyPoints.feed);
  if(d.vat>=2)return goal('等待奶酪出模','压制一轮约需 4 秒。',dairyPoints.cheese);
  if(d.feed>=2)return goal('等奶牛产奶',d.upgrades[2].unlocked?'两头奶牛每 1.5 秒产 1 瓶。':'第一头奶牛每 3 秒产 1 瓶。',dairyPoints.milk);
  if(d.milkStock||d.cheeseStock)return goal('等顾客买乳品','牛奶铺营业中。',dairyPoints.till);
  if(w.feed.items.corn>12 && inventoryUsed(w.player.bag)<w.player.bag.capacity)return goal('到谷仓取玉米','谷仓与鸡场共用饲料库存，给鸡留 12 份。',dairyPoints.grain);
  if(stock.corn)return goal('给奶牛添料','2 份玉米产 1 瓶鲜奶。',dairyPoints.feed);
  if(stock.egg||stock.cake||stock.gift||stock.wheat||stock.flour){const job=bakeryGoal(w);if(job)return {...job,stage:'第三章 · 烘焙工坊'};}
  return goal('收玉米喂奶牛','回田里收一筐玉米，带到牛棚。',w.crops.find(c=>c.readyAt<=w.time)?.position??w.crops[0].position);
}
export function stepDairy(w:World,dt:number){
  const d=w.dairy;if(!d)return;
  const site=nextDairy(w),p=w.player.position,bag=w.player.bag;
  const near=(a:Vec2)=>Math.hypot(a.x-p.x,a.z-p.z)<.88;
  const open=d.upgrades[0].unlocked, press=d.upgrades[1].unlocked;
  const action=site&&near(site.position)?site.id:!open?'':near(dairyPoints.grain)?'grain':near(dairyPoints.feed)?'feed':near(dairyPoints.milk)?'milk':press&&near(dairyPoints.vat)?'vat':press&&near(dairyPoints.cheese)?'cheese':near(dairyPoints.shelf)?'shelf':near(dairyPoints.till)?'till':'';
  if(d.action!==action){d.action=action;d.interaction=0;}
  if(action)d.interaction+=dt;
  if(action && d.interaction>=.18){
    d.interaction-=.18;
    const event=(item:DairyItem|'corn'|'cash',n:number,from:Vec2,to:Vec2)=>{
      if(n)w.events.push({kind:'item',item,amount:n,from:{...from},to:{...to},receiver:to===p?w.player.id:undefined});
    };
    if(site&&action===site.id){
      const n=Math.min(availableCash(w),site.cost-site.paid,36);
      spendCash(w,n);site.paid+=n;event('cash',n,p,site.position);
      if(site.paid===site.cost){site.unlocked=true;w.events.push({kind:'build',item:'cash',amount:site.cost,from:site.position,to:site.position});}
    }else if(action==='grain'){
      const n=Math.min(4, Math.max(0,w.feed.items.corn-12),bag.capacity-inventoryUsed(bag));
      w.feed.items.corn-=n;bag.items.corn+=n;event('corn',n,dairyPoints.grain,p);
    }else if(action==='feed'){
      const n=Math.min(4,bag.items.corn,120-d.feed);d.feed+=n;bag.items.corn-=n;event('corn',n,p,dairyPoints.feed);
    }else if(action==='milk'||action==='cheese'){
      const n=Math.min(3,d[action],bag.capacity-inventoryUsed(bag));d[action]-=n;bag.items[action]=(bag.items[action]??0)+n;event(action,n,dairyPoints[action],p);
    }else if(action==='vat'){
      const n=Math.min(3,bag.items.milk??0,30-d.vat);bag.items.milk=(bag.items.milk??0)-n;d.vat+=n;event('milk',n,p,dairyPoints.vat);
    }else if(action==='shelf'){
      const item=bag.items.cheese?'cheese':'milk',key=item==='milk'?'milkStock':'cheeseStock';
      const n=Math.min(3,bag.items[item]??0,36-d.milkStock-d.cheeseStock);d[key]+=n;bag.items[item]=(bag.items[item]??0)-n;event(item,n,p,dairyPoints.shelf);
    }else if(action==='till'&&d.cash){const n=d.cash;incomeAccount(w).cash+=n;w.stats.collected+=n;d.cash=0;event('cash',n,dairyPoints.till,p);}
  }
  if(!open)return;
  if(d.feed>=2 && d.milk<48){
    d.milking+=dt*(d.upgrades[2].unlocked?2:1);
    if(d.milking>=3){d.milking-=3;d.feed-=2;d.milk++;d.produced++;}
  }
  if(press && d.vat>=2 && d.cheese<24){
    d.pressing+=dt;if(d.pressing>=4){d.pressing-=4;d.vat-=2;d.cheese++;d.pressed++;}
  }
  if(d.milkStock||d.cheeseStock){
    d.selling+=dt;if(d.selling>=1.45){d.selling-=1.45;
      const cheese=d.cheeseStock>0,price=cheese?78:28;
      if(cheese){d.cheeseStock--;d.cheeseSold++;}else{d.milkStock--;d.milkSold++;}
      d.cash+=price;w.stats.earned+=price;
    }
  }
}
export function validateDairy(w:World){
  const d=w.dairy;if(!d)return;
  for(const key of ['feed','milk','vat','cheese','milkStock','cheeseStock','cash','produced','pressed','milkSold','cheeseSold'] as const)
    if(!Number.isSafeInteger(d[key])||d[key]<0)throw new Error('invalid dairy quantity');
  if(d.upgrades.length!==sites.length || d.upgrades.some((u,i)=>u.id!==sites[i].id||u.cost!==sites[i].cost||u.position.x!==sites[i].position.x||u.position.z!==sites[i].position.z||!Number.isSafeInteger(u.paid)||u.paid<0||u.paid>u.cost||u.unlocked!==(u.paid===u.cost)))throw new Error('invalid dairy construction');
  const [pasture,creamery,herd]=d.upgrades;
  if((pasture.paid>0&&!w.upgrades.find(u=>u.id==='cake_stall')?.unlocked)||(creamery.paid>0&&(!pasture.unlocked||d.milkSold<3))||(herd.paid>0&&(!creamery.unlocked||d.cheeseSold<1)))throw new Error('invalid dairy prerequisites');
  if(d.feed>120||d.milk>48||d.vat>30||d.cheese>24||d.milkStock+d.cheeseStock>36||d.milking<0||d.milking>=3||d.pressing<0||d.pressing>=4||d.selling<0||d.selling>=1.45)throw new Error('invalid dairy capacity');
  if(d.produced!==d.milk+d.vat+(w.player.bag.items.milk??0)+d.milkStock+d.milkSold+2*d.pressed||d.pressed!==d.cheese+(w.player.bag.items.cheese??0)+d.cheeseStock+d.cheeseSold)throw new Error('invalid dairy balance');
}
