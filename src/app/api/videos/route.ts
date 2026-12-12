import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireStaff, logAudit } from "@/lib/auth";
import { extractYoutubeId } from "@/lib/format";

const videoSchema = z.object({
  title: z.string().min(2).max(160),
  subtitle: z.string().max(400).optional().default(""),
  youtubeUrl: z.string().min(5),
  posterImageUrl: z.string().nullable().optional(),
  category: z.enum(["REPAIR", "HOME_PICKUP", "INSTALLATION", "SHOWROOM"]).default("REPAIR"),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    const session = await getSessionUser();
    const isStaff = session && (session.role === "ADMIN" || session.role === "MANAGER");
    const videos = await prisma.serviceVideo.findMany({
      where: isStaff ? {} : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ videos });
  } catch (err) {
    console.error("GET /api/videos error:", err);
    return NextResponse.json({ error: "Failed to load videos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaff("canManageVideos");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = videoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid video payload" }, { status: 400 });
    }

    const youtubeId = extractYoutubeId(parsed.data.youtubeUrl);
    if (!youtubeId) {
      return NextResponse.json(
        { error: "Please provide a valid YouTube video URL (youtube.com/watch?v=... or youtu.be/...)" },
        { status: 400 }
      );
    }

    const video = await prisma.serviceVideo.create({
      data: {
        title: parsed.data.title.trim(),
        subtitle: parsed.data.subtitle.trim(),
        youtubeUrl: parsed.data.youtubeUrl.trim(),
        youtubeId,
        posterImageUrl: parsed.data.posterImageUrl?.trim() || null,
        category: parsed.data.category,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });

    await logAudit({
      actor: auth.user,
      action: "CREATE_VIDEO",
      entityType: "ServiceVideo",
      entityId: video.id,
      details: `${video.title} (${youtubeId})`,
    });

    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    console.error("POST /api/videos error:", err);
    return NextResponse.json({ error: "Failed to create video" }, { status: 500 });
  }
}
