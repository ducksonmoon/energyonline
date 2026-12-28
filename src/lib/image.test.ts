import sharp from "sharp";
import { describe, it, expect } from "vitest";
import { processProductImage } from "./image";

describe("processProductImage", () => {
  it("puts a cut-out on white, not on black", async () => {
    // A red square with transparent corners cut away around it.
    const square = await sharp({ create: { width: 40, height: 80, channels: 4, background: "#b5333a" } }).png().toBuffer();
    const cutOut = await sharp({ create: { width: 80, height: 80, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([
        { input: square, left: 0, top: 0 },
        { input: await sharp(square).resize(40, 20, { fit: "fill" }).toBuffer(), left: 40, top: 60 },
      ])
      .png()
      .toBuffer();
    const { buffer, contentType } = await processProductImage(cutOut, "image/png");
    const { data, info } = await sharp(buffer).raw().toBuffer({ resolveWithObject: true });
    const corner = [...data.subarray((info.width - 4) * info.channels, (info.width - 4) * info.channels + 3)];
    expect(contentType).toBe("image/jpeg");
    corner.forEach((channel) => expect(channel).toBeGreaterThan(245));
  });
});
