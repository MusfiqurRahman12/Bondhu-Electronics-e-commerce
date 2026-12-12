import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";
import { extractYoutubeId } from "@/lib/format";

const updateVideoSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  subtitle: z.string().max(400).optional(),
  youtubeUrl: z.string().min(5).optional(),
  posterImageUrl: z.string().nullable().optional(),
  category: z.enum(["REPAIR", "HOME_PICKUP", "INSTALLATION", "SHOWROOM"]).optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageVideos");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateVideoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid video update" }, { status: 400 });
    }

    const data: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.youtubeUrl) {
      const youtubeId = extractYoutubeId(parsed.data.youtubeUrl);
      if (!youtubeId) {
        return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
      }
      data.youtubeId = youtubeId;
    }

    const video = await prisma.serviceVideo.update({ where: { id }, data });

    await logAudit({
      actor: auth.user,
      action: "UPDATE_VIDEO",
      entityType: "ServiceVideo",
      entityId: id,
      details: video.title,
    });

    return NextResponse.json({ video });
  } catch (err) {
    console.error("PATCH /api/videos/[id] error:", err);
    return NextResponse.json({ error: "Failed to update video" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageVideos");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const deleted = await prisma.serviceVideo.delete({ where: { id } });
    await logAudit({
      actor: auth.user,
      action: "DELETE_VIDEO",
      entityType: "ServiceVideo",
      entityId: id,
      details: deleted.title,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/videos/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete video" }, { status: 500 });
  }
}
