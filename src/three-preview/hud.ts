import {picture,subject} from './journal-art.ts';
import type { World } from '../domain/world.ts';
import { inventoryUsed } from '../domain/economy.ts';
import './hud.css';
import './journal.css';
import {regionName} from './districts.ts';
import {availableCash} from '../domain/finance.ts';

export interface PreviewObjective {
  title: string;
  detail: string;
  step?: number;
  steps?: number;
}

interface HudActions {
  navigate(): void;
  toggleOverview(): void;
  toggleSound(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  continuePlaying(): void;
}

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('缺少农场界面元素 ' + id);
  return node as T;
}

function write(node: HTMLElement, value: string | number): void {
  const next = String(value);
  if (node.textContent !== next) node.textContent = next;
}

function openDialog(dialog: HTMLDialogElement): void {
  if (!dialog.open) dialog.showModal();
}

function closeDialog(dialog: HTMLDialogElement): void {
  if (dialog.open) dialog.close();
}

export class PreviewHud {
  private readonly root = element('preview');
  private readonly loading = element('loading');
  private readonly progress = element<HTMLProgressElement>('load-progress');
  private readonly progressNumber = element('load-number');
  private readonly progressLabel = element('load-label');
  private readonly pauseMenu = element<HTMLDialogElement>('pause-menu');
  private readonly receipt = element<HTMLDialogElement>('receipt');
  private readonly goal = element<HTMLButtonElement>('goal');
  private readonly goalTitle = element('goal-title');
  private readonly goalDetail = element('goal-detail');
  private readonly taskStep = element('task-step');
  private readonly wallet = element('cash');
  private readonly used = element('cargo-used');
  private readonly capacity = element('cargo-capacity');
  private readonly corn = element('corn');
  private readonly eggs = element('eggs');
  private readonly cargoFill = element('cargo-fill');
  private lastFill = -1;
  private lastSubject='';
  private lastExtra='';

  constructor(actions: HudActions) {
    document.querySelectorAll<HTMLElement>('[data-picture]').forEach(node=>node.append(picture(node.dataset.picture!)));
    element('farm-book').prepend(picture('book'));element('progress-open').prepend(picture('save'));
    this.goal.addEventListener('click', actions.navigate);
    element('overview').addEventListener('click', actions.toggleOverview);
    element('sound').addEventListener('click', actions.toggleSound);
    element('pause').addEventListener('click', actions.pause);
    element('resume').addEventListener('click', actions.resume);
    element('continue-farm').addEventListener('click', () => {
      closeDialog(this.receipt);
      actions.continuePlaying();
    });
    element('restart-farm').addEventListener('click', actions.restart);
    this.pauseMenu.addEventListener('cancel', event => {
      event.preventDefault();
      actions.resume();
    });
    this.receipt.addEventListener('cancel', event => {
      event.preventDefault();

      closeDialog(this.receipt);
      actions.continuePlaying();
    });
    element('load-retry').addEventListener('click', () => window.location.reload());
    element('extra-cargo').hidden=true;
    this.setMuted(true);
  }

  update(world: World, objective: PreviewObjective): void {
    write(element('region-name'),regionName(world));
    const cargo=world.player.bag.items;
    const goods=([['gift','礼盒'],['wheat','小麦'],['flour','面粉'],['cake','蛋糕'],['milk','鲜奶'],['cheese','奶酪']] as const).filter(([k])=>cargo[k]);
    const extra=goods.map(([k])=>k+':'+cargo[k]).join(',');
    if(extra!==this.lastExtra){
      this.lastExtra=extra;
      const extraNode=element('extra-cargo');extraNode.hidden=!goods.length;extraNode.replaceChildren();
      for(const [key,name] of goods){
        const chip=document.createElement('span');chip.append(picture(key),name+' '+cargo[key]);extraNode.append(chip);
      }
    }
    const icon=objective.step?['','cash','market','corn','corn','egg','egg','cash'][objective.step]:subject(objective.title);
    if(icon!==this.lastSubject){element('goal-art').replaceChildren(picture(icon));this.lastSubject=icon;}
    write(this.goalTitle, objective.title);
    write(this.goalDetail, objective.detail);
    const showStep = objective.step !== undefined && objective.steps !== undefined && objective.steps > 0;
    this.taskStep.hidden = !showStep;
    if (showStep) write(this.taskStep, objective.step + ' / ' + objective.steps);
    const hint = '自动前往' + objective.title;
    if (this.goal.title !== hint) this.goal.title = hint;
    write(this.wallet, availableCash(world));
    const bag = world.player.bag;
    const used = inventoryUsed(bag);
    write(this.used, used);
    write(this.capacity, bag.capacity);
    write(this.corn, bag.items.corn);
    write(this.eggs, bag.items.egg);
    const fill = Math.max(0, Math.min(100, (used / Math.max(1, bag.capacity)) * 100));
    if (this.lastFill !== fill) {
      this.cargoFill.style.width = fill + '%';
      this.lastFill = fill;
    }
  }

  setLoading(percent: number, label: string): void {
    this.root.classList.add('is-loading');
    this.loading.hidden = false;
    const value = Math.max(0, Math.min(100, Math.round(percent)));
    this.progress.value = value;
    write(this.progressNumber, value + '%');
    write(this.progressLabel, label);
  }

  ready(): void {
    this.loading.hidden = true;
    this.root.classList.remove('is-loading');
  }

  setOverview(enabled: boolean): void {
    const button = element<HTMLButtonElement>('overview');
    button.setAttribute('aria-pressed', String(enabled));
    const action = enabled ? '返回跟随视角' : '切换农场总览';
    button.setAttribute('aria-label', action);
    button.title = action;
    element('view-state').hidden = !enabled;
  }

  setMuted(muted: boolean): void {
    const button = element<HTMLButtonElement>('sound');
    button.setAttribute('aria-pressed', String(!muted));
    const action = muted ? '开启声音' : '关闭声音';
    button.setAttribute('aria-label', action);
    button.title = action;
  }

  setPaused(paused: boolean): void {
    if (paused && !this.receipt.open) openDialog(this.pauseMenu);
    else closeDialog(this.pauseMenu);
  }

  showCompletion(amount: number, chapterComplete = false): void {
    closeDialog(this.pauseMenu);
    write(element('receipt-source'), chapterComplete ? '鸡蛋农场' : '汽车柜台');
    write(element('receipt-title'), chapterComplete ? '第一章完成' : '首笔货款到账');
    element('receipt-amount').hidden = chapterComplete;
    element('chapter-summary').hidden = !chapterComplete;
    element('continue-farm').hidden = false;
    write(element('continue-farm'),chapterComplete?'继续开拓集市':'继续经营');
    element('restart-farm').className = 'secondary';
    write(element('receipt-value'), amount);
    openDialog(this.receipt);
  }

  showError(message: string): void {
    this.root.classList.add('is-loading');
    this.loading.hidden = false;
    this.progress.hidden = true;
    this.progressNumber.hidden = true;
    const title = this.loading.querySelector('h2');
    if (title) write(title, '农场暂时无法打开');
    write(this.progressLabel, message);
    element('load-actions').hidden = false;
  }
}
