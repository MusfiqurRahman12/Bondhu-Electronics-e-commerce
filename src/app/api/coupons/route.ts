import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";

const couponSchema = z.object({
  code: z.string().min(2).max(40),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.coerce.number().int().min(1),
  minOrderAmount: z.coerce.number().int().min(0).default(0),
  maxDiscount: z.coerce.number().int().nullable().optional(),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireStaff();
  if (auth.errorStatus) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  const coupons = await prisma.coupon.findMany({ orderBy: { code: "asc" } });
  return NextResponse.json({ coupons });
}

export async function POST(request: Request) {
  const auth = await requireStaff("canManageCoupons");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }
  try {
    const body = await request.json();
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coupon payload" }, { status: 400 });
    }
    const code = parsed.data.code.trim().toUpperCase();
    const coupon = await prisma.coupon.create({
      data: { ...parsed.data, code, maxDiscount: parsed.data.maxDiscount ?? null },
    });
    await logAudit({
      actor: auth.user,
      action: "CREATE_COUPON",
      entityType: "Coupon",
      entityId: coupon.id,
      details: coupon.code,
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    console.error("POST /api/coupons error:", err);
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 });
  }
}
