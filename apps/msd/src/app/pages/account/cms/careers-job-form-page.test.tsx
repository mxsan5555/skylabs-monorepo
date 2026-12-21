import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CareersJobFormPage } from './careers-job-form-page';

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 't' }) }));
vi.mock('../../../../snackbar/snackbar', () => ({ showSnackbar: vi.fn() }));

const apiMock = vi.hoisted(() => ({
  getCareersJob: vi.fn(),
  createCareersJob: vi.fn(),
  updateCareersJob: vi.fn(),
  setCareersJobStatus: vi.fn(),
}));
vi.mock('../../../../api/rbac/careers', () => apiMock);

// Text fields cannot be driven under jsdom, so the tests that submit an unedited form switch the
// "nothing changed" guard off here; the test about the guard itself turns it on.
const guard = vi.hoisted(() => ({ on: false }));
vi.mock('../../../../utils/dirty', async (orig) =>
  (await import('../../../../utils/dirty-test-support')).withGuardToggle(await orig(), guard),
);

const JOB = {
  id: 'job-1',
  jobTitle: 'Massage Therapist',
  department: 'Operations',
  location: 'Mumbai',
  employmentType: 'Full-time',
  description: 'Deliver treatments.',
  responsibilities: 'Care for guests.',
  requirements: '2 years experience.',
  applyUrl: null,
  applyInstructions: null,
  status: 'DRAFT',
  sortOrder: 0,
};

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/account/cms/careers/new" element={<CareersJobFormPage />} />
        <Route path="/account/cms/careers/:id/edit" element={<CareersJobFormPage />} />
      </Routes>
    </MemoryRouter>,
  );

const clickSave = () => fireEvent.click(screen.getByText('Save'));

describe('CareersJobFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    guard.on = false;
    apiMock.getCareersJob.mockResolvedValue({ data: JOB });
  });

  it('opens an empty form to add a job listing and asks for the required fields', async () => {
    renderAt('/account/cms/careers/new');
    expect(screen.getByRole('heading', { level: 1, name: 'New job listing' })).toBeTruthy();
    expect(apiMock.getCareersJob).not.toHaveBeenCalled();
    clickSave();
    expect(
      await screen.findByText('Job title, department, location, employment type, description, responsibilities, and requirements are required.'),
    ).toBeTruthy();
    expect(apiMock.createCareersJob).not.toHaveBeenCalled();
  });

  it('loads the saved listing to edit and saves it through updateCareersJob without an extra status call', async () => {
    apiMock.updateCareersJob.mockResolvedValue({ data: JOB });
    renderAt('/account/cms/careers/job-1/edit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Edit job listing' })).toBeTruthy();
    expect(apiMock.getCareersJob).toHaveBeenCalledWith('t', 'job-1');
    clickSave();
    await waitFor(() => expect(apiMock.updateCareersJob).toHaveBeenCalledOnce());
    const [token, id, payload] = apiMock.updateCareersJob.mock.calls[0];
    expect(token).toBe('t');
    expect(id).toBe('job-1');
    expect(payload).toEqual(expect.objectContaining({ jobTitle: JOB.jobTitle, department: JOB.department }));
    // The status select is seeded from `job.status`, unchanged by this submit.
    expect(apiMock.setCareersJobStatus).not.toHaveBeenCalled();
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/account/cms/careers'));
  });

  it('saving a listing with nothing edited makes no API call', async () => {
    guard.on = true;
    renderAt('/account/cms/careers/job-1/edit');
    await screen.findByRole('heading', { level: 1, name: 'Edit job listing' });
    clickSave();
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/account/cms/careers'));
    expect(apiMock.updateCareersJob).not.toHaveBeenCalled();
  });

  it('shows the load error instead of a form', async () => {
    apiMock.getCareersJob.mockRejectedValue(new Error('boom'));
    renderAt('/account/cms/careers/job-1/edit');
    expect((await screen.findByRole('alert')).textContent).toBe('Could not load the job listing.');
  });
});
