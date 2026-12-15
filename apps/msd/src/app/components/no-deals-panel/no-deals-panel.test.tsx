import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NoDealsPanel } from './no-deals-panel';
import { OPEN_LOCATION_PICKER_EVENT } from '../../../location/location-picker';
import content from '../../../content.json';

const FULL = 'Rajasthan University Campus, Talwandi, Jaipur, Rajasthan 302004, India';

describe('NoDealsPanel', () => {
  it('names the short place in the section heading and keeps the full address as the tooltip', () => {
    render(<NoDealsPanel variant="section" label={FULL} city="Jaipur" />);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading.textContent).toBe('No deals near Talwandi, Jaipur');
    expect(heading.getAttribute('title')).toBe(FULL);
    expect(screen.getByText(content.category.noDeals.text)).toBeTruthy();
    expect(screen.queryByText(/20 km|50 km|100 km/)).toBeNull();
  });

  it('uses the hero wording and an h2 with the heading id', () => {
    render(<NoDealsPanel variant="hero" id="hero-empty-heading" label={FULL} city="Jaipur" />);
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading.id).toBe('hero-empty-heading');
    expect(heading.textContent).toBe('No deals in Talwandi, Jaipur');
  });

  it('falls back to "this area" when no place is known', () => {
    render(<NoDealsPanel variant="section" label={null} city={null} />);
    expect(screen.getByRole('heading').textContent).toBe('No deals near this area');
  });

  it('opens the location picker from the Search another location button', () => {
    const opened = vi.fn();
    window.addEventListener(OPEN_LOCATION_PICKER_EVENT, opened);
    render(<NoDealsPanel variant="section" label={FULL} city="Jaipur" />);
    fireEvent.click(screen.getByText(content.category.noDeals.searchAnother));
    window.removeEventListener(OPEN_LOCATION_PICKER_EVENT, opened);
    expect(opened).toHaveBeenCalledTimes(1);
  });
});
