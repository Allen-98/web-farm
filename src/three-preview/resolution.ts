/** Adapt the backing buffer after sustained GPU load. CSS size and pointer coordinates stay in CSS pixels. */
export class PreviewResolution {
  scale = 1;
  private frames = 0;
  private seconds = 0;
  private slowWindows = 0;
  private fastWindows = 0;

  resetSample(): void {
    this.frames = 0;
    this.seconds = 0;
    this.slowWindows = 0;
    this.fastWindows = 0;
  }

  sample(elapsed: number): boolean {
    if (elapsed <= 0) return false;
    this.seconds += Math.min(elapsed, .25);
    this.frames++;
    if (this.seconds < 1.2) return false;
    const fps = this.frames / this.seconds;
    this.seconds = 0;
    this.frames = 0;
    this.slowWindows = fps < 48 ? this.slowWindows + 1 : 0;
    this.fastWindows = fps > 55 ? this.fastWindows + 1 : 0;
    const oldScale = this.scale;
    if (this.slowWindows >= 2) this.scale = Math.max(.6, this.scale - .15);
    else if (this.fastWindows >= 10) this.scale = Math.min(1, this.scale + .1);
    if (this.scale === oldScale) return false;
    this.resetSample();
    return true;
  }
}
