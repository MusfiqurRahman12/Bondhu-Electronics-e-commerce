import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";

const updateServiceSchema = z.object({
  status: z
    .enum(["PENDING", "CONFIRMED", "TECHNICIAN_ASSIGNED", "PICKED_UP", "IN_REPAIR", "COMPLETED", "CANCELLED"])
    .optional(),
  estimatedCost: z.coerce.number().int().nullable().optional(),
  adminNotes: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageServices");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid service update" }, { status: 400 });
    }

    const updated = await prisma.serviceRequest.update({
      where: { id },
      data: parsed.data,
    });

    await logAudit({
      actor: auth.user,
      action: "UPDATE_SERVICE_TICKET",
      entityType: "ServiceRequest",
      entityId: updated.ticketNumber,
      details: `status=${updated.status}, cost=${updated.estimatedCost ?? "-"}`,
    });

    return NextResponse.json({ service: updated });
  } catch (err) {
    console.error("PATCH /api/services/[id] error:", err);
    return NextResponse.json({ error: "Failed to update service ticket" }, { status: 500 });
  }
}
