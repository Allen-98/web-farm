import {chapterConfig} from '../domain/chapter2.ts';
import {bakeryConfig} from '../domain/bakery.ts';
import {dairyBuildings,dairyLand,dairyOpen} from '../domain/dairy.ts';
import type { Vec2 } from '../domain/contracts.ts';
import { findPath, map, unlocked, walkable } from '../domain/world.ts';
import type { World } from '../domain/world.ts';

// Every first-chapter barrier is axis-aligned. Split at its boundary and inspect
// the whole intervening interval, including short cuts across a single corner.
function clearSegment(world: World, from: Vec2, to: Vec2): boolean {
  if (!walkable(world, to) || !walkable(world, from)) return false;
  const cuts = [0, 1], dx = to.x - from.x, dz = to.z - from.z;
  function cut(value: number) { if (value > 0 && value < 1) cuts.push(value); }
  function edges(x: number, z: number, width: number, depth: number, pad: number) {
    if (dx) { cut((x - pad - from.x) / dx); cut((x + width + pad - from.x) / dx); }
    if (dz) { cut((z - pad - from.z) / dz); cut((z + depth + pad - from.z) / dz); }
  }
  for (const b of map.staticBlockers) edges(b.x,b.z,b.width,b.height,0);
  for (const a of map.areas) if (a.role === 'station' && unlocked(world,a.id)) edges(a.x,a.z,a.width,a.height,.25);
  const farm=map.walkBounds;edges(farm.minX,farm.minZ,farm.maxX-farm.minX,farm.maxZ-farm.minZ,0);
  for(const region of [chapterConfig.area,bakeryConfig.area,dairyLand])edges(region.x,region.z,region.width,region.height,0);
  if(dx)cut((bakeryConfig.area.x+bakeryConfig.area.width-.5-from.x)/dx);
  for(const b of [...chapterConfig.buildings,...bakeryConfig.buildings])if(unlocked(world,b.id))edges(b.x,b.z,b.width,b.height,.25);
  if(dairyOpen(world))for(const b of dairyBuildings)edges(b.x,b.z,b.width,b.height,.25);
  cuts.sort((a,b)=>a-b);
  for (let i=1; i<cuts.length; i++) {
    const t=(cuts[i-1]+cuts[i])*.5;
    if (!walkable(world,{x:from.x+dx*t,z:from.z+dz*t})) return false;
  }
  return true;
}

export function walkingRoute(world: World, from: Vec2, to: Vec2): Vec2[] {
  if (clearSegment(world,from,to)) return [{...to}];
  const grid = findPath(world,from,to), route: Vec2[] = [];
  let start=from, i=0;
  while (i<grid.length) {
    let end=grid.length-1;
    while (end>i && !clearSegment(world,start,grid[end])) end--;
    route.push(grid[end]); start=grid[end]; i=end+1;
  }
  return route;
}

export function pointAndWalk(world: World, point: Vec2): boolean {
  let target=point;
  if (!walkable(world,point)) {
    // A tap just outside the lawn or on a fence post lands on the nearest walkable edge.
    const candidates: Vec2[]=[];
    for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) {
      const p={x:point.x+x*.35,z:point.z+z*.35};
      if(walkable(world,p)) candidates.push(p);
    }
    candidates.sort((a,b)=>Math.hypot(a.x-point.x,a.z-point.z)-Math.hypot(b.x-point.x,b.z-point.z));
    if(!candidates.length)return false;
    target=candidates[0];
  }
  const route=walkingRoute(world,world.player.position,target);
  if (!route.length) return false;
  world.player.path=route; world.navigationTarget={...target}; return true;
}
