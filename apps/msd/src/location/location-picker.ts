/** Name of the window event that opens the header's location picker dialog. */
export const OPEN_LOCATION_PICKER_EVENT = 'msd:open-location-picker';

/**
 * Opens the one location picker (the header `CityChip`'s `CityPickerDialog`) from anywhere, e.g.
 * the "Change location" button of an empty state. The chip owns the dialog and listens for this.
 */
export function openLocationPicker() {
  window.dispatchEvent(new Event(OPEN_LOCATION_PICKER_EVENT));
}
