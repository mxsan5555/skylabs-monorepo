import '@skylabs-monorepo/shared-ui';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { SnackbarHost } from '../snackbar/snackbar';
import { NO_CHANGES_MESSAGE, skipIfUnchanged } from './dirty';

/** The guard's message goes through the app's one shared-ui `<sky-snackbar>` (success variant). */
describe('skipIfUnchanged — real <sky-snackbar>', () => {
  it('shows "No changes to save." on the shared snackbar as a success-variant message', async () => {
    render(<SnackbarHost />);
    const host = document.querySelector('sky-snackbar') as HTMLElement & { variant: string; open: boolean; updateComplete: Promise<boolean> };
    expect(host.tagName.toLowerCase()).toBe('sky-snackbar');

    expect(skipIfUnchanged({ a: '1' }, { a: 1 })).toBe(true);

    expect(await screen.findByText(NO_CHANGES_MESSAGE)).toBeTruthy();
    await host.updateComplete;
    expect(host.open).toBe(true);
    expect(host.variant).toBe('success');
  });
});
