import sharp from "sharp";

const MAX_PHOTO_PIXELS = 120_000_000;
const PHOTO_QUALITY = 90;

/**
 * Redraws a photo without its hidden details, such as location, time and phone.
 * Returns null when the file is not a picture that can be opened.
 */
export async function removePhotoDetails(
  photo: Buffer,
): Promise<Buffer | null> {
  try {
    const image = sharp(photo, {
      failOn: "error",
      limitInputPixels: MAX_PHOTO_PIXELS,
    });

    // Phones store the rotation as a hidden detail, so turn the photo before that is gone.
    return await image
      .autoOrient()
      .jpeg({ quality: PHOTO_QUALITY, force: false })
      .webp({ quality: PHOTO_QUALITY, force: false })
      .toBuffer();
  } catch {
    return null;
  }
}
