import {setupProgress} from './progress-menu.ts';
import {createDairy} from '../domain/dairy.ts';
import type {World} from '../domain/world.ts';
import samples from './chapter-samples.json' with {type:'json'};
import {setupBook} from './ledger.ts';
import { FarmControls } from './controls.ts';
import { pointAndWalk } from './walking.ts';
import { BrowserPlatform } from '../platform/BrowserPlatform.ts';
import { DT, createWorld, stepWorld, tuning, unlocked, migrateWorld } from '../domain/world.ts';
import { collectedSales, previewGoal, walkToGoal } from './guide.ts';
import { PreviewHud } from './hud.ts';
import { FarmView } from './view.ts';
import { PreviewResolution } from './resolution.ts';

const afterPaint = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

async function startFarm(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#farm-canvas')!;
  const sound=new BrowserPlatform('farm-and-flow.three.v1');
  const visit=new URLSearchParams(location.search).get('visit');
  const example=visit==='market'||visit==='bakery'||visit==='dairy'?visit:null;
  let world=example?migrateWorld(structuredClone(samples[example]) as unknown as World):sound.load();
  if(!world && !sound.loadFailed){
    try{
      const raw=localStorage.getItem('farm-and-flow.save.v1');
      if(raw){const old=JSON.parse(raw);if(old.schemaVersion===1)world=migrateWorld(old.world);}
    }catch{ /* A separate 3D game can still start if the classic save is unavailable. */ }
  }
  const game=world??createWorld();game.dairy??=createDairy();
  if(example){
    game.events=[];game.player.path=[];game.navigationTarget=null;
    if(example==='dairy' && !game.dairy.upgrades[0].unlocked){game.player.position={x:24.1,z:29.0};}
  }
  return run(game,sound,canvas,example!==null);
}
async function run(world:World,sound:BrowserPlatform,canvas:HTMLCanvasElement,sample:boolean){
  const status=document.getElementById('save-status')!;
  let restarting=false;
  function save(){
    if(restarting)return status.textContent??'';
    if(sample)return status.textContent='独立章节试玩';
    return status.textContent=sound.save(world)?'已存档 · '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):sound.staleProgress?'其他页面已重开农场，请刷新此页':sound.loadFailed?'旧存档读取失败，已保留':'当前浏览器未能保存进度';
  }
  let savedAt=world.time;
  const resolution = new PreviewResolution();
  const firstTrayPrice = tuning.stations[0].cashPerPack;
  let view: FarmView;
  let input: FarmControls;
  let book:ReturnType<typeof setupBook>;
  let paused = false;
  let resultOpen = false;
  let progressOpen=false;
  let firstDeliveryDone = collectedSales(world)>=firstTrayPrice;
  let chapterDone = unlocked(world,'walk_clerk');
  let contextLost = false;
  let started = false;
  let previous = 0;
  let needsFrame = true;
  let accumulated = 0;
  let nextHud = 0;
  let activeGoal = previewGoal(world, firstDeliveryDone);

  function running(): boolean {
    return started && !paused && !progressOpen && !resultOpen && !document.hidden && !contextLost;
  }
  function resetInput(): void {
    accumulated = 0;
    previous = 0;
    nextHud = 0;
    needsFrame = true;
    resolution.resetSample();
    view?.resetInterpolation(world);
    input?.reset();
    if (input) input.enabled = running();
  }
  function pause(value: boolean): void {
    if (!started || resultOpen) return;
    paused = value;
    hud.setPaused(value);
    resetInput();
  }
  function toggleOverview(): void {
    if (!running()) return;
    view.setOverview(!view.overview);
    hud.setOverview(view.overview);
    view.render(world,0,activeGoal);
  }
  function goToTask(): void {
    if (!running()) return;
    input.reset();
    activeGoal = previewGoal(world, firstDeliveryDone);
    if(activeGoal.title==='接一笔新订单'||activeGoal.title==='订单已备齐，领取货款'){book.open('订单');return;}
    walkToGoal(world, activeGoal);
    view.setOverview(false);
    hud.setOverview(false);
  }
  function continuePlaying(): void {

    resultOpen = false;
    nextHud = 0;
    resetInput();
  }
  const hud = new PreviewHud({
    navigate: goToTask, toggleOverview,
    toggleSound: () => hud.setMuted(!sound.toggleAudio()),
    pause: () => pause(true), resume: () => pause(false),
    restart:()=>progress.ask(),continuePlaying,
  });
  const progress=setupProgress(world,sample,{
    save,hold:value=>{progressOpen=value;resetInput();},
    restart:()=>{
      if(!sample){
        const fresh=createWorld();fresh.dairy=createDairy();
        if(!sound.restartWith(fresh))return false;
      }
      restarting=true;window.location.reload();return true;
    }
  });

  function showResult(completeChapter: boolean): void {
    resultOpen = true;
    hud.showCompletion(collectedSales(world), completeChapter);
    resetInput();
  }
  try {
    hud.setLoading(12, '翻开农场地图…');
    await afterPaint();
    hud.setLoading(35, '搭建鸡舍和玉米田…');
    await afterPaint();
    view = new FarmView(canvas, world);
    book=setupBook(world,{save,pause:value=>{paused=value;resetInput();},locate:at=>{
      pointAndWalk(world,at);view.setOverview(false);hud.setOverview(false);
    }});
    save();
    hud.setLoading(80, '布置灯光和摊位…');
    await afterPaint();
    view.render(world, 0, activeGoal);
    document.getElementById('action-pin')!.addEventListener('click', e => {
      // Pointer release is committed by ActionPin, even during camera motion.
      // Keyboard and assistive activation also produce a zero-detail click.
      if(e.detail===0)goToTask();
    });
    input = new FarmControls(canvas, (x, y, touch) => {
      if (!running()) return;
      const point = view.screenToAction(x, y, world, activeGoal, touch);
      const accepted = pointAndWalk(world, point);
      view.markDestination(accepted ? world.navigationTarget! : point, accepted);
    }, () => view.overview, (dx, dy) => view.pan(dx, dy), () => {
      world.navigationTarget = null; world.player.path = [];
    });
    canvas.addEventListener('wheel', e => {
      if (!running() || e.ctrlKey) return;
      e.preventDefault();
      view.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
    window.addEventListener('keydown', e => {
      if(progressOpen||document.querySelector<HTMLDialogElement>('#ledger')!.open)return;
      if (e.code === 'Escape' && !e.repeat && !resultOpen) {
        e.preventDefault();
        pause(!paused);
      }
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden)save();resetInput();});
    window.addEventListener('resize', () => { needsFrame = true; });
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      contextLost = true;
      resetInput();
      hud.setLoading(0, '正在恢复农场画面…');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      hud.ready();
      resetInput();
    });
    hud.update(world, activeGoal);
    hud.setLoading(100, '农场已就绪');
    await afterPaint();
    started = true;
    hud.ready();
    resetInput();
    let animationFrame = 0;
    function frame(now: number): void {
      animationFrame = requestAnimationFrame(frame);
      if (document.hidden || contextLost) return;
      if (!running() && !needsFrame) return;
      const wallTime = previous ? (now - previous) / 1000 : 0;
      const elapsed = Math.min(wallTime, DT * tuning.simulation.maxCatchupTicks);
      previous = now;
      if (running()) {
        if (resolution.sample(wallTime)) view.setResolutionScale(resolution.scale);
        accumulated += elapsed;
        const physical = input.movement();
        const move = view.screenMovement(physical.x, physical.z);
        while (accumulated >= DT && running()) {
          accumulated -= DT;
          view.beforeStep(world);
          stepWorld(world, move);
          for (const event of world.events) {
            view.onEvent(event);
            if(event.kind==='build')save();
            sound.play(event.kind === 'build' ? 'build' : event.item);
          }
          if (!firstDeliveryDone && collectedSales(world) >= firstTrayPrice) {
            firstDeliveryDone = true;
            showResult(false);
          } else if (!chapterDone && unlocked(world, 'walk_clerk')) {
            chapterDone = true;
            showResult(true);
          }
        }
      }
      if (now >= nextHud) {
        activeGoal = previewGoal(world, firstDeliveryDone);
        hud.update(world, activeGoal);
        if(world.time-savedAt>=6){savedAt=world.time;save();}
        nextHud = now + 100;
      }
      view.render(world, running() ? elapsed : 0, activeGoal, running() ? accumulated / DT : 1);
      needsFrame = false;
    }
    animationFrame = requestAnimationFrame(frame);
    window.addEventListener('pagehide', event => {
      save();
      if (!event.persisted) { cancelAnimationFrame(animationFrame); view.dispose(); }
    });
  } catch (error) {
    console.error(error);
    hud.showError('农场画面未能启动，请用支持 WebGL 2 的浏览器打开，并启用图形加速。');
  }
}

void startFarm();
