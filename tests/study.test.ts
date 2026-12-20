import {it,expect} from 'vitest';
import {apps} from '../src/core/registry';
it('Study launches the public GitHub app in desktop and phone windows without authentication permissions',()=>{const study=apps.find(a=>a.id==='study')!;expect(study.launchUrl).toBe('https://hellven73.github.io/pixelstudy/');expect(study.authentication).toEqual([]);expect(study.launchModes).toContain('window');expect(study.launchModes).toContain('external');expect(study.mobileCompatible).toBe(true);expect(study.permissions.join(' ')).not.toMatch(/password|access session/i);});
