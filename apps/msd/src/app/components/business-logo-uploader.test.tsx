import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BusinessLogoUploader } from './business-logo-uploader';

vi.mock('../../api/media', async () => {
  const actual = await vi.importActual<typeof import('../../api/media')>('../../api/media');
  return { ...actual, uploadImage: vi.fn(), deleteImage: vi.fn(), reorderImages: vi.fn(), setPrimaryImage: vi.fn() };
});

const LOGO = { id: 'img-1', storageKey: 'vendors/v1/logo.png', originalFilename: 'logo.png', mimeType: 'image/png', sizeBytes: 20480, isPrimary: true, sortOrder: 0 };

describe('BusinessLogoUploader', () => {
  it('is labelled as a logo, never a profile image, and has no video section', () => {
    render(<BusinessLogoUploader vendorId="v1" selfService token="t" images={[]} />);
    expect(screen.getByText('Business logo')).toBeTruthy();
    expect(screen.getByText('Upload logo')).toBeTruthy();
    expect(screen.queryByText(/profile image/i)).toBeNull();
    expect(screen.queryByText(/video/i)).toBeNull();
  });

  it('states the accepted formats and size in plain words', () => {
    render(<BusinessLogoUploader vendorId="v1" selfService token="t" images={[]} />);
    expect(screen.getByText(/JPG, PNG or WEBP, up to \d+ KB/)).toBeTruthy();
  });

  it('shows the current logo with a remove button and hides Upload while one exists (single image)', () => {
    render(<BusinessLogoUploader vendorId="v1" selfService={false} token="t" images={[LOGO]} />);
    expect(screen.getByLabelText('Remove image')).toBeTruthy();
    expect(screen.queryByText('Upload logo')).toBeNull();
  });
});
