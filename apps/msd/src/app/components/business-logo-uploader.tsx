import { LOGO_MAX_KB } from '@skylabs-monorepo/shared-utils';
import type { MediaImage } from '../../api/media';
import { MediaUploader } from './media-uploader';

/**
 * The one "Business logo" screen, used by the vendor's own Business Profile and by the admin
 * vendor page, so both look and behave the same. It is the shared `MediaUploader` set to a
 * single image with logo wording; the upload, storage and validation are the existing vendor
 * media API, never a second copy.
 */
export function BusinessLogoUploader({
  vendorId,
  selfService,
  images,
  token,
  onImagesChange,
}: {
  vendorId: string;
  selfService: boolean;
  images: MediaImage[];
  token: string | null;
  onImagesChange?: (images: MediaImage[]) => void;
}) {
  return (
    <MediaUploader
      entityType="vendor"
      entityId={vendorId}
      selfService={selfService}
      maxImages={1}
      hideVideo
      legend="Business logo"
      imagesLabel="Your logo is shown beside your business name on your public page."
      uploadLabel="Upload logo"
      hint={`JPG, PNG or WEBP, up to ${LOGO_MAX_KB} KB. To change it, remove the current logo and upload a new one.`}
      existingImages={images}
      existingVideo={null}
      token={token}
      onImagesChange={onImagesChange}
    />
  );
}
