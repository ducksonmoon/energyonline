/** More than the server keeps (see image.ts), because it first cuts the empty border off. */
const MAX_SIDE = 2400;

/**
 * Makes a photo from a phone small enough to send, in the browser. Photos for
 * several colors would otherwise not fit into one save. What the browser cannot
 * open, or cannot make smaller, is sent as it is.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  // An animation would lose its movement.
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    // JPEG has no transparency and would turn a cut-out's background black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
    return blob && blob.size < file.size ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}
