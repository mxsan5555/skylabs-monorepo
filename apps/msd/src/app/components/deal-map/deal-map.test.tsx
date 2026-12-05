import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { DealMap, resolveMapProvider } from './deal-map';

vi.mock('./leaflet-map', () => ({ default: ({ points }: { points: unknown[] }) => <div>leaflet {points.length}</div> }));
vi.mock('./google-map', () => ({ default: () => <div>google</div> }));

const point = { id: '1', lat: 26.76, lng: 83.37, label: '₹999', title: 'Deal', href: '/deal/1' };

describe('DealMap', () => {
  it('uses google unless the provider is explicitly leaflet (ST-60)', () => {
    expect(resolveMapProvider(undefined)).toBe('google');
    expect(resolveMapProvider('google')).toBe('google');
    expect(resolveMapProvider('leaflet')).toBe('leaflet');
    expect(resolveMapProvider('other')).toBe('google');
  });

  it('lazy-loads the engine inside a labelled region', async () => {
    render(<DealMap points={[point]} ariaLabel="Deals on the map" loadingLabel="Loading map" />);
    expect(screen.getByRole('region', { name: 'Deals on the map' })).toBeTruthy();
    expect(await screen.findByText('google')).toBeTruthy();
  });

  it('is full size by default and short with compact', async () => {
    const { rerender } = render(<DealMap points={[point]} ariaLabel="Deals on the map" loadingLabel="Loading map" />);
    expect(screen.getByRole('region').className).toBe('deal-map');
    rerender(<DealMap points={[point]} ariaLabel="Deals on the map" loadingLabel="Loading map" compact />);
    expect(screen.getByRole('region').className).toBe('deal-map deal-map--compact');
    expect(await screen.findByText('google')).toBeTruthy();
  });
});
