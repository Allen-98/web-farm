import test from 'node:test';
import { Matrix4, Vector3 } from 'three';
import assert from 'node:assert/strict';
import { createFarmer } from '../src/three-preview/art-actors.ts';
import { bag } from '../src/domain/world.ts';

test('the farmer and employees carry the original visible layers while loading and unloading', () => {
  for (const role of ['player', 'harvest']) {
    const figure = createFarmer(role);
    const items = bag(60).items;
    figure.update(0, false, items, 0);
    const standingHeight = figure.stackTop();
    for (const [count, visible] of [[3,2],[12,8],[30,18],[60,36],[30,18],[12,8],[0,0]]) {
      items.corn = count;
      figure.update(1, true, items, 0);
      assert.equal(figure.root.getObjectByName('carried-corn').count, visible);
      if (count === 60) assert.ok(figure.stackTop() > 3 * standingHeight);
    }
    assert.equal(figure.stackTop(), standingHeight);
  }
});

test('mixed cargo shares the 36-layer column, and cash occupies a separate column', () => {
  const figure = createFarmer('player');
  const items = bag(60, 28, 32).items;
  figure.update(1, false, items, 50);
  const corn = figure.root.getObjectByName('carried-corn');
  const eggs = figure.root.getObjectByName('carried-egg');
  const money = figure.root.getObjectByName('carried-cash');
  assert.equal(corn.count, 17);
  assert.equal(eggs.count, 19);
  assert.ok(eggs.position.y > corn.position.y);
  assert.equal(money.count, 9);
  assert.notEqual(money.position.x, corn.position.x);
  items.corn = 0;
  items.egg = 60;
  figure.update(2, false, items, 0);
  assert.equal(corn.visible, false);
  assert.equal(money.visible, false);
  assert.equal(eggs.count, 36);
  assert.equal(eggs.position.y, 0);
});

test('a pickup leaves its source, follows a moving carrier, then settles into the reserved slot', () => {
  const figure=createFarmer('player'),items=bag(60).items;
  items.corn=12;figure.update(0,false,items);
  const stack=figure.root.getObjectByName('carried-corn'),from=new Vector3(4,.97,3);
  figure.root.position.set(4.5,0,3.4);
  figure.pickup('corn',2,from);items.corn+=2;figure.update(0,false,items,0,0);
  const flight=figure.root.getObjectByName('carried-goods').children.filter(m=>m.name==='pickup-corn').at(-1);
  assert.equal(stack.count,8);
  assert.ok(flight.getWorldPosition(new Vector3()).distanceTo(from)<.001);
  figure.root.position.x+=.8;figure.root.rotation.y=.9;
  figure.update(.26,true,items,0,.26);
  const middle=flight.getWorldPosition(new Vector3());
  assert.ok(middle.y>from.y+1 && stack.count===8);
  figure.update(.557,true,items,0,.297);
  const last=flight.getWorldPosition(new Vector3());
  figure.update(.561,true,items,0,.004);
  const m=new Matrix4();stack.getMatrixAt(stack.count-1,m);
  assert.ok(last.distanceTo(stack.localToWorld(new Vector3().setFromMatrixPosition(m)))<.08);
  assert.equal(stack.count,9);assert.equal(flight.visible,false);
  figure.pickup('egg',3,new Vector3(3,.7,4));items.egg=3;figure.update(1,false,items,0,.1);
  items.egg=0;figure.update(2,false,items,0,.6);
  assert.equal(figure.root.getObjectByName('pickup-egg').visible,false);
  assert.ok(!figure.root.getObjectByName('carried-egg')?.count);
});
