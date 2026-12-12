import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/uploadImage";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "image/gif",
]);

export async function POST(request: Request) {
  const auth = await requireStaff();
  if (auth.errorStatus) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const result = await saveUploadedImage(file, {
      folder: "products",
      allowedTypes: ALLOWED_TYPES,
      maxBytes: 8 * 1024 * 1024,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }
    return NextResponse.json({ url: result.url }, { status: 201 });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
