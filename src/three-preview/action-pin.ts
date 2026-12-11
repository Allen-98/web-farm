type Point = { x:number; y:number };
type Bounds = {left:number;top:number;right:number;bottom:number};
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max));
function overlaps(a:Bounds,b:Bounds){return a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;}

/** Position the active action in CSS pixels so it always has a finger-sized hit area. */
export class ActionPin {
  private button=document.querySelector<HTMLButtonElement>('#action-pin')!;
  private line=document.querySelector<HTMLElement>('#pin-leader')!;
  private obstacles:Bounds[]=[];
  private size={w:0,h:0};
  private previousSide=0;
  private width=76;
  private caption='';
  private pressed=false;
  constructor(){
    let startX=0,startY=0;
    this.button.addEventListener('pointerdown',e=>{
      if(e.button!==0 || !e.isPrimary)return;
      startX=e.clientX;startY=e.clientY;this.pressed=true;this.button.setPointerCapture(e.pointerId);
    });
    this.button.addEventListener('pointerup',e=>{
      if(!this.pressed||!e.isPrimary)return;
      this.pressed=false;
      if(Math.hypot(e.clientX-startX,e.clientY-startY)<10)this.button.click();
    });
    for(const kind of ['pointercancel','lostpointercapture'] as const)
      this.button.addEventListener(kind,()=>{this.pressed=false;});
  }
  invalidate(){this.size.w=0;}
  update(label:string,anchor:Point,feet:Point,head:Point,w:number,h:number){
    if(!label){this.button.hidden=this.line.hidden=true;return;}
    this.button.hidden=this.line.hidden=false;
    if(this.pressed)return;
    if(this.caption!==label){
      this.caption=label;this.button.textContent=label;this.button.setAttribute('aria-label','前往'+label);
      this.width=this.button.offsetWidth;this.previousSide=0;
    }
    if(this.size.w!==w||this.size.h!==h){
      this.size={w,h};
      this.obstacles=Array.from(document.querySelectorAll<HTMLElement>('.farm-brand,.farm-tools,.task-panel,.knapsack,#joystick,.controls-tip,.view-tip'))
        .filter(el=>el.offsetWidth&&!el.classList.contains('floating')).map(el=>el.getBoundingClientRect());
    }
    const actor={left:feet.x-21,right:feet.x+21,top:head.y-5,bottom:feet.y+5};
    const width=this.width,height=44,edge=7;
    const ax=clamp(anchor.x,edge,w-edge),ay=clamp(anchor.y,edge,h-edge);
    const gap=width*.5+18;
    const options=label==='喂料'?[[-gap,12],[-gap,-32],[0,42],[0,-42],[gap,9],[gap,-32]]:[[0,-42],[gap,-32],[-gap,-32],[gap,9],[-gap,9],[0,42]];
    let best=Infinity,chosen=0,x=0,y=0;
    for(let i=0;i<options.length;i++){
      const [dx,dy]=options[i];
      const cx=clamp(ax+dx,width*.5+edge,w-width*.5-edge),cy=clamp(ay+dy,height*.5+edge,h-height*.5-edge);
      const area={left:cx-width*.5,right:cx+width*.5,top:cy-height*.5,bottom:cy+height*.5};
      const score=this.obstacles.reduce((v,o)=>v+(overlaps(area,o)?1000:0),0)+(overlaps(area,actor)?250:0)+i*2+(this.previousSide===i?0:5);
      if(score<best){best=score;chosen=i;x=cx;y=cy;}
    }
    // Along the edge the whole nearest group can sit behind a HUD panel. Slide
    // the selected callout to the nearest free edge of that panel.
    for(const o of this.obstacles){
      const a={left:x-width/2,right:x+width/2,top:y-height/2,bottom:y+height/2};
      if(overlaps(a,o)) y=clamp(o.top<h/2?o.bottom+height/2+edge:o.top-height/2-edge,height/2+edge,h-height/2-edge);
    }
    this.previousSide=chosen;
    this.button.style.transform='translate('+Math.round(x-width/2)+'px,'+Math.round(y-height/2)+'px)';
    const dx=ax-x,dy=ay-y,length=Math.hypot(dx,dy);
    this.line.style.width=length+'px';
    this.line.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) rotate('+Math.atan2(dy,dx)+'rad)';
  }
}
