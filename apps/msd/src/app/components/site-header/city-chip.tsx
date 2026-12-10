import { useRef, useState } from 'react';
import { Icon } from '@skylabs-monorepo/shared-ui/react';
import { useVisitorLocation } from '../../../location/location-context';
import { CityPickerDialog } from '../city-picker-dialog/city-picker-dialog';
import content from '../../../content.json';

const t = content.header.city;

/** Shows the visitor's place and opens LocationSearch. */
export function CityChip() {
  const { label: place, city, state, status } = useVisitorLocation();
  const [open, setOpen] = useState(false);
  const chipRef = useRef<HTMLButtonElement>(null);
  const label = place || city || state || t.setLocation;
  // Until the place resolves "Set location" would be wrong (it may be about to say Delhi).
  const resolving = status === 'locating' && !(place || city || state);

  // The dialog unmounts on close, so md-dialog cannot restore focus itself; return it to the chip.
  const close = () => {
    setOpen(false);
    chipRef.current?.focus();
  };

  return (
    <>
      <button
        ref={chipRef}
        
        type="button"
        className="city-chip label-large"
         title={label}
        aria-haspopup="dialog"
        aria-label={`${t.changeLabel}: ${label}`}
        onClick={() => setOpen(true)}
      >
        <Icon aria-hidden="true">location_on</Icon>
        {resolving ? (
          <sky-skeleton animated variant="text" width="7rem" height="1rem" />
        ) : (
          <span className="city-chip__text">{label}</span>
        )}
      </button>
      {open && <CityPickerDialog onClose={close} />}
    </>
  );
}
