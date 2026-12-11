import {availableCash} from '../domain/finance.ts';
import type {World} from '../domain/world.ts';
import {regionName} from './districts.ts';
import {picture} from './journal-art.ts';

export function setupProgress(w:World,sample:boolean,actions:{
  hold:(v:boolean)=>void; save:()=>string; restart:()=>boolean;
}){
  const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const menu=byId<HTMLDialogElement>('progress-menu'),confirm=byId<HTMLDialogElement>('confirm-reset');
  const feedback=byId('progress-feedback');
  byId('progress-scope').textContent=sample?'独立章节试玩':'本浏览器 · 自动存档';
  byId('manual-save').hidden=sample;
  byId('leave-sample').hidden=!sample;
  if(sample){
    byId('progress-reset').textContent='重玩本章';byId('restart-farm').textContent='重玩本章';
    byId('reset-title').textContent='重新体验本章？';
    byId('reset-description').textContent='本次试玩会回到章节起点。你的正式农场存档会保留。';
  }
  byId('manual-save').prepend(picture('save'));byId('progress-reset').prepend(picture('reset'));
  function open(){
    actions.hold(true);
    const snapshot=byId('progress-snapshot');snapshot.replaceChildren();
    for(const [key,label] of [['hero',regionName(w)],['cash',availableCash(w)+' 元'],['wheat_farmer',w.workers.length+' 名员工']]){
      const cell=document.createElement('div'),caption=document.createElement('b');caption.textContent=label;
      cell.append(picture(key),caption);snapshot.append(cell);
    }
    feedback.textContent=sample?'本次试玩进度仅在本页有效。':actions.save();
    menu.showModal();
  }
  function ask(){
    actions.hold(true);byId('reset-error').hidden=true;confirm.showModal();byId('cancel-reset').focus();
  }
  function releaseIfClosed(){if(!menu.open&&!confirm.open)actions.hold(false);}
  menu.addEventListener('close',releaseIfClosed);confirm.addEventListener('close',releaseIfClosed);
  byId('progress-open').onclick=open;byId('pause-progress').onclick=open;byId('ledger-progress').onclick=open;
  byId('progress-close').onclick=()=>menu.close();
  byId('manual-save').onclick=()=>{feedback.textContent=actions.save();};
  byId('progress-reset').onclick=ask;byId('cancel-reset').onclick=()=>confirm.close();
  byId('apply-reset').onclick=()=>{
    if(!actions.restart()){
      byId('reset-error').textContent='无法写入新存档。请允许此网站使用浏览器存储后重试。';byId('reset-error').hidden=false;
    }
  };
  return {ask};
}
