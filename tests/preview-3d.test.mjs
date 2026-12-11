import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorld, stepWorld, validateWorld, walkable } from '../src/domain/world.ts';
import { collectedSales, previewGoal, walkToGoal } from '../src/three-preview/guide.ts';
import { pointAndWalk, walkingRoute } from '../src/three-preview/walking.ts';
import { PreviewResolution } from '../src/three-preview/resolution.ts';

test('one visit per first-sale objective produces and sells a real tray', () => {
  const world = createWorld();
  const visited = new Set();
  let previous = '';
  let firstFeedLoad = 0;
  for (let tick = 0; tick < 1800 && collectedSales(world) < 10; tick++) {
    const objective = previewGoal(world, false);
    if (objective.title !== previous) {
      previous = objective.title;
      visited.add(objective.step);
      if (objective.step === 4 && !firstFeedLoad) firstFeedLoad = world.player.bag.items.corn;
      walkToGoal(world, objective);
    }
    stepWorld(world);
  }
  assert.deepEqual([...visited], [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(firstFeedLoad >= 16, 'the first guided harvest fills a visible stack before feeding');
  assert.equal(world.stats.eggsSold, 6);
  assert.equal(world.stats.earned, 10);
  assert.equal(collectedSales(world), 10);
  assert.equal(world.wallet.cash, 10);
  validateWorld(world);
});

test('adaptive resolution keeps full quality through an isolated long frame and recovers after sustained load', () => {
  const quality = new PreviewResolution();
  function renderAt(fps, seconds) {
    for (let frame = 0; frame < fps * seconds; frame++) quality.sample(1 / fps);
  }
  quality.sample(.18);
  renderAt(60, 3);
  assert.equal(quality.scale, 1);
  renderAt(30, 14);
  assert.equal(quality.scale, .6);
  quality.resetSample();
  assert.equal(quality.scale, .6);
  renderAt(60, 60);
  assert.equal(quality.scale, 1);
});

test('ground clicks move diagonally in open space and route around the hen house', () => {
  const w=createWorld();
  const start={x:15,z:8},open={x:19,z:12};
  assert.deepEqual(walkingRoute(w,start,open),[open]);
  const finish={x:7,z:2}, path=walkingRoute(w,start,finish);
  assert.ok(path.length>1);
  let from=start;
  for(const point of path){
    for(let i=0;i<=100;i++){
      const t=i/100;
      assert.ok(walkable(w,{x:from.x+(point.x-from.x)*t,z:from.z+(point.z-from.z)*t}));
    }
    from=point;
  }
  assert.deepEqual(from,finish);
  assert.equal(pointAndWalk(w,{x:25.14,z:12}),true);
  assert.ok(walkable(w,w.navigationTarget));
  const prior=w.navigationTarget;
  assert.equal(pointAndWalk(w,{x:56,z:48}),false);
  assert.equal(w.navigationTarget,prior);
});
