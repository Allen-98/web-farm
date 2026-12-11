import {LABELS} from '../domain/world.ts';
import type {FarmUpgrade} from '../domain/world.ts';

export function buildPrice(u:FarmUpgrade){
  const name=u.id==='car_counter'?'路边鲜蛋铺':LABELS[u.id]??u.label??u.id;
  const remaining=Math.max(0,u.cost-u.paid);
  const price=u.paid?'还需 '+remaining+' 元':'总价 '+u.cost+' 元';
  return {name,price,detail:'总价 '+u.cost+' 元'+(u.paid?'，已付 '+u.paid+' 元，还需 '+remaining+' 元':'')+'。站进地圈自动付款。'};
}
