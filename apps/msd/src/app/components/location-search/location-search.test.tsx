import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import '@skylabs-monorepo/shared-ui';
import { LocationSearch } from './location-search';

const { getAutocompleteMock, getPlaceDetailsMock, requestBrowser, setLocation } = vi.hoisted(() => ({
  getAutocompleteMock: vi.fn(),
  getPlaceDetailsMock: vi.fn(),
  requestBrowser: vi.fn(),
  setLocation: vi.fn(),
}));

vi.mock('../../../api/geo', () => ({
  getAutocomplete: (...args: unknown[]) => getAutocompleteMock(...args),
  getPlaceDetails: (...args: unknown[]) => getPlaceDetailsMock(...args),
}));

let locationValue = {
  status: 'ready' as const,
  source: 'ip' as const,
  label: 'Pune, Maharashtra',
  city: 'Pune',
  state: 'Maharashtra',
  coords: { latitude: 18.52, longitude: 73.85 } as { latitude: number; longitude: number } | null,
  setLocation,
  requestBrowser,
  searchCity: null,
  setSearchCity: vi.fn(),
};

vi.mock('../../../location/location-context', () => ({
  useVisitorLocation: () => locationValue,
}));

async function typeInField(value: string) {
  const field = document.querySelector('.location-search sky-action-field') as HTMLElement & { updateComplete: Promise<boolean> };
  await act(async () => {
    await field.updateComplete;
  });
  const input = field.shadowRoot?.querySelector('input') as HTMLInputElement;
  await act(async () => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await new Promise((resolve) => setTimeout(resolve, 350));
  });
}

beforeEach(() => {
  getAutocompleteMock.mockReset().mockResolvedValue({ data: [] });
  getPlaceDetailsMock.mockReset();
  requestBrowser.mockReset();
  setLocation.mockReset();
  locationValue = { ...locationValue, status: 'ready', label: 'Pune, Maharashtra', city: 'Pune', state: 'Maharashtra', coords: { latitude: 18.52, longitude: 73.85 } };
});

describe('LocationSearch', () => {
  it('shows the current place', () => {
    render(<LocationSearch onDone={vi.fn()} />);
    expect(screen.getByText('Pune, Maharashtra')).toBeTruthy();
  });

  it('shows a prompt when no location is set yet', () => {
    locationValue = { ...locationValue, label: null, city: null, state: null, coords: null };
    render(<LocationSearch onDone={vi.fn()} />);
    expect(screen.getByText("Set your location to see what's near you")).toBeTruthy();
  });

  it('does not search under 3 characters', async () => {
    render(<LocationSearch onDone={vi.fn()} />);
    await typeInField('Pu');
    expect(getAutocompleteMock).not.toHaveBeenCalled();
  });

  it('searches from 3 characters, biased toward the current coordinates', async () => {
    getAutocompleteMock.mockResolvedValue({ data: [{ placeId: 'p1', primary: 'Pune', secondary: 'Maharashtra' }] });
    render(<LocationSearch onDone={vi.fn()} />);
    await typeInField('Pun');
    expect(getAutocompleteMock).toHaveBeenCalledWith(expect.objectContaining({ query: 'Pun', latitude: 18.52, longitude: 73.85 }));
    expect(await screen.findByRole('option', { name: /Pune/ })).toBeTruthy();
  });

  it('picking a suggestion resolves its place and calls setLocation, then onDone', async () => {
    getAutocompleteMock.mockResolvedValue({ data: [{ placeId: 'p1', primary: 'Nagpur', secondary: 'Maharashtra' }] });
    getPlaceDetailsMock.mockResolvedValue({ data: { label: 'Nagpur, Maharashtra', latitude: 21.15, longitude: 79.09, city: 'Nagpur', state: 'Maharashtra' } });
    const onDone = vi.fn();
    render(<LocationSearch onDone={onDone} />);
    await typeInField('Nag');
    const option = await screen.findByRole('option', { name: /Nagpur/ });
    await act(async () => {
      fireEvent.click(within(option).getByRole('button'));
    });
    expect(getPlaceDetailsMock).toHaveBeenCalledWith('p1', expect.any(String));
    expect(setLocation).toHaveBeenCalledWith({ label: 'Nagpur, Maharashtra', latitude: 21.15, longitude: 79.09, city: 'Nagpur', state: 'Maharashtra' });
    expect(onDone).toHaveBeenCalled();
  });

  it('a getPlaceDetails failure shows the failed alert and never calls onDone', async () => {
    getAutocompleteMock.mockResolvedValue({ data: [{ placeId: 'p1', primary: 'Nagpur', secondary: 'Maharashtra' }] });
    getPlaceDetailsMock.mockRejectedValue(new Error('502'));
    const onDone = vi.fn();
    render(<LocationSearch onDone={onDone} />);
    await typeInField('Nag');
    const option = await screen.findByRole('option', { name: /Nagpur/ });
    await act(async () => {
      fireEvent.click(within(option).getByRole('button'));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('We could not find your location.');
    expect(onDone).not.toHaveBeenCalled();
  });

  it('"Use my current location" calls requestBrowser and onDone on success', async () => {
    requestBrowser.mockResolvedValue('located');
    const onDone = vi.fn();
    render(<LocationSearch onDone={onDone} />);
    await act(async () => {
      fireEvent.click(screen.getByText('Use my current location').closest('md-filled-tonal-button') as HTMLElement);
    });
    expect(requestBrowser).toHaveBeenCalled();
    expect(onDone).toHaveBeenCalled();
  });

  it('shows the failed alert when the browser refuses, without calling onDone', async () => {
    requestBrowser.mockResolvedValue('failed');
    const onDone = vi.fn();
    render(<LocationSearch onDone={onDone} />);
    await act(async () => {
      fireEvent.click(screen.getByText('Use my current location').closest('md-filled-tonal-button') as HTMLElement);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('We could not find your location.');
    expect(onDone).not.toHaveBeenCalled();
  });
});
