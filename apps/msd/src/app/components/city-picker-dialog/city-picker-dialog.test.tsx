import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { CityPickerDialog } from './city-picker-dialog';
import content from '../../../content.json';

const { onDone } = vi.hoisted(() => ({ onDone: vi.fn() }));

vi.mock('../location-search/location-search', () => ({
  LocationSearch: (props: { onDone: () => void }) => {
    onDone.mockImplementation(props.onDone);
    return <div data-testid="location-search-stub" />;
  },
}));

const t = content.header.city;

describe('CityPickerDialog', () => {
  it('renders the dialog headline and the LocationSearch control', () => {
    render(<CityPickerDialog onClose={vi.fn()} />);
    expect(screen.getByText(t.dialogTitle)).toBeTruthy();
    expect(screen.getByTestId('location-search-stub')).toBeTruthy();
  });

  it('closes when LocationSearch finishes (onDone)', () => {
    const onClose = vi.fn();
    render(<CityPickerDialog onClose={onClose} />);
    onDone();
    expect(onClose).toHaveBeenCalled();
  });

  it('closes via the Close button', () => {
    const onClose = vi.fn();
    render(<CityPickerDialog onClose={onClose} />);
    fireEvent.click(screen.getByText(t.close));
    expect(onClose).toHaveBeenCalled();
  });
});
