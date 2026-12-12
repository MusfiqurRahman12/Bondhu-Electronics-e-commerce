import { NextResponse } from "next/server";
import { saveUploadedImage } from "@/lib/uploadImage";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const result = await saveUploadedImage(file, {
      folder: "used",
      allowedTypes: ALLOWED_TYPES,
      maxBytes: 6 * 1024 * 1024,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }
    return NextResponse.json({ url: result.url }, { status: 201 });
  } catch (err) {
    console.error("Second-hand upload error:", err);
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
