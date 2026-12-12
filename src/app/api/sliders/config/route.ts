import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";

const configSchema = z.object({
  key: z.enum(["HERO_SLIDER", "FEATURED_SLIDER"]),
  autoRotate: z.boolean(),
  intervalMs: z.coerce.number().int().min(1500).max(20000),
  transitionType: z.enum(["slide", "fade", "zoom-fade"]),
  transitionDurationMs: z.coerce.number().int().min(150).max(2000),
  pauseOnHover: z.boolean(),
  loop: z.boolean(),
});

export async function PATCH(request: Request) {
  const auth = await requireStaff("canManageSliderTiming");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = configSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid slider timing configuration" }, { status: 400 });
    }

    const d = parsed.data;
    const config = await prisma.sliderConfig.upsert({
      where: { key: d.key },
      update: {
        autoRotate: d.autoRotate,
        intervalMs: d.intervalMs,
        transitionType: d.transitionType,
        transitionDurationMs: d.transitionDurationMs,
        pauseOnHover: d.pauseOnHover,
        loop: d.loop,
      },
      create: d,
    });

    await logAudit({
      actor: auth.user,
      action: "UPDATE_SLIDER_CONFIG",
      entityType: "SliderConfig",
      entityId: config.key,
      details: `auto=${d.autoRotate}, delay=${d.intervalMs}ms, transition=${d.transitionType}`,
    });

    return NextResponse.json({ config });
  } catch (err) {
    console.error("PATCH /api/sliders/config error:", err);
    return NextResponse.json({ error: "Failed to save slider configuration" }, { status: 500 });
  }
}
