import assert from 'node:assert/strict';
import test from 'node:test';
import checkpoints from '../verification/capacity-checkpoints.json' with {type:'json'};
import {createWorld,migrateWorld,stepWorld,validateWorld} from '../src/domain/world.ts';
import {createDairy,dairyPoints as points,nextDairy} from '../src/domain/dairy.ts';
import {buildPrice} from '../src/three-preview/build-price.ts';
import {pointAndWalk} from '../src/three-preview/walking.ts';

test('building signs use the real deposited amount and preserve it on reload',()=>{
  const world=createWorld(),site=world.upgrades[0];
  assert.match(buildPrice(site).price,/50/);
  site.paid=18;world.looseCash.cash-=18;
  assert.equal(buildPrice(migrateWorld(structuredClone(world)).upgrades[0]).price,'还需 32 元');
  assert.match(buildPrice(site).detail,/已付 18 元/);
  world.dairy=createDairy();
  assert.equal(nextDairy(world),undefined);
});

test('a migrated farm builds the dairy, sells milk and cheese, and expands the herd using real inventories',()=>{
  let w=migrateWorld(structuredClone(checkpoints.expanded));
  w.dairy=createDairy();
  function walk(at,condition){
    assert.ok(pointAndWalk(w,at),'unreachable '+JSON.stringify(at));
    for(let i=0;i<2400&&!condition();i++)stepWorld(w);
    assert.ok(condition(),'interaction did not complete at '+JSON.stringify(at));validateWorld(w);
  }
  walk(points.gate,()=>w.dairy.upgrades[0].paid>0);
  assert.equal(w.dairy.upgrades[0].unlocked,false);
  w=migrateWorld(structuredClone(w));
  walk(points.gate,()=>w.dairy.upgrades[0].unlocked);
  assert.equal(nextDairy(w),undefined);
  walk(points.grain,()=>w.player.bag.items.corn>=24);
  walk(points.feed,()=>!w.player.bag.items.corn);
  walk(points.milk,()=>w.player.bag.items.milk>=4);
  walk(points.shelf,()=>w.dairy.milkSold>=3);
  assert.equal(w.dairy.cash,w.dairy.milkSold*28);
  walk(points.till,()=>w.dairy.cash===0);
  const creamery=nextDairy(w);assert.equal(creamery.id,'creamery');
  walk(creamery.position,()=>creamery.unlocked);
  walk(points.milk,()=>w.player.bag.items.milk>=2);
  walk(points.vat,()=>w.dairy.vat>=2);
  walk(points.cheese,()=>w.player.bag.items.cheese>=1);
  walk(points.shelf,()=>w.dairy.cheeseSold>=1);
  assert.ok(w.dairy.cash>=78);
  const second=nextDairy(w);
  walk(second.position,()=>second.unlocked);
  assert.equal(nextDairy(w),undefined);
  w=migrateWorld(JSON.parse(JSON.stringify(w)));
  assert.ok(w.dairy.upgrades.every(x=>x.paid===x.cost&&x.unlocked));
  w.dairy.produced++;assert.throws(()=>validateWorld(w),/dairy balance/);
});
