import {picture,subject} from './journal-art.ts';
import {routeDiagram,staffCards,illustratePage} from './journal-cards.ts';
import type {World} from '../domain/world.ts';
import type {Vec2} from '../domain/contracts.ts';
import {nextUpgrade,purchaseUpgrade,unlocked} from '../domain/world.ts';
import {dairyOpen,dairyPoints,nextDairy} from '../domain/dairy.ts';
import {REGION_CENTERS} from '../domain/layout.ts';
import {chapterConfig} from '../domain/chapter2.ts';
import {bakeryConfig} from '../domain/bakery.ts';
import {cashSources} from '../domain/finance.ts';
import {acceptOrder,claimOrder,ORDER_POINT} from '../domain/orders.ts';
import {renderOperations,renderOrders} from '../presentation/operations.ts';
import {renderStaff} from '../presentation/staff.ts';
import {renderDispatch,renderProductionReport} from '../presentation/dispatch.ts';
import {buildPrice} from './build-price.ts';

export function setupBook(w:World,actions:{pause:(v:boolean)=>void;save:()=>void;locate:(at:Vec2)=>void}){
  const dialog=document.querySelector<HTMLDialogElement>('#ledger')!;
  const tabs=document.querySelector('#ledger-tabs')!,pages=Array.from(dialog.querySelectorAll<HTMLElement>('[data-page]'));
  const routes=document.querySelector('#region-routes')!,sites=document.querySelector('#site-routes')!;
  let current='地图';
  const button=(name:string,fn:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;return b;};
  const close=()=>{dialog.close();actions.pause(false);};
  const locate=(at:Vec2)=>{close();actions.locate(at);};
  const buy=(id:string)=>{if(purchaseUpgrade(w,id)){actions.save();show(current);}};
  function map(){
    routes.replaceChildren();sites.replaceChildren();
    for(const [title,at,enabled,key] of [
      ['鸡蛋农场',REGION_CENTERS.farm,true,'farm'],['乡间集市',REGION_CENTERS.market,unlocked(w,'market_land'),'marketScene'],
      ['烘焙工坊',REGION_CENTERS.bakery,unlocked(w,'bakery_land'),'bakeryScene'],['奶牛牧场',dairyPoints.feed,dairyOpen(w),'dairyScene'],
    ] as const){const b=button(title,()=>locate(at));b.disabled=!enabled;b.prepend(picture(key,'region-art'));
      const state=document.createElement('small');state.textContent=enabled?'前往 ↗':'待开拓';b.append(state);routes.append(b);}
    const next=nextUpgrade(w)??nextDairy(w);
    if(next){const s=buildPrice(next);sites.append(button(s.name+' · '+s.price,()=>locate(next.position)));}
    const cash=cashSources(w).filter(s=>s.amount>0).sort((a,b)=>b.amount-a.amount)[0];
    if(cash)sites.append(button('去收货款 · '+cash.amount+' 元',()=>locate(cash.at)));
    const m=chapterConfig.points,b=bakeryConfig.points;
    const work:[string,Vec2,boolean][]=[
      ['取鸡蛋',{x:12.8,z:9.4},true],['玉米田',{x:18,z:8},true],
      ['投入鸡蛋',m.input,unlocked(w,'pack_table')],['取礼盒',m.output,unlocked(w,'pack_table')],['礼铺上架',m.supply,unlocked(w,'gift_stall')],['批发装箱',m.loading,unlocked(w,'wholesale')],
      ['收小麦',w.bakery.crops.find(c=>c.readyAt<=w.time)?.position??b.gate,unlocked(w,'wheat_field')],['磨坊投麦',b.millInput,unlocked(w,'mill')],['取面粉',b.flourOutput,unlocked(w,'mill')],['烤炉投面',b.flourInput,unlocked(w,'oven')],['烤炉投蛋',b.eggInput,unlocked(w,'oven')],['取蛋糕',b.cakeOutput,unlocked(w,'oven')],['饼屋上架',b.cakeSupply,unlocked(w,'cake_stall')],
      ['谷仓取玉米',dairyPoints.grain,dairyOpen(w)],['牛槽添料',dairyPoints.feed,dairyOpen(w)],['收鲜奶',dairyPoints.milk,dairyOpen(w)],['乳品上架',dairyPoints.shelf,dairyOpen(w)],['乳品收款',dairyPoints.till,dairyOpen(w)],['倒奶制酪',dairyPoints.vat,!!w.dairy?.upgrades[1].unlocked],['取奶酪',dairyPoints.cheese,!!w.dairy?.upgrades[1].unlocked]
    ];
    for(const [title,at,enabled] of work)if(enabled)sites.append(button(title,()=>locate(at)));
    for(const b of Array.from(sites.children))b.prepend(picture(subject(b.textContent??'')));
    const strip=document.getElementById('recipe-strip')!;
    const d=w.dairy;
    if(dairyOpen(w))routeDiagram(strip,[['corn','2 份玉米'],['milk','1 瓶奶'],['cash','28 元']]);
    else if(unlocked(w,'bakery_land'))routeDiagram(strip,[['wheat','小麦'],['flour','面粉 + 鸡蛋'],['cake','蛋糕']]);
    else if(unlocked(w,'market_land'))routeDiagram(strip,[['egg','6 枚鸡蛋'],['gift','1 个礼盒'],['truck','批发']]);
    else routeDiagram(strip,[['corn','收玉米'],['barn','喂鸡'],['egg','收鸡蛋'],['market','摆摊']]);
    document.querySelector('#region-inventory')!.textContent=d&&dairyOpen(w)?
      '牛槽 '+d.feed+' 份玉米 · 可取鲜奶 '+d.milk+' 瓶 · 可取奶酪 '+d.cheese+' 轮 · 待收 '+d.cash+' 元。'+
      (!d.upgrades[1].unlocked?'鲜奶已售 '+d.milkSold+' 瓶，卖出 3 瓶可建奶酪坊。':!d.upgrades[2].unlocked?'奶酪已售 '+d.cheeseSold+' 轮，卖出 1 轮可添置第二头奶牛。':'两头奶牛都已入栏，产奶速度翻倍。已售鲜奶 '+d.milkSold+' 瓶、奶酪 '+d.cheeseSold+' 轮。'):
      unlocked(w,'bakery_land')?'小麦磨成面粉，2 份面粉和 2 枚鸡蛋烤成一个蛋糕。':unlocked(w,'market_land')?'6 枚鸡蛋包成一盒，12 盒可装满一车批发。':'收玉米喂鸡，把鸡蛋送上柜台，再去收款。';
  }
  function dairyPage(report:boolean){
    const d=w.dairy;
    if(!d||!dairyOpen(w))return;
    const panel=document.getElementById(report?'telemetry-options':'operations-options')!;
    function entry(label:string,detail:string,routes:[string,Vec2][]){
      const card=document.createElement('article'),heading=document.createElement('h3'),summary=document.createElement('p');
      heading.textContent=label;summary.textContent=detail;card.append(heading,summary);
      for(const [name,at] of routes)card.append(button(name,()=>locate(at)));
      card.prepend(picture(label.includes('奶酪')?'cheese':label.includes('乳品')?'milk':'cow','facility-plate'));panel.append(card);
    }
    if(report){
      entry('牧场产销','已产鲜奶 '+d.produced+' 瓶，压成奶酪 '+d.pressed+' 轮。乳品累计销售 '+(d.milkSold*28+d.cheeseSold*78)+' 元，待收 '+d.cash+' 元。',[['去乳品铺',dairyPoints.till]]);
      return;
    }
    entry('风铃牛舍',(d.upgrades[2].unlocked?'2 头牛，每 1.5 秒':'1 头牛，每 3 秒')+'消耗 2 份玉米，产 1 瓶鲜奶。槽内 '+d.feed+' 份，待取 '+d.milk+' 瓶。',[['取储备玉米',dairyPoints.grain],['给牛添料',dairyPoints.feed],['去取鲜奶',dairyPoints.milk]]);
    if(d.upgrades[1].unlocked)entry('手作奶酪坊','2 瓶鲜奶压制 4 秒得到 1 轮奶酪。压机内 '+d.vat+' 瓶，已有 '+d.cheese+' 轮可取。',[['投鲜奶',dairyPoints.vat],['去取奶酪',dairyPoints.cheese]]);
    entry('牧场乳品铺','架上有鲜奶 '+d.milkStock+' 瓶、奶酪 '+d.cheeseStock+' 轮。鲜奶每瓶 28 元，奶酪每轮 78 元。',[['给乳品铺上架',dairyPoints.shelf],['领取货款',dairyPoints.till]]);
  }
  function show(which:string){
    current=which;
    for(const page of pages)page.hidden=page.dataset.page!==which;
    for(const tab of Array.from(tabs.children))tab.setAttribute('aria-pressed',String(tab.textContent===which));
    if(which==='地图')map();
    if(which==='员工与升级'){renderStaff(w,buy);staffCards(w);}
    if(which==='加工'){renderOperations(w,buy,locate);dairyPage(false);}
    if(which==='订单')renderOrders(w,id=>{if(acceptOrder(w,id)){actions.save();show(which);}},()=>{claimOrder(w);actions.save();show(which);},()=>locate(ORDER_POINT));
    if(which==='物流')renderDispatch(w,buy,(refresh=true)=>{actions.save();if(refresh)show(which);});
    if(which==='产能'){renderProductionReport(w,locate);dairyPage(true);}
    illustratePage(w,which);dialog.scrollTop=0;
  }
  const sections:Record<string,string>={'地图':'farm','员工与升级':'egg_courier','加工':'mill','订单':'orders','物流':'truck','产能':'chart'};
  pages.forEach(p=>{const label=p.dataset.page!,b=button(label,()=>show(label));b.prepend(picture(sections[label]));tabs.append(b);});
  const open=(section=current)=>{actions.pause(true);actions.save();show(section);dialog.showModal();};
  document.getElementById('farm-book')!.onclick=()=>open();
  document.getElementById('ledger-close')!.onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  return {open};
}
