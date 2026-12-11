import {availableCash} from '../domain/finance.ts';
import {orderOffers,TRADE_ITEMS,ITEM_NAMES} from '../domain/orders.ts';
import type {World} from '../domain/world.ts';
import {picture,subject} from './journal-art.ts';

const shortJobs:Record<string,string>={
  egg_courier:'鸡舍 → 柜台与工坊',gift_courier:'礼盒 → 礼铺与货车',bank_atm:'现金 → 建设余额',
  cashier:'各区货款 → ATM',wheat_farmer:'麦田 → 磨坊',baker:'磨坊 → 烤炉',cake_courier:'蛋糕 → 饼屋',packer:'鸡蛋 → 包装间'
};
const jobArt=(id:string)=>({harvest:'wheat_farmer',haul:'wheat_farmer',walk_counter:'egg_courier',car_counter:'egg_courier',bank_atm:'atm'}[id]??id);
const facilities:Record<string,string>={car_counter:'market',walk_counter:'market',pack_table:'gift',gift_stall:'market',wholesale:'truck',mill:'mill',oven:'cake',cake_stall:'market'};
const byId=(id:string)=>document.getElementById(id)!;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,content:string){
  const e=document.createElement(tag);e.textContent=content;return e;
}
function info(text:string){
  const d=document.createElement('details');d.className='card-detail';d.append(el('summary','工作说明'),el('p',text));return d;
}
function token(key:string,text:string){
  const chip=document.createElement('span');chip.className='illustrated-token';chip.append(picture(key),el('b',text));return chip;
}
export function routeDiagram(parent:HTMLElement,steps:readonly (readonly [string,string])[]){
  parent.replaceChildren();
  steps.forEach(([key,title],i)=>{
    if(i){const arrow=el('i','›');arrow.setAttribute('aria-hidden','true');parent.append(arrow);}
    parent.append(token(key,title));
  });
}
export function staffCards(w:World){
  const balance=byId('staff-balance');balance.replaceChildren(token('cash','可用 '+availableCash(w)+' 元'),token('atm','存款 '+w.bank.cash),token('cashier','待存 '+w.workers.reduce((n,a)=>n+a.cash,0)));
  byId('staff-options').querySelectorAll<HTMLElement>('.staff-row').forEach(row=>{
    const action=row.querySelector('button')!,id=action.dataset.hire!,u=w.upgrades.find(s=>s.id===id)!;
    const copy=row.firstElementChild as HTMLElement,desc=copy.querySelector('p')!,full=desc.textContent??'';
    const missing=u.requires.filter(k=>!w.upgrades.find(s=>s.id===k)?.unlocked);
    const missingNames=missing.map(k=>(w.upgrades.find(s=>s.id===k)?.label??k).replace(/^(开设|建造|买下)/,''));
    const required=missing.length?'先建'+missingNames.join('、'):action.disabled&&!u.unlocked&&availableCash(w)<u.cost-u.paid?'还差 '+(u.cost-u.paid-availableCash(w))+' 元':'';
    desc.textContent=shortJobs[id]??full;
    const image=document.createElement('div');image.className='portrait-plate';image.append(picture(jobArt(id)));
    const state=el('small',u.unlocked?'已解锁':action.disabled?'未解锁':'可购买');state.className='role-state';
    if(!u.unlocked&&action.disabled&&!missing.length&&availableCash(w)<u.cost-u.paid)state.textContent='筹款中';
    image.append(state);row.prepend(image);
    if(required)copy.append(el('small',required));
    action.textContent=u.unlocked?(id==='bank_atm'?'已建成':'已到岗'):(id==='bank_atm'?'建造':'招募')+' · '+(u.cost-u.paid)+' 元';
    row.append(info(full));
  });
  for(const row of Array.from(byId('capacity-options').querySelectorAll('.staff-row'))){
    const key=row.querySelector('button')?.dataset.upgrade??'';
    row.prepend(picture(key.startsWith('corn')?'corn':'barn'));
  }
  for(const [i,node] of Array.from(byId('capacity-summary').children).entries())node.prepend(picture(i?'egg':'corn'));
  const list=byId('staff-roster');
  const grouped=new Map<string,{key:string;count:number;text:string}>();
  Array.from(list.children).forEach((row,i)=>{
    const key=jobArt(w.workers[i].job),text=row.textContent??'',id=key+text,existing=grouped.get(id);
    if(existing)existing.count++;else grouped.set(id,{key,text,count:1});
  });
  if(grouped.size)list.replaceChildren(...Array.from(grouped.values(),r=>token(r.key,r.text+(r.count>1?' ×'+r.count:''))));
}
export function illustratePage(w:World,tab:string){
  const page=document.querySelector<HTMLElement>('[data-page="'+tab+'"]')!;
  for(const card of Array.from(page.querySelectorAll<HTMLElement>('[data-facility]'))){
    card.prepend(picture(facilities[card.dataset.facility!]??'book','facility-plate'));
  }
  if(tab==='订单'){
    const offers=new Map(orderOffers(w).map(o=>[o.id,o]));
    for(const card of Array.from(page.querySelectorAll('.order-card'))){
      const offer=w.orders.active?.offer??offers.get(card.querySelector('button')?.dataset.accept??'');if(!offer)continue;
      const goods=TRADE_ITEMS.filter(k=>offer.requires[k]);
      if(w.orders.active){
        Array.from(card.querySelectorAll('.order-line')).forEach((row,i)=>row.prepend(picture(goods[i])));
      }else{
        const bill=card.querySelector('p')!;bill.className='order-goods';
        bill.replaceChildren(...goods.map(key=>token(key,ITEM_NAMES[key]+' ×'+offer.requires[key])));
      }
    }
    if(!page.querySelector('.order-card'))byId('order-options').prepend(picture('orders','empty-plate'));
  }
  if(tab==='物流'){
    const policies:Record<string,string>={balanced:'truck',orders:'orders',processing:'mill'};
    for(const b of Array.from(page.querySelectorAll<HTMLElement>('[data-policy]')))b.prepend(picture(policies[b.dataset.policy!]??'truck'));
    page.querySelectorAll('.dispatch-worker').forEach((row,i)=>row.prepend(picture(jobArt(w.workers[i].job),'facility-plate')));
    page.querySelectorAll('.floor-grid label').forEach(row=>row.prepend(picture(subject(row.textContent??''))));
  }
  if(tab==='产能'){
    const keys=['corn','egg','egg','wheat','flour','gift','cake','cash'];
    page.querySelectorAll('.flow-grid > div').forEach((row,i)=>row.prepend(picture(keys[i])));
  }
  if(tab==='加工' && !page.querySelector('article'))page.prepend(picture('mill','empty-plate'));
}
