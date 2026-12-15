import { installMaterialJsdomPolyfills } from '../../testing/index.js';
import './sky-skeleton.js';
import { SkySkeleton } from './sky-skeleton.js';

installMaterialJsdomPolyfills();

async function create(props: Partial<SkySkeleton> = {}): Promise<SkySkeleton> {
  const el = document.createElement('sky-skeleton') as SkySkeleton;
  Object.assign(el, props);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

const bones = (el: SkySkeleton) => Array.from(el.shadowRoot!.querySelectorAll<HTMLElement>('.bone'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('sky-skeleton', () => {
  describe('defaults', () => {
    it('is a flat, still rectangle', async () => {
      const el = await create();
      expect(el.variant).toBe('rectangle');
      expect(el.elevation).toBe(0);
      expect(el.animated).toBe(false);
      expect(bones(el)).toHaveLength(1);
      expect(el.getAttribute('elevation')).toBe('0');
      expect(el.hasAttribute('animated')).toBe(false);
    });
  });

  describe('variants', () => {
    it('reflects the variant attribute', async () => {
      const el = await create({ variant: 'circle' });
      expect(el.getAttribute('variant')).toBe('circle');
    });

    it('renders one bone per line for text, clamped to 1-10', async () => {
      expect(bones(await create({ variant: 'text', lines: 3 }))).toHaveLength(3);
      document.body.innerHTML = '';
      expect(bones(await create({ variant: 'text', lines: 50 }))).toHaveLength(10);
      document.body.innerHTML = '';
      expect(bones(await create({ variant: 'text', lines: 0 }))).toHaveLength(1);
    });

    it('shortens only the last of several lines', async () => {
      const list = bones(await create({ variant: 'text', lines: 3 }));
      expect(list[0].classList.contains('bone--last')).toBe(false);
      expect(list[2].classList.contains('bone--last')).toBe(true);
    });

    it('ignores lines for rectangle and circle', async () => {
      expect(bones(await create({ variant: 'rectangle', lines: 4 }))).toHaveLength(1);
    });
  });

  describe('size', () => {
    it('passes width and height to the bone', async () => {
      const [bone] = bones(await create({ width: '200px', height: '40px' }));
      expect(bone.style.getPropertyValue('--_w')).toBe('200px');
      expect(bone.style.getPropertyValue('--_h')).toBe('40px');
    });

    it('makes a circle as wide as it is tall', async () => {
      const [bone] = bones(await create({ variant: 'circle', height: '4rem' }));
      expect(bone.style.getPropertyValue('--_w')).toBe('4rem');
    });
  });

  describe('elevation', () => {
    it.each([0, 1, 2, 3] as const)('reflects elevation %i', async (level) => {
      const el = await create({ elevation: level });
      expect(el.getAttribute('elevation')).toBe(String(level));
    });

    it('uses the elevation tokens, not hardcoded shadows', () => {
      const css = String(SkySkeleton.styles instanceof Array ? SkySkeleton.styles.join('') : SkySkeleton.styles);
      for (const level of [1, 2, 3]) expect(css).toContain(`var(--sky-elevation-${level})`);
      expect(css).toContain('box-shadow: var(--_shadow)');
    });
  });

  describe('motion', () => {
    it('reflects animated and drives the shimmer from the motion token', async () => {
      const el = await create({ animated: true });
      expect(el.hasAttribute('animated')).toBe(true);
      const css = String(SkySkeleton.styles instanceof Array ? SkySkeleton.styles.join('') : SkySkeleton.styles);
      expect(css).toContain('var(--md-sys-motion-duration-extra-long2)');
    });
  });

  describe('accessibility', () => {
    it('is decorative without a label', async () => {
      const el = await create();
      expect(el.hasAttribute('role')).toBe(false);
      expect(el.hasAttribute('aria-busy')).toBe(false);
      expect(bones(el)[0].getAttribute('aria-hidden')).toBe('true');
      expect(el.shadowRoot!.querySelector('.sr-only')).toBeNull();
    });

    it('becomes a busy status region with a label', async () => {
      const el = await create({ label: 'Loading deals' });
      expect(el.getAttribute('role')).toBe('status');
      expect(el.getAttribute('aria-busy')).toBe('true');
      expect(el.shadowRoot!.querySelector('.sr-only')?.textContent).toBe('Loading deals');
    });

    it('drops the status role when the label is removed', async () => {
      const el = await create({ label: 'Loading' });
      el.label = undefined;
      await el.updateComplete;
      expect(el.hasAttribute('role')).toBe(false);
    });
  });
});
