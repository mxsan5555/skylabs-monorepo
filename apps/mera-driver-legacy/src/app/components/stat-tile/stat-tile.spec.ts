import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { StatTile } from './stat-tile';

function create(inputs: Record<string, string>) {
  TestBed.configureTestingModule({ imports: [StatTile], providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(StatTile);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('StatTile', () => {
  it('renders icon, value and label as plain text without a link', () => {
    const el = create({ icon: 'group', value: '12', label: 'All Drivers' });
    expect(el.querySelector('a')).toBeNull();
    expect(el.querySelector('.dashboard-stat__value')?.textContent).toBe('12');
    expect(el.querySelector('.dashboard-stat__label')?.textContent).toBe('All Drivers');
    expect(el.querySelector('.dashboard-stat__go')).toBeNull();
  });

  it('makes the whole card one link and keeps the query string', () => {
    const el = create({ icon: 'group', value: '3', label: 'Need KYC Review', to: '/account/drivers?view=review' });
    const link = el.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/account/drivers?view=review');
    expect(link?.textContent).toContain('3');
    expect(link?.textContent).toContain('Need KYC Review');
    expect(el.querySelector('.dashboard-stat__go')).not.toBeNull();
  });

  it('shows the detail line only when given', () => {
    expect(create({ icon: 'group', value: '1', label: 'A' }).querySelector('.dashboard-stat__detail')).toBeNull();
    TestBed.resetTestingModule();
    const el = create({ icon: 'group', value: '1', label: 'A', detail: '9 live' });
    expect(el.querySelector('.dashboard-stat__detail')?.textContent).toBe('9 live');
  });

  it('hides decorative icons from assistive technology', () => {
    const el = create({ icon: 'group', value: '1', label: 'A', to: '/account/drivers' });
    for (const icon of Array.from(el.querySelectorAll('md-icon'))) expect(icon.getAttribute('aria-hidden')).toBe('true');
  });
});
