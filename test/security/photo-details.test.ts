import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { removePhotoDetails } from "@/lib/photo-details";
import { getAnonymousFileName } from "@/lib/storage";

async function createPhonePhoto(format: "jpeg" | "png" | "webp") {
  return sharp({
    create: { width: 40, height: 20, channels: 3, background: "navy" },
  })
    .withExif({
      IFD0: { Model: "SecretPhone", Artist: "Bima Pratama" },
      IFD3: { GPSLatitudeRef: "S", GPSLatitude: "6/1 12/1 0/1" },
    })
    .withMetadata({ orientation: 6 })
    .toFormat(format)
    .toBuffer();
}

describe("hidden photo details", () => {
  it.each(["jpeg", "png", "webp"] as const)(
    "removes them from a %s photo and keeps it upright",
    async (format) => {
      const phonePhoto = await createPhonePhoto(format);
      expect(phonePhoto.includes("SecretPhone")).toBe(true);

      const cleanPhoto = await removePhotoDetails(phonePhoto);
      const details = await sharp(cleanPhoto as Buffer).metadata();

      expect(details.format).toBe(format);
      expect(details.exif).toBeUndefined();
      expect(cleanPhoto?.includes("SecretPhone")).toBe(false);
      expect(cleanPhoto?.includes("Bima")).toBe(false);
      expect([details.width, details.height]).toEqual([20, 40]);
    },
  );

  it("refuses a file that only pretends to be a photo", async () => {
    const fakePhoto = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    expect(await removePhotoDetails(fakePhoto)).toBeNull();
  });

  it("names report evidence without the original file name", () => {
    expect(getAnonymousFileName("0b1c.jpg", 1)).toBe("photo-1.jpg");
    expect(getAnonymousFileName("0b1c.png", 2)).toBe("photo-2.png");
  });
});
