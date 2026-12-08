import type * as Dirty from './dirty';

/**
 * Test helper for suites that submit a form WITHOUT editing it. Text fields cannot be driven under
 * jsdom (the `@lit/react` wrapper never wires `onInput`), so those suites switch the "nothing
 * changed" guard off with `guard.on = false` and turn it on (`guard.on = true`) in the tests that
 * are about the guard itself. Use it as:
 *
 *   const guard = vi.hoisted(() => ({ on: false }));
 *   vi.mock('<path>/utils/dirty', async (orig) =>
 *     (await import('<path>/utils/dirty-test-support')).withGuardToggle(await orig(), guard));
 */
export function withGuardToggle(actual: typeof Dirty, guard: { on: boolean }): typeof Dirty {
  return {
    ...actual,
    skipIfUnchanged: (...args) => guard.on && actual.skipIfUnchanged(...args),
    skipUnless: (changed) => guard.on && actual.skipUnless(changed),
  };
}
