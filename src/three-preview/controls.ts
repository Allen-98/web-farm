import type { Vec2 } from '../domain/contracts.ts';

type Gesture = 'tap'|'stick'|'pan'|'discard';
const directions = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);

export class FarmControls {
  enabled=true;
  private keys=new Set<string>();
  private pointer: number|null=null;
  private gesture: Gesture='tap';
  private origin={x:0,y:0};
  private last={x:0,y:0};
  private axis:Vec2={x:0,z:0};
  private pad=document.getElementById('joystick')!;
  private stick=document.getElementById('stick')!;
  private ring=this.pad.querySelector<HTMLElement>('.joystick-ring')!;

  constructor(canvas:HTMLCanvasElement, tap:(x:number,y:number,touch:boolean)=>void,
    inOverview:()=>boolean, pan:(dx:number,dy:number)=>void, takeControl:()=>void) {
    window.addEventListener('keydown',e=>{
      if(!this.enabled||!directions.has(e.code))return;
      e.preventDefault();this.keys.add(e.code);takeControl();
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('blur',()=>this.reset());
    const begin=(e:PointerEvent)=>{
      if(!this.enabled||this.pointer!==null||e.button!==0||!e.isPrimary)return;
      const el=e.currentTarget as HTMLElement;
      e.preventDefault();el.setPointerCapture(e.pointerId);
      this.pointer=e.pointerId;this.origin={x:e.clientX,y:e.clientY};this.last={...this.origin};
      this.gesture=el===this.pad?'stick':'tap';
      if(this.gesture==='stick'){
        takeControl();
        const b=this.ring.getBoundingClientRect();this.origin={x:b.left+b.width/2,y:b.top+b.height/2};
        this.deflect(e.clientX,e.clientY);
      }
    };
    const move=(e:PointerEvent)=>{
      if(this.pointer!==e.pointerId)return;
      if(this.gesture==='tap'){
        const distance=Math.hypot(e.clientX-this.origin.x,e.clientY-this.origin.y);
        if(distance<(e.pointerType==='mouse'?5:10))return;
        if(inOverview()) this.gesture='pan';
        else if(e.pointerType==='touch'){
          this.gesture='stick';takeControl();this.pad.classList.add('floating');
          this.pad.style.left=(this.origin.x-56)+'px';this.pad.style.top=(this.origin.y-55)+'px';
        }else this.gesture='discard';
      }
      if(this.gesture==='stick') this.deflect(e.clientX,e.clientY);
      if(this.gesture==='pan') pan(e.clientX-this.last.x,e.clientY-this.last.y);
      this.last={x:e.clientX,y:e.clientY};
    };
    const end=(e:PointerEvent)=>{
      if(this.pointer!==e.pointerId)return;
      const click=this.gesture==='tap'&&this.enabled;
      this.release();
      if(click)tap(e.clientX,e.clientY,e.pointerType!=='mouse');
    };
    for(const el of [canvas,this.pad]){
      el.addEventListener('pointerdown',begin);el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);
      for(const event of ['lostpointercapture','pointercancel'] as const)
        el.addEventListener(event,e=>{if(this.pointer===e.pointerId)this.release();});
    }
  }
  private deflect(x:number,y:number){
    const dx=x-this.origin.x,dy=y-this.origin.y,length=Math.hypot(dx,dy);
    const radius=31,dead=4,amount=Math.min(1,Math.max(0,(length-dead)/(radius-dead)));
    const ux=length?dx/length:0,uy=length?dy/length:0;
    this.axis={x:ux*amount,z:uy*amount};
    this.stick.style.transform='translate('+ux*Math.min(length,radius)+'px,'+uy*Math.min(length,radius)+'px)';
  }
  movement():Vec2{
    const x=Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft'));
    const z=Number(this.keys.has('KeyS')||this.keys.has('ArrowDown'))-Number(this.keys.has('KeyW')||this.keys.has('ArrowUp'));
    return x||z?{x,z}:this.axis;
  }
  private release(){this.pointer=null;this.axis={x:0,z:0};this.stick.style.transform='';this.pad.classList.remove('floating');this.pad.style.left='';this.pad.style.top='';}
  reset(){this.keys.clear();this.release();}
}
