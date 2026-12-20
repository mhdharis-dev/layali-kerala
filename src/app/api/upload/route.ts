import { NextResponse } from "next/server";
import { getSessionAdmin, getSessionHotel } from "@/lib/auth";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const [admin, hotel] = await Promise.all([
      getSessionAdmin(),
      getSessionHotel(),
    ]);
    if (!admin && !hotel) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload JPG, PNG, WEBP, or GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image must be smaller than 5 MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

    if (cloudName && uploadPreset) {
      const cloudinaryForm = new FormData();
      cloudinaryForm.append(
        "file",
        new Blob([buffer], { type: file.type }),
        file.name || "upload.jpg"
      );
      cloudinaryForm.append("upload_preset", uploadPreset);

      const cloudRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        {
          method: "POST",
          body: cloudinaryForm,
        }
      );

      if (!cloudRes.ok) {
        const errBody = await cloudRes.text();
        console.error("Cloudinary upload failed:", cloudRes.status, errBody);
        return NextResponse.json(
          { error: "Failed to upload image to Cloudinary" },
          { status: 502 }
        );
      }

      const cloudData = await cloudRes.json();
      return NextResponse.json(
        {
          success: true,
          url: cloudData.secure_url,
          publicId: cloudData.public_id,
          provider: "cloudinary",
        },
        { status: 201 }
      );
    }

    const safeBase = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40) || "banner";

    const filename = `${safeBase}-${Date.now()}${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "banners");

    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json(
      { success: true, url: `/uploads/banners/${filename}` },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 }
    );
  }
}
