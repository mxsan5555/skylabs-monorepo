import { describe, expect, it } from 'vitest';
import { groupOpeningHours } from './opening-hours';

const days = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const open = (start: string, end: string) => ({ open: true, start, end });

describe('groupOpeningHours', () => {
  it('folds neighbouring days with the same hours into one range', () => {
    const h = { mon: { open: false }, tue: open('10:30', '20:30'), wed: open('10:30', '20:30'), thu: open('10:30', '20:30'), fri: open('10:30', '20:30'), sat: open('10:30', '20:30'), sun: open('10:30', '20:30') };
    expect(groupOpeningHours(h, days, 'Closed')).toEqual([
      { days: 'Mon', time: 'Closed' },
      { days: 'Tue – Sun', time: '10:30 AM – 08:30 PM' },
    ]);
  });
  it('keeps different hours apart and treats missing days as closed', () => {
    const groups = groupOpeningHours({ mon: open('09:00', '18:00'), tue: open('09:00', '18:00'), wed: open('12:00', '16:00') }, days, 'Closed');
    expect(groups).toEqual([
      { days: 'Mon – Tue', time: '09:00 AM – 06:00 PM' },
      { days: 'Wed', time: '12:00 PM – 04:00 PM' },
      { days: 'Thu – Sun', time: 'Closed' },
    ]);
  });
});
