import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

export interface UploadImageOptions {
  folder: "products" | "used";
  allowedTypes: Set<string>;
  maxBytes: number;
}

export async function saveUploadedImage(
  file: File,
  opts: UploadImageOptions
): Promise<{ url?: string; error?: string; status?: number }> {
  if (!opts.allowedTypes.has(file.type)) {
    return { error: "Unsupported image format", status: 400 };
  }

  if (file.size > opts.maxBytes) {
    const mb = Math.round(opts.maxBytes / (1024 * 1024));
    return { error: `Image exceeds ${mb}MB limit`, status: 400 };
  }

  const ext = path.extname(file.name) || ".png";
  const safeBase = path
    .basename(file.name, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .slice(0, 36);
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeBase || "img"}${ext.toLowerCase()}`;

  // Use Vercel Blob in production / when BLOB_READ_WRITE_TOKEN is configured
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`${opts.folder}/${filename}`, file, {
      access: "public",
      addRandomSuffix: true,
    });
    return { url: blob.url, status: 201 };
  }

  // Fallback to local public/uploads for local development
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const subDir = opts.folder === "used" ? ["public", "uploads", "used"] : ["public", "uploads"];
  const uploadDir = path.join(process.cwd(), ...subDir);
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  const publicUrl = opts.folder === "used" ? `/uploads/used/${filename}` : `/uploads/${filename}`;
  return { url: publicUrl, status: 201 };
}
