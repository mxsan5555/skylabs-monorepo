import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LegalPageFormPage } from './legal-page-form-page';

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 't' }) }));
vi.mock('../../../../snackbar/snackbar', () => ({ showSnackbar: vi.fn() }));

const apiMock = vi.hoisted(() => ({ getWebsitePage: vi.fn(), updateWebsitePage: vi.fn() }));
vi.mock('../../../../api/rbac/website-pages', () => apiMock);

// Text fields cannot be driven under jsdom, so the test that submits an unedited form switches the
// "nothing changed" guard off here; the test about the guard itself turns it on.
const guard = vi.hoisted(() => ({ on: false }));
vi.mock('../../../../utils/dirty', async (orig) =>
  (await import('../../../../utils/dirty-test-support')).withGuardToggle(await orig(), guard),
);

const PAGE = {
  id: 'page-1',
  slug: 'privacy-policy',
  title: 'Privacy Policy',
  content: [{ type: 'paragraph', text: 'We respect your privacy.' }],
  status: 'DRAFT',
  metaTitle: null,
  metaDescription: null,
};

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/account/cms/legal-pages/:id/edit" element={<LegalPageFormPage />} />
      </Routes>
    </MemoryRouter>,
  );

const clickSave = () => fireEvent.click(screen.getByText('Save'));

describe('LegalPageFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    guard.on = false;
    apiMock.getWebsitePage.mockResolvedValue({ data: PAGE });
  });

  it('opens the saved page and shows its slug as read-only text', async () => {
    renderAt('/account/cms/legal-pages/page-1/edit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Edit Privacy Policy' })).toBeTruthy();
    expect(apiMock.getWebsitePage).toHaveBeenCalledWith('t', 'page-1');
    expect(screen.getByText(/Slug: privacy-policy/)).toBeTruthy();
  });

  it('saves through updateWebsitePage, then returns to the list', async () => {
    apiMock.updateWebsitePage.mockResolvedValue({ data: PAGE });
    renderAt('/account/cms/legal-pages/page-1/edit');
    await screen.findByRole('heading', { level: 1, name: 'Edit Privacy Policy' });
    clickSave();
    await waitFor(() => expect(apiMock.updateWebsitePage).toHaveBeenCalledOnce());
    const [token, id, payload] = apiMock.updateWebsitePage.mock.calls[0];
    expect(token).toBe('t');
    expect(id).toBe('page-1');
    expect(payload).toEqual(expect.objectContaining({ title: 'Privacy Policy', status: 'DRAFT' }));
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/account/cms/legal-pages'));
  });

  it('saving with nothing changed makes no API call', async () => {
    guard.on = true;
    renderAt('/account/cms/legal-pages/page-1/edit');
    await screen.findByRole('heading', { level: 1, name: 'Edit Privacy Policy' });
    clickSave();
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/account/cms/legal-pages'));
    expect(apiMock.updateWebsitePage).not.toHaveBeenCalled();
  });

  it('shows the load error instead of a form', async () => {
    apiMock.getWebsitePage.mockRejectedValue(new Error('boom'));
    renderAt('/account/cms/legal-pages/page-1/edit');
    expect((await screen.findByRole('alert')).textContent).toBe('Could not load the page.');
  });
});
