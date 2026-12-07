import { it, expect } from 'vitest';
import { springFrame, swipeDestination } from '../src/phone/motion';
it('spring converges without unstable positions',()=>{let p=250,v=0;for(let n=0;n<240;n++){const r=springFrame(p,v,0,1/60);p=r.position;v=r.velocity;expect(Number.isFinite(p)).toBe(true);}expect(Math.abs(p)).toBeLessThan(.01);});
it('accepts deliberate swipes and quick flicks',()=>{expect(swipeDestination(0,3,-120,-.2,400)).toBe(1);expect(swipeDestination(0,3,-28,-.8,400)).toBe(1);});
it('returns short swipes and clamps screen edges',()=>{expect(swipeDestination(1,3,-20,-.1,400)).toBe(1);expect(swipeDestination(0,3,200,1,400)).toBe(0);expect(swipeDestination(2,3,-200,-1,400)).toBe(2);});
