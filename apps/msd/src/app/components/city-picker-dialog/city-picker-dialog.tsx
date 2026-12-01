import { Dialog, TextButton } from '@skylabs-monorepo/shared-ui/react';
import { LocationSearch } from '../location-search/location-search';
import content from '../../../content.json';

const t = content.header.city;

/** Location dialog: the shared `LocationSearch` control in an M3 dialog (PLANNING §4 Location,
 *  D40, ST-56). Opened by the header `CityChip` and the filter panel's sidebar "Your location". */
export function CityPickerDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog open onClose={onClose}>
      <span slot="headline">{t.dialogTitle}</span>
      <div slot="content">
        <LocationSearch onDone={onClose} />
      </div>
      <div slot="actions">
        <TextButton onClick={onClose}>{t.close}</TextButton>
      </div>
    </Dialog>
  );
}
