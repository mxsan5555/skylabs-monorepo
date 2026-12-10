import { render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { VendorProfileTabs } from './vendor-profile-tabs';
import type { Vendor } from '../../../../api/rbac/vendors';

vi.mock('./vendor-profile-form', () => ({ VendorProfileForm: () => null }));
const uploaderProps = vi.fn();
vi.mock('../../../components/business-logo-uploader', () => ({
  BusinessLogoUploader: (props: unknown) => {
    uploaderProps(props);
    return <div data-testid="logo-uploader" />;
  },
}));

const vendor = { id: 'v1', mediaImages: [] } as unknown as Vendor;

function renderTabs() {
  return render(
    <VendorProfileTabs vendor={vendor} token="t" selfService canEdit saving={false} onSave={vi.fn()} />,
  );
}

describe('VendorProfileTabs (vendor own Business Profile)', () => {
  it('has a Logo tab and no Profile Image tab', () => {
    const { container } = renderTabs();
    const labels = Array.from(container.querySelectorAll('md-primary-tab')).map((t) => t.textContent?.trim());
    expect(labels).toEqual([
      'Business Information',
      'Owner Information',
      'Address',
      'KYC & Documents',
      'Bank Information',
      'Logo',
    ]);
    expect(labels).not.toContain('Profile Image');
  });
});
