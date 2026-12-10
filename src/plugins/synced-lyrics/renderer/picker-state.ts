import { createSignal } from 'solid-js';

// While a menu of the picker is open, the picker must stay visible
export const [pickerMenuOpen, setPickerMenuOpen] = createSignal(false);
