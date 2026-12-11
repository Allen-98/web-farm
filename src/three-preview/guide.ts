import {dairyGoal,nextDairy} from '../domain/dairy.ts';
import type { Vec2 } from '../domain/contracts.ts';
import { BOOT_CASH, EGG_PICKUP, FEED, FIRST_CORN_BATCH, getGoal, map, nextUpgrade, tuning, zone } from '../domain/world.ts';
import {buildPrice} from './build-price.ts';
import { walkingRoute, pointAndWalk } from './walking.ts';
import type { World } from '../domain/world.ts';

export interface PreviewGoal {
  title: string;
  detail: string;
  target: Vec2;
  step?: number;
  steps?: number;
  through?: Vec2[];
}

// The front lip of the trough sits inside the simulation's existing feeding radius.
export const feedApproach={x:FEED.x-.18,z:FEED.z+.77};
const counterSite = map.investmentZones.find(site => site.upgradeId === 'car_counter')!;
const supply = zone('car_supply');
const till = zone('car_cash');
const cropColumns = map.areas.find(area => area.id === 'corn_field')!.columns!;
const harvestDestinations = new WeakSet<Vec2>();

export function collectedSales(world: World): number {
  return world.stats.collected - (tuning.bootstrap.looseCash - world.looseCash.cash);
}

export function previewGoal(world: World, firstDeliveryDone: boolean): PreviewGoal {
  if (firstDeliveryDone) {
    const previousGoal=getGoal(world);
    const orderVisit=world.orders.active && previousGoal.title.includes('订单');
    const next = orderVisit ? previousGoal : dairyGoal(world)??previousGoal;
    if(next.target.x===FEED.x && next.target.z===FEED.z)return {...next,target:feedApproach};
    const site=nextUpgrade(world)??nextDairy(world);
    if(site && next.target.x===site.position.x && next.target.z===site.position.z)return {...next,detail:buildPrice(site).detail};
    const isHarvest = world.crops.some(({ position }) => position.x === next.target.x && position.z === next.target.z);
    return isHarvest ? { ...next, ...harvestRoute(world) } : next;
  }
  function goal(step: number, title: string, detail: string, target: Vec2): PreviewGoal {
    return { step, steps: 7, title, detail, target };
  }
  if (world.looseCash.cash > 0) return goal(1, '领取开摊本钱', '走到钱袋旁，领齐 50 元启动金。', BOOT_CASH);
  const station = world.stations[0];
  if (!station.enabled) return goal(2, '支起路边蛋摊', buildPrice(world.upgrades[0]).detail, counterSite);
  if (station.pendingCash > 0) return goal(7, '收下第一笔货款', '到柜台旁的收款处，拿回卖蛋的钱。', till);
  const needed = station.order.eggsPerPack - station.stock.items.egg;
  if (needed <= 0) return goal(7, '等顾客买走鸡蛋', '蛋托已装好，走到收款处等顾客结账。', till);
  const carried = world.player.bag.items;
  const readyOrFed = world.feed.items.corn + world.ground.items.egg + carried.egg;
  if (carried.egg >= needed || (carried.egg > 0 && readyOrFed < needed)) {
    return goal(6, '把鸡蛋摆上柜台', '走到摊位的供货点，每装满一托就能出售。', supply);
  }
  if (readyOrFed >= needed) {
    return goal(5, '到篮边收鸡蛋', '站在鸡舍前的蛋篮旁，等鸡蛋装进背筐。', EGG_PICKUP);
  }
  // Follow a player's early delivery through to sale even if they brought a smaller first batch.
  const hasEarlyDelivery = readyOrFed > 0 || station.stock.items.egg > 0;
  const batch = hasEarlyDelivery ? needed - readyOrFed : FIRST_CORN_BATCH;
  if (carried.corn >= batch) {
    return goal(4, '给鸡添一槽玉米', '走到鸡舍旁的料槽，背筐里的玉米会倒进去。', feedApproach);
  }
  const route = harvestRoute(world, batch);
  return { ...goal(3, '收一筐甜玉米', `沿田垄收玉米，背筐已装 ${carried.corn} / ${batch} 份。`, route.target), ...route };
}

function harvestRoute(world: World, batch = FIRST_CORN_BATCH): { target: Vec2; through: Vec2[] } {
  // Keep the marker on the planned destination while the player crosses from row to row.
  if (world.navigationTarget && world.player.path.length && harvestDestinations.has(world.navigationTarget)) {
    return { target: world.navigationTarget, through: [] };
  }
  // The field is planted by row. Traverse the front rows as a continuous serpentine path.
  const turns: Vec2[] = [];
  let remaining = Math.max(1, batch - world.player.bag.items.corn);
  let startX = world.player.position.x;
  for (let end = world.crops.length; end > 0 && remaining > 0; end -= cropColumns) {
    const row = world.crops.slice(end - cropColumns, end);
    const left = row[0].position, right = row[row.length - 1].position;
    const fromRight = startX > (left.x + right.x) / 2;
    const exit = fromRight ? left : right;
    turns.push(fromRight ? right : left, exit);
    remaining -= row.filter(crop => crop.readyAt <= world.time).length;
    startX = exit.x;
  }
  return { target: turns.pop()!, through: turns };
}

export function walkToGoal(world: World, goal: PreviewGoal): void {
  if (goal.through) {
    if (!goal.through.length && goal.target === world.navigationTarget && world.player.path.length) return;
    const waypoints: Vec2[] = [];
    let start = world.player.position;
    for (const point of [...goal.through, goal.target]) {
      const segment = walkingRoute(world, start, point);
      if (!segment.length) break;
      waypoints.push(...segment);
      start = point;
    }
    if (start === goal.target) {
      world.player.path = waypoints;
      world.navigationTarget = { ...goal.target };
      harvestDestinations.add(world.navigationTarget);
      return;
    }
  }
  pointAndWalk(world, goal.target);
}
