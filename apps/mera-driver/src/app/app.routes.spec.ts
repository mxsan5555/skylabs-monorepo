import { appRoutes } from './app.routes';

describe('appRoutes', () => {
  it('serves the showcase and redirects everything else to it', () => {
    expect(appRoutes.find((r) => r.path === 'showcase')).toBeDefined();
    expect(appRoutes.find((r) => r.path === '')?.redirectTo).toBe('showcase');
    expect(appRoutes.find((r) => r.path === '**')?.redirectTo).toBe('showcase');
  });
});
