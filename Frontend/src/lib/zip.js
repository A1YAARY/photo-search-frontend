import JSZip from "jszip";

const CONCURRENCY = 4;

const uniqueName = (name, used) => {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  let i = 2;
  while (used.has(`${base} (${i})${ext}`)) i += 1;
  const next = `${base} (${i})${ext}`;
  used.add(next);
  return next;
};

/**
 * Download every photo and save them as one .zip.
 * JPEG/PNG are already compressed, so entries are stored uncompressed (fast, same size).
 * onProgress receives { stage: "fetching" | "zipping", percent }.
 * Resolves with { added, failed } so the UI can say if some photos couldn't be fetched.
 */
export async function downloadPhotosAsZip(photos, { zipName, onProgress, signal }) {
  const zip = new JSZip();
  const used = new Set();
  const failed = [];
  let done = 0;
  let next = 0;

  const worker = async () => {
    while (next < photos.length) {
      if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
      const photo = photos[next];
      next += 1;
      try {
        const res = await fetch(photo.url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        zip.file(uniqueName(photo.filename, used), await res.blob(), { binary: true });
      } catch (err) {
        if (err.name === "AbortError") throw err;
        failed.push(photo.filename);
      }
      done += 1;
      onProgress?.({ stage: "fetching", percent: Math.round((done / photos.length) * 100) });
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, photos.length) }, worker));

  const added = photos.length - failed.length;
  if (added === 0) throw new Error("None of the photos could be downloaded. Please try again.");

  const blob = await zip.generateAsync(
    { type: "blob", compression: "STORE", streamFiles: true },
    (meta) => onProgress?.({ stage: "zipping", percent: Math.round(meta.percent) }),
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = zipName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);

  return { added, failed };
}
