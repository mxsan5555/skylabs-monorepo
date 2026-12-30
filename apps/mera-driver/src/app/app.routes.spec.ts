import { appRoutes } from './app.routes';

describe('appRoutes', () => {
  it('serves the screens index, the entry flow and the showcase', () => {
    for (const path of ['auth', 'driver', 'application', 'account', 'screens', 'showcase']) {
      expect(appRoutes.find((r) => r.path === path)).toBeDefined();
    }
  });

  it('redirects the root and unknown urls to the screens index', () => {
    expect(appRoutes.find((r) => r.path === '')?.redirectTo).toBe('screens');
    expect(appRoutes.find((r) => r.path === '**')?.redirectTo).toBe('screens');
  });

  it('keeps every entry screen state reachable', () => {
    const auth = appRoutes.find((r) => r.path === 'auth')?.children?.map((r) => r.path);
    expect(auth).toEqual(
      expect.arrayContaining(['', 'sign-in', 'pick-role', 'verify', 'verify/success', 'verify/error', 'verify/expired', 'verify/email', 'verify/change', 'language']),
    );
  });

  it('lazy loads every page of every area', async () => {
    const leaves = appRoutes.flatMap((r) => r.children ?? [r]).filter((r) => r.loadComponent);
    expect(leaves.length).toBeGreaterThan(30);
    for (const route of leaves) expect(await route.loadComponent?.()).toBeDefined();
  });
});
